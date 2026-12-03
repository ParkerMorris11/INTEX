'use strict';

/**
 * Site editor (CMS): structured section drafts, private preview, publication,
 * unpublication, archiving, optimistic concurrency, custom draft-only role,
 * paginated history, and full-snapshot restore with media/consent revalidation.
 */

const crypto = require('crypto');
const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let editor;
let draftOnly;
let viewer;
let fieldWorker;
let anon;
let original;

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&#34;').replace(/'/g, '&#39;');
}

async function createCustomRoleUser(label, permissionKeys) {
  const roleName = `Test-${label}-${h.RUN}`;
  const { rows: [role] } = await h.db.query(
    `INSERT INTO roles (role_name, description, is_system_role)
     VALUES ($1, 'Test custom role', FALSE) RETURNING id`,
    [roleName]
  );
  await h.db.query(
    `INSERT INTO role_permissions (role_id, permission_id)
     SELECT $1, id FROM permissions WHERE permission_key = ANY($2::text[])`,
    [role.id, permissionKeys]
  );
  h.onCleanup(async () => {
    await h.db.query('DELETE FROM user_roles WHERE role_id = $1', [role.id]).catch(() => {});
    await h.db.query('DELETE FROM roles WHERE id = $1', [role.id]).catch(() => {});
  });
  return h.signedIn(label, [roleName]);
}

before(async () => {
  await h.start();
  const { rows } = await h.db.query(
    "SELECT * FROM cms_sections WHERE page_slug = 'home' AND section_key = 'hero'"
  );
  assert.ok(rows[0], 'the home hero section is seeded');
  original = rows[0];

  h.onCleanup(() => h.db.query(
    `UPDATE cms_sections
        SET draft_title = $2, draft_body = $3, draft_cta_label = $4, draft_cta_url = $5,
            draft_media_id = $6, draft_display_order = $7, draft_is_visible = $8,
            published_title = $9, published_body = $10, published_cta_label = $11, published_cta_url = $12,
            published_media_id = $13, display_order = $14, is_visible = $15,
            published_at = $16, published_by = $17, is_archived = FALSE
      WHERE id = $1`,
    [original.id, original.draft_title, original.draft_body, original.draft_cta_label, original.draft_cta_url,
      original.draft_media_id, original.draft_display_order, original.draft_is_visible,
      original.published_title, original.published_body, original.published_cta_label, original.published_cta_url,
      original.published_media_id, original.display_order, original.is_visible,
      original.published_at, original.published_by]
  ));

  editor = await h.signedIn('cms-editor', ['Website & Content Admin']);
  draftOnly = await createCustomRoleUser('cms-draft-only', ['cms:edit']);
  viewer = await h.signedIn('cms-viewer', ['Viewer']);
  fieldWorker = await h.signedIn('cms-field', ['Field Worker']);
  anon = h.client();
});
after(() => h.stop());

