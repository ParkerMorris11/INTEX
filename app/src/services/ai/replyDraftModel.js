'use strict';
// replyDraftModel.js
// Optional model-written wording for a first reply (CL-E03, CL-E05, CL-E06).
//
//   - OFF by default. A model is asked only when ai_settings.ai_enabled AND
//     ai_settings.reply_drafts_enabled are both true, and only when a staff
//     member presses the AI button on the reply draft page.
//   - What is sent: three categories (inquiry type, pillar, support types) and
//     the staff reply template with its {{placeholders}} left unfilled. The
//     visitor's name, email, phone, message and giving range are never part of
//     the request, and neither is the staff member's name. Names are filled in
//     on our own server after the model has answered.
//   - What comes back is checked before it is stored (checkDraft below). Any
//     problem (off, limit, timeout, error, refused answer) means the caller
//     uses the standard template instead.
//   - The result is only a suggestion in the existing review flow. This file
//     imports no email code and sends nothing.

const bedrock = require('./bedrock');
const { sanitizeInquiryForAI, containsPII, containsLink } = require('./piiScrubber');

const WORKFLOW = 'reply_draft';
const FIELD_NAMES = ['inquiry_type', 'pillar', 'support_types', 'template'];
const PLACEHOLDERS = ['first_name', 'staff_name', 'inquiry_type'];
const MIN_LENGTH = 40;
const MAX_LENGTH = 2000;
const MAX_TEMPLATE_LENGTH = 4000;

// Words that promise money, a date or an action. A draft may use one only if
// the staff template already does. A short fixed list, so it is a safety net
// and not a full check: staff still read every word before approving.
const PROMISE_WORDS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
  'tomorrow', 'tonight', 'next week', 'this week', 'next month', 'guarantee', 'guaranteed', 'promise', 'refund',
  'tax', 'dollar', 'dollars', 'usd', 'aud', 'sbd'];

const reject = (reason) => ({ ok: false, reason });
const has = (text, word) => new RegExp(`\\b${word.replace(/ /g, '\\s+')}\\b`, 'i').test(text);

/**
 * Check model-written wording against the template it was asked to adapt.
 * Returns { ok: true, text } or { ok: false, reason } where reason is a short
 * code (safe to log; it never holds the model's text).
 */
function checkDraft(output, template) {
  if (typeof output !== 'string') return reject('not_text');
  const text = output.replace(/\r\n?/g, '\n').trim();
  if (text.length < MIN_LENGTH || text.length > MAX_LENGTH) return reject('bad_length');
  // Plain text only: no control characters, HTML, or markdown.
  if (/[\u0000-\u0008\u000b-\u001f\u007f]/.test(text) || /[<>`]|\*\*|__|\]\(|^\s*#/m.test(text)) return reject('not_plain_text');
  if (containsPII(text)) return reject('has_contact_detail');
  if (containsLink(text)) return reject('has_link');
  // Placeholders: only ours, and every one the template uses must survive.
  const found = text.match(/\{\{\w+\}\}/g) || [];
  if (found.some((p) => !PLACEHOLDERS.includes(p.slice(2, -2)))) return reject('placeholder_changed');
  if (/[{}]/.test(text.replace(/\{\{\w+\}\}/g, ''))) return reject('placeholder_changed');
  if ((template.match(/\{\{\w+\}\}/g) || []).some((p) => !found.includes(p))) return reject('placeholder_changed');
  // No number or currency sign the template does not already have.
  const templateNumbers = template.match(/\d+/g) || [];
  if ((text.match(/\d+/g) || []).some((n) => !templateNumbers.includes(n))) return reject('new_number');
  if ((text.match(/[$€£¥]/g) || []).some((c) => !template.includes(c))) return reject('new_amount');
  if (PROMISE_WORDS.some((w) => has(text, w) && !has(template, w))) return reject('new_promise');
  return { ok: true, text };
}

function isOn(settings) {
  return Boolean(settings.ai_enabled && settings.reply_drafts_enabled);
}

/** Staff pages use this to decide whether to show the AI button. */
async function enabled() {
  return isOn(await bedrock.getSettings());
}

function buildPrompt(facts, template) {
  return 'You help staff at a small nonprofit, SR&C, word a first reply to an inquiry. ' +
    'Rewrite the template below so it reads warmly and fits the inquiry facts. Rules: ' +
    'Plain text only: no markdown, no HTML, no links. ' +
    'Keep every {{placeholder}} exactly as written and add no other placeholders. ' +
    'Do not add names, email addresses, phone numbers, numbers, amounts of money, dates or deadlines. ' +
    'Do not promise anything the template does not promise. ' +
    'Keep it under 150 words. Reply with the message text only.\n' +
    'Inquiry facts: ' + JSON.stringify(facts) + '\n' +
    'Template:\n' + template;
}

/**
 * Ask the model to adapt `template` for this inquiry. Never throws. Returns
 *   { status: 'off' }                         AI or reply drafts switched off: no call, no log row
 *   { status: 'completed', text, model }      checked wording, placeholders still unfilled
 *   { status: 'limit_reached' | 'timeout' | 'error' | 'rejected' | 'unavailable', reason? }
 * Every status except 'off' and 'completed' means: use the standard template.
 */
async function suggest({ inquiry, template, inquiryId = null, userId = null }) {
  const settings = await bedrock.getSettings();
  if (!isOn(settings)) return { status: 'off' };

  // Categories only, each checked against a fixed list at the sink. The giving
  // range and the message counts that triage uses are deliberately left out.
  const safe = sanitizeInquiryForAI(inquiry || {});
  const facts = { inquiry_type: safe.inquiry_type, pillar: safe.pillar, support_types: safe.support_types };
  const log = { workflowType: WORKFLOW, inquiryId, triggeredBy: userId, fieldNames: FIELD_NAMES };

  const prompt = buildPrompt(facts, String(template || ''));
  // Last gate before sending: a template that holds an email address, phone
  // number or link is not sent at all.
  if (!template || template.length > MAX_TEMPLATE_LENGTH || containsPII(prompt) || containsLink(prompt)) {
    await bedrock.logFallback(settings, log, 'template blocked before sending');
    return { status: 'unavailable', reason: 'template_blocked' };
  }

  const result = await bedrock.invokeModel(settings, {
    ...log, prompt, maxTokens: 500, temperature: 0.2, timeoutMs: settings.draft_timeout_ms,
  }, (text) => text);

  if (result.status === 'limit_reached') return { status: 'limit_reached' };
  if (result.status !== 'completed') {
    if (result.failed) return { status: result.failed }; // 'timeout' or 'error', already logged
    await bedrock.logFallback(settings, log, 'model client not available');
    return { status: 'unavailable', reason: 'no_client' };
  }
  const checked = checkDraft(result.value, template);
  if (!checked.ok) {
    await bedrock.rejectCall(result.logId, 'output rejected: ' + checked.reason);
    return { status: 'rejected', reason: checked.reason };
  }
  return { status: 'completed', text: checked.text, model: settings.model_id };
}

module.exports = { suggest, enabled, checkDraft, buildPrompt, FIELD_NAMES, PLACEHOLDERS };
