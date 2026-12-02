'use strict';

/**
 * Activity since a time (CL-F03, 403-14): the read-only report in
 * scripts/activity-since.js. A new entry is submitted and approved through the
 * real routes; the report must show it as NEW with the right reviewer, the
 * totals effect must equal its counts, seeded rows must be marked SEEDED, and
 * the script must change nothing.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const report = require('../scripts/activity-since');

let worker;
let publisher;
let since;
let entryId;
let client;

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

async function counts() {
  const { rows } = await h.db.query(
    `SELECT (SELECT COUNT(*) FROM field_entries)::int AS entries,
            (SELECT COUNT(*) FROM audit_logs)::int AS audits,
            (SELECT COUNT(*) FROM users)::int AS users,
            (SELECT COUNT(*) FROM inquiries)::int AS inquiries`);
  return rows[0];
}

function runCli(args) {
  return spawnSync(process.execPath, [path.join(__dirname, '../scripts/activity-since.js'), ...args], {
    env: { ...process.env }, encoding: 'utf8', timeout: 60000,
  });
}

before(async () => {
  await h.start();
  // Just before the test starts, so only this run's rows are "since".
  since = new Date(Date.now() - 1000);
  worker = await h.signedIn('fw-activity-since', ['Field Worker'], { entry: 'field' });
  publisher = await h.signedIn('publisher-activity-since', ['Field Publisher']);

  const res = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'wash_station',
    project_id: await h.projectId('wash-stations'),
    entry_date: h.today(),
    people_served: 12,
    details: { units_count: 3 },
    location_note: 'TEST place',
    notes: `TEST activity since ${h.RUN}`,
  });
  assert.equal(res.status, 201, res.text);
  entryId = h.trackEntry(res.json().entry.id);
  const ok = await publisher.client.postForm(`/admin/review/${entryId}/approve`);
  assert.equal(ok.status, 303);
  client = await report.openReadOnly(h.db.pool);
});
after(async () => {
  if (client) { await client.query('ROLLBACK').catch(() => {}); client.release(); }
  await h.stop();
});

test('a new entry shows as NEW in "created" and "approved", with the right people', async () => {
  const r = await report.buildReport(client, since);
  const made = r.field_entries_created.rows.find((x) => x.id === entryId);
  assert.ok(made, 'the entry is listed as created');
  assert.equal(made.seeded, false);
  assert.match(made.who_roles, /Field Worker/);

  const reviewed = r.field_entries_reviewed.rows.filter((x) => x.id === entryId);
  assert.equal(reviewed.length, 1, 'one review event, not doubled by the fallback rows');
  assert.equal(reviewed[0].event, 'approved');
  assert.equal(reviewed[0].seeded, false);
  assert.match(reviewed[0].who_roles, /Field Publisher/);
  const { rows } = await h.db.query('SELECT full_name FROM users WHERE id = $1', [publisher.user.id]);
  assert.equal(reviewed[0].who_name, rows[0].full_name);

  const text = report.render(r, { host: 'test-host', database: 'test-db' });
  assert.match(text, new RegExp(`${entryId}\\s+NEW\\s+approved`));
});

test('the totals effect equals the counts of the entries approved since the time', async () => {
  const r = await report.buildReport(client, since);
  const e = r.public_totals_effect;
  assert.equal(e.entries, 1);
  assert.equal(e.wash_stations, 3);
  assert.equal(e.wash_people_served, 12);
  assert.equal(e.children_in_school, 0);
  assert.equal(e.widows_supported, 0);
  assert.equal(e.approved_seed_rows, 0);
});

test('rows from before the time are left out, and seeded rows are marked SEEDED when the time is earlier', async () => {
  const recent = await report.buildReport(client, since);
  // Other test files share this database and may load the seed again while this
  // one runs, so "no seeded row at all" is not safe to assert. What must hold:
  // nothing older than the given time is listed.
  for (const x of [...recent.field_entries_created.rows, ...recent.inquiries.rows]) {
    assert.ok(new Date(x.at) >= since, 'nothing from before the given time is listed');
  }

  const early = await report.buildReport(client, new Date('2020-01-01T00:00:00Z'));
  const seededEntries = early.field_entries_created.rows.filter((x) => x.seeded);
  assert.ok(seededEntries.length >= 7, 'the seeded entries are listed');
  assert.ok(early.field_entries_reviewed.rows.some((x) => x.seeded && x.event === 'approved'), 'seeded approvals are marked');
  assert.ok(early.users_created.rows.some((x) => x.seeded), 'seeded demo accounts are marked');
  assert.ok(early.inquiries.rows.some((x) => x.seeded), 'seeded inquiries are marked');
  assert.ok(early.field_entries_created.rows.some((x) => x.id === entryId && !x.seeded), 'our test entry stays NEW');
  const text = report.render(early, null);
  assert.match(text, /SEEDED/);
});

test('the report changes nothing', async () => {
  const before = await counts();
  const res = runCli(['--since', since.toISOString()]);
  assert.equal(res.status, 0, res.stderr);
  await report.buildReport(client, since);
  assert.deepEqual(await counts(), before);
});

test('a write inside the script\'s transaction fails because it is read-only', async () => {
  const c = await report.openReadOnly(h.db.pool);
  try {
    await assert.rejects(
      c.query(`UPDATE users SET full_name = full_name WHERE id = $1`, [worker.user.id]),
      (err) => err.code === '25006');
  } finally {
    await c.query('ROLLBACK').catch(() => {});
    c.release();
  }
  const c2 = await report.openReadOnly(h.db.pool);
  try {
    await assert.rejects(c2.query(`DELETE FROM field_entries WHERE id = $1`, [entryId]), (err) => err.code === '25006');
  } finally {
    await c2.query('ROLLBACK').catch(() => {});
    c2.release();
  }
});

test('a missing or bad --since exits non-zero with a clear message', () => {
  for (const args of [[], ['--since'], ['--since', 'yesterday'], ['--since', '2026-13-45T10:00:00Z'], ['--since', '2026-12-03'], ['--nope']]) {
    const res = runCli(args);
    assert.notEqual(res.status, 0, `args ${JSON.stringify(args)} must fail`);
    assert.match(res.stderr, /activity-since:/);
  }
});

test('output (text and JSON) holds no full email address, no message text and no password', () => {
  const since0 = '2020-01-01T00:00:00Z';
  const text = runCli(['--since', since0]);
  assert.equal(text.status, 0, text.stderr);
  assert.doesNotMatch(text.stdout, EMAIL_RE);
  assert.match(text.stdout, /SEEDED/);
  assert.match(text.stdout, /Database: /);
  const json = runCli(['--since', since0, '--json']);
  assert.equal(json.status, 0, json.stderr);
  assert.doesNotMatch(json.stdout, EMAIL_RE);
  const parsed = JSON.parse(json.stdout);
  assert.ok(Array.isArray(parsed.field_entries_created.rows));
  assert.ok(parsed.inquiries.rows.length > 0, 'the seeded inquiries are listed, so the next check is not empty');
  for (const row of parsed.inquiries.rows) {
    assert.ok(!/message|email|phone|name/i.test(Object.keys(row).join(',')), 'no message or contact column');
  }
  assert.doesNotMatch(json.stdout, /postgres:\/\//);
});
