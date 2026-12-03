'use strict';

/**
 * Optional model-written reply drafts (CL-E03, CL-E05, CL-E06, CL-E07).
 * No AWS call is made here: a fake client stands in for Bedrock. The tests
 * prove that AI off means no call, that the request holds no personal data,
 * that every failure falls back to the standard template, that a model draft
 * is only a labelled suggestion a person must approve, and that nothing is
 * ever queued for email. All names and contact details below are made up.
 */
const h = require('./helpers'); // first: sets the test environment
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bedrock = require('../src/services/ai/bedrock');
const model = require('../src/services/ai/replyDraftModel');
const drafts = require('../src/services/ai/draftReplies');

// The fake model keeps the template and adds one marked sentence, so its
// answer keeps every placeholder whatever the saved template says.
const MARK = 'TEST model wording: we are glad you wrote to us.';
let TEMPLATE, GOOD, STANDARD; // template as saved, a good model answer, the template as staff see it
const sent = [];
let reply = async () => GOOD; // what the fake model does next
class ConverseCommand {
  constructor(input) { this.input = input; }
}
const fakeClient = {
  async send(cmd) {
    sent.push(cmd.input);
    const text = await reply();
    return { output: { message: { content: [{ text }] } }, usage: { inputTokens: 210, outputTokens: 70 } };
  },
};

let master, viewer, inquiryId, oldSettings, phone, email;
const STAFF = () => `Test ${master.user.label} ${h.RUN}`; // users.full_name from the test helper
const path = () => `/admin/crm/${inquiryId}/draft-reply`;
const row = async () => (await h.db.query('SELECT * FROM inquiries WHERE id=$1', [inquiryId])).rows[0];
const jobs = async () => (await h.db.query('SELECT COUNT(*)::int AS n FROM email_outbox')).rows[0].n;
const logs = async () => (await h.db.query(
  "SELECT status, error_message, payload_field_names, triggered_by, input_tokens FROM ai_call_logs WHERE workflow_type='reply_draft' AND inquiry_id=$1 ORDER BY id",
  [inquiryId])).rows;
const lastAudit = async () => (await h.db.query(
  "SELECT metadata_json AS meta FROM audit_logs WHERE target_table='inquiries' AND target_id=$1 AND action_type='AI_DRAFT_REPLY_GENERATED' ORDER BY id DESC LIMIT 1",
  [String(inquiryId)])).rows[0].meta;
const settings = (values) => h.db.query(
  'UPDATE ai_settings SET ai_enabled=$1, reply_drafts_enabled=$2, monthly_call_limit=$3, draft_timeout_ms=$4 WHERE id=1', values);
const aiOn = () => settings([true, true, 1000000, 8000]);
// Press a button on the saved draft, at whatever version it is on now.
const press = async (who, action, extra = {}) => who.client.postForm(path(), { action, version: (await row()).ai_draft_version, ...extra });

