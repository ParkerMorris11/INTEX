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

test('lite home: no big photo grid, no hero mp4, motion still included', async () => {
  // A fresh client each time. A shared client keeps the session cookie and
  // would replace the mode cookie on the next request.
  const lite = await h.client().get('/', { headers: { cookie: 'srca_mode=lite' } });
  const full = await h.client().get('/', { headers: { cookie: 'srca_mode=full' } });
  assert.equal(lite.status, 200);
  assert.equal(full.status, 200);
  assert.match(lite.text, /data-mode="lite"/);
  assert.match(full.text, /hero-1440\.v2\.mp4/, 'the full home still has the hero video');

  const storyAt = lite.text.indexOf('class="story-row"');
  const afterGrid = lite.text.indexOf('id="need"');
  assert.ok(storyAt > -1 && afterGrid > storyAt, 'the story row is still on the page');
  const grid = lite.text.slice(storyAt, afterGrid);
  assert.doesNotMatch(grid, /<img/i, 'lite story row has no photo grid');
  assert.doesNotMatch(lite.text, /\/photos\//, 'lite does not request the large photos');
  assert.match(grid, /The tank up the hill/, 'the story text stays');

  assert.doesNotMatch(lite.text, /\.mp4/i, 'lite does not request a hero video');
  assert.doesNotMatch(lite.text, /<video/i, 'lite does not include the hero video');

  const liteMotion = lite.text.match(/src="(\/js\/home-preview\.js[^"]*)"/);
  const fullMotion = full.text.match(/src="(\/js\/home-preview\.js[^"]*)"/);
  assert.ok(liteMotion && fullMotion, 'home motion script is included');
  assert.equal(liteMotion[1], fullMotion[1], 'lite uses the same motion script as the full home');
  assert.match(lite.text, /data-reveal/, 'the motion hooks are still in the page');
});

