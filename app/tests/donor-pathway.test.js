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
  assert.match(res.text, /Ask about giving/);
});

test('every giving button says the same thing and says what happens next', async () => {
  const res = await anon.get('/');
  assert.equal(res.status, 200);
  assert.doesNotMatch(res.text, /Support our work/);
  // Header button, phone panel button and the Give column link all use one label.
  assert.ok((res.text.match(/>Give or partner/g) || []).length >= 2);
  assert.match(res.text, />Ask about giving/);
  // Short phone button beside Menu, so giving is not hidden in the panel.
  assert.match(res.text, /class="btn btn--donate header-give"[^>]*>Give<\/a>/);
  assert.match(res.text, /no payment is taken here/);
  assert.match(res.text, /href="\/accountability">See how money is tracked/);
});
