'use strict';

/**
 * Test-copy kit (scripts/test-copy.js): labelled synthetic accounts for a
 * laptop copy of the app, and one command to remove them.
 *
 *   1. The safety check refuses production mode, a remote host, a live-looking
 *      database name and AWS settings, and accepts a local test database.
 *   2. setup makes exactly three labelled accounts with the right roles and
 *      no authenticator. status counts them. remove deletes them.
 *   3. After a real sign-in (which writes audit rows, and the audit log is
 *      append-only) remove keeps that account switched off and renamed, deletes
 *      its entry and photo, and leaves everyone else alone. Twice is harmless.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../scripts/test-copy');

const db = h.db;
const D = kit.MARKER_DOMAIN; // the reserved test domain the kit marks its accounts with

// A 1x1 JPEG, as in consent.test.js.
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64'
);

before(async () => {
  await h.start();
  await kit.remove({ pool: db.pool }); // a clean start, even after an earlier failed run
});
after(async () => {
  await kit.remove({ pool: db.pool }).catch(() => {});
  await h.stop();
});

const LOCAL = 'postgres://postgres@127.0.0.1:54329/srca_test_copy';

test('safety check accepts a local test database', () => {
  for (const url of [LOCAL, 'postgres://postgres@localhost:5432/mine', 'postgres://postgres@[::1]:5432/srca_test']) {
    const r = kit.checkSafety({ nodeEnv: 'development', databaseUrl: url });
    assert.equal(r.ok, true, `${url}: ${r.problems.join(' ')}`);
  }
  assert.equal(kit.checkSafety({ nodeEnv: undefined, databaseUrl: LOCAL }).ok, true);
  assert.equal(kit.checkSafety({ nodeEnv: 'test', databaseUrl: LOCAL }).ok, true);
});

test('safety check refuses production mode', () => {
  const r = kit.checkSafety({ nodeEnv: 'production', databaseUrl: LOCAL });
  assert.equal(r.ok, false);
  assert.match(r.problems.join(' '), /NODE_ENV is production/);
});

test('safety check refuses a remote host, a missing URL and a sneaky query host', () => {
  const remote = kit.checkSafety({ nodeEnv: 'development', databaseUrl: 'postgres://u:pw@srca-db.example.com:5432/srca_test' });
  assert.equal(remote.ok, false);
  assert.match(remote.problems.join(' '), /not 127\.0\.0\.1, localhost or ::1/);
  assert.doesNotMatch(JSON.stringify(remote), /pw@|:pw/, 'the password is never echoed');

  assert.equal(kit.checkSafety({ nodeEnv: 'development', databaseUrl: '' }).ok, false);
  assert.equal(kit.checkSafety({ nodeEnv: 'development', databaseUrl: 'not a url' }).ok, false);
  const sneaky = kit.checkSafety({ nodeEnv: 'development', databaseUrl: 'postgres://postgres@127.0.0.1:5432/srca_test?host=elsewhere.example.com' });
  assert.equal(sneaky.ok, false);
  assert.match(sneaky.problems.join(' '), /query string/);
});

test('safety check refuses production-looking database names and AWS settings', () => {
  for (const name of ['srca', 'srca_prod', 'srca_demo', 'postgres', 'ebdb', 'srca_production', 'my_demo_copy']) {
    const r = kit.checkSafety({ nodeEnv: 'development', databaseUrl: `postgres://postgres@127.0.0.1:5432/${name}` });
    assert.equal(r.ok, false, name);
    assert.match(r.problems.join(' '), /production or demo/, name);
  }
  const aws = kit.checkSafety({ nodeEnv: 'development', databaseUrl: LOCAL, awsVars: ['DB_SECRET_ARN'] });
  assert.equal(aws.ok, false);
  assert.match(aws.problems.join(' '), /DB_SECRET_ARN/);
});

test('safety check reports host and database name only', () => {
  const r = kit.checkSafety({ nodeEnv: 'development', databaseUrl: 'postgres://me:hunter2@127.0.0.1:5432/srca_test_copy' });
  assert.equal(r.host, '127.0.0.1');
  assert.equal(r.database, 'srca_test_copy');
  assert.doesNotMatch(JSON.stringify(r), /hunter2/);
});

test('setup makes exactly three labelled accounts with the right roles and no authenticator; remove deletes them', async () => {
  const created = await kit.setup({ pool: db.pool });
  assert.equal(created.length, 3);
  for (const a of created) {
    assert.ok(a.email.endsWith(`@${D}`) && a.email.startsWith('test-copy-'));
    assert.match(a.fullName, /^TEST COPY /);
    assert.ok(a.password.length >= 20);
  }
  assert.equal(new Set(created.map((a) => a.password)).size, 3, 'passwords differ');

  const { rows } = await db.query(
    `SELECT u.email, u.totp_secret, u.mfa_enabled, u.is_active, u.password_hash,
            (SELECT string_agg(r.role_name, ',') FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id) AS roles
       FROM users u WHERE u.email LIKE 'test-copy-%@' || $1 ORDER BY u.email`,
    [kit.MARKER_DOMAIN]
  );
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => [r.email, r.roles]), [
    [`test-copy-field-worker@${D}`, 'Field Worker'],
    [`test-copy-reviewer@${D}`, 'Field Publisher'],
    [`test-copy-viewer@${D}`, 'Viewer'],
  ]);
  for (const r of rows) {
    assert.equal(r.totp_secret, null, 'no authenticator yet');
    assert.equal(r.mfa_enabled, false);
    assert.equal(r.is_active, true);
    assert.match(r.password_hash, /^\$2[aby]\$/, 'only a hash is stored');
    for (const a of created) assert.ok(!r.password_hash.includes(a.password));
  }

  // A second setup refuses instead of making duplicates.
  await assert.rejects(() => kit.setup({ pool: db.pool }), /already exist/);

  // status also lists accounts an earlier remove had to keep switched off; count the live ones.
  const st = (await kit.status({ pool: db.pool })).filter((s) => s.active);
  assert.equal(st.length, 3);
  for (const s of st) assert.deepEqual([s.entries, s.photos, s.inquiries, s.sessions, s.auditRows], [0, 0, 0, 0, 0]);

  const gone = await kit.remove({ pool: db.pool });
  assert.equal(gone.deleted.length, 3);
  assert.equal(gone.kept.length, 0);
  assert.equal((await db.query("SELECT COUNT(*)::int AS n FROM users WHERE email LIKE 'test-copy-%@' || $1", [D])).rows[0].n, 0);
});

test('after real use, remove clears their entries and photos, keeps audited accounts switched off, and touches nothing else', async () => {
  // An ordinary user with an entry: must survive everything below.
  const ordinary = await h.signedIn('ordinary-fw', ['Field Worker'], { entry: 'field' });
  const ordinaryEntry = await ordinary.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: await h.projectId('food-support'),
    entry_date: h.today(),
    location_note: 'TEST place',
    notes: `TEST ordinary entry ${h.RUN}`,
  });
  assert.equal(ordinaryEntry.status, 201, ordinaryEntry.text);
  const ordinaryEntryId = h.trackEntry(ordinaryEntry.json().entry.id);
  const usersBefore = (await db.query('SELECT COUNT(*)::int AS n FROM users')).rows[0].n;
  const projectsBefore = (await db.query('SELECT COUNT(*)::int AS n FROM projects_businesses')).rows[0].n;

  const created = await kit.setup({ pool: db.pool });
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM users')).rows[0].n, usersBefore + 3);
  const fw = created.find((a) => a.role === 'Field Worker');

  // The test-copy field worker signs in for real: enrols MFA, then records an entry with a photo.
  const worker = h.client();
  const landing = await h.login(worker, { id: fw.id, email: fw.email, password: fw.password }, { entry: 'field' });
  assert.equal(landing, '/field/');
  assert.equal((await db.query('SELECT mfa_enabled FROM users WHERE id = $1', [fw.id])).rows[0].mfa_enabled, true);

  const entry = await worker.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: await h.projectId('food-support'),
    entry_date: h.today(),
    location_note: 'TEST place',
    notes: 'TEST COPY entry typed by a tester',
  });
  assert.equal(entry.status, 201, entry.text);
  const entryId = entry.json().entry.id;
  const form = new FormData();
  form.append('photo_uuid', h.uuid());
  form.append('content_type', 'image/jpeg');
  form.append('width', '1');
  form.append('height', '1');
  form.append('caption', 'TEST COPY photo');
  form.append('consent', JSON.stringify({ consent_given: true, person_name: 'TEST Person', is_minor: false, permitted_uses: 'internal_only' }));
  form.append('photo', new Blob([JPEG], { type: 'image/jpeg' }), 'photo.jpg');
  const photo = await worker.request('POST', `/api/field/entries/${entryId}/photos`, {
    body: form,
    headers: { 'x-csrf-token': worker.csrfToken, accept: 'application/json' },
  });
  assert.equal(photo.status, 201, photo.text);

  const st = (await kit.status({ pool: db.pool })).find((s) => s.email === fw.email);
  assert.equal(st.entries, 1);
  assert.equal(st.photos, 1);
  assert.equal(st.sessions, 1);
  assert.ok(st.auditRows >= 1, 'sign-in wrote audit rows');
  assert.equal(st.mfaEnrolled, true);

  const auditBefore = (await db.query('SELECT COUNT(*)::int AS n FROM audit_logs WHERE actor_user_id = $1', [fw.id])).rows[0].n;
  const report = await kit.remove({ pool: db.pool });
  assert.equal(report.entries, 1);
  assert.equal(report.photos, 1);
  assert.ok(report.sessions >= 1);
  assert.equal(report.deleted.length, 2, 'the two accounts that never signed in are deleted');
  assert.equal(report.kept.length, 1, 'the audited account cannot be deleted');
  assert.equal(report.kept[0].email, fw.email);
  assert.equal(report.auditRowsLeft, auditBefore);

  // Audit rows are still there (append-only); the kept account is off, renamed and has no authenticator.
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM audit_logs WHERE actor_user_id = $1', [fw.id])).rows[0].n, auditBefore);
  const kept = (await db.query('SELECT email, full_name, is_active, mfa_enabled, totp_secret FROM users WHERE id = $1', [fw.id])).rows[0];
  assert.equal(kept.is_active, false);
  assert.equal(kept.full_name, 'TEST COPY (removed)');
  assert.match(kept.email, /^removed-\d+-test-copy@/);
  assert.ok(kept.email.endsWith(`@${D}`));
  assert.equal(kept.mfa_enabled, false);
  assert.equal(kept.totp_secret, null);
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM field_entries WHERE id = $1', [entryId])).rows[0].n, 0);
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM media_assets WHERE uploaded_by = $1', [fw.id])).rows[0].n, 0);
  assert.equal((await db.query("SELECT COUNT(*)::int AS n FROM session WHERE (sess->>'userId') = $1", [String(fw.id)])).rows[0].n, 0);

  // Nothing outside the marker was touched.
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM users')).rows[0].n, usersBefore + 1, 'only the kept account remains extra');
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM projects_businesses')).rows[0].n, projectsBefore);
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM field_entries WHERE id = $1', [ordinaryEntryId])).rows[0].n, 1);
  const ord = (await db.query('SELECT is_active, mfa_enabled FROM users WHERE id = $1', [ordinary.user.id])).rows[0];
  assert.deepEqual(ord, { is_active: true, mfa_enabled: true });

  // Running remove again is harmless: nothing more is deleted, nothing breaks.
  const again = await kit.remove({ pool: db.pool });
  assert.equal(again.entries, 0);
  assert.equal(again.photos, 0);
  assert.equal(again.deleted.length, 0);
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM users')).rows[0].n, usersBefore + 1);
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM field_entries WHERE id = $1', [ordinaryEntryId])).rows[0].n, 1);

  // And a fresh setup works again (the kept account no longer holds the email).
  const fresh = await kit.setup({ pool: db.pool });
  assert.equal(fresh.length, 3);
  await kit.remove({ pool: db.pool });
});
