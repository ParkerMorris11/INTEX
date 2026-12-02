'use strict';

/**
 * Automated twin of the non-developer staff handoff walkthrough (CL-F11,
 * docs/ops/NON_DEV_ACCEPTANCE_TEST.md).
 *
 * Uses one signed-in non-admin staff user with the least-privileged seeded
 * role that holds both cms:publish and field:review_all ("Field Publisher"):
 *   1. Open /admin/site, save a synthetic draft, confirm / is unchanged,
 *      publish it, confirm / shows it, then roll back via /admin/site.
 *   2. Have a separate Field Worker submit a synthetic entry via /api/field/entries,
 *      open /admin/review, approve it, and confirm status, reviewer, audit log,
 *      and live public stats (/api/public/stats and /).
 *   3. Check /admin/crm/export.csv honestly for Field Publisher (403 today),
 *      then verify CSV export + audit row with the least-privileged seeded role
 *      that holds crm:view_financials (Master / Super Admin).
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let staff;
let fieldWorker;
let exporter;
let anon;
let originalHero;

/** EJS escapes <%= %> output like this, so we compare against the escaped form. */
function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&#34;').replace(/'/g, '&#39;');
}

/** Current public WASH numbers from the live stats API. */
async function washNumbers() {
  const res = await anon.get('/api/public/stats');
  assert.equal(res.status, 200, res.text);
  const body = res.json();
  const tile = body.tiles.find((t) => t.key === 'wash');
  assert.ok(tile, 'there is a WASH tile in /api/public/stats');
  return { stations: tile.value, people: body.wash_people_served };
}

before(async () => {
  await h.start();

  const { rows } = await h.db.query(
    "SELECT * FROM cms_sections WHERE page_slug = 'home' AND section_key = 'hero'"
  );
  assert.ok(rows[0], 'the home hero section is seeded');
  originalHero = rows[0];

  // Safety net: restore the hero row even if an assertion stops the test early.
  h.onCleanup(() => h.db.query(
    `UPDATE cms_sections
        SET draft_title = $2, draft_body = $3, draft_cta_label = $4, draft_cta_url = $5,
            published_title = $6, published_body = $7, published_cta_label = $8, published_cta_url = $9,
            published_at = $10, published_by = $11
      WHERE id = $1`,
    [
      originalHero.id,
      originalHero.draft_title,
      originalHero.draft_body,
      originalHero.draft_cta_label,
      originalHero.draft_cta_url,
      originalHero.published_title,
      originalHero.published_body,
      originalHero.published_cta_label,
      originalHero.published_cta_url,
      originalHero.published_at,
      originalHero.published_by,
    ]
  ));

  // Least-privileged seeded role holding both cms:publish and field:review_all.
  staff = await h.signedIn('staff-alone', ['Field Publisher']);
  assert.equal(staff.landing, '/admin', 'Field Publisher lands on /admin after login + MFA');

  fieldWorker = await h.signedIn('fw-staff-alone', ['Field Worker'], { entry: 'field' });
  anon = h.client();
});

after(() => h.stop());