test('lite home: 200, no video, no mp4, no media host, numbers and hero text present', async () => {
  const page = await anon.get('/', { headers: { cookie: 'srca_mode=lite' } });
  assert.equal(page.status, 200);
  assert.match(page.text, /<html[^>]*data-mode="lite"/);
  assert.doesNotMatch(page.text, /<video/i);
  assert.doesNotMatch(page.text, /\.mp4/i);
  assert.doesNotMatch(page.text, /hero-play/, 'lite has no play control');
  assert.match(page.text, /\/img\/hero-poster-sm\.jpg/, 'lite keeps one small hero still');
  assert.doesNotMatch(page.text, /\/media\/hero-poster\.jpg/, 'lite does not load the large hero still');
  assert.doesNotMatch(page.text, /\/photos\//, 'lite does not load the large photos');
  assert.match(page.text, /\/js\/home-preview\.js/, 'lite keeps the home motion');
  assert.doesNotMatch(page.text, /media\.srca\.life/i);
  assert.doesNotMatch(page.text, /data-media-host/);
  assert.match(page.text, /<h1[^>]*id="hero-title"/);
  assert.match(page.text, /Clean water\./);
  assert.match(page.text, /class="hero-stat"/, 'the live school count sits in the hero');
  assert.match(page.text, /Need, then a real chance/);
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

test('light version: no web fonts, one small hero still; full version loads the fonts up front', async () => {
  const lite = (await h.client().get('/', { headers: { cookie: 'srca_mode=lite' } })).text;
  assert.ok(!/<link[^>]+fonts\.googleapis\.com/.test(lite), 'lite must not link the web fonts');
  assert.ok(lite.includes('/img/hero-poster-sm.jpg'), 'lite keeps the small hero still');
  assert.ok(!lite.includes('/media/hero-poster.jpg'), 'lite does not load the large hero still');
  assert.ok(!lite.includes('/photos/'), 'lite does not load the photo files');
  assert.ok(!lite.includes('/js/enhance.js'), 'lite does not load the upgrade script');
  assert.ok(lite.includes('/js/home-preview.js'), 'lite keeps the same home motion as the full home');
  assert.ok(!lite.includes('/js/site-nav.js'), 'home does not load the unused header script');
  assert.match(lite, /data-fonts="https:\/\/fonts\.googleapis\.com/, 'the fonts address is kept for a later upgrade');
  const full = (await h.client().get('/', { headers: { cookie: 'srca_mode=full' } })).text;
  assert.match(full, /<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com/);
  assert.ok(!full.includes('data-fonts='));
  assert.match(full, /<button type="button" class="hero-play" hidden aria-label="Play video"><\/button>/);
  assert.match(full, /media\.srca\.life\/hero\/hero-1080\.v2\.mp4/);
  assert.match(full, /media\.srca\.life\/hero\/hero-720\.v2\.mp4/);
  assert.match(full, /poster="https:\/\/media\.srca\.life\/hero\/hero-poster\.v2\.jpg"/);
  assert.match(full, /preload="metadata"/);
  assert.match(full, /\/js\/home-preview\.js/, 'full home keeps the same motion');
  assert.match(full, /\/photos\/hands-on\.webp/, 'full home keeps the photos');
  assert.match(full, /hero-1440\.v2\.mp4/, 'full home keeps the hero video');
});

test('home uses the merged preview: hero, about, programs, stories, founders, FAQ', async () => {
  const page = await anon.get('/');
  assert.equal(page.status, 200);
  assert.match(page.text, /href="\/css\/home-preview\.css(?:\?v=[^"]*)?"/);
  assert.match(page.text, /Open schools\./);
  assert.match(page.text, /Steady jobs\./);
  assert.match(page.text, /A Honiara team, close to the work/);
  assert.match(page.text, /Three kinds of work/);
  assert.match(page.text, /The work, up close/);
  assert.match(page.text, /Corey and Janis Lindley/);
  assert.match(page.text, /Before you write/);
  assert.match(page.text, /Together, we rise with dignity\./);
  assert.match(page.text, /href="\/get-involved\/donor">Give or partner/);
  assert.match(page.text, /href="\/map">Impact map<\/a>/);
  assert.doesNotMatch(page.text, /class="site-header"/, 'home does not also render the older public header');
});

test('home pillar cards show per-pillar as-of dates and distinguish unavailable vs zero reports', async () => {
  const ejs = require('ejs');
  const path = require('node:path');
  const viewPath = path.join(__dirname, '..', 'src', 'views', 'public', 'home.ejs');
  const html = await ejs.renderFile(viewPath, {
    title: 'Home',
    currentPath: '/',
    assetVersion: 'test',
    siteNav: require('../src/config/siteNav'),
    siteMode: 'auto',
    cms: { hero: { title: 'Custom Title', body_text: 'Body', cta_label: 'Custom CTA', cta_url: '/contact' } },
    stats: null,
    pillarCopy: {
      education: { title: 'Education', tagline: 't', intro: 'i', peopleLabel: 'students' },
      'water-shelter': { title: 'Water', tagline: 't', intro: 'i', peopleLabel: 'people' },
      jobs: { title: 'Jobs', tagline: 't', intro: 'i', peopleLabel: 'workers' },
    },
    pillarStats: {
      education: { people: 55, entries: 3, asOf: '2026-11-20', asOfLabel: 'Nov 20, 2026' },
      'water-shelter': { people: 0, entries: 0, asOf: null, asOfLabel: null },
      jobs: null,
    },
  });
  assert.match(html, /href="\/contact">Custom CTA/, 'published CMS hero CTA renders');
  assert.match(html, /55<\/span> students · as of <time datetime="2026-11-20">Nov 20, 2026<\/time>/);
  assert.match(html, /No approved reports yet\./);
  assert.match(html, /Counts temporarily unavailable\./);
});

test('home copy: plain stat label, no hard-coded month in the footnote, one Privacy link, sentence-case nav', async () => {
  const page = await anon.get('/');
  assert.equal(page.status, 200);
  assert.match(page.text, /Water and hygiene stations built/);
  assert.doesNotMatch(page.text, /November 2026, entered by our team/);
  assert.match(page.text, /As of <time[^>]*>[^<]+<\/time>\. Counted from field reports that SR&amp;C reviewers have approved\./);
  assert.equal((page.text.match(/>Privacy<\/a>/g) || []).length, 1, 'Privacy appears once in the footer');
  assert.match(page.text, />Impact map<\/a>/);
  assert.doesNotMatch(page.text, /<blockquote class="mission__quote"/, 'mission is a statement, not a quotation');
  assert.match(page.text, />Give or partner/);
  assert.doesNotMatch(page.text, />Impact Map<\/a>/);
});
