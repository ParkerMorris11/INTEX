'use strict';

/**
 * Staff intake in the CRM (POST /admin/crm): consent is never assumed.
 *
 *   - Without the attestation box, or without saying how the person agreed,
 *     nothing is saved.
 *   - With both, the inquiry is saved and the audit row records who attested,
 *     when, and how.
 *   - The same conditional rules as the public form apply (organization for
 *     funders/universities/businesses; giving range only for donors/funders).
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let master;

before(async () => {
  await h.start();
  master = await h.signedIn('crm-intake', ['Master / Super Admin']);
});
after(() => h.stop());

let n = 0;
function lead(extra = {}) {
  n += 1;
  const email = h.trackContactEmail(`crm-intake-${h.RUN}-${n}@example.org`);
  return {
    full_name: 'Phone Lead',
    email,
    message: 'Called to ask how to help.',
    inquiry_type: 'donor',
    source: 'phone',
    ...extra,
  };
}

async function inquiriesFor(email) {
  const { rows } = await h.db.query(
    `SELECT i.id, i.consent_to_contact, i.giving_range FROM inquiries i
       JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1`,
    [email]
  );
  return rows;
}

test('no attestation, or no method, means nothing is saved', async () => {
  for (const fields of [
    lead(),                                              // neither
    lead({ consent_method: 'verbal_phone' }),            // method but no box
    lead({ consent_attested: 'on' }),                    // box but no method
    lead({ consent_attested: 'on', consent_method: 'assumed' }), // not a real method
  ]) {
    const res = await master.client.postForm('/admin/crm', fields);
    assert.equal(res.status, 303);
    assert.equal((await inquiriesFor(fields.email)).length, 0, JSON.stringify(Object.keys(fields)));
  }
});

test('with the attestation the inquiry is saved and the audit row says who, when and how', async () => {
  const fields = lead({ consent_attested: 'on', consent_method: 'verbal_phone' });
  const res = await master.client.postForm('/admin/crm', fields);
  assert.equal(res.status, 303);
  const rows = await inquiriesFor(fields.email);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].consent_to_contact, true);

  const { rows: audit } = await h.db.query(
    `SELECT actor_user_id, created_at, metadata_json FROM audit_logs
      WHERE action_type = 'CRM_INQUIRY_CREATED' AND target_id = $1`,
    [String(rows[0].id)]
  );
  assert.equal(audit.length, 1);
  assert.equal(audit[0].actor_user_id, master.user.id);
  assert.ok(audit[0].created_at instanceof Date);
  assert.equal(audit[0].metadata_json.consent_attested, true);
  assert.equal(audit[0].metadata_json.consent_method, 'verbal_phone');
});

test('staff intake follows the public form\'s conditional rules', async () => {
  const ok = { consent_attested: 'on', consent_method: 'in_person' };
  // Organization is required for a business inquiry.
  const noOrg = lead({ ...ok, inquiry_type: 'business' });
  await master.client.postForm('/admin/crm', noOrg);
  assert.equal((await inquiriesFor(noOrg.email)).length, 0, 'business without organization refused');

  const withOrg = lead({ ...ok, inquiry_type: 'business', organization: 'Example Traders Ltd' });
  await master.client.postForm('/admin/crm', withOrg);
  assert.equal((await inquiriesFor(withOrg.email)).length, 1, 'business with organization saved');

  // A giving range is refused on a volunteer inquiry...
  const volunteerMoney = lead({ ...ok, inquiry_type: 'volunteer_mentor', giving_range: '$10,000+' });
  await master.client.postForm('/admin/crm', volunteerMoney);
  assert.equal((await inquiriesFor(volunteerMoney.email)).length, 0, 'giving range on a volunteer refused');

  // ...and kept on a donor inquiry.
  const donorMoney = lead({ ...ok, inquiry_type: 'donor', giving_range: '$10,000+' });
  await master.client.postForm('/admin/crm', donorMoney);
  const saved = await inquiriesFor(donorMoney.email);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].giving_range, '$10,000+');
});
