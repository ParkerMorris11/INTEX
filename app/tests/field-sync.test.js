'use strict';

/**
 * Field app sync: retries never duplicate, and edit clashes never lose data.
 *
 *   - POST the same client_submission_id twice -> one row; the repeat is a
 *     200 "duplicate", not an error (phones retry a lot on bad signal).
 *   - PUT built on an old version_number -> 409 with the server's copy, and
 *     BOTH versions are kept in field_entry_conflicts (migration 008).
 *   - The open conflict shows in the admin review queue with a Conflict
 *     badge; "Keep server version" there, or "Keep mine" on the phone,
 *     closes it and the entry's sync_status goes back to 'synced'.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let worker;
let worker2;
let reviewer;
let project;

before(async () => {
  await h.start();
  worker = await h.signedIn('fw-sync', ['Field Worker'], { entry: 'field' });
  worker2 = await h.signedIn('fw-sync2', ['Field Worker'], { entry: 'field' });
  reviewer = await h.signedIn('reviewer-sync', ['Field Reviewer']);
  project = await h.projectId('wash-stations');
});
after(() => h.stop());

/** A small "household visit" entry, the way the phone sends it. */
function visit(csid, extra = {}) {
  return {
    client_submission_id: csid,
    entry_type: 'visit',
    project_id: project,
    entry_date: h.today(),
    people_served: 4,
    location_note: 'TEST place',
    notes: `TEST entry ${h.RUN}`,
    ...extra,
  };
}

/** Same fields, as a PUT body built on a given version. */
function edit(entry, version, extra = {}) {
  return {
    entry_type: entry.entry_type,
    project_id: entry.project_id,
    entry_date: entry.entry_date,
    people_served: entry.people_served,
    location_note: entry.location_note,
    notes: entry.notes,
    version_number: version,
    ...extra,
  };
}

async function createEntry(c, csid = h.uuid(), extra) {
  const res = await c.postJson('/api/field/entries', visit(csid, extra));
  assert.equal(res.status, 201, res.text);
  const { entry } = res.json();
  h.trackEntry(entry.id);
  return entry;
}

async function openConflicts(entryId) {
  const { rows } = await h.db.query(
    'SELECT * FROM field_entry_conflicts WHERE entry_id = $1 AND resolved_at IS NULL ORDER BY id', [entryId]
  );
  return rows;
}

async function entryRow(id) {
  const { rows } = await h.db.query('SELECT * FROM field_entries WHERE id = $1', [id]);
  return rows[0];
}

test('the same client_submission_id twice makes one row; the repeat is 200 duplicate', async () => {
  const csid = h.uuid();
  const first = await worker.client.postJson('/api/field/entries', visit(csid));
  assert.equal(first.status, 201);
  h.trackEntry(first.json().entry.id);

  const again = await worker.client.postJson('/api/field/entries', visit(csid));
  assert.equal(again.status, 200);
  assert.equal(again.json().duplicate, true);
  assert.equal(again.json().entry.id, first.json().entry.id);

  const { rows } = await h.db.query('SELECT COUNT(*)::int AS n FROM field_entries WHERE client_submission_id = $1', [csid]);
  assert.equal(rows[0].n, 1);

  // Someone else's sign-in can't claim that entry by reusing its id.
  const other = await worker2.client.postJson('/api/field/entries', visit(csid));
  assert.equal(other.status, 403);
  const { rows: still } = await h.db.query('SELECT COUNT(*)::int AS n, MIN(recorded_by) AS owner FROM field_entries WHERE client_submission_id = $1', [csid]);
  assert.equal(still[0].n, 1);
  assert.equal(Number(still[0].owner), worker.user.id);

  // No id at all is a 400, not a new row.
  const noId = await worker.client.postJson('/api/field/entries', visit(undefined));
  assert.equal(noId.status, 400);
});

