'use strict';

/**
 * SR&C's four program areas (migration 013, company profile CT 134 of 2026).
 *
 *   - The four areas are the only current pillars; Job Creation (Local Jobs)
 *     is retired, not deleted.
 *   - remap_legacy_pillars() moves old-model rows without losing history:
 *     water-only → Clean Water & Sanitation, housing-only → Housing Repair,
 *     unclear → both, Education → Education Support. The old ticked box stays.
 *   - Retired Local Jobs is never on a public form and is ignored if posted,
 *     but admins still see it (marked retired) on past inquiries.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const AREAS = ['education-support', 'housing-repair', 'clean-water-sanitation', 'humanitarian-assistance'];

let master;

before(async () => {
  await h.start();
  master = await h.signedIn('program-areas', ['Master / Super Admin']);
});
after(() => h.stop());

const pillarId = async (slug, q = h.db) => (await q.query('SELECT id FROM pillars WHERE slug = $1', [slug])).rows[0].id;

/** One contact + inquiry with the given routing pillar and ticked boxes. */
async function inquiry(label, message, routingId, tickedIds, q = h.db) {
  const email = h.trackContactEmail(`areas-${h.RUN}-${label}@example.org`);
  const c = await q.query(
    "INSERT INTO contacts (email, full_name) VALUES ($1, 'TEST Areas Person') RETURNING id", [email]
  );
  const i = await q.query(
    `INSERT INTO inquiries (contact_id, inquiry_type, pillar_id, message, source_page, consent_to_contact)
     VALUES ($1, 'donor', $2, $3, 'test', TRUE) RETURNING id`, [c.rows[0].id, routingId, message]
  );
  for (const p of tickedIds) {
    await q.query('INSERT INTO inquiry_pillars (inquiry_id, pillar_id) VALUES ($1, $2)', [i.rows[0].id, p]);
  }
  return i.rows[0].id;
}

async function ticked(inquiryId, q = h.db) {
  const { rows } = await q.query(
    `SELECT p.slug FROM inquiry_pillars ip JOIN pillars p ON p.id = ip.pillar_id
      WHERE ip.inquiry_id = $1 ORDER BY p.slug`, [inquiryId]
  );
  return rows.map((r) => r.slug);
}

async function routing(inquiryId, q = h.db) {
  const { rows } = await q.query(
    'SELECT p.slug FROM inquiries i LEFT JOIN pillars p ON p.id = i.pillar_id WHERE i.id = $1', [inquiryId]
  );
  return rows[0].slug;
}

test('the four program areas are current; Job Creation is retired, not deleted', async () => {
  const { rows } = await h.db.query('SELECT slug FROM pillars WHERE NOT is_retired ORDER BY display_order');
  assert.deepEqual(rows.map((r) => r.slug), AREAS);
  const jobs = await h.db.query("SELECT is_retired FROM pillars WHERE slug = 'job-creation'");
  assert.equal(jobs.rows.length, 1, 'the Job Creation row is kept');
  assert.equal(jobs.rows[0].is_retired, true);
});

