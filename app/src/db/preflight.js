'use strict';

/**
 * preflight.js — the Elastic Beanstalk predeploy check (npm run db:preflight).
 *
 * Runs as the APP role (srca_app, password from APP_SECRET_ARN). It never needs
 * the RDS master secret, so the web instance's role doesn't have to read it.
 *   1. signs in the way the app will (verified TLS, srca_app): a wrong secret,
 *      DB_APP_PASSWORD rotated without a bootstrap, or a security-group problem
 *      fails the deploy instead of the new version;
 *   2. fails if a migration in this bundle is not applied yet, or was applied
 *      with different contents (checksum), so a version whose schema is ahead
 *      of the database never goes live.
 * Every query is time-bounded, so a stuck lock or network fails the deploy fast.
 * Applying migrations, grants and seed logins is npm run db:bootstrap, as the
 * master, from outside the web instance (README, "Deploy to AWS").
 */
const fs = require('fs');
const path = require('path');
const { listMigrationFiles, checksum, MIGRATIONS_DIR } = require('./migrate');

const QUERY_TIMEOUT_MS = 15000;

const RUN_BOOTSTRAP = 'Run npm run db:bootstrap with the master secret (outside the web instance, see README), then deploy again.';

/** This bundle's migrations: [{ file, sum }]. */
function bundleMigrations() {
  return listMigrationFiles().map((file) => ({ file, sum: checksum(fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')) }));
}

/**
 * Compare the bundle with the database. `query(sql)` runs as the app role.
 * Returns { pending: [files not applied], changed: [files applied with other contents] }.
 */
async function migrationDrift(query, bundle = bundleMigrations()) {
  let rows;
  try {
    ({ rows } = await query('SELECT filename, checksum FROM applied_migrations()'));
  } catch (err) {
    // 42883: function missing (012 not applied); 42501: no EXECUTE grant yet.
    if (err.code === '42883' || err.code === '42501') {
      throw new Error(`The app role cannot read migration status yet (${err.code}). ${RUN_BOOTSTRAP}`);
    }
    throw err;
  }
  const applied = new Map(rows.map((r) => [r.filename, r.checksum]));
  return {
    pending: bundle.filter((m) => !applied.has(m.file)).map((m) => m.file),
    changed: bundle.filter((m) => applied.has(m.file) && applied.get(m.file) !== m.sum).map((m) => m.file),
  };
}

async function preflight({ log = console.log } = {}) {
  const loaded = await require('../config/loadSecrets').loadSecrets();
  if (!loaded.length && process.env.NODE_ENV === 'production') {
    throw new Error('No APP_SECRET_ARN / DB_HOST settings found; refusing to check an unknown database.');
  }
  const db = require('../config/db');
  try {
    const query = (text) => db.query({ text, query_timeout: QUERY_TIMEOUT_MS });
    const who = (await query('SELECT current_user AS db_user, current_database() AS db_name')).rows[0];
    log(`[preflight] connected to ${who.db_name} as ${who.db_user}`);
    const { pending, changed } = await migrationDrift(query);
    if (changed.length) {
      throw new Error(`Applied migration(s) changed since they ran: ${changed.join(', ')}. Add a new migration instead of editing one.`);
    }
    if (pending.length) {
      throw new Error(`${pending.length} migration(s) not applied: ${pending.join(', ')}. ${RUN_BOOTSTRAP}`);
    }
    log(`[preflight] ${who.db_user}: schema up to date (${listMigrationFiles().length} migrations).`);
  } finally {
    await db.pool.end().catch(() => {});
  }
}

if (require.main === module) {
  try {
    require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
  } catch (err) {
    /* dotenv not installed: use the real environment */
  }
  preflight()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[preflight] failed:', err.message);
      process.exit(1);
    });
}

module.exports = { preflight, migrationDrift, bundleMigrations };
