// bedrock.js
// Optional AI helper for inquiry sorting, via Amazon Bedrock.
//
// Team decision D8: SR&C never NEEDS AI. This file is built but SHIPS OFF.
//   - When ai_settings.ai_enabled is false (the default), suggestTriage()
//     returns { status: 'off' } right away and makes NO model call. Cost: $0.
//   - When it is on, we call Bedrock through the server's own AWS role, so
//     there is no API key to rotate or leak.
//   - Every call has a short timeout (ai_settings.triage_timeout_ms, 3 s by
//     default). On timeout, error, missing SDK, or the monthly call limit we
//     return a non-completed status and the caller keeps the rules result
//     ("Unavailable, using rules").
//   - The AI only ever sees the allowlisted payload from
//     piiScrubber.sanitizeInquiryForAI(): no names, emails, phones or links.
//   - The AI never picks the owner. Our routing table does that, so a bad
//     suggestion can't quietly send a donor's inquiry to the wrong person.
//
// Settings live in the one-row ai_settings table (migration 006). Env vars
// only fill in if that row can't be read.

const db = require('../../config/db');
const { sanitizeInquiryForAI, containsPII } = require('./piiScrubber');

const DEFAULTS = {
  ai_enabled: false,
  triage_enabled: true,
  model_id: process.env.BEDROCK_MODEL_ID || 'amazon.nova-lite-v1:0',
  aws_region: process.env.BEDROCK_REGION || process.env.AWS_REGION || 'ap-southeast-2',
  monthly_call_limit: 500,
  triage_timeout_ms: 3000,
};

const ALLOWED_TYPES = ['donor', 'funder', 'university', 'business', 'volunteer_mentor', 'other'];
// SR&C's four program areas (retired Job Creation is not offered).
const ALLOWED_PILLARS = ['education-support', 'housing-repair', 'clean-water-sanitation', 'humanitarian-assistance', 'general'];

// One client per region, created only when AI is actually used.
const clients = new Map();
let sdk = null;

/** Tests only: route every call to a stub client (and stub SDK commands). */
function _setTestClient(client, sdkStub) {
  clients.clear();
  sdk = sdkStub || null;
  if (client) clients.set('*', client);
}

// Read the settings row. Any DB problem counts as "off" (fail safe, $0).
async function getSettings() {
  try {
    const { rows } = await db.query('SELECT * FROM ai_settings WHERE id = 1');
    return rows.length ? { ...DEFAULTS, ...rows[0] } : { ...DEFAULTS };
  } catch (err) {
    return { ...DEFAULTS, ai_enabled: false };
  }
}

async function isEnabled() {
  const s = await getSettings();
  return Boolean(s.ai_enabled && s.triage_enabled);
}

// Model calls this calendar month. Rows logged as 'disabled' or
// 'limit_reached' never reached the model, so they don't count.
async function callsThisMonth(runner = db) {
  const { rows } = await runner.query(
    `SELECT COUNT(*)::int AS n FROM ai_call_logs
      WHERE created_at >= date_trunc('month', NOW())
        AND status IN ('success', 'timeout', 'error')`
  );
  return rows[0].n;
}

// Load the Bedrock SDK only when needed. If it isn't installed, AI is simply
// "Unavailable" and the rules keep working.
function getClient(region) {
  if (clients.has('*')) return clients.get('*');
  if (clients.has(region)) return clients.get(region);
  try {
    sdk = sdk || require('@aws-sdk/client-bedrock-runtime');
    const client = new sdk.BedrockRuntimeClient({ region });
    clients.set(region, client);
    return client;
  } catch (err) {
    return null;
  }
}

// The status words staff see on the settings page (D8 wording).
async function getStatus() {
  const s = await getSettings();
  if (!s.ai_enabled) return { key: 'off', label: 'Off ($0/month)', settings: s };
  let used = 0;
  try { used = await callsThisMonth(); } catch (err) { /* table missing: show 0 */ }
  const base = { used, limit: s.monthly_call_limit, settings: s };
  if (used >= s.monthly_call_limit) return { key: 'limit', label: 'Monthly limit reached', ...base };
  if (!getClient(s.aws_region)) return { key: 'unavailable', label: 'Unavailable, using rules', ...base };
  return { key: 'ready', label: 'Ready', ...base };
}

