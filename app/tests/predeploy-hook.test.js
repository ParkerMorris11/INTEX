'use strict';

/**
 * The EB predeploy hook (.platform/hooks/predeploy/01_db_preflight.sh) and the
 * config-deploy hook that calls it. Run for real with bash, but with a fake
 * get-config and a fake npm on PATH, so no AWS or database is involved.
 *
 *   - get-config failing, or printing something that is not a JSON object,
 *     fails the hook BEFORE npm runs (a deploy must not continue half-configured).
 *   - a missing DB_HOST / APP_SECRET_ARN fails it too.
 *   - with good settings, npm run db:preflight (app role) runs with them
 *     exported, even values containing quotes and spaces, and WITHOUT the RDS
 *     master secret's ARN: the hook never needs it, set or not.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const APP = path.join(__dirname, '..');
const HOOK = path.join(APP, '.platform/hooks/predeploy/01_db_preflight.sh');
const CONFIG_HOOK = path.join(APP, '.platform/confighooks/predeploy/01_db_preflight.sh');

function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'srca-hook-'));
  const out = path.join(dir, 'npm-ran.txt');
  // Fake npm: records that it ran and what it saw, then succeeds.
  fs.writeFileSync(path.join(dir, 'npm'),
    `#!/bin/bash\nprintf '%s\\n' "args=$*" "DB_HOST=$DB_HOST" "TRICKY=$TRICKY" "DB_SECRET_ARN=\${DB_SECRET_ARN-unset}" > "${out}"\n`, { mode: 0o755 });
  return { dir, out };
}

function fakeGetConfig(dir, body) {
  const file = path.join(dir, 'get-config');
  fs.writeFileSync(file, `#!/bin/bash\n${body}\n`, { mode: 0o755 });
  return file;
}

function runHook(hook, dir, getConfig) {
  return spawnSync('bash', [hook], {
    env: { PATH: `${dir}:${process.env.PATH}`, EB_GET_CONFIG: getConfig, HOME: dir },
    encoding: 'utf8',
  });
}

const GOOD = {
  DB_HOST: 'db.example.internal',
  APP_SECRET_ARN: 'arn:aws:secretsmanager:ap-southeast-2:000000000000:secret:app',
  TRICKY: "it's got \"quotes\" and $(no) `expansion`",
};

test('hooks are executable', () => {
  for (const file of [HOOK, CONFIG_HOOK]) {
    assert.ok(fs.statSync(file).mode & 0o111, `${file} must be executable`);
  }
});

test('a failing get-config stops the hook before npm runs', () => {
  const { dir, out } = sandbox();
  const r = runHook(HOOK, dir, fakeGetConfig(dir, 'echo boom >&2; exit 3'));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /get-config environment exited with an error/);
  assert.equal(fs.existsSync(out), false, 'npm must not run');
});

test('empty or non-object output stops the hook before npm runs', () => {
  for (const body of ['exit 0', "echo 'not json'", "echo '[1,2]'", "echo 'null'"]) {
    const { dir, out } = sandbox();
    const r = runHook(HOOK, dir, fakeGetConfig(dir, body));
    assert.notEqual(r.status, 0, body);
    assert.match(r.stderr, /could not read the EB environment properties/, body);
    assert.equal(fs.existsSync(out), false, `npm must not run (${body})`);
  }
});

test('each required setting missing stops the hook', () => {
  for (const name of ['DB_HOST', 'APP_SECRET_ARN']) {
    const { dir, out } = sandbox();
    const vars = { ...GOOD, [name]: '' };
    const json = path.join(dir, 'env.json');
    fs.writeFileSync(json, JSON.stringify(vars));
    const r = runHook(HOOK, dir, fakeGetConfig(dir, `cat '${json}'`));
    assert.notEqual(r.status, 0, name);
    assert.match(r.stderr, new RegExp(`${name} is not set`));
    assert.equal(fs.existsSync(out), false);
  }
});

const MASTER_ARN = 'arn:aws:secretsmanager:ap-southeast-2:000000000000:secret:master';

test('good settings: npm run db:preflight runs with them, quotes intact, no master ARN (deploy and config-deploy hooks)', () => {
  for (const [hook, vars] of [[HOOK, GOOD], [CONFIG_HOOK, GOOD], [HOOK, { ...GOOD, DB_SECRET_ARN: MASTER_ARN }]]) {
    const { dir, out } = sandbox();
    const json = path.join(dir, 'env.json');
    fs.writeFileSync(json, JSON.stringify(vars));
    const r = runHook(hook, dir, fakeGetConfig(dir, `cat '${json}'`));
    assert.equal(r.status, 0, r.stderr);
    const seen = fs.readFileSync(out, 'utf8');
    assert.match(seen, /args=run db:preflight --silent/);
    assert.match(seen, /DB_SECRET_ARN=unset/, 'the master ARN never reaches the check');
    assert.match(seen, /DB_HOST=db\.example\.internal/);
    assert.ok(seen.includes(`TRICKY=${GOOD.TRICKY}`), seen);
  }
});
