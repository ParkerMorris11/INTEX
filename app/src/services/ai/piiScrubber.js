// piiScrubber.js
// The privacy firewall in front of any AI call (AI guardrails spec, section 2).
//
// Two layers:
//   1. scrubText(): regex clean-up for free text, in case a visitor typed an
//      email, phone number, link or a name into their message. It can miss
//      names; the allowlist below is the real protection.
//   2. sanitizeInquiryForAI(): an ALLOWLIST. We build a brand-new object with
//      only safe, categorical fields. Anything not on the list (name, email,
//      phone, organization, notes, GPS, photos, links) is simply never copied.
//
// Team decision D8 goes one step further than the spec: the AI gets NO message
// text at all, only categories and counts, each checked against a fixed list.
// scrubText() is still used by the evaluation script to measure what WOULD
// leak if text were ever sent.

// Patterns from the AI guardrails spec, plus a couple of extra safety nets.
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
// Spec pattern for North-American style numbers...
const PHONE_RE = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
// ...plus shorter international numbers (Solomon Islands numbers are 5-7 digits
// after +677), so we also catch any run of 5+ digits with optional separators.
const LONG_DIGITS_RE = /\+?\(?\d[\d\s().-]{4,}\d/g;
const URL_RE = /(https?:\/\/|www\.)\S+/gi;

// ---------------------------------------------------------------------------
// Names. Pattern-based, so this is a safety net, not a guarantee: see "What it
// can still miss" in docs/ai/AI_ACCURACY_REPORT.md.
// ---------------------------------------------------------------------------
// One capitalized word: Anna, O'Brien, McDonald, Jean-Paul. Not "I" or "SR".
const CAP = "\\p{Lu}(?:\\p{Ll}|['’-]\\p{L}|(?<=\\p{Ll})\\p{Lu})+(?!\\p{L})";
// One to three capitalized words, optionally with a middle initial.
const NAME = `${CAP}(?:[ \\t]+(?:\\p{Lu}\\.[ \\t]*)?${CAP}){0,2}`;

/** Case-insensitive alternation without the i flag (which would break \p{Lu}). */
function anyCase(words) {
  return words
    .map((w) => w.replace(/[a-z]/g, (c) => `[${c}${c.toUpperCase()}]`).replace(/ /g, '[ \\t]+'))
    .join('|');
}

const words = (s) => new Set(s.split(' '));
// Organisation and place words: a capitalized phrase using one is not a person.
const ORG_PLACE = words(
  'Islands Island University College School Institute Foundation Church Club Company Corporation Inc Ltd ' +
  'Association Society Trust Program Project Committee Department Council Ministry Government Bank Center ' +
  'Centre Rise Care City County State States United New South North East West Pacific Province Lake Street ' +
  'Road Health Water Clean Education Job Creation Rotary Honiara Guadalcanal Malaita Utah Zealand'
);
// Capitalized words that start sentences or are dates, not names.
const COMMON = words(
  'We I The An Please Thank Thanks Hi Hello Hey Dear Our My If And But So Can Could Would Is Are Am Do Does ' +
  'How What When Where Who Why Looking Hope Let Yes No Also Just Best Regards Sincerely Cheers You Your They ' +
  'It This That These Those There Here Not For From With Monday Tuesday Wednesday Thursday Friday Saturday ' +
  'Sunday January February March July August September October November December'
);
// Lower-case words that end a name after "my name is ...".
const STOP = words('and or but i from the a an my so who with at in of to is am');

const bare = (w) => w.replace(/['’].*$/, '');
const isCommon = (w) => COMMON.has(bare(w));
const REDACTED = '[REDACTED_NAME]';

// "my name is jane": the cue is strong, so the name may be lower-case.
const MY_NAME_RE = new RegExp(
  `\\b((?:${anyCase(['my name is', "my name's", 'my name’s', 'i am called'])})[ \\t]+)(\\p{L}[\\p{L}'’-]*(?:[ \\t]+\\p{L}[\\p{L}'’-]*){0,2})`,
  'gu'
);
const TITLE_NAME_RE = new RegExp(`\\b(?:Mr|Mrs|Ms|Miss|Mx|Dr|Prof)\\b\\.?[ \\t]+${NAME}`, 'gu');
// "Thanks, X" / "Regards,\nX". A comma, dash, colon or line break must follow
// the sign-off word, so "Thank you. We..." is left alone.
const SIGNOFF_RE = new RegExp(
  `\\b((?:${anyCase(['thanks', 'thank you', 'many thanks', 'kind regards', 'best regards', 'warm regards', 'regards', 'best wishes', 'best', 'sincerely', 'cheers', 'respectfully', 'blessings'])})(?:[ \\t]*[,:–—-][ \\t]*(?:\\r?\\n[ \\t]*)?|[ \\t]*\\r?\\n[ \\t]*))(${NAME})`,
  'gu'
);
// A last line like "- Hannah".
const DASH_SIGN_RE = new RegExp(`((?:^|\\n)[ \\t]*[–—-]{1,2}[ \\t]*)(${NAME})(?=\\s*$)`, 'gu');
// "I am X", "I'm X", "this is X", "from X": only when X is capitalized.
const INTRO_RE = new RegExp(`\\b((?:[Ii] am|[Ii]['’]m|[Tt]his is|[Ff]rom)[ \\t]+)(${NAME})`, 'gu');
// Two or more capitalized words in a row.
const PAIR_RE = new RegExp(`(?<![\\p{L}\\p{N}_\\[])${CAP}(?:[ \\t]+(?:\\p{Lu}\\.[ \\t]*)?${CAP})+`, 'gu');

function redactAfterMyName(match, intro, name) {
  const parts = name.split(/([ \t]+)/); // keeps the spaces
  let end = 0;
  while (end < parts.length && !STOP.has(parts[end].toLowerCase())) end += 2;
  if (end === 0) return match;
  return `${intro}${REDACTED}${parts.slice(end - 1).join('')}`;
}

function redactSignoff(match, intro, name) {
  return isCommon(name.split(/[ \t]+/)[0]) ? match : `${intro}${REDACTED}`;
}

function redactIntro(match, intro, name) {
  const parts = name.split(/[ \t]+/);
  if (parts.some((w) => ORG_PLACE.has(bare(w))) || isCommon(parts[0])) return match;
  return `${intro}${REDACTED}`;
}

/**
 * Redact runs of 2+ capitalized words. The first word of a sentence is
 * capitalized anyway, so it is not counted; organisation, place and common
 * words break a run.
 */
function redactPairs(match, offset, whole) {
  const before = whole.slice(0, offset).replace(/[ \t"'“‘(]+$/, '');
  const startsSentence = before === '' || /[.!?:\n\r•]$/.test(before);
  const tokens = match.split(/([ \t]+(?:\p{Lu}\.[ \t]*)?)/u); // word, gap, word, ...
  const person = (i) => !(startsSentence && i === 0) && !ORG_PLACE.has(bare(tokens[i])) && !isCommon(tokens[i]);
  let out = '';
  for (let i = 0; i < tokens.length; ) {
    let j = i;
    while (j < tokens.length && person(j)) j += 2;
    if (j - i >= 4) { // two or more words
      out += REDACTED;
      i = j - 1; // continue with the gap after the name
    } else {
      out += tokens[i];
      i += 1;
    }
    // After a word comes its gap; copy it and move to the next word.
    if (i % 2 === 1) {
      out += tokens[i] || '';
      i += 1;
    }
  }
  return out;
}

function scrubNames(text) {
  return text
    .replace(MY_NAME_RE, redactAfterMyName)
    .replace(TITLE_NAME_RE, REDACTED)
    .replace(SIGNOFF_RE, redactSignoff)
    .replace(DASH_SIGN_RE, redactSignoff)
    .replace(INTRO_RE, redactIntro)
    .replace(PAIR_RE, redactPairs);
}

function scrubText(text) {
  if (!text) return '';
  const cleaned = String(text)
    .replace(EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(URL_RE, '[REDACTED_LINK]')
    // Long digit runs first, so an international "+677 7412345" is caught
    // whole (including the plus) before the shorter US-style pattern runs.
    .replace(LONG_DIGITS_RE, '[REDACTED_PHONE]')
    .replace(PHONE_RE, '[REDACTED_PHONE]');
  return scrubNames(cleaned);
}

// Quick check used by tests and by bedrock.js as a last safety gate: does this
// string still look like it contains an email or phone number?
function containsPII(text) {
  const s = String(text || '');
  return new RegExp(EMAIL_RE.source).test(s) || new RegExp(PHONE_RE.source).test(s);
}

// Does this string hold a web link? Also catches a bare domain such as
// "example.org". Used to check model-written text before it is stored.
const BARE_DOMAIN_RE = /\b[a-z0-9-]+\.(?:com|org|net|edu|gov|io|co|life|info|me|app|ly)\b/i;
function containsLink(text) {
  const s = String(text || '');
  return new RegExp(URL_RE.source, 'i').test(s) || BARE_DOMAIN_RE.test(s);
}

// The only values that may reach the model. Everything is checked HERE, at
// the sink, against fixed lists: whatever a caller passes, an unknown value is
// dropped (or becomes 'other' / null), never forwarded.
const AI_INQUIRY_TYPES = ['donor', 'funder', 'university', 'business', 'volunteer_mentor', 'other'];
const AI_PILLAR_SLUGS = ['education', 'clean-water-shelter', 'job-creation'];
const AI_SUPPORT_KEYS = ['one_time_gift', 'recurring_gift', 'grant_funding', 'business_partnership',
  'student_project', 'mentoring', 'in_kind'];
const AI_GIVING_RANGES = ['Under $100', '$100 - $499', '$500 - $999', '$1,000 - $4,999',
  '$5,000 - $9,999', '$10,000+', 'Not sure yet'];

// Build the only object that may ever be sent to the AI for triage:
// categories and counts. Message text is NEVER included (there is no option
// for it): the scrubber can miss names, see docs/ai/AI_ACCURACY_REPORT.md.
function sanitizeInquiryForAI(inquiry) {
  const message = String(inquiry.message || '');
  const supportTypes = Array.isArray(inquiry.support_types) ? inquiry.support_types : [];
  return {
    inquiry_type: AI_INQUIRY_TYPES.includes(inquiry.inquiry_type) ? inquiry.inquiry_type : 'other',
    pillar: AI_PILLAR_SLUGS.includes(inquiry.pillar) ? inquiry.pillar : null,
    support_types: [...new Set(supportTypes.filter((k) => AI_SUPPORT_KEYS.includes(k)))],
    // a USD category like "$1,000 - $4,999", never an exact amount
    giving_range: AI_GIVING_RANGES.includes(inquiry.giving_range) ? inquiry.giving_range : null,
    message_length: message.length,
    link_count: (message.match(/(https?:\/\/|www\.)/gi) || []).length,
  };
}

module.exports = {
  scrubText, containsPII, containsLink, sanitizeInquiryForAI, AI_INQUIRY_TYPES, AI_PILLAR_SLUGS, AI_SUPPORT_KEYS, AI_GIVING_RANGES,
};