before(async () => {
  await h.start();
  oldSettings = (await h.db.query('SELECT ai_enabled, reply_drafts_enabled, monthly_call_limit, draft_timeout_ms FROM ai_settings WHERE id=1')).rows[0];
  master = await h.signedIn('draft-model-master', ['Master / Super Admin']);
  viewer = await h.signedIn('draft-model-viewer', ['Viewer']);
  email = h.trackContactEmail(`draft-model-${h.RUN}@example.org`);
  phone = ['555', '010', '0199'].join(' '); // built at run time so the file holds no phone-shaped literal
  const contact = (await h.db.query('INSERT INTO contacts (email,full_name,phone) VALUES ($1,$2,$3) RETURNING id',
    [email, 'Zephyrine Testcontact', phone])).rows[0];
  inquiryId = (await h.db.query(`INSERT INTO inquiries (contact_id,inquiry_type,pillar_id,giving_range,message,consent_to_contact)
    VALUES ($1,'donor',(SELECT id FROM pillars WHERE slug='education'),'$1,000 - $4,999','TEST private message purple-heron',TRUE)
    RETURNING id`, [contact.id])).rows[0].id;
  await h.db.query(`INSERT INTO inquiry_support_types (inquiry_id,support_type_id)
    SELECT $1,id FROM support_types WHERE support_key='one_time_gift'`, [inquiryId]);
  // The template the route will pick for a donor inquiry, read the same way.
  TEMPLATE = (await h.db.query(`SELECT body_text FROM email_templates
    WHERE (inquiry_type='donor' AND template_key LIKE 'first_reply_%') OR template_key='first_reply_general'
    ORDER BY (inquiry_type='donor') DESC NULLS LAST,id LIMIT 1`)).rows[0].body_text;
  GOOD = `${TEMPLATE}\n\n${MARK}`;
  STANDARD = drafts.fill(TEMPLATE, { contact_name: 'Zephyrine Testcontact', inquiry_type: 'donor' }, STAFF());
  bedrock._setTestClient(fakeClient, { ConverseCommand });
});
beforeEach(async () => { sent.length = 0; reply = async () => GOOD; await aiOn(); });
after(async () => {
  bedrock._setTestClient(null, null);
  if (oldSettings) await settings([oldSettings.ai_enabled, oldSettings.reply_drafts_enabled, oldSettings.monthly_call_limit, oldSettings.draft_timeout_ms]);
  await h.stop();
});

test('reply suggestions ship off: both switches default to false', async () => {
  const { rows } = await h.db.query(`SELECT column_name, column_default FROM information_schema.columns
    WHERE table_name='ai_settings' AND column_name IN ('ai_enabled','reply_drafts_enabled')`);
  assert.equal(rows.length, 2);
  for (const r of rows) assert.match(r.column_default, /false/i, r.column_name);
});

test('AI off: no client call, no AI button, the standard template is used and nothing is logged or queued', async () => {
  const before = await jobs();
  for (const off of [[false, false], [true, false], [false, true]]) {
    await settings([...off, 1000000, 8000]);
    assert.equal(await model.enabled(), false);
    assert.equal((await press(master, 'generate_ai')).status, 303);
    assert.equal((await row()).ai_draft_reply, STANDARD);
    const page = (await master.client.get(path())).text;
    assert.ok(!page.includes('generate_ai'), 'no AI button when off');
    assert.ok(!page.includes('AI suggestion'));
    assert.ok(!page.includes('AI was not available'));
    assert.deepEqual(Object.keys(await lastAudit()).sort(), ['from', 'to', 'userAgent', 'version'], 'same audit keys as before');
  }
  assert.equal(sent.length, 0, 'no model call');
  assert.equal((await logs()).length, 0, 'no ai_call_logs row');
  assert.equal(await jobs(), before);
});

test('AI on: the plain template button still never asks a model', async () => {
  assert.equal((await press(master, 'generate')).status, 303);
  assert.equal(sent.length, 0);
  assert.equal((await lastAudit()).source, undefined);
});

