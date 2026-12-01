'use strict';

/**
 * bootstrap.js — makes a database ready for the app (npm run db:bootstrap).
 *
 * Runs as the RDS MASTER user, OUTSIDE the web instance (README, "Deploy to
 * AWS"): the instance role may not read the master secret, and the EB predeploy
 * hook only runs the app-role check in preflight.js. Run it before deploying a
 * version with new migrations or after rotating DB_APP_PASSWORD / SEED_PASSWORD.
 * Safe to run again and again; it never drops data.
 *
 *   1. applies pending migrations (migrate.js: schema_migrations + checksums)
 *   2. creates the app role (srca_app), or sets its password when
 *      DB_APP_PASSWORD changed (sent as a SCRAM verifier, never plain text),
 *      then signs in as it to prove the app will be able to
 *   3. re-applies least-privilege grants (docs/is402/roles_grants.sql)
 *   4. if SEED_PASSWORD CHANGED since the last run: sets the five seed staff
 *      accounts to it, clears their lockouts and restores their roles
 *   5. loads reference + demo data (existing rows are left alone)
 *
 * "Changed" is decided by a bcrypt fingerprint of the last applied value in
 * srca_ops.bootstrap_state (a schema the app role cannot even see). So an
 * ordinary redeploy leaves a staff member's own new password, a lockout and a
 * revoked role alone; rotating SEED_PASSWORD in the secret resets them.
 *
 * Settings: see src/config/loadSecrets.js. Secret values are never printed.
 */
const crypto = require('crypto');
const path = require('path');
const bcrypt = require('bcrypt');
const { Pool, Client } = require('pg');

const { masterConfig, readAppSecret } = require('../config/loadSecrets');
const { migrate } = require('./migrate');
const { seed } = require('./seeds/seed');
const { scramVerifier } = require('./scram');

// Any fixed number; must differ from migrate.js's lock, which we call while holding this one.
const BOOTSTRAP_LOCK_KEY = 4030403;
const BCRYPT_ROUNDS = 12;
const SEED_STATE_KEY = 'seed_password';
const NEON_PLAINTEXT_ONLY = /only supports being given plaintext passwords/i;
const SESSION_LIMITS_SQL = "SET lock_timeout = '30s'; SET statement_timeout = '120s'";

// The five accounts created by seeds/02_demo_data.sql. Only these are touched.
const SEED_ACCOUNTS = [
  ['admin@srca.life', 'Demo Admin'],
  ['editor@srca.life', 'Demo Editor'],
  ['viewer@srca.life', 'Demo Viewer'],
  ['field@srca.life', 'Demo Field Officer'],
  ['reviewer@srca.life', 'Demo Field Reviewer'],
];

/**
 * Fingerprints of the secrets bootstrap last applied (bcrypt, never the value).
 * Lives in its own schema, owned by the master user, with no grants: the app
 * role has no USAGE on it, and the IS 402 schema (public) is unchanged.
 */
async function stateStore(client) {
  await client.query('CREATE SCHEMA IF NOT EXISTS srca_ops');
  await client.query('REVOKE ALL ON SCHEMA srca_ops FROM PUBLIC');
  await client.query(
    `CREATE TABLE IF NOT EXISTS srca_ops.bootstrap_state (
       state_key   TEXT PRIMARY KEY,
       fingerprint TEXT NOT NULL,
       updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
     )`
  );
  return {
    /** true when `value` is what was last recorded under `key`. */
    async matches(key, value) {
      const { rows } = await client.query('SELECT fingerprint FROM srca_ops.bootstrap_state WHERE state_key = $1', [key]);
      return Boolean(rows[0]) && bcrypt.compare(value, rows[0].fingerprint);
    },
    async record(key, value) {
      await client.query(
        `INSERT INTO srca_ops.bootstrap_state (state_key, fingerprint) VALUES ($1, $2)
         ON CONFLICT (state_key) DO UPDATE SET fingerprint = EXCLUDED.fingerprint, updated_at = NOW()`,
        [key, await bcrypt.hash(value, BCRYPT_ROUNDS)]
      );
    },
  };
}