test('1. Staff user publishes a home-page update and rolls it back via /admin/site', async () => {
  assert.ok(originalHero.published_title, 'the home hero has published text to restore');
  const { rows: revs } = await h.db.query(
    `SELECT id FROM cms_revisions
      WHERE section_id = $1 AND revision_kind IN ('publish', 'rollback')
        -- Skip versions whose image is no longer publishable (cms.test.js leaves
        -- one behind after withdrawing its consent); rollback rightly refuses those.
        AND (NULLIF(snapshot_json->>'media_id', '') IS NULL
             OR (snapshot_json->>'media_id')::int IN (SELECT id FROM publishable_media))
      ORDER BY created_at DESC, id DESC LIMIT 1`,
    [originalHero.id]
  );
  assert.ok(revs[0], 'there is an earlier published revision to roll back to');
  const previousRevision = revs[0].id;

  const syntheticTitle = `Staff-alone test update ${h.RUN}`;
  const syntheticBody = `Synthetic body text for staff-alone walkthrough (${h.RUN}).`;

  // Open the real Site editor page and confirm the draft form and button are present.
  const sitePage = await staff.client.get('/admin/site');
  assert.equal(sitePage.status, 200);
  assert.ok(
    sitePage.text.includes(`action="/admin/site/${originalHero.id}/draft"`),
    '/admin/site includes the draft form for home hero'
  );
  assert.ok(sitePage.text.includes('Save draft'), '/admin/site includes the Save draft button');
  const draftCsrf = h.csrfFromHtml(sitePage.text);
  assert.ok(draftCsrf, '/admin/site renders a CSRF token');

  // Save a draft; the public home page must NOT show it yet.
  const saveDraft = await staff.client.postForm(`/admin/site/${originalHero.id}/draft`, {
    _csrf: draftCsrf,
    title: syntheticTitle,
    body: syntheticBody,
    cta_label: originalHero.draft_cta_label || 'Get involved',
    cta_url: originalHero.draft_cta_url || '/get-involved',
  });
  assert.equal(saveDraft.status, 303);

  const publicAfterDraft = await anon.get('/');
  assert.equal(publicAfterDraft.status, 200);
  assert.ok(!publicAfterDraft.text.includes(syntheticTitle), 'draft text stays off the public page');

  // Re-open /admin/site and confirm the Publish button appears for the saved draft.
  const siteWithDraft = await staff.client.get('/admin/site');
  assert.equal(siteWithDraft.status, 200);
  assert.ok(
    siteWithDraft.text.includes(`action="/admin/site/${originalHero.id}/publish"`),
    '/admin/site includes the publish form for home hero'
  );
  assert.ok(
    siteWithDraft.text.includes('Publish saved draft'),
    '/admin/site includes the Publish saved draft button'
  );

  // Publish the draft; anonymous visitors now see the new text.
  const publish = await staff.client.postForm(`/admin/site/${originalHero.id}/publish`, {
    _csrf: h.csrfFromHtml(siteWithDraft.text),
  });
  assert.equal(publish.status, 303);

  const publicLive = await anon.get('/');
  assert.equal(publicLive.status, 200);
  assert.ok(publicLive.text.includes(syntheticTitle), 'published headline appears on /');
  assert.ok(publicLive.text.includes(syntheticBody), 'published body appears on /');
  assert.equal(
    await h.auditCount('CMS_PUBLISHED', { actorId: staff.user.id, targetId: originalHero.id }),
    1,
    'publishing writes a CMS_PUBLISHED audit row'
  );

  // Open /admin/site again, confirm the rollback form/button, and restore the earlier version.
  const siteAfterPublish = await staff.client.get('/admin/site');
  assert.equal(siteAfterPublish.status, 200);
  assert.ok(
    siteAfterPublish.text.includes(`action="/admin/site/${originalHero.id}/rollback/${previousRevision}"`),
    '/admin/site includes the rollback form for the earlier revision'
  );
  assert.ok(
    siteAfterPublish.text.includes('Restore this version'),
    '/admin/site includes the Restore this version button'
  );

  const rollback = await staff.client.postForm(
    `/admin/site/${originalHero.id}/rollback/${previousRevision}`,
    { _csrf: h.csrfFromHtml(siteAfterPublish.text) }
  );
  assert.equal(rollback.status, 303);

  const publicRestored = await anon.get('/');
  assert.equal(publicRestored.status, 200);
  assert.ok(!publicRestored.text.includes(syntheticTitle), 'synthetic update is gone after rollback');
  assert.ok(
    publicRestored.text.includes(escapeHtml(originalHero.published_title)),
    'original home headline is restored'
  );
});

