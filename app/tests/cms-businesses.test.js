'use strict';

/**
 * Business profiles CMS: draft/publish isolation, private preview,
 * public listing/detail/map consistency, computed employment, pillar
 * dependency protection, full history/restore, and RBAC checks.
 */

const crypto = require('crypto');
const h = require('./helpers'); // first
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let editor;
let viewer;
let anon;
let jobsPillar;
let eduPillar;

before(async () => {
  await h.start();
  const { rows: pillars } = await h.db.query("SELECT id, slug FROM pillars WHERE slug IN ('job-creation', 'education')");
  jobsPillar = pillars.find((p) => p.slug === 'job-creation');
  eduPillar = pillars.find((p) => p.slug === 'education');
  assert.ok(jobsPillar && eduPillar);

  editor = await h.signedIn('biz-editor', ['Website & Content Admin']);
  viewer = await h.signedIn('biz-viewer', ['Viewer']);
  anon = h.client();
});
after(() => h.stop());

test('business profile draft stays private until published; preview, map, detail, history, restore, and dependency protection work', async () => {
  const slug = `test-biz-${h.RUN}`;
  const draftName = `Draft Biz ${h.RUN}`;
  const pubName = `Published Biz ${h.RUN}`;

  // 1. Create draft business: must NOT appear on /businesses or /api/public/map.
  const createRes = await editor.client.postForm('/admin/businesses', {
    record_kind: 'business',
    pillar_id: String(jobsPillar.id),
    name: draftName,
    slug,
    province_or_area: 'Honiara',
    summary: 'Initial draft summary.',
    start_date: '2026-01-15',
    sustainability_status: 'Pilot',
    sustainability_notes: 'Growing steadily.',
    public_latitude: '-9.43333',
    public_longitude: '159.95000',
    draft_is_public: 'on',
  });
  assert.equal(createRes.status, 303);

  const { rows: [biz] } = await h.db.query('SELECT * FROM projects_businesses WHERE slug = $1', [slug]);
  assert.ok(biz);
  h.onCleanup(async () => {
    await h.db.query('DELETE FROM field_entries WHERE project_id = $1', [biz.id]).catch(() => {});
    await h.db.query('DELETE FROM projects_businesses WHERE id = $1', [biz.id]).catch(() => {});
  });

  assert.equal(biz.is_public, false);
  assert.ok(!(await anon.get('/businesses')).text.includes(draftName));
  assert.equal((await anon.get(`/businesses/${slug}`)).status, 404);
  const mapBefore = await anon.get('/api/public/map');
  assert.ok(!mapBefore.text.includes(draftName));

  // Private preview shows draft with no-store.
  const prevRes = await editor.client.get(`/admin/businesses/${biz.id}/preview`);
  assert.equal(prevRes.status, 200);
  assert.match(prevRes.headers.get('cache-control') || '', /no-store/);
  assert.ok(prevRes.text.includes(draftName));

  // Viewer cannot edit or publish.
  assert.equal((await viewer.client.postForm(`/admin/businesses/${biz.id}/publish`)).status, 403);

  // 2. Publish v1, then edit draft to v2 without publishing -> public still shows v1!
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/publish`, {
    version_number: String(biz.version_number),
  })).status, 303);

  assert.ok((await anon.get('/businesses')).text.includes(draftName));
  assert.equal((await anon.get(`/businesses/${slug}`)).status, 200);
  assert.ok((await anon.get('/api/public/map')).text.includes(draftName));

  // Save a v2 draft: must not leak to public before publish.
  const { rows: [cur] } = await h.db.query('SELECT version_number FROM projects_businesses WHERE id = $1', [biz.id]);
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/draft`, {
    version_number: String(cur.version_number),
    record_kind: 'business',
    pillar_id: String(jobsPillar.id),
    name: pubName,
    province_or_area: 'Guadalcanal',
    summary: 'Updated draft summary.',
    start_date: '2026-01-15',
    sustainability_status: 'Growing',
    public_latitude: '-9.43333',
    public_longitude: '159.95000',
    is_active: 'on',
    draft_is_public: 'on',
  })).status, 303);

  const publicAfterDraft = await anon.get(`/businesses/${slug}`);
  assert.ok(publicAfterDraft.text.includes(draftName));
  assert.ok(!publicAfterDraft.text.includes(pubName));

  // Publish v2 -> public list, detail, and map all show pubName.
  const { rows: [cur2] } = await h.db.query('SELECT version_number FROM projects_businesses WHERE id = $1', [biz.id]);
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/publish`, {
    version_number: String(cur2.version_number),
  })).status, 303);
  assert.ok((await anon.get(`/businesses/${slug}`)).text.includes(pubName));
  assert.ok((await anon.get('/api/public/map')).text.includes(pubName));

  // 3. Field entry reference protects pillar change and delete.
  await h.db.query(
    `INSERT INTO field_entries
       (client_submission_id, pillar_id, project_id, entry_type, entry_date, active_employees,
        recorded_by, review_status, approved_at, approved_by, is_public)
     VALUES ($1, $2, $3, 'business_metrics', CURRENT_DATE, 7, $4, 'approved', NOW(), $4, TRUE)`,
    [crypto.randomUUID(), jobsPillar.id, biz.id, editor.user.id]
  );
  // Detail page shows computed employees = 7.
  assert.ok((await anon.get(`/businesses/${slug}`)).text.includes('7 employees'));

  const { rows: [cur3] } = await h.db.query('SELECT version_number FROM projects_businesses WHERE id = $1', [biz.id]);
  const badPillar = await editor.client.postForm(`/admin/businesses/${biz.id}/draft`, {
    version_number: String(cur3.version_number),
    record_kind: 'business',
    pillar_id: String(eduPillar.id),
    name: pubName,
    province_or_area: 'Guadalcanal',
    summary: 'Updated draft summary.',
    is_active: 'on',
    draft_is_public: 'on',
  });
  assert.equal(badPillar.status, 409);
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/delete`)).status, 409);

  // 4. History & rollback to v1 restores draftName.
  const { rows: [firstRev] } = await h.db.query(
    `SELECT id FROM project_business_revisions WHERE project_business_id = $1 AND revision_kind = 'publish' ORDER BY id ASC LIMIT 1`,
    [biz.id]
  );
  assert.equal((await editor.client.get(`/admin/businesses/${biz.id}/history`)).status, 200);
  const { rows: [cur4] } = await h.db.query('SELECT version_number FROM projects_businesses WHERE id = $1', [biz.id]);
  assert.equal((await editor.client.postForm(`/admin/businesses/${biz.id}/rollback/${firstRev.id}`, {
    version_number: String(cur4.version_number),
  })).status, 303);
  assert.ok((await anon.get(`/businesses/${slug}`)).text.includes(draftName));
});