async function inTransaction(client, fn) {
  await client.query('BEGIN');
  try {
    const result = await fn();
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  }
}

/**
 * CREATE ROLE if missing; ALTER ROLE only when DB_APP_PASSWORD changed since the
 * last run (bcrypt fingerprint in srca_ops.bootstrap_state) or `force` is set.
 * The password is sent as a client-side SCRAM-SHA-256 verifier, never as plain
 * text, and errors from this statement are reduced to the SQLSTATE so nothing
 * from it can reach a log.
 */
async function ensureAppRole(client, state, role, password, { force = false, log = console.log } = {}) {
  const stateKey = `app_role_password:${role}`;
  const { rowCount } = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [role]);
  if (rowCount && !force && (await state.matches(stateKey, password))) return 'unchanged';
  const verb = rowCount ? 'ALTER' : 'CREATE';
  // Role statements can't take $n parameters, so pg's own quoting is used.
  const setPassword = (value) =>
    client.query(`${verb} ROLE ${client.escapeIdentifier(role)} WITH LOGIN PASSWORD ${client.escapeLiteral(value)}`);
  try {
    await setPassword(scramVerifier(password));
  } catch (err) {
    // Neon (dev/test only) refuses pre-hashed passwords by design. RDS and
    // stock PostgreSQL accept them, so production always takes the path above.
    if (!NEON_PLAINTEXT_ONLY.test(String(err.message))) {
      throw new Error(`${verb} ROLE ${role} failed (SQLSTATE ${err.code || 'unknown'}).`);
    }
    log(`role ${role}: this server (Neon) only accepts plain-text passwords; sent over TLS instead of a SCRAM verifier.`);
    try {
      await setPassword(password);
    } catch (err2) {
      throw new Error(`${verb} ROLE ${role} failed (SQLSTATE ${err2.code || 'unknown'}).`);
    }
  }
  await state.record(stateKey, password);
  return rowCount ? 'updated' : 'created';
}

/** Sign in as the app role, exactly as the app will. Throws a secret-free error. */
async function checkAppLogin(master, role, password) {
  let config;
  if (master.connectionString) {
    const url = new URL(master.connectionString);
    url.username = role;
    url.password = password;
    config = { connectionString: url.toString(), ssl: master.ssl };
  } else {
    config = { ...master, user: role, password };
  }
  const client = new Client({ ...config, connectionTimeoutMillis: 15000 });
  try {
    await client.connect();
    await client.query('SELECT 1');
  } catch (err) {
    const e = new Error(`The app role ${role} could not sign in (SQLSTATE ${err.code || 'unknown'}).`);
    e.code = err.code;
    throw e;
  } finally {
    await client.end().catch(() => {});
  }
}

/**
 * Least privilege (docs/is402/roles_grants.sql): data only, no schema changes,
 * audit log append-only, no TRUNCATE, no migration ledger, no srca_ops.
 */
