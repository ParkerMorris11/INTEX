#!/usr/bin/env node
'use strict';

/**
 * check.js — the one pre-PR gate (npm run check). No new dependencies.
 *
 *   TEST_DATABASE_URL=<throwaway db> npm run check   all steps; the only way to get "check: PASS"
 *   npm run check -- --no-tests                      everything except the tests -> "check: PARTIAL"
 *
 * Steps (all run even if an earlier one fails, so you see everything at once):
 *   1. syntax     node --check on every .js file under app/ (git-tracked + new; never node_modules).
 *                 Prints only file:line and the error class, never the source line.
 *   2. templates  compile every .ejs view with the installed ejs. Prints only the file.
 *   3. scrub      scripts/scrub-check.js: secrets anywhere (working tree AND staged), personal
 *                 data in app/. Never prints matches.
 *   4. ai-eval    scripts/evaluate_ai_triage.js, rules engine only (never calls AWS):
 *                 PII hits must be 0 and accuracy must not drop below AI_FLOOR
 *   5. rubric     scripts/eval_rubric.js --validate: the scorecard JSON is well formed
 *   6. tests      npm test, ONLY against an explicit, approved TEST_DATABASE_URL (see
 *                 testDbProblem below). DATABASE_URL is ignored on purpose: the suite writes
 *                 and approves rows, so it must never run against whatever happens to be exported.
 *                 Any skipped/todo test that isn't in EXPECTED_SKIPS fails the step.
 *
 * Result: PASS = every step ran and passed (exit 0). PARTIAL = only with --no-tests (exit 0;
 * not enough for the Definition of Done). FAIL = anything failed, including a missing or
 * unapproved test database without --no-tests (exit 1).
 */

const fs = require('fs');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');

const APP = path.resolve(__dirname, '..');

/**
 * Accuracy floors = what the rules engine scores today on the 30 labeled
 * inquiries (docs/ai/AI_ACCURACY_REPORT.md). Raise them when rules improve.
 * Lowering one needs a reason in docs/guidelines/EVALS.md and a reviewed PR.
 */
const AI_FLOOR = { allRight: 19, inquiry_type: 26, pillar: 25, is_spam: 28, value_tier: 30 };

/**
 * Test names allowed to be skipped. Empty on purpose: today every test runs on a
 * correctly set up test DB (e.g. bootstrap.test.js skips if the login can't
 * CREATE ROLE, which means the DB is set up wrong). Adding a name needs a
 * reviewed reason.
 */
const EXPECTED_SKIPS = [];

/** Hosts that count as a local throwaway database. */
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

const results = [];
function record(step, status, detail = '') {
  results.push({ step, status });
  console.log(`[${status}] ${step}${detail ? `: ${detail}` : ''}`);
}

/** Files under app/ with this extension that git tracks or would add (folder walk without git). */
function appFiles(ext) {
  try {
    const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '.'], {
      cwd: APP,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.toString('utf8').split('\0').filter((f) => f.endsWith(ext) && fs.existsSync(path.join(APP, f)));
  } catch {
    const files = [];
    (function walk(dir) {
      for (const e of fs.readdirSync(path.join(APP, dir), { withFileTypes: true })) {
        const rel = dir ? `${dir}/${e.name}` : e.name;
        if (e.isDirectory()) {
          if (!['node_modules', '.localpg', 'uploads', '.git'].includes(e.name)) walk(rel);
        } else if (rel.endsWith(ext)) files.push(rel);
      }
    })('');
    return files;
  }
}

/**
 * node --check prints "<path>:<line>", then the offending SOURCE LINE, a caret
 * and "<ErrorClass>: <message>". The source line (and even the message, which
 * can quote a token) could hold a credential, so keep only the line number and
 * the error class.
 */
function redactedSyntaxError(stderr) {
  const lineNo = (/^[^\n]*:(\d+)\s*$/m.exec(stderr) || [])[1] || '?';
  const kind = (/^(\w*Error)\b/m.exec(stderr) || [])[1] || 'SyntaxError';
  return { lineNo, kind };
}

function syntax() {
  const files = appFiles('.js');
  const bad = [];
  for (const f of files) {
    const r = spawnSync(process.execPath, ['--check', f], { cwd: APP, encoding: 'utf8' });
    if (r.status !== 0) {
      const { lineNo, kind } = redactedSyntaxError(r.stderr || '');
      bad.push(`${f}:${lineNo} ${kind}`);
    }
  }
  record('syntax', bad.length ? 'FAIL' : 'PASS', bad.length ? `${bad.length}/${files.length} files fail (open them to see why): ${bad.join(', ')}` : `${files.length} files`);
}

