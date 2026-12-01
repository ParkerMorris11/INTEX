// routes/api/inquiries.js
// Public inquiry form handler, mounted at /api/inquiries.
//
// app.js mounts it like this, so the rate limit and CSRF check run first:
//   app.use('/api/inquiries', <publicFormLimiter on POST>, csrf.verifyApi, require('./routes/api/inquiries'));
// (We don't add the limiter again here: running the same limiter twice would
// count every post double.)
//
// POST /api/inquiries flow (build item B11):
//   1. honeypot: a hidden "website" field real people never see. If it's
//      filled, it's a bot. We pretend it worked (so the bot learns nothing)
//      and save nothing.
//   2. validate the required fields + consent checkbox.
//   3. upsert the contact by email (lower-cased), so the same person writing
//      twice is ONE contact with two inquiries.
//   4. sort it with the rules table (type + pillar -> owner). No AI needed.
//   5. insert the inquiry (status "New") and its pillar links.
//   6. if the optional AI switch is on, store its type/pillar suggestion next
//      to the rules result. The owner ALWAYS comes from our routing table.
//   7. send the fixed auto-reply + staff alert (SES if configured, else logged).
//   8. redirect to /contact?thanks=1.

const express = require('express');
const db = require('../../config/db');
const triageRules = require('../../services/triageRules');
const email = require('../../services/email');
const bedrock = require('../../services/ai/bedrock');
// The giving-range dropdown's USD categories (one list, owned by the public form).
const { GIVING_RANGES } = require('../public');

const router = express.Router();

// Parse normal HTML form posts (safe even if app.js already parsed the body).
router.use(express.urlencoded({ extended: false, limit: '20kb' }));
router.use(express.json({ limit: '20kb' }));

// The hidden trap field on the public form is name="website".
const HONEYPOT_FIELDS = ['website', 'company_website'];

// Conditional form rules:
//   - Organization is required for institutional/organizational inquiry types
//     (not required for individual types: donor, volunteer_mentor, other).
//   - Giving range is only accepted for donor and funder inquiries.
//   - University program is only accepted for university inquiries.
const ORG_REQUIRED_TYPES = ['funder', 'university', 'business'];
const GIVING_ALLOWED_TYPES = ['donor', 'funder'];

function clean(value, max = 500) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

// Pillars arrive as one value or an array of ticked boxes (slugs).
function toArray(value) {
  if (value == null || value === '') return [];
  return (Array.isArray(value) ? value : [value]).map((v) => clean(v, 60).toLowerCase()).filter(Boolean);
}

function wantsJson(req) {
  return req.is('application/json') || (req.get('accept') || '').includes('application/json');
}

// Send the visitor back to the form page they came from (only our own paths).
function backTo(req, query) {
  const source = clean(req.body && req.body.source_page, 120);
  const path = /^\/[a-z0-9/-]*$/i.test(source) ? source : '/contact';
  return `${path}?${query}`;
}

