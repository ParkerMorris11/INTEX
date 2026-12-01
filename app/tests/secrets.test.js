'use strict';

/**
 * Secrets: DB credentials come from AWS Secrets Manager in production, never
 * from plaintext env properties; the seed has no built-in demo password.
 * Secrets Manager is mocked (clientFactory), so no AWS account is needed.
 */

require('./helpers'); // sets the test environment
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadSecrets } = require('../src/config/loadSecrets');
const { demoPassword } = require('../src/db/seeds/seed');

function fakeSecrets(store) {
  const calls = [];
  return {
    calls,
    factory: (region) => ({
      async getJson(arn) {
        calls.push({ region, arn });
        if (!store[arn]) throw new Error('ResourceNotFoundException');
        return store[arn];
      },
    }),
  };
}

const DB_ARN = 'arn:aws:secretsmanager:ap-southeast-2:000000000000:secret:srca/prod/db-app-AbCdEf';
const MIG_ARN = 'arn:aws:secretsmanager:ap-southeast-2:000000000000:secret:srca/prod/db-migrator-AbCdEf';
const APP_ARN = 'arn:aws:secretsmanager:ap-southeast-2:000000000000:secret:srca/prod/app-AbCdEf';

test('no secret ARNs (local dev / tests): nothing is fetched, .env values are left alone', async () => {
  const s = fakeSecrets({});
  const env = { PGPASSWORD: 'local' };
  assert.deepEqual(await loadSecrets({ env, clientFactory: s.factory }), []);
  assert.equal(s.calls.length, 0);
  assert.equal(env.PGPASSWORD, 'local');
});

test('DB_SECRET_ARN fills PG* (RDS secret JSON shape) plus app keys; returns names only', async () => {
  const s = fakeSecrets({
    [DB_ARN]: { host: 'db.internal', port: 5432, dbname: 'srca', username: 'srca_app', password: 'p@ss' },
    [APP_ARN]: { SESSION_SECRET: 'x'.repeat(64), TOTP_ENCRYPTION_KEY: 'ab'.repeat(32) },
  });
  const env = { DB_SECRET_ARN: DB_ARN, APP_SECRET_ARN: APP_ARN, AWS_REGION: 'ap-southeast-2' };
  const names = await loadSecrets({ env, clientFactory: s.factory });
  assert.equal(env.PGHOST, 'db.internal');
  assert.equal(env.PGPORT, '5432');
  assert.equal(env.PGDATABASE, 'srca');
  assert.equal(env.PGUSER, 'srca_app');
  assert.equal(env.PGPASSWORD, 'p@ss');
  assert.equal(env.SESSION_SECRET.length, 64);
  assert.equal(env.TOTP_ENCRYPTION_KEY.length, 64);
  assert.ok(names.includes('PGPASSWORD') && !names.some((n) => n.includes('p@ss')), 'names, never values');
  assert.ok(s.calls.every((c) => c.region === 'ap-southeast-2'));
});

test('migrate mode uses the srca_migrator secret, not the runtime one', async () => {
  const s = fakeSecrets({
    [DB_ARN]: { username: 'srca_app', password: 'a' },
    [MIG_ARN]: { username: 'srca_migrator', password: 'm' },
  });
  const env = { DB_SECRET_ARN: DB_ARN, MIGRATE_SECRET_ARN: MIG_ARN };
  await loadSecrets({ mode: 'migrate', env, clientFactory: s.factory });
  assert.equal(env.PGUSER, 'srca_migrator');
  assert.deepEqual(s.calls.map((c) => c.arn), [MIG_ARN]);
});

test('values already in the environment win (EB native environment secrets / overrides)', async () => {
  const s = fakeSecrets({ [DB_ARN]: { username: 'srca_app', password: 'from-secret' } });
  const env = { DB_SECRET_ARN: DB_ARN, PGPASSWORD: 'already-set' };
  await loadSecrets({ env, clientFactory: s.factory });
  assert.equal(env.PGPASSWORD, 'already-set');
});

test('misconfigurations fail loudly without echoing secret values', async () => {
  const s = fakeSecrets({ [DB_ARN]: { username: 'srca_app' } });
  await assert.rejects(loadSecrets({ env: { DB_SECRET_ARN: DB_ARN }, clientFactory: s.factory }), /no "password" key/);
  const s2 = fakeSecrets({ [DB_ARN]: { username: 'u', password: 'pw' } });
  await assert.rejects(
    loadSecrets({ env: { DB_SECRET_ARN: DB_ARN, DATABASE_URL: 'postgres://x' }, clientFactory: s2.factory }),
    /Remove DATABASE_URL/
  );
  await assert.rejects(loadSecrets({ env: { DB_SECRET_ARN: 'arn:missing' }, clientFactory: s.factory }), /ResourceNotFound/);
});

test('seed: no hard-coded demo password; production requires SEED_DEMO_PASSWORD', () => {
  const saved = { pw: process.env.SEED_DEMO_PASSWORD, env: process.env.NODE_ENV };
  try {
    delete process.env.SEED_DEMO_PASSWORD;
    const a = demoPassword({ log: () => {} });
    const b = demoPassword({ log: () => {} });
    assert.notEqual(a, 'ChangeMe!2026');
    assert.notEqual(a, b, 'random per run when unset');
    process.env.SEED_DEMO_PASSWORD = 'short';
    assert.throws(() => demoPassword(), /at least 12/);
    process.env.SEED_DEMO_PASSWORD = 'A-long-team-password-2026';
    assert.equal(demoPassword(), 'A-long-team-password-2026');
    delete process.env.SEED_DEMO_PASSWORD;
    process.env.NODE_ENV = 'production';
    assert.throws(() => demoPassword(), /Set SEED_DEMO_PASSWORD/);
  } finally {
    process.env.NODE_ENV = saved.env;
    if (saved.pw === undefined) delete process.env.SEED_DEMO_PASSWORD;
    else process.env.SEED_DEMO_PASSWORD = saved.pw;
  }
});

test('no plaintext DB password or session secret in the EB config files', () => {
  const fs = require('fs');
  const path = require('path');
  const dir = path.join(__dirname, '..', '.ebextensions');
  for (const f of fs.readdirSync(dir)) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.doesNotMatch(text, /^\s*(PGPASSWORD|SESSION_SECRET|DATABASE_URL|TOTP_ENCRYPTION_KEY)\s*:/m, `${f} must not set secrets`);
  }
});

test('database TLS: verified against the bundled RDS CA in production, encrypt-only in dev, off without PGSSL', () => {
  const { buildSslConfig, DEFAULT_CA } = require('../src/config/ssl');
  const fs = require('fs');
  assert.ok(fs.readFileSync(DEFAULT_CA, 'utf8').startsWith('-----BEGIN CERTIFICATE-----'), 'RDS CA bundle is committed');
  assert.equal(buildSslConfig({}), undefined);
  const prod = buildSslConfig({ PGSSL: 'true', NODE_ENV: 'production' });
  assert.equal(prod.rejectUnauthorized, true);
  assert.match(prod.ca, /BEGIN CERTIFICATE/);
  assert.deepEqual(buildSslConfig({ PGSSL: 'true', NODE_ENV: 'development' }), { rejectUnauthorized: false });
  assert.equal(buildSslConfig({ PGSSL: 'true', NODE_ENV: 'production', PGSSL_REJECT_UNAUTHORIZED: 'false' }).rejectUnauthorized, false);
  assert.throws(() => buildSslConfig({ PGSSL: 'true', PGSSL_REJECT_UNAUTHORIZED: 'true', PGSSL_CA_PATH: '/nope.pem' }), /CA bundle is missing/);
});
