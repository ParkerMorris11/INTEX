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
async function asAppRole(fn) {
  const url = new URL(process.env.DATABASE_URL);
  url.username = ROLE;
  url.password = APP_PASSWORD;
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
    [0, 'updated', 0, 5]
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
    ]) {
      await assert.rejects(c.query(sql), /permission denied|must be owner/, sql);
    }
  });
});

test('a new SEED_PASSWORD replaces the old one on the next run', async (t) => {
  if (!canCreateRoles) return t.skip('the test database login cannot create roles');
  const result = await run(SEED_B);
  assert.deepEqual([result.seedUpdated, result.seedUnchanged], [5, 0]);
  assert.ok((await seedPasswordsMatch(SEED_A)).every((ok) => !ok), 'old password fails');
  assert.ok((await seedPasswordsMatch(SEED_B)).every(Boolean), 'new password works');
});

test('refuses bad settings, and never prints a secret', async () => {
  const base = env(SEED_A);
  await assert.rejects(bootstrap({ env: { ...base, SEED_PASSWORD: 'short' } }), /at least 12/);
  await assert.rejects(bootstrap({ env: { ...base, SEED_PASSWORD: undefined, NODE_ENV: 'production' } }), /SEED_PASSWORD is missing/);
  await assert.rejects(bootstrap({ env: { ...base, DB_APP_PASSWORD: undefined } }), /DB_APP_PASSWORD is missing/);
  await assert.rejects(bootstrap({ env: { ...base, DB_APP_USER: 'bad name;' } }), /plain lower-case role name/);
  await assert.rejects(bootstrap({ env: {} }), /No master connection/);
  const output = printed.join('\n');
  for (const s of [APP_PASSWORD, SEED_A, SEED_B]) assert.ok(!output.includes(s));
});
