'use strict';

/**
 * Adaptive site mode (docs/ADAPTIVE_SITE_PLAN.md, slice A1): middleware/siteMode.js.
 *
 *   - rules and precedence: /field > ?lite=1|?full=1 > srca_mode cookie > country SB > Save-Data > auto
 *   - bad values (lite=0, lite=true, both params, unknown cookie) are ignored
 *   - the query choice sets a safe cookie and 303s to the same URL minus that param only
 *   - /field never sets the cookie; /api and /admin are left alone
 *   - Vary is appended (not clobbered) and the public layout carries data-mode
 *
 * The precedence checks use a tiny app with only this middleware, so the reason
 * (country vs save-data) is visible. Everything else goes through the real app.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const siteMode = require('../src/middleware/siteMode');

let mini;
let miniUrl;

before(async () => {
  await h.start();
  const app = express();
  app.set('trust proxy', 1);
  app.use(siteMode);
  app.use((req, res) => res.json({ mode: res.locals.siteMode || null, reason: res.locals.siteModeReason || null }));
  mini = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  miniUrl = `http://127.0.0.1:${mini.address().port}`;
});
after(async () => {
  if (mini) await new Promise((resolve) => mini.close(resolve));
  await h.stop();
});

/** What the mini app decided for these request headers. */
async function decide(path, headers = {}) {
  const res = await fetch(miniUrl + path, { headers, redirect: 'manual' });
  return { status: res.status, ...(res.status === 200 ? await res.json() : {}) };
}

/** The srca_mode Set-Cookie line of a response, or undefined. */
function modeCookie(res) {
  return res.headers.getSetCookie().find((line) => line.startsWith('srca_mode='));
}

function dataMode(html) {
  const m = /<html[^>]*\sdata-mode="([^"]*)"/.exec(html);
  return m ? m[1] : null;
}

test('precedence: query > cookie > country SB > Save-Data > auto', async () => {
  const all = { cookie: 'srca_mode=full', 'cloudfront-viewer-country': 'SB', 'save-data': 'on' };
  assert.equal((await decide('/x?lite=1', all)).status, 303, 'query beats everything');
  assert.deepEqual(await decide('/x', all), { status: 200, mode: 'full', reason: 'cookie' });
  assert.deepEqual(await decide('/x', { 'cloudfront-viewer-country': 'SB', 'save-data': 'on' }), { status: 200, mode: 'lite', reason: 'country' });
  assert.deepEqual(await decide('/x', { 'save-data': 'on' }), { status: 200, mode: 'lite', reason: 'save-data' });
  assert.deepEqual(await decide('/x', { 'cloudfront-viewer-country': 'US', 'save-data': 'off' }), { status: 200, mode: 'auto', reason: 'default' });
  assert.deepEqual(await decide('/x'), { status: 200, mode: 'auto', reason: 'default' });
});

test('bad cookie values are ignored and fall through to the next rule', async () => {
  assert.deepEqual(await decide('/x', { cookie: 'srca_mode=turbo', 'save-data': 'on' }), { status: 200, mode: 'lite', reason: 'save-data' });
  assert.deepEqual(await decide('/x', { cookie: 'srca_mode=%E0%A4%A' }), { status: 200, mode: 'auto', reason: 'default' });
  assert.deepEqual(await decide('/x', { cookie: 'other=1; srca_mode=lite' }), { status: 200, mode: 'lite', reason: 'cookie' });
});

test('/field is always lite, never redirects or sets the cookie (any case)', async () => {
  for (const path of ['/field/login?full=1', '/FIELD/login?full=1', '/field']) {
    const r = await decide(path, { cookie: 'srca_mode=full' });
    assert.deepEqual(r, { status: 200, mode: 'lite', reason: 'field' }, path);
  }
  const res = await h.client().get('/field/login?full=1');
  assert.equal(res.status, 200);
  assert.equal(modeCookie(res), undefined, 'no srca_mode cookie under /field');
  assert.ok(!/srca_mode|CloudFront/i.test(res.headers.get('vary') || ''), 'field pages do not vary on mode signals');
});

test('/api and /admin are not adaptive: no mode, no cookie', async () => {
  assert.deepEqual(await decide('/api/x?lite=1'), { status: 200, mode: null, reason: null });
  assert.deepEqual(await decide('/admin?full=1'), { status: 200, mode: null, reason: null });
});