test('a PUT on an old version gets 409 and both versions are saved in field_entry_conflicts', async () => {
  const entry = await createEntry(worker.client);
  assert.equal(entry.version_number, 1);

  // Edit 1 lands: version 1 -> 2.
  const ok = await worker.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'server edit' }));
  assert.equal(ok.status, 200, ok.text);
  assert.equal(ok.json().entry.version_number, 2);

  // A second phone still thinks it is on version 1.
  const stale = await worker.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'phone edit', people_served: 9 }));
  assert.equal(stale.status, 409);
  assert.equal(stale.json().error, 'conflict');
  assert.equal(stale.json().server.version_number, 2);
  assert.equal(stale.json().server.notes, 'server edit');

  const open = await openConflicts(entry.id);
  assert.equal(open.length, 1);
  assert.equal(open[0].server_version, 2);
  assert.equal(open[0].phone_payload.notes, 'phone edit');
  assert.equal(open[0].phone_payload.people_served, 9);
  assert.equal(open[0].server_payload.notes, 'server edit');
  assert.equal(open[0].submitted_by, worker.user.id);
  assert.equal(open[0].client_submission_id, entry.client_submission_id);

  const row = await entryRow(entry.id);
  assert.equal(row.sync_status, 'conflict');
  assert.equal(row.notes, 'server edit', 'the server copy was not overwritten');
  assert.equal(row.version_number, 2);

  // The phone retries the same stale edit: still 409, still ONE open row.
  const retry = await worker.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'phone edit', people_served: 9 }));
  assert.equal(retry.status, 409);
  assert.equal((await openConflicts(entry.id)).length, 1);
});

test('the review queue shows the conflict, blocks approval, and Keep server version resolves it', async () => {
  const entry = await createEntry(worker.client);
  await worker.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'server edit' }));
  const stale = await worker.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'phone edit' }));
  assert.equal(stale.status, 409);

  const keepServerForm = `/admin/review/${entry.id}/conflicts/keep-server`;
  const queue = await reviewer.client.get('/admin/review');
  assert.equal(queue.status, 200);
  assert.ok(queue.text.includes(keepServerForm), 'the entry is in the queue with its conflict actions');
  assert.ok(queue.text.includes('badge-red">Conflict</span>'), 'the Conflict badge is shown');

  // Approving while two versions exist is refused.
  const approve = await reviewer.client.postForm(`/admin/review/${entry.id}/approve`);
  assert.equal(approve.status, 303);
  assert.equal((await entryRow(entry.id)).review_status, 'pending');

  const keep = await reviewer.client.postForm(keepServerForm);
  assert.equal(keep.status, 303);

  const { rows } = await h.db.query('SELECT * FROM field_entry_conflicts WHERE entry_id = $1', [entry.id]);
  assert.equal(rows.length, 1);
  assert.ok(rows[0].resolved_at, 'resolved_at is set');
  assert.equal(rows[0].resolution, 'kept_server');
  assert.equal(rows[0].resolved_by, reviewer.user.id);
  assert.equal(rows[0].phone_payload.notes, 'phone edit', 'the phone copy is kept in the history');
  assert.equal((await entryRow(entry.id)).sync_status, 'synced');

  const after = await reviewer.client.get('/admin/review');
  assert.ok(!after.text.includes(keepServerForm), 'the conflict has left the queue');
});

test('"Keep mine" from the phone closes the conflict as kept_phone and saves the phone copy', async () => {
  const entry = await createEntry(worker.client);
  // A reviewer edits it first (reviewers may edit any entry): server moves to version 2.
  const byReviewer = await reviewer.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'reviewer fix' }));
  assert.equal(byReviewer.status, 200, byReviewer.text);

  const stale = await worker.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'worker version' }));
  assert.equal(stale.status, 409);
  assert.equal((await openConflicts(entry.id)).length, 1);

  // The worker picks "Keep mine": the phone resends on the CURRENT version with the choice.
  const mine = await worker.client.putJson(
    `/api/field/entries/${entry.id}`,
    edit(entry, stale.json().server.version_number, { notes: 'worker version', resolution: 'kept_phone' })
  );
  assert.equal(mine.status, 200, mine.text);
  assert.equal(mine.json().entry.notes, 'worker version');

  const { rows } = await h.db.query('SELECT resolution, resolved_by, resolved_at FROM field_entry_conflicts WHERE entry_id = $1', [entry.id]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].resolution, 'kept_phone');
  assert.equal(rows[0].resolved_by, worker.user.id);
  const row = await entryRow(entry.id);
  assert.equal(row.sync_status, 'synced');
  assert.equal(row.version_number, 3);
  assert.ok(await h.auditCount('FIELD_ENTRY_EDITED', { targetId: entry.id }) >= 2, 'every edit is audited');
});