// Reserve one call against the monthly limit BEFORE calling the model. A
// transaction-level advisory lock means two inquiries arriving at the same
// moment can't both squeeze past the limit. Returns the new log row id, or
// null when the limit is reached (a 'limit_reached' row is logged instead).
async function reserveCall(settings, inquiryId, fieldNames) {
  return db.withTransaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(4030)'); // 4030: fixed lock id for the AI budget
    const used = await callsThisMonth(client);
    const overLimit = used >= settings.monthly_call_limit;
    // The row starts as 'error' (pessimistic) and is flipped to 'success' only
    // if the call works, so a crash mid-call still counts against the limit.
    const ins = await client.query(
      `INSERT INTO ai_call_logs (workflow_type, inquiry_id, model_id, status, payload_field_names)
       VALUES ('inquiry_triage', $1, $2, $3, $4) RETURNING id`,
      [inquiryId || null, settings.model_id, overLimit ? 'limit_reached' : 'error', JSON.stringify(fieldNames)]
    );
    return overLimit ? null : ins.rows[0].id;
  });
}

// Finish the reserved log row. Metadata only: we never log the prompt text.
async function finishCall(logId, { status, latencyMs, inputTokens = 0, outputTokens = 0, errorMessage = null }) {
  try {
    await db.query(
      `UPDATE ai_call_logs
          SET status = $2, latency_ms = $3, input_tokens = $4, output_tokens = $5, error_message = $6
        WHERE id = $1`,
      [logId, status, Math.max(0, latencyMs | 0), inputTokens || 0, outputTokens || 0,
        errorMessage ? String(errorMessage).slice(0, 500) : null]
    );
  } catch (err) {
    console.error('[ai] could not update ai_call_logs:', err.message);
  }
}

// Race a promise against a timer.
function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('AI timeout')), ms); }),
  ]).finally(() => clearTimeout(timer));
}

// Ask the model for sorting suggestions. Never throws. Returns
//   { status: 'off' | 'skipped_spam' | 'unavailable' | 'limit_reached' | 'completed',
//     suggestion?: { source: 'ai', inquiry_type, pillar_slug, is_spam, model } }
// `status` matches the inquiries.ai_triage_status check list.
async function suggestTriage(inquiry, { inquiryId = null, isSpam = false } = {}) {
  const settings = await getSettings();
  if (!settings.ai_enabled || !settings.triage_enabled) return { status: 'off' }; // OFF: no call, $0
  if (isSpam) return { status: 'skipped_spam' }; // don't spend calls on bots

  const client = getClient(settings.aws_region);
  if (!client) return { status: 'unavailable' };

  const payload = sanitizeInquiryForAI(inquiry); // categories and counts only
  const payloadText = JSON.stringify(payload);
  if (containsPII(payloadText)) {
    // Last safety gate. If anything PII-shaped slipped through, don't send it.
    console.warn('[ai] payload blocked by PII check; using rules');
    return { status: 'unavailable' };
  }

  let logId;
  try {
    logId = await reserveCall(settings, inquiryId, Object.keys(payload));
  } catch (err) {
    console.error('[ai] could not reserve a call:', err.message);
    return { status: 'unavailable' };
  }
  if (!logId) return { status: 'limit_reached' };

  const started = Date.now();
  const prompt =
    'You sort inquiries for a small nonprofit. Reply with JSON only, no prose: ' +
    '{"suggested_inquiry_type": one of ' + JSON.stringify(ALLOWED_TYPES) +
    ', "suggested_pillar_slug": one of ' + JSON.stringify(ALLOWED_PILLARS) +
    ', "is_spam_suspected": true or false}. Inquiry facts: ' + payloadText;

  try {
    const res = await withTimeout(client.send(new sdk.ConverseCommand({
      modelId: settings.model_id,
      messages: [{ role: 'user', content: [{ text: prompt }] }],
      inferenceConfig: { maxTokens: 120, temperature: 0 },
    })), settings.triage_timeout_ms);

    // Bedrock's Converse API returns output.message.content as an array of blocks.
    const blocks = (res.output && res.output.message && res.output.message.content) || [];
    const text = blocks.map((b) => b.text || '').join('');
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));

    // Validate against our fixed lists; anything off-list becomes null.
    const suggestion = {
      source: 'ai',
      inquiry_type: ALLOWED_TYPES.includes(json.suggested_inquiry_type) ? json.suggested_inquiry_type : null,
      pillar_slug: ALLOWED_PILLARS.includes(json.suggested_pillar_slug) ? json.suggested_pillar_slug : null,
      is_spam: json.is_spam_suspected === true,
      model: settings.model_id,
    };
    const usage = res.usage || {};
    await finishCall(logId, {
      status: 'success', latencyMs: Date.now() - started,
      inputTokens: usage.inputTokens, outputTokens: usage.outputTokens,
    });
    return { status: 'completed', suggestion };
  } catch (err) {
    await finishCall(logId, {
      status: err.message === 'AI timeout' ? 'timeout' : 'error',
      latencyMs: Date.now() - started,
      errorMessage: err.message,
    });
    return { status: 'unavailable' }; // caller keeps the rules result
  }
}

module.exports = { getSettings, isEnabled, getStatus, suggestTriage, ALLOWED_PILLARS, _setTestClient };
