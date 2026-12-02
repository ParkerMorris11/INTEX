'use strict';

/**
 * The optional AI helper must never block or lose an inquiry (spec: "Unavailable,
 * using rules"). Each case posts one inquiry through the real public endpoint with
 * a stub model client and checks what was stored. Settings and the stub are put
 * back in after(), so other files see AI off.
 *
 * Status words come from bedrock.suggestTriage / migration 006:
 *   inquiries.ai_triage_status: off | unavailable | limit_reached | completed
 *   ai_call_logs.status:        success | timeout | error | limit_reached
 */
const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const bedrock = require('../src/services/ai/bedrock');

class ConverseCommand {
  constructor(input) { this.input = input; }
}

let calls = [];
let behaviour = async () => { throw new Error('no behaviour set'); };
const stubClient = {
  async send(cmd) {
    calls.push(cmd.input);
    return behaviour(cmd);
  },
};
const reply = (text) => ({
  output: { message: { content: [{ text }] } },
  usage: { inputTokens: 1, outputTokens: 1 },
});

let oldSettings;
let anon;
let ipCounter = 0;
const savedIds = [];

before(async () => {
  await h.start();
  anon = h.client();
  oldSettings = (await h.db.query(
    'SELECT ai_enabled, triage_enabled, monthly_call_limit, triage_timeout_ms FROM ai_settings WHERE id = 1'
  )).rows[0];
  bedrock._setTestClient(stubClient, { ConverseCommand });
});
after(async () => {
  bedrock._setTestClient(null, null);
  if (savedIds.length) await h.db.query('DELETE FROM ai_call_logs WHERE inquiry_id = ANY($1::int[])', [savedIds]);
  if (oldSettings) {
    await h.db.query(
      'UPDATE ai_settings SET ai_enabled = $1, triage_enabled = $2, monthly_call_limit = $3, triage_timeout_ms = $4 WHERE id = 1',
      [oldSettings.ai_enabled, oldSettings.triage_enabled, oldSettings.monthly_call_limit, oldSettings.triage_timeout_ms]
    );
  }
  await h.stop();
});

async function setAi(on, { limit = 500, timeoutMs = 3000 } = {}) {
  await h.db.query(
    'UPDATE ai_settings SET ai_enabled = $1, triage_enabled = TRUE, monthly_call_limit = $2, triage_timeout_ms = $3 WHERE id = 1',
    [on, limit, timeoutMs]
  );
  calls = [];
}

// Obviously synthetic contact details, built at run time.
function fakePerson(tag) {
  return {
    name: `Zed Fallbacktest${tag}`,
    email: h.trackContactEmail(`aifb-${tag}-${h.RUN}@example.org`),
    phone: `+1 ${['5', '5', '5'].join('')} ${['0', '1', '9', '9'].join('')}`,
    link: `https://fallback-${tag}.example.net/page`,
  };
}

/** Post one donor inquiry; return the response, the stored row, its rules owner and its call logs. */
async function postInquiry(tag) {
  const p = fakePerson(tag);
  const started = Date.now();
  ipCounter += 1;
  const res = await anon.postJson('/api/inquiries', {
    full_name: p.name,
    email: p.email,
    phone: p.phone,
    country_state: 'Utah, USA',
    organization: `Fallbacktest ${tag} Org`,
    message: `Please call ${p.name}. See ${p.link} for details. Code ${tag}-${h.RUN}.`,
    inquiry_type: 'donor',
    pillars: ['education'],
    support_types: ['one_time_gift'],
    giving_range: '$1,000 - $4,999',
    consent_to_contact: true,
  }, { ip: `10.77.${ipCounter}.9` });
  const elapsedMs = Date.now() - started;
  assert.equal(res.status, 201, res.text);
  const { rows } = await h.db.query(
    `SELECT i.id, i.inquiry_type, i.pillar_id, i.owner_user_id, i.triage_source, i.triage_rule_id,
            i.ai_triage_status, i.ai_triage_json, i.ai_model_used, i.ai_processed_at,
            (SELECT r.owner_user_id FROM triage_rule_for(i.inquiry_type, i.pillar_id) r LIMIT 1) AS rule_owner,
            (SELECT r.id FROM triage_rule_for(i.inquiry_type, i.pillar_id) r LIMIT 1) AS rule_id,
            (SELECT p2.id FROM pillars p2 WHERE p2.slug = 'education') AS education_id
       FROM inquiries i JOIN contacts c ON c.id = i.contact_id
      WHERE c.email = lower($1)`, [p.email]
  );
  assert.equal(rows.length, 1, 'the inquiry was saved');
  savedIds.push(rows[0].id);
  const logs = (await h.db.query(
    'SELECT status, workflow_type, error_message FROM ai_call_logs WHERE inquiry_id = $1 ORDER BY id', [rows[0].id]
  )).rows;
  return { res, row: rows[0], logs, person: p, elapsedMs };
}

/** What every fallback must keep: normal success, rules decide type, pillar and owner. */
function assertRulesStand({ res, row }) {
  assert.equal(res.status, 201, res.text);
  assert.ok(!/error|exception|stack/i.test(res.text), 'no error page or message');
  assert.equal(row.triage_source, 'rules');
  assert.equal(row.inquiry_type, 'donor');
  assert.equal(row.pillar_id, row.education_id);
  assert.ok(row.owner_user_id, 'has an owner');
  assert.equal(row.owner_user_id, row.rule_owner, 'owner comes from the rules table');
  assert.equal(row.triage_rule_id, row.rule_id);
}