async function applyGrants(client, role) {
  const who = client.escapeIdentifier(role);
  const { rows } = await client.query('SELECT current_database() AS db');
  await inTransaction(client, async () => {
    for (const sql of [
      `GRANT CONNECT ON DATABASE ${client.escapeIdentifier(rows[0].db)} TO ${who}`,
      'REVOKE CREATE ON SCHEMA public FROM PUBLIC',
      `REVOKE CREATE ON SCHEMA public FROM ${who}`,
      `GRANT USAGE ON SCHEMA public TO ${who}`,
      `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${who}`,
      `GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${who}`,
      `REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs FROM ${who}`,
      // No TRUNCATE anywhere (it skips row-level rules and empties a table at once).
      `REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM ${who}`,
      // The migration ledger belongs to the deploy step only.
      `REVOKE ALL ON TABLE schema_migrations FROM ${who}`,
      // ...but it may list the applied filenames (012), for the predeploy preflight.
      `GRANT EXECUTE ON FUNCTION public.applied_migrations() TO ${who}`,
      // Bootstrap bookkeeping (secret fingerprints) is out of reach entirely.
      `REVOKE ALL ON SCHEMA srca_ops FROM ${who}`,
      `REVOKE ALL ON ALL TABLES IN SCHEMA srca_ops FROM ${who}`,
      // Tables and sequences that later migrations create (as this same master user).
      `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${who}`,
      `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ${who}`,
    ]) {
      await client.query(sql);
    }
  });

  // A GRANT by a non-owner only warns, so check the result instead of trusting it.
  const check = await client.query(
    `SELECT has_schema_privilege($1, 'public', 'USAGE')       AS usage,
            has_schema_privilege($1, 'public', 'CREATE')      AS can_create,
            has_schema_privilege($1, 'srca_ops', 'USAGE')    AS ops_usage,
            has_table_privilege($1, 'users', 'SELECT')        AS read_users,
            has_table_privilege($1, 'session', 'INSERT')      AS write_session,
            has_table_privilege($1, 'audit_logs', 'UPDATE')   AS update_audit,
            has_table_privilege($1, 'audit_logs', 'DELETE')   AS delete_audit,
            has_table_privilege($1, 'schema_migrations', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') AS ledger_access,
            has_function_privilege($1, 'public.applied_migrations()', 'EXECUTE') AS ledger_names,
            (SELECT COUNT(*)::int FROM pg_tables t
              WHERE t.schemaname = 'public'
                AND has_table_privilege($1, format('%I.%I', t.schemaname, t.tablename), 'TRUNCATE')) AS truncatable`,
    [role]
  );
  const p = check.rows[0];
  if (!p.usage || !p.read_users || !p.write_session || p.can_create || p.ops_usage
      || p.update_audit || p.delete_audit || p.ledger_access || !p.ledger_names || p.truncatable !== 0) {
    throw new Error(`Grants for ${role} are not as expected: ${JSON.stringify(p)}`);
  }
}

/**
 * Rotation: each seed account's password becomes SEED_PASSWORD and its lockout
 * is cleared and its credential_version bumped, so every live session and
 * half-finished login of theirs ends (roles are restored by the seed SQL in
 * the same run). Only called
 * when SEED_PASSWORD differs from the last applied value.
 */
async function setSeedAccountPasswords(client, password) {
  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await inTransaction(client, async () => {
    for (const [email, fullName] of SEED_ACCOUNTS) {
      await client.query(
        `INSERT INTO users (email, full_name, password_hash) VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE
           SET password_hash = EXCLUDED.password_hash, failed_login_count = 0, locked_until = NULL,
               credential_version = users.credential_version + 1, password_changed_at = NOW()`,
        [email, fullName, hash]
      );
    }
  });
  return SEED_ACCOUNTS.length;
}

/**
 * @returns {Promise<{migrationsApplied:number, role:string, roleAction:'created'|'updated'|'unchanged',
 *                    seedUpdated:number, seedUnchanged:number}>}
 */
