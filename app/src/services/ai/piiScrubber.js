// piiScrubber.js
// The privacy firewall in front of any AI call (AI guardrails spec, section 2).
//
// Two layers:
//   1. scrubText(): regex clean-up for free text, in case a visitor typed an
//      email, phone number, or a name ("my name is ...") into their message.
//   2. sanitizeInquiryForAI(): an ALLOWLIST. We build a brand-new object with
//      only safe, categorical fields. Anything not on the list (name, email,
//      phone, organization, notes, GPS, photos, links) is simply never copied.
//
// Team decision D8 goes one step further than the spec: by default the AI gets
// NO raw message text at all, only categories and counts. The scrubbed message
// is only included when includeMessage is explicitly true.

// Patterns from the AI guardrails spec, plus a couple of extra safety nets.
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
// Spec pattern for North-American style numbers...
const PHONE_RE = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
// ...plus shorter international numbers (Solomon Islands numbers are 5-7 digits
// after +677), so we also catch any run of 5+ digits with optional separators.
const LONG_DIGITS_RE = /\+?\(?\d[\d\s().-]{4,}\d/g;
const URL_RE = /(https?:\/\/|www\.)\S+/gi;
// Names-like patterns: "my name is Jane Doe", "I'm John", "this is Mary Smith",
// "regards, Tom", "Mr./Mrs./Dr. Lastname". We replace only the name part.
// The intro words match either case ("Regards," or "regards,"), but the name
// itself must be Capitalized, so "I am happy to help" is left alone.
const NAME_INTRO_RE = /\b([Mm]y name is|[Ii] am|[Ii]'m|[Tt]his is|[Rr]egards,?|[Tt]hanks,?|[Ss]incerely,?|[Cc]heers,?|[Ff]rom)\s+([A-Z][a-z'-]+(?:\s+[A-Z][a-z'-]+){0,2})/g;
const TITLE_NAME_RE = /\b(Mr|Mrs|Ms|Miss|Dr|Prof)\.?\s+[A-Z][a-z'-]+(?:\s+[A-Z][a-z'-]+)?/g;

function scrubText(text) {
  if (!text) return '';
  return String(text)
    .replace(EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(URL_RE, '[REDACTED_LINK]')
    // Long digit runs first, so an international "+677 7412345" is caught
    // whole (including the plus) before the shorter US-style pattern runs.
    .replace(LONG_DIGITS_RE, '[REDACTED_PHONE]')
    .replace(PHONE_RE, '[REDACTED_PHONE]')
    .replace(TITLE_NAME_RE, '[REDACTED_NAME]')
    .replace(NAME_INTRO_RE, (match, intro) => `${intro} [REDACTED_NAME]`);
}

// Quick check used by tests and by bedrock.js as a last safety gate: does this
// string still look like it contains an email or phone number?
function containsPII(text) {
  const s = String(text || '');
  return new RegExp(EMAIL_RE.source).test(s) || new RegExp(PHONE_RE.source).test(s);
}

// Build the only object that may ever be sent to the AI for triage.
function sanitizeInquiryForAI(inquiry, { includeMessage = false } = {}) {
  const safe = {
    inquiry_type: inquiry.inquiry_type || 'other',
    pillar: inquiry.pillar || null,
    support_types: Array.isArray(inquiry.support_types) ? inquiry.support_types.slice(0, 10) : [],
    giving_range: inquiry.giving_range || null, // a category like "$1,000-$5,000" (USD), never an exact amount
    message_length: inquiry.message ? String(inquiry.message).length : 0,
    link_count: (String(inquiry.message || '').match(/(https?:\/\/|www\.)/gi) || []).length,
  };
  if (includeMessage) {
    // Truncate as well as scrub, to keep prompts small and cheap.
    safe.message = scrubText(inquiry.message).slice(0, 1500);
  }
  return safe;
}

module.exports = { scrubText, containsPII, sanitizeInquiryForAI };
