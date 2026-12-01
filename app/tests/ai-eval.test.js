'use strict';

/**
 * AI accuracy harness: 30 labeled inquiries, and the privacy gate. The run
 * itself is offline (rules engine + scrubber); Bedrock is only called with --ai.
 */
require('./helpers'); // sets the test environment
const { test } = require('node:test');
const assert = require('node:assert/strict');
const harness = require('../scripts/evaluate_ai_triage');

test('the dataset has 30+ labeled inquiries with every field labeled', () => {
  const cases = harness.loadDataset();
  assert.ok(cases.length >= 30);
  for (const c of cases) {
    for (const f of ['inquiry_type', 'pillar', 'is_spam', 'value_tier']) assert.ok(f in c.expected, `#${c.id} ${f}`);
  }
});

test('no AI payload carries an email, phone, link or any of the 3 fixture names (0/30)', async () => {
  const r = await harness.main({ argv: [], log: () => {} });
  assert.equal(r.leaks, 0, JSON.stringify(r.cases.filter((c) => c.pii.length).map((c) => [c.id, c.pii])));
  assert.equal(r.rules.n, 30);
  assert.equal(r.rules.totals.value_tier, 30, 'value tier comes straight from the picked range');
});
