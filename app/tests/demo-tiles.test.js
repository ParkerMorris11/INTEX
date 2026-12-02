'use strict';

/**
 * Demo tiles (CL-B02, CL-C18): exactly how the public home-page numbers move
 * when staff approve or return a field entry. Friday's live demo uses a
 * water-tank (WASH station) entry, so these numbers are known and proven.
 *
 * Every test reads the public stats BEFORE and AFTER and compares the
 * difference, so seeded rows do not matter. live-stats.test.js already covers
 * the basic pending -> approved -> returned loop for a WASH entry; this file
 * adds the exact figures, school fees, the "counts twice" rule and returning
 * an entry that is already approved (with a published photo).
 *
 * Not repeated here: sending the same client_submission_id twice makes one
 * row (see field-sync.test.js, "the same client_submission_id twice makes one
 * row"). Signing out with entries waiting on the phone is DOM-bound in
 * field-app/js/app.js (entries stay on the phone). 401 handling in
 * field-app/js/sync.js (a login that expires while offline) is NOT covered
 * by any test today: item 6b was skipped here on purpose.
 *
 * What the demo WASH entry does today (units_count 1, people_served 37):
 *   tile "WASH stations built" (stations)      +1
 *   wash_people_served ("serving N people")    +37
 *   every other public number                  unchanged
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let worker;
let publisher;
let anon;

// A 1x1 JPEG (same bytes as consent.test.js). Synthetic: no person in it.
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64'
);

before(async () => {
  await h.start();
  worker = await h.signedIn('fw-demo-tiles', ['Field Worker'], { entry: 'field' });
  // Field Publisher can approve, return and publish photos.
  publisher = await h.signedIn('publisher-demo-tiles', ['Field Publisher']);
  anon = h.client();
});
after(() => h.stop());

/** Every public number in /api/public/stats, flattened so deltas are easy to compare. */
async function publicNumbers() {
  const res = await anon.get('/api/public/stats');
  assert.equal(res.status, 200, res.text);
  const body = res.json();
  const out = {};
  for (const t of body.tiles) out[`tile_${t.key}`] = t.value;
  out.wash_people_served = body.wash_people_served;
  out.active_projects = body.active_projects;
  return out;
}

/** What each public number should be: `before` plus the given changes. */
function expected(before, changes) {
  return { ...before, ...Object.fromEntries(Object.entries(changes).map(([k, d]) => [k, before[k] + d])) };
}

async function submit(slug, entryType, people, details) {
  const res = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: entryType,
    project_id: await h.projectId(slug),
    entry_date: h.today(),
    people_served: people,
    details,
    location_note: 'TEST place',
    notes: `TEST demo tiles ${entryType} ${h.RUN}`,
  });
  assert.equal(res.status, 201, res.text);
  assert.equal(res.json().entry.review_status, 'pending');
  return h.trackEntry(res.json().entry.id);
}

async function approve(id) {
  const res = await publisher.client.postForm(`/admin/review/${id}/approve`);
  assert.equal(res.status, 303);
}

async function entryRow(id) {
  const { rows } = await h.db.query('SELECT review_status, is_public, units_count, people_served, receipt_amount FROM field_entries WHERE id = $1', [id]);
  return rows[0];
}

test('WASH station: pending moves nothing; approving adds +1 station and +37 people served; home page shows it', async () => {
  const start = await publicNumbers();
  const id = await submit('wash-stations', 'wash_station', 37, { units_count: 1 });

  assert.deepEqual(await publicNumbers(), start, 'a pending entry must not move any public number');

  await approve(id);

  // "stations" = tile "wash" (WASH stations built) = SUM(units_count).
  // "people" = wash_people_served ("serving N people") = SUM(people_served) of WASH entries.
  const after = await publicNumbers();
  assert.equal(after.tile_wash, start.tile_wash + 1, 'stations rise by exactly 1');
  assert.equal(after.wash_people_served, start.wash_people_served + 37, 'people served rise by exactly 37');
  assert.deepEqual(after, expected(start, { tile_wash: 1, wash_people_served: 37 }), 'nothing else moves');

  const home = await anon.get('/');
  assert.equal(home.status, 200);
  assert.ok(home.text.includes(after.tile_wash.toLocaleString('en-US')), 'home page shows the new station number');
  assert.ok(home.text.includes(`serving ${after.wash_people_served.toLocaleString('en-US')} people`), 'home page shows the new people number');
});

test('school fees: approving adds exactly its children; the receipt amount moves no public number', async () => {
  const start = await publicNumbers();
  const id = await submit('school-fees', 'school_fees', 5, { receipt_amount: 4321.5, currency_code: 'SBD' });
  assert.equal(Number((await entryRow(id)).receipt_amount), 4321.5, 'the receipt amount is stored');

  assert.deepEqual(await publicNumbers(), start);
  await approve(id);

  // Only tile "school" (children_in_school) moves, by people_served. The
  // receipt amount is not part of any public figure.
  assert.deepEqual(await publicNumbers(), expected(start, { tile_school: 5 }));
});

