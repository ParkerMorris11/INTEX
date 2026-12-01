'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const { scrub, formatMT } = require('./util');
const { parseCommandCenter } = require('./parse-command-center');
const { loadRequirements } = require('./requirements');
const { computeDueWindows } = require('./due');

const DEFAULT_REPO_ROOT = path.resolve(__dirname, '../../..');
const HEALTH_URL = 'https://srca.life/health';
const CACHE_TTL_MS = 10_000;
const EXEC_MAX_BUFFER = 4 * 1024 * 1024;
const HEALTH_BODY_MAX_BYTES = 64 * 1024;
const GH_TIMEOUT_MS = 15_000;
const GIT_TIMEOUT_MS = 10_000;
const HEALTH_TIMEOUT_MS = 5_000;

const GH_PR_FIELDS =
  'number,title,state,mergedAt,headRefName,baseRefName,url,reviewDecision,updatedAt';

const DB_KEYS = ['db', 'database', 'dbUp', 'db_up', 'dbOk'];
const DB_SUBKEYS = ['up', 'ok', 'status'];

const stateCache = new Map();

function defaultExec(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      {
        cwd: opts.cwd,
        timeout: opts.timeout,
        maxBuffer: EXEC_MAX_BUFFER,
        encoding: 'utf8',
        windowsHide: true,
      },
      (err, stdout, stderr) => {
        if (err) {
          if (stderr && !err.stderr) {
            err.stderr = stderr;
          }
          reject(err);
          return;
        }
        resolve(typeof stdout === 'string' ? stdout : String(stdout ?? ''));
      }
    );
  });
}

