'use strict';

/**
 * Table-management CRUD coverage & live schema inventory verification.
 */

const fs = require('fs');
const path = require('path');
const h = require('./helpers'); // first
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let admin;
let viewer;
let fieldWorker;
let anon;

before(async () => {
  await h.start();
  admin = await h.signedIn('crud-admin', ['Master / Super Admin']);
  viewer = await h.signedIn('crud-viewer', ['Viewer']);
  fieldWorker = await h.signedIn('crud-field', ['Field Worker']);
  anon = h.client();
});
after(() => h.stop());

test('every live public table in the migrated schema is documented in docs/admin/CRUD_COVERAGE.md', async () => {
  const doc = fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'admin', 'CRUD_COVERAGE.md'), 'utf8');
  const { rows } = await h.db.query(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`
  );
  assert.ok(rows.length >= 35);
  for (const r of rows) {
    assert.ok(doc.includes(`\`${r.tablename}\``), `Missing table in CRUD_COVERAGE.md: ${r.tablename}`);
  }
});

test('team_and_partners CRUD, public /about rendering, and accountability_documents RBAC', async () => {
  const name = `Test Partner ${h.RUN}`;
  assert.equal((await admin.client.postForm('/admin/team', {
    entity_type: 'partner',
    name,
    role_or_category: 'WASH',
    bio_or_description: 'Partner org',
    website_url: 'https://example.org',
    display_order: '2',
  })).status, 303);

  // Hidden until published.
  assert.ok(!(await anon.get('/about')).text.includes(name));
  const { rows: [tp] } = await h.db.query('SELECT id FROM team_and_partners WHERE name = $1', [name]);
  h.onCleanup(() => h.db.query('DELETE FROM team_and_partners WHERE id = $1', [tp.id]).catch(() => {}));

  // Publish -> visible on /about.
  assert.equal((await admin.client.postForm(`/admin/team/${tp.id}`, { toggle_public: '1' })).status, 303);
  assert.ok((await anon.get('/about')).text.includes(name));

  // Viewer and Field Worker rejected.
  assert.equal((await viewer.client.postForm('/admin/team', { entity_type: 'partner', name: 'X' })).status, 403);
  assert.equal((await fieldWorker.client.get('/admin/team')).status, 403);

  // Accountability documents: Viewer 403 on write.
  assert.equal((await viewer.client.postForm('/admin/documents', {
    doc_category: 'annual_report',
    title: 'Blocked',
    reporting_period: '2026',
    external_url: 'https://example.org/r.pdf',
  })).status, 403);
});

test('reference data (pillars, support_types, currency_rates), email_templates, university board, and governance', async () => {
  const stKey = `test_support_${h.RUN.replace(/[^a-z]/g, '').slice(0, 8)}`;
  assert.equal((await admin.client.postForm('/admin/reference-data/support-types', {
    support_key: stKey,
    label: 'Test Support',
    display_order: '10',
  })).status, 303);
  const { rows: [st] } = await h.db.query('SELECT id FROM support_types WHERE support_key = $1', [stKey]);
  h.onCleanup(() => h.db.query('DELETE FROM support_types WHERE id = $1', [st.id]).catch(() => {}));

  assert.equal((await admin.client.postForm(`/admin/reference-data/support-types/${st.id}`, {
    label: 'Updated Support',
    display_order: '11',
  })).status, 303);
  assert.equal((await admin.client.postForm(`/admin/reference-data/support-types/${st.id}/delete`)).status, 303);

  assert.equal((await admin.client.postForm('/admin/reference-data/currency-rates', {
    currency_code: 'AUD',
    usd_per_unit: '0.650000',
    as_of_date: '2026-12-01',
    source_note: 'Test RBA rate',
  })).status, 303);
  h.onCleanup(() => h.db.query("DELETE FROM currency_rates WHERE currency_code = 'AUD'").catch(() => {}));

  // University challenge create + delete.
  const { rows: [pil] } = await h.db.query("SELECT id FROM pillars WHERE slug = 'education'");
  assert.equal((await admin.client.postForm('/admin/university/challenges', {
    pillar_id: String(pil.id),
    title: `Test Challenge ${h.RUN}`,
    problem_statement: 'Problem',
    desired_outcome: 'Outcome',
    eligibility: 'CS teams',
    is_public: 'on',
  })).status, 303);
  const { rows: [uc] } = await h.db.query('SELECT id FROM university_challenges WHERE title = $1', [`Test Challenge ${h.RUN}`]);
  h.onCleanup(() => h.db.query('DELETE FROM university_challenges WHERE id = $1', [uc.id]).catch(() => {}));
  assert.equal((await admin.client.postForm(`/admin/university/challenges/${uc.id}/delete`)).status, 303);

  // The University board page itself must load (it threw a 500 for every role
  // until the route passed canEdit to the view). An editor sees the forms; a
  // Viewer sees the lists without them.
  const uniAdmin = await admin.client.get('/admin/university');
  assert.equal(uniAdmin.status, 200);
  assert.match(uniAdmin.text, /action="\/admin\/university\/challenges"/);
  const uniViewer = await viewer.client.get('/admin/university');
  assert.equal(uniViewer.status, 200);
  assert.doesNotMatch(uniViewer.text, /action="\/admin\/university\/challenges"/);

  // Governance, email templates, conflicts load with 200 for admin and 403 for viewer.
  const govAll = await admin.client.get('/admin/governance');
  assert.equal(govAll.status, 200);
  // The sidebar link wraps its label in an icon + <span>, so allow markup before the text.
  assert.match(govAll.text, /href="\/admin\/governance"[^>]*>(?:\s|<[^>]+>)*Governance &amp; audit/);
  const govFiltered = await admin.client.get('/admin/governance?action_type=UNIVERSITY_CHALLENGE_CREATED&page=1');
  assert.equal(govFiltered.status, 200);
  assert.match(govFiltered.text, /UNIVERSITY_CHALLENGE_CREATED/);
  assert.equal((await admin.client.get('/admin/email-templates')).status, 200);
  assert.equal((await admin.client.get('/admin/conflicts')).status, 200);
  assert.equal((await viewer.client.get('/admin/governance')).status, 403);
  assert.equal((await viewer.client.get('/admin/email-templates')).status, 403);
});
