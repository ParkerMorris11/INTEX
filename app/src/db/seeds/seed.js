/**
 * seed.js — loads reference data + demo data into a migrated database.
 *
 * Usage:
 *   node src/db/seeds/seed.js          (refuses in production unless --yes)
 *   node src/db/seeds/seed.js --yes    (confirm seeding a production database)
 *
 * Why seeding is separate from migrate.js: B02 says the seed is loaded ONCE,
 * on purpose, never on every deploy. Even so, every insert in the .sql files
 * skips rows that already exist, so an accidental second run changes nothing
 * and never overwrites edits staff have made.
 *
 * Both .sql files run inside ONE transaction: either all the seed data lands
 * or none of it does.
 *
 * Demo password: the five demo logins share SEED_DEMO_PASSWORD (default
 * 'ChangeMe!2026', the password given to graders). We hash it here with bcrypt
 * and hand the hash to the SQL through a transaction-local setting
 * (srca.demo_password_hash), so the plain password never appears in SQL.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const SEED_FILES = ['01_reference.sql', '02_demo_data.sql'];
const BCRYPT_ROUNDS = 12;

/** Same connection rule as migrate.js: SEED/MIGRATE URL if given, else the shared pool. */
function getPool() {
  const url = process.env.SEED_DATABASE_URL || process.env.MIGRATE_DATABASE_URL;
  if (url) {
    const { Pool } = require('pg');
    const ssl = process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined;
    return new Pool({ connectionString: url, ssl });
  }
  return require('../../config/db').pool;
}

/**
 * Hash the demo password. Prefers the native 'bcrypt' package (the app's
 * login code uses it too); falls back to 'bcryptjs'. If neither is installed
 * we return null and the SQL uses its pre-computed hash of 'ChangeMe!2026'.
 */
async function hashDemoPassword(password) {
  for (const lib of ['bcrypt', 'bcryptjs']) {
    try {
      return await require(lib).hash(password, BCRYPT_ROUNDS);
    } catch (err) {
      if (err.code !== 'MODULE_NOT_FOUND') throw err;
    }
  }
  console.warn('bcrypt not installed: using the pre-computed hash in 02_demo_data.sql.');
  return null;
}

async function seed({ pool, log = console.log } = {}) {
  const password = process.env.SEED_DEMO_PASSWORD || 'ChangeMe!2026';
  const hash = await hashDemoPassword(password);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (hash) {
      // third argument TRUE = only for this transaction
      await client.query("SELECT set_config('srca.demo_password_hash', $1, TRUE)", [hash]);
    }
    for (const file of SEED_FILES) {
      log(`seeding ${file} ...`);
      await client.query(fs.readFileSync(path.join(__dirname, file), 'utf8'));
    }
    await client.query('COMMIT');

    // Quick proof the baseline numbers came out right.
    const { rows } = await client.query('SELECT * FROM public_impact_stats');
    log('Public stats now:', rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--yes')) {
    console.error('Refusing to seed a production database without --yes.');
    process.exit(1);
  }
  const pool = getPool();
  seed({ pool })
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed and was rolled back:', err.message);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { seed };
