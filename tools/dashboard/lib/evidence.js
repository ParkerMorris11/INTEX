'use strict';

const fs = require('node:fs');
const { scrub, parseTable, stripInline } = require('./util');

const DEFAULT_OWNER = 'ParkerMorris11';
const DEFAULT_REPO = 'INTEX';
const DEFAULT_REF = 'main';
const DEFAULT_BUILD_ORDER_REF = 'docs/next-plans';
const DEFAULT_BUILD_ORDER_PATH = 'docs/plans/BUILD_ORDER.md';
const DEFAULT_TIMEOUT_MS = 10_000;

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function encodeRepoPath(filePath) {
  return String(filePath || '')
    .replace(/^\/+/, '')
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function githubBlobUrl(filePath, ref = DEFAULT_REF, owner = DEFAULT_OWNER, repo = DEFAULT_REPO) {
  const cleanRef = String(ref || DEFAULT_REF)
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/');
  return `https://github.com/${owner}/${repo}/blob/${cleanRef}/${encodeRepoPath(filePath)}`;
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

function loadEvidenceRules(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const rules = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (k.startsWith('_')) continue;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        rules[k] = v;
      }
    }
    return rules;
  } catch {
    return {};
  }
}

function buildSliceRegex(sliceId) {
  const clean = String(sliceId || '').trim();
  if (!clean) return null;
  // Support matching both "01.1" and "1.1" as standalone slice tokens.
  const m = clean.match(/^0*(\d+)\.(\d+)$/);
  if (m) {
    return new RegExp(`(?<![0-9.])0?${m[1]}\\.${m[2]}(?![0-9.])`, 'i');
  }
  return new RegExp(`(?<![A-Za-z0-9.])${escapeRegex(clean)}(?![A-Za-z0-9.])`, 'i');
}

function matchSliceInPr(sliceId, pr) {
  if (!pr || typeof pr !== 'object') return false;
  const isMerged = pr.state === 'MERGED' || Boolean(pr.mergedAt);
  if (!isMerged) return false;
  const re = buildSliceRegex(sliceId);
  if (!re) return false;
  return re.test(String(pr.title || '')) || re.test(String(pr.headRefName || ''));
}

function parseBuildOrder(markdown, prs) {
  if (typeof markdown !== 'string' || !markdown.trim()) {
    return { found: false, total: 0, done: 0, doneSlices: [], slices: [] };
  }
  const mergedPrs = Array.isArray(prs)
    ? prs.filter((p) => p && (p.state === 'MERGED' || Boolean(p.mergedAt)))
    : [];

  // Find the Official Ordered PR Slice Sequence table (has "Slice ID" header).
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  let table = null;
  for (let i = 0; i < lines.length; i += 1) {
    if (/\|\s*Slice ID\s*\|/i.test(lines[i])) {
      table = parseTable(lines.slice(i));
      if (table) break;
    }
  }
  if (!table || !table.headers.length) {
    return { found: false, total: 0, done: 0, doneSlices: [], slices: [] };
  }

  const colIdx = (pattern) => table.headers.findIndex((h) => pattern.test(stripInline(h)));
  const iSlice = colIdx(/^slice\s*id$/i);
  const iGoal = colIdx(/goal/i);
  const iStatus = colIdx(/^status$/i);
  if (iSlice < 0) {
    return { found: false, total: 0, done: 0, doneSlices: [], slices: [] };
  }

  const slices = [];
  for (const row of table.rows) {
    const id = stripInline(row[iSlice] || '');
    if (!id) continue;
    const goal = iGoal >= 0 ? stripInline(row[iGoal] || '') : '';
    const status = iStatus >= 0 ? stripInline(row[iStatus] || '') : '';
    const statusDone = /\b(done|merged|complete|completed)\b/i.test(status);
    const matchedPr = mergedPrs.find((p) => matchSliceInPr(id, p)) || null;
    const done = statusDone || Boolean(matchedPr);
    slices.push({
      id,
      goal: goal.length > 110 ? `${goal.slice(0, 109)}…` : goal,
      status: matchedPr ? `merged (#${matchedPr.number})` : status || 'not started',
      done,
      prNumber: matchedPr ? matchedPr.number : null,
      prUrl: matchedPr ? matchedPr.url || null : null,
    });
  }

  const doneSlices = slices.filter((s) => s.done);
  return {
    found: slices.length > 0,
    total: slices.length,
    done: doneSlices.length,
    doneSlices,
    slices,
  };
}

