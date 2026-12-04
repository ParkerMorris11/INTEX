'use strict';

/**
 * Field Notes tab API (migration 024).
 *   - PUT with the same client_note_id twice = one row (a retry is not a duplicate).
 *   - Only the author can read, change or delete a note.
 *   - A delete sticks: a late retry of the same PUT does not bring the note back.
 *   - Empty and over-long notes are refused; another worker's entry cannot be linked.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let worker;
let other;
let project;
const ids = [];

before(async () => {
  await h.start();
  worker = await h.signedIn('fw-notes', ['Field Worker'], { entry: 'field' });
  other = await h.signedIn('fw-notes2', ['Field Worker'], { entry: 'field' });
  project = await h.projectId('wash-stations');
});
after(async () => {
  if (ids.length) await h.db.query('DELETE FROM field_notes WHERE client_note_id = ANY($1::uuid[])', [ids]);
  await h.stop();
});

function newId() {
  const id = h.uuid();
  ids.push(id);
  return id;
}

test('the same note id twice makes one row; an edit changes the text', async () => {
  const id = newId();
  const first = await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Tank is late.' });
  assert.equal(first.status, 201, first.text);
  const again = await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Tank is late. Ask about parts.' });
  assert.equal(again.status, 200);
  const { rows } = await h.db.query('SELECT body FROM field_notes WHERE client_note_id = $1', [id]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].body, 'Tank is late. Ask about parts.');
  const list = await worker.client.get('/api/field/notes');
  assert.ok(list.json().notes.some((n) => n.client_note_id === id));
});

test('notes are private to their author', async () => {
  const id = newId();
  await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Private.' });
  const theirs = await other.client.get('/api/field/notes');
  assert.ok(!theirs.json().notes.some((n) => n.client_note_id === id));
  const steal = await other.client.putJson(`/api/field/notes/${id}`, { body: 'Mine now.' });
  assert.equal(steal.status, 403);
  await other.client.request('DELETE', `/api/field/notes/${id}`, { json: {} });
  const { rows } = await h.db.query('SELECT body, deleted_at FROM field_notes WHERE client_note_id = $1', [id]);
  assert.equal(rows[0].body, 'Private.');
  assert.equal(rows[0].deleted_at, null);
});

test('a delete blanks the text, and a late retry does not bring the note back', async () => {
  const id = newId();
  await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Delete me.' });
  const del = await worker.client.request('DELETE', `/api/field/notes/${id}`, {
    headers: { 'x-csrf-token': worker.client.csrfToken || '' },
  });
  assert.equal(del.status, 200, del.text);
  const retry = await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Delete me.' });
  assert.equal(retry.status, 200);
  assert.equal(retry.json().deleted, true);
  const { rows } = await h.db.query('SELECT body, deleted_at FROM field_notes WHERE client_note_id = $1', [id]);
  assert.equal(rows[0].body, '');
  assert.ok(rows[0].deleted_at);
  const list = await worker.client.get('/api/field/notes');
  assert.ok(!list.json().notes.some((n) => n.client_note_id === id));
});

test('bad notes are refused', async () => {
  assert.equal((await worker.client.putJson(`/api/field/notes/${newId()}`, { body: '   ' })).status, 400);
  assert.equal((await worker.client.putJson(`/api/field/notes/${newId()}`, { body: 'x'.repeat(2001) })).status, 400);
  assert.equal((await worker.client.putJson('/api/field/notes/not-a-uuid', { body: 'hi' })).status, 400);
});

test("a note can link to the worker's own entry but not someone else's", async () => {
  const mine = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(), entry_type: 'visit', project_id: project, entry_date: h.today(),
    people_served: 1, location_note: 'TEST place', notes: `TEST ${h.RUN}`,
  });
  assert.equal(mine.status, 201, mine.text);
  h.trackEntry(mine.json().entry.id);
  const ok = await worker.client.putJson(`/api/field/notes/${newId()}`, { body: 'About my entry.', entry_id: mine.json().entry.id });
  assert.equal(ok.status, 201, ok.text);
  assert.equal(ok.json().note.entry_id, mine.json().entry.id);
  const bad = await other.client.putJson(`/api/field/notes/${newId()}`, { body: 'Not mine.', entry_id: mine.json().entry.id });
  assert.equal(bad.status, 400);
});

test('an older queued write cannot undo a newer edit', async () => {
  const id = newId();
  const t1 = '2026-12-03T10:00:00.000Z';
  const t2 = '2026-12-03T10:05:00.000Z';
  assert.equal((await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Name removed.', client_updated_at: t2 })).status, 201);
  const old = await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Mary Kasi was here.', client_updated_at: t1 });
  assert.equal(old.status, 200);
  assert.equal(old.json().stale, true);
  const { rows } = await h.db.query('SELECT body FROM field_notes WHERE client_note_id = $1', [id]);
  assert.equal(rows[0].body, 'Name removed.');
});

test('deleting a note the server never saw still blocks a late create', async () => {
  const id = newId();
  const del = await worker.client.request('DELETE', `/api/field/notes/${id}`, { json: {}, headers: {} });
  assert.equal(del.status, 200, del.text);
  const late = await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Late create.' });
  assert.equal(late.json().deleted, true);
  const { rows } = await h.db.query('SELECT body, deleted_at FROM field_notes WHERE client_note_id = $1', [id]);
  assert.equal(rows[0].body, '');
  assert.ok(rows[0].deleted_at);
});

test("DELETE under another account is refused and the note stays", async () => {
  const id = newId();
  await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Keep me.' });
  const wrong = await other.client.request('DELETE', `/api/field/notes/${id}`, { json: { expected_user_id: worker.user.id } });
  assert.equal(wrong.status, 409);
  const stolen = await other.client.request('DELETE', `/api/field/notes/${id}`, { json: {} });
  assert.equal(stolen.status, 403);
  const { rows } = await h.db.query('SELECT body FROM field_notes WHERE client_note_id = $1', [id]);
  assert.equal(rows[0].body, 'Keep me.');
});

test('DELETE also checks the account from the X-Expected-User-Id header, for networks that strip a DELETE body', async () => {
  const id = newId();
  await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Header check.' });
  const wrong = await other.client.request('DELETE', `/api/field/notes/${id}`, { json: {}, headers: { 'X-Expected-User-Id': String(worker.user.id) } });
  assert.equal(wrong.status, 409);
  const mismatch = await worker.client.request('DELETE', `/api/field/notes/${id}`, { json: { expected_user_id: worker.user.id }, headers: { 'X-Expected-User-Id': String(other.user.id) } });
  assert.equal(mismatch.status, 409);
  let { rows } = await h.db.query('SELECT body FROM field_notes WHERE client_note_id = $1', [id]);
  assert.equal(rows[0].body, 'Header check.');
  const ok = await worker.client.request('DELETE', `/api/field/notes/${id}`, { json: {}, headers: { 'X-Expected-User-Id': String(worker.user.id) } });
  assert.equal(ok.status, 200, ok.text);
  ({ rows } = await h.db.query('SELECT body, deleted_at FROM field_notes WHERE client_note_id = $1', [id]));
  assert.equal(rows[0].body, '');
  assert.ok(rows[0].deleted_at);
});

test('deleting a note clears its link to an entry', async () => {
  const id = newId();
  const mine = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(), entry_type: 'visit', project_id: project, entry_date: h.today(),
    people_served: 1, location_note: 'TEST place', notes: `TEST ${h.RUN}`,
  });
  assert.equal(mine.status, 201, mine.text);
  h.trackEntry(mine.json().entry.id);
  const put = await worker.client.putJson(`/api/field/notes/${id}`, { body: 'Linked.', entry_id: mine.json().entry.id });
  assert.equal(put.status, 201, put.text);
  const del = await worker.client.request('DELETE', `/api/field/notes/${id}`, { json: {} });
  assert.equal(del.status, 200);
  const { rows } = await h.db.query('SELECT entry_id FROM field_notes WHERE client_note_id = $1', [id]);
  assert.equal(rows[0].entry_id, null);
});

test('the list says whose it is, and a worker without field:submit_own cannot read it', async () => {
  const mine = await worker.client.get('/api/field/notes');
  assert.equal(mine.json().user_id, worker.user.id);
  const viewer = await h.signedIn('fw-notes-viewer', ['Viewer'], { entry: 'field' });
  assert.equal((await viewer.client.get('/api/field/notes')).status, 403);
});

test('signed-out callers get 401', async () => {
  const anon = h.client();
  assert.equal((await anon.get('/api/field/notes')).status, 401);
});
