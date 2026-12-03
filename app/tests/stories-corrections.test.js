'use strict';

/**
 * Stories editorial workflow + result corrections & reapproval.
 */

const crypto = require('crypto');
const h = require('./helpers'); // first
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let publisher;
let reviewer;
let viewer;
let eduPillar;

before(async () => {
  await h.start();
  const { rows: [p] } = await h.db.query("SELECT id FROM pillars WHERE slug = 'education'");
  eduPillar = p;
  publisher = await h.signedIn('sc-pub', ['Field Publisher']);
  reviewer = await h.signedIn('sc-rev', ['Field Reviewer']);
  viewer = await h.signedIn('sc-view', ['Viewer']);
});
after(() => h.stop());

test('story editorial drafts stay private, require approved+consented source, render publicly, and disappear on consent withdrawal', async () => {
  const anon = h.client();
  const secretNote = `PRIVATE_FIELD_NOTE_${h.RUN}`;
  const draftTitle = `Story Draft ${h.RUN}`;
  const draftBody = `Public story text ${h.RUN}.`;

  const { rows: [entry] } = await h.db.query(
    `INSERT INTO field_entries
       (client_submission_id, pillar_id, entry_type, entry_date, notes, recorded_by,
        review_status, approved_at, approved_by, is_public)
     VALUES ($1, $2, 'story', CURRENT_DATE, $3, $4, 'approved', NOW(), $4, TRUE)
     RETURNING id`,
    [crypto.randomUUID(), eduPillar.id, secretNote, publisher.user.id]
  );
  const { rows: [consent] } = await h.db.query(
    `INSERT INTO consent_records
       (person_name, is_minor, permitted_uses, recorded_by, consent_given_at, consent_method, field_entry_id)
     VALUES ('Story Subject', FALSE, 'website_and_donor_reports', $1, NOW() - INTERVAL '1 hour', 'signed_paper', $2)
     RETURNING id`,
    [publisher.user.id, entry.id]
  );
  const { rows: [ci] } = await h.db.query(
    `INSERT INTO consent_items (field_entry_id, classification, people_count, coverage_verified, verified_by, verified_at, covered_source_version)
     VALUES ($1, 'person', 1, TRUE, $2, NOW(), 1) RETURNING id`,
    [entry.id, publisher.user.id]
  );
  await h.db.query('INSERT INTO consent_item_subjects (item_id, consent_id) VALUES ($1, $2)', [ci.id, consent.id]);
  h.onCleanup(async () => {
    await h.db.query('DELETE FROM consent_records WHERE id = $1', [consent.id]).catch(() => {});
    await h.db.query('DELETE FROM field_entries WHERE id = $1', [entry.id]).catch(() => {});
  });

  // Save draft: must not appear on /our-work/education.
  assert.equal((await publisher.client.postForm(`/admin/stories/${entry.id}/draft`, {
    title: draftTitle,
    body: draftBody,
    pillar_id: String(eduPillar.id),
    draft_is_public: 'on',
  })).status, 303);

  assert.ok(!(await anon.get('/our-work/education')).text.includes(draftTitle));
  assert.equal((await viewer.client.postForm(`/admin/stories/${entry.id}/publish`)).status, 403);

  // Preview has no-store.
  const prev = await publisher.client.get(`/admin/stories/${entry.id}/preview`);
  assert.equal(prev.status, 200);
  assert.match(prev.headers.get('cache-control') || '', /no-store/);
  assert.ok(prev.text.includes(draftTitle));

  // Publish: appears on /our-work/education, private note does NOT leak.
  const { rows: [se] } = await h.db.query('SELECT id, version_number FROM story_editions WHERE field_entry_id = $1', [entry.id]);
  assert.equal((await publisher.client.postForm(`/admin/stories/${entry.id}/publish`, {
    version_number: String(se.version_number),
  })).status, 303);

  const pubPage = await anon.get('/our-work/education');
  assert.ok(pubPage.text.includes(draftTitle));
  assert.ok(pubPage.text.includes(draftBody));
  assert.ok(!pubPage.text.includes(secretNote));

  // Withdraw consent -> story immediately disappears and rollback is blocked (409).
  await publisher.client.postForm(`/admin/consent/${consent.id}/withdraw`);
  assert.ok(!(await anon.get('/our-work/education')).text.includes(draftTitle));
  const { rows: [rev] } = await h.db.query(
    `SELECT id FROM story_revisions WHERE story_edition_id = $1 AND revision_kind = 'publish' LIMIT 1`,
    [se.id]
  );
  assert.equal((await publisher.client.postForm(`/admin/stories/${entry.id}/rollback/${rev.id}`)).status, 409);
});

test('result corrections keep prior approved totals live until field_review approves, and reject stale versions', async () => {
  const anon = h.client();
  const { rows: [entry] } = await h.db.query(
    `INSERT INTO field_entries
       (client_submission_id, pillar_id, entry_type, entry_date, people_served, recorded_by,
        review_status, approved_at, approved_by, is_public)
     VALUES ($1, $2, 'school_fees', CURRENT_DATE, 10, $3, 'approved', NOW(), $3, TRUE)
     RETURNING id, version_number`,
    [crypto.randomUUID(), eduPillar.id, reviewer.user.id]
  );
  h.onCleanup(() => h.db.query('DELETE FROM field_entries WHERE id = $1', [entry.id]).catch(() => {}));

  const beforeStats = JSON.parse((await anon.get('/api/public/stats')).text);
  const beforeEdu = beforeStats.tiles.find((t) => t.label.toLowerCase().includes('school')).value;

  // Propose correction (+5 -> 15): totals must NOT change yet.
  assert.equal((await publisher.client.postForm(`/admin/review/${entry.id}/corrections`, {
    expected_entry_version: String(entry.version_number),
    entry_date: new Date().toISOString().slice(0, 10),
    people_served: '15',
    reason: 'Recounted attendance sheet',
  })).status, 303);

  const midStats = JSON.parse((await anon.get('/api/public/stats')).text);
  assert.equal(midStats.tiles.find((t) => t.label.toLowerCase().includes('school')).value, beforeEdu);

  const { rows: [corr] } = await h.db.query(
    'SELECT id FROM field_entry_corrections WHERE field_entry_id = $1 ORDER BY id DESC LIMIT 1',
    [entry.id]
  );

  // Viewer cannot approve.
  assert.equal((await viewer.client.postForm(`/admin/review/corrections/${corr.id}/approve`)).status, 403);

  // Field Reviewer approves -> totals increase by exactly 5 (10 -> 15).
  assert.equal((await reviewer.client.postForm(`/admin/review/corrections/${corr.id}/approve`)).status, 303);
  const afterStats = JSON.parse((await anon.get('/api/public/stats')).text);
  assert.equal(afterStats.tiles.find((t) => t.label.toLowerCase().includes('school')).value, beforeEdu + 5);

  // Stale correction (using old version_number = 1 when entry is now v2) is rejected with 409.
  const staleCorr = await publisher.client.postForm(`/admin/review/${entry.id}/corrections`, {
    expected_entry_version: '1',
    entry_date: new Date().toISOString().slice(0, 10),
    people_served: '20',
    reason: 'Stale edit',
  });
  assert.equal(staleCorr.status, 409);
});
