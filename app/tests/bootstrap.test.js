'use strict';

/**
 * npm run db:bootstrap against the real test database: running it twice is
 * harmless, the app role is least-privilege, and the seed logins follow
 * SEED_PASSWORD. Uses its own throwaway role name (roles are server-wide), and
 * drops it afterwards. Needs a test login that may create roles.
 */
const h = require('./helpers'); // must be first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { Client: PgClient } = require('pg');
const { bootstrap, SEED_ACCOUNTS } = require('../src/db/bootstrap');
const { migrationDrift, bundleMigrations } = require('../src/db/preflight');
const { buildSslConfig } = require('../src/config/ssl');

const ROLE = `srca_app_t_${crypto.randomBytes(4).toString('hex')}`;
const secret = () => `T-${crypto.randomBytes(18).toString('base64url')}`;
const APP_PASSWORD = secret();
const SEED_A = secret();
const SEED_B = secret();
const EMAILS = SEED_ACCOUNTS.map(([email]) => email);

let canCreateRoles = false;
const printed = [];

before(async () => {
  await h.start();
  const { rows } = await h.db.query('SELECT rolcreaterole OR rolsuper AS ok FROM pg_roles WHERE rolname = current_user');
  canCreateRoles = rows[0].ok;
});

after(async () => {
  if (canCreateRoles) {
    const { rowCount } = await h.db.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [ROLE]);
    if (rowCount) {
      await h.db.query(`GRANT ${ROLE} TO CURRENT_USER`);
      await h.db.query(`DROP OWNED BY ${ROLE}`);
      await h.db.query(`DROP ROLE ${ROLE}`);
    }
    await h.db.query("DELETE FROM srca_ops.bootstrap_state WHERE state_key = $1", [`app_role_password:${ROLE}`]).catch(() => {});
  }
  await h.stop();
});

const env = (seedPassword) => ({
  BOOTSTRAP_DATABASE_URL: process.env.DATABASE_URL,
  PGSSL: process.env.PGSSL,
  DB_APP_USER: ROLE,
  DB_APP_PASSWORD: APP_PASSWORD,
  SEED_PASSWORD: seedPassword,
});
const run = (seedPassword) => bootstrap({ env: env(seedPassword), log: (...a) => printed.push(a.map(String).join(' ')) });

async function seedPasswordsMatch(password) {
  const { rows } = await h.db.query('SELECT password_hash FROM users WHERE email = ANY($1::text[])', [EMAILS]);
  assert.equal(rows.length, 5);
  return Promise.all(rows.map((r) => bcrypt.compare(password, r.password_hash)));
}

