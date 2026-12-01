'use strict';

/**
 * Canonical HTTPS and www -> apex redirects (AWS-11 / IS 404: 404-09, 404-11).
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const {
  createCanonicalRedirect,
  parseCanonicalOrigin,
  parseHostHeader,
  safeRedirectPath,
} = require('../src/middleware/canonicalRedirect');

async function withServer(options, fn) {
  const app = express();
  app.use(createCanonicalRedirect(options));
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.use((req, res) => res.json({ ok: true, url: req.originalUrl, host: req.get('host') }));

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();

  const req = (path, headers = {}, method = 'GET') =>
    new Promise((resolve, reject) => {
      const r = http.request({ host: '127.0.0.1', port, path, method, headers }, (res) => {
        res.resume();
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers }));
      });
      r.on('error', reject);
      r.end();
    });

  try {
    await fn(req);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('helpers: parseCanonicalOrigin, parseHostHeader, safeRedirectPath', () => {
  assert.deepEqual(parseCanonicalOrigin('https://srca.life'), { origin: 'https://srca.life', hostname: 'srca.life' });
  assert.deepEqual(parseCanonicalOrigin('https://SRCA.LIFE:443/'), { origin: 'https://srca.life', hostname: 'srca.life' });
  assert.deepEqual(parseCanonicalOrigin('https://srca.life:8443/x'), { origin: 'https://srca.life:8443', hostname: 'srca.life' });
  assert.equal(parseCanonicalOrigin('http://localhost:3000'), null);
  assert.equal(parseCanonicalOrigin('not-a-url'), null);

  assert.deepEqual(parseHostHeader('srca.life:443'), { hostname: 'srca.life', port: '', host: 'srca.life' });
  assert.deepEqual(parseHostHeader('srca.life:80'), { hostname: 'srca.life', port: '', host: 'srca.life' });
  assert.deepEqual(parseHostHeader('WWW.SRCA.LIFE:443'), { hostname: 'www.srca.life', port: '', host: 'www.srca.life' });
  assert.equal(parseHostHeader('evil.example/foo'), null);
  assert.equal(parseHostHeader('user@evil.example'), null);

  assert.equal(safeRedirectPath('/our-work/water?page=2&lang=en'), '/our-work/water?page=2&lang=en');
  assert.equal(safeRedirectPath('//evil.example/phish?x=1'), '/evil.example/phish?x=1');
  assert.equal(safeRedirectPath('/\\evil.example/phish'), '/evil.example/phish');
  assert.equal(safeRedirectPath('https://evil.example/steal?a=1'), '/steal?a=1');
});

test('HTTP -> HTTPS uses canonical origin without :443, ignores spoofed Host, preserves path + query', async () => {
  await withServer({ forceHttps: true, canonicalOrigin: 'https://srca.life:443' }, async (req) => {
    const res = await req('/our-work/water?page=2&lang=en', { host: 'srca.life', 'x-forwarded-proto': 'http' });
    assert.equal(res.status, 301);
    assert.equal(res.headers.location, 'https://srca.life/our-work/water?page=2&lang=en');
    assert.ok(!res.headers.location.includes(':443'));

    const multiProto = await req('/about?a=1', { host: 'evil.example', 'x-forwarded-proto': 'http, https' });
    assert.equal(multiProto.status, 301);
    assert.equal(multiProto.headers.location, 'https://srca.life/about?a=1');
  });
});

test('www.<host> -> apex 301/308 preserves path + query over HTTP and HTTPS', async () => {
  await withServer({ forceHttps: true, canonicalOrigin: 'https://srca.life' }, async (req) => {
    const httpsWww = await req('/businesses?island=malaita&page=3', { host: 'www.srca.life', 'x-forwarded-proto': 'https' });
    assert.equal(httpsWww.status, 301);
    assert.equal(httpsWww.headers.location, 'https://srca.life/businesses?island=malaita&page=3');

    const httpsWwwPort = await req('/privacy', { host: 'WWW.SRCA.LIFE:443', 'x-forwarded-proto': 'https' });
    assert.equal(httpsWwwPort.status, 301);
    assert.equal(httpsWwwPort.headers.location, 'https://srca.life/privacy');

    const httpWww = await req('/contact?topic=partner', { host: 'www.srca.life', 'x-forwarded-proto': 'http' });
    assert.equal(httpWww.status, 301);
    assert.equal(httpWww.headers.location, 'https://srca.life/contact?topic=partner');

    // Non-GET/HEAD uses 308 so clients preserve method and request body.
    const postWww = await req('/api/inquiries', { host: 'www.srca.life', 'x-forwarded-proto': 'https' }, 'POST');
    assert.equal(postWww.status, 308);
    assert.equal(postWww.headers.location, 'https://srca.life/api/inquiries');
  });
});

test('canonical HTTPS passes through (no loop), /health is skipped, forceHttps=false only redirects www', async () => {
  await withServer({ forceHttps: true, canonicalOrigin: 'https://srca.life' }, async (req) => {
    const ok = await req('/about?v=1', { host: 'srca.life', 'x-forwarded-proto': 'https' });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.location, undefined);

    const health = await req('/health', { host: 'www.srca.life', 'x-forwarded-proto': 'http' });
    assert.equal(health.status, 200);
  });

  await withServer({ forceHttps: false, canonicalOrigin: 'https://srca.life' }, async (req) => {
    const httpApex = await req('/about', { host: 'srca.life', 'x-forwarded-proto': 'http' });
    assert.equal(httpApex.status, 200);

    const httpWww = await req('/about?q=1', { host: 'www.srca.life', 'x-forwarded-proto': 'http' });
    assert.equal(httpWww.status, 301);
    assert.equal(httpWww.headers.location, 'https://srca.life/about?q=1');
  });

  // When canonicalOrigin itself starts with www., wwwHost is disabled (no loop).
  await withServer({ forceHttps: true, canonicalOrigin: 'https://www.srca.life' }, async (req) => {
    const ok = await req('/about', { host: 'www.srca.life', 'x-forwarded-proto': 'https' });
    assert.equal(ok.status, 200);
  });
});

test('fallback without canonical origin strips :443/:80, rejects bad Host, and blocks open redirects', async () => {
  await withServer({ forceHttps: true, canonicalOrigin: '' }, async (req) => {
    const with443 = await req('/map?z=7', { host: 'srca.life:443', 'x-forwarded-proto': 'http' });
    assert.equal(with443.status, 301);
    assert.equal(with443.headers.location, 'https://srca.life/map?z=7');

    const with80 = await req('/map?z=7', { host: 'srca.life:80', 'x-forwarded-proto': 'http' });
    assert.equal(with80.status, 301);
    assert.equal(with80.headers.location, 'https://srca.life/map?z=7');

    const badHost = await req('/map', { host: 'evil.example/inject', 'x-forwarded-proto': 'http' });
    assert.equal(badHost.status, 400);
  });

  await withServer({ forceHttps: true, canonicalOrigin: 'https://srca.life' }, async (req) => {
    const doubleSlash = await req('//evil.example/login?next=/', { host: 'www.srca.life', 'x-forwarded-proto': 'https' });
    assert.equal(doubleSlash.status, 301);
    assert.equal(doubleSlash.headers.location, 'https://srca.life/evil.example/login?next=/');
    assert.equal(new URL(doubleSlash.headers.location).origin, 'https://srca.life');
  });
});
