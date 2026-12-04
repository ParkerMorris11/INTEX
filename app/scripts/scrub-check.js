#!/usr/bin/env node
'use strict';

/**
 * scrub-check.js — fail if a secret or personal data is about to be committed.
 *
 *   node scripts/scrub-check.js                   scan the repo (part of npm run check)
 *   node scripts/scrub-check.js --list            also list skipped paths and why
 *   node scripts/scrub-check.js --key FILE:LINE   print the ALLOWED_LINES key for one hit
 *                                                 (a hash, never the text) after you have
 *                                                 checked by eye that it is a false positive
 *
 * Prints only FILE:LINE, KIND and WHERE (worktree or staged) for each hit, never
 * the matched text, so the output is safe in a PR, chat or CI log. Open the file
 * to see a hit.
 *
 * What it reads (repo root, via git):
 *   [worktree]  every tracked file plus new files git would add
 *               (`git ls-files --cached --others --exclude-standard`), so .gitignored
 *               files like .env and node_modules are never opened;
 *   [staged]    the index copy of any tracked file whose staged content differs from
 *               the working copy (or whose working copy is gone), so a secret that was
 *               `git add`-ed and then cleaned from the working copy is still caught.
 * Without git (an unzipped hand-in) it walks the folder, skipping node_modules, .git,
 * .localpg, uploads and .env files.
 *
 * How hits count:
 *   FAIL  any secret kind, anywhere.
 *   FAIL  personal data (email, phone) under app/: that code ships and is zipped for IS 403.
 *   WARN  personal data elsewhere (docs/): printed for a human to decide; doesn't fail.
 *
 * Deliberate, narrow exceptions (all counted in the summary line):
 *   - binary files (NUL byte in the first 8 KB), files over 2 MB, package-lock.json,
 *     and this script itself (its regexes would match themselves).
 *   - SYNTHETIC_PII_FILES: the two files whose job is fake personal data (the labeled
 *     AI fixture and the scrubber's unit test). Personal-data kinds only; secret
 *     kinds are still checked there.
 *   - ALLOWED_LINES: exact known false positives or synthetic test values, matched by
 *     a hash of the whole line. Change the line and the exception stops applying.
 *   - ORG_PUBLIC_CONTACTS: SRCA's public org phones/Gmail (hashed), in a few docs/ paths only.
 *   - Whole-value placeholders only: empty, <...>, ${VAR}/$VAR, changeme, change-me,
 *     replace-me, placeholder, redacted, xxx..., ***..., "...". In .js/.ejs files an
 *     unquoted identifier or member expression (seedPassword, process.env.X) is code,
 *     not a value. Nothing is exempt because it merely CONTAINS one of these words.
 *
 * A false positive is fixed here (usually an ALLOWED_LINES entry with a reason) in a
 * reviewed PR. Never by deleting the check.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const MAX_BYTES = 2 * 1024 * 1024;

const WHOLE_PLACEHOLDER = /^(|<[^<>]*>|\$\{?[A-Za-z_][A-Za-z0-9_]*\}?|changeme|change[-_]me|replace[-_]?me|placeholder|redacted|x{3,}|\*{3,}|\.{3,})$/i;
const CODE_REFERENCE = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/;

/** True only for a WHOLE explicit placeholder, or (in JS/EJS) an unquoted code reference. */
function isPlaceholder(raw, rel = '') {
  const v = String(raw || '').trim().replace(/[,;)]+$/, '');
  const quoted = /^(["'`]).*\1$/.test(v) || /^["'`]/.test(v);
  const s = v.replace(/^["'`]+|["'`]+$/g, '');
  if (WHOLE_PLACEHOLDER.test(s)) return true;
  if (!quoted && /^process\.env\.[A-Za-z_][A-Za-z0-9_]*$/.test(s)) return true; // a reference, in any file
  if (!quoted && /\.(c|m)?js$|\.ejs$/.test(rel) && CODE_REFERENCE.test(s)) return true;
  return false;
}

/** [kind, regex, tier, valueGroup]. valueGroup > 0: that capture must not be a placeholder. */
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
    /\b(?:SESSION_SECRET|TOTP_ENCRYPTION_KEY|DB_APP_PASSWORD|SEED_PASSWORD|SEED_DEMO_PASSWORD|PGPASSWORD|SMOKE_PASSWORD|AWS_SECRET_ACCESS_KEY)\s*[=:]\s*(["'`]?[^\s"'`<]+["'`]?)/,
    'secret',
    1,
  ],
  ['Email address', /\b[A-Za-z0-9._%+-]+@(?!(?:[a-z0-9-]+\.)*(?:example\.(?:org|com|net|edu)|srca\.life|users\.noreply\.github\.com)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/i, 'pii', 0],
  ['Phone number', /(?<![\w.$-])\+?(?:\d{1,3}[\s.-])?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?![\w.])/, 'pii', 0],
];

/** Files whose whole purpose is fictional personal data. PII kinds only. */
const SYNTHETIC_PII_FILES = new Set([
  'app/tests/fixtures/inquiries_30_labeled.json', // 30 labeled fake inquiries for the AI eval
  'app/tests/pii-scrubber.test.js', // feeds fake emails/phones to the scrubber on purpose
]);

/**
 * Known false positives / synthetic test values:
 * `${file}|${kind}|${sha256(trimmed line).slice(0,16)}`. Each one says why.
 * Get a key with: node scripts/scrub-check.js --key FILE:LINE
 */
const ALLOWED_LINES = new Set([
  // Local-dev-only SESSION_SECRET fallback; production refuses to start without a real one.
  'app/src/config/env.js|Secret assignment|784a8bfa62bc66c7',
  // A code comment ("without SEED_PASSWORD: brand-new accounts..."), not a value.
  'app/src/db/bootstrap.js|Secret assignment|7949052a2422128d',
  // Made-up address in a sentence about case-insensitive email matching.
  'app/src/db/README.md|Email address|7dbc10ae685e18a1',
  // .env.example: a "change me to a long random string" phrase, not a value.
  'app/.env.example|Secret assignment|39781aaa9815acf5',
  // Local dev recipe (localhost:3099) with a throwaway 3-letter SESSION_SECRET.
  'app/BUILD_STATUS.md|Secret assignment|64d01fda543dc275',
  // Synthetic credentials the tests feed to bootstrap/secret loading on purpose
  // (wrong, short, non-ASCII and "good" fake passwords). Never real values.
  'app/tests/bootstrap.test.js|Secret assignment|60c1922703309820',
  'app/tests/bootstrap.test.js|Secret assignment|a8907d5cd5229126',
  'app/tests/helpers/env.js|Secret assignment|de230df6527bb6d0',
  'app/tests/secrets.test.js|Secret assignment|972e15ac6098d8a8',
  'app/tests/secrets.test.js|Secret assignment|4ceffecc722ca1bd',
  'app/tests/secrets.test.js|Secret assignment|4986b4ed08d1dddc',
  'app/tests/secrets.test.js|Secret assignment|f95097e6670f1625',
  'app/tests/secrets.test.js|Secret assignment|ac557a71c040dad3',
  'app/tests/secrets.test.js|Secret assignment|ee47fcd4b2773492',
  'app/tests/secrets.test.js|Secret assignment|920ceb591b767b34',
  'app/tests/secrets.test.js|Secret assignment|080e6e2d4b8aa4e8',
  'app/tests/secrets.test.js|Secret assignment|f9552deca6e5fb7b',
  'app/tests/secrets.test.js|Secret assignment|bc65b3adbab81b0a',
  'app/tests/secrets.test.js|Secret assignment|fbb4ffe8a5b44037',
  'app/tests/secrets.test.js|Secret assignment|6a994c33e1335853',
]);

/**
 * SRCA's own PUBLIC org contact details (the two +677 Solomon Islands org phones and
 * the org Gmail), which Parker asked to keep in the client/design/planning docs.
 * Stored as `${kind}|${sha256(normalized value).slice(0,16)}` (phone: digits only;
 * email: lower-case) so this file doesn't repeat them. Personal-data kinds only, only
 * under ORG_CONTACT_PATHS, and only when EVERY email/phone on the line is one of
 * these: any other address or number on the same line is still flagged.
 */
const ORG_CONTACT_PATHS = [
  'docs/client-photos/',
  'docs/design/mockup-bf/',
  'docs/branding/',
  // The same public org contacts, loaded by the public routes from inside the app bundle.
  'app/src/config/org-public-contact.js',
  'docs/build-plan/',
  'docs/neon-baseline/',
];
const ORG_PUBLIC_CONTACTS = new Set([
  'Email address|fb3950f5f6ad6e39', // SRCA org Gmail
  'Phone number|e31e41c262e6024f', // SRCA org phone (+677)
  'Phone number|c0f9e5da23e852f9', // SRCA org phone (+677)
]);

function contactKey(kind, value) {
  const v = kind === 'Phone number' ? value.replace(/\D/g, '') : value.toLowerCase();
  return `${kind}|${crypto.createHash('sha256').update(v).digest('hex').slice(0, 16)}`;
}

/** True when the path may hold org contacts and every match of `re` on the line is one. */
function onlyOrgContacts(kind, re, line, rel) {
  if (!ORG_CONTACT_PATHS.some((p) => rel.startsWith(p))) return false;
  const all = [...line.matchAll(new RegExp(re.source, `${re.flags.replace('g', '')}g`))];
  return all.length > 0 && all.every((m) => ORG_PUBLIC_CONTACTS.has(contactKey(kind, m[0])));
}

// package-lock: integrity hashes look like keys. This file: its own patterns would match.
const SKIP_FILES = [/(^|\/)package-lock\.json$/, /^app\/scripts\/scrub-check\.js$/];

function lineHash(line) {
  return crypto.createHash('sha256').update(line.trim()).digest('hex').slice(0, 16);
}

function git(args, root, opts = {}) {
  return execFileSync('git', args, { cwd: root, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'], ...opts });
}

function repoRoot() {
  try {
    return git(['rev-parse', '--show-toplevel'], __dirname, { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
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

/** Index entries: Map path -> blob id, for regular files only (no symlinks/submodules). */
function indexEntries(root) {
  const out = git(['ls-files', '-s', '-z'], root).toString('utf8');
  const map = new Map();
  for (const rec of out.split('\0').filter(Boolean)) {
    const m = /^(\d{6}) ([0-9a-f]+) \d\t(.+)$/s.exec(rec);
    if (m && (m[1] === '100644' || m[1] === '100755')) map.set(m[3], m[2]);
  }
  return map;
}

/** git's blob id for these bytes (sha1, or sha256 in a sha256 repo). */
function blobId(buf, algo) {
  return crypto.createHash(algo).update(`blob ${buf.length}\0`).update(buf).digest('hex');
}

/**
 * Scan one file's text. `rel` is the repo-relative path (decides tier and exceptions).
 * Returns { hits: [{ line, kind, level }], allowed } and never the matched text.
 */
function scanText(text, rel) {
  const hits = [];
  let allowed = 0;
  const syntheticPii = SYNTHETIC_PII_FILES.has(rel);
  const inApp = rel.startsWith('app/');
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const [kind, re, tier, group] of PATTERNS) {
      if (tier === 'pii' && syntheticPii) continue;
      const m = re.exec(line);
      if (!m) continue;
      if (group && isPlaceholder(m[group], rel)) continue;
      if (ALLOWED_LINES.has(`${rel}|${kind}|${lineHash(line)}`) || (tier === 'pii' && onlyOrgContacts(kind, re, line, rel))) {
        allowed += 1;
        continue;
      }
      hits.push({ line: i + 1, kind, level: tier === 'secret' || inApp ? 'FAIL' : 'WARN' });
    }
  }
  return { hits, allowed };
}

function skipReason(rel, buf) {
  if (SKIP_FILES.some((re) => re.test(rel))) return 'lockfile or this script';
  if (buf.length > MAX_BYTES) return 'over 2 MB';
  if (buf.subarray(0, 8192).includes(0)) return 'binary';
  return null;
}

function main({ argv = process.argv.slice(2), log = console.log } = {}) {
  const gitRoot = repoRoot();
  const root = gitRoot || path.resolve(__dirname, '..', '..');

  const keyArg = argv[argv.indexOf('--key') + 1];
  if (argv.includes('--key') && keyArg) {
    const [file, n] = keyArg.split(/:(?=\d+$)/);
    const line = fs.readFileSync(path.join(root, file), 'utf8').split(/\r?\n/)[Number(n) - 1] || '';
    for (const [kind, re] of PATTERNS) if (re.test(line)) log(`'${file}|${kind}|${lineHash(line)}',`);
    return { fails: 0 };
  }

  const files = gitRoot ? git(['ls-files', '-z', '--cached', '--others', '--exclude-standard'], root).toString('utf8').split('\0').filter(Boolean) : listWithWalk(root);
  const index = gitRoot ? indexEntries(root) : new Map();
  const algo = gitRoot && git(['rev-parse', '--show-object-format'], root, { encoding: 'utf8' }).trim() === 'sha256' ? 'sha256' : 'sha1';

  const skipped = [];
  const hits = [];
  let scanned = 0;
  let stagedScanned = 0;
  let allowed = 0;
  const scan = (rel, buf, where) => {
    const why = skipReason(rel, buf);
    if (why) {
      if (where === 'worktree') skipped.push([rel, why]);
      return;
    }
    if (where === 'worktree') scanned += 1;
    else stagedScanned += 1;
    const r = scanText(buf.toString('utf8'), rel);
    allowed += r.allowed;
    for (const h of r.hits) hits.push({ file: rel, where, ...h });
  };

  for (const rel of [...new Set(files)]) {
    const abs = path.join(root, rel);
    let buf = null;
    try {
      if (fs.lstatSync(abs).isFile()) buf = fs.readFileSync(abs);
    } catch {
      buf = null; // deleted from the working copy; its staged copy is checked below
    }
    if (buf) scan(rel, buf, 'worktree');
    const staged = index.get(rel);
    if (staged && (!buf || blobId(buf, algo) !== staged)) scan(rel, git(['cat-file', 'blob', staged], root), 'staged');
  }

  if (argv.includes('--list')) for (const [f, why] of skipped) log(`skip  ${f}  (${why})`);
  for (const h of hits) log(`${h.level}  ${h.file}:${h.line}  ${h.kind}  [${h.where}]`);
  const fails = hits.filter((h) => h.level === 'FAIL').length;
  const warns = hits.length - fails;
  log(
    `scrub-check: ${scanned} files + ${stagedScanned} staged-only copies scanned, ${skipped.length} skipped (binary/lockfile/large), ` +
      `${allowed} allowed (ALLOWED_LINES / org contacts), ${fails} FAIL, ${warns} WARN. Matched text is never printed.`,
  );
  return { scanned, stagedScanned, skipped, hits, fails, warns, allowed };
}

if (require.main === module) {
  const { fails } = main();
  process.exit(fails ? 1 : 0);
}

module.exports = { scanText, isPlaceholder, lineHash, PATTERNS, main };
