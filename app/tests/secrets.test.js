'use strict';

/**
 * Secrets: DB credentials come from AWS Secrets Manager in production, never
 * from plaintext env properties; the app signs in as srca_app, only bootstrap
 * and migrate use the master; the seed has no built-in demo password.
 * Secrets Manager is mocked (clientFactory), so no AWS account is needed.
 */

require('./helpers'); // sets the test environment
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadSecrets, masterConfig } = require('../src/config/loadSecrets');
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

const DB_ARN = 'arn:aws:secretsmanager:ap-southeast-2:000000000000:secret:rds!db-master-AbCdEf';
const APP_ARN = 'arn:aws:secretsmanager:ap-southeast-2:000000000000:secret:srca/prod/app-AbCdEf';
const HOST = 'db.example.ap-southeast-2.rds.amazonaws.com';
const APP_SECRET = {
  SESSION_SECRET: 'x'.repeat(64),
  TOTP_ENCRYPTION_KEY: 'ab'.repeat(32),
  DB_APP_PASSWORD: 'app-pw-from-secret',
  SEED_PASSWORD: 'seed-pw-from-secret',
};
const store = () => fakeSecrets({ [DB_ARN]: { username: 'srca_admin', password: 'master-pw' }, [APP_ARN]: APP_SECRET });
const awsEnv = (extra = {}) => ({ NODE_ENV: 'production', APP_SECRET_ARN: APP_ARN, DB_SECRET_ARN: DB_ARN, DB_HOST: HOST, ...extra });

test('no ARNs and no DB_HOST (local dev / tests): nothing is fetched or changed', async () => {
  const s = store();
  const env = { PGPASSWORD: 'local' };
  assert.deepEqual(await loadSecrets({ env, clientFactory: s.factory }), []);
  assert.deepEqual(env, { PGPASSWORD: 'local' });
  assert.equal(s.calls.length, 0);
});

test('app runtime in AWS: signs in as srca_app over verified TLS and never reads the master secret', async () => {
  const s = store();
  // Even a stray PGUSER/PGPASSWORD or "no verify" setting cannot change the login.
  const env = awsEnv({ PGUSER: 'srca_admin', PGPASSWORD: 'stray', PGSSL_REJECT_UNAUTHORIZED: 'false' });
  const names = await loadSecrets({ env, clientFactory: s.factory });
  assert.equal(env.PGUSER, 'srca_app');
  assert.equal(env.PGPASSWORD, APP_SECRET.DB_APP_PASSWORD);
  assert.equal(env.PGHOST, HOST);
  assert.equal(env.PGDATABASE, 'srca');
  assert.equal(env.PGPORT, '5432');
  assert.equal(env.PGSSL, 'true');
  assert.equal(env.PGSSL_REJECT_UNAUTHORIZED, 'true');
  assert.equal(env.SESSION_SECRET.length, 64);
  assert.equal(env.TOTP_ENCRYPTION_KEY.length, 64);
  assert.deepEqual(s.calls.map((c) => c.arn), [APP_ARN], 'DB_SECRET_ARN is not touched by the app');
  assert.equal(env.DB_SECRET_ARN, undefined, 'the master ARN is removed from the running app\'s environment');
  assert.equal(await masterConfig({ env, clientFactory: s.factory }), null, 'so the app cannot build a master login');
  assert.deepEqual(s.calls.map((c) => c.arn), [APP_ARN]);
  assert.ok(s.calls.every((c) => c.region === 'ap-southeast-2'));
  assert.ok(!names.join().includes('app-pw'), 'names, never values');

  const env2 = awsEnv({ DB_APP_USER: 'srca_app_2', DB_NAME: 'srca_staging', DB_PORT: '6543' });
  await loadSecrets({ env: env2, clientFactory: s.factory });
  assert.deepEqual([env2.PGUSER, env2.PGDATABASE, env2.PGPORT], ['srca_app_2', 'srca_staging', '6543']);
});

test('local fallback: DB_HOST + DB_APP_PASSWORD from the environment, no AWS call', async () => {
  const s = store();
  const env = { DB_HOST: 'db.local', DB_APP_PASSWORD: 'env-pw' };
  await loadSecrets({ env, clientFactory: s.factory });
  assert.deepEqual([env.PGUSER, env.PGPASSWORD, env.PGHOST], ['srca_app', 'env-pw', 'db.local']);
  assert.equal(s.calls.length, 0);
});