function assertNothingPersonalSent(sentRequest, p) {
  const text = JSON.stringify(sentRequest);
  for (const bad of ['Zed', 'Fallbacktest', p.email, p.email.split('@')[0], p.phone, p.phone.replace(/\D/g, ''), 'fallback-', 'example.net', 'Please call']) {
    assert.ok(!text.includes(bad), `request contains "${bad}"`);
  }
}

test('AI off (default): the model is never called and no model-call row is logged', async () => {
  await setAi(false);
  behaviour = async () => { throw new Error('must not be called'); };
  const r = await postInquiry('off');
  assertRulesStand(r);
  assert.equal(calls.length, 0, 'stub client never called');
  assert.equal(r.row.ai_triage_status, 'off');
  assert.equal(r.row.ai_triage_json, null);
  assert.equal(r.logs.length, 0, 'no ai_call_logs row at all');
});

test('AI on, service down (send throws): rules stand, status unavailable, error logged', async () => {
  await setAi(true);
  behaviour = async () => { throw new Error('service down'); };
  const r = await postInquiry('down');
  assertRulesStand(r);
  assert.equal(calls.length, 1);
  assertNothingPersonalSent(calls[0], r.person);
  assert.equal(r.row.ai_triage_status, 'unavailable');
  assert.equal(r.row.ai_triage_json, null);
  assert.deepEqual(r.logs.map((l) => l.status), ['error']);
});

test('AI on, model never answers: request returns promptly, status unavailable, timeout logged', async () => {
  await setAi(true, { timeoutMs: 500 });
  behaviour = () => new Promise(() => {}); // never resolves
  const r = await postInquiry('slow');
  assertRulesStand(r);
  assert.equal(calls.length, 1);
  assertNothingPersonalSent(calls[0], r.person);
  assert.ok(r.elapsedMs < 2500, `returned in ${r.elapsedMs} ms`);
  assert.equal(r.row.ai_triage_status, 'unavailable');
  assert.equal(r.row.ai_triage_json, null);
  assert.deepEqual(r.logs.map((l) => l.status), ['timeout']);
});

test('AI on, model returns text that is not JSON: rules stand, status unavailable, error logged', async () => {
  await setAi(true);
  behaviour = async () => reply('Sorry, I cannot help with that.');
  const r = await postInquiry('prose');
  assertRulesStand(r);
  assert.equal(calls.length, 1);
  assert.equal(r.row.ai_triage_status, 'unavailable');
  assert.equal(r.row.ai_triage_json, null);
  assert.deepEqual(r.logs.map((l) => l.status), ['error']);
});

test('AI on, model returns JSON with a type and pillar outside the lists: suggestion values dropped, rules stand', async () => {
  await setAi(true);
  behaviour = async () => reply('{"suggested_inquiry_type":"billionaire","suggested_pillar_slug":"space-travel","is_spam_suspected":false}');
  const r = await postInquiry('offlist');
  assertRulesStand(r);
  assert.equal(calls.length, 1);
  // The off-list values never reach the inquiry: they become null in the stored suggestion.
  assert.notEqual(r.row.ai_triage_json && r.row.ai_triage_json.inquiry_type, 'billionaire');
  assert.equal(r.row.ai_triage_json.inquiry_type, null);
  assert.equal(r.row.ai_triage_json.pillar_slug, null);
  assert.ok(!JSON.stringify(r.row.ai_triage_json).includes('space-travel'));
  assert.deepEqual(r.logs.map((l) => l.status), ['success']);
});

test('AI on, monthly limit reached: model not called, status limit_reached, limit row logged', async () => {
  await setAi(true, { limit: 0 });
  behaviour = async () => { throw new Error('must not be called'); };
  const r = await postInquiry('limit');
  assertRulesStand(r);
  assert.equal(calls.length, 0, 'stub client never called');
  assert.equal(r.row.ai_triage_status, 'limit_reached');
  assert.equal(r.row.ai_triage_json, null);
  assert.deepEqual(r.logs.map((l) => l.status), ['limit_reached']);
  // A limit_reached row never reached the model, so it does not count against the limit.
  assert.equal(await h.db.query(
    "SELECT COUNT(*)::int AS n FROM ai_call_logs WHERE inquiry_id = $1 AND status IN ('success','timeout','error')", [r.row.id]
  ).then((q) => q.rows[0].n), 0);
});

test('AI on and working: suggestion is recorded, but the owner still comes from the rules table', async () => {
  await setAi(true);
  // The model suggests a different type and pillar than the rules used.
  behaviour = async () => reply('{"suggested_inquiry_type":"volunteer_mentor","suggested_pillar_slug":"job-creation","is_spam_suspected":false}');
  const r = await postInquiry('works');
  assertRulesStand(r); // type, pillar and owner are still the rules' (donor / education)
  assert.equal(calls.length, 1);
  assertNothingPersonalSent(calls[0], r.person);
  assert.equal(r.row.ai_triage_status, 'completed');
  assert.equal(r.row.ai_triage_json.inquiry_type, 'volunteer_mentor');
  assert.equal(r.row.ai_triage_json.pillar_slug, 'job-creation');
  assert.ok(r.row.ai_model_used);
  assert.deepEqual(r.logs.map((l) => l.status), ['success']);
});
