#!/usr/bin/env node
'use strict';

/**
 * check.js — the one pre-PR gate (npm run check). No new dependencies.
 *
 *   npm run check                 all steps below
 *   npm run check -- --no-tests   everything except npm test (no database needed)
 *
 * Steps (all run even if an earlier one fails, so you see everything at once):
 *   1. syntax     node --check on every .js file under app/ (git-tracked + new; never node_modules)
 *   2. templates  compile every .ejs view with the installed ejs (catches broken <% %> tags)
 *   3. scrub      scripts/scrub-check.js: secrets anywhere, personal data in app/ (never prints matches)
 *   4. ai-eval    scripts/evaluate_ai_triage.js, rules engine only (never calls AWS):
 *                 PII hits must be 0 and accuracy must not drop below FLOOR
 *   5. rubric     scripts/eval_rubric.js --validate: the scorecard JSON is well formed
 *   6. tests      npm test, only when TEST_DATABASE_URL or DATABASE_URL is set.
 *                 Without one the step is SKIP and the result is PARTIAL, not PASS.
 *
 * Exit code 0 = nothing failed (PASS or PARTIAL); 1 = a step failed.
 * The Definition of Done needs "check: PASS", which means the tests really ran.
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

function syntax() {
  const files = appFiles('.js');
  const bad = [];
  for (const f of files) {
    const r = spawnSync(process.execPath, ['--check', f], { cwd: APP, encoding: 'utf8' });
    if (r.status !== 0) {
      bad.push(f);
      process.stderr.write(r.stderr);
    }
  }
  record('syntax', bad.length ? 'FAIL' : 'PASS', bad.length ? `${bad.length}/${files.length} files fail: ${bad.join(', ')}` : `${files.length} files`);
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
    } catch (e) {
      bad.push(`${f} (${String(e.message).split('\n')[0]})`);
    }
  }
  record('templates', bad.length ? 'FAIL' : 'PASS', bad.length ? bad.join('; ') : `${files.length} views compile`);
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

function tests(argv) {
  if (argv.includes('--no-tests')) return record('tests', 'SKIP', '--no-tests given');
  if (!process.env.TEST_DATABASE_URL && !process.env.DATABASE_URL) {
    return record('tests', 'SKIP', 'set TEST_DATABASE_URL to a throwaway DB (docs/guidelines/TESTING.md)');
  }
  const r = spawnSync('npm', ['test'], { cwd: APP, stdio: 'inherit' });
  return record('tests', r.status === 0 ? 'PASS' : 'FAIL', 'npm test (counts are in the ℹ lines above)');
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
  console.log(`check: ${overall}${overall === 'PARTIAL' ? ' (tests did not run: not enough for the Definition of Done)' : ''}`);
  return failed ? 1 : 0;
}

if (require.main === module) {
  main().then((code) => process.exit(code), (e) => {
    console.error(e.message);
    process.exit(1);
  });
}

module.exports = { main, AI_FLOOR };
