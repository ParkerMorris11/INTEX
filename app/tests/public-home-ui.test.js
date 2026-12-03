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
  assert.doesNotMatch(page.text, /footer-wordmark/, 'decorative oversized wordmark is removed');
  assert.doesNotMatch(page.text, /MODE LINKS GO HERE/, 'EJS comments never reach the page');
});

test('light version: no web fonts, no hero picture; full version loads the fonts up front', async () => {
  const lite = (await h.client().get('/', { headers: { cookie: 'srca_mode=lite' } })).text;
  assert.ok(!/<link[^>]+fonts\.googleapis\.com/.test(lite), 'lite must not link the web fonts');
  assert.ok(!lite.includes('hero-poster-sm.jpg'), 'lite must not load the hero picture');
  assert.ok(!lite.includes('/js/motion.js') && !lite.includes('/js/enhance.js'), 'lite must not load the motion or upgrade scripts');
  assert.ok(lite.includes('/js/site-nav.js'), 'lite keeps the menu script');
  assert.match(lite, /data-fonts="https:\/\/fonts\.googleapis\.com/, 'the fonts address is kept for a later upgrade');
  const full = (await h.client().get('/', { headers: { cookie: 'srca_mode=full' } })).text;
  assert.match(full, /<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com/);
  assert.ok(!full.includes('data-fonts='));
});

test('home ending: Give leads with a real button, partners follow, pillars are not numbered', async () => {
  const page = await anon.get('/');
  assert.equal(page.status, 200);
  const give = page.text.indexOf('class="give-block');
  const partners = page.text.indexOf('class="doors"');
  assert.ok(give > 0 && partners > give, 'Give block comes before the partner doors');
  assert.match(page.text, /class="btn btn--donate give-block__btn"[^>]*>Ask about giving<\/a>/);
  assert.doesNotMatch(page.text, /There are three easy ways to help/);
  assert.doesNotMatch(page.text, /pillar-band__index[^>]*>\s*0\d/, 'no 01/02/03 numbering on the pillars');
});

test('home copy: plain stat label, no hard-coded month in the footnote, one Privacy link, sentence-case nav', async () => {
  const page = await anon.get('/');
  assert.equal(page.status, 200);
  assert.match(page.text, /Water and hygiene stations built/);
  assert.doesNotMatch(page.text, /November 2026, entered by our team/);
  assert.match(page.text, /Counted from field reports that SR&amp;C reviewers have approved\. Updated/);
  assert.equal((page.text.match(/>Privacy<\/a>/g) || []).length, 1, 'Privacy appears once in the footer');
  assert.match(page.text, />Impact map<\/a>/);
  assert.doesNotMatch(page.text, /<blockquote class="mission__quote"/, 'mission is a statement, not a quotation');
  assert.match(page.text, />Get involved<\/a>/);
  assert.doesNotMatch(page.text, />Impact Map<\/a>/);
});
