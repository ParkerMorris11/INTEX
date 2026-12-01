'use strict';

/**
 * Live public numbers (build item B08): every number on the home page comes
 * from APPROVED field entries only.
 *
 *   - a new entry waiting for review does not move /api/public/stats
 *   - approving it moves the numbers by exactly its amounts (home page too)
 *   - returning it takes it back out of the totals
 *
 * The suite runs one test file at a time (--test-concurrency=1), so no other
 * test approves anything while this file compares totals.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let worker;
let reviewer;
let anon;

before(async () => {
  await h.start();
  worker = await h.signedIn('fw-stats', ['Field Worker'], { entry: 'field' });
  reviewer = await h.signedIn('reviewer-stats', ['Field Reviewer']);
  anon = h.client();
});
after(() => h.stop());

/** The WASH numbers the public sees right now. */
async function washNumbers() {
  const res = await anon.get('/api/public/stats');
  assert.equal(res.status, 200, res.text);
  const body = res.json();
  const tile = body.tiles.find((t) => t.key === 'wash');
  assert.ok(tile, 'there is a WASH tile');
  return { stations: tile.value, people: body.wash_people_served };
}

test('pending entries never count; approving one moves the public numbers; returning it takes them back', async () => {
  const start = await washNumbers();

  const res = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'wash_station',
    project_id: await h.projectId('wash-stations'),
    entry_date: h.today(),
    people_served: 13,
    details: { units_count: 2 },
    location_note: 'TEST place',
    notes: `TEST stats entry ${h.RUN}`,
  });
  assert.equal(res.status, 201, res.text);
  const id = h.trackEntry(res.json().entry.id);
  assert.equal(res.json().entry.review_status, 'pending');

  assert.deepEqual(await washNumbers(), start, 'an unapproved entry must not change the public numbers');

  const approve = await reviewer.client.postForm(`/admin/review/${id}/approve`);
  assert.equal(approve.status, 303);
  const { rows } = await h.db.query('SELECT review_status, approved_by FROM field_entries WHERE id = $1', [id]);
  assert.equal(rows[0].review_status, 'approved');
  assert.equal(rows[0].approved_by, reviewer.user.id);

  const approved = await washNumbers();
  assert.deepEqual(approved, { stations: start.stations + 2, people: start.people + 13 });

  // The home page reads the same live numbers.
  const home = await anon.get('/');
  assert.equal(home.status, 200);
  assert.ok(home.text.includes(approved.stations.toLocaleString('en-US')), 'home page shows the new station total');
  assert.ok(await h.auditCount('FIELD_ENTRY_APPROVED', { targetId: id }) === 1, 'the approval is audited');

  // Returned to the worker = not approved any more = not counted.
  const back = await reviewer.client.postForm(`/admin/review/${id}/return`, { feedback: 'TEST: please recount.' });
  assert.equal(back.status, 303);
  assert.deepEqual(await washNumbers(), start);
});