test('a field worker cannot see or edit another worker\'s entry', async () => {
  const entry = await createEntry(worker.client);
  const res = await worker2.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'not mine' }));
  assert.equal(res.status, 404);
  const list = await worker2.client.get('/api/field/entries');
  assert.equal(list.status, 200);
  assert.ok(!list.json().entries.some((e) => e.id === entry.id));
});

const TINY_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64'
);

async function postDirectPhoto(c, entryId, photoUuid) {
  const presign = await c.postJson(`/api/field/entries/${entryId}/photos/presign`, {
    photo_uuid: photoUuid,
    content_type: 'image/jpeg',
    size: TINY_JPEG.length,
  });
  if (presign.status !== 200 || presign.json().mode !== 'direct') return presign;
  const form = new FormData();
  form.append('photo_uuid', photoUuid);
  form.append('content_type', 'image/jpeg');
  form.append('width', '1');
  form.append('height', '1');
  form.append('consent', JSON.stringify({ no_people: true, kind: 'site' }));
  form.append('photo', new Blob([TINY_JPEG], { type: 'image/jpeg' }), `${photoUuid}.jpg`);
  return c.request('POST', presign.json().upload_url, {
    body: form,
    headers: { 'x-csrf-token': presign.json().csrf_token, accept: 'application/json' },
  });
}

/** Build 10 varied synthetic offline field entries with unique client_submission_ids. */
function makeBatch10() {
  const templates = [
    (i) => ({ entry_type: 'visit', people_served: 3 + i }),
    (i) => ({ entry_type: 'wash_station', people_served: 12 + i, details: { units_count: 1 } }),
    (i) => ({ entry_type: 'school_fees', people_served: 2 + i, details: { receipt_amount: 150, currency_code: 'SBD' } }),
    (i) => ({ entry_type: 'food_support', people_served: 5 + i }),
    (i) => ({ entry_type: 'business_metrics', people_served: null, details: { active_employees: 4, hours_worked: 32, monthly_revenue: 600, currency_code: 'SBD' } }),
  ];
  return Array.from({ length: 10 }, (_, i) => {
    const csid = h.uuid();
    return visit(csid, {
      ...templates[i % templates.length](i),
      location_note: `TEST batch site ${i + 1}`,
      notes: `TEST batch entry ${i + 1}/10 (${h.RUN})`,
    });
  });
}

async function postPhoto(client, entryId, photoUuid, consent) {
  const form = new FormData();
  form.append('photo_uuid', photoUuid);
  form.append('content_type', 'image/jpeg');
  form.append('width', '1');
  form.append('height', '1');
  form.append('caption', 'TEST batch photo');
  form.append('consent', JSON.stringify(consent));
  form.append('photo', new Blob([TINY_JPEG], { type: 'image/jpeg' }), 'photo.jpg');
  return client.request('POST', `/api/field/entries/${entryId}/photos`, {
    body: form,
    headers: { 'x-csrf-token': client.csrfToken, accept: 'application/json' },
  });
}