test('AI on + good output: an AI-labelled suggestion waits for review; the request holds no personal data', async () => {
  const before = await jobs();
  assert.equal((await press(master, 'generate_ai')).status, 303);
  assert.equal(sent.length, 1, 'one model call');

  // What left the server: three categories and the template with placeholders.
  const request = JSON.stringify(sent[0]);
  for (const bad of ['Zephyrine', 'Testcontact', email, 'example.org', phone, '0199', 'purple-heron', 'private message',
    '1,000', '4,999', 'giving_range', 'message_length']) {
    assert.ok(!request.includes(bad), `request contains "${bad}"`);
  }
  assert.ok(!request.includes(STAFF()) && !request.includes(h.RUN), 'staff name is not sent');
  const prompt = sent[0].messages[0].content[0].text;
  const facts = JSON.parse(prompt.slice(prompt.indexOf('Inquiry facts: ') + 15, prompt.indexOf('\nTemplate:\n')));
  assert.deepEqual(facts, { inquiry_type: 'donor', pillar: 'education', support_types: ['one_time_gift'] });
  assert.equal(prompt.slice(prompt.indexOf('\nTemplate:\n') + 11), TEMPLATE, 'template goes out with placeholders unfilled');

  // What was stored: a pending suggestion, names filled in locally, not approved.
  const saved = await row();
  assert.equal(saved.ai_draft_status, 'pending_review');
  assert.equal(saved.ai_draft_reply, `${STANDARD}\n\n${MARK}`);
  assert.ok(saved.ai_draft_reply.includes('Zephyrine') && saved.ai_draft_reply.includes(STAFF()), 'names are filled in locally');
  assert.ok(!saved.ai_draft_reply.includes('{{'));
  assert.equal(saved.ai_draft_approved_by, null);
  assert.equal(saved.ai_draft_financial, false);
  const audit = await lastAudit();
  assert.equal(audit.source, 'model'); assert.equal(audit.ai, 'completed');
  assert.ok(!JSON.stringify(audit).includes('TEST model wording'), 'audit holds no draft text');
  const log = (await logs()).pop();
  assert.equal(log.status, 'success'); assert.equal(log.input_tokens, 210);
  assert.equal(log.triggered_by, master.user.id);
  assert.deepEqual(log.payload_field_names, ['inquiry_type', 'pillar', 'support_types', 'template']);

  const page = (await master.client.get(path())).text;
  assert.match(page, /AI suggestion\. Check every word before you use it\./);
  assert.ok(page.includes('value="generate_ai"'));

  // Staff edit it; it is still labelled, and approval is the same human step.
  const edited = saved.ai_draft_reply.replace('we are glad', 'we are very glad');
  assert.equal((await press(master, 'save', { text: edited })).status, 303);
  assert.match((await master.client.get(path())).text, /AI suggestion\. Check every word/);
  assert.equal((await press(viewer, 'approve', { text: edited })).status, 403);
  assert.equal((await press(master, 'approve', { text: edited })).status, 303);
  const approved = await row();
  assert.equal(approved.ai_draft_approved_by, master.user.id);
  assert.equal(approved.ai_draft_approved_version, approved.ai_draft_version);
  assert.ok(approved.ai_draft_approved_at instanceof Date && Date.now() - approved.ai_draft_approved_at.getTime() < 60000);
  assert.equal(await h.auditCount('AI_DRAFT_REPLY_APPROVED', { targetId: inquiryId, actorId: master.user.id }), 1);
  assert.equal(await jobs(), before, 'nothing queued for email');
});

test('a Viewer gets 403 and no model call', async () => {
  assert.equal((await press(viewer, 'generate_ai')).status, 403);
  assert.equal((await viewer.client.get(path())).status, 403);
  assert.equal(sent.length, 0);
});

test('a stale form gets a conflict without spending a model call', async () => {
  const res = await master.client.postForm(path(), { action: 'generate_ai', version: 0 });
  assert.equal(res.status, 409);
  assert.equal(sent.length, 0);
});

