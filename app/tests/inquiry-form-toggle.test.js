'use strict';

/**
 * /contact progressive-enhancement toggle (public/js/inquiry-form.js), run in
 * Node with a tiny fake DOM. Proves the client rules match the server's
 * inquiryValidation.js for every inquiry type, and that switching types
 * hides, disables and clears the fields the server would reject.
 * No database needed.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { fieldState, init } = require('../public/js/inquiry-form');
const { ORG_REQUIRED_TYPES, GIVING_ALLOWED_TYPES, conditionalRuleError } = require('../src/services/inquiryValidation');
const { INQUIRY_TYPES } = require('../src/services/triageRules');

test('client field rules match the server rules for every inquiry type', () => {
  for (const type of INQUIRY_TYPES) {
    const s = fieldState(type);
    assert.equal(s.requireOrg, ORG_REQUIRED_TYPES.includes(type), `${type}: organization required`);
    assert.equal(s.showGiving, GIVING_ALLOWED_TYPES.includes(type), `${type}: giving_range shown`);
    assert.equal(s.showUniversity, type === 'university', `${type}: university_program shown`);
    // Anything the client shows, the server accepts; anything it hides, the server rejects.
    const base = { inquiryType: type, organization: 'TEST Org' };
    assert.equal(conditionalRuleError({ ...base, givingRange: '$1-$99' }) === null, s.showGiving, `${type}: giving agrees`);
    assert.equal(conditionalRuleError({ ...base, universityProgram: 'IS 403' }) === null, s.showUniversity, `${type}: program agrees`);
  }
});

// Minimal DOM: elements keyed by the exact selectors inquiry-form.js uses.
function fakeForm() {
  const el = (props = {}) => ({ hidden: false, disabled: false, required: false, value: '', textContent: '', ...props });
  const select = el({ value: 'other', listeners: {}, addEventListener(ev, fn) { this.listeners[ev] = fn; } });
  const giving = el({ value: '$1-$99' });
  const program = el({ value: 'IS 403' });
  const givingWrap = el({ querySelector: (q) => (q === 'select[name="giving_range"]' ? giving : null) });
  const programWrap = el({ querySelector: (q) => (q === 'input[name="university_program"]' ? program : null) });
  const org = el();
  const orgLabel = el({ textContent: 'Organization' });
  const orgHint = el();
  const map = {
    'select[name="inquiry_type"]': select,
    '[data-conditional="giving_range"]': givingWrap,
    '[data-conditional="university_program"]': programWrap,
    'input[name="organization"]': org,
    '[data-org-label]': orgLabel,
    '[data-org-hint]': orgHint,
  };
  const form = { querySelector: (q) => map[q] || null };
  const doc = { querySelectorAll: (q) => (q === 'form.inquiry-form' ? [form] : []) };
  return { doc, select, giving, program, givingWrap, programWrap, org, orgLabel, orgHint };
}

test('init hides disallowed fields for the default type, and change events toggle them', () => {
  const f = fakeForm();
  init(f.doc);

  // Default "other": both conditional fields hidden, disabled and cleared; org optional.
  assert.equal(f.givingWrap.hidden, true);
  assert.equal(f.giving.disabled, true);
  assert.equal(f.giving.value, '');
  assert.equal(f.programWrap.hidden, true);
  assert.equal(f.program.disabled, true);
  assert.equal(f.program.value, '');
  assert.equal(f.org.required, false);
  assert.equal(f.orgHint.textContent, '(optional)');

  // University: program shown, giving hidden, org required and relabelled.
  f.select.value = 'university';
  f.select.listeners.change();
  assert.equal(f.programWrap.hidden, false);
  assert.equal(f.program.disabled, false);
  assert.equal(f.givingWrap.hidden, true);
  assert.equal(f.org.required, true);
  assert.equal(f.orgLabel.textContent, 'University or school');
  assert.equal(f.orgHint.textContent, '(required)');

  // Donor: giving shown, program hidden, org optional.
  f.select.value = 'donor';
  f.select.listeners.change();
  assert.equal(f.givingWrap.hidden, false);
  assert.equal(f.giving.disabled, false);
  assert.equal(f.programWrap.hidden, true);
  assert.equal(f.org.required, false);
  assert.equal(f.orgLabel.textContent, 'Organization');
});
