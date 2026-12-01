'use strict';

/**
 * scrubText(): the safety net for free text, in case message text is ever sent
 * to the AI (it is NOT by default). Pattern-based, so it cannot catch every
 * name; the last test pins the known misses so nobody over-claims.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scrubText, sanitizeInquiryForAI } = require('../src/services/ai/piiScrubber');

function removes(text, ...secrets) {
  const out = scrubText(text);
  for (const s of secrets) assert.ok(!out.includes(s), `"${s}" survived: ${out}`);
  return out;
}

test('"my name is", "I am", "I\'m", "this is" followed by a name', () => {
  removes('Hello, my name is Grace Waleanisia and I teach.', 'Grace', 'Waleanisia');
  removes('my name is grace and I would like to help', 'grace');
  removes('My name is Sarah.', 'Sarah');
  removes("I am Joseph and I give monthly.", 'Joseph');
  removes("I'm Talia Brooks, a nurse.", 'Talia', 'Brooks');
  removes('I’m Talia, a nurse.', 'Talia');
  removes('This is Nathaniel Kere calling.', 'Nathaniel', 'Kere');
  assert.match(scrubText('my name is grace and I would like to help'), /and I would like to help/);
});

test('titles Mr / Mrs / Ms / Dr before a name', () => {
  removes('Please ask Mr. Pitakaka about it.', 'Pitakaka');
  removes('we met Mrs Lindgren there', 'Lindgren');
  removes('Ms. Aiko Tanabe will follow up.', 'Aiko', 'Tanabe');
  removes("say hi to Dr O'Brien", "O'Brien");
});

test('sign-offs: "Thanks, X", "Regards, X", on the same or the next line, and "- X"', () => {
  removes('Can you send the report? Thanks, Marcus', 'Marcus');
  removes('Looking forward.\nRegards,\nPriya Natarajan', 'Priya', 'Natarajan');
  removes('Kind regards, Devon', 'Devon');
  removes('Best,\nLeilani', 'Leilani');
  removes('thank you - Oluwaseun', 'Oluwaseun');
  removes('Count me in.\n- Hannah', 'Hannah');
});

test('capitalized First Last pairs in the middle of a sentence', () => {
  removes('Yesterday Bruno Castellanos told us about you.', 'Bruno', 'Castellanos');
  removes('We were referred by Ingrid Solheim last week.', 'Ingrid', 'Solheim');
  removes('Our contact is James T. Kirkwood.', 'James', 'Kirkwood');
});

test('email, phone and link scrubbing still work', () => {
  const out = removes(
    'Write ana.k@example.org or call +677 7412345 or 801-555-0142, see https://x.example/me',
    'ana.k', '7412345', '555-0142', 'x.example'
  );
  assert.match(out, /\[REDACTED_EMAIL\]/);
  assert.match(out, /\[REDACTED_PHONE\]/);
  assert.match(out, /\[REDACTED_LINK\]/);
});

test('ordinary wording and common place names are left alone', () => {
  for (const text of [
    'Is SR&C registered in the Solomon Islands?',
    'I am happy to help. I am a retired teacher.',
    'We fund programs in the South Pacific and New Zealand.',
    'Thank you. We love what you do. Please send the annual report.',
    'Returned missionary from Honiara, fluent in Pijin, would love to volunteer.',
    'How do you decide which families get WASH stations?',
  ]) {
    assert.equal(scrubText(text), text);
  }
  assert.equal(scrubText(''), '');
  assert.equal(scrubText(null), '');
});

test('known misses (documented in docs/ai/AI_ACCURACY_REPORT.md)', () => {
  for (const [text, name] of [
    ['Josephine asked me to write.', 'Josephine'], // a single name with no cue
    ['Ruth Manele sent me.', 'Ruth'], // first name of a pair at the start of a sentence
    ['my friend peter kama says hello', 'peter kama'], // no capitals, no cue
  ]) {
    assert.ok(scrubText(text).includes(name), `now caught, update the docs: ${text}`);
  }
});

test('message text is never part of the AI payload, even if asked for', () => {
  const inquiry = { inquiry_type: 'donor', message: 'My name is Grace.' };
  assert.equal('message' in sanitizeInquiryForAI(inquiry), false);
  assert.equal('message' in sanitizeInquiryForAI(inquiry, { includeMessage: true }), false);
  assert.doesNotMatch(scrubText(inquiry.message), /Grace/);
});

test('the AI payload keeps only known values: anything else is dropped at the sink', () => {
  const payload = sanitizeInquiryForAI({
    inquiry_type: 'anna@example.org',
    pillar: 'Call Anna Fielding 555 123 4567',
    support_types: ['mentoring', 'anna_fielding', 'mentoring', 42],
    giving_range: '$12,345 exactly',
    message: 'see https://example.org and www.example.org',
    full_name: 'Anna Fielding',
    email: 'anna@example.org',
  });
  assert.deepEqual(payload, {
    inquiry_type: 'other', pillar: null, support_types: ['mentoring'], giving_range: null,
    message_length: 43, link_count: 2,
  });
});
