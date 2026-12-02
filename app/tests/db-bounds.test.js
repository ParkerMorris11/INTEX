'use strict';

/**
 * Bounded database work:
 *   - the /health ping gives up after its timeout and the pool keeps working;
 *   - bootstrap sessions carry lock_timeout 30s and statement_timeout 120s;
 *   - in deploy (strict) mode a changed, already-applied migration is an error.
 */
const h = require('./helpers'); // must be first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../src/config/db');
const { migrate } = require('../src/db/migrate');
const { SESSION_LIMITS_SQL } = require('../src/db/bootstrap');

before(() => h.start());
after(() => h.stop());

test('health ping is bounded: a slow probe times out, and the pool still answers afterwards', async () => {
  // A 1 ms budget on SELECT 1 raced a fast DB and sometimes passed (flaky);
  // a 1 s sleep against a 100 ms budget always times out.
  await assert.rejects(db.ping({ timeoutMs: 100, probe: 'SELECT pg_sleep(1)' }), /timeout/i);
  assert.ok((await db.ping({ timeoutMs: 5000 })) >= 0);
});

test('bootstrap sessions get lock and statement timeouts', async () => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    // SET LOCAL-like: inside a transaction we roll back, so the pool connection is unchanged.
    await client.query(SESSION_LIMITS_SQL);
    assert.equal((await client.query('SHOW lock_timeout')).rows[0].lock_timeout, '30s');
    assert.equal((await client.query('SHOW statement_timeout')).rows[0].statement_timeout, '2min');
  } finally {
    await client.query('ROLLBACK');
    client.release();
  }
});

test('checksum drift: a warning normally, an error in strict (deploy) mode', async () => {
  const { rows } = await h.db.query("SELECT checksum FROM schema_migrations WHERE filename = '001_rbac.sql'");
  const real = rows[0].checksum;
  await h.db.query("UPDATE schema_migrations SET checksum = repeat('0', 64) WHERE filename = '001_rbac.sql'");
  try {
    const logs = [];
    await migrate({ pool: db.pool, log: (m) => logs.push(m) });
    assert.ok(logs.some((m) => /001_rbac\.sql changed after it was applied/.test(m)));
    await assert.rejects(migrate({ pool: db.pool, log: () => {}, strict: true }), /Refusing to migrate: 001_rbac\.sql/);
  } finally {
    await h.db.query("UPDATE schema_migrations SET checksum = $1 WHERE filename = '001_rbac.sql'", [real]);
  }
});