test('timeout, error, garbage, unsafe output and limit reached each fall back to the template', async () => {
  const before = await jobs();
  const hang = () => new Promise((resolve) => { const t = setTimeout(() => resolve(GOOD), 5000); t.unref(); });
  const cases = [
    { name: 'timeout', set: () => settings([true, true, 1000000, 500]), reply: hang, ai: 'timeout', log: 'timeout', calls: 1 },
    { name: 'thrown error', reply: async () => { throw new Error('TEST model failure'); }, ai: 'error', log: 'error', calls: 1 },
    { name: 'empty output', reply: async () => '', ai: 'rejected', log: 'error', reason: /output rejected: bad_length/, calls: 1 },
    { name: 'garbage', reply: async () => '<html>```json {"oops": true}```</html> lorem ipsum dolor sit amet', ai: 'rejected', log: 'error', reason: /not_plain_text/, calls: 1 },
    { name: 'email in output', reply: async () => `${GOOD} Write to made-up@example.org.`, ai: 'rejected', log: 'error', reason: /has_contact_detail/, calls: 1 },
    { name: 'phone in output', reply: async () => `${GOOD} Call ${['555', '010', '0142'].join(' ')}.`, ai: 'rejected', log: 'error', reason: /has_contact_detail/, calls: 1 },
    { name: 'link in output', reply: async () => `${GOOD} See www.example.org/give for more.`, ai: 'rejected', log: 'error', reason: /has_link/, calls: 1 },
    { name: 'money promise', reply: async () => `${GOOD} We will match your gift of $500.`, ai: 'rejected', log: 'error', reason: /new_number/, calls: 1 },
    { name: 'date promise', reply: async () => `${GOOD} I will call you on Friday.`, ai: 'rejected', log: 'error', reason: /new_promise/, calls: 1 },
    { name: 'invented person', reply: async () => `${GOOD} Our director Maria will call you.`, ai: 'rejected', log: 'error', reason: /new_name/, calls: 1 },
    { name: 'dropped greeting placeholder', reply: async () => GOOD.replace('{{first_name}}', 'friend'), ai: 'rejected', log: 'error', reason: /placeholder_changed/, calls: 1 },
    { name: 'limit reached', set: () => settings([true, true, 0, 8000]), ai: 'limit_reached', log: 'limit_reached', calls: 0 },
  ];
  for (const c of cases) {
    sent.length = 0; reply = c.reply || (async () => GOOD);
    await aiOn(); if (c.set) await c.set();
    assert.equal((await press(master, 'generate_ai')).status, 303, c.name);
    assert.equal(sent.length, c.calls, `${c.name}: model calls`);
    const saved = await row();
    assert.equal(saved.ai_draft_status, 'pending_review', c.name);
    assert.equal(saved.ai_draft_reply, STANDARD, `${c.name}: standard template`);
    assert.equal(saved.ai_draft_approved_by, null, c.name);
    const audit = await lastAudit();
    assert.equal(audit.source, 'template', c.name); assert.equal(audit.ai, c.ai, c.name);
    const log = (await logs()).pop();
    assert.equal(log.status, c.log, `${c.name}: logged status`);
    if (c.reason) assert.match(log.error_message, c.reason, c.name);
    assert.ok(!String(log.error_message || '').includes('example.org'), 'the log never holds model text');
    const page = (await master.client.get(path())).text;
    assert.match(page, /AI was not available, so this is the standard template\./, c.name);
    assert.ok(!page.includes('AI suggestion. Check every word'), c.name);
  }
  assert.equal(await jobs(), before, 'nothing queued for email in any path');
});

test('no usable SDK, or a template holding contact details: no model call, logged as a fallback', async () => {
  // An SDK stub with no client class stands in for "the SDK is not installed".
  bedrock._setTestClient(null, {});
  assert.equal((await press(master, 'generate_ai')).status, 303);
  assert.equal((await lastAudit()).ai, 'unavailable');
  assert.equal((await logs()).pop().status, 'fallback_rules');
  bedrock._setTestClient(fakeClient, { ConverseCommand });

  const blocked = await model.suggest({ inquiryId, userId: master.user.id, inquiry: { inquiry_type: 'donor' },
    template: `${TEMPLATE}\nWrite to made-up@example.org` });
  assert.deepEqual(blocked, { status: 'unavailable', reason: 'template_blocked' });
  assert.equal(sent.length, 0);
  assert.equal((await logs()).pop().status, 'fallback_rules');
});

