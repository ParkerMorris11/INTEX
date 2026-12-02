'use strict';

// services/universityApplications.js
// The public University Project Board (plan 06, slice 06.1, CL-B10).
//
//   openChallenges()          challenges a student can see and apply to
//   findOpenChallenge(id)     one of them, or null (hidden, closed or missing)
//   validate(body)            { values, members, errors } from the apply form
//   submit(req, challenge, v) saves one application in ONE transaction
//
// What submit() writes, all or nothing:
//   1. contacts            upsert by email. A person we already know keeps their
//                          name and organization: a public form must not rename
//                          a donor or staff contact. New contacts get both.
//   2. inquiries           type 'university', consent recorded, source_page set,
//                          sorted by the rules table, so the lead shows up in
//                          the CRM, triage and receipt flow like any inquiry
//   3. inquiry_pillars     the challenge's pillar
//   4. university_applications   linked to the inquiry (inquiry_id)
//   5. application_members       the optional extra team members
//   6. email_outbox        the fixed receipt + owner alert (emailOutbox.enqueue)
//   7. audit_logs          UNIVERSITY_APPLICATION_SUBMITTED
//
// One application per team lead email per challenge: the table has
// UNIQUE (challenge_id, contact_id). A repeat is rolled back whole (no second
// inquiry, no contact change) and the visitor is told we already have it.

const db = require('../config/db');
const triageRules = require('./triageRules');
const outbox = require('./emailOutbox');
const { logAudit } = require('../middleware/audit');

// Lengths follow the columns (VARCHAR sizes). TEXT columns get a sane cap.
const LIMITS = {
  full_name: 150, // contacts.full_name
  email: 255, // contacts.email
  university_name: 150, // university_applications.university_name
  university_program: 150, // inquiries.university_program
  team_summary: 2000, // TEXT
  proposal_text: 8000, // TEXT
  member_name: 150, // application_members.member_name
  member_email: 255,
  member_program: 150,
};
const MEMBER_SLOTS = 3;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HONEYPOT_FIELDS = ['website', 'company_website'];

class DuplicateApplication extends Error {}

function text(value) {
  return String(value == null ? '' : value).trim();
}

function honeypotFilled(body) {
  return HONEYPOT_FIELDS.some((f) => text(body && body[f]).length > 0);
}

async function openChallenges() {
  const { rows } = await db.query(
    `SELECT uc.id, uc.title, uc.problem_statement, uc.desired_outcome, uc.eligibility,
            uc.funding_info, p.name AS pillar_name
       FROM university_challenges uc
       JOIN pillars p ON p.id = uc.pillar_id
      WHERE uc.is_public = TRUE AND uc.status = 'Open'
      ORDER BY uc.created_at DESC, uc.id DESC`
  );
  return rows;
}

async function findOpenChallenge(id) {
  if (!/^[1-9][0-9]{0,8}$/.test(String(id))) return null;
  const { rows } = await db.query(
    `SELECT uc.id, uc.title, uc.problem_statement, uc.desired_outcome, uc.eligibility,
            uc.funding_info, uc.pillar_id, p.name AS pillar_name
       FROM university_challenges uc
       JOIN pillars p ON p.id = uc.pillar_id
      WHERE uc.id = $1 AND uc.is_public = TRUE AND uc.status = 'Open'`,
    [Number(id)]
  );
  return rows[0] || null;
}

/**
 * Check the apply form. Returns the trimmed values (to re-show the form),
 * the member rows to save, and a list of { field, message } errors.
 * Too-long text is an error, not silently cut, so nothing is lost.
 */
