#!/usr/bin/env node
'use strict';

/**
 * scrub-check.js — fail if a secret or personal data is about to be committed.
 *
 *   node scripts/scrub-check.js          scan the repo (part of npm run check)
 *   node scripts/scrub-check.js --list   also list the skipped paths and why
 *
 * Prints only the FILE, LINE and KIND of each hit, never the matched text, so
 * the output is safe to paste into a PR, a chat or a CI log. To see a hit, open
 * the file at that line yourself. (Same rule as the dashboard scrubber in
 * tools/dashboard/scripts/scrub-check.js on feat/project-dashboard.)
 *
 * What it reads: every file git tracks plus new files git would add
 * (`git ls-files --cached --others --exclude-standard` from the repo root), so
 * .gitignored files like .env and node_modules are never opened. Without git
 * (an unzipped hand-in) it walks the folder and skips node_modules, .git,
 * .localpg, uploads and .env files.
 *
 * How hits count:
 *   FAIL  any secret kind, anywhere in the repo.
 *   FAIL  personal data (email, phone) under app/: that code ships and is zipped for IS 403.
 *   WARN  personal data under docs/ or anywhere else: printed so a human decides,
 *         but does not fail the run (client docs quote SR&C's own contact details).
 *
 * Deliberate exceptions (each one is counted in the summary line):
 *   - binary files (NUL byte in the first 8 KB), files over 2 MB, package-lock.json,
 *     and this script itself (its regexes would match themselves)
 *   - app/tests/**: synthetic people on purpose, so personal-data kinds are not
 *     checked there, and neither is the env-var "Secret assignment" heuristic
 *     (tests set fake SEED_PASSWORD etc.). Real key formats (AWS, GitHub, private
 *     key, DB URL with password...) are still checked in tests.
 *   - ALLOWED_LINES: exact known false positives, matched by a hash of the whole
 *     line. Edit that line and the allowance stops applying.
 *   - placeholder values (empty, <...>, ${VAR}, process.env.X, "changeme", "xxxx").
 *
 * A false positive is fixed here, in a reviewed PR. Never by deleting the check.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const MAX_BYTES = 2 * 1024 * 1024;

/** Values that are obviously not real secrets. */
function isPlaceholder(v) {
  const s = String(v || '').trim().replace(/^["'`]+|["'`,;)]+$/g, '');
  if (s.length < 8) return true;
  if (/[<>{}]|\$\(|\$\{|^\$[A-Z_]+$|process\.env|^env\.|^opts?\.|^config\./.test(s)) return true;
  if (/^(x+|\*+|\.+|-+|_+|0+)$/i.test(s)) return true;
  return /(changeme|change[-_]me|replace[-_]?me|placeholder|your[-_]|redacted|example|dummy|not[-_]a[-_]real)/i.test(s);
}

/** [kind, regex, tier, valueGroup]. valueGroup > 0: that capture group must not be a placeholder. */
const PATTERNS = [
  ['AWS access key id', /\b(AKIA|ASIA)[0-9A-Z]{16}\b/, 'secret', 0],
  ['AWS secret access key', /aws_?secret_?access_?key\s*[=:]\s*["']?([A-Za-z0-9/+]{40})\b/i, 'secret', 1],
  ['GitHub token', /\b(ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}/, 'secret', 0],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/, 'secret', 0],
  ['AI provider API key', /\bsk-(ant-|proj-)?[A-Za-z0-9_-]{24,}/, 'secret', 0],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/, 'secret', 0],
  ['Private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'secret', 0],
  ['Database URL with password', /postgres(?:ql)?:\/\/[^\s:@/'"`]+:([^\s@/'"`]+)@/i, 'secret', 1],
  [
    'Secret assignment',
    /\b(?:SESSION_SECRET|TOTP_ENCRYPTION_KEY|DB_APP_PASSWORD|SEED_PASSWORD|SEED_DEMO_PASSWORD|PGPASSWORD|SMOKE_PASSWORD|AWS_SECRET_ACCESS_KEY)\s*[=:]\s*(["']?[^\s"'<]{8,})/,
    'secret',
    1,
  ],
  ['Email address', /\b[A-Za-z0-9._%+-]+@(?!(?:[a-z0-9-]+\.)*(?:example\.(?:org|com|net|edu)|srca\.life|users\.noreply\.github\.com)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/i, 'pii', 0],
  ['Phone number', /(?<![\w.$-])\+?(?:\d{1,3}[\s.-])?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?![\w.])/, 'pii', 0],
];

/** Known false positives: `${file}|${kind}|${sha256(trimmed line).slice(0,16)}`. Say why. */
const ALLOWED_LINES = new Set([
  // Local-dev-only SESSION_SECRET fallback; production refuses to start without a real one.
  'app/src/config/env.js|Secret assignment|784a8bfa62bc66c7',
  // A code comment ("without SEED_PASSWORD: brand-new accounts..."), not a value.
  'app/src/db/bootstrap.js|Secret assignment|7949052a2422128d',
  // Made-up address in a sentence about case-insensitive email matching.
  'app/src/db/README.md|Email address|7dbc10ae685e18a1',
]);

// package-lock: integrity hashes look like keys. This file: its own patterns would match.
const SKIP_FILES = [/(^|\/)package-lock\.json$/, /^app\/scripts\/scrub-check\.js$/];
const TESTS_DIR = /^app\/tests\//;

function lineHash(line) {
  return crypto.createHash('sha256').update(line.trim()).digest('hex').slice(0, 16);
}

function repoRoot() {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function listWithGit(root) {
  const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, maxBuffer: 64 * 1024 * 1024 });
  return out.toString('utf8').split('\0').filter(Boolean);
}

function listWithWalk(root) {
  const skipDirs = new Set(['node_modules', '.git', '.localpg', 'uploads', 'coverage']);
  const files = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (!skipDirs.has(e.name)) walk(rel);
      } else if (e.isFile() && (e.name === '.env.example' || !/^\.env(\.|$)/.test(e.name))) {
        files.push(rel);
      }
    }
  })('');
  return files;
}

/**
 * Scan one file's text. `rel` is the repo-relative path (decides the tier).
 * Returns { hits: [{ line, kind, level }], allowed } and never the matched text.
 */
function scanText(text, rel) {
  const hits = [];
  let allowed = 0;
  const inTests = TESTS_DIR.test(rel);
  const inApp = rel.startsWith('app/');
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const [kind, re, tier, group] of PATTERNS) {
      if (inTests && (tier === 'pii' || kind === 'Secret assignment')) continue;
      const m = re.exec(line);
      if (!m) continue;
      if (group && isPlaceholder(m[group])) continue;
      if (ALLOWED_LINES.has(`${rel}|${kind}|${lineHash(line)}`)) { allowed += 1; continue; }
      const level = tier === 'secret' || inApp ? 'FAIL' : 'WARN';
      hits.push({ line: i + 1, kind, level });
    }
  }
  return { hits, allowed };
}

function main({ argv = process.argv.slice(2), log = console.log } = {}) {
  const gitRoot = repoRoot();
  const root = gitRoot || path.resolve(__dirname, '..', '..');
  const files = gitRoot ? listWithGit(root) : listWithWalk(root);
  const skipped = [];
  const hits = [];
  let scanned = 0;
  let allowed = 0;
  for (const rel of files) {
    if (SKIP_FILES.some((re) => re.test(rel))) { skipped.push([rel, 'lockfile or this script']); continue; }
    const abs = path.join(root, rel);
    let st;
    try { st = fs.statSync(abs); } catch { continue; } // deleted but still in the index
    if (!st.isFile()) continue;
    if (st.size > MAX_BYTES) { skipped.push([rel, 'over 2 MB']); continue; }
    const buf = fs.readFileSync(abs);
    if (buf.subarray(0, 8192).includes(0)) { skipped.push([rel, 'binary']); continue; }
    scanned += 1;
    const r = scanText(buf.toString('utf8'), rel);
    allowed += r.allowed;
    for (const h of r.hits) hits.push({ file: rel, ...h });
  }

  if (argv.includes('--list')) for (const [f, why] of skipped) log(`skip  ${f}  (${why})`);
  for (const h of hits) log(`${h.level}  ${h.file}:${h.line}  ${h.kind}`);
  const fails = hits.filter((h) => h.level === 'FAIL').length;
  const warns = hits.length - fails;
  log(
    `scrub-check: ${scanned} files scanned, ${skipped.length} skipped (binary/lockfile/large), ` +
      `${allowed} known false positive(s) allowed, ${fails} FAIL, ${warns} WARN. Matched text is never printed.`,
  );
  return { scanned, skipped, hits, fails, warns, allowed };
}

if (require.main === module) {
  const { fails } = main();
  process.exit(fails ? 1 : 0);
}

module.exports = { scanText, isPlaceholder, lineHash, PATTERNS, main };
