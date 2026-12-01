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
 * In AWS the seed runs as part of npm run db:bootstrap (src/db/bootstrap.js).
 *
 * Demo password: the five demo logins share SEED_PASSWORD (alias
 * SEED_DEMO_PASSWORD). There is no
 * default in code any more (the repo is public): in production seeding refuses
 * to run without it; locally a random one is generated and printed once. We
 * hash it with bcrypt and hand the hash to the SQL through a transaction-local
 * setting (srca.demo_password_hash), so the plain password never appears in SQL.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const SEED_FILES = ['01_reference.sql', '02_demo_data.sql'];
const BCRYPT_ROUNDS = 12;

/** SEED_DATABASE_URL, else the master connection (as migrate.js), else the shared pool. */
async function getPool() {
  const { masterConfig } = require('../../config/loadSecrets');
  const url = process.env.SEED_DATABASE_URL;
  const config = url
    ? { connectionString: url, ssl: require('../../config/ssl').buildSslConfig() }
    : await masterConfig();
  if (config) {
    const { Pool } = require('pg');
    return new Pool(config);
  }
  return require('../../config/db').pool;
}

/**
 * Hash the demo password. Prefers the native 'bcrypt' package (the app's
 * login code uses it too); falls back to 'bcryptjs'. If neither is installed
 * we stop: silently falling back to the SQL file's pre-computed hash would give
 * every demo account the old, publicly known password.
 */
async function hashDemoPassword(password) {
  for (const lib of ['bcrypt', 'bcryptjs']) {
    try {
      return await require(lib).hash(password, BCRYPT_ROUNDS);
    } catch (err) {
      if (err.code !== 'MODULE_NOT_FOUND') throw err;
    }
  }
  throw new Error('bcrypt is not installed; run npm install before seeding.');
}

/** SEED_PASSWORD (or SEED_DEMO_PASSWORD), or outside production a random one shown once. */
function demoPassword({ log = console.log } = {}) {
  const fromEnv = process.env.SEED_PASSWORD || process.env.SEED_DEMO_PASSWORD;
  if (fromEnv) {
    if (fromEnv.length < 12) throw new Error('SEED_PASSWORD must be at least 12 characters.');
    return fromEnv;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Set SEED_PASSWORD (12+ characters, from the team password manager) before seeding production.');
  }
  const generated = `Dev-${require('crypto').randomBytes(9).toString('base64url')}`;
  if (process.env.NODE_ENV !== 'test') {
    log(`SEED_PASSWORD not set: new demo users get this local-only password: ${generated}`);
  }
  return generated;
}

/**
 * @param {object}  opts
 * @param {boolean} [opts.applySeedAccounts=true]  false = leave the five seed
 *   logins' passwords and roles alone (bootstrap passes false when SEED_PASSWORD
 *   has not changed). The SQL only creates/restores them when it gets a hash.
 */
async function seed({ pool, log = console.log, password, applySeedAccounts = true } = {}) {
  const hash = applySeedAccounts ? await hashDemoPassword(password || demoPassword({ log })) : null;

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
  let pool;
  getPool()
    .then((p) => {
      pool = p;
      return seed({ pool });
    })
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed and was rolled back:', err.message);
      (pool ? pool.end() : Promise.resolve()).finally(() => process.exit(1));
    });
}

module.exports = { seed, demoPassword };