function toDate(val) {
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function shortReason(err, maxLen = 120) {
  if (!err) return 'unknown error';
  let raw = '';
  if (typeof err === 'string') {
    raw = err;
  } else {
    const stderr = typeof err.stderr === 'string' ? err.stderr.trim() : '';
    const msg = typeof err.message === 'string' ? err.message.trim() : '';
    const name = typeof err.name === 'string' ? err.name.trim() : '';
    const cause = err.cause;
    const causeDetail =
      cause && typeof cause === 'object'
        ? cause.code || cause.message || ''
        : typeof cause === 'string'
          ? cause
          : '';

    if (stderr) {
      raw = stderr;
    } else if (msg) {
      raw = name && name !== 'Error' && !msg.startsWith(name) ? `${name}: ${msg}` : msg;
      if (causeDetail && !raw.includes(causeDetail)) {
        raw = `${raw} (${causeDetail})`;
      }
    } else if (name) {
      raw = causeDetail ? `${name} (${causeDetail})` : name;
    } else {
      raw = String(err);
    }
  }

  // Always scrub before truncating so partial tokens cannot slip past regexes.
  const cleaned = scrub(raw).replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'unknown error';
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1)}…`;
}

function normalizeExecOutput(out) {
  if (typeof out === 'string') return out;
  if (out && typeof out.stdout === 'string') return out.stdout;
  return '';
}

async function readRepoFile(repoRoot, relPath) {
  const fullPath = path.join(repoRoot, ...relPath.split('/'));
  try {
    const content = await fs.readFile(fullPath, 'utf8');
    return { content, found: true, warning: null };
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return { content: null, found: false, warning: `${relPath} not found` };
    }
    return { content: null, found: false, warning: `${relPath} unreadable (${shortReason(err, 120)})` };
  }
}

function safeParseCommandCenter(md, warnings) {
  try {
    const parsed = parseCommandCenter(md);
    if (parsed && typeof parsed === 'object') {
      return {
        lastUpdated: parsed.lastUpdated ?? null,
        prs: parsed.prs && Array.isArray(parsed.prs.rows)
          ? parsed.prs
          : { found: false, rows: [] },
        nextUp: parsed.nextUp && Array.isArray(parsed.nextUp.items)
          ? parsed.nextUp
          : { found: false, items: [] },
        domains: parsed.domains && Array.isArray(parsed.domains.rows)
          ? parsed.domains
          : { found: false, rows: [] },
        log: parsed.log && Array.isArray(parsed.log.entries)
          ? parsed.log
          : { found: false, entries: [] },
      };
    }
  } catch (err) {
    warnings.push(`COMMAND_CENTER.md parse failed (${shortReason(err, 120)})`);
  }
  return {
    lastUpdated: null,
    prs: { found: false, rows: [] },
    nextUp: { found: false, items: [] },
    domains: { found: false, rows: [] },
    log: { found: false, entries: [] },
  };
}

function safeLoadRequirements(reqDoc, warnings) {
  if (!reqDoc || !reqDoc.found) {
    const empty = loadRequirements(null);
    if (reqDoc && reqDoc.warning) {
      empty.error = reqDoc.warning;
    }
    return empty;
  }

  try {
    const loaded = loadRequirements(reqDoc.content);
    if (loaded && typeof loaded === 'object') {
      if (!loaded.found) {
        warnings.push(scrub(loaded.error || 'docs/requirements.json invalid'));
      } else if (Array.isArray(loaded.invalid) && loaded.invalid.length > 0) {
        warnings.push(
          `docs/requirements.json has ${loaded.invalid.length} invalid requirement(s)`
        );
      }
      return loaded;
    }
  } catch (err) {
    const reason = shortReason(err, 120);
    warnings.push(`docs/requirements.json load failed (${reason})`);
    const empty = loadRequirements(null);
    empty.error = `requirements.json load failed (${reason})`;
    return empty;
  }

  warnings.push('docs/requirements.json invalid');
  return loadRequirements(null);
}

async function fetchGhPrs(execFn, repoRoot) {
  try {
    const raw = normalizeExecOutput(
      await execFn(
        'gh',
        ['pr', 'list', '--state', 'all', '--limit', '30', '--json', GH_PR_FIELDS],
        { cwd: repoRoot, timeout: GH_TIMEOUT_MS }
      )
    );
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('gh returned non-array JSON');
    }
    return { ok: true, items: parsed, warning: null };
  } catch (err) {
    return {
      ok: false,
      items: [],
      warning: `gh unavailable — showing COMMAND_CENTER.md values (${shortReason(err, 120)})`,
    };
  }
}

function cleanOptionalString(val) {
  if (val === null || val === undefined) return null;
  const s = scrub(String(val)).trim();
  return s.length > 0 ? s : null;
}

function mergePrRows(mdPrs, ghResult) {
  const mdRows = Array.isArray(mdPrs && mdPrs.rows) ? mdPrs.rows : [];

  if (!ghResult.ok) {
    const rows = mdRows
      .map((row) => ({
        number: Number(row.number),
        title: row.title ?? '',
        head: row.head ?? '',
        base: row.base ?? '',
        firstReview: row.firstReview ?? '',
        fixes: row.fixes ?? '',
        opusReview: row.opusReview ?? '',
        codexReview: row.codexReview ?? '',
        mergeNote: row.mergeNote ?? '',
        state: null,
        mergedAt: null,
        mergedAtMT: '—',
        url: null,
        reviewDecision: null,
        updatedAt: null,
        updatedAtMT: '—',
      }))
      .sort((a, b) => a.number - b.number);

    return {
      found: Boolean(mdPrs && mdPrs.found),
      source: 'md',
      rows,
    };
  }

  const ghByNumber = new Map();
  for (const item of ghResult.items) {
    if (!item || typeof item !== 'object') continue;
    const num = Number(item.number);
    if (Number.isInteger(num) && num > 0) {
      ghByNumber.set(num, item);
    }
  }

  const seen = new Set();
  const rows = [];

  for (const row of mdRows) {
    const num = Number.isInteger(row.number) ? row.number : Number(row.number);
    const hasValidNum = Number.isInteger(num) && num > 0;
    if (hasValidNum) seen.add(num);
    const gh = hasValidNum ? ghByNumber.get(num) : undefined;

    if (gh) {
      const mdTitle = typeof row.title === 'string' ? row.title.trim() : '';
      const mdHead = typeof row.head === 'string' ? row.head.trim() : '';
      const mdBase = typeof row.base === 'string' ? row.base.trim() : '';
      const mergedAt = cleanOptionalString(gh.mergedAt);
      const updatedAt = cleanOptionalString(gh.updatedAt);

      rows.push({
        number: num,
        title: mdTitle ? row.title : scrub(String(gh.title ?? '')).trim(),
        head: mdHead ? row.head : scrub(String(gh.headRefName ?? '')).trim(),
        base: mdBase ? row.base : scrub(String(gh.baseRefName ?? '')).trim(),
        firstReview: row.firstReview ?? '',
        fixes: row.fixes ?? '',
        opusReview: row.opusReview ?? '',
        codexReview: row.codexReview ?? '',
        mergeNote: row.mergeNote ?? '',
        state: cleanOptionalString(gh.state),
        mergedAt,
        mergedAtMT: mergedAt ? formatMT(mergedAt) : '—',
        url: cleanOptionalString(gh.url),
        reviewDecision: cleanOptionalString(gh.reviewDecision),
        updatedAt,
        updatedAtMT: updatedAt ? formatMT(updatedAt) : '—',
      });
    } else {
      rows.push({
        number: hasValidNum ? num : null,
        title: row.title ?? '',
        head: row.head ?? '',
        base: row.base ?? '',
        firstReview: row.firstReview ?? '',
        fixes: row.fixes ?? '',
        opusReview: row.opusReview ?? '',
        codexReview: row.codexReview ?? '',
        mergeNote: row.mergeNote ?? '',
        state: null,
        mergedAt: null,
        mergedAtMT: '—',
        url: null,
        reviewDecision: null,
        updatedAt: null,
        updatedAtMT: '—',
      });
    }
  }

  for (const [num, gh] of ghByNumber.entries()) {
    if (num >= 1 && num <= 9 && !seen.has(num)) {
      const mergedAt = cleanOptionalString(gh.mergedAt);
      const updatedAt = cleanOptionalString(gh.updatedAt);
      rows.push({
        number: num,
        title: scrub(String(gh.title ?? '')).trim(),
        head: scrub(String(gh.headRefName ?? '')).trim(),
        base: scrub(String(gh.baseRefName ?? '')).trim(),
        firstReview: '',
        fixes: '',
        opusReview: '',
        codexReview: '',
        mergeNote: '',
        state: cleanOptionalString(gh.state),
        mergedAt,
        mergedAtMT: mergedAt ? formatMT(mergedAt) : '—',
        url: cleanOptionalString(gh.url),
        reviewDecision: cleanOptionalString(gh.reviewDecision),
        updatedAt,
        updatedAtMT: updatedAt ? formatMT(updatedAt) : '—',
      });
    }
  }

  rows.sort((a, b) => a.number - b.number);

  return {
    found: Boolean((mdPrs && mdPrs.found) || rows.length > 0),
    source: 'gh+md',
    rows,
  };
}

function formatGitRefs(raw) {
  const scrubbed = scrub(String(raw ?? ''));
  const parts = scrubbed
    .split(', ')
    .map((part) => part.trim().replace(/^HEAD\s*->\s*/, '').trim())
    .filter((part) => part && part !== 'HEAD' && part !== 'origin/HEAD');
  return parts.length > 0 ? parts.join(', ') : '—';
}

function isValidGitRef(ref) {
  if (typeof ref !== 'string') return false;
  if (!ref || ref.startsWith('-') || ref === '@') return false;
  if (/[\s\x00-\x1f\x7f]/.test(ref)) return false;
  if (ref.includes('..') || ref.includes('@{') || ref.includes('//')) return false;
  if (ref.startsWith('/') || ref.endsWith('/') || ref.endsWith('.')) return false;
  if (/[~^:?*[\\]/.test(ref)) return false;
  const segments = ref.split('/');
  for (const seg of segments) {
    if (!seg || seg.startsWith('.') || seg.endsWith('.lock')) return false;
  }
  return true;
}

async function listValidGitRefs(execFn, repoRoot) {
  try {
    const raw = normalizeExecOutput(
      await execFn(
        'git',
        ['for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes'],
        { cwd: repoRoot, timeout: GIT_TIMEOUT_MS }
      )
    );
    const seen = new Set();
    const valid = [];
    for (const line of raw.split(/\r?\n/)) {
      const ref = line.trim();
      if (!ref || !isValidGitRef(ref)) continue;
      if (!seen.has(ref)) {
        seen.add(ref);
        valid.push(ref);
      }
    }
    return valid;
  } catch {
    return [];
  }
}

async function fetchGitCommits(execFn, repoRoot) {
  try {
    const validRefs = await listValidGitRefs(execFn, repoRoot);
    const refArgs = [...new Set([...validRefs, 'HEAD'])];
    const raw = normalizeExecOutput(
      await execFn(
        'git',
        ['log', '-n', '15', '--date=iso-strict', '--format=%h%x1f%D%x1f%ad%x1f%s', ...refArgs],
        { cwd: repoRoot, timeout: GIT_TIMEOUT_MS }
      )
    );
    const lines = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);
    const rows = lines.map((line) => {
      const parts = line.split('\x1f');
      const sha = scrub((parts[0] || '').trim());
      const refs = formatGitRefs(parts[1] || '');
      const date = scrub((parts[2] || '').trim());
      const dateMT = formatMT(date);
      const subject = scrub(parts.slice(3).join(' ').trim());
      return { sha, refs, date, dateMT, subject };
    });
    return {
      commits: { found: true, rows },
      warning: null,
    };
  } catch (err) {
    return {
      commits: { found: false, rows: [] },
      warning: `git log unavailable (${shortReason(err, 120)})`,
    };
  }
}

async function fetchGitBranch(execFn, repoRoot) {
  try {
    const raw = normalizeExecOutput(
      await execFn('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
        cwd: repoRoot,
        timeout: 5_000,
      })
    );
    const branch = scrub(raw.trim());
    return branch || null;
  } catch {
    return null;
  }
}

async function readCappedText(res, maxBytes = HEALTH_BODY_MAX_BYTES) {
  if (res && res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        const buf = Buffer.from(value);
        if (total + buf.length > maxBytes) {
          chunks.push(buf.subarray(0, maxBytes - total));
          total = maxBytes;
          await reader.cancel().catch(() => {});
          break;
        }
        chunks.push(buf);
        total += buf.length;
      }
    } finally {
      reader.releaseLock();
    }
    return Buffer.concat(chunks, total).toString('utf8');
  }

  if (res && typeof res.text === 'function') {
    const text = await res.text();
    if (typeof text !== 'string') return '';
    return Buffer.byteLength(text, 'utf8') > maxBytes
      ? Buffer.from(text, 'utf8').subarray(0, maxBytes).toString('utf8')
      : text;
  }

  return '';
}

function extractDbUp(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  let val;
  for (const key of DB_KEYS) {
    if (
      Object.prototype.hasOwnProperty.call(parsed, key) &&
      parsed[key] !== undefined &&
      parsed[key] !== null
    ) {
      val = parsed[key];
      break;
    }
  }

  if (val === undefined || val === null) {
    return null;
  }

  if (typeof val === 'object' && !Array.isArray(val)) {
    let subVal;
    for (const subKey of DB_SUBKEYS) {
      if (
        Object.prototype.hasOwnProperty.call(val, subKey) &&
        val[subKey] !== undefined &&
        val[subKey] !== null
      ) {
        subVal = val[subKey];
        break;
      }
    }
    val = subVal;
  }

  if (typeof val === 'boolean') {
    return val;
  }
  if (typeof val === 'string') {
    const cleaned = scrub(val).replace(/\s+/g, ' ').trim();
    return cleaned ? cleaned.slice(0, 40) : null;
  }
  return null;
}

async function fetchHealth(fetchFn, nowFn) {
  const start = performance.now();
  try {
    if (typeof fetchFn !== 'function') {
      throw new Error('fetch unavailable');
    }
    const res = await fetchFn(HEALTH_URL, {
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      redirect: 'follow',
      headers: { accept: 'application/json' },
    });

    let bodyText = '';
    try {
      bodyText = await readCappedText(res, HEALTH_BODY_MAX_BYTES);
    } catch {
      bodyText = '';
    }

    const responseMs = Math.max(0, Math.round(performance.now() - start));
    const checkedDate = toDate(typeof nowFn === 'function' ? nowFn() : new Date());

    let isApp = false;
    let dbUp = null;
    if (bodyText) {
      try {
        const parsed = JSON.parse(bodyText);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          isApp = true;
          dbUp = extractDbUp(parsed);
        }
      } catch {
        isApp = false;
        dbUp = null;
      }
    }

    const httpStatus = typeof res.status === 'number' ? res.status : null;
    const ok = Boolean(res.ok);

    let message;
    if (ok && isApp) {
      message = 'SR&C app is live';
    } else if (!ok) {
      message = `Responding with HTTP ${httpStatus ?? 'error'}`;
    } else {
      message = 'Responding, but not the SR&C app yet (default server page)';
    }

    return {
      url: HEALTH_URL,
      reachable: true,
      httpStatus,
      ok,
      isApp,
      dbUp,
      responseMs,
      checkedAt: checkedDate.toISOString(),
      checkedAtMT: formatMT(checkedDate),
      message,
      reason: null,
    };
  } catch (err) {
    const checkedDate = toDate(typeof nowFn === 'function' ? nowFn() : new Date());
    return {
      url: HEALTH_URL,
      reachable: false,
      httpStatus: null,
      ok: false,
      isApp: false,
      dbUp: null,
      responseMs: null,
      checkedAt: checkedDate.toISOString(),
      checkedAtMT: formatMT(checkedDate),
      message: 'Not deployed yet / unreachable',
      reason: shortReason(err, 120),
    };
  }
}

function findLastDeploy(logEntries, nextUpItems, prRows) {
  if (Array.isArray(logEntries)) {
    for (const entry of logEntries) {
      const text = entry && typeof entry.text === 'string' ? entry.text.trim() : '';
      if (text && /deploy/i.test(text)) {
        const when = entry && typeof entry.when === 'string' ? entry.when.trim() : '';
        return scrub(when ? `${when} · ${text}` : text);
      }
    }
  }

  if (Array.isArray(nextUpItems)) {
    for (const item of nextUpItems) {
      const text = item && typeof item.text === 'string' ? item.text.trim() : '';
      if (text && /deploy/i.test(text)) {
        return scrub(text);
      }
    }
  }

  if (Array.isArray(prRows)) {
    for (const row of prRows) {
      const note = row && typeof row.mergeNote === 'string' ? row.mergeNote.trim() : '';
      if (note && /deploy/i.test(note)) {
        return scrub(note);
      }
    }
  }

  return 'unknown';
}

function assembleState({
  ccText,
  ccWarning = null,
  reqText,
  reqWarning = null,
  prsLive = null,
  prsError = null,
  commits = null,
  commitsError = null,
  deploy = null,
  branch = null,
  now,
  mode = 'local',
  build = null,
  warnings: extraWarnings = null,
} = {}) {
  const generatedDate = toDate(typeof now === 'function' ? now() : now ?? new Date());
  const warnings = [];
  if (Array.isArray(extraWarnings)) {
    for (const w of extraWarnings) {
      if (typeof w === 'string' && w.trim()) {
        warnings.push(scrub(w.trim()));
      }
    }
  }

  let ccContent = '';
  if (ccText === null || ccText === undefined) {
    warnings.push(ccWarning ? scrub(String(ccWarning)) : 'docs/COMMAND_CENTER.md not found');
  } else {
    if (ccWarning) warnings.push(scrub(String(ccWarning)));
    ccContent = String(ccText);
  }

  let reqDoc;
  if (reqText === null || reqText === undefined) {
    const warn = reqWarning ? scrub(String(reqWarning)) : 'docs/requirements.json not found';
    warnings.push(warn);
    reqDoc = { found: false, content: null, warning: warn };
  } else {
    if (reqWarning) warnings.push(scrub(String(reqWarning)));
    reqDoc = { found: true, content: String(reqText), warning: null };
  }

  const cc = safeParseCommandCenter(ccContent, warnings);
  const requirements = safeLoadRequirements(reqDoc, warnings);

  const hasLivePrs = Array.isArray(prsLive);
  const ghResult = {
    ok: hasLivePrs,
    items: hasLivePrs ? prsLive : [],
    warning: prsError ? scrub(String(prsError)) : null,
  };
  if (ghResult.warning) {
    warnings.push(ghResult.warning);
  }

  const prs = mergePrRows(cc.prs, ghResult);

  if (commitsError) {
    warnings.push(scrub(String(commitsError)));
  }
  const commitsPanel = Array.isArray(commits)
    ? { found: true, rows: commits }
    : { found: false, rows: [] };

  const allReqItems =
    requirements && requirements.found && Array.isArray(requirements.classes)
      ? requirements.classes.flatMap((bucket) =>
          Array.isArray(bucket && bucket.requirements) ? bucket.requirements : []
        )
      : [];
  const due = computeDueWindows(allReqItems, generatedDate);

  const deployInput = deploy && typeof deploy === 'object' ? deploy : {};
  const lastDeploy =
    typeof deployInput.lastDeploy === 'string' && deployInput.lastDeploy.trim()
      ? scrub(deployInput.lastDeploy.trim())
      : findLastDeploy(cc.log.entries, cc.nextUp.items, prs.rows);

  const deployPanel = {
    url: HEALTH_URL,
    reachable: false,
    httpStatus: null,
    ok: false,
    isApp: false,
    dbUp: null,
    responseMs: null,
    checkedAt: null,
    checkedAtMT: '—',
    message: 'Status unknown',
    reason: null,
    ...deployInput,
    lastDeploy,
  };

  const resolvedMode = mode === 'static' ? 'static' : 'local';
  const resolvedBranch =
    typeof branch === 'string' && branch.trim() ? scrub(branch.trim()) : null;

  const state = {
    mode: resolvedMode,
    generatedAt: generatedDate.toISOString(),
    generatedAtMT: formatMT(generatedDate),
    branch: resolvedBranch,
    commandCenterUpdated: cc.lastUpdated,
    warnings,
    panels: {
      due,
      prs,
      nextUp: cc.nextUp,
      domains: cc.domains,
      requirements,
      deploy: deployPanel,
      log: cc.log,
      commits: commitsPanel,
    },
  };

  if (build && typeof build === 'object') {
    state.build = build;
  }

  return state;
}

async function getState(opts = {}) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const resolvedRoot = path.resolve(options.repoRoot || DEFAULT_REPO_ROOT);
  const execFn = typeof options.exec === 'function' ? options.exec : defaultExec;
  const fetchFn = options.fetchImpl !== undefined ? options.fetchImpl : globalThis.fetch;
  const nowFn = typeof options.now === 'function' ? options.now : () => new Date();
  const useCache = options.cache !== false;

  const generatedDate = toDate(nowFn());
  const nowMs = generatedDate.getTime();

  if (useCache) {
    const cached = stateCache.get(resolvedRoot);
    if (cached && nowMs >= cached.ts && nowMs - cached.ts < CACHE_TTL_MS) {
      return cached.state;
    }
  }

  try {
    const [ccDoc, reqDoc, ghResult, gitResult, branch, health] = await Promise.all([
      readRepoFile(resolvedRoot, 'docs/COMMAND_CENTER.md'),
      readRepoFile(resolvedRoot, 'docs/requirements.json'),
      fetchGhPrs(execFn, resolvedRoot),
      fetchGitCommits(execFn, resolvedRoot),
      fetchGitBranch(execFn, resolvedRoot),
      fetchHealth(fetchFn, nowFn),
    ]);

    const state = assembleState({
      ccText: ccDoc.found ? ccDoc.content : null,
      ccWarning: ccDoc.warning,
      reqText: reqDoc.found ? reqDoc.content : null,
      reqWarning: reqDoc.warning,
      prsLive: ghResult.ok ? ghResult.items : null,
      prsError: ghResult.warning,
      commits: gitResult.commits.found ? gitResult.commits.rows : null,
      commitsError: gitResult.warning,
      deploy: health,
      branch,
      now: generatedDate,
      mode: 'local',
    });

    if (useCache) {
      stateCache.set(resolvedRoot, { ts: nowMs, state });
    }

    return state;
  } catch (err) {
    const reason = shortReason(err, 120);
    return {
      mode: 'local',
      generatedAt: generatedDate.toISOString(),
      generatedAtMT: formatMT(generatedDate),
      branch: null,
      commandCenterUpdated: null,
      warnings: [`state collection failed (${reason})`],
      panels: {
        due: computeDueWindows([], generatedDate),
        prs: { found: false, source: 'md', rows: [] },
        nextUp: { found: false, items: [] },
        domains: { found: false, rows: [] },
        requirements: loadRequirements(null),
        deploy: {
          url: HEALTH_URL,
          reachable: false,
          httpStatus: null,
          ok: false,
          isApp: false,
          dbUp: null,
          responseMs: null,
          checkedAt: generatedDate.toISOString(),
          checkedAtMT: formatMT(generatedDate),
          message: 'Not deployed yet / unreachable',
          reason,
          lastDeploy: 'unknown',
        },
        log: { found: false, entries: [] },
        commits: { found: false, rows: [] },
      },
    };
  }
}

module.exports = {
  getState,
  assembleState,
  fetchHealth,
  isValidGitRef,
};