function isGithubUrl(url, owner, repo) {
  return typeof url === 'string' && url.startsWith(`https://github.com/${owner}/${repo}/`);
}

function pickPreferredUrl(urls, owner, repo) {
  const valid = urls.filter((u) => typeof u === 'string' && u.length > 0);
  if (!valid.length) return null;
  const gh = valid.find((u) => isGithubUrl(u, owner, repo));
  return gh || valid[0];
}

async function evaluateEvidence(opts = {}) {
  const checklist = opts.checklist && typeof opts.checklist === 'object' ? opts.checklist : { sections: [] };
  const rules = opts.rules && typeof opts.rules === 'object' ? opts.rules : {};
  const prs = Array.isArray(opts.prs) ? opts.prs : null;
  const prsError = opts.prsError || null;
  const deploy = opts.deploy && typeof opts.deploy === 'object' ? opts.deploy : null;
  const fetchFn = opts.fetchImpl;
  const headers = opts.headers && typeof opts.headers === 'object' ? opts.headers : {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'intex-dashboard-build',
  };
  const token = typeof opts.token === 'string' ? opts.token.trim() : '';
  const owner = opts.owner || DEFAULT_OWNER;
  const repo = opts.repo || DEFAULT_REPO;
  const timeoutMs = typeof opts.timeoutMs === 'number' ? opts.timeoutMs : DEFAULT_TIMEOUT_MS;
  const apiBase = `https://api.github.com/repos/${owner}/${repo}`;

  const warningSet = new Set();
  const addWarning = (w) => {
    if (w) warningSet.add(w);
  };

  const treeCache = new Map();
  const fileCache = new Map();

  async function fetchJson(url, reqHeaders) {
    if (typeof fetchFn !== 'function') {
      throw new Error('fetch unavailable');
    }
    const res = await fetchFn(url, {
      method: 'GET',
      headers: reqHeaders,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res) throw new Error('empty response');
    return res;
  }

  function getTree(ref) {
    const cleanRef = String(ref || DEFAULT_REF);
    if (!treeCache.has(cleanRef)) {
      treeCache.set(cleanRef, (async () => {
        const encodedRef = cleanRef.split('/').map(encodeURIComponent).join('/');
        const url = `${apiBase}/git/trees/${encodedRef}?recursive=1`;
        try {
          const res = await fetchJson(url, headers);
          if (!res.ok) {
            throw new Error(`HTTP ${res.status || 'error'}`);
          }
          const data = typeof res.json === 'function' ? await res.json() : JSON.parse(await res.text());
          const entries = data && Array.isArray(data.tree) ? data.tree : null;
          if (!entries) {
            throw new Error('malformed git tree response');
          }
          const paths = new Set();
          for (const entry of entries) {
            if (entry && typeof entry.path === 'string') {
              paths.add(entry.path);
            }
          }
          return { paths, error: null };
        } catch (err) {
          return { paths: null, error: `repo tree unavailable (${safeErrorLabel(err, token)})` };
        }
      })());
    }
    return treeCache.get(cleanRef);
  }

  function getFileText(filePath, ref = DEFAULT_REF, fileOpts = {}) {
    const cleanRef = String(ref || DEFAULT_REF);
    const cleanPath = String(filePath || '').replace(/^\/+/, '');
    const key = `${cleanRef}:${cleanPath}`;
    if (!fileCache.has(key)) {
      fileCache.set(key, (async () => {
        // When checking main (or any tree-checked ref), avoid fetching missing files.
        if (fileOpts.checkTree !== false) {
          const tree = await getTree(cleanRef);
          if (tree.error) {
            return { text: null, notFound: false, error: tree.error };
          }
          if (!tree.paths.has(cleanPath)) {
            return { text: null, notFound: true, error: null };
          }
        }

        const encodedPath = encodeRepoPath(cleanPath);
        const encodedRef = cleanRef.split('/').map(encodeURIComponent).join('/');
        // Use GitHub Contents API when authenticated (or forced in tests), and raw.githubusercontent.com
        // when unauthenticated so public builds don't exhaust the 60 req/hr REST API limit.
        const useApi = Boolean(token) || Boolean(opts.preferApiContents);
        const url = useApi
          ? `${apiBase}/contents/${encodedPath}?ref=${encodeURIComponent(cleanRef)}`
          : `https://raw.githubusercontent.com/${owner}/${repo}/${encodedRef}/${encodedPath}`;
        const reqHeaders = useApi ? headers : { 'User-Agent': 'intex-dashboard-build' };

        try {
          const res = await fetchJson(url, reqHeaders);
          if (res.status === 404) {
            return { text: null, notFound: true, error: null };
          }
          if (!res.ok) {
            throw new Error(`HTTP ${res.status || 'error'}`);
          }
          if (useApi) {
            const data = typeof res.json === 'function' ? await res.json() : JSON.parse(await res.text());
            if (typeof data === 'string') {
              return { text: data, notFound: false, error: null };
            }
            if (data && typeof data.content === 'string') {
              const encoding = String(data.encoding || 'base64').toLowerCase();
              const text = encoding === 'base64'
                ? Buffer.from(data.content.replace(/\s+/g, ''), 'base64').toString('utf8')
                : data.content;
              return { text, notFound: false, error: null };
            }
            throw new Error('unreadable file content');
          }
          const text = typeof res.text === 'function' ? await res.text() : '';
          return { text, notFound: false, error: null };
        } catch (err) {
          return { text: null, notFound: false, error: `repo file unavailable (${safeErrorLabel(err, token)})` };
        }
      })());
    }
    return fileCache.get(key);
  }

  let buildOrderPromise = null;
  function getBuildOrder(ref = DEFAULT_BUILD_ORDER_REF, filePath = DEFAULT_BUILD_ORDER_PATH) {
    const key = `${ref}:${filePath}`;
    if (!buildOrderPromise || buildOrderPromise.key !== key) {
      buildOrderPromise = {
        key,
        promise: (async () => {
          const file = await getFileText(filePath, ref, { checkTree: false });
          if (file.notFound || file.text == null) {
            return {
              found: false,
              total: 0,
              done: 0,
              doneSlices: [],
              slices: [],
              error: file.notFound ? null : file.error,
            };
          }
          return { ...parseBuildOrder(file.text, prs), error: null };
        })(),
      };
    }
    return buildOrderPromise.promise;
  }

  async function evalClause(clause) {
    if (!clause || typeof clause !== 'object' || !clause.type) {
      return { status: 'fail', url: null };
    }
    const ref = clause.ref || DEFAULT_REF;

    if (clause.type === 'file') {
      const tree = await getTree(ref);
      if (tree.error) return { status: 'error', url: null, error: tree.error };
      const cleanPath = String(clause.path || '').replace(/^\/+/, '');
      if (tree.paths.has(cleanPath)) {
        return { status: 'pass', url: githubBlobUrl(cleanPath, ref, owner, repo) };
      }
      return { status: 'fail', url: null };
    }

    if (clause.type === 'grep' || clause.type === 'route') {
      const cleanPath = String(clause.path || '').replace(/^\/+/, '');
      const file = await getFileText(cleanPath, ref, { checkTree: true });
      if (file.error) return { status: 'error', url: null, error: file.error };
      if (file.notFound || file.text == null) return { status: 'fail', url: null };

      let re;
      try {
        if (clause.type === 'route') {
          const methodPart = clause.method
            ? escapeRegex(String(clause.method).toLowerCase())
            : '(?:get|post|put|patch|delete|all|use)';
          re = new RegExp(`\\brouter\\.${methodPart}\\s*\\(\\s*['"]${escapeRegex(clause.route || '')}['"]`, 'm');
        } else {
          re = new RegExp(String(clause.pattern || ''), String(clause.flags || ''));
        }
      } catch {
        return { status: 'fail', url: null };
      }
      if (re.test(file.text)) {
        return { status: 'pass', url: githubBlobUrl(cleanPath, ref, owner, repo) };
      }
      return { status: 'fail', url: null };
    }

    if (clause.type === 'pr-merged') {
      if (!prs) {
        return { status: 'error', url: null, error: prsError || 'live PR data unavailable' };
      }
      const nums = Array.isArray(clause.numbers) ? clause.numbers.map(Number).filter(Number.isFinite) : [];
      if (!nums.length) return { status: 'fail', url: null };
      const matched = [];
      for (const num of nums) {
        const found = prs.find((p) => p && Number(p.number) === num && (p.state === 'MERGED' || Boolean(p.mergedAt)));
        if (!found) return { status: 'fail', url: null };
        matched.push(found);
      }
      const first = matched[0];
      return {
        status: 'pass',
        url: first.url || `https://github.com/${owner}/${repo}/pull/${first.number}`,
      };
    }

    if (clause.type === 'branch-merged' || clause.type === 'pr-title') {
      if (!prs) {
        return { status: 'error', url: null, error: prsError || 'live PR data unavailable' };
      }
      let re;
      try {
        re = new RegExp(String(clause.pattern || ''), String(clause.flags || 'i'));
      } catch {
        return { status: 'fail', url: null };
      }
      const found = prs.find((p) => {
        if (!p || !(p.state === 'MERGED' || Boolean(p.mergedAt))) return false;
        if (clause.type === 'branch-merged') {
          return re.test(String(p.headRefName || ''));
        }
        return re.test(String(p.title || '')) || re.test(String(p.headRefName || ''));
      });
      if (found) {
        return {
          status: 'pass',
          url: found.url || `https://github.com/${owner}/${repo}/pull/${found.number}`,
        };
      }
      return { status: 'fail', url: null };
    }

    if (clause.type === 'build-order') {
      const sliceId = String(clause.slice || '').trim();
      if (!sliceId) return { status: 'fail', url: null };
      const boRef = clause.ref || DEFAULT_BUILD_ORDER_REF;
      const boPath = clause.path || DEFAULT_BUILD_ORDER_PATH;
      const bo = await getBuildOrder(boRef, boPath);
      const foundSlice = bo.slices.find((s) => s.id === sliceId);
      if (foundSlice && foundSlice.done) {
        return {
          status: 'pass',
          url: foundSlice.prUrl || githubBlobUrl(boPath, boRef, owner, repo),
        };
      }
      // Also check merged PRs even if BUILD_ORDER.md was missing/404.
      if (prs) {
        const matchedPr = prs.find((p) => matchSliceInPr(sliceId, p));
        if (matchedPr) {
          return {
            status: 'pass',
            url: matchedPr.url || `https://github.com/${owner}/${repo}/pull/${matchedPr.number}`,
          };
        }
      }
      if (bo.error && !prs) {
        return { status: 'error', url: null, error: bo.error };
      }
      return { status: 'fail', url: null };
    }

    if (clause.type === 'deploy') {
      const field = clause.field || 'ok';
      if (deploy && Boolean(deploy[field])) {
        return { status: 'pass', url: deploy.url || 'https://srca.life/health' };
      }
      return { status: 'fail', url: null };
    }

    return { status: 'fail', url: null };
  }

  async function evalRule(rule) {
    const allClauses = Array.isArray(rule.all) ? rule.all : [];
    const anyClauses = Array.isArray(rule.any) ? rule.any : [];
    if (!allClauses.length && !anyClauses.length) {
      return { autoChecked: false, manual: true, evidenceUrl: null, evidenceLabel: null };
    }

    const urls = [];
    if (allClauses.length) {
      const allResults = await Promise.all(allClauses.map(evalClause));
      const errRes = allResults.find((r) => r.status === 'error');
      if (errRes) {
        addWarning(`GitHub evidence unavailable (${errRes.error}) — affected items left manual`);
        return { autoChecked: false, manual: true, evidenceUrl: null, evidenceLabel: null };
      }
      if (allResults.some((r) => r.status !== 'pass')) {
        return { autoChecked: false, manual: false, evidenceUrl: null, evidenceLabel: null };
      }
      for (const r of allResults) {
        if (r.url) urls.push(r.url);
      }
    }

    if (anyClauses.length) {
      const anyResults = await Promise.all(anyClauses.map(evalClause));
      const passRes = anyResults.find((r) => r.status === 'pass');
      if (passRes) {
        if (passRes.url) urls.push(passRes.url);
      } else {
        const errRes = anyResults.find((r) => r.status === 'error');
        if (errRes) {
          addWarning(`GitHub evidence unavailable (${errRes.error}) — affected items left manual`);
          return { autoChecked: false, manual: true, evidenceUrl: null, evidenceLabel: null };
        }
        return { autoChecked: false, manual: false, evidenceUrl: null, evidenceLabel: null };
      }
    }

    const bestUrl = rule.url || pickPreferredUrl(urls, owner, repo);
    return {
      autoChecked: true,
      manual: false,
      evidenceUrl: bestUrl,
      evidenceLabel: rule.label || 'Verified in repo',
    };
  }

  // Evaluate sections and items, preserving exact item order and ids.
  const sections = Array.isArray(checklist.sections) ? checklist.sections : [];
  let total = 0;
  let tracked = 0;
  let autoCheckedCount = 0;
  let manualCount = 0;

  // Kick off BUILD_ORDER fetch in parallel (optional, skips quietly if missing).
  const boFetch = typeof fetchFn === 'function' ? getBuildOrder() : Promise.resolve({
    found: false, total: 0, done: 0, doneSlices: [], slices: [], error: null,
  });

  const evaluatedSections = await Promise.all(sections.map(async (sec) => {
    const items = await Promise.all((sec.items || []).map(async (it) => {
      total += 1;
      const rule = rules[it.id];
      if (!rule) {
        manualCount += 1;
        return {
          ...it,
          autoChecked: false,
          evidenceUrl: null,
          evidenceLabel: null,
          manual: true,
        };
      }
      const res = await evalRule(rule);
      if (res.manual) {
        manualCount += 1;
      } else {
        tracked += 1;
        if (res.autoChecked) autoCheckedCount += 1;
      }
      return {
        ...it,
        autoChecked: res.autoChecked,
        evidenceUrl: res.evidenceUrl,
        evidenceLabel: res.evidenceLabel,
        manual: res.manual,
      };
    }));
    return { ...sec, items };
  }));

  const buildOrder = await boFetch;
  const warnings = [...warningSet];

  return {
    checklist: {
      ...checklist,
      sections: evaluatedSections,
      total,
      evidence: {
        total,
        tracked,
        autoChecked: autoCheckedCount,
        autoPending: tracked - autoCheckedCount,
        manual: manualCount,
        warnings,
      },
      buildOrder: buildOrder.found
        ? {
            found: true,
            total: buildOrder.total,
            done: buildOrder.done,
            doneSlices: buildOrder.doneSlices.map((s) => ({
              id: s.id,
              goal: s.goal,
              status: s.status,
              prNumber: s.prNumber,
              prUrl: s.prUrl,
            })),
          }
        : { found: false, total: 0, done: 0, doneSlices: [] },
    },
    warnings,
  };
}

module.exports = {
  evaluateEvidence,
  loadEvidenceRules,
  parseBuildOrder,
  matchSliceInPr,
  githubBlobUrl,
};
