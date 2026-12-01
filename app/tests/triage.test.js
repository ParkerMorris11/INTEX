'use strict';

/**
 * Inquiry triage with the $0 rules table (decision D8, build item B11).
 *
 * Posts 30 varied inquiries through the real public endpoint
 * (POST /api/inquiries): all six types, every pillar plus "none", USD giving
 * ranges for donors and funders, one message full of links (spam signal), and
 * 10 people writing 3 times each with their email typed in different ways.
 *
 * Checks:
 *   - every inquiry got an owner from the rules table (never left to chance),
 *     the SAME owner the database's triage_rule_for() picks for its type + pillar
 *   - donor and funder inquiries go to someone who may see giving ranges
 *   - contacts are de-duplicated by email: 10 contacts, 3 inquiries each
 *   - the hidden honeypot field drops a bot post without saving anything
 *
 * Each post comes from its own made-up IP, so the 5-posts-per-10-minutes
 * spam limit (per IP) doesn't stop the test. See helpers/env.js.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { GIVING_RANGES } = require('../src/routes/public');
const { INQUIRY_TYPES } = require('../src/services/triageRules');

let anon;
let pillarSlugs;

before(async () => {
  await h.start();
  anon = h.client();
  // Retired pillars (Local Jobs) are not on the form, so only current ones are sent.
  const { rows } = await h.db.query('SELECT slug FROM pillars WHERE NOT is_retired ORDER BY display_order, id');
  pillarSlugs = rows.map((r) => r.slug);
  assert.ok(pillarSlugs.length >= 4, 'the four program areas are seeded');
});
after(() => h.stop());

/** Person n's email, written three different ways (the server should treat them as one). */
function emailFor(n, variant) {
  const base = `tri-${h.RUN}-p${n}@example.org`;
  if (variant === 0) return base;
  if (variant === 1) return base.toUpperCase();
  return `  ${base.replace('tri-', 'Tri-')}  `;
}