/** A new connection signed in as the app role. */
async function asAppRole(fn, password = APP_PASSWORD) {
  const url = new URL(process.env.DATABASE_URL);
  url.username = ROLE;
  url.password = password;
  const client = new PgClient({ connectionString: url.toString(), ssl: buildSslConfig() });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

test('first run creates the role and sets the seed logins; a second run changes nothing', async (t) => {
  if (!canCreateRoles) return t.skip('the test database login cannot create roles');
  // Start from a different password and a locked account, whatever earlier runs left.
  await h.db.query("UPDATE users SET password_hash = 'x', failed_login_count = 5, locked_until = NOW() + INTERVAL '1 hour' WHERE email = ANY($1::text[])", [EMAILS]);
  const first = await run(SEED_A);
  assert.equal(first.roleAction, 'created');
  assert.equal(first.seedUpdated, 5);
  const counts = async () => (await h.db.query(
    'SELECT (SELECT COUNT(*) FROM users)::int AS users, (SELECT COUNT(*) FROM field_entries)::int AS entries, (SELECT COUNT(*) FROM inquiries)::int AS inquiries, (SELECT COUNT(*) FROM triage_rules)::int AS rules'
  )).rows[0];
  const before2 = await counts();

  const second = await run(SEED_A);
  assert.deepEqual(
    [second.migrationsApplied, second.roleAction, second.seedUpdated, second.seedUnchanged],
    [0, 'unchanged', 0, 5]
  );
  assert.deepEqual(await counts(), before2, 'no duplicate rows');
  assert.ok((await seedPasswordsMatch(SEED_A)).every(Boolean));
  const { rows } = await h.db.query('SELECT COUNT(*)::int AS n FROM users WHERE email = ANY($1::text[]) AND (failed_login_count > 0 OR locked_until IS NOT NULL)', [EMAILS]);
  assert.equal(rows[0].n, 0, 'lockouts cleared');
});

test('the app role can read and write data but cannot change the schema or the audit log', async (t) => {
  if (!canCreateRoles) return t.skip('the test database login cannot create roles');
  await asAppRole(async (c) => {
    assert.equal((await c.query('SELECT current_user AS u')).rows[0].u, ROLE);
    assert.ok((await c.query('SELECT COUNT(*)::int AS n FROM users')).rows[0].n >= 5);
    await c.query("INSERT INTO session (sid, sess, expire) VALUES ($1, '{}', NOW() + INTERVAL '1 minute')", [ROLE]);
    assert.equal((await c.query('DELETE FROM session WHERE sid = $1', [ROLE])).rowCount, 1);
    await c.query("INSERT INTO audit_logs (action_type, target_table, target_id) VALUES ('BOOTSTRAP_TEST', 'none', '')");
    for (const sql of [
      'CREATE TABLE public.nope (id int)',
      "UPDATE audit_logs SET action_type = 'x'",
      'DELETE FROM audit_logs',
      'TRUNCATE audit_logs',
      'ALTER TABLE users ADD COLUMN nope int',
      'TRUNCATE session',
      'TRUNCATE inquiries',
      'SELECT * FROM schema_migrations',
      "INSERT INTO schema_migrations (filename, checksum) VALUES ('999_x.sql', repeat('0', 64))",
      'SELECT * FROM srca_ops.bootstrap_state',
    ]) {
      await assert.rejects(c.query(sql), /permission denied|must be owner/, sql);
    }
    // No table in public can be truncated by the app role.
    const { rows } = await c.query(
      `SELECT COUNT(*)::int AS n FROM pg_tables WHERE schemaname = 'public'
          AND has_table_privilege(current_user, format('%I.%I', schemaname, tablename), 'TRUNCATE')`
    );
    assert.equal(rows[0].n, 0);
  });
});

test('the predeploy preflight (app role) sees pending and edited migrations without ledger access', async (t) => {
  if (!canCreateRoles) return t.skip('the test database login cannot create roles');
  await asAppRole(async (c) => {
    const q = (sql) => c.query(sql);
    const bundle = bundleMigrations();
    assert.deepEqual(await migrationDrift(q), { pending: [], changed: [] }, 'bootstrap applied every migration');
    const edited = bundle.map((m, i) => (i === 0 ? { ...m, sum: '0'.repeat(64) } : m));
    assert.deepEqual(
      await migrationDrift(q, [...edited, { file: '999_future.sql', sum: '1'.repeat(64) }]),
      { pending: ['999_future.sql'], changed: [bundle[0].file] }
    );
    await assert.rejects(c.query('SELECT * FROM schema_migrations'), /permission denied/);
  });
});

test('preflight explains a database bootstrap has not prepared yet', async () => {
  for (const code of ['42883', '42501']) {
    const q = async () => { throw Object.assign(new Error('x'), { code }); };
    await assert.rejects(migrationDrift(q), new RegExp(`cannot read migration status yet \\(${code}\\).*db:bootstrap`));
  }
});

test('a redeploy keeps a changed password, a lockout and a revoked role; a new SEED_PASSWORD resets them', async (t) => {
  if (!canCreateRoles) return t.skip('the test database login cannot create roles');
  const ADMIN = 'admin@srca.life';
  const STAFF_OWN = secret();
  // Staff change their own password, someone gets locked out, an admin revokes a role.
  await h.db.query('UPDATE users SET password_hash = $2 WHERE email = $1', [ADMIN, await bcrypt.hash(STAFF_OWN, 4)]);
  await h.db.query("UPDATE users SET failed_login_count = 5, locked_until = NOW() + INTERVAL '1 hour' WHERE email = 'viewer@srca.life'");
  await h.db.query("DELETE FROM user_roles WHERE user_id = (SELECT id FROM users WHERE email = 'editor@srca.life')");
  const editorRoles = async () => (await h.db.query(
    "SELECT COUNT(*)::int AS n FROM user_roles WHERE user_id = (SELECT id FROM users WHERE email = 'editor@srca.life')"
  )).rows[0].n;
  const viewerLocked = async () => (await h.db.query(
    "SELECT locked_until IS NOT NULL AS locked FROM users WHERE email = 'viewer@srca.life'"
  )).rows[0].locked;
  const adminHash = async () => (await h.db.query('SELECT password_hash FROM users WHERE email = $1', [ADMIN])).rows[0].password_hash;

  // Ordinary redeploy, same SEED_PASSWORD: nothing about the seed logins changes.
  const redeploy = await run(SEED_A);
  assert.deepEqual([redeploy.seedUpdated, redeploy.seedUnchanged], [0, 5]);
  assert.ok(await bcrypt.compare(STAFF_OWN, await adminHash()), 'the staff member\'s own password survives');
  assert.equal(await viewerLocked(), true, 'the lockout survives');
  assert.equal(await editorRoles(), 0, 'the revoked role stays revoked');

  // Rotation: SEED_PASSWORD changes, so the five logins are reset.
  const rotated = await run(SEED_B);
  assert.deepEqual([rotated.seedUpdated, rotated.seedUnchanged], [5, 0]);
  assert.ok((await seedPasswordsMatch(SEED_A)).every((ok) => !ok), 'old seed password fails');
  assert.ok((await seedPasswordsMatch(SEED_B)).every(Boolean), 'new seed password works');
  assert.ok(!(await bcrypt.compare(STAFF_OWN, await adminHash())), 'the staff password was reset');
  assert.equal(await viewerLocked(), false, 'lockout cleared');
  assert.equal(await editorRoles(), 1, 'role restored');

  // The fingerprint table is out of the app role's reach.
  await asAppRole(async (c) => {
    await assert.rejects(c.query('SELECT * FROM srca_ops.bootstrap_state'), /permission denied/);
  });
});

test('the seed SQL holds no usable password: without a hash the demo users cannot sign in and get no roles', async () => {
  const fs = require('fs');
  const path = require('path');
  for (const file of ['../src/db/seeds/02_demo_data.sql', '../../docs/is402/srca_init.sql']) {
    const sql = fs.readFileSync(path.join(__dirname, file), 'utf8');
    assert.ok(!/\$2[aby]\$\d\d\$/.test(sql), `${file} contains a bcrypt hash`);
    assert.ok(!/ChangeMe/i.test(sql), `${file} names the old demo password`);
  }
  // The fallback hash really is unusable.
  assert.equal(await bcrypt.compare('anything', '!no-password-set'), false);
});

test('the app role password is only re-set when it changed, and a hand-changed one is repaired', async (t) => {
  if (!canCreateRoles) return t.skip('the test database login cannot create roles');
  // Someone changes the role's password by hand: the fingerprint still says "same",
  // the sign-in check fails, and bootstrap sets it again.
  await h.db.query(`ALTER ROLE ${ROLE} PASSWORD '${secret()}'`);
  await assert.rejects(asAppRole(async () => {}), /password authentication failed/);
  const repaired = await run(SEED_B);
  assert.equal(repaired.roleAction, 'updated');
  assert.equal(await asAppRole(async (c) => (await c.query('SELECT current_user AS u')).rows[0].u), ROLE);

  // Same password again: no ALTER ROLE at all.
  assert.equal((await run(SEED_B)).roleAction, 'unchanged');

  // A new DB_APP_PASSWORD is applied (as a SCRAM verifier) and checked by signing in.
  const NEXT = secret();
  const rotated = await bootstrap({ env: { ...env(SEED_B), DB_APP_PASSWORD: NEXT }, log: (...a) => printed.push(a.map(String).join(' ')) });
  assert.equal(rotated.roleAction, 'updated');
  assert.equal(await asAppRole(async (c) => (await c.query('SELECT current_user AS u')).rows[0].u, NEXT), ROLE);
  await assert.rejects(asAppRole(async () => {}), /password authentication failed/, 'old password no longer works');
  // Put the original back for the remaining tests.
  assert.equal((await run(SEED_B)).roleAction, 'updated');
});

test('refuses bad settings, and never prints a secret', async () => {
  const base = env(SEED_A);
  await assert.rejects(bootstrap({ env: { ...base, SEED_PASSWORD: 'short' } }), /at least 12/);
  await assert.rejects(bootstrap({ env: { ...base, SEED_PASSWORD: undefined, NODE_ENV: 'production' } }), /SEED_PASSWORD is missing/);
  await assert.rejects(bootstrap({ env: { ...base, DB_APP_PASSWORD: undefined } }), /DB_APP_PASSWORD is missing/);
  await assert.rejects(bootstrap({ env: { ...base, DB_APP_USER: 'bad name;' } }), /plain lower-case role name/);
  await assert.rejects(bootstrap({ env: { ...base, DB_APP_PASSWORD: 'pässwort-123456' } }), /printable ASCII/);
  await assert.rejects(bootstrap({ env: {} }), /No master connection/);
  const output = printed.join('\n');
  for (const s of [APP_PASSWORD, SEED_A, SEED_B]) assert.ok(!output.includes(s));
});
