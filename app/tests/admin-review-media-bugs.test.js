'use strict';
// Integration tests for BUG-04, BUG-05, BUG-06, BUG-11.
const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

let worker;
let reviewer;
let editorOnly;
let publisher;
let consentMgr;
let project;

before(async () => {
  await h.start();
  worker = await h.signedIn('fw-admbug', ['Field Worker'], { entry: 'field' });
  reviewer = await h.signedIn('rev-admbug', ['Field Reviewer', 'Field Worker'], { entry: 'admin' });
  editorOnly = await h.signedIn('ed-admbug', ['Field Reviewer']);
  publisher = await h.signedIn('pub-admbug', ['Website & Content Admin']);
  consentMgr = await h.signedIn('con-admbug', ['Master / Super Admin']);
  project = await h.projectId('wash-stations');
});
after(() => h.stop());

test('BUG-04: stale Approve/Return forms are rejected and Approve increments version_number', async () => {
  const created = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: project,
    entry_date: h.today(),
    people_served: 3,
    notes: `TEST bug04 ${h.RUN}`,
  });
  assert.equal(created.status, 201);
  const entry = created.json().entry;
  h.trackEntry(entry.id);

  // Worker updates entry from v1 -> v2 (people_served = 9)
  const putRes = await worker.client.putJson(`/api/field/entries/${entry.id}`, {
    entry_type: entry.entry_type,
    project_id: entry.project_id,
    entry_date: entry.entry_date,
    people_served: 9,
    notes: `TEST bug04 v2 ${h.RUN}`,
    version_number: 1,
  });
  assert.equal(putRes.status, 200);
  assert.equal(putRes.json().entry.version_number, 2);

  // Reviewer submits stale Approve form (expected_version = 1) -> must NOT approve v2
  const staleApprove = await reviewer.client.postForm(`/admin/review/${entry.id}/approve`, { expected_version: '1' });
  assert.equal(staleApprove.status, 303);
  const { rows: [r1] } = await h.db.query('SELECT review_status, version_number FROM field_entries WHERE id = $1', [entry.id]);
  assert.equal(r1.review_status, 'pending');
  assert.equal(r1.version_number, 2);

  // Reviewer submits stale Return form (expected_version = 1) -> must NOT return v2
  const staleReturn = await reviewer.client.postForm(`/admin/review/${entry.id}/return`, { expected_version: '1', feedback: 'Stale' });
  assert.equal(staleReturn.status, 303);
  const { rows: [r2] } = await h.db.query('SELECT review_status FROM field_entries WHERE id = $1', [entry.id]);
  assert.equal(r2.review_status, 'pending');

  // Fresh Approve with expected_version = 2 succeeds and increments version_number to 3
  const okApprove = await reviewer.client.postForm(`/admin/review/${entry.id}/approve`, { expected_version: '2' });
  assert.equal(okApprove.status, 303);
  const { rows: [r3] } = await h.db.query('SELECT review_status, version_number FROM field_entries WHERE id = $1', [entry.id]);
  assert.equal(r3.review_status, 'approved');
  assert.equal(r3.version_number, 3);

  // Worker PUT with stale v2 after approval gets 423 Locked
  const lockedPut = await worker.client.putJson(`/api/field/entries/${entry.id}`, {
    entry_type: entry.entry_type,
    project_id: entry.project_id,
    entry_date: entry.entry_date,
    people_served: 99,
    notes: 'overwrite attempt',
    version_number: 2,
  });
  assert.equal(lockedPut.status, 423);
});

test('BUG-11: conflict comparison shows live server version rather than stale conflict snapshot', async () => {
  const created = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: project,
    entry_date: h.today(),
    people_served: 4,
    notes: `TEST bug11 ${h.RUN}`,
  });
  const entry = created.json().entry;
  h.trackEntry(entry.id);

  // Advance server to v2
  await worker.client.putJson(`/api/field/entries/${entry.id}`, {
    entry_type: entry.entry_type, project_id: entry.project_id, entry_date: entry.entry_date,
    people_served: 11, notes: `TEST bug11 v2 ${h.RUN}`, version_number: 1,
  });
  // Create conflict from stale v1
  const cRes = await worker.client.putJson(`/api/field/entries/${entry.id}`, {
    entry_type: entry.entry_type, project_id: entry.project_id, entry_date: entry.entry_date,
    people_served: 22, notes: `TEST bug11 phone ${h.RUN}`, version_number: 1,
  });
  assert.equal(cRes.status, 409);

  // Advance server to v3 (77 people served) while conflict remains open
  const v3Res = await reviewer.client.putJson(`/api/field/entries/${entry.id}`, {
    entry_type: entry.entry_type, project_id: entry.project_id, entry_date: entry.entry_date,
    people_served: 77, notes: `TEST bug11 v3 ${h.RUN}`, version_number: 2,
  });
  assert.equal(v3Res.status, 200);

  const revPage = await reviewer.client.get('/admin/review');
  assert.equal(revPage.status, 200);
  assert.match(revPage.text, /Server version \(live, v3\)/);
  assert.match(revPage.text, /77/);
});

