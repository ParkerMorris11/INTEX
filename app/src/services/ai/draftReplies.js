'use strict';
// CL-E03/E05. No provider or email transport is imported by this workflow.
const FALLBACK = 'Hi {{first_name}},\n\nThank you for contacting SR&C about {{inquiry_type}}. Our team will follow up with you.\n\nBest,\n{{staff_name}}';
function problem(status, message) { return Object.assign(new Error(message), { status }); }
function version(value) {
  if (!/^(0|[1-9]\d{0,9})$/.test(String(value))) throw problem(400, 'Reload the draft before continuing.');
  return Number(value);
}
function body(value) {
  if (typeof value === 'string') value = value.replace(/\r\n?/g, '\n');
  if (typeof value !== 'string' || !value.trim() || value.length > 8000 || value.includes('\u0000')) {
    throw problem(400, 'Use between one and eight thousand characters. Your edit is below.');
  }
  return value.trim();
}
function fill(template, inquiry, staffName) {
  const values = { first_name: String(inquiry.contact_name || '').trim().split(/\s+/)[0] || 'there',
    staff_name: staffName || 'The SR&C team', inquiry_type: String(inquiry.inquiry_type || 'general').replace(/_/g, ' / ') };
  return body(String(template || FALLBACK).replace(/\{\{(first_name|staff_name|inquiry_type)\}\}/g, (_, k) => values[k]));
}
function transition(old, action, text, expected, actor) {
  if (version(expected) !== old.ai_draft_version) throw problem(409, 'Another staff member changed this draft. Reload before saving or approving.');
  const next = { text: old.ai_draft_reply, state: old.ai_draft_status, version: old.ai_draft_version,
    approvedVersion: old.ai_draft_approved_version, approvedBy: old.ai_draft_approved_by,
    approvedAt: old.ai_draft_approved_at, financial: old.ai_draft_financial };
  if (action === 'approve') {
    body(next.text);
    if (next.state !== 'pending_review') throw problem(409, 'Save a draft before approving it.');
    if (body(text) !== body(next.text)) throw problem(409, 'Save your edits before approving this version.');
    next.state = 'approved_sent'; next.approvedVersion = next.version;
    next.approvedBy = actor.id; next.approvedAt = new Date();
  } else if (['generate', 'save', 'discard'].includes(action)) {
    next.text = action === 'discard' ? null : body(text);
    if (action === 'save' && old.ai_draft_reply && next.text === body(old.ai_draft_reply) && old.ai_draft_status !== 'discarded') return null;
    next.version += 1; next.state = action === 'discard' ? 'discarded' : 'pending_review';
    next.approvedVersion = null; next.approvedBy = null; next.approvedAt = null;
    // Arbitrary edits by money-access staff may include financial information.
    next.financial = action === 'save' ? old.ai_draft_financial || actor.financial : false;
  } else throw problem(400, 'Choose generate, save, approve, or discard.');
  return next;
}
module.exports = { FALLBACK, problem, version, body, fill, transition };
