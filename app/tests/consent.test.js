'use strict';

/**
 * Photo consent (build item B07 + migration 008).
 *
 *   1. A field worker uploads two photos of people from the phone:
 *        A: the person agreed to "website and donor reports"
 *        B: the person agreed to "internal only"
 *      Both arrive private: the public photo route answers 404.
 *   2. A Field Publisher approves the entry and publishes A (200 on the public
 *      route). Publishing B is refused because its own consent is narrower.
 *   3. Withdrawing A's consent takes A off the site at once: 404 again,
 *      is_public = false, and the withdrawal is in the audit log.
 *
 * Photos are stored in Postgres for the tests (no S3 bucket), the same path a
 * laptop uses.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let worker;
let publisher;
let anon;

// A 1x1 JPEG. The server stores the bytes as sent, so any small JPEG works.
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64'
);

before(async () => {
  await h.start();
  worker = await h.signedIn('fw-consent', ['Field Worker'], { entry: 'field' });
  // Field Publisher = review + consent:manage + cms:publish: can approve, publish photos and withdraw consent.
  publisher = await h.signedIn('publisher', ['Field Publisher']);
  anon = h.client();
});
after(() => h.stop());

/** Upload one photo the way the phone does without S3 (multipart + X-CSRF-Token). */
async function uploadPhoto(entryId, consent) {
  const photoUuid = h.uuid();
  const form = new FormData();
  form.append('photo_uuid', photoUuid);
  form.append('content_type', 'image/jpeg');
  form.append('width', '1');
  form.append('height', '1');
  form.append('caption', 'TEST photo');
  form.append('consent', JSON.stringify(consent));
  form.append('photo', new Blob([JPEG], { type: 'image/jpeg' }), 'photo.jpg');

  const res = await worker.client.request('POST', `/api/field/entries/${entryId}/photos`, {
    body: form,
    headers: { 'x-csrf-token': worker.client.csrfToken, accept: 'application/json' },
  });
  assert.equal(res.status, 201, res.text);

  const { rows } = await h.db.query(
    `SELECT fep.media_id, cr.id AS consent_id, cr.permitted_uses, m.is_public
       FROM field_entry_photos fep
       JOIN media_assets m ON m.id = fep.media_id
       LEFT JOIN consent_records cr ON cr.media_id = fep.media_id
      WHERE fep.photo_uuid = $1`,
    [photoUuid]
  );
  assert.equal(rows.length, 1);
  return { photoUuid, ...rows[0] };
}

async function isPublic(mediaId) {
  const { rows } = await h.db.query('SELECT is_public FROM media_assets WHERE id = $1', [mediaId]);
  return rows[0].is_public;
}

test('publishing needs website consent, and withdrawing it takes the photo down (404)', async () => {
  const created = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: await h.projectId('food-support'),
    entry_date: h.today(),
    location_note: 'TEST place',
    notes: `TEST consent entry ${h.RUN}`,
  });
  assert.equal(created.status, 201, created.text);
  const entryId = h.trackEntry(created.json().entry.id);

  const person = { consent_given: true, person_name: 'TEST Person', is_minor: false,
    consent_given_at: new Date().toISOString(), all_people_covered:true, people_count:1 };
  const photoA = await uploadPhoto(entryId, { ...person, permitted_uses: 'website_and_donor_reports' });
  const photoB = await uploadPhoto(entryId, { ...person, permitted_uses: 'internal_only' });
  assert.equal(photoA.permitted_uses, 'website_and_donor_reports');
  assert.equal(photoB.permitted_uses, 'internal_only');
  assert.equal(photoA.is_public, false, 'photos always arrive private');

  // Both private: the public route acts like they don't exist.
  assert.equal((await anon.get(`/api/public/media/${photoA.media_id}`)).status, 404);
  assert.equal((await anon.get(`/api/public/media/${photoB.media_id}`)).status, 404);

  // Can't publish before the entry is approved.
  await publisher.client.postForm(`/admin/review/photos/${photoA.media_id}/publish`, { alt_text: 'TEST person at a water tank' });
  assert.equal(await isPublic(photoA.media_id), false);

  const approve = await publisher.client.postForm(`/admin/review/${entryId}/approve`);
  assert.equal(approve.status, 303);

  // B's own consent says internal only, so it can never be published.
  const refused = await publisher.client.postForm(`/admin/review/photos/${photoB.media_id}/publish`, { alt_text: 'TEST person' });
  assert.equal(refused.status, 303);
  assert.equal(await isPublic(photoB.media_id), false);
  assert.equal((await anon.get(`/api/public/media/${photoB.media_id}`)).status, 404);
  assert.equal(await h.auditCount('PHOTO_PUBLISH_REFUSED', { targetId: photoB.media_id }), 1);

  // A has website consent: it goes public and the bytes are served.
  const publish = await publisher.client.postForm(`/admin/review/photos/${photoA.media_id}/publish`, { alt_text: 'TEST person at a water tank' });
  assert.equal(publish.status, 303);
  assert.equal(await isPublic(photoA.media_id), true);
  const served = await anon.request('GET', `/api/public/media/${photoA.media_id}`, { raw: true });
  assert.equal(served.status, 200);
  assert.match(served.headers.get('content-type') || '', /image\/jpeg/);
  assert.match(served.headers.get('cache-control') || '', /no-store/, 'nobody may keep a copy');
  assert.ok(served.buffer.equals(JPEG), 'the public route serves the uploaded bytes');

  // One click withdraws consent: the photo is private again and the route 404s.
  const withdraw = await publisher.client.postForm(`/admin/consent/${photoA.consent_id}/withdraw`);
  assert.equal(withdraw.status, 303);

  const { rows } = await h.db.query('SELECT withdrawn_at, withdrawn_by FROM consent_records WHERE id = $1', [photoA.consent_id]);
  assert.ok(rows[0].withdrawn_at, 'withdrawn_at is stamped');
  assert.equal(rows[0].withdrawn_by, publisher.user.id);
  assert.equal(await isPublic(photoA.media_id), false);
  assert.equal((await anon.get(`/api/public/media/${photoA.media_id}`)).status, 404);
  assert.equal(await h.auditCount('CONSENT_WITHDRAWN', { targetId: photoA.consent_id }), 1);

  // And it can't simply be published again.
  await publisher.client.postForm(`/admin/review/photos/${photoA.media_id}/publish`, { alt_text: 'TEST again' });
  assert.equal(await isPublic(photoA.media_id), false);
});

test('a photo of a child is refused without a guardian\'s name and relationship', async () => {
  const created = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: await h.projectId('school-fees'),
    entry_date: h.today(),
    notes: `TEST minor consent ${h.RUN}`,
  });
  assert.equal(created.status, 201, created.text);
  const entryId = h.trackEntry(created.json().entry.id);

  const form = new FormData();
  form.append('photo_uuid', h.uuid());
  form.append('content_type', 'image/jpeg');
  form.append('consent', JSON.stringify({ consent_given: true, person_name: 'TEST Child', is_minor: true, guardian_agrees: true }));
  form.append('photo', new Blob([JPEG], { type: 'image/jpeg' }), 'photo.jpg');
  const res = await worker.client.request('POST', `/api/field/entries/${entryId}/photos`, {
    body: form,
    headers: { 'x-csrf-token': worker.client.csrfToken, accept: 'application/json' },
  });
  assert.equal(res.status, 400);
  const { rows } = await h.db.query('SELECT COUNT(*)::int AS n FROM field_entry_photos WHERE entry_id = $1', [entryId]);
  assert.equal(rows[0].n, 0, 'nothing is stored without valid consent');
});