test('checkDraft accepts careful wording and keeps numbers the template already has', () => {
  const template = 'Hi {{first_name}},\n\nThank you for contacting SR&C. We reply within 5 business days.\n\nBest,\n{{staff_name}}';
  const good = 'Hi {{first_name}},\n\nThank you so much for getting in touch with SR&C. We reply within 5 business days.\n\nBest,\n{{staff_name}}';
  assert.deepEqual(model.checkDraft(`  ${good}\r\n`, template), { ok: true, text: good });
  assert.equal(model.checkDraft(good.replace('5 business', '2 business'), template).reason, 'new_number');
  assert.equal(model.checkDraft(`${good} {{giving_range}}`, template).reason, 'placeholder_changed');
  assert.equal(model.checkDraft(good.replace('{{staff_name}}', 'The team'), template).reason, 'placeholder_changed');
  assert.equal(model.checkDraft(`${good} **Thank you**`, template).reason, 'not_plain_text');
  assert.equal(model.checkDraft(`${good} We guarantee a reply.`, template).reason, 'new_promise');
  assert.equal(model.checkDraft('x'.repeat(2001), template).reason, 'bad_length');
  assert.equal(model.checkDraft(null, template).reason, 'not_text');
});

test('checkDraft rejects number words, time frames, promise verbs and invented names the template lacks', () => {
  const template = 'Hi {{first_name}},\n\nThank you for writing to SR&C in the Solomon Islands. We will be in touch.\n\nBest,\n{{staff_name}}';
  const base = 'Hi {{first_name}},\n\nThank you for writing to SR&C in the Solomon Islands. We will be in touch';
  const tail = '\n\nBest,\n{{staff_name}}';
  const bad = {
    new_promise: ['within two days', 'in a week', 'in a few hours', 'by next month', 'within the year', 'in one hundred days',
      'soon', 'shortly', 'today', 'and match your gift', 'and reimburse your costs', 'and send a receipt', 'and deduct it',
      'with a thousand thanks', 'in twelve weeks'],
    new_name: ['. Our director Maria will help', ' through Pastor Joseph', ' with the Rotary Club'],
    new_number: [' in 3 days'],
  };
  for (const [reason, endings] of Object.entries(bad)) {
    for (const end of endings) {
      const text = base + (/^[.\s]/.test(end) ? end : ' ' + end) + '.' + tail;
      assert.equal(model.checkDraft(text, template).reason, reason, end);
    }
  }
  // Starts of sentences and words from the template are fine, and so is "I".
  const fine = `${base}. Thank you again, and I would be glad to help. Please write back, I'd like that.${tail}`;
  assert.equal(model.checkDraft(fine, template).ok, true);
  // Words the template itself uses stay allowed.
  assert.equal(model.checkDraft(`${base} within two days.${tail}`, template.replace('in touch', 'in touch within two days')).ok, true);
});

test('inquiry triage still behaves the same on the shared model helper', async () => {
  const triageLogs = async () => (await h.db.query(
    "SELECT status FROM ai_call_logs WHERE workflow_type='inquiry_triage' AND inquiry_id=$1 ORDER BY id", [inquiryId])).rows.map((r) => r.status);
  const ask = () => bedrock.suggestTriage({ inquiry_type: 'donor', pillar: 'education', message: 'TEST' }, { inquiryId });
  reply = async () => '{"suggested_inquiry_type":"funder","suggested_pillar_slug":"not-a-pillar","is_spam_suspected":false}';
  assert.deepEqual(await ask(), { status: 'completed',
    suggestion: { source: 'ai', inquiry_type: 'funder', pillar_slug: null, is_spam: false, model: (await bedrock.getSettings()).model_id } });
  reply = async () => 'not json';
  assert.deepEqual(await ask(), { status: 'unavailable' });
  reply = async () => { throw new Error('TEST model failure'); };
  assert.deepEqual(await ask(), { status: 'unavailable' });
  await settings([true, true, 0, 8000]);
  assert.deepEqual(await ask(), { status: 'limit_reached' });
  await settings([false, true, 1000000, 8000]);
  assert.deepEqual(await ask(), { status: 'off' });
  assert.deepEqual(await triageLogs(), ['success', 'error', 'error', 'limit_reached']);
  assert.equal(sent.length, 3);
});