test('10-entry batch sync: partial retry, full replay, and concurrent replay persist exactly 10 rows', async () => {
  const batch = makeBatch10();
  const idByCsid = new Map();

  // Pass 1: simulate a connection drop after the first 5 entries land.
  for (const payload of batch.slice(0, 5)) {
    const res = await worker.client.postJson('/api/field/entries', payload);
    assert.equal(res.status, 201, res.text);
    const { entry, duplicate } = res.json();
    assert.ok(!duplicate);
    h.trackEntry(entry.id);
    idByCsid.set(payload.client_submission_id, entry.id);
  }

  // Pass 2: reconnect retries the entire 10-entry outbox from the start.
  for (let i = 0; i < batch.length; i += 1) {
    const payload = batch[i];
    const res = await worker.client.postJson('/api/field/entries', payload);
    const body = res.json();
    if (i < 5) {
      assert.equal(res.status, 200, res.text);
      assert.equal(body.duplicate, true);
      assert.equal(body.entry.id, idByCsid.get(payload.client_submission_id));
    } else {
      assert.equal(res.status, 201, res.text);
      assert.ok(!body.duplicate);
      h.trackEntry(body.entry.id);
      idByCsid.set(payload.client_submission_id, body.entry.id);
    }
  }

  // Pass 3: full concurrent replay of all 10 entries must stay idempotent.
  const replayed = await Promise.all(
    batch.map((payload) => worker.client.postJson('/api/field/entries', payload))
  );
  for (let i = 0; i < batch.length; i += 1) {
    assert.equal(replayed[i].status, 200, replayed[i].text);
    assert.equal(replayed[i].json().duplicate, true);
    assert.equal(replayed[i].json().entry.id, idByCsid.get(batch[i].client_submission_id));
  }

  const csids = batch.map((p) => p.client_submission_id);
  const { rows } = await h.db.query(
    `SELECT id, client_submission_id, recorded_by, review_status, sync_status, version_number
       FROM field_entries
      WHERE client_submission_id = ANY($1::uuid[])`,
    [csids]
  );
  assert.equal(rows.length, 10, 'exactly 10 rows persist after partial retry and full replay');
  assert.equal(new Set(rows.map((r) => r.id)).size, 10);
  for (const row of rows) {
    assert.equal(row.id, idByCsid.get(row.client_submission_id));
    assert.equal(Number(row.recorded_by), worker.user.id);
    assert.equal(row.review_status, 'pending');
    assert.equal(row.sync_status, 'synced');
    assert.equal(row.version_number, 1);
  }

  const list = await worker.client.get('/api/field/entries?mine=1');
  assert.equal(list.status, 200);
  const returned = list.json().entries.filter((e) => idByCsid.has(e.client_submission_id));
  assert.equal(returned.length, 10, 'GET /api/field/entries?mine=1 returns all 10 without duplicates');
});

test('10-entry batch photos: upload, presign resume, and direct replay persist exactly 10 photos', async () => {
  const entries = [];
  for (let i = 0; i < 10; i += 1) {
    entries.push(await createEntry(worker.client, h.uuid(), { location_note: `TEST photo batch ${i + 1}` }));
  }

  const photoUuids = entries.map(() => h.uuid());
  const consents = entries.map((_, i) => (
    i % 2 === 0
      ? { no_people: true, kind: 'site' }
      : { consent_given: true, person_name: `TEST Person ${i + 1}`, is_minor: false, permitted_uses: 'internal_only' }
  ));

  // Initial upload of 10 photos (1 per entry).
  for (let i = 0; i < 10; i += 1) {
    const res = await postPhoto(worker.client, entries[i].id, photoUuids[i], consents[i]);
    assert.equal(res.status, 201, res.text);
    assert.equal(res.json().ok, true);
    assert.equal(res.json().duplicate, false);
  }

  // Resumed sync checks presign first: server tells the phone each photo is already done.
  for (let i = 0; i < 10; i += 1) {
    const pre = await worker.client.postJson(`/api/field/entries/${entries[i].id}/photos/presign`, {
      photo_uuid: photoUuids[i],
      content_type: 'image/jpeg',
      size: TINY_JPEG.length,
    });
    assert.equal(pre.status, 200, pre.text);
    assert.equal(pre.json().mode, 'done');
  }

  // Replaying direct photo uploads with the same photo_uuids returns 200 duplicate.
  for (let i = 0; i < 10; i += 1) {
    const again = await postPhoto(worker.client, entries[i].id, photoUuids[i], consents[i]);
    assert.equal(again.status, 200, again.text);
    assert.equal(again.json().ok, true);
    assert.equal(again.json().duplicate, true);
  }

  const entryIds = entries.map((e) => e.id);
  const { rows: photoRows } = await h.db.query(
    `SELECT fep.photo_uuid, fep.entry_id, m.id AS media_id, m.is_public
       FROM field_entry_photos fep
       JOIN media_assets m ON m.id = fep.media_id
      WHERE fep.entry_id = ANY($1::int[])`,
    [entryIds]
  );
  assert.equal(photoRows.length, 10, 'exactly 10 photo rows persist after replay');
  assert.equal(new Set(photoRows.map((r) => r.media_id)).size, 10);
  for (const row of photoRows) assert.equal(row.is_public, false, 'uploaded batch photos arrive private');

  const { rows: consentRows } = await h.db.query(
    'SELECT COUNT(*)::int AS n FROM consent_records WHERE field_entry_id = ANY($1::int[])',
    [entryIds]
  );
  assert.equal(consentRows[0].n, 5, 'only the 5 person photos have consent rows, with no duplicates');
});

