'use strict';

/**
 * Donor pathway honesty & non-payment checks (B4, Plan 12 Slice 1; CL-B09, CL-B12).
 *
 *   - /get-involved/donor states that no payment is collected online.
 *   - No card fields, checkout forms, or tax-deductibility promises appear.
 *   - Donor inquiry prefill (inquiry_type=donor) and pillar preselect still work.
 */

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let anon;

before(async () => {
  await h.start();
  anon = h.client();
});

after(() => h.stop());

test('/get-involved/donor explains non-payment inquiry flow with no card fields or tax promises', async () => {
  const res = await anon.get('/get-involved/donor?pillar=education');
  assert.equal(res.status, 200);
  assert.match(res.text, /don&#39;t take gifts online yet|do not collect payment online/i);
  assert.match(res.text, /starts a conversation/i);
  assert.match(res.text, /<input[^>]+name="inquiry_type"[^>]+value="donor"/);
  assert.doesNotMatch(res.text, /card.?number|cvv|stripe|tax-deductible/i);
});

test('home page links to /get-involved/donor without promising online checkout', async () => {
  const res = await anon.get('/');
  assert.equal(res.status, 200);
  assert.match(res.text, /href="\/get-involved\/donor"/);
  assert.match(res.text, /href="\/get-involved\/donor">Give or partner</);
});

test('every giving button says the same thing and says what happens next', async () => {
  const res = await anon.get('/');
  assert.equal(res.status, 200);
  assert.doesNotMatch(res.text, /Support our work/);
  // Header button, phone panel button and the Give column link all use one label.
  assert.ok((res.text.match(/>Give or partner/g) || []).length >= 2);
  // Short phone button beside Menu, so giving is not hidden in the panel.
  assert.match(res.text, /class="btn btn--donate header-give"[^>]*>Give<\/a>/);
  assert.match(res.text, /no payment is taken here/);
  assert.match(res.text, /href="\/accountability">See how money is tracked/);
});

test('donor page leads with an honest trust callout that links to accountability', async () => {
  const res = await anon.get('/get-involved/donor');
  assert.equal(res.status, 200);
  const i = res.text.indexOf('trust-callout');
  assert.ok(i > 0 && i < res.text.indexOf('inquiry-form'), 'callout comes before the form');
  assert.match(res.text, /do not take online card gifts yet/i);
  assert.match(res.text, /aims to reply within 5 business days/);
  assert.match(res.text, /href="\/accountability"/);
});

test('accountability and pillar pages show live result cards, an SVG chart and the map banner', async () => {
  for (const url of ['/accountability', '/our-work/education']) {
    const res = await anon.get(url);
    assert.equal(res.status, 200);
    assert.match(res.text, /class="result-card"/);
    assert.match(res.text, /Reported reach by program/);
    assert.match(res.text, /<svg[^>]+class="reach-chart__svg"|No reported reach counts to chart yet/);
    assert.match(res.text, /href="\/map"[^>]*>[\s\S]*Explore the Impact Map/);
  }
});

test('donor page and accountability page render the native FAQ accordion', async () => {
  for (const url of ['/get-involved/donor', '/accountability']) {
    const res = await anon.get(url);
    assert.equal(res.status, 200, url);
    assert.match(res.text, /data-faq/, url);
    assert.equal((res.text.match(/<details class="faq__item"/g) || []).length, 4, url);
    assert.match(res.text, /donate by credit card online yet/i, url);
    assert.match(res.text, /href="\/accountability"/, url);
    assert.doesNotMatch(res.text, /tax-deductible/i, url);
  }
});

test('/contact shows both time zone cards and three pathway cards', async () => {
  const res = await anon.get('/contact');
  assert.equal(res.status, 200);
  assert.match(res.text, /data-tz="Pacific\/Guadalcanal"/);
  assert.match(res.text, /data-tz="America\/Denver"/);
  for (const p of ['donor', 'university', 'business']) {
    assert.match(res.text, new RegExp(`class="contact-path" href="/get-involved/${p}"`));
  }
  assert.match(res.text, /aims to reply within 5 business days/);
  assert.match(res.text, /<h2>Named point of contact<\/h2>/);
  assert.match(res.text, /<form[^>]+action="\/api\/inquiries"/);
});