test('default public page: data-mode="auto" and Vary appended, not clobbered', async () => {
  const res = await h.client().get('/privacy', { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(res.status, 200);
  assert.equal(dataMode(res.text), 'auto');
  const vary = (res.headers.get('vary') || '').toLowerCase();
  for (const name of ['cookie', 'save-data', 'cloudfront-viewer-country', 'accept-encoding']) {
    assert.ok(vary.includes(name), `Vary has ${name}: ${vary}`);
  }
});

test('Save-Data and the SB country header render data-mode="lite"', async () => {
  const anon = h.client();
  assert.equal(dataMode((await anon.get('/privacy', { headers: { 'save-data': 'on' } })).text), 'lite');
  assert.equal(dataMode((await anon.get('/privacy', { headers: { 'cloudfront-viewer-country': 'SB' } })).text), 'lite');
});

test('?lite=1 sets a safe cookie, 303s to the clean URL, and the choice sticks', async () => {
  const browser = h.client();
  const res = await browser.get('/privacy?lite=1');
  assert.equal(res.status, 303);
  assert.equal(res.location, '/privacy');
  assert.match(res.headers.get('cache-control') || '', /no-store/);
  const cookie = modeCookie(res);
  assert.ok(cookie, 'srca_mode cookie set');
  assert.match(cookie, /^srca_mode=lite;/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\//);
  assert.match(cookie, /Max-Age=15552000/);
  assert.doesNotMatch(cookie, /Secure/, 'plain http in tests: no Secure flag');

  // The remembered choice beats Save-Data off / no signals, and a later ?full=1 beats the cookie.
  assert.equal(dataMode((await browser.get('/privacy')).text), 'lite');
  const again = await browser.get('/privacy?full=1');
  assert.equal(again.status, 303);
  assert.match(modeCookie(again), /^srca_mode=full;/);
  assert.equal(dataMode((await browser.get('/privacy', { headers: { 'save-data': 'on' } })).text), 'full');
});

test('the cookie is Secure over HTTPS (X-Forwarded-Proto behind the load balancer)', async () => {
  const res = await h.client().get('/privacy?full=1', { headers: { 'x-forwarded-proto': 'https' } });
  assert.equal(res.status, 303);
  assert.match(modeCookie(res), /;\s*Secure/);
});

test('the redirect strips only the mode param and keeps the rest as sent', async () => {
  const res = await h.client().get('/privacy?a=1&lite=1&b=x%20y&c=');
  assert.equal(res.status, 303);
  assert.equal(res.location, '/privacy?a=1&b=x%20y&c=');
  assert.equal((await h.client().get('/privacy?full=1&page=2')).location, '/privacy?page=2');
});

test('bad query values are ignored: no cookie, no redirect', async () => {
  for (const qs of ['lite=0', 'lite=true', 'full=yes', 'lite=1&lite=1', 'lite=1&full=1', 'lite']) {
    const res = await h.client().get(`/privacy?${qs}`);
    assert.equal(res.status, 200, qs);
    assert.equal(modeCookie(res), undefined, qs);
    assert.equal(dataMode(res.text), 'auto', qs);
  }
});

test('only GET/HEAD honour the query: HEAD redirects, POST sets nothing', async () => {
  const head = await h.client().request('HEAD', '/privacy?lite=1');
  assert.equal(head.status, 303);
  const post = await h.client().request('POST', '/privacy?lite=1', { form: {} });
  assert.notEqual(post.status, 303);
  assert.equal(modeCookie(post), undefined);
});

test('a //host path cannot turn the redirect into an off-site link', async () => {
  const res = await h.client().get('//evil.example/?lite=1');
  assert.equal(res.status, 303);
  assert.equal(res.location, '/evil.example/');
  // Absolute-form request target: only Express's parsed path is used, never the authority.
  assert.equal(siteMode.urlWithout('/x', 'http://evil.example/x?lite=1&a=2', 'lite'), '/x?a=2');
  assert.equal(siteMode.urlWithout('/\\evil.example', '/\\evil.example?full=1', 'full'), '/evil.example');
  assert.equal(siteMode.urlWithout('/p', '/p?x=%E0%A4%A&lite=1', 'lite'), '/p?x=%E0%A4%A');
  // Only the toggle is removed; unrelated empty segments stay.
  assert.equal(siteMode.urlWithout('/p', '/p?a=1&&lite=1&b=2', 'lite'), '/p?a=1&&b=2');
});

test('bracketed keys (?[lite]=1, ?%5Bfull%5D=1) are ignored: 200, no cookie, no redirect loop', async () => {
  for (const qs of ['[lite]=1', '%5Blite%5D=1', '[full]=1', '%5Bfull%5D=1', 'a=1&[lite]=1']) {
    const res = await h.client().get(`/privacy?${qs}`);
    assert.equal(res.status, 200, qs);
    assert.equal(res.location, null, qs);
    assert.equal(modeCookie(res), undefined, qs);
    assert.equal(dataMode(res.text), 'auto', qs);
    assert.deepEqual(await decide(`/x?${qs}`), { status: 200, mode: 'auto', reason: 'default' }, qs);
  }
  // The plain toggles still work, including a percent-encoded literal key.
  for (const [qs, mode] of [['lite=1', 'lite'], ['full=1', 'full'], ['%6Cite=1', 'lite']]) {
    const res = await h.client().get(`/privacy?${qs}`);
    assert.equal(res.status, 303, qs);
    assert.equal(res.location, '/privacy', qs);
    assert.match(modeCookie(res), new RegExp(`^srca_mode=${mode};`), qs);
  }
});