test('old water-and-shelter and education rows map onto the new areas, keeping the old box', async () => {
  // Everything happens in one transaction that is rolled back, so the old-model
  // rows this test makes are never visible to anything else using the database.
  const q = await h.db.pool.connect();
  try {
    await q.query('BEGIN');
    const legacy = async (slug, name) => (await q.query(
      `INSERT INTO pillars (slug, name, icon_key, short_description, display_order)
       VALUES ($1, $2, 'x', 'TEST legacy pillar', 50) RETURNING id`, [slug, `${name} ${h.RUN}`]
    )).rows[0].id;
    const oldWater = await legacy('water-shelter', 'TEST Water & Shelter');
    const oldEdu = await legacy('education', 'TEST Education');
    const jobs = await pillarId('job-creation', q);

    const waterOnly = await inquiry('water', 'We would like to pay for a water tank for one family.', oldWater, [oldWater], q);
    const houseOnly = await inquiry('house', 'Can our group help repair a roof before cyclone season?', oldWater, [oldWater], q);
    const unclear = await inquiry('unclear', 'How can our ward help this year?', oldWater, [oldWater], q);
    const both = await inquiry('both', 'We want to fix homes and build washing sinks.', oldWater, [oldWater], q);
    const edu = await inquiry('edu', 'Could I mentor students remotely?', oldEdu, [oldEdu], q);
    const pastJobs = await inquiry('jobs', 'We could buy produce from the farming pilot.', jobs, [jobs], q);

    await q.query('SELECT remap_legacy_pillars()');

    assert.deepEqual(await ticked(waterOnly, q), ['clean-water-sanitation', 'water-shelter']);
    assert.equal(await routing(waterOnly, q), 'clean-water-sanitation');
    assert.deepEqual(await ticked(houseOnly, q), ['housing-repair', 'water-shelter']);
    assert.equal(await routing(houseOnly, q), 'housing-repair');
    for (const id of [unclear, both]) {
      assert.deepEqual(await ticked(id, q), ['clean-water-sanitation', 'housing-repair', 'water-shelter'], `#${id} gets both`);
      assert.equal(await routing(id, q), 'clean-water-sanitation');
    }
    assert.deepEqual(await ticked(edu, q), ['education', 'education-support']);
    assert.equal(await routing(edu, q), 'education-support');

    // Local Jobs history is untouched.
    assert.deepEqual(await ticked(pastJobs, q), ['job-creation']);
    assert.equal(await routing(pastJobs, q), 'job-creation');

    const { rows } = await q.query('SELECT is_retired FROM pillars WHERE id = ANY($1::int[])', [[oldWater, oldEdu]]);
    assert.ok(rows.every((r) => r.is_retired), 'the old rows are retired, not deleted');

    // Running it again changes nothing.
    await q.query('SELECT remap_legacy_pillars()');
    assert.deepEqual(await ticked(houseOnly, q), ['housing-repair', 'water-shelter']);
  } finally {
    await q.query('ROLLBACK').catch(() => {});
    q.release();
  }
});

test('the public forms offer the four areas and never Local Jobs', async () => {
  const c = h.client();
  for (const path of ['/contact', '/get-involved/donor']) {
    const { status, text } = await c.get(path);
    assert.equal(status, 200, path);
    for (const slug of AREAS) assert.match(text, new RegExp(`name="pillars" value="${slug}"`), `${path}: ${slug}`);
    assert.doesNotMatch(text, /value="job-creation"/, `${path}: no Local Jobs box`);
  }
});

test('a posted Local Jobs box is ignored; the current area still routes the inquiry', async () => {
  const email = h.trackContactEmail(`areas-${h.RUN}-post@example.org`);
  const res = await h.client().postJson('/api/inquiries', {
    full_name: 'TEST Areas Poster',
    email,
    message: 'TEST: we want to help with home repairs.',
    inquiry_type: 'donor',
    pillars: ['job-creation', 'housing-repair'],
    giving_range: 'Not sure yet',
    consent_to_contact: true,
  });
  assert.equal(res.status, 201, res.text);
  const { rows } = await h.db.query(
    'SELECT i.id FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1', [email]
  );
  assert.deepEqual(await ticked(rows[0].id), ['housing-repair']);
  assert.equal(await routing(rows[0].id), 'housing-repair');
});

test('admins still see Local Jobs on past inquiries, marked retired, but cannot pick it for new work', async () => {
  const jobs = await pillarId('job-creation');
  const past = await inquiry('admin-jobs', 'TEST: past Local Jobs inquiry.', jobs, [jobs]);

  const detail = await master.client.get(`/admin/crm/${past}`);
  assert.equal(detail.status, 200);
  assert.match(detail.text, /Job Creation \(retired\)/);

  const filtered = await master.client.get('/admin/crm?pillar=job-creation');
  assert.equal(filtered.status, 200);
  assert.match(filtered.text, new RegExp(`/admin/crm/${past}"`), 'the CRM filter still finds it');

  const list = await master.client.get('/admin/crm');
  const newForm = list.text.slice(list.text.indexOf('id="ni-pillar"'), list.text.indexOf('</select>', list.text.indexOf('id="ni-pillar"')));
  assert.ok(newForm.includes('Housing Repair'), 'the new-inquiry picker lists current areas');
  assert.ok(!newForm.includes('Job Creation'), 'the new-inquiry picker hides Local Jobs');

  // Moving an inquiry onto the retired pillar is refused.
  const other = await inquiry('admin-move', 'TEST: move me.', await pillarId('housing-repair'), []);
  await master.client.postForm(`/admin/crm/${other}/triage`, { inquiry_type: 'donor', pillar_id: String(jobs) });
  assert.equal(await routing(other), 'housing-repair');
});