test('fails fast: missing DB_HOST, missing APP_SECRET_ARN in production, missing app password', async () => {
  const run = (env, s = store()) => loadSecrets({ env, clientFactory: s.factory });
  await assert.rejects(run({ APP_SECRET_ARN: APP_ARN }), /DB_HOST is not set/);
  await assert.rejects(run({ DB_SECRET_ARN: DB_ARN }), /DB_HOST is not set/);
  await assert.rejects(run({ NODE_ENV: 'production' }), /APP_SECRET_ARN is not set/);
  await assert.rejects(run({ NODE_ENV: 'production', DB_HOST: HOST, DB_SECRET_ARN: DB_ARN }), /APP_SECRET_ARN is not set/);
  await assert.rejects(run(awsEnv(), fakeSecrets({ [APP_ARN]: { SESSION_SECRET: 'x' } })), /DB_APP_PASSWORD/);
  await assert.rejects(run(awsEnv({ DATABASE_URL: 'postgres://x' })), /Remove DATABASE_URL/);
  await assert.rejects(run(awsEnv(), fakeSecrets({})), /ResourceNotFound/);
  // DATABASE_URL alone is still a valid way to run in production.
  assert.deepEqual(await run({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x' }), []);
});

test('bootstrap/migrate sign in as the master: DB_SECRET_ARN, else BOOTSTRAP_/MIGRATE_DATABASE_URL', async () => {
  const s = store();
  const env = awsEnv();
  const cfg = await masterConfig({ env, clientFactory: s.factory });
  assert.deepEqual([cfg.user, cfg.password, cfg.host, cfg.database, cfg.port], ['srca_admin', 'master-pw', HOST, 'srca', 5432]);
  assert.equal(cfg.ssl.rejectUnauthorized, true);
  assert.match(cfg.ssl.ca, /BEGIN CERTIFICATE/);
  assert.equal(env.PGPASSWORD, undefined, 'the master password is not put in the environment');

  for (const key of ['BOOTSTRAP_DATABASE_URL', 'MIGRATE_DATABASE_URL']) {
    const local = await masterConfig({ env: { [key]: 'postgres://owner@localhost/db' }, clientFactory: s.factory });
    assert.equal(local.connectionString, 'postgres://owner@localhost/db');
  }
  assert.equal(await masterConfig({ env: {}, clientFactory: s.factory }), null);
  await assert.rejects(masterConfig({ env: { DB_SECRET_ARN: DB_ARN }, clientFactory: s.factory }), /DB_HOST is not set/);
  await assert.rejects(
    masterConfig({ env: awsEnv(), clientFactory: fakeSecrets({ [DB_ARN]: { username: 'u' } }).factory }),
    /"username" and "password"/
  );
});

test('seed: no hard-coded demo password; production requires SEED_PASSWORD (or SEED_DEMO_PASSWORD)', () => {
  const saved = { a: process.env.SEED_PASSWORD, b: process.env.SEED_DEMO_PASSWORD, env: process.env.NODE_ENV };
  try {
    delete process.env.SEED_PASSWORD;
    delete process.env.SEED_DEMO_PASSWORD;
    const a = demoPassword({ log: () => {} });
    const b = demoPassword({ log: () => {} });
    assert.notEqual(a, 'ChangeMe!2026');
    assert.notEqual(a, b, 'random per run when unset');
    process.env.SEED_DEMO_PASSWORD = 'short';
    assert.throws(() => demoPassword(), /at least 12/);
    process.env.SEED_DEMO_PASSWORD = 'A-long-team-password-2026';
    assert.equal(demoPassword(), 'A-long-team-password-2026');
    process.env.SEED_PASSWORD = 'Another-long-password-2026';
    assert.equal(demoPassword(), 'Another-long-password-2026');
    delete process.env.SEED_PASSWORD;
    delete process.env.SEED_DEMO_PASSWORD;
    process.env.NODE_ENV = 'production';
    assert.throws(() => demoPassword(), /Set SEED_PASSWORD/);
  } finally {
    process.env.NODE_ENV = saved.env;
    for (const [key, value] of [['SEED_PASSWORD', saved.a], ['SEED_DEMO_PASSWORD', saved.b]]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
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

test('Elastic Beanstalk can start the app: Procfile + npm start, Node 22.x', () => {
  const fs = require('fs');
  const path = require('path');
  const root = path.join(__dirname, '..');
  assert.match(fs.readFileSync(path.join(root, 'Procfile'), 'utf8'), /^web: node server\.js\s*$/);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.start, 'node server.js');
  assert.equal(pkg.engines.node, '22.x'); // AWS-13: pinned to the EB Node 22 major
  const cfg = fs.readFileSync(path.join(root, '.ebextensions', '01_node.config'), 'utf8');
  assert.match(cfg, /HealthCheckPath: \/health/);
  assert.match(cfg, /Type: redirect[\s\S]*Protocol: HTTPS[\s\S]*StatusCode: HTTP_301/, 'port 80 listener redirects to HTTPS');
  assert.match(cfg, /MinSize: 1\s+MaxSize: 1\b/, 'one instance');

  for (const hook of ['hooks/predeploy', 'confighooks/predeploy']) {
    const file = path.join(root, '.platform', hook, '01_db_preflight.sh');
    assert.ok(fs.statSync(file).mode & 0o111, `${hook} hook is executable`);
    // EB runs every file in the folder: the old master-secret bootstrap hook must be gone.
    assert.deepEqual(fs.readdirSync(path.join(root, '.platform', hook)), ['01_db_preflight.sh'], `${hook} has only the preflight`);
    const code = fs.readFileSync(file, 'utf8').split('\n').filter((l) => !/^\s*#/.test(l) && l.trim() !== 'unset DB_SECRET_ARN');
    assert.ok(!code.some((l) => /db:bootstrap|DB_SECRET_ARN/.test(l)), `${hook} never runs bootstrap or uses the master ARN`);
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /\r/, `${hook} hook has LF line endings`);
  }
  assert.equal(fs.existsSync(path.join(root, '.platform', 'hooks', 'postdeploy', '01_migrate.sh')), false);
});

test('/health: 200 with db "up" when the ping works, 503 with db "down" when it fails', async () => {
  const h = require('./helpers');
  await h.start();
  const db = h.db;
  const realPing = db.ping;
  const realError = console.error;
  try {
    const c = h.client();
    const ok = await c.get('/health', { headers: { 'x-forwarded-proto': 'http' } });
    assert.equal(ok.status, 200);
    assert.equal(ok.json().status, 'ok');
    assert.equal(ok.json().db.status, 'up');

    console.error = () => {};
    db.ping = async () => { throw new Error('connect ECONNREFUSED db.secret-host'); };
    const down = await c.get('/health');
    assert.equal(down.status, 503);
    assert.equal(down.json().status, 'degraded');
    assert.equal(down.json().db.status, 'down');
    assert.doesNotMatch(down.text, /secret-host|ECONNREFUSED/, 'no error details leak');
  } finally {
    db.ping = realPing;
    console.error = realError;
    await h.stop();
  }
});
