'use strict';

/**
 * loadSecrets.js — copies DB and app secrets from AWS Secrets Manager into
 * process.env BEFORE env.js / db.js are required.
 *
 * Why: IS 404 requires that no password appears in Elastic Beanstalk
 * environment properties (the saved configuration goes into the handoff PDF).
 * EB holds only secret ARNs; the instance role may read exactly those ARNs.
 *
 *   DB_SECRET_ARN       runtime DB login (srca_app). JSON keys: host, port,
 *                       dbname, username, password. Works with the secret RDS
 *                       creates for "Manage master credentials" too.
 *   MIGRATE_SECRET_ARN  DDL login (srca_migrator), used by migrate/seed only.
 *   APP_SECRET_ARN      optional: SESSION_SECRET, TOTP_ENCRYPTION_KEY. These
 *                       keys may also live in the DB_SECRET_ARN secret.
 *
 * The RDS-managed master secret holds only username + password, so host,
 * database and port come from DB_HOST / DB_NAME / DB_PORT (defaults: the
 * srca-db endpoint in ap-southeast-2, "srca", 5432), and TLS is switched on.
 *
 * RDS rotates a managed secret (every 7 days by default). db.js therefore asks
 * getDbPassword() for the password on every NEW connection; it re-reads the
 * secret at most every 10 minutes, so new connections pick up a rotated
 * password without a restart.
 *
 * Local dev and tests: none of the ARNs are set, so this is an instant no-op
 * and .env keeps working. Values already set in the environment are never
 * overwritten (so EB native "environment secrets" or a local override win).
 */

const ENV_KEYS_FROM_DB_SECRET = {
  PGHOST: ['host'],
  PGPORT: ['port'],
  PGDATABASE: ['dbname', 'database'],
  PGUSER: ['username', 'user'],
  PGPASSWORD: ['password'],
};
const ENV_KEYS_FROM_APP_SECRET = {
  SESSION_SECRET: ['SESSION_SECRET', 'session_secret'],
  TOTP_ENCRYPTION_KEY: ['TOTP_ENCRYPTION_KEY', 'totp_encryption_key'],
};

function pick(data, names) {
  for (const n of names) {
    if (data[n] !== undefined && data[n] !== null && data[n] !== '') return String(data[n]);
  }
  return undefined;
}

function defaultClientFactory(region) {
  // Required lazily so local dev never needs the SDK loaded.
  const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
  const client = new SecretsManagerClient({ region });
  return {
    async getJson(secretId) {
      const resp = await client.send(new GetSecretValueCommand({ SecretId: secretId }));
      const raw = resp.SecretString || (resp.SecretBinary ? Buffer.from(resp.SecretBinary).toString('utf8') : '');
      if (!raw) throw new Error(`Secret ${secretId} is empty`);
      try {
        return JSON.parse(raw);
      } catch (err) {
        // Never echo the secret text itself in the error.
        throw new Error(`Secret ${secretId} is not valid JSON`);
      }
    },
  };
}

/**
 * @param {object}  [opts]
 * @param {'app'|'migrate'} [opts.mode]  'migrate' prefers MIGRATE_SECRET_ARN.
 * @param {object}  [opts.env]           defaults to process.env (tests pass a copy)
 * @param {function} [opts.clientFactory] (region) => { getJson(arn) } (tests mock this)
 * @returns {Promise<string[]>} names of the variables that were set (never values)
 */
const DEFAULT_DB_HOST = 'srca-db.cjm8cok4k7jn.ap-southeast-2.rds.amazonaws.com';
const DEFAULT_DB_NAME = 'srca';
const PASSWORD_TTL_MS = 10 * 60 * 1000;

let activeArn = null;
let activeFactory = defaultClientFactory;
let activeRegion = 'ap-southeast-2';
let cachedPassword = null;
let cachedAt = 0;

/**
 * Current DB password for a new pool connection. Uses the value loaded at
 * boot until it is 10 minutes old, then re-reads the secret (rotation). If the
 * re-read fails, the last known password is used and the error is logged.
 */
async function getDbPassword({ now = Date.now() } = {}) {
  if (!activeArn) return process.env.PGPASSWORD;
  if (cachedPassword && now - cachedAt < PASSWORD_TTL_MS) return cachedPassword;
  try {
    const data = await activeFactory(activeRegion).getJson(activeArn);
    const pw = pick(data, ENV_KEYS_FROM_DB_SECRET.PGPASSWORD);
    if (pw) {
      cachedPassword = pw;
      cachedAt = now;
    }
  } catch (err) {
    console.error('[secrets] could not refresh the DB password, using the last one:', err.message);
  }
  return cachedPassword;
}

async function loadSecrets({ mode = 'app', env = process.env, clientFactory = defaultClientFactory } = {}) {
  const dbArn = mode === 'migrate' ? env.MIGRATE_SECRET_ARN || env.DB_SECRET_ARN : env.DB_SECRET_ARN;
  const appArn = env.APP_SECRET_ARN;
  if (!dbArn && !appArn) return [];

  const client = clientFactory(env.AWS_REGION || 'ap-southeast-2');
  const setNames = [];
  const fill = (data, map) => {
    for (const [key, names] of Object.entries(map)) {
      const val = pick(data, names);
      if (val !== undefined && !env[key]) {
        env[key] = val;
        setNames.push(key);
      }
    }
  };

  if (dbArn) {
    const data = await client.getJson(dbArn);
    fill(data, ENV_KEYS_FROM_DB_SECRET);
    fill(data, ENV_KEYS_FROM_APP_SECRET);
  }
  if (appArn && appArn !== dbArn) {
    fill(await client.getJson(appArn), ENV_KEYS_FROM_APP_SECRET);
  }

  // A DATABASE_URL would win over the PG* values in db.js; with secrets in use
  // it must not be set, or the app would silently ignore the secret.
  if (dbArn && env.DATABASE_URL) {
    throw new Error('DB_SECRET_ARN and DATABASE_URL are both set. Remove DATABASE_URL so the Secrets Manager login is used.');
  }
  if (dbArn && !env.PGPASSWORD) {
    throw new Error(`Secret ${dbArn} has no "password" key.`);
  }
  if (dbArn) {
    // Host/db/port aren't in an RDS-managed secret: take them from plain env.
    const defaults = {
      PGHOST: env.DB_HOST || DEFAULT_DB_HOST,
      PGDATABASE: env.DB_NAME || DEFAULT_DB_NAME,
      PGPORT: env.DB_PORT || '5432',
      PGSSL: 'true', // RDS only over TLS
    };
    for (const [k, v] of Object.entries(defaults)) {
      if (!env[k]) {
        env[k] = v;
        setNames.push(k);
      }
    }
    if (env === process.env) {
      activeArn = dbArn;
      activeFactory = clientFactory;
      activeRegion = env.AWS_REGION || 'ap-southeast-2';
      cachedPassword = env.PGPASSWORD;
      cachedAt = Date.now();
    }
  }
  return setNames;
}

/** Test hook: point getDbPassword at a fake secret store. */
function _setActiveSecret({ arn, factory, password, at = Date.now() }) {
  activeArn = arn;
  activeFactory = factory;
  cachedPassword = password;
  cachedAt = at;
}

module.exports = { loadSecrets, getDbPassword, DEFAULT_DB_HOST, _setActiveSecret };
