'use strict';

/**
 * Public UI overhaul, stage 2: the inner pages (Our Work, About, Get Involved, Contact) share
 * the new page hero, skip link, and the Lite / Full links. Lite mode, no JavaScript needed.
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

const PAGES = [
  '/our-work/education',
  '/our-work/water-shelter',
  '/our-work/jobs',
  '/about',
  '/get-involved',
  '/get-involved/donor',
  '/get-involved/university',
  '/get-involved/business',
  '/contact',
];

for (const path of PAGES) {
  test(`lite ${path}: 200, one h1, skip link, Lite and Full links, no media host`, async () => {
    const page = await h.client().get(path, { headers: { cookie: 'srca_mode=lite' } });
    assert.equal(page.status, 200);
    assert.match(page.text, /<html[^>]*data-mode="lite"/);
    assert.equal((page.text.match(/<h1[\s>]/g) || []).length, 1, 'exactly one h1');
    assert.match(page.text, /class="skip-link"/);
    assert.match(page.text, /href="\?lite=1"/);
    assert.match(page.text, /href="\?full=1"/);
    assert.match(page.text, /class="hero hero--page/);
    assert.match(page.text, /<header class="site-header" data-hero/);
    assert.doesNotMatch(page.text, /media\.srca\.life|\.mp4|<video/i);
    assert.doesNotMatch(page.text, /\sstyle="/, 'no inline style attributes');
  });
}

test('water and shelter page shows the cleared water tank photo; other pillars do not', async () => {
  const water = await anon.get('/our-work/water-shelter');
  assert.match(water.text, /water-tanks-donated-800\.jpg/);
  const edu = await anon.get('/our-work/education');
  assert.doesNotMatch(edu.text, /water-tanks-donated/);
});

test('contact keeps its form fields', async () => {
  const page = await anon.get('/contact');
  for (const name of ['full_name', 'email', 'message', 'consent_to_contact', 'website']) {
    assert.match(page.text, new RegExp(`name="${name}"`), name);
  }
  assert.match(page.text, /Content pending from SR&amp;C: a confirmed contact name/);
});
