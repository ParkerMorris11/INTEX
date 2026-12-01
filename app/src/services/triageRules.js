// triageRules.js
// Rules-first inquiry sorting. This is the default, $0, no-AI path (team
// decision D8): every inquiry is sorted by a lookup table an admin can edit,
// so SR&C never *needs* an AI account for the CRM to work.
//
// What the rules decide:
//   - inquiry type: taken straight from the Get Involved path the visitor used
//   - pillar: taken from the boxes they ticked
//   - value tier: from the giving range they picked (categories only)
//   - spam flag: honeypot field + too many links in the message
//   - owner + partnership fit: from the triage_rules table
//     (inquiry_type + pillar_id -> owner_user_id)
//
// The lookup itself is the database function triage_rule_for() from
// migration 006, so the SQL and the admin "Inquiry routing" page agree on
// one rule order: exact type before "any type", exact pillar before
// "any pillar", then lowest priority number. Only active rules count.
// If nothing matches, the inquiry stays unassigned and shows up as
// "Unassigned" in the CRM, which is safer than guessing.

const db = require('../config/db');

// The six inquiry types the public form offers (matches the DB check list).
const INQUIRY_TYPES = ['donor', 'funder', 'university', 'business', 'volunteer_mentor', 'other'];

// More than this many links in a message is a strong spam signal for a small
// nonprofit form. Real partners rarely paste several URLs into a first note.
const MAX_LINKS_BEFORE_SPAM = 3;

function normalizeType(type) {
  const t = String(type || '').trim().toLowerCase();
  return INQUIRY_TYPES.includes(t) ? t : 'other';
}

// Count http(s) links and bare "www." links in the message.
function countLinks(message) {
  const matches = String(message || '').match(/(https?:\/\/|www\.)/gi);
  return matches ? matches.length : 0;
}

// Turn a giving range string into a simple value tier staff can sort on.
// We only ever look at the category the visitor picked, never a dollar amount
// they typed, and all ranges are in USD.
function valueTier(givingRange) {
  const g = String(givingRange || '').toLowerCase();
  if (!g) return 'unknown';
  if (g.includes('10,000') || g.includes('10000') || g.includes('+')) return 'high';
  if (g.includes('1,000') || g.includes('1000') || g.includes('5,000') || g.includes('5000')) return 'medium';
  return 'standard';
}

// Find the matching rule for a type + pillar id. Returns the rule row or null.
async function findRule(inquiryType, pillarId) {
  const { rows } = await db.query(
    'SELECT id, owner_user_id, partnership_fit FROM triage_rule_for($1, $2)',
    [inquiryType, pillarId || null]
  );
  return rows[0] || null;
}

// Main entry point. Pass what the form gave us; get back the rules' suggestion.
// `pillarId` is the first ticked pillar (already looked up from its slug).
// `honeypotFilled` is true when the hidden trap field had a value (bots fill it).
async function triage({ inquiryType, pillarId, message, givingRange, honeypotFilled = false }) {
  const type = normalizeType(inquiryType);
  const links = countLinks(message);
  let spamReason = null;
  if (honeypotFilled) spamReason = 'hidden trap field filled';
  else if (links > MAX_LINKS_BEFORE_SPAM) spamReason = `${links} links in message`;

  let rule = null;
  try {
    rule = await findRule(type, pillarId);
  } catch (err) {
    // A broken rules table must never lose an inquiry. Log it and leave the
    // inquiry unassigned; staff will see it in the CRM "Unassigned" filter.
    console.error('[triageRules] rule lookup failed:', err.message);
  }

  return {
    source: 'rules', // shown to staff as the "Sorted by rules" badge
    inquiry_type: type,
    pillar_id: pillarId || null,
    value_tier: valueTier(givingRange),
    is_spam: Boolean(spamReason),
    spam_reason: spamReason,
    owner_user_id: rule ? rule.owner_user_id : null,
    triage_rule_id: rule ? rule.id : null,
    partnership_fit: rule ? rule.partnership_fit : null,
  };
}

module.exports = {
  INQUIRY_TYPES,
  MAX_LINKS_BEFORE_SPAM,
  normalizeType,
  countLinks,
  valueTier,
  findRule,
  triage,
};