test('2. Staff user approves a synced field entry via /admin/review and public stats update', async () => {
  const start = await washNumbers();
  const noteText = `Staff-alone test entry ${h.RUN}`;

  // A separate Field Worker submits one synthetic entry through the field API.
  const submit = await fieldWorker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'wash_station',
    project_id: await h.projectId('wash-stations'),
    entry_date: h.today(),
    people_served: 7,
    details: { units_count: 1 },
    location_note: 'Synthetic test site',
    notes: noteText,
  });
  assert.equal(submit.status, 201, submit.text);
  const entryId = h.trackEntry(submit.json().entry.id);
  assert.equal(submit.json().entry.review_status, 'pending');

  // Pending entry does not change public numbers.
  assert.deepEqual(await washNumbers(), start, 'pending entry must not affect /api/public/stats');

  // Staff user opens /admin/review, sees the entry, and finds the Approve form/button.
  const reviewPage = await staff.client.get('/admin/review');
  assert.equal(reviewPage.status, 200);
  assert.ok(reviewPage.text.includes(noteText), 'pending entry appears in /admin/review');
  assert.ok(
    reviewPage.text.includes(`action="/admin/review/${entryId}/approve"`),
    '/admin/review includes the approve form for this entry'
  );
  assert.ok(reviewPage.text.includes('>Approve</button>'), '/admin/review includes the Approve button');

  // Approve the entry using the form CSRF token.
  const approve = await staff.client.postForm(`/admin/review/${entryId}/approve`, {
    _csrf: h.csrfFromHtml(reviewPage.text),
  });
  assert.equal(approve.status, 303);

  // Database records approved status and the approving staff user.
  const { rows } = await h.db.query(
    'SELECT review_status, approved_by FROM field_entries WHERE id = $1',
    [entryId]
  );
  assert.equal(rows[0].review_status, 'approved');
  assert.equal(rows[0].approved_by, staff.user.id);

  // Audit row exists for this approval.
  assert.equal(
    await h.auditCount('FIELD_ENTRY_APPROVED', { actorId: staff.user.id, targetId: entryId }),
    1,
    'approval writes a FIELD_ENTRY_APPROVED audit row'
  );

  // Public stats API and home page now include the approved numbers.
  const afterApprove = await washNumbers();
  assert.deepEqual(afterApprove, {
    stations: start.stations + 1,
    people: start.people + 7,
  });
  const home = await anon.get('/');
  assert.equal(home.status, 200);
  assert.ok(
    home.text.includes(afterApprove.stations.toLocaleString('en-US')),
    'home page reflects the updated WASH station count'
  );
});

test('3. CRM CSV export: Field Publisher gets 403; least-privileged exporting role gets CSV + audit row', async () => {
  // one seeded non-admin role cannot do all three handoff tasks; export needs a role with the financial-view permission. Reported to the owner.
  const deniedExport = await staff.client.get('/admin/crm/export.csv');
  assert.equal(deniedExport.status, 403, 'Field Publisher lacks crm:view_financials and gets 403 on export');

  // Among seeded roles, Master / Super Admin is the only role granted crm:view_financials.
  exporter = await h.signedIn('crm-exporter', ['Master / Super Admin']);
  const auditBefore = await h.auditCount('CRM_EXPORT_CSV', { actorId: exporter.user.id });

  // Confirm /admin/crm loads and displays the Export CSV link for the authorized role.
  const crmPage = await exporter.client.get('/admin/crm');
  assert.equal(crmPage.status, 200);
  assert.ok(crmPage.text.includes('href="/admin/crm/export.csv"'), '/admin/crm links to /admin/crm/export.csv');
  assert.ok(crmPage.text.includes('Export CSV'), '/admin/crm shows the Export CSV button');

  const csvRes = await exporter.client.get('/admin/crm/export.csv');
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.headers.get('content-type') || '', /text\/csv/);

  const firstLine = csvRes.text.replace(/^\uFEFF/, '').split(/\r?\n/)[0];
  assert.ok(firstLine.includes('inquiry_id'), 'CSV has inquiry_id column in header');
  assert.ok(firstLine.includes('contact_email'), 'CSV has contact_email column in header');
  assert.ok(firstLine.includes('giving_range_usd'), 'CSV has giving_range_usd column in header');

  assert.equal(
    await h.auditCount('CRM_EXPORT_CSV', { actorId: exporter.user.id }),
    auditBefore + 1,
    'CSV export writes a CRM_EXPORT_CSV audit row'
  );
});