function validate(body = {}) {
  const v = {};
  for (const key of ['full_name', 'email', 'university_name', 'university_program', 'team_summary', 'proposal_text']) {
    v[key] = text(body[key]);
  }
  v.email = v.email.toLowerCase();
  const consentRaw = body.consent_to_contact;
  v.consent = consentRaw === 'on' || consentRaw === 'true' || consentRaw === true;

  const errors = [];
  const need = (field, label) => {
    if (!v[field]) errors.push({ field, message: `${label} is required.` });
    else if (v[field].length > LIMITS[field]) {
      errors.push({ field, message: `${label} must be ${LIMITS[field]} characters or fewer.` });
    }
  };
  need('full_name', 'Team lead name');
  if (!v.email) errors.push({ field: 'email', message: 'Email is required.' });
  else if (v.email.length > LIMITS.email || !EMAIL_RE.test(v.email)) {
    errors.push({ field: 'email', message: 'Enter a valid email address.' });
  }
  need('university_name', 'University or school');
  if (v.university_program.length > LIMITS.university_program) {
    errors.push({ field: 'university_program', message: `Program or class must be ${LIMITS.university_program} characters or fewer.` });
  }
  need('team_summary', 'Team summary');
  need('proposal_text', 'Proposal');

  v.members = [];
  const members = [];
  const seenNames = new Set();
  for (let i = 1; i <= MEMBER_SLOTS; i += 1) {
    const m = {
      name: text(body[`member_${i}_name`]),
      email: text(body[`member_${i}_email`]).toLowerCase(),
      program: text(body[`member_${i}_program`]),
    };
    v.members.push(m);
    if (!m.name && !m.email && !m.program) continue;
    const at = `Team member ${i}`;
    if (!m.name) errors.push({ field: `member_${i}_name`, message: `${at}: add a name, or clear the row.` });
    else if (m.name.length > LIMITS.member_name) {
      errors.push({ field: `member_${i}_name`, message: `${at}: name must be ${LIMITS.member_name} characters or fewer.` });
    } else if (seenNames.has(m.name.toLowerCase())) {
      errors.push({ field: `member_${i}_name`, message: `${at}: this name is already listed.` });
    }
    if (m.email && (m.email.length > LIMITS.member_email || !EMAIL_RE.test(m.email))) {
      errors.push({ field: `member_${i}_email`, message: `${at}: enter a valid email or leave it empty.` });
    }
    if (m.program.length > LIMITS.member_program) {
      errors.push({ field: `member_${i}_program`, message: `${at}: program must be ${LIMITS.member_program} characters or fewer.` });
    }
    if (m.name) seenNames.add(m.name.toLowerCase());
    members.push(m);
  }

  if (!v.consent) {
    errors.push({ field: 'consent_to_contact', message: 'Tick the box so SR&C may contact you about this application.' });
  }
  return { values: v, members, errors };
}

/**
 * Save one application. Throws DuplicateApplication when this email already
 * applied to this challenge (nothing is saved in that case).
 */
async function submit(req, challenge, { values: v, members }) {
  // Short CRM message: the full proposal lives on the application itself.
  const message = `University project board application: "${challenge.title}".\n\nTeam summary: ${v.team_summary}`.slice(0, 4000);
  // Read-only, so a failure here can't half-save anything.
  const rules = await triageRules.triage({ inquiryType: 'university', pillarId: challenge.pillar_id, message });

  return db.withTransaction(async (client) => {
    const contact = await client.query(
      `INSERT INTO contacts (email, full_name, organization_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
         SET organization_name = COALESCE(contacts.organization_name, EXCLUDED.organization_name),
             updated_at = NOW()
       RETURNING id`,
      [v.email, v.full_name, v.university_name]
    );
    const contactId = contact.rows[0].id;

    const inquiry = await client.query(
      `INSERT INTO inquiries
         (contact_id, inquiry_type, pillar_id, university_program, message,
          consent_to_contact, source_page, status, owner_user_id, triage_source, triage_rule_id,
          partnership_fit, is_spam_suspected, spam_reason, triaged_at)
       VALUES ($1, $2, $3, $4, $5, TRUE, $6, 'New', $7, 'rules', $8, $9, $10, $11, NOW())
       RETURNING id`,
      [contactId, rules.inquiry_type, rules.pillar_id, v.university_program || null, message,
        `/university/${challenge.id}/apply`, rules.owner_user_id, rules.triage_rule_id,
        rules.partnership_fit, rules.is_spam, rules.spam_reason]
    );
    const inquiryId = inquiry.rows[0].id;
    await client.query(
      'INSERT INTO inquiry_pillars (inquiry_id, pillar_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [inquiryId, challenge.pillar_id]
    );

    const app = await client.query(
      `INSERT INTO university_applications
         (challenge_id, contact_id, inquiry_id, university_name, team_summary, proposal_text)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT ON CONSTRAINT university_applications_one_per_team DO NOTHING
       RETURNING id`,
      [challenge.id, contactId, inquiryId, v.university_name, v.team_summary, v.proposal_text]
    );
    // Throwing rolls back the contact update and the inquiry too.
    if (!app.rows[0]) throw new DuplicateApplication('already applied');
    const applicationId = app.rows[0].id;

    for (const m of members) {
      await client.query(
        `INSERT INTO application_members (application_id, member_name, member_email, member_program)
         VALUES ($1, $2, $3, $4)`,
        [applicationId, m.name, m.email || null, m.program || null]
      );
    }

    await outbox.enqueue(client, inquiryId);
    await logAudit(req, 'UNIVERSITY_APPLICATION_SUBMITTED', 'university_applications', applicationId,
      { challenge_id: challenge.id, inquiry_id: inquiryId, members: members.length }, client);
    return { applicationId, inquiryId };
  });
}

module.exports = {
  LIMITS,
  MEMBER_SLOTS,
  DuplicateApplication,
  honeypotFilled,
  openChallenges,
  findOpenChallenge,
  validate,
  submit,
};
