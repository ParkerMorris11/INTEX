'use strict';

/**
 * AWS-09 migration safety tests:
 *  - db:status (`statusOnly: true`) is strictly read-only and never creates
 *    schema_migrations on an empty schema.
 *  - strict mode validates ALL already-applied checksums BEFORE applying any
 *    pending migration (even when a pending migration sorts earlier).
 *  - statusOnly with drift warns and does not throw even under strict: true.
 *  - non-strict mode with drift warns and still applies pending migrations.
 *  - docs/is402/roles_grants.sql smoke test for idempotency and production parity.
 */
const h = require('./helpers'); // must be first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { migrate, checksum } = require('../src/db/migrate');

const createdSchemas = [];
let tmpDir;

before(async () => {
  await h.start();
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'srca-mig-safety-'));
  fs.writeFileSync(path.join(tmpDir, '001_first.sql'), 'CREATE TABLE t1 (id int);');
  fs.writeFileSync(path.join(tmpDir, '002_second.sql'), 'CREATE TABLE t2 (id int);');
});

after(async () => {
  for (const s of createdSchemas) {
    await h.db.query(`DROP SCHEMA IF EXISTS ${s} CASCADE`).catch(() => {});
  }
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  await h.stop();
});

async function freshSchema() {
  const schema = `mig_safety_${crypto.randomBytes(4).toString('hex')}`;
  await h.db.query(`CREATE SCHEMA ${schema}`);
  createdSchemas.push(schema);
  return schema;
}

/** Pool-like wrapper that pins a single real PG client to an isolated schema. */
function scopedPool(client, schema) {
  return {
    async connect() {
      await client.query(`SET search_path TO ${schema}`);
      return {
        query: (...args) => client.query(...args),
        release: () => {},
      };
    },
  };
}

test('db:status (statusOnly) does not create schema_migrations on an empty schema', async () => {
  const schema = await freshSchema();
  const client = await h.db.pool.connect();
  const lines = [];
  try {
    const applied = await migrate({
      pool: scopedPool(client, schema),
      statusOnly: true,
      migrationsDir: tmpDir,
      log: (m) => lines.push(m),
    });

    assert.deepEqual(applied, []);
    assert.deepEqual(lines, ['pending  001_first.sql', 'pending  002_second.sql']);

    const { rows } = await client.query(
      'SELECT to_regclass($1) AS tbl',
      [`${schema}.schema_migrations`]
    );
    assert.equal(rows[0].tbl, null, 'schema_migrations must not be created by statusOnly');
  } finally {
    await client.query('SET search_path TO public').catch(() => {});
    client.release();
  }
});

test('strict mode aborts on checksum drift BEFORE applying any earlier pending migration', async () => {
  const schema = await freshSchema();
  const client = await h.db.pool.connect();
  try {
    await client.query(`SET search_path TO ${schema}`);
    await client.query(`
      CREATE TABLE schema_migrations (
        filename   VARCHAR(255) PRIMARY KEY,
        checksum   CHAR(64) NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
    // 002_second.sql is already applied with a stale checksum; 001_first.sql is pending.
    await client.query(
      'INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)',
      ['002_second.sql', checksum('-- original content before edit')]
    );

    await assert.rejects(
      migrate({
        pool: scopedPool(client, schema),
        strict: true,
        migrationsDir: tmpDir,
        log: () => {},
      }),
      /Refusing to migrate: 002_second\.sql changed after it was applied \(checksum drift\)/
    );

    // 001_first.sql must NOT have been applied before the drift error.
    const { rows: tblRows } = await client.query(
      'SELECT to_regclass($1) AS tbl',
      [`${schema}.t1`]
    );
    assert.equal(tblRows[0].tbl, null, 'pending migration 001_first.sql must not run when 002 has drift');

    const { rows: ledgerRows } = await client.query('SELECT filename FROM schema_migrations');
    assert.deepEqual(ledgerRows.map((r) => r.filename), ['002_second.sql']);
  } finally {
    await client.query('SET search_path TO public').catch(() => {});
    client.release();
  }
});

test('statusOnly with drift warns without throwing (even under strict) and non-strict applies pending', async () => {
  const schema = await freshSchema();
  const client = await h.db.pool.connect();
  try {
    await client.query(`SET search_path TO ${schema}`);
    await client.query(`
      CREATE TABLE schema_migrations (
        filename   VARCHAR(255) PRIMARY KEY,
        checksum   CHAR(64) NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
    await client.query(
      'INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)',
      ['002_second.sql', checksum('-- original content before edit')]
    );

    const statusLines = [];
    const statusResult = await migrate({
      pool: scopedPool(client, schema),
      statusOnly: true,
      strict: true,
      migrationsDir: tmpDir,
      log: (m) => statusLines.push(m),
    });
    assert.deepEqual(statusResult, []);
    assert.ok(statusLines.some((l) => l.includes('WARNING: 002_second.sql changed')));
    assert.ok(statusLines.includes('pending  001_first.sql'));
    assert.ok(statusLines.includes('applied  002_second.sql'));

    const nonStrictLines = [];
    const applied = await migrate({
      pool: scopedPool(client, schema),
      strict: false,
      migrationsDir: tmpDir,
      log: (m) => nonStrictLines.push(m),
    });
    assert.ok(nonStrictLines.some((l) => l.includes('WARNING: 002_second.sql changed')));
    assert.deepEqual(applied, ['001_first.sql']);
  } finally {
    await client.query('SET search_path TO public').catch(() => {});
    client.release();
  }
});

test('docs/is402/roles_grants.sql doc smoke test: idempotent, transactional, no placeholder password', () => {
  const sql = fs.readFileSync(
    path.join(__dirname, '..', '..', 'docs', 'is402', 'roles_grants.sql'),
    'utf8'
  );
  assert.match(sql, /^BEGIN;/m);
  assert.match(sql, /^COMMIT;/m);
  assert.match(sql, /IF NOT EXISTS\s*\(\s*SELECT 1 FROM pg_roles WHERE rolname = 'srca_app'\s*\)/i);
  assert.match(sql, /CREATE ROLE srca_app\s+NOLOGIN/i);
  assert.doesNotMatch(sql, /PASSWORD '<APP_PASS>'/i);
  assert.doesNotMatch(sql, /\bNOINHERIT\b/i);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.applied_migrations\(\) TO srca_app/i);
  assert.match(sql, /REVOKE ALL ON SCHEMA srca_ops FROM PUBLIC, srca_app/i);
  assert.match(sql, /REVOKE ALL ON TABLE public\.schema_migrations FROM srca_app/i);
  assert.match(sql, /REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public\.audit_logs FROM srca_app/i);
  assert.match(sql, /REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM srca_app/i);
  assert.match(sql, /ILLUSTRATIVE ONLY.*srca_migrator/i);
});
