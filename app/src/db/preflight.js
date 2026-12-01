'use strict';

/**
 * preflight.js — the Elastic Beanstalk predeploy check (npm run db:preflight).
 *
 * Runs as the APP role (srca_app, password from APP_SECRET_ARN). It never needs
 * the RDS master secret, so the web instance's role doesn't have to read it.
 *   1. signs in the way the app will (verified TLS, srca_app): a wrong secret,
 *      DB_APP_PASSWORD rotated without a bootstrap, or a security-group problem
 *      fails the deploy instead of the new version;
 *   2. fails if a migration in this bundle is not applied yet, so a version
 *      whose schema is ahead of the database never goes live.
 * Applying migrations, grants and seed logins is npm run db:bootstrap, as the
 * master, from outside the web instance (README, "Deploy to AWS").
 */
const path = require('path');
const { listMigrationFiles } = require('./migrate');

const RUN_BOOTSTRAP = 'Run npm run db:bootstrap with the master secret (outside the web instance, see README), then deploy again.';

/** Migration files in this bundle that the database has not applied. */
async function pendingMigrations(query, files = listMigrationFiles()) {
  let rows;
  try {
    ({ rows } = await query('SELECT applied_migrations() AS filename'));
  } catch (err) {
    // 42883: function missing (012 not applied); 42501: no EXECUTE grant yet.
    if (err.code === '42883' || err.code === '42501') {
      throw new Error(`The app role cannot read migration status yet (${err.code}). ${RUN_BOOTSTRAP}`);
    }
    throw err;
  }
  const applied = new Set(rows.map((r) => r.filename));
  return files.filter((f) => !applied.has(f));
}

async function preflight({ log = console.log } = {}) {
  const loaded = await require('../config/loadSecrets').loadSecrets();
  if (!loaded.length && process.env.NODE_ENV === 'production') {
    throw new Error('No APP_SECRET_ARN / DB_HOST settings found; refusing to check an unknown database.');
  }
  const db = require('../config/db');
  try {
    const who = await db.verifyConnection({ attempts: 3, log });
    const pending = await pendingMigrations((sql) => db.query(sql));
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

module.exports = { preflight, pendingMigrations };