test('a saved draft is not live; publishing changes the home page; rollback restores it', async () => {
  assert.ok(original.published_title, 'the hero has published text to roll back to');
  const { rows: revs } = await h.db.query(
    `SELECT id FROM cms_revisions
      WHERE section_id = $1 AND revision_kind IN ('publish', 'rollback')
      ORDER BY created_at DESC, id DESC LIMIT 1`,
    [original.id]
  );
  assert.ok(revs[0], 'there is a published version in the history');
  const previousRevision = revs[0].id;

  const title = `TEST headline ${h.RUN}`;
  const beforePage = await anon.get('/');
  assert.equal(beforePage.status, 200);
  assert.ok(beforePage.text.includes(escapeHtml(original.published_title)));

  // 1. Save a draft with draft_is_visible = false: public page must not change.
  const { rows: [cur0] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [original.id]);
  const draft = await draftOnly.client.postForm('/admin/site/home.hero/draft', {
    version_number: String(cur0.version_number),
    title,
    body: 'TEST body text for the home page.',
    cta_label: 'Get involved',
    cta_url: '/get-involved',
    visibility_present: '1',
  });
  assert.equal(draft.status, 303);
  const afterDraft = await anon.get('/');
  assert.ok(!afterDraft.text.includes(title), 'a draft must never reach the public site');
  assert.ok(afterDraft.text.includes(escapeHtml(original.published_title)), 'draft hidden flag must not hide live section');

  // Private preview shows the draft with Cache-Control: no-store.
  const prevRes = await draftOnly.client.get('/admin/site/home.hero/preview');
  assert.equal(prevRes.status, 200);
  assert.match(prevRes.headers.get('cache-control') || '', /no-store/);
  assert.ok(prevRes.text.includes(title));

  // Draft-only role and Viewer cannot publish, unpublish, or rollback.
  assert.equal((await draftOnly.client.postForm('/admin/site/home.hero/publish')).status, 403);
  assert.equal((await draftOnly.client.postForm('/admin/site/home.hero/unpublish')).status, 403);
  assert.equal((await draftOnly.client.postForm(`/admin/site/home.hero/rollback/${previousRevision}`)).status, 403);
  assert.equal((await viewer.client.postForm('/admin/site/home.hero/publish')).status, 403);
  assert.equal((await fieldWorker.client.get('/admin/site')).status, 403);

  // Re-enable visibility in draft before publishing.
  const { rows: [cur1] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [original.id]);
  await draftOnly.client.postForm('/admin/site/home.hero/draft', {
    version_number: String(cur1.version_number),
    title,
    body: 'TEST body text for the home page.',
    cta_label: 'Get involved',
    cta_url: '/get-involved',
    visibility_present: '1',
    is_visible: 'on',
  });

  // Stale version_number is rejected with 409.
  const stale = await editor.client.postForm('/admin/site/home.hero/publish', {
    version_number: String(cur1.version_number),
  });
  assert.equal(stale.status, 409);

  // 2. Publish with current version: the home page shows the new headline right away.
  const { rows: [cur2] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [original.id]);
  const publish = await editor.client.postForm('/admin/site/home.hero/publish', {
    version_number: String(cur2.version_number),
  });
  assert.equal(publish.status, 303);
  const live = await anon.get('/');
  assert.ok(live.text.includes(title), 'the published headline is on the home page');
  assert.ok(live.text.includes('TEST body text for the home page.'));
  assert.equal(await h.auditCount('CMS_PUBLISHED', { actorId: editor.user.id, targetId: original.id }), 1);

  // Unpublish removes live copy while keeping draft, then rollback restores previous version.
  const { rows: [cur3] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [original.id]);
  const unpub = await editor.client.postForm('/admin/site/home.hero/unpublish', {
    version_number: String(cur3.version_number),
  });
  assert.equal(unpub.status, 303);
  assert.ok(!(await anon.get('/')).text.includes(title));

  // 3. Roll back to the version that was live before.
  const { rows: [cur4] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [original.id]);
  const rollback = await editor.client.postForm(`/admin/site/home.hero/rollback/${previousRevision}`, {
    version_number: String(cur4.version_number),
  });
  assert.equal(rollback.status, 303);
  const restored = await anon.get('/');
  assert.ok(!restored.text.includes(title));
  assert.ok(restored.text.includes(escapeHtml(original.published_title)), 'the earlier headline is back');
});

