'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { scrub, scrubPublic, formatMT } = require('../lib/util');
const { assembleState, fetchHealth } = require('../lib/sources');
const { renderStaticPage } = require('../lib/render-static');
const { parseSimpleRequirements } = require('../lib/simple-requirements');
const { loadPortal, normalizePortal } = require('../lib/portal');
const { evaluateEvidence, loadEvidenceRules } = require('../lib/evidence');
const { scanDist } = require('./scan-dist');
const { findLeaks } = require('./scrub-check');

const DASHBOARD_DIR = path.resolve(__dirname, '..');
const DEFAULT_REPO_ROOT = path.resolve(DASHBOARD_DIR, '../..');
const DEFAULT_OUT_DIR = path.join(DASHBOARD_DIR, 'dist');
const DEFAULT_BRANCH = 'feat/project-dashboard';

const GITHUB_OWNER = 'ParkerMorris11';
const GITHUB_REPO = 'INTEX';
const GITHUB_API_BASE = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`;
const FETCH_TIMEOUT_MS = 10_000;

function toDate(val) {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? new Date() : val;
  }
  if (typeof val === 'function') {
    return toDate(val());
  }
  if (val !== undefined && val !== null) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

function readOptionalText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

function defaultGitRevParse(args, cwd) {
  try {
    return execFileSync('git', ['rev-parse', ...args], {
      cwd,
      encoding: 'utf8',
      timeout: 5_000,
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }).trim();
  } catch {
    return '';
  }
}

function resolveBranch(env, repoRoot, gitRevParse) {
  const fromEnv =
    env && typeof env.VERCEL_GIT_COMMIT_REF === 'string' ? env.VERCEL_GIT_COMMIT_REF.trim() : '';
  if (fromEnv) return fromEnv;

  const fromGit = gitRevParse(['--abbrev-ref', 'HEAD'], repoRoot);
  if (fromGit && fromGit !== 'HEAD') return fromGit;

  return DEFAULT_BRANCH;
}

function resolveCommit(env, repoRoot, gitRevParse) {
  const fromEnv =
    env && typeof env.VERCEL_GIT_COMMIT_SHA === 'string' ? env.VERCEL_GIT_COMMIT_SHA.trim() : '';
  if (fromEnv) return fromEnv.slice(0, 7);

  const fromGit = gitRevParse(['HEAD'], repoRoot);
  if (fromGit) return fromGit.slice(0, 7);

  return 'unknown';
}

function defaultGitStatus(cwd) {
  try {
    return execFileSync('git', ['status', '--porcelain'], {
      cwd,
      encoding: 'utf8',
      timeout: 10_000,
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    });
  } catch {
    return null; // unknown state counts as dirty
  }
}

// Local evidence is only trustworthy for a clean, complete build of main itself.
function resolveLocalSha(env, repoRoot, branch, gitRevParse, gitStatus) {
  if (branch !== 'main') return '';
  const prId =
    env && typeof env.VERCEL_GIT_PULL_REQUEST_ID === 'string' ? env.VERCEL_GIT_PULL_REQUEST_ID.trim() : '';
  if (prId) return '';
  const onVercelProd = env && env.VERCEL_ENV === 'production';
  if (!onVercelProd) {
    const status = gitStatus(repoRoot);
    if (status === null || String(status).trim() !== '') return '';
  }
  if (!fs.existsSync(path.join(repoRoot, 'AGENTS.md')) || !fs.existsSync(path.join(repoRoot, 'app', 'package.json'))) {
    return '';
  }
  return resolveFullSha(env, repoRoot, gitRevParse);
}

function resolveFullSha(env, repoRoot, gitRevParse) {
  const fromEnv =
    env && typeof env.VERCEL_GIT_COMMIT_SHA === 'string' ? env.VERCEL_GIT_COMMIT_SHA.trim() : '';
  const sha = fromEnv || gitRevParse(['HEAD'], repoRoot);
  return /^[0-9a-f]{40}$/i.test(sha) ? sha.toLowerCase() : '';
}

function buildGithubHeaders(env) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'intex-dashboard-build',
  };
  const token =
    env && typeof env.GITHUB_TOKEN === 'string' ? env.GITHUB_TOKEN.trim() : '';
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function safeErrorLabel(err, token) {
  let msg = '';
  if (err && typeof err.message === 'string') {
    msg = err.message;
  } else if (typeof err === 'string') {
    msg = err;
  } else {
    msg = 'request failed';
  }
  if (token) {
    msg = msg.split(token).join('[redacted]');
  }
  const cleaned = scrub(msg).replace(/\s+/g, ' ').trim();
  return cleaned.length > 100 ? `${cleaned.slice(0, 99)}…` : cleaned || 'request failed';
}

async function fetchGithubJson(fetchFn, url, headers, token) {
  if (typeof fetchFn !== 'function') {
    throw new Error('fetch unavailable');
  }
  const res = await fetchFn(url, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res || !res.ok) {
    const status = res && typeof res.status === 'number' ? res.status : 'error';
    throw new Error(`HTTP ${status}`);
  }
  if (typeof res.json === 'function') {
    return await res.json();
  }
  if (typeof res.text === 'function') {
    return JSON.parse(await res.text());
  }
  throw new Error('unreadable response');
}

function mapGithubPr(pr) {
  if (!pr || typeof pr !== 'object') return null;
  const rawState = String(pr.state || '').toLowerCase();
  let state = 'OPEN';
  if (pr.merged_at) {
    state = 'MERGED';
  } else if (rawState === 'closed') {
    state = 'CLOSED';
  }
  return {
    number: pr.number,
    title: typeof pr.title === 'string' ? pr.title : '',
    state,
    mergedAt: pr.merged_at || null,
    headRefName: pr.head && typeof pr.head.ref === 'string' ? pr.head.ref : '',
    baseRefName: pr.base && typeof pr.base.ref === 'string' ? pr.base.ref : '',
    url: typeof pr.html_url === 'string' ? pr.html_url : null,
    updatedAt: pr.updated_at || null,
    reviewDecision: '',
  };
}

function mapGithubCommit(c, branch) {
  const commitObj = c && c.commit && typeof c.commit === 'object' ? c.commit : {};
  const date =
    (commitObj.committer && typeof commitObj.committer.date === 'string'
      ? commitObj.committer.date
      : '') ||
    (commitObj.author && typeof commitObj.author.date === 'string' ? commitObj.author.date : '');
  const message = typeof commitObj.message === 'string' ? commitObj.message : '';
  const subject = message.split(/\r?\n/)[0].trim();
  const sha = typeof (c && c.sha) === 'string' ? c.sha.slice(0, 7) : '';

  return {
    sha,
    refs: branch,
    date,
    dateMT: formatMT(date),
    subject,
  };
}

async function fetchGithubPrs(fetchFn, headers, token) {
  const url = `${GITHUB_API_BASE}/pulls?state=all&per_page=50`;
  try {
    const data = await fetchGithubJson(fetchFn, url, headers, token);
    if (!Array.isArray(data)) {
      throw new Error('non-array PR response');
    }
    const items = data.map(mapGithubPr).filter(Boolean);
    return { items, error: null };
  } catch (err) {
    return {
      items: null,
      error: `live PR data unavailable (${safeErrorLabel(err, token)})`,
    };
  }
}

async function fetchGithubCommits(fetchFn, branch, headers, token) {
  const url = `${GITHUB_API_BASE}/commits?sha=${encodeURIComponent(branch)}&per_page=15`;
  try {
    const data = await fetchGithubJson(fetchFn, url, headers, token);
    if (!Array.isArray(data)) {
      throw new Error('non-array commit response');
    }
    const rows = data.map((c) => mapGithubCommit(c, branch));
    return { rows, error: null };
  } catch (err) {
    return {
      rows: null,
      error: `live commit data unavailable (${safeErrorLabel(err, token)})`,
    };
  }
}

function deepScrubPublic(value) {
  if (typeof value === 'string') {
    return scrubPublic(value);
  }
  if (Array.isArray(value)) {
    return value.map(deepScrubPublic);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = deepScrubPublic(v);
    }
    return out;
  }
  return value;
}

async function build(opts = {}) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const outDir = path.resolve(options.out || DEFAULT_OUT_DIR);
  const repoRoot = path.resolve(options.repoRoot || DEFAULT_REPO_ROOT);
  const fetchFn = options.fetchImpl !== undefined ? options.fetchImpl : globalThis.fetch;
  const env = options.env !== undefined ? options.env : process.env;
  const gitRevParse =
    typeof options.gitRevParse === 'function' ? options.gitRevParse : defaultGitRevParse;
  const gitStatus = typeof options.gitStatus === 'function' ? options.gitStatus : defaultGitStatus;
  const generatedDate = toDate(options.now);

  const ccText = readOptionalText(path.join(repoRoot, 'docs', 'COMMAND_CENTER.md'));
  const reqText = readOptionalText(path.join(repoRoot, 'docs', 'requirements.json'));
  const simpleMd = readOptionalText(path.join(DASHBOARD_DIR, 'data', 'simple-requirements.md')) || '';


  const branch = resolveBranch(env, repoRoot, gitRevParse);
  const commit = resolveCommit(env, repoRoot, gitRevParse);
  // Only a build of main reads evidence from its own checkout; other branches use the API.
  const localSha = resolveLocalSha(env, repoRoot, branch, gitRevParse, gitStatus);
  const headers = buildGithubHeaders(env);
  const token = env && typeof env.GITHUB_TOKEN === 'string' ? env.GITHUB_TOKEN.trim() : '';

  const [prRes, commitRes, deploy] = await Promise.all([
    fetchGithubPrs(fetchFn, headers, token),
    fetchGithubCommits(fetchFn, branch, headers, token),
    fetchHealth(fetchFn, () => generatedDate),
  ]);

  const generatedAtMT = formatMT(generatedDate);
  const rawState = assembleState({
    ccText,
    reqText,
    prsLive: prRes.items,
    prsError: prRes.error,
    commits: commitRes.rows,
    commitsError: commitRes.error,
    deploy, // checked once at build time; the page notes the check time
    branch,
    now: generatedDate,
    mode: 'static',
    build: {
      commit,
      branch,
      generatedAtMT,
    },
  });

  const parsedSimple = parseSimpleRequirements(simpleMd);
  const evidenceRules =
    options.evidenceRules !== undefined
      ? options.evidenceRules
      : loadEvidenceRules(path.join(DASHBOARD_DIR, 'data', 'evidence-rules.json'));
  const evidenceRes = await evaluateEvidence({
    checklist: parsedSimple,
    rules: evidenceRules,
    prs: prRes.items,
    prsError: prRes.error,
    fetchImpl: fetchFn,
    headers,
    token,
    localRoot: localSha ? repoRoot : null,
    localSha: localSha || null,
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    timeoutMs: FETCH_TIMEOUT_MS,
    now: generatedDate,
  });

  rawState.simpleChecklist = evidenceRes.checklist;
  rawState.submissionPortal =
    options.portal !== undefined
      ? normalizePortal(options.portal)
      : loadPortal(path.join(DASHBOARD_DIR, 'data', 'submission-portal.json'));
  if (Array.isArray(evidenceRes.warnings) && evidenceRes.warnings.length > 0) {
    rawState.warnings = Array.isArray(rawState.warnings) ? rawState.warnings : [];
    for (const w of evidenceRes.warnings) {
      if (!rawState.warnings.includes(w)) rawState.warnings.push(w);
    }
  }
  const scrubbedState = deepScrubPublic(rawState);
  const stateJson = `${JSON.stringify(scrubbedState, null, 2)}\n`;
  const indexHtml = renderStaticPage(scrubbedState, { now: generatedDate });

  // Second, independent gate (pattern list in scrub-check.js) before anything is written.
  const leaks = [
    ...findLeaks(indexHtml, 'index.html', { env }),
    ...findLeaks(stateJson, 'state.json', { env }),
  ];
  if (leaks.length > 0) {
    const err = new Error(`scrub-check found ${leaks.length} potential leak(s): ${leaks.map((l) => `${l.file} [${l.kind}]`).join('; ')}`);
    err.findings = leaks;
    throw err;
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const writtenFiles = [
    ['state.json', stateJson],
    ['index.html', indexHtml],
  ];

  const fileStats = [];
  for (const [name, content] of writtenFiles) {
    const dest = path.join(outDir, name);
    fs.writeFileSync(dest, content, 'utf8');
    fileStats.push({ name, bytes: Buffer.byteLength(content, 'utf8') });
  }

  const findings = scanDist(outDir, { env });
  if (findings.length > 0) {
    const detail = findings.map((f) => `${f.file} [${f.pattern}] ${f.sample}`).join('; ');
    const err = new Error(`scanDist found ${findings.length} potential leak(s): ${detail}`);
    err.findings = findings;
    throw err;
  }

  const reqCount =
    scrubbedState.panels && scrubbedState.panels.requirements
      ? scrubbedState.panels.requirements.total
      : 0;
  const prSource =
    scrubbedState.panels && scrubbedState.panels.prs ? scrubbedState.panels.prs.source : 'md';
  const commitCount =
    scrubbedState.panels &&
    scrubbedState.panels.commits &&
    Array.isArray(scrubbedState.panels.commits.rows)
      ? scrubbedState.panels.commits.rows.length
      : 0;

  const ev =
    scrubbedState.simpleChecklist && scrubbedState.simpleChecklist.evidence
      ? scrubbedState.simpleChecklist.evidence
      : { total: 0, tracked: 0, autoChecked: 0, autoPending: 0, unknown: 0, manual: 0 };

  const summary = {
    outDir,
    requirements: reqCount,
    prSource,
    commits: commitCount,
    evidence: ev,
    portal: (scrubbedState.submissionPortal && scrubbedState.submissionPortal.total) || 0,
    files: fileStats,
    findings: 0,
  };

  if (!options.quiet) {
    const filesSummary = fileStats.map((f) => `${f.name} (${f.bytes} B)`).join(', ');
    const mainTag = ev.mainShortSha ? ` main@${ev.mainShortSha}` : '';
    console.log(
      `build-static: requirements=${reqCount}, simpleChecklist=${(scrubbedState.simpleChecklist && scrubbedState.simpleChecklist.total) || 0} (auto=${ev.autoChecked}/${ev.tracked}, unknown=${ev.unknown}, manual=${ev.manual}${mainTag}), portal=${(scrubbedState.submissionPortal && scrubbedState.submissionPortal.total) || 0}, prSource=${prSource}, commits=${commitCount}, scanDist=0`
    );
    console.log(`build-static: wrote ${filesSummary}`);
  }

  return summary;
}

function parseCliArgs(argv) {
  let out = DEFAULT_OUT_DIR;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out' && argv[i + 1]) {
      out = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i].startsWith('--out=')) {
      out = path.resolve(argv[i].slice('--out='.length));
    }
  }
  return { out };
}

if (require.main === module) {
  const { out } = parseCliArgs(process.argv.slice(2));
  build({ out }).catch((err) => {
    console.error(`build-static failed: ${err && err.message ? err.message : String(err)}`);
    process.exit(1);
  });
}

module.exports = {
  build,
};