async function bootstrap({ env = process.env, clientFactory, log = console.log } = {}) {
  const master = await masterConfig({ env, clientFactory });
  if (!master) {
    throw new Error('No master connection. Set DB_SECRET_ARN (AWS) or BOOTSTRAP_DATABASE_URL (local).');
  }
  const secret = await readAppSecret({ env, clientFactory });
  const appPassword = secret.DB_APP_PASSWORD || env.DB_APP_PASSWORD;
  const seedPassword = secret.SEED_PASSWORD || env.SEED_PASSWORD || env.SEED_DEMO_PASSWORD;
  const role = env.DB_APP_USER || 'srca_app';

  if (!/^[a-z_][a-z0-9_]{0,62}$/.test(role)) throw new Error('DB_APP_USER must be a plain lower-case role name.');
  if (!appPassword) throw new Error('DB_APP_PASSWORD is missing (APP_SECRET_ARN key or environment).');
  if (!/^[\x20-\x7e]{12,}$/.test(String(appPassword))) {
    throw new Error('DB_APP_PASSWORD must be 12+ printable ASCII characters.');
  }
  if (seedPassword && String(seedPassword).length < 12) throw new Error('SEED_PASSWORD must be at least 12 characters.');
  if (!seedPassword && env.NODE_ENV === 'production') {
    throw new Error('SEED_PASSWORD is missing: production needs 12+ characters (APP_SECRET_ARN key).');
  }

  const pool = new Pool({ ...master, max: 4, connectionTimeoutMillis: 15000 });
  // Bound every wait: a stuck lock or statement fails the deploy with a clear
  // error instead of hanging it (statement_timeout also bounds pg_advisory_lock).
  pool.on('connect', (c) => {
    c.query(SESSION_LIMITS_SQL).catch(() => {});
  });
  let client;
  try {
    client = await pool.connect();
    // Two instances (or a deploy and a config change) take turns.
    await client.query('SELECT pg_advisory_lock($1)', [BOOTSTRAP_LOCK_KEY]);

    const who = await client.query('SELECT current_user AS u');
    if (who.rows[0].u === role) {
      throw new Error(`The master connection is signed in as ${role}. Bootstrap must run as the database master user.`);
    }

    const state = await stateStore(client);
    // strict: a changed, already-applied migration stops the deploy.
    const applied = await migrate({ pool, log, strict: true });
    let roleAction = await ensureAppRole(client, state, role, String(appPassword), { log });
    await applyGrants(client, role);
    // Prove the app will be able to sign in. If the fingerprint said "same" but
    // the role's password was changed by hand, set it once more and re-check.
    try {
      await checkAppLogin(master, role, String(appPassword));
    } catch (err) {
      if (roleAction !== 'unchanged' || err.code !== '28P01') throw err;
      roleAction = await ensureAppRole(client, state, role, String(appPassword), { force: true, log });
      await checkAppLogin(master, role, String(appPassword));
    }

    // Seed logins: only touched when SEED_PASSWORD changed (or on first run).
    let seedUpdated = 0;
    let applySeedAccounts = true; // local run without SEED_PASSWORD: brand-new accounts get a random password
    if (seedPassword) {
      applySeedAccounts = !(await state.matches(SEED_STATE_KEY, String(seedPassword)));
      if (applySeedAccounts) seedUpdated = await setSeedAccountPasswords(client, String(seedPassword));
    } else {
      log('SEED_PASSWORD not set: existing seed account passwords left as they are.');
    }
    await seed({
      pool,
      log,
      password: seedPassword ? String(seedPassword) : crypto.randomBytes(24).toString('base64url'),
      applySeedAccounts,
    });
    // Recorded only after the seed committed, so a failed run is retried in full next time.
    if (seedPassword && applySeedAccounts) await state.record(SEED_STATE_KEY, String(seedPassword));
    const seedResult = { updated: seedUpdated, unchanged: SEED_ACCOUNTS.length - seedUpdated };

    const summary = {
      migrationsApplied: applied.length,
      role,
      roleAction,
      seedUpdated: seedResult.updated,
      seedUnchanged: seedResult.unchanged,
    };
    log('--- bootstrap summary ---');
    log(`migrations applied: ${summary.migrationsApplied}`);
    log(`role ${summary.role}: ${summary.roleAction}`);
    log(`seed accounts: ${summary.seedUpdated ? `reset ${summary.seedUpdated} (SEED_PASSWORD changed)` : 'unchanged (SEED_PASSWORD same as last run)'}`);
    return summary;
  } finally {
    if (client) {
      await client.query('SELECT pg_advisory_unlock($1)', [BOOTSTRAP_LOCK_KEY]).catch(() => {});
      client.release();
    }
    await pool.end();
  }
}

if (require.main === module) {
  try {
    require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
  } catch (err) {
    /* dotenv not installed: use the real environment */
  }
  bootstrap()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[bootstrap] failed:', err.message);
      process.exit(1);
    });
}

module.exports = { bootstrap, SEED_ACCOUNTS, SESSION_LIMITS_SQL };