test('two approved school-fees entries count twice (today\'s rule: no per-child table)', async () => {
  // Today's rule, so nobody is surprised in the demo: children_in_school is
  // the SUM of people_served over approved school_fees entries. There is no
  // list of children, so the same child paid for in two terms counts twice.
  const start = await publicNumbers();
  const a = await submit('school-fees', 'school_fees', 4, { receipt_amount: 100, currency_code: 'SBD' });
  const b = await submit('school-fees', 'school_fees', 6, { receipt_amount: 100, currency_code: 'SBD' });
  await approve(a);
  await approve(b);
  assert.deepEqual(await publicNumbers(), expected(start, { tile_school: 10 }), 'delta is 4 + 6');
});

test('returning an APPROVED entry takes its numbers and its published photo off the public site', async () => {
  const start = await publicNumbers();
  const id = await submit('wash-stations', 'wash_station', 37, { units_count: 1 });

  // One synthetic photo with no people (a site photo): no person consent is
  // needed, and it can be published once the entry is approved.
  const form = new FormData();
  const photoUuid = h.uuid();
  form.append('photo_uuid', photoUuid);
  form.append('content_type', 'image/jpeg');
  form.append('width', '1');
  form.append('height', '1');
  form.append('caption', 'TEST water tank site');
  form.append('consent', JSON.stringify({ no_people: true, kind: 'site' }));
  form.append('photo', new Blob([JPEG], { type: 'image/jpeg' }), 'photo.jpg');
  const up = await worker.client.request('POST', `/api/field/entries/${id}/photos`, {
    body: form,
    headers: { 'x-csrf-token': worker.client.csrfToken, accept: 'application/json' },
  });
  assert.equal(up.status, 201, up.text);
  const { rows: ph } = await h.db.query('SELECT media_id FROM field_entry_photos WHERE photo_uuid = $1', [photoUuid]);
  const mediaId = ph[0].media_id;
  assert.equal((await anon.get(`/api/public/media/${mediaId}`)).status, 404, 'photos arrive private');

  await approve(id);
  const pub = await publisher.client.postForm(`/admin/review/photos/${mediaId}/publish`, { alt_text: 'TEST water tank site' });
  assert.equal(pub.status, 303);
  const served = await anon.request('GET', `/api/public/media/${mediaId}`, { raw: true });
  assert.equal(served.status, 200, 'the published photo is served');
  assert.deepEqual(await publicNumbers(), expected(start, { tile_wash: 1, wash_people_served: 37 }));
  assert.equal((await entryRow(id)).is_public, true);

  // A blank note on an APPROVED entry changes nothing: still approved, still
  // public, numbers unchanged, no audit row.
  const blankFirst = await publisher.client.postForm(`/admin/review/${id}/return`, { feedback: '   ' });
  assert.equal(blankFirst.status, 303);
  const stillApproved = await entryRow(id);
  assert.equal(stillApproved.review_status, 'approved');
  assert.equal(stillApproved.is_public, true);
  assert.deepEqual(await publicNumbers(), expected(start, { tile_wash: 1, wash_people_served: 37 }));
  assert.equal(await h.auditCount('FIELD_ENTRY_RETURNED', { targetId: id }), 0);

  // Return the entry AFTER it was approved. The route accepts it.
  const back = await publisher.client.postForm(`/admin/review/${id}/return`, { feedback: 'TEST: please recount.' });
  assert.equal(back.status, 303);

  const row = await entryRow(id);
  assert.equal(row.review_status, 'returned');
  assert.equal(row.is_public, false, 'a returned entry is not public');
  assert.deepEqual(await publicNumbers(), start, 'the public numbers drop by exactly what the entry added');
  assert.equal((await anon.get(`/api/public/media/${mediaId}`)).status, 404, 'its published photo is no longer served');
  const { rows: m } = await h.db.query('SELECT is_public FROM media_assets WHERE id = $1', [mediaId]);
  assert.equal(m[0].is_public, false);
  assert.equal(await h.auditCount('FIELD_ENTRY_RETURNED', { targetId: id }), 1, 'the return is audited');

  // A return needs a note: without one nothing changes (and nothing is audited twice).
  const noteCols = 'SELECT review_status, reviewer_note, returned_at, returned_by, updated_at FROM field_entries WHERE id = $1';
  const before = (await h.db.query(noteCols, [id])).rows[0];
  const noNote = await publisher.client.postForm(`/admin/review/${id}/return`, { feedback: '   ' });
  assert.equal(noNote.status, 303);
  assert.equal(await h.auditCount('FIELD_ENTRY_RETURNED', { targetId: id }), 1);
  assert.deepEqual((await h.db.query(noteCols, [id])).rows[0], before, 'note, time and who returned it are untouched');
});