test('30 varied inquiries: every one gets an owner by the rules, and contacts dedupe by email', async () => {
  const people = 10;
  for (let n = 0; n < people; n += 1) h.trackContactEmail(emailFor(n, 0));

  const sent = [];
  for (let i = 0; i < 30; i += 1) {
    const type = INQUIRY_TYPES[i % INQUIRY_TYPES.length];
    const pillar = [null, ...pillarSlugs][i % (pillarSlugs.length + 1)];
    const money = type === 'donor' || type === 'funder';
    const spam = i === 17;
    const body = {
      full_name: `TEST Person ${i % people}`,
      email: emailFor(i % people, Math.floor(i / people)),
      message: spam
        ? 'Visit https://a.example https://b.example https://c.example https://d.example now'
        : `TEST inquiry ${i} (${type}${pillar ? `, ${pillar}` : ''}) from the automated test run ${h.RUN}.`,
      inquiry_type: type,
      consent_to_contact: true,
      source_page: '/get-involved',
    };
    if (pillar) body.pillars = [pillar];
    if (money) body.giving_range = GIVING_RANGES[i % GIVING_RANGES.length];
    if (['funder', 'university', 'business'].includes(type)) body.organization = 'TEST Organization';

    const res = await anon.postJson('/api/inquiries', body, { ip: `10.200.${i}.1` });
    assert.equal(res.status, 201, `inquiry ${i}: ${res.text}`);
    sent.push({ i, type, pillar, spam });
  }

  const { rows } = await h.db.query(
    `SELECT i.id, i.inquiry_type, i.pillar_id, i.owner_user_id, i.triage_source, i.triage_rule_id,
            i.is_spam_suspected, i.status, c.id AS contact_id, c.email,
            (SELECT r.owner_user_id FROM triage_rule_for(i.inquiry_type, i.pillar_id) r LIMIT 1) AS rule_owner,
            (SELECT r.id FROM triage_rule_for(i.inquiry_type, i.pillar_id) r LIMIT 1) AS rule_id,
            ou.is_active AS owner_active,
            EXISTS (SELECT 1 FROM user_roles ur
                      JOIN role_permissions rp ON rp.role_id = ur.role_id
                      JOIN permissions p ON p.id = rp.permission_id
                     WHERE ur.user_id = i.owner_user_id AND p.permission_key = 'crm:view_financials') AS owner_sees_money,
            EXISTS (SELECT 1 FROM user_roles ur
                      JOIN role_permissions rp ON rp.role_id = ur.role_id
                      JOIN permissions p ON p.id = rp.permission_id
                     WHERE ur.user_id = i.owner_user_id
                       AND p.permission_key IN ('crm:view_general', 'crm:view_financials')) AS owner_has_crm
       FROM inquiries i
       JOIN contacts c ON c.id = i.contact_id
       LEFT JOIN users ou ON ou.id = i.owner_user_id
      WHERE c.email LIKE $1
      ORDER BY i.id`,
    [`tri-${h.RUN}-p%@example.org`]
  );
  assert.equal(rows.length, 30, 'all 30 inquiries were saved');

  for (const r of rows) {
    assert.ok(r.owner_user_id, `inquiry ${r.id} (${r.inquiry_type}) has no owner`);
    assert.equal(r.triage_source, 'rules');
    assert.equal(r.status, 'New');
    assert.equal(r.triage_rule_id, r.rule_id, `inquiry ${r.id} was sorted by a different rule than the table picks`);
    assert.equal(r.owner_user_id, r.rule_owner, `inquiry ${r.id} owner does not match the rules table`);
    assert.equal(r.owner_active, true, `inquiry ${r.id} went to an inactive user`);
    assert.equal(r.owner_has_crm, true, `inquiry ${r.id} went to someone who can't open the CRM`);
    if (r.inquiry_type === 'donor' || r.inquiry_type === 'funder') {
      assert.equal(r.owner_sees_money, true, `${r.inquiry_type} inquiry ${r.id} went to someone who can't see giving ranges`);
    }
  }

  // Every type and every pillar (and "no pillar") was exercised.
  assert.deepEqual([...new Set(rows.map((r) => r.inquiry_type))].sort(), [...INQUIRY_TYPES].sort());
  assert.ok(rows.some((r) => r.pillar_id === null));
  assert.equal(new Set(rows.filter((r) => r.pillar_id).map((r) => r.pillar_id)).size, pillarSlugs.length);

  // The link-stuffed message is flagged, but still owned so a person checks it.
  const spamRows = rows.filter((r) => r.is_spam_suspected);
  assert.equal(spamRows.length, 1);
  assert.ok(spamRows[0].owner_user_id);

  // Dedupe: 10 people -> 10 contacts, each with 3 inquiries, stored lower-case.
  const byContact = new Map();
  rows.forEach((r) => byContact.set(r.contact_id, (byContact.get(r.contact_id) || 0) + 1));
  assert.equal(byContact.size, people);
  assert.ok([...byContact.values()].every((n) => n === 3));
  assert.ok(rows.every((r) => r.email === r.email.trim().toLowerCase()));
  const { rows: contacts } = await h.db.query(
    'SELECT COUNT(*)::int AS n FROM contacts WHERE lower(email) LIKE $1', [`tri-${h.RUN}-p%@example.org`]
  );
  assert.equal(contacts[0].n, people);
});

test('the honeypot field drops a bot post without saving anything', async () => {
  const email = h.trackContactEmail(`tri-${h.RUN}-bot@example.org`);
  const res = await anon.postJson('/api/inquiries', {
    full_name: 'Bot',
    email,
    message: 'Cheap pills',
    inquiry_type: 'donor',
    consent_to_contact: true,
    website: 'https://spam.example',
  }, { ip: '10.201.0.1' });
  assert.equal(res.status, 200, 'the bot is told it worked');
  const { rows } = await h.db.query('SELECT COUNT(*)::int AS n FROM contacts WHERE email = $1', [email]);
  assert.equal(rows[0].n, 0);
});

test('missing consent or email is refused', async () => {
  const email = h.trackContactEmail(`tri-${h.RUN}-noconsent@example.org`);
  const noConsent = await anon.postJson('/api/inquiries', {
    full_name: 'No Consent', email, message: 'Hello', inquiry_type: 'volunteer_mentor',
  }, { ip: '10.201.0.2' });
  assert.equal(noConsent.status, 400);
  const noEmail = await anon.postJson('/api/inquiries', {
    full_name: 'No Email', email: 'not-an-email', message: 'Hello', consent_to_contact: true,
  }, { ip: '10.201.0.3' });
  assert.equal(noEmail.status, 400);
  const { rows } = await h.db.query('SELECT COUNT(*)::int AS n FROM contacts WHERE email = $1', [email]);
  assert.equal(rows[0].n, 0);
});