router.post('/', async (req, res, next) => {
  const body = req.body || {};

  // 1. Honeypot.
  if (HONEYPOT_FIELDS.some((f) => clean(body[f]).length > 0)) {
    console.log('[inquiries] honeypot triggered; dropping submission');
    return wantsJson(req) ? res.json({ ok: true }) : res.redirect(303, '/contact?thanks=1');
  }

  // 2. Validate.
  const name = clean(body.full_name || body.name, 150);
  const emailAddr = clean(body.email, 255).toLowerCase(); // case-insensitive dedupe
  const message = clean(body.message, 4000);
  const consentRaw = body.consent_to_contact != null ? body.consent_to_contact : body.consent;
  const consent = consentRaw === 'on' || consentRaw === 'true' || consentRaw === true;
  const pillarSlugs = toArray(body.pillars || body.pillar);
  const inquiryType = triageRules.normalizeType(body.inquiry_type || body.type);
  const organization = clean(body.organization, 150) || null;
  const universityProgram = clean(body.university_program, 150) || null;
  // Giving range must be one of the dropdown's USD categories. Anything else
  // (for example a crafted post with an exact amount) is not stored at all:
  // the CRM only ever holds a category, never a dollar figure.
  const givingRaw = clean(body.giving_range, 80);
  const givingRange = GIVING_RANGES.includes(givingRaw) ? givingRaw : null;
  // Extra details from the public form (country/state, role, support types,
  // newsletter). Country is required on the form but optional here so JSON
  // callers and older forms still work. Newsletter is its own opt-in, never
  // implied by consent_to_contact, and an existing opt-in is never cleared
  // by a later post (see the ON CONFLICT below).
  const orgRole = clean(body.organization_role, 100) || null;
  const countryState = clean(body.country_state, 100) || null;
  const newsletter = body.newsletter_opt_in === 'on' || body.newsletter_opt_in === 'true' || body.newsletter_opt_in === true;
  const supportKeys = toArray(body.support_types).filter((k) => /^[a-z_]+$/.test(k)).slice(0, 10);

  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddr);
  if (!name || !emailLooksValid || !message || !consent) {
    if (wantsJson(req)) return res.status(400).json({ error: 'missing_fields' });
    return res.redirect(303, backTo(req, 'error=missing'));
  }

  if (ORG_REQUIRED_TYPES.includes(inquiryType) && !organization) {
    if (wantsJson(req)) {
      return res.status(400).json({
        error: 'organization_required',
        message: 'Organization is required for funder, university, and business inquiries.',
      });
    }
    return res.redirect(303, backTo(req, 'error=organization'));
  }

  if (givingRaw && !GIVING_ALLOWED_TYPES.includes(inquiryType)) {
    if (wantsJson(req)) {
      return res.status(400).json({
        error: 'giving_range_not_allowed',
        message: 'Giving range is only accepted for donor or funder inquiries.',
      });
    }
    return res.redirect(303, backTo(req, 'error=giving_range'));
  }

  if (universityProgram && inquiryType !== 'university') {
    if (wantsJson(req)) {
      return res.status(400).json({
        error: 'university_program_not_allowed',
        message: 'University program is only accepted for university inquiries.',
      });
    }
    return res.redirect(303, backTo(req, 'error=university_program'));
  }

  try {
    // Look up the ticked pillar slugs. The first one drives routing.
    let pillarIds = [];
    if (pillarSlugs.length) {
      const found = await db.query(
        'SELECT id, slug FROM pillars WHERE slug = ANY($1::text[])', [pillarSlugs]
      );
      // Keep the visitor's order so "first ticked" is predictable.
      pillarIds = pillarSlugs
        .map((slug) => (found.rows.find((r) => r.slug === slug) || {}).id)
        .filter(Boolean);
    }

    // 4. Rules triage (read-only, so a failure here can't half-save anything).
    const rules = await triageRules.triage({
      inquiryType,
      pillarId: pillarIds[0] || null,
      message,
      givingRange,
    });

    let inquiryId;
    await db.withTransaction(async (client) => {
      // 3. Upsert the contact. The unique email keeps one row per person; we
      // refresh their name and keep any phone/org we already had.
      // Newsletter: ticking it opts in; leaving it blank never un-subscribes
      // someone who opted in on an earlier form.
      const contact = await client.query(
        `INSERT INTO contacts (email, full_name, phone, organization_name, organization_role, country_state, newsletter_opt_in)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO UPDATE
           SET full_name = EXCLUDED.full_name,
               phone = COALESCE(EXCLUDED.phone, contacts.phone),
               organization_name = COALESCE(EXCLUDED.organization_name, contacts.organization_name),
               organization_role = COALESCE(EXCLUDED.organization_role, contacts.organization_role),
               country_state = COALESCE(EXCLUDED.country_state, contacts.country_state),
               newsletter_opt_in = contacts.newsletter_opt_in OR EXCLUDED.newsletter_opt_in,
               updated_at = NOW()
         RETURNING id`,
        [emailAddr, name, clean(body.phone, 50) || null, organization,
          orgRole, countryState, newsletter]
      );

      // 5. Insert the inquiry with the rules' decisions.
      const inquiry = await client.query(
        `INSERT INTO inquiries
           (contact_id, inquiry_type, pillar_id, giving_range, university_program, message,
            consent_to_contact, source_page, status, owner_user_id, triage_source, triage_rule_id,
            partnership_fit, is_spam_suspected, spam_reason, triaged_at)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7, 'New', $8, 'rules', $9, $10, $11, $12, NOW())
         RETURNING id`,
        [contact.rows[0].id, rules.inquiry_type, rules.pillar_id, givingRange,
          universityProgram, message,
          clean(body.source_page, 120) || 'contact', rules.owner_user_id, rules.triage_rule_id,
          rules.partnership_fit, rules.is_spam, rules.spam_reason]
      );
      inquiryId = inquiry.rows[0].id;

      // Link every ticked pillar (many-to-many table keeps the schema 3NF).
      if (pillarIds.length) {
        await client.query(
          `INSERT INTO inquiry_pillars (inquiry_id, pillar_id)
           SELECT $1, unnest($2::int[]) ON CONFLICT DO NOTHING`,
          [inquiryId, pillarIds]
        );
      }
      // Support types ticked (money, mentoring, student project...). Unknown
      // keys simply match nothing in the lookup table.
      if (supportKeys.length) {
        await client.query(
          `INSERT INTO inquiry_support_types (inquiry_id, support_type_id)
           SELECT $1, id FROM support_types WHERE support_key = ANY($2::text[])
           ON CONFLICT DO NOTHING`,
          [inquiryId, supportKeys]
        );
      }
    });

    // Everything below runs AFTER the inquiry is safely saved; none of it can
    // lose the inquiry if it fails.

    // 6. Optional AI suggestion. When the switch is off (the default) this
    // returns { status: 'off' } without calling any model.
    const ai = await bedrock.suggestTriage(
      { inquiry_type: rules.inquiry_type, pillar: pillarSlugs[0] || null, giving_range: givingRange, message },
      { inquiryId, isSpam: rules.is_spam }
    );
    // $2 is cast to text once: Postgres refuses to guess one type for a parameter
    // used both as a VARCHAR column value and in a text comparison.
    await db.query(
      `UPDATE inquiries
          SET ai_triage_status = $2::text, ai_triage_json = $3::jsonb, ai_is_spam_suspected = $4::boolean,
              ai_model_used = $5::text, ai_processed_at = CASE WHEN $2::text = 'completed' THEN NOW() END
        WHERE id = $1`,
      [inquiryId, ai.status, ai.suggestion ? JSON.stringify(ai.suggestion) : null,
        ai.suggestion ? ai.suggestion.is_spam : null, ai.suggestion ? ai.suggestion.model : null]
    ).catch((err) => console.error('[inquiries] could not store AI result:', err.message));

    // 7. Emails. Skipped for suspected spam so we don't reply to bots.
    if (!rules.is_spam) {
      const reply = await email.sendInquiryAutoReply({ email: emailAddr, name, inquiryType: rules.inquiry_type });
      // Record when the receipt went out (or was logged). This never touches
      // last_human_response_at, so the 5-business-day clock keeps running.
      await db.query('UPDATE inquiries SET auto_reply_sent_at = NOW() WHERE id = $1', [inquiryId])
        .catch(() => {});
      if (reply.mode === 'error') console.warn(`[inquiries] auto-reply failed for inquiry ${inquiryId}`);

      let ownerEmail = null;
      if (rules.owner_user_id) {
        const owner = await db.query('SELECT email FROM users WHERE id = $1', [rules.owner_user_id])
          .catch(() => ({ rows: [] }));
        ownerEmail = owner.rows[0] && owner.rows[0].email;
      }
      await email.sendStaffAlert({ ownerEmail, inquiryId, inquiryType: rules.inquiry_type });
    }

    // 8. Done.
    if (wantsJson(req)) return res.status(201).json({ ok: true });
    return res.redirect(303, '/contact?thanks=1');
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
