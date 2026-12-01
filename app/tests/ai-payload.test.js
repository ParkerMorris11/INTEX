'use strict';

/**
 * What would actually be sent to Bedrock. AI is switched on for this file only,
 * with a stub client in place of the real SDK, and a public inquiry full of
 * personal details is posted. The serialized request must contain only the
 * resolved / validated categories and counts.
 */
const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const bedrock = require('../src/services/ai/bedrock');

const sent = [];
class ConverseCommand {
  constructor(input) {
    this.input = input;
  }
}
const stubClient = {
  async send(cmd) {
    sent.push(cmd.input);
    return {
      output: { message: { content: [{ text: '{"suggested_inquiry_type":"donor","suggested_pillar_slug":"education-support","is_spam_suspected":false}' }] } },
      usage: { inputTokens: 1, outputTokens: 1 },
    };
  },
};

let oldSettings;
before(async () => {
  await h.start();
  oldSettings = (await h.db.query('SELECT ai_enabled, triage_enabled FROM ai_settings WHERE id = 1')).rows[0];
  await h.db.query('UPDATE ai_settings SET ai_enabled = TRUE, triage_enabled = TRUE WHERE id = 1');
  bedrock._setTestClient(stubClient, { ConverseCommand });
});
after(async () => {
  bedrock._setTestClient(null, null);
  if (oldSettings) {
    await h.db.query('UPDATE ai_settings SET ai_enabled = $1, triage_enabled = $2 WHERE id = 1',
      [oldSettings.ai_enabled, oldSettings.triage_enabled]);
  }
  await h.stop();
});

test('AI is off by default in a fresh settings row', async () => {
  const { rows } = await h.db.query("SELECT column_default FROM information_schema.columns WHERE table_name = 'ai_settings' AND column_name = 'ai_enabled'");
  assert.match(rows[0].column_default, /false/i);
});

test('the Bedrock request holds only resolved and validated values, never text or contact details', async () => {
  const email = h.trackContactEmail(`ai-payload-${h.RUN}@example.org`);
  const res = await h.client().postJson('/api/inquiries', {
    full_name: 'Anna Fielding',
    email,
    phone: '+677 7412345',
    organization: 'Fielding Family Trust',
    message: 'My name is Anna Fielding, call me on 555 123 4567. Secret phrase: purple-otter.',
    inquiry_type: 'donor',
    pillars: ['anna-fielding-555', 'job-creation', 'education-support'],
    support_types: ['one_time_gift', 'anna_fielding'],
    giving_range: '$1,000 - $4,999',
    consent_to_contact: true,
  });
  assert.equal(res.status, 201, res.text);
  assert.equal(sent.length, 1, 'one model call');

  const request = JSON.stringify(sent[0]);
  for (const bad of ['Anna', 'Fielding', 'anna', '555', '7412345', 'purple-otter', 'Trust', 'example.org', email]) {
    assert.ok(!request.includes(bad), `request contains "${bad}"`);
  }
  const prompt = sent[0].messages[0].content[0].text;
  const facts = JSON.parse(prompt.slice(prompt.indexOf('Inquiry facts: ') + 'Inquiry facts: '.length));
  assert.deepEqual(facts, {
    inquiry_type: 'donor',
    pillar: 'education-support', // the retired job-creation box is ignored
    support_types: ['one_time_gift'],
    giving_range: '$1,000 - $4,999',
    message_length: 79,
    link_count: 0,
  });
});
