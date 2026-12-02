'use strict';

/**
 * Public UI overhaul, stage 1: the shared header and footer, and the lite home page.
 * Lite visitors get no video, no .mp4 and no call to the media host. The numbers and
 * the CMS hero text are still in the HTML.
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

test('lite home: 200, no video, no mp4, no media host, numbers and hero text present', async () => {
  const page = await anon.get('/', { headers: { cookie: 'srca_mode=lite' } });
  assert.equal(page.status, 200);
  assert.match(page.text, /<html[^>]*data-mode="lite"/);
  assert.doesNotMatch(page.text, /<video/i);
  assert.doesNotMatch(page.text, /\.mp4/i);
  assert.doesNotMatch(page.text, /media\.srca\.life/i);
  assert.doesNotMatch(page.text, /data-media-host/);
  assert.match(page.text, /<h1[^>]*id="hero-title"[^>]*>[^<]+<\/h1>/);
  assert.match(page.text, /class="figure__num/, 'the numbers panel renders its tiles');
  assert.match(page.text, /Our mission/);
});

test('header has the menu button with aria-expanded and aria-controls; skip link is first', async () => {
  const page = await anon.get('/about');
  assert.equal(page.status, 200);
  assert.match(page.text, /<button[^>]*class="nav-toggle"[^>]*aria-expanded="false"/);
  assert.match(page.text, /<button[^>]*aria-controls="mobile-panel"/);
  assert.ok(page.text.indexOf('skip-link') < page.text.indexOf('<header'), 'skip link comes before the header');
});

test('footer renders with its nav, legal row and the mode-link marker is only a comment', async () => {
  const page = await anon.get('/about');
  assert.match(page.text, /<footer[^>]*class="site-footer/);
  assert.match(page.text, /id="footer-nav"/);
  assert.match(page.text, /Staff sign in/);
  assert.match(page.text, /All money amounts on this site are in US dollars/);
  assert.doesNotMatch(page.text, /MODE LINKS GO HERE/, 'EJS comments never reach the page');
});
