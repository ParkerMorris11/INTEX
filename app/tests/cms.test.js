'use strict';

/**
 * Site editor (CMS): a draft stays private, Publish changes the live home
 * page, and Roll back puts the earlier text back in one click.
 *
 * Uses the seeded home "hero" section. The file puts the section's original
 * draft and published text back when it finishes.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let editor;
let viewer;
let anon;
let original;

/** EJS escapes <%= %> output like this, so we compare against the escaped form. */
function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&#34;').replace(/'/g, '&#39;');
}

before(async () => {
  await h.start();
  const { rows } = await h.db.query(
    "SELECT * FROM cms_sections WHERE page_slug = 'home' AND section_key = 'hero'"
  );
  assert.ok(rows[0], 'the home hero section is seeded');
  original = rows[0];

  // Put the section back exactly as it was (draft and published copies).
  h.onCleanup(() => h.db.query(
    `UPDATE cms_sections
        SET draft_title = $2, draft_body = $3, draft_cta_label = $4, draft_cta_url = $5,
            published_title = $6, published_body = $7, published_cta_label = $8, published_cta_url = $9,
            published_at = $10, published_by = $11
      WHERE id = $1`,
    [original.id, original.draft_title, original.draft_body, original.draft_cta_label, original.draft_cta_url,
      original.published_title, original.published_body, original.published_cta_label, original.published_cta_url,
      original.published_at, original.published_by]
  ));

  editor = await h.signedIn('cms-editor', ['Website & Content Admin']);
  viewer = await h.signedIn('cms-viewer', ['Viewer']);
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
  const before = await anon.get('/');
  assert.equal(before.status, 200);
  assert.ok(before.text.includes(escapeHtml(original.published_title)));

  // 1. Save a draft: the public page must not change.
  const draft = await editor.client.postForm('/admin/site/home.hero/draft', {
    title, body: 'TEST body text for the home page.', cta_label: 'Get involved', cta_url: '/get-involved',
  });
  assert.equal(draft.status, 303);
  const afterDraft = await anon.get('/');
  assert.ok(!afterDraft.text.includes(title), 'a draft must never reach the public site');

  // A Viewer can't publish it.
  assert.equal((await viewer.client.postForm('/admin/site/home.hero/publish')).status, 403);
  assert.ok(!(await anon.get('/')).text.includes(title));

  // 2. Publish: the home page shows the new headline right away.
  const publish = await editor.client.postForm('/admin/site/home.hero/publish');
  assert.equal(publish.status, 303);
  const live = await anon.get('/');
  assert.ok(live.text.includes(title), 'the published headline is on the home page');
  assert.ok(live.text.includes('TEST body text for the home page.'));
  assert.equal(await h.auditCount('CMS_PUBLISHED', { actorId: editor.user.id, targetId: original.id }), 1);

  // 3. Roll back to the version that was live before.
  const rollback = await editor.client.postForm(`/admin/site/home.hero/rollback/${previousRevision}`);
  assert.equal(rollback.status, 303);
  const restored = await anon.get('/');
  assert.ok(!restored.text.includes(title));
  assert.ok(restored.text.includes(escapeHtml(original.published_title)), 'the earlier headline is back');
});