function templates() {
  let ejs;
  try {
    ejs = require('ejs');
  } catch {
    record('templates', 'FAIL', 'ejs is not installed: run npm ci in app/');
    return;
  }
  const files = appFiles('.ejs');
  const bad = [];
  for (const f of files) {
    const abs = path.join(APP, f);
    try {
      ejs.compile(fs.readFileSync(abs, 'utf8'), { filename: abs });
    } catch {
      bad.push(f); // the ejs message can quote template source; don't forward it
    }
  }
  record('templates', bad.length ? 'FAIL' : 'PASS', bad.length ? `EJS compile error in: ${bad.join(', ')}` : `${files.length} views compile`);
}

function scrub() {
  const r = spawnSync(process.execPath, ['scripts/scrub-check.js'], { cwd: APP, stdio: 'inherit' });
  record('scrub', r.status === 0 ? 'PASS' : 'FAIL', r.status === 0 ? 'no secrets (WARN lines, if any, need a human look)' : 'see the FAIL lines above (file:line kind)');
}

async function aiEval() {
  try {
    const { main } = require('./evaluate_ai_triage.js');
    const r = await main({ argv: [], log: () => {} }); // rules only; never --ai, never --write
    const got = { allRight: r.rules.allRight, ...r.rules.totals };
    const below = Object.keys(AI_FLOOR).filter((k) => got[k] < AI_FLOOR[k]);
    const ok = r.leaks === 0 && below.length === 0;
    record(
      'ai-eval',
      ok ? 'PASS' : 'FAIL',
      `PII hits ${r.leaks}/${r.rules.n}; all-4-right ${got.allRight}/${r.rules.n} (floor ${AI_FLOOR.allRight})` +
        (below.length ? `; below floor: ${below.map((k) => `${k} ${got[k]} < ${AI_FLOOR[k]}`).join(', ')}` : ''),
    );
  } catch (e) {
    record('ai-eval', 'FAIL', e.message);
  }
}

function rubric() {
  const r = spawnSync(process.execPath, ['scripts/eval_rubric.js', '--validate'], { cwd: APP, stdio: 'inherit' });
  record('rubric', r.status === 0 ? 'PASS' : 'FAIL', 'docs/guidelines/rubric_scorecard.json');
}

/**
 * Why this TEST_DATABASE_URL may not be used, or null if it is fine. Never
 * returns any part of the URL, so the reason is safe to print.
 *
 * Approved targets:
 *   - a local Postgres (127.0.0.1 / localhost / ::1) whose database name contains "test"
 *   - one dedicated remote test host (a Neon test branch) named exactly in
 *     CHECK_TEST_DB_HOST, whose database name is not a known production/demo name
 * Always refused: RDS/AWS hosts, ALLOW_REMOTE_TEST_DB set, NODE_ENV=production.
 */
