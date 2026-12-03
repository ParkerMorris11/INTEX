'use strict';
// Integration tests for BUG-07 (cursor pagination) and BUG-12 (reviewer returned-entry transition).
const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let worker;
let dualRole;
let reviewer;
let project;

before(async () => {
  await h.start();
  worker = await h.signedIn('fw-page', ['Field Worker'], { entry: 'field' });
  dualRole = await h.signedIn('fw-dual', ['Field Worker', 'Field Reviewer'], { entry: 'field' });
  reviewer = await h.signedIn('rev-page', ['Field Reviewer']);
  project = await h.projectId('wash-stations');
});
after(() => h.stop());

test('BUG-07: GET /api/field/entries paginates via before_id and incremental updated_since/after_id', async () => {
  const createdIds = [];
  for (let i = 0; i < 5; i += 1) {
    const res = await worker.client.postJson('/api/field/entries', {
      client_submission_id: h.uuid(),
      entry_type: 'visit',
      project_id: project,
      entry_date: h.today(),
      people_served: i + 1,
      notes: `TEST page ${i} ${h.RUN}`,
    });
    assert.equal(res.status, 201, res.text);
    const id = res.json().entry.id;
    h.trackEntry(id);
    createdIds.push(id);
  }

  // History pagination with before_id
  const p1 = await worker.client.get('/api/field/entries?mine=1&limit=2');
  assert.equal(p1.status, 200);
  const d1 = p1.json();
  assert.equal(d1.entries.length, 2);
  assert.equal(d1.has_more, true);
  assert.ok(d1.next_before_id);

  const p2 = await worker.client.get(`/api/field/entries?mine=1&limit=2&before_id=${d1.next_before_id}`);
  assert.equal(p2.status, 200);
  const d2 = p2.json();
  assert.equal(d2.entries.length, 2);

  const p3 = await worker.client.get(`/api/field/entries?mine=1&limit=2&before_id=${d2.next_before_id}`);
  assert.equal(p3.status, 200);
  const d3 = p3.json();
  assert.equal(d3.entries.length, 1);
  assert.equal(d3.has_more, false);

  const seenHistory = [...d1.entries, ...d2.entries, ...d3.entries].map((e) => e.id);
  assert.deepEqual(new Set(seenHistory), new Set(createdIds));

  // Incremental updated_since + after_id pagination
  let cursor = { updated_since: '1970-01-01T00:00:00.000Z', after_id: 0 };
  const incIds = [];
  for (let i = 0; i < 10; i += 1) {
    const r = await worker.client.get(`/api/field/entries?mine=1&limit=2&updated_since=${encodeURIComponent(cursor.updated_since)}&after_id=${cursor.after_id}`);
    assert.equal(r.status, 200);
    const d = r.json();
    incIds.push(...d.entries.map((e) => e.id));
    if (d.next_cursor) cursor = d.next_cursor;
    if (!d.has_more) break;
  }
  assert.deepEqual(new Set(incIds), new Set(createdIds));

  // Approve the oldest entry -> incremental sync from cursor must pick it up
  const oldestId = createdIds[0];
  const appRes = await reviewer.client.postForm(`/admin/review/${oldestId}/approve`, {});
  assert.equal(appRes.status, 303);

  const delta = await worker.client.get(`/api/field/entries?mine=1&limit=2&updated_since=${encodeURIComponent(cursor.updated_since)}&after_id=${cursor.after_id}`);
  assert.equal(delta.status, 200);
  const dd = delta.json();
  assert.equal(dd.entries.length, 1);
  assert.equal(dd.entries[0].id, oldestId);
  assert.equal(dd.entries[0].review_status, 'approved');
});

test('BUG-12: reviewer fixing their own returned entry transitions it back to pending', async () => {
  const csid = h.uuid();
  const created = await dualRole.client.postJson('/api/field/entries', {
    client_submission_id: csid,
    entry_type: 'visit',
    project_id: project,
    entry_date: h.today(),
    people_served: 3,
    notes: `TEST dual ${h.RUN}`,
  });
  assert.equal(created.status, 201, created.text);
  const entry = created.json().entry;
  h.trackEntry(entry.id);

  const ret = await reviewer.client.postForm(`/admin/review/${entry.id}/return`, { feedback: 'Check number' });
  assert.equal(ret.status, 303);

  // Returning an entry now bumps its version (atomic review decisions), so
  // the app pulls the current version before the worker edits, as the phone does.
  const mine = await dualRole.client.get('/api/field/entries?mine=1');
  const current = mine.json().entries.find((x) => x.id === entry.id);
  assert.equal(current.review_status, 'returned');

  const fixed = await dualRole.client.putJson(`/api/field/entries/${entry.id}`, {
    entry_type: entry.entry_type,
    project_id: entry.project_id,
    entry_date: entry.entry_date,
    people_served: 6,
    notes: `TEST dual fixed ${h.RUN}`,
    version_number: current.version_number,
  });
  assert.equal(fixed.status, 200, fixed.text);
  assert.equal(fixed.json().entry.review_status, 'pending');
  assert.equal(fixed.json().entry.people_served, 6);
});
