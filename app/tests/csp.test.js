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

// 08.5: /field answers with the shell itself. A 301 to /field/ cost one extra
// 2 s round trip on Slow 3G before first paint.
test('/field serves the shell with no redirect and the strict field CSP', async () => {
  const page = await anon.get('/field');
  assert.equal(page.status, 200, '/field must not redirect');
  assert.match(page.text, /<title>SR&amp;C Field<\/title>/);
  const csp = page.headers.get('content-security-policy') || '';
  assert.equal(directive(csp, 'script-src'), "script-src 'self'");
  assert.equal(directive(csp, 'style-src'), "style-src 'self'");
  assert.doesNotMatch(csp, /cdnjs|unpkg|jsdelivr|unsafe-inline|nonce-/);
  const slash = await anon.get('/field/');
  assert.equal(slash.status, 200);
  assert.equal(page.text, slash.text, '/field and /field/ serve the same shell');
});