test('photo_uuid is idempotent on the same entry and rejected across different entries/owners', async () => {
  const entryA = await createEntry(worker.client);
  const entryB = await createEntry(worker.client);
  const entryOther = await createEntry(worker2.client);
  const photoUuid = h.uuid();

  const up1 = await postDirectPhoto(worker.client, entryA.id, photoUuid);
  assert.equal(up1.status, 201, up1.text);

  // Retrying presign for the same entry returns mode: 'done'
  const againPresign = await worker.client.postJson(`/api/field/entries/${entryA.id}/photos/presign`, {
    photo_uuid: photoUuid,
    content_type: 'image/jpeg',
    size: TINY_JPEG.length,
  });
  assert.equal(againPresign.status, 200);
  assert.equal(againPresign.json().mode, 'done');

  // Reusing the same photo_uuid on a different entry (same owner) is refused with 409
  const crossEntry = await worker.client.postJson(`/api/field/entries/${entryB.id}/photos/presign`, {
    photo_uuid: photoUuid,
    content_type: 'image/jpeg',
    size: TINY_JPEG.length,
  });
  assert.equal(crossEntry.status, 409);

  // Reusing the same photo_uuid by another worker on their own entry is also refused with 409
  const crossUser = await worker2.client.postJson(`/api/field/entries/${entryOther.id}/photos/presign`, {
    photo_uuid: photoUuid,
    content_type: 'image/jpeg',
    size: TINY_JPEG.length,
  });
  assert.equal(crossUser.status, 409);

  // Skipping presign and posting the bytes straight to entry B must hit the
  // service-level check too (a resumed upload, or a client that ignores presign).
  const tokenSource = await worker.client.postJson(`/api/field/entries/${entryB.id}/photos/presign`, {
    photo_uuid: h.uuid(),
    content_type: 'image/jpeg',
    size: TINY_JPEG.length,
  });
  assert.equal(tokenSource.json().mode, 'direct');
  const form = new FormData();
  form.append('photo_uuid', photoUuid);
  form.append('content_type', 'image/jpeg');
  form.append('width', '1');
  form.append('height', '1');
  form.append('consent', JSON.stringify({ no_people: true, kind: 'site' }));
  form.append('photo', new Blob([TINY_JPEG], { type: 'image/jpeg' }), `${photoUuid}.jpg`);
  const directCross = await worker.client.request('POST', `/api/field/entries/${entryB.id}/photos`, {
    body: form,
    headers: { 'x-csrf-token': tokenSource.json().csrf_token, accept: 'application/json' },
  });
  assert.equal(directCross.status, 409, directCross.text);
  assert.equal(directCross.json().error, 'photo_conflict');

  const { rows } = await h.db.query('SELECT COUNT(*)::int AS n, MIN(entry_id) AS eid FROM field_entry_photos WHERE photo_uuid = $1', [photoUuid]);
  assert.equal(rows[0].n, 1);
  assert.equal(rows[0].eid, entryA.id);
});

test('an entry sent under another signed-in user is refused (wrong_user), never filed under them', async () => {
  const csid = h.uuid();
  // The phone saved this as worker, but the session cookie is now worker2's.
  const post = await worker2.client.postJson('/api/field/entries', visit(csid, { expected_user_id: worker.user.id }));
  assert.equal(post.status, 409, post.text);
  assert.equal(post.json().error, 'wrong_user');
  const { rows } = await h.db.query('SELECT id FROM field_entries WHERE client_submission_id = $1', [csid]);
  assert.equal(rows.length, 0, 'nothing may be created under the wrong account');

  // A reviewer's session must not edit a worker's entry on the worker's behalf either.
  const entry = await createEntry(worker.client);
  const put = await reviewer.client.putJson(`/api/field/entries/${entry.id}`, edit(entry, 1, { notes: 'changed', expected_user_id: worker.user.id }));
  assert.equal(put.status, 409, put.text);
  assert.equal((await entryRow(entry.id)).notes, entry.notes);

  // The right user with the same field still works.
  const ok = await worker.client.postJson('/api/field/entries', visit(h.uuid(), { expected_user_id: worker.user.id }));
  assert.equal(ok.status, 201, ok.text);
  h.trackEntry(ok.json().entry.id);
});
