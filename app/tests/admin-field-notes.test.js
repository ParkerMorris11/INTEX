'use strict';

/**
 * Admin "Field notes" page: leaders (field:review_all) can read worker notes,
 * everyone else gets 403, text is escaped, deleted notes disappear, and the
 * audit log records the view without the note text.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let worker;
let reviewer;
let viewer;
const ids = [];

before(async () => {
  await h.start();
  worker = await h.signedIn('fn-worker', ['Field Worker'], { entry: 'field' });
  reviewer = await h.signedIn('fn-reviewer', ['Field Reviewer']);
  viewer = await h.signedIn('fn-viewer', ['Viewer']);
});
after(async () => {
  if (ids.length) await h.db.query('DELETE FROM field_notes WHERE client_note_id = ANY($1::uuid[])', [ids]);
  await h.stop();
});

async function writeNote(body) {
  const id = h.uuid();
  ids.push(id);
  const res = await worker.client.putJson(`/api/field/notes/${id}`, { body });
  assert.equal(res.status, 201, res.text);
  return id;
}

test('a leader sees the worker note on /admin/field-notes, with the text escaped', async () => {
  const tag = `TEST note ${h.RUN}`;
  await writeNote(`${tag} <script>alert(1)</script>`);
  const page = await reviewer.client.get('/admin/field-notes');
  assert.equal(page.status, 200);
  assert.ok(page.text.includes(tag));
  assert.ok(!page.text.includes('<script>alert(1)</script>'), 'note text must be escaped');
  assert.ok(page.text.includes('&lt;script&gt;'));
  assert.ok(page.text.includes('/admin/field-notes'), 'sidebar link is present');
});

test('field workers and read-only viewers cannot open it', async () => {
  const asViewer = await viewer.client.get('/admin/field-notes');
  assert.equal(asViewer.status, 403);
  const asWorker = await worker.client.get('/admin/field-notes');
  assert.equal(asWorker.status, 403);
  assert.notEqual((await h.client().get('/admin/field-notes')).status, 200);
});

test('a deleted note disappears from the page; the worker filter narrows the list', async () => {
  const tag = `TEST gone ${h.RUN}`;
  const id = await writeNote(tag);
  assert.ok((await reviewer.client.get('/admin/field-notes')).text.includes(tag));
  const del = await worker.client.request('DELETE', `/api/field/notes/${id}`, { headers: { 'x-csrf-token': worker.client.csrfToken || '' } });
  assert.equal(del.status, 200);
  assert.ok(!(await reviewer.client.get('/admin/field-notes')).text.includes(tag));
  const mine = await reviewer.client.get(`/admin/field-notes?worker=${worker.user.id}`);
  assert.equal(mine.status, 200);
  assert.equal((await reviewer.client.get('/admin/field-notes?worker=2147483648')).status, 200);
  const none = await reviewer.client.get('/admin/field-notes?worker=999999');
  assert.ok(none.text.includes('No field notes yet'));
});

test('viewing is audited without the note text', async () => {
  const tag = `TEST audit ${h.RUN}`;
  await writeNote(tag);
  await reviewer.client.get('/admin/field-notes');
  const { rows } = await h.db.query(
    "SELECT metadata_json::text AS m FROM audit_logs WHERE action_type = 'FIELD_NOTES_VIEWED' AND actor_user_id = $1 ORDER BY id DESC LIMIT 1",
    [reviewer.user.id]
  );
  assert.equal(rows.length, 1);
  assert.ok(!rows[0].m.includes(tag));
});

test('if the audit record cannot be written, the notes are not shown', async () => {
  const audit = require('../src/middleware/audit');
  const real = h.db.query.bind(h.db);
  const original = h.db.query;
  h.db.query = async (sql, ...rest) => {
    if (typeof sql === 'string' && sql.includes('INSERT INTO audit_logs')) throw new Error('audit down');
    return real(sql, ...rest);
  };
  try {
    const res = await reviewer.client.get('/admin/field-notes');
    assert.equal(res.status, 500);
    assert.ok(!res.text.includes('TEST'), 'no note text on the error page');
  } finally {
    h.db.query = original;
  }
  assert.ok(audit);
});

test('a note linked to an entry points at that entry in the review queue', async () => {
  const project = await h.projectId('wash-stations');
  const mine = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(), entry_type: 'visit', project_id: project, entry_date: h.today(),
    people_served: 1, location_note: 'TEST place', notes: `TEST ${h.RUN}`,
  });
  assert.equal(mine.status, 201, mine.text);
  const entryId = mine.json().entry.id;
  h.trackEntry(entryId);
  const id = h.uuid();
  ids.push(id);
  const tag = `TEST linked ${h.RUN}`;
  assert.equal((await worker.client.putJson(`/api/field/notes/${id}`, { body: tag, entry_id: entryId })).status, 201);
  const page = await reviewer.client.get('/admin/field-notes');
  assert.ok(page.text.includes(`href="/admin/review#entry-${entryId}"`), 'link to the specific entry');
  const queue = await reviewer.client.get('/admin/review');
  assert.ok(queue.text.includes(`id="entry-${entryId}"`), 'the review queue row has the matching anchor');
});