test('BUG-05: standalone team photo can be previewed, consented, published, and withdrawn', async () => {
  // Minimal valid 1x1 PNG
  const pngBytes = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const { rows: [m] } = await h.db.query(
    `INSERT INTO media_assets (storage_kind, file_bytes, alt_text, file_size_bytes, mime_type, requires_consent, uploaded_by, is_public)
     VALUES ('db', $1, 'Team Member Headshot', $2, 'image/png', TRUE, $3, FALSE)
     RETURNING id`,
    [pngBytes, pngBytes.length, publisher.user.id]
  );

  // Consent manager can preview private image
  const prevRes = await consentMgr.client.get(`/admin/media/${m.id}/file`);
  assert.equal(prevRes.status, 200);

  // Editor-only cannot publish
  const edPub = await editorOnly.client.postForm(`/admin/media/${m.id}/publish`, {});
  assert.equal(edPub.status, 403);

  // Publisher cannot publish before consent is recorded & verified
  await publisher.client.postForm(`/admin/media/${m.id}/publish`, {});
  const { rows: [beforeCon] } = await h.db.query('SELECT is_public FROM media_assets WHERE id = $1', [m.id]);
  assert.equal(beforeCon.is_public, false);

  // Record and verify consent
  const recPage = await consentMgr.client.get(`/admin/consent/coverage/media/${m.id}`);
  assert.equal(recPage.status, 200);
  const evKey = recPage.text.match(/name="event_key" value="([^"]+)"/)?.[1];
  assert.ok(evKey);
  await consentMgr.client.postForm(`/admin/consent/coverage/media/${m.id}/record`, {
    event_key: evKey,
    person_name: 'Sample Staff',
    consent_given_at: '2026-12-01T10:00',
    consent_method: 'written',
    permitted_uses: 'website_and_donor_reports',
    consent_confirmed: 'on',
  });
  const covPage = await consentMgr.client.get(`/admin/consent/coverage/media/${m.id}`);
  const cid = covPage.text.match(/name="consent_ids" value="(\d+)"/)?.[1];
  const verNum = covPage.text.match(/name="version_number" value="(\d+)"/)?.[1];
  assert.ok(cid);
  await consentMgr.client.postForm(`/admin/consent/coverage/media/${m.id}/verify`, {
    version_number: verNum,
    classification: 'person',
    people_count: '1',
    all_people_covered: 'on',
    consent_ids: cid,
  });

  // Publisher publishes -> now public and selectable
  await publisher.client.postForm(`/admin/media/${m.id}/publish`, {});
  const { rows: [afterPub] } = await h.db.query('SELECT is_public FROM media_assets WHERE id = $1', [m.id]);
  assert.equal(afterPub.is_public, true);
  const pubMedia = await h.client().get(`/api/public/media/${m.id}`);
  assert.equal(pubMedia.status, 200);

  // Withdrawing consent removes public access immediately
  await h.db.query('UPDATE consent_records SET withdrawn_at = NOW() WHERE media_id = $1', [m.id]);
  const afterWithdraw = await h.client().get(`/api/public/media/${m.id}`);
  assert.equal(afterWithdraw.status, 404);
});

test('BUG-06: review queue photo pagination and private filter keep unpublished photos reachable past 100 public photos', async () => {
  const created = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: project,
    entry_date: h.today(),
    people_served: 2,
    notes: `TEST bug06 ${h.RUN}`,
  });
  const entry = created.json().entry;
  h.trackEntry(entry.id);
  await reviewer.client.postForm(`/admin/review/${entry.id}/approve`, {});

  // Seed 105 public photos + 1 private photo on this approved entry
  const pngBytes = Buffer.from('89504e470d0a1a0a', 'hex');
  for (let i = 0; i < 105; i += 1) {
    const { rows: [m] } = await h.db.query(
      `INSERT INTO media_assets (storage_kind, file_bytes, alt_text, file_size_bytes, mime_type, requires_consent, uploaded_by, is_public)
       VALUES ('db', $1, $2, $3, 'image/png', FALSE, $4, TRUE) RETURNING id`,
      [pngBytes, `Public seed ${i}`, pngBytes.length, reviewer.user.id]
    );
    await h.db.query(
      `INSERT INTO field_entry_photos (entry_id, media_id, photo_uuid, photo_kind) VALUES ($1, $2, $3, 'site')`,
      [entry.id, m.id, crypto.randomUUID()]
    );
  }
  const { rows: [priv] } = await h.db.query(
    `INSERT INTO media_assets (storage_kind, file_bytes, alt_text, file_size_bytes, mime_type, requires_consent, uploaded_by, is_public)
     VALUES ('db', $1, 'Private Eligible Photo', $2, 'image/png', FALSE, $3, FALSE) RETURNING id`,
    [pngBytes, pngBytes.length, reviewer.user.id]
  );
  await h.db.query(
    `INSERT INTO field_entry_photos (entry_id, media_id, photo_uuid, photo_kind) VALUES ($1, $2, $3, 'site')`,
    [entry.id, priv.id, crypto.randomUUID()]
  );
  await h.db.query(
    `INSERT INTO consent_items (media_id, classification, people_count, non_person_reason, coverage_verified, verified_by, verified_at)
     VALUES ($1, 'non_person', 0, 'Water station', TRUE, $2, NOW())`,
    [priv.id, reviewer.user.id]
  );

  // Default review page and private filter both expose the private photo to a photo publisher
  const revAll = await consentMgr.client.get('/admin/review');
  assert.equal(revAll.status, 200);
  assert.match(revAll.text, new RegExp(`/admin/review/photos/${priv.id}/publish`));

  const revPriv = await consentMgr.client.get('/admin/review?photo_filter=private');
  assert.equal(revPriv.status, 200);
  assert.match(revPriv.text, new RegExp(`/admin/review/photos/${priv.id}/publish`));

  // Public filter page 3 reaches older public photos beyond 100
  const revPub3 = await consentMgr.client.get('/admin/review?photo_filter=public&photo_page=3');
  assert.equal(revPub3.status, 200);
  assert.match(revPub3.text, /Public seed/);
});
