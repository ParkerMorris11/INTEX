/**
 * migrate.js — applies the numbered .sql files in src/db/migrations, in order.
 *
 * Usage:
 *   node src/db/migrate.js            apply any migrations not yet applied
 *   node src/db/migrate.js --status   list applied / pending migrations (read-only)
 *
 * How it stays safe to run repeatedly (via npm run db:bootstrap outside EB):
 *   1. It records each applied file in the schema_migrations table, so a file
 *      only ever runs ONCE. Running the script again is a no-op (idempotent).
 *   2. Each file runs inside its own transaction: if any statement fails, the
 *      whole file is rolled back and nothing half-applied is left behind.
 *   3. It takes a Postgres advisory lock first, so two concurrent runs wait
 *      instead of applying twice.
 *   4. It stores a checksum of each file and validates all already-applied
 *      checksums BEFORE applying any pending migration. In strict mode, any
 *      checksum drift aborts before any writes — the fix is a NEW numbered
 *      file, never an edit to an old one.
 *   5. It never runs the seed. Seeding is a separate, deliberate step
 *      (node src/db/seeds/seed.js).
 *
 * Connection (command line): the master login when DB_SECRET_ARN (AWS) or
 * BOOTSTRAP_DATABASE_URL / MIGRATE_DATABASE_URL is set, otherwise the shared
 * pool from src/config/db. In AWS, operators run bootstrap.js outside EB;
 * the EB predeploy hook runs preflight.js as srca_app (read-only).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
// Any fixed number works; it just has to be the same for every instance.
const ADVISORY_LOCK_KEY = 4030402;

/** The master connection if one is configured, otherwise the shared pool. */
async function getPool() {
  const master = await require('../config/loadSecrets').masterConfig();
  if (master) {
    const { Pool } = require('pg');
    return new Pool(master);
  }
  // Shared contract: src/config/db exports { query, pool }.
  return require('../config/db').pool;
}

/** The .sql files, sorted by name (001_..., 002_..., ...). */
function listMigrationFiles(dir = MIGRATIONS_DIR) {
  return fs
    .readdirSync(dir)
    .filter((f) => /^\d{3}_.+\.sql$/.test(f))
    .sort();
}

function checksum(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/**
 * Apply all pending migrations. Exported so tests or server start-up code can
 * call it directly; returns the list of filenames it applied.
 *
 * @param {object}  opts
 * @param {boolean} [opts.statusOnly=false] true = read-only status (never creates schema_migrations)
 * @param {boolean} [opts.strict=false]     true = an applied migration whose file changed is an
 *   error, checked across all files BEFORE any pending migration writes.
 * @param {string}  [opts.migrationsDir]    override migration directory (used by tests)
 */
async function migrate({ pool, log = console.log, statusOnly = false, strict = false, migrationsDir = MIGRATIONS_DIR } = {}) {
  const client = await pool.connect();
  const applied = [];
  let locked = false;
  try {
    let done = new Map();

    if (statusOnly) {
      // Read-only: never create schema_migrations on an empty database.
      const { rows: existsRows } = await client.query(
        "SELECT to_regclass('schema_migrations') IS NOT NULL AS exists"
      );
      if (existsRows[0] && existsRows[0].exists) {
        const { rows } = await client.query('SELECT filename, checksum FROM schema_migrations');
        done = new Map(rows.map((r) => [r.filename, r.checksum]));
      }
    } else {
      // Wait for any other process that is migrating right now.
      await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);
      locked = true;

      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          filename    VARCHAR(255) PRIMARY KEY,
          checksum    CHAR(64) NOT NULL,
          applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`);

      const { rows } = await client.query('SELECT filename, checksum FROM schema_migrations');
      done = new Map(rows.map((r) => [r.filename, r.checksum]));
    }

    const entries = listMigrationFiles(migrationsDir).map((file) => {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      return { file, sql, sum: checksum(sql) };
    });

    // Pass 1: validate ALL already-applied checksums BEFORE any pending writes.
    const drifted = [];
    for (const { file, sum } of entries) {
      if (done.has(file) && done.get(file) !== sum) {
        drifted.push(file);
      }
    }
    if (drifted.length > 0) {
      if (strict && !statusOnly) {
        const list = drifted.join(', ');
        throw new Error(
          `Refusing to migrate: ${list} changed after it was applied (checksum drift). Add a new migration instead of editing it.`
        );
      }
      for (const file of drifted) {
        log(`WARNING: ${file} changed after it was applied (checksum drift). Add a new migration instead of editing it.`);
      }
    }

    // Pass 2: report status or apply pending migrations in order.
    for (const { file, sql, sum } of entries) {
      if (done.has(file)) {
        if (statusOnly) log(`applied  ${file}`);
        continue;
      }

      if (statusOnly) {
        log(`pending  ${file}`);
        continue;
      }

      log(`applying ${file} ...`);
      try {
        await client.query('BEGIN');
        await client.query(sql); // a file may hold many statements (simple query protocol)
        await client.query('INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)', [file, sum]);
        await client.query('COMMIT');
        applied.push(file);
      } catch (err) {
        await client.query('ROLLBACK');
        err.message = `Migration ${file} failed and was rolled back: ${err.message}`;
        throw err;
      }
    }

    if (!statusOnly) {
      log(applied.length ? `Done. Applied ${applied.length} migration(s).` : 'Database is up to date.');
    }
    return applied;
  } finally {
    if (locked) {
      await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]).catch(() => {});
    }
    client.release();
  }
}

// Run from the command line (npm run db:migrate).
if (require.main === module) {
  const statusOnly = process.argv.includes('--status');
  getPool()
    // In production a changed, already-applied migration is an error.
    .then((pool) => migrate({ pool, statusOnly, strict: process.env.NODE_ENV === 'production' }).finally(() => pool.end()))
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}

module.exports = { migrate, listMigrationFiles, checksum, MIGRATIONS_DIR };
