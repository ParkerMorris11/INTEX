/**
 * migrate.js — applies the numbered .sql files in src/db/migrations, in order.
 *
 * Usage:
 *   node src/db/migrate.js            apply any migrations not yet applied
 *   node src/db/migrate.js --status   list applied / pending migrations
 *
 * How it stays safe to run on every deploy (Beanstalk predeploy hook):
 *   1. It records each applied file in the schema_migrations table, so a file
 *      only ever runs ONCE. Running the script again is a no-op (idempotent).
 *   2. Each file runs inside its own transaction: if any statement fails, the
 *      whole file is rolled back and nothing half-applied is left behind.
 *   3. It takes a Postgres advisory lock first, so if two instances deploy at
 *      the same moment, the second one waits instead of applying twice.
 *   4. It stores a checksum of each file. If someone edits a migration that
 *      already ran, we warn loudly — the fix is a NEW numbered file, never an
 *      edit to an old one.
 *   5. It never runs the seed. Seeding is a separate, deliberate step
 *      (node src/db/seeds/seed.js).
 *
 * Connection (command line): the master login when DB_SECRET_ARN (AWS) or
 * BOOTSTRAP_DATABASE_URL / MIGRATE_DATABASE_URL is set, otherwise the shared
 * pool from src/config/db. In AWS, deploys run this through bootstrap.js.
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
function listMigrationFiles() {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d{3}_.+\.sql$/.test(f))
    .sort();
}

function checksum(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/**
 * Apply all pending migrations. Exported so tests or server start-up code can
 * call it directly; returns the list of filenames it applied.
 */
/**
 * @param {object}  opts
 * @param {boolean} [opts.strict=false]  true (deploys: bootstrap.js) = an applied
 *   migration whose file changed is an error, not a warning; nothing is applied.
 */
async function migrate({ pool, log = console.log, statusOnly = false, strict = false } = {}) {
  const client = await pool.connect();
  const applied = [];
  try {
    // Wait for any other instance that is migrating right now.
    await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename    VARCHAR(255) PRIMARY KEY,
        checksum    CHAR(64) NOT NULL,
        applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);

    const { rows } = await client.query('SELECT filename, checksum FROM schema_migrations');
    const done = new Map(rows.map((r) => [r.filename, r.checksum]));

    for (const file of listMigrationFiles()) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      const sum = checksum(sql);

      if (done.has(file)) {
        if (done.get(file) !== sum) {
          const msg = `${file} changed after it was applied (checksum drift). Add a new migration instead of editing it.`;
          if (strict && !statusOnly) throw new Error(`Refusing to migrate: ${msg}`);
          log(`WARNING: ${msg}`);
        }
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
    await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]).catch(() => {});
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
