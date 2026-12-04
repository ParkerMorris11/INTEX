// bedrock.js
// Optional AI helper for inquiry sorting, via Amazon Bedrock. The optional
// reply-draft suggestion (replyDraftModel.js) shares invokeModel() below.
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
  reply_drafts_enabled: false,
  draft_timeout_ms: 8000,
};

const ALLOWED_TYPES = ['donor', 'funder', 'university', 'business', 'volunteer_mentor', 'other'];
const ALLOWED_PILLARS = ['education', 'clean-water-shelter', 'job-creation', 'general'];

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
async function reserveCall(settings, { workflowType, inquiryId, fieldNames, triggeredBy }) {
  return db.withTransaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(4030)'); // 4030: fixed lock id for the AI budget
    const used = await callsThisMonth(client);
    const overLimit = used >= settings.monthly_call_limit;
    // The row starts as 'error' (pessimistic) and is flipped to 'success' only
    // if the call works, so a crash mid-call still counts against the limit.
    const ins = await client.query(
      `INSERT INTO ai_call_logs (workflow_type, inquiry_id, model_id, status, payload_field_names, triggered_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [workflowType, inquiryId || null, settings.model_id, overLimit ? 'limit_reached' : 'error',
        JSON.stringify(fieldNames), triggeredBy || null]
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

// Race a promise against a timer and abort the underlying SDK call on timeout.
function withTimeout(run, ms) {
  const ctrl = new AbortController();
  let timer;
  let timedOut = false;
  return Promise.race([
    run(ctrl.signal),
    new Promise((_, reject) => {
      timer = setTimeout(() => {
        timedOut = true;
        const err = new Error('AI timeout');
        ctrl.abort(err);
        reject(err);
      }, ms);
    }),
  ]).catch((err) => {
    if (timedOut) throw new Error('AI timeout');
    throw err;
  }).finally(() => clearTimeout(timer));
}

// The one place a model is called. Shared by every workflow: reserve a call
// against the monthly limit, call the model with a timeout, finish the log row.
// `parse(text)` turns the model's text into the value the caller wants; if it
// throws, the call is logged as an error. Never throws. Returns
//   { status: 'unavailable' }                    no client, or the limit check failed
//   { status: 'limit_reached' }                  logged as 'limit_reached', no model call
//   { status: 'unavailable', failed, logId }     failed is 'timeout' or 'error' (as logged)
//   { status: 'completed', value, logId }
async function invokeModel(settings, { workflowType, inquiryId = null, triggeredBy = null, fieldNames, prompt,
  maxTokens, temperature = 0, timeoutMs }, parse) {
  const client = getClient(settings.aws_region);
  if (!client) return { status: 'unavailable' };

  let logId;
  try {
    logId = await reserveCall(settings, { workflowType, inquiryId, fieldNames, triggeredBy });
  } catch (err) {
    console.error('[ai] could not reserve a call:', err.message);
    return { status: 'unavailable' };
  }
  if (!logId) return { status: 'limit_reached' };

  const started = Date.now();
  try {
    const res = await withTimeout((abortSignal) => client.send(new sdk.ConverseCommand({
      modelId: settings.model_id,
      messages: [{ role: 'user', content: [{ text: prompt }] }],
      inferenceConfig: { maxTokens, temperature },
    }), { abortSignal }), timeoutMs);

    // Bedrock's Converse API returns output.message.content as an array of blocks.
    const blocks = (res.output && res.output.message && res.output.message.content) || [];
    const value = parse(blocks.map((b) => b.text || '').join(''));
    const usage = res.usage || {};
    await finishCall(logId, {
      status: 'success', latencyMs: Date.now() - started,
      inputTokens: usage.inputTokens, outputTokens: usage.outputTokens,
    });
    return { status: 'completed', value, logId };
  } catch (err) {
    const failed = err.message === 'AI timeout' ? 'timeout' : 'error';
    await finishCall(logId, { status: failed, latencyMs: Date.now() - started, errorMessage: err.message });
    return { status: 'unavailable', failed, logId };
  }
}

// The model answered, but the caller's own checks refused the answer. The row
// keeps its token counts (the call was paid for) and is marked 'error'. Only a
// short reason code is stored, never the model's text.
async function rejectCall(logId, reason) {
  try {
    await db.query("UPDATE ai_call_logs SET status = 'error', error_message = $2 WHERE id = $1",
      [logId, String(reason).slice(0, 500)]);
  } catch (err) {
    console.error('[ai] could not update ai_call_logs:', err.message);
  }
}

// AI was on but no model call was made (no client, or the request was blocked
// before sending). Logged as 'fallback_rules', which does not count against
// the monthly limit.
async function logFallback(settings, { workflowType, inquiryId = null, triggeredBy = null, fieldNames }, reason) {
  try {
    await db.query(
      `INSERT INTO ai_call_logs (workflow_type, inquiry_id, model_id, status, payload_field_names, error_message, triggered_by)
       VALUES ($1, $2, $3, 'fallback_rules', $4, $5, $6)`,
      [workflowType, inquiryId, settings.model_id, JSON.stringify(fieldNames), String(reason).slice(0, 500), triggeredBy]
    );
  } catch (err) {
    console.error('[ai] could not write ai_call_logs:', err.message);
  }
}

// Ask the model for sorting suggestions. Never throws. Returns
//   { status: 'off' | 'skipped_spam' | 'unavailable' | 'limit_reached' | 'completed',
//     suggestion?: { source: 'ai', inquiry_type, pillar_slug, is_spam, model } }
// `status` matches the inquiries.ai_triage_status check list.
async function suggestTriage(inquiry, { inquiryId = null, isSpam = false } = {}) {
  const settings = await getSettings();
  if (!settings.ai_enabled || !settings.triage_enabled) return { status: 'off' }; // OFF: no call, $0
  if (isSpam) return { status: 'skipped_spam' }; // don't spend calls on bots

  const payload = sanitizeInquiryForAI(inquiry); // categories and counts only
  const payloadText = JSON.stringify(payload);
  if (containsPII(payloadText)) {
    // Last safety gate. If anything PII-shaped slipped through, don't send it.
    console.warn('[ai] payload blocked by PII check; using rules');
    return { status: 'unavailable' };
  }

  const prompt =
    'You sort inquiries for a small nonprofit. Reply with JSON only, no prose: ' +
    '{"suggested_inquiry_type": one of ' + JSON.stringify(ALLOWED_TYPES) +
    ', "suggested_pillar_slug": one of ' + JSON.stringify(ALLOWED_PILLARS) +
    ', "is_spam_suspected": true or false}. Inquiry facts: ' + payloadText;

  const result = await invokeModel(settings, {
    workflowType: 'inquiry_triage', inquiryId, fieldNames: Object.keys(payload), prompt,
    maxTokens: 120, temperature: 0, timeoutMs: settings.triage_timeout_ms,
  }, (text) => {
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    // Validate against our fixed lists; anything off-list becomes null.
    return {
      source: 'ai',
      inquiry_type: ALLOWED_TYPES.includes(json.suggested_inquiry_type) ? json.suggested_inquiry_type : null,
      pillar_slug: ALLOWED_PILLARS.includes(json.suggested_pillar_slug) ? json.suggested_pillar_slug : null,
      is_spam: json.is_spam_suspected === true,
      model: settings.model_id,
    };
  });
  if (result.status === 'completed') return { status: 'completed', suggestion: result.value };
  return { status: result.status }; // 'unavailable' or 'limit_reached': caller keeps the rules result
}

module.exports = {
  getSettings, isEnabled, getStatus, suggestTriage, invokeModel, rejectCall, logFallback, ALLOWED_PILLARS, _setTestClient,
};
