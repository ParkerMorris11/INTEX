'use strict';

/**
 * Content-Security-Policy (AWS-12 / 404-23).
 *
 *   - the main CSP trusts cdnjs (pinned Leaflet with SRI) but no longer unpkg or jsDelivr
 *   - the pinned Leaflet tags still carry their integrity hashes
 *   - the /field PWA keeps its stricter CSP: no CDNs, no inline styles
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let anon;

before(async () => {
  await h.start();
  anon = h.client();
});
after(() => h.stop());

// Returns the value of one directive ("script-src ..."), or '' when absent.
function directive(csp, name) {
  const part = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name} `));
  return part || '';
}

test('main CSP: script-src keeps self + cdnjs, drops unpkg and jsDelivr', async () => {
  const page = await anon.get('/');
  assert.equal(page.status, 200);
  const csp = page.headers.get('content-security-policy') || '';
  const scriptSrc = directive(csp, 'script-src');
  assert.match(scriptSrc, /'self'/);
  assert.match(scriptSrc, /https:\/\/cdnjs\.cloudflare\.com/);
  assert.match(scriptSrc, /'nonce-[A-Za-z0-9+/=]+'/);
  assert.doesNotMatch(scriptSrc, /'unsafe-inline'/);
  // No directive trusts the unused CDNs.
  assert.doesNotMatch(csp, /unpkg\.com/);
  assert.doesNotMatch(csp, /cdn\.jsdelivr\.net/);
  // style-src still allows the pinned Leaflet stylesheet.
  assert.match(directive(csp, 'style-src'), /https:\/\/cdnjs\.cloudflare\.com/);
});

test('public map page: Leaflet from cdnjs is pinned with SRI', async () => {
  const page = await anon.get('/map');
  assert.equal(page.status, 200);
  const cdnTags = page.text.match(/<(script|link)[^>]*cdnjs\.cloudflare\.com[^>]*>/gi) || [];
  assert.equal(cdnTags.length, 2, 'expected leaflet.css + leaflet.js from cdnjs');
  for (const tag of cdnTags) {
    assert.match(tag, /integrity="sha(256|384|512)-/, `missing SRI: ${tag}`);
    assert.match(tag, /\/leaflet\/1\.9\.4\//, `not pinned: ${tag}`);
  }
  assert.doesNotMatch(page.text, /unpkg\.com|cdn\.jsdelivr\.net/);
});

test('/field CSP stays strict', async () => {
  const page = await anon.get('/field/');
  assert.equal(page.status, 200);
  const csp = page.headers.get('content-security-policy') || '';
  assert.equal(directive(csp, 'script-src'), "script-src 'self'");
  assert.equal(directive(csp, 'style-src'), "style-src 'self'");
  assert.equal(directive(csp, 'font-src'), "font-src 'none'");
  assert.equal(directive(csp, 'default-src'), "default-src 'self'");
  assert.doesNotMatch(csp, /cdnjs|unpkg|jsdelivr|unsafe-inline|nonce-/);
});

// 08.5: /field must stay a 301 to /field/. The service worker scope is
// /field/, so a page served at /field would not be controlled by it (no offline
// reload, no background sync messages). Do not serve the shell at /field unless
// the scope and every sign-in link move together (needs Parker's OK).
test('/field/login uses field CSP and loads no Google Fonts', async () => {
  const page = await anon.get('/field/login');
  assert.equal(page.status, 200);
  const csp = page.headers.get('content-security-policy') || '';
  assert.equal(directive(csp, 'font-src'), "font-src 'none'");
  assert.doesNotMatch(csp, /fonts\.googleapis|fonts\.gstatic/i);
  assert.doesNotMatch(page.text, /fonts\.googleapis|fonts\.gstatic|@font-face/i);
  assert.match(page.text, /\/field\/css\/field-login\.css/);
  assert.match(page.text, /\/img\/brand\/srca-logo-on-forest\.svg/);
});

test('staff /login still uses the simple fieldLogin layout (no brand side panel)', async () => {
  const page = await anon.get('/login');
  assert.equal(page.status, 200);
  assert.doesNotMatch(page.text, /login-brand-panel/);
  assert.match(page.text, /Staff sign in/);
});

test('/field redirects to /field/ so the shell stays inside the service worker scope', async () => {
  const bare = await anon.get('/field');
  assert.equal(bare.status, 301);
  assert.equal(new URL(bare.location, 'http://x').pathname, '/field/');
  const slash = await anon.get('/field/');
  assert.equal(slash.status, 200);
  assert.match(slash.text, /<title>SR&amp;C Field<\/title>/);
  const csp = slash.headers.get('content-security-policy') || '';
  assert.equal(directive(csp, 'script-src'), "script-src 'self'");
});

test('main CSP: the media host is allowed for video (media-src) and the poster (img-src), nothing else widened', async () => {
  const csp = (await anon.get('/')).headers.get('content-security-policy') || '';
  const host = 'https://media.srca.life'; // the default; tests do not set MEDIA_HOST
  assert.match(directive(csp, 'media-src'), /'self'/);
  assert.ok(directive(csp, 'media-src').split(/\s+/).includes(host), 'media-src names the media host');
  assert.ok(directive(csp, 'img-src').split(/\s+/).includes(host), 'img-src names the media host');
  assert.doesNotMatch(directive(csp, 'script-src'), /media\.srca\.life/);
  assert.doesNotMatch(directive(csp, 'connect-src'), /media\.srca\.life/);
});

test('security headers on /, /login, and signed-in /admin', async () => {
  const { client: admin } = await h.signedIn('csp-headers', ['Viewer']);

  const responses = [
    ['GET /', await anon.get('/')],
    ['GET /login', await anon.get('/login')],
    ['GET /admin', await admin.get('/admin')],
  ];

  for (const [label, res] of responses) {
    assert.equal(res.status, 200, `${label} should return 200`);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff', `${label} missing nosniff`);
    assert.equal(res.headers.get('x-powered-by'), null, `${label} must not send x-powered-by`);
    assert.equal(
      res.headers.get('referrer-policy'),
      'strict-origin-when-cross-origin',
      `${label} unexpected referrer-policy`
    );

    const csp = res.headers.get('content-security-policy') || '';
    assert.equal(directive(csp, 'frame-ancestors'), "frame-ancestors 'none'", `${label} missing frame-ancestors`);
    assert.equal(directive(csp, 'object-src'), "object-src 'none'", `${label} missing object-src`);
  }
});
