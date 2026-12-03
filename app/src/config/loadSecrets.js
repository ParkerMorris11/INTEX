'use strict';

/**
 * loadSecrets.js — reads AWS Secrets Manager BEFORE env.js / db.js are required.
 *
 * Why: IS 404 requires that no password appears in Elastic Beanstalk
 * environment properties (the saved configuration goes into the handoff PDF).
 * EB holds only secret ARNs; the instance role may read exactly those ARNs.
 *
 * Two logins, never mixed:
 *
 *   The RUNNING APP  (loadSecrets) signs in as srca_app (DB_APP_USER overrides),
 *   never as the RDS master.
 *     APP_SECRET_ARN   JSON keys SESSION_SECRET, TOTP_ENCRYPTION_KEY,
 *                      DB_APP_PASSWORD, SEED_PASSWORD
 *     DB_HOST          required in AWS; DB_NAME (srca), DB_PORT (5432)
 *     TLS is on and the certificate is verified (ssl.js, bundled RDS CA).
 *
 *   BOOTSTRAP / MIGRATE  (masterConfig) sign in as the RDS master, outside the
 *   web instance (the EB predeploy hook only runs db:preflight as srca_app).
 *     DB_SECRET_ARN    the RDS-managed master secret {username, password}
 *     plus DB_HOST, DB_NAME, DB_PORT. Read fresh on every run, so RDS password
 *     rotation needs nothing from us.
 *
 * Local dev, tests and Neon (no ARNs): SESSION_SECRET, TOTP_ENCRYPTION_KEY,
 * DB_APP_PASSWORD, SEED_PASSWORD come from the environment, and the master
 * connection from BOOTSTRAP_DATABASE_URL (alias MIGRATE_DATABASE_URL). With
 * nothing set, everything here is a no-op and .env / DATABASE_URL keep working.
 *
 * Secret values are never logged or put in error messages.
 */

const { buildSslConfig } = require('./ssl');

const DEFAULT_DB_NAME = 'srca';
const DEFAULT_APP_USER = 'srca_app';
const DEFAULT_REGION = 'ap-southeast-2';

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

/** The APP_SECRET_ARN JSON, or {} when the ARN is not set. */
async function readAppSecret({ env = process.env, clientFactory = defaultClientFactory } = {}) {
  if (!env.APP_SECRET_ARN) return {};
  return clientFactory(env.AWS_REGION || DEFAULT_REGION).getJson(env.APP_SECRET_ARN);
}

/** An ARN without DB_HOST is a half-configured AWS environment: stop, don't guess a host. */
function requireDbHost(env) {
  if (!env.DB_HOST && (env.DB_SECRET_ARN || env.APP_SECRET_ARN)) {
    throw new Error('DB_HOST is not set. Set DB_HOST to the RDS endpoint when DB_SECRET_ARN or APP_SECRET_ARN is used.');
  }
}

/** TLS for a host we got from DB_HOST: always on, always verified. */
function verifiedTlsEnv(env) {
  return { PGSSL: 'true', PGSSL_REJECT_UNAUTHORIZED: 'true', PGSSL_CA_PATH: env.PGSSL_CA_PATH };
}

/**
 * Prepare process.env for the RUNNING APP (server.js calls this first).
 *
 * @param {object}   [opts]
 * @param {object}   [opts.env]            defaults to process.env (tests pass a copy)
 * @param {function} [opts.clientFactory]  (region) => { getJson(arn) } (tests mock this)
 * @returns {Promise<string[]>} names of the variables that were set (never values)
 */
async function loadSecrets({ env = process.env, clientFactory = defaultClientFactory } = {}) {
  requireDbHost(env);
  // The running app has no use for the master secret's ARN: drop it from this
  // process's environment so no app code (or a dependency) can even locate it.
  // The instance role is not allowed to read it either (README, "Deploy to AWS").
  delete env.DB_SECRET_ARN;
  if (env.NODE_ENV === 'production' && !env.APP_SECRET_ARN && !env.DATABASE_URL) {
    throw new Error('APP_SECRET_ARN is not set. Production needs it (or DATABASE_URL) before it can start.');
  }

  const secret = await readAppSecret({ env, clientFactory });
  const setNames = [];
  const set = (key, value) => {
    env[key] = value;
    setNames.push(key);
  };

  // App keys: a value already in the environment wins (EB native "environment
  // secrets" or a local override).
  for (const [key, names] of [
    ['SESSION_SECRET', ['SESSION_SECRET', 'session_secret']],
    ['TOTP_ENCRYPTION_KEY', ['TOTP_ENCRYPTION_KEY', 'totp_encryption_key']],
    // Optional: the Stripe TEST key for the giving demo (services/stripe.js).
    ['STRIPE_SECRET_KEY', ['STRIPE_SECRET_KEY', 'stripe_secret_key']],
  ]) {
    const value = pick(secret, names);
    if (value !== undefined && !env[key]) set(key, value);
  }

  if (!env.DB_HOST) return setNames;

  if (env.DATABASE_URL) {
    throw new Error('DB_HOST and DATABASE_URL are both set. Remove DATABASE_URL so the app signs in as the app role.');
  }
  const password = pick(secret, ['DB_APP_PASSWORD']) || env.DB_APP_PASSWORD;
  if (!password) {
    throw new Error('No app database password: add the DB_APP_PASSWORD key to the APP_SECRET_ARN secret.');
  }
  // These overwrite any PG* already present: with DB_HOST set, the app's login
  // is decided here and nowhere else.
  set('PGHOST', env.DB_HOST);
  set('PGPORT', env.DB_PORT || '5432');
  set('PGDATABASE', env.DB_NAME || DEFAULT_DB_NAME);
  set('PGUSER', env.DB_APP_USER || DEFAULT_APP_USER);
  set('PGPASSWORD', password);
  set('PGSSL', 'true');
  set('PGSSL_REJECT_UNAUTHORIZED', 'true');
  return setNames;
}

/**
 * The MASTER connection used only by bootstrap, migrate and seed. Returns a pg
 * Pool config, or null when neither DB_SECRET_ARN nor a master URL is set.
 * Nothing is written to process.env.
 */
async function masterConfig({ env = process.env, clientFactory = defaultClientFactory } = {}) {
  if (env.DB_SECRET_ARN) {
    requireDbHost(env);
    const secret = await clientFactory(env.AWS_REGION || DEFAULT_REGION).getJson(env.DB_SECRET_ARN);
    const user = pick(secret, ['username', 'user']);
    const password = pick(secret, ['password']);
    if (!user || !password) throw new Error(`Secret ${env.DB_SECRET_ARN} needs "username" and "password" keys.`);
    return {
      host: env.DB_HOST,
      port: Number(env.DB_PORT || 5432),
      database: env.DB_NAME || DEFAULT_DB_NAME,
      user,
      password,
      ssl: buildSslConfig(verifiedTlsEnv(env)),
    };
  }
  const url = env.BOOTSTRAP_DATABASE_URL || env.MIGRATE_DATABASE_URL;
  if (!url) return null;
  // An sslmode= in the URL takes precedence in pg (a hosted database with a
  // public certificate, e.g. Neon, is then verified against the system roots).
  return { connectionString: url, ssl: buildSslConfig(env) };
}

module.exports = { loadSecrets, masterConfig, readAppSecret };