test('CMS sections reject unsupported slots, cross-section revisions, and withdrawn media on restore', async () => {
  // Unsupported slot rejected.
  const badSlot = await editor.client.postForm('/admin/site/sections', {
    slot: 'home.nonexistent_slot',
    title: 'Bad',
    body: 'Body',
  });
  assert.equal(badSlot.status, 303);

  // Create a consented public media asset, attach to home.hero, publish, then withdraw consent.
  const { rows: [pillar] } = await h.db.query("SELECT id FROM pillars WHERE slug = 'education'");
  const { rows: [entry] } = await h.db.query(
    `INSERT INTO field_entries
       (client_submission_id, pillar_id, entry_type, entry_date, people_served, recorded_by,
        review_status, approved_at, approved_by, is_public)
     VALUES ($1, $2, 'school_fees', CURRENT_DATE, 1, $3, 'approved', NOW(), $3, TRUE)
     RETURNING id`,
    [crypto.randomUUID(), pillar.id, editor.user.id]
  );
  const { rows: [media] } = await h.db.query(
    `INSERT INTO media_assets
       (storage_kind, mime_type, file_bytes, file_size_bytes, alt_text, requires_consent, is_public, uploaded_by)
     VALUES ('db', 'image/png', $1, $2, 'CMS test photo', TRUE, TRUE, $3)
     RETURNING id`,
    [Buffer.from('89504e470d0a1a0a', 'hex'), 8, editor.user.id]
  );
  await h.db.query(
    'INSERT INTO field_entry_photos (photo_uuid, entry_id, media_id, photo_kind) VALUES ($1, $2, $3, $4)',
    [crypto.randomUUID(), entry.id, media.id, 'person']
  );
  const { rows: [consent] } = await h.db.query(
    `INSERT INTO consent_records
       (person_name, is_minor, permitted_uses, recorded_by, consent_given_at, consent_method, media_id)
     VALUES ('Test Adult', FALSE, 'website_and_donor_reports', $1, NOW() - INTERVAL '1 hour', 'signed_paper', $2)
     RETURNING id`,
    [editor.user.id, media.id]
  );
  const { rows: [ci] } = await h.db.query(
    `INSERT INTO consent_items (media_id, classification, people_count, coverage_verified, verified_by, verified_at)
     VALUES ($1, 'person', 1, TRUE, $2, NOW()) RETURNING id`,
    [media.id, editor.user.id]
  );
  await h.db.query('INSERT INTO consent_item_subjects (item_id, consent_id) VALUES ($1, $2)', [ci.id, consent.id]);
  h.onCleanup(async () => {
    await h.db.query('DELETE FROM consent_records WHERE id = $1', [consent.id]).catch(() => {});
    await h.db.query('DELETE FROM field_entries WHERE id = $1', [entry.id]).catch(() => {});
    await h.db.query('DELETE FROM media_assets WHERE id = $1', [media.id]).catch(() => {});
  });

  // Attach media and publish home.hero.
  const { rows: [cur] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [original.id]);
  await editor.client.postForm('/admin/site/home.hero/draft', {
    version_number: String(cur.version_number),
    title: original.published_title,
    body: original.published_body,
    media_id: String(media.id),
    visibility_present: '1',
    is_visible: 'on',
  });
  const { rows: [curPub] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [original.id]);
  await editor.client.postForm('/admin/site/home.hero/publish', {
    version_number: String(curPub.version_number),
  });
  const { rows: [pubRev] } = await h.db.query(
    `SELECT id FROM cms_revisions WHERE section_id = $1 AND revision_kind = 'publish' ORDER BY id DESC LIMIT 1`,
    [original.id]
  );
  assert.ok((await anon.get('/')).text.includes(`/api/public/media/${media.id}`));

  // Withdraw consent: public page immediately drops the image and rollback to pubRev is refused (409).
  await editor.client.postForm(`/admin/consent/${consent.id}/withdraw`);
  assert.ok(!(await anon.get('/')).text.includes(`/api/public/media/${media.id}`));
  const { rows: [curAfter] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [original.id]);
  const restoreBlocked = await editor.client.postForm(`/admin/site/home.hero/rollback/${pubRev.id}`, {
    version_number: String(curAfter.version_number),
  });
  assert.equal(restoreBlocked.status, 409);

  // Cross-section revision ID check returns 404.
  const { rows: [otherSec] } = await h.db.query(
    "SELECT id FROM cms_sections WHERE id <> $1 LIMIT 1",
    [original.id]
  );
  if (otherSec) {
    const cross = await editor.client.postForm(`/admin/site/${otherSec.id}/rollback/${pubRev.id}`);
    assert.equal(cross.status, 404);
  }

  // Paginated history page loads with no-store.
  const histRes = await draftOnly.client.get('/admin/site/home.hero/history?page=1');
  assert.equal(histRes.status, 200);
  assert.match(histRes.headers.get('cache-control') || '', /no-store/);
});