function testDbProblem(env) {
  if (!env.TEST_DATABASE_URL) {
    return 'TEST_DATABASE_URL is not set (DATABASE_URL is ignored on purpose). Point it at a throwaway DB, or run with --no-tests';
  }
  if (env.ALLOW_REMOTE_TEST_DB) return 'ALLOW_REMOTE_TEST_DB is set; npm run check refuses to run tests with it. Unset it';
  if (env.NODE_ENV === 'production') return 'NODE_ENV=production; refusing to run tests';
  let u;
  try {
    u = new URL(env.TEST_DATABASE_URL);
  } catch {
    return 'TEST_DATABASE_URL is not a valid URL';
  }
  if (!/^postgres(ql)?:$/.test(u.protocol)) return 'TEST_DATABASE_URL must be a postgres:// URL';
  const host = u.hostname.toLowerCase();
  const db = decodeURIComponent(u.pathname.replace(/^\//, '')).toLowerCase();
  if (/amazonaws\.com$|\.rds\./.test(host)) return 'TEST_DATABASE_URL points at AWS/RDS; tests never run there';
  if (!db) return 'TEST_DATABASE_URL has no database name';
  if (LOCAL_HOSTS.has(host)) {
    return /test/.test(db) ? null : 'local test database name must contain "test" (e.g. srca_test), so a dev/demo DB is never used by mistake';
  }
  const approved = String(env.CHECK_TEST_DB_HOST || '').trim().toLowerCase();
  if (!approved) return 'TEST_DATABASE_URL is remote; set CHECK_TEST_DB_HOST to its exact host to approve a dedicated test DB (Neon test branch only)';
  if (approved !== host) return 'TEST_DATABASE_URL host does not match CHECK_TEST_DB_HOST';
  if (/^(srca|srca_prod|srca_demo|postgres|ebdb)$/.test(db)) return 'remote database name looks like a production/demo DB; use a dedicated test database';
  return null;
}

/** Pull counts and skipped test names out of node --test spec output. */
function parseTestOutput(text) {
  const num = (k) => {
    const m = new RegExp(`^ℹ ${k} (\\d+)$`, 'm').exec(text);
    return m ? Number(m[1]) : null;
  };
  // Spec reporter: "﹣ <name> (<time>) # SKIP|<reason>" for skips, "# TODO" for todos.
  const skippedNames = [...text.matchAll(/^\s*﹣ (.+?) \([\d.]+m?s\) # /gm)].map((m) => m[1]);
  return { tests: num('tests'), pass: num('pass'), fail: num('fail'), skipped: num('skipped'), todo: num('todo'), cancelled: num('cancelled'), skippedNames };
}

function tests(argv) {
  if (argv.includes('--no-tests')) return record('tests', 'SKIP', '--no-tests given (result can only be PARTIAL)');
  const problem = testDbProblem(process.env);
  if (problem) return record('tests', 'FAIL', `${problem}. See docs/guidelines/TESTING.md`);

  const env = { ...process.env };
  delete env.DATABASE_URL; // the helper uses TEST_DATABASE_URL; never let a stray DATABASE_URL in
  // parseTestOutput reads the spec reporter. Node 22 writes TAP when stdout is a
  // pipe, so ask for spec unless NODE_OPTIONS already names a reporter (CI does;
  // naming it twice makes node --test exit with ERR_INVALID_ARG_VALUE).
  if (!/--test-reporter(=|\s|$)/.test(env.NODE_OPTIONS || '')) {
    env.NODE_OPTIONS = `${env.NODE_OPTIONS || ''} --test-reporter=spec`.trim();
  }
  const r = spawnSync('npm', ['test'], { cwd: APP, env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  process.stdout.write(out);
  const c = parseTestOutput(out);
  const counted = c.tests !== null && c.pass !== null && c.fail !== null && c.skipped !== null;
  const unexpected = c.skippedNames.filter((n) => !EXPECTED_SKIPS.includes(n));
  const problems = [];
  if (r.status !== 0) problems.push(`npm test exited ${r.status}`);
  if (!counted) problems.push('could not read the test counts');
  if (counted && c.fail > 0) problems.push(`${c.fail} failed`);
  if (c.cancelled) problems.push(`${c.cancelled} cancelled`);
  if (c.todo) problems.push(`${c.todo} todo`);
  if (unexpected.length) problems.push(`unexpected skip(s): ${unexpected.join('; ')}`);
  if (counted && c.skipped > c.skippedNames.length) problems.push(`${c.skipped - c.skippedNames.length} skip(s) not identified`);
  const summary = counted ? `${c.pass}/${c.tests} pass, ${c.fail} fail, ${c.skipped} skipped` : 'no counts';
  return record('tests', problems.length ? 'FAIL' : 'PASS', problems.length ? `${summary}; ${problems.join('; ')}` : summary);
}

async function main(argv = process.argv.slice(2)) {
  syntax();
  templates();
  scrub();
  await aiEval();
  rubric();
  tests(argv);

  const failed = results.some((r) => r.status === 'FAIL');
  const skipped = results.some((r) => r.status === 'SKIP');
  const overall = failed ? 'FAIL' : skipped ? 'PARTIAL' : 'PASS';
  console.log('\n---- npm run check ----');
  for (const r of results) console.log(`${r.status.padEnd(5)} ${r.step}`);
  console.log(`check: ${overall}${overall === 'PARTIAL' ? ' (--no-tests: not enough for the Definition of Done)' : ''}`);
  return failed ? 1 : 0;
}

if (require.main === module) {
  main().then((code) => process.exit(code), (e) => {
    console.error(e.message);
    process.exit(1);
  });
}

module.exports = { main, AI_FLOOR, testDbProblem, parseTestOutput, redactedSyntaxError };
