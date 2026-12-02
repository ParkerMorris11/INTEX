'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { scrub, parseTable, stripInline, formatMT } = require('./util');
const { textHash } = require('./check-client');

const DEFAULT_OWNER = 'ParkerMorris11';
const DEFAULT_REPO = 'INTEX';
const DEFAULT_REF = 'main';
// Read from main (pinned to the same resolved main SHA). docs/next-plans is superseded.
const DEFAULT_BUILD_ORDER_REF = DEFAULT_REF;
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

function encodeRef(ref) {
  return String(ref || DEFAULT_REF)
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/');
}

function githubBlobUrl(filePath, ref = DEFAULT_REF, owner = DEFAULT_OWNER, repo = DEFAULT_REPO) {
  return `https://github.com/${owner}/${repo}/blob/${encodeRef(ref)}/${encodeRepoPath(filePath)}`;
}

function githubTreeUrl(prefix, ref = DEFAULT_REF, owner = DEFAULT_OWNER, repo = DEFAULT_REPO) {
  const cleanPrefix = String(prefix || '').replace(/^\/+/, '').replace(/\/+$/, '');
  return `https://github.com/${owner}/${repo}/tree/${encodeRef(ref)}/${encodeRepoPath(cleanPrefix)}`;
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

const LOCAL_SKIP_DIRS = new Set(['.git', 'node_modules', 'dist']);

// Lists every file and directory under root as repo-relative POSIX paths (like a git tree).
// Symlinks are skipped, never followed. Any read error throws so the caller fails closed.
function walkLocalTree(root) {
  const paths = new Set();
  const blobs = new Set();
  const stack = [''];
  while (stack.length) {
    const rel = stack.pop();
    const entries = fs.readdirSync(rel ? path.join(root, rel) : root, { withFileTypes: true });
    for (const entry of entries) {
      if (LOCAL_SKIP_DIRS.has(entry.name)) continue;
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        paths.add(childRel);
        stack.push(childRel);
      } else if (entry.isFile()) {
        paths.add(childRel);
        blobs.add(childRel);
      }
    }
  }
  return { paths, blobs };
}

// Local fs messages carry absolute build paths; only the error code may reach the public page.
function localErrorLabel(err) {
  const code = err && typeof err.code === 'string' && /^[A-Z0-9_]{1,30}$/.test(err.code) ? err.code : '';
  return code || 'read error';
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

function buildApiHeaders(inputHeaders, token) {
  const base = inputHeaders && typeof inputHeaders === 'object'
    ? { ...inputHeaders }
    : {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'intex-dashboard-build',
      };
  if (token) {
    const hasAuth = Object.keys(base).some((k) => k.toLowerCase() === 'authorization');
    if (!hasAuth) {
      base.Authorization = `Bearer ${token}`;
    }
  }
  return base;
}

async function evaluateEvidence(opts = {}) {
  const checklist = opts.checklist && typeof opts.checklist === 'object' ? opts.checklist : { sections: [] };
  const rules = opts.rules && typeof opts.rules === 'object' ? opts.rules : {};
  const prs = Array.isArray(opts.prs) ? opts.prs : null;
  const prsError = opts.prsError || null;
  const fetchFn = opts.fetchImpl;
  const token = typeof opts.token === 'string' ? opts.token.trim() : '';
  const apiHeaders = buildApiHeaders(opts.headers, token);
  const rawHeaders = { 'User-Agent': 'intex-dashboard-build' };
  const owner = opts.owner || DEFAULT_OWNER;
  const repo = opts.repo || DEFAULT_REPO;
  const timeoutMs = typeof opts.timeoutMs === 'number' ? opts.timeoutMs : DEFAULT_TIMEOUT_MS;
  const now = opts.now !== undefined ? opts.now : new Date();
  const checkedAtMT = formatMT(now);
  const apiBase = `https://api.github.com/repos/${owner}/${repo}`;
  // Local mode: the build's own checkout of main stands in for the GitHub API (file, grep,
  // route, dir-nonempty and BUILD_ORDER). Needs a repo root and the full checkout commit SHA.
  const localRoot =
    typeof opts.localRoot === 'string' && opts.localRoot && /^[0-9a-f]{40}$/i.test(String(opts.localSha || ''))
      ? path.resolve(opts.localRoot)
      : null;
  const localSha = localRoot ? String(opts.localSha).toLowerCase() : null;

  const warningSet = new Set();
  const addWarning = (w) => {
    if (w) warningSet.add(w);
  };

  let mainShaPromise = null;
  const treeCache = new Map();
  const fileCache = new Map();

  async function doFetch(url, reqHeaders) {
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

  const prCache = new Map();
  function getPr(num) {
    if (!prCache.has(num)) {
      prCache.set(num, (async () => {
        try {
          const res = await doFetch(`${apiBase}/pulls/${Number(num)}`, apiHeaders);
          if (res.status === 404) return { pr: null, error: null };
          if (!res.ok) throw new Error(`HTTP ${res.status || 'error'}`);
          const d = typeof res.json === 'function' ? await res.json() : JSON.parse(await res.text());
          if (!d || Number(d.number) !== Number(num)) throw new Error('malformed PR response');
          return {
            pr: {
              number: d.number,
              state: d.merged_at ? 'MERGED' : String(d.state || '').toUpperCase(),
              mergedAt: d.merged_at || null,
              baseRefName: d.base && d.base.ref ? d.base.ref : '',
              url: d.html_url || null,
            },
            error: null,
          };
        } catch (err) {
          return { pr: null, error: `PR #${Number(num)} unavailable (${safeErrorLabel(err, token)})` };
        }
      })());
    }
    return prCache.get(num);
  }

  function getMainSha() {
    if (!mainShaPromise) {
      if (localRoot) {
        mainShaPromise = Promise.resolve({ sha: localSha, error: null });
        return mainShaPromise;
      }
      mainShaPromise = (async () => {
        const url = `${apiBase}/git/ref/heads/${encodeURIComponent(DEFAULT_REF)}`;
        try {
          const res = await doFetch(url, apiHeaders);
          if (!res.ok) {
            throw new Error(`HTTP ${res.status || 'error'}`);
          }
          const data = typeof res.json === 'function' ? await res.json() : JSON.parse(await res.text());
          const sha =
            data && data.object && typeof data.object.sha === 'string'
              ? data.object.sha.trim()
              : '';
          if (!sha || /[\s/]/.test(sha)) {
            throw new Error('missing main commit sha');
          }
          return { sha, error: null };
        } catch (err) {
          return { sha: null, error: `main ref unavailable (${safeErrorLabel(err, token)})` };
        }
      })();
    }
    return mainShaPromise;
  }

  function getTree(ref) {
    const cleanRef = String(ref || DEFAULT_REF);
    if (!treeCache.has(cleanRef)) {
      treeCache.set(cleanRef, (async () => {
        let targetRef = cleanRef;
        if (cleanRef === DEFAULT_REF) {
          const mainRef = await getMainSha();
          if (mainRef.error || !mainRef.sha) {
            return {
              paths: null,
              blobs: null,
              sha: null,
              error: mainRef.error || 'main ref unavailable',
            };
          }
          targetRef = mainRef.sha;
        }

        if (localRoot && cleanRef === DEFAULT_REF) {
          try {
            const { paths, blobs } = walkLocalTree(localRoot);
            return { paths, blobs, sha: targetRef, error: null };
          } catch (err) {
            return {
              paths: null,
              blobs: null,
              sha: targetRef,
              error: `local repo tree unavailable (${localErrorLabel(err)})`,
            };
          }
        }

        const url = `${apiBase}/git/trees/${encodeRef(targetRef)}?recursive=1`;
        try {
          const res = await doFetch(url, apiHeaders);
          if (!res.ok) {
            throw new Error(`HTTP ${res.status || 'error'}`);
          }
          const data = typeof res.json === 'function' ? await res.json() : JSON.parse(await res.text());
          if (data && data.truncated === true) {
            return {
              paths: null,
              blobs: null,
              sha: targetRef,
              error: 'repo tree truncated',
            };
          }
          const entries = data && Array.isArray(data.tree) ? data.tree : null;
          if (!entries) {
            throw new Error('malformed git tree response');
          }
          const paths = new Set();
          const blobs = new Set();
          for (const entry of entries) {
            if (entry && typeof entry.path === 'string') {
              paths.add(entry.path);
              if (entry.type !== 'tree') {
                blobs.add(entry.path);
              }
            }
          }
          return { paths, blobs, sha: targetRef, error: null };
        } catch (err) {
          return {
            paths: null,
            blobs: null,
            sha: targetRef,
            error: `repo tree unavailable (${safeErrorLabel(err, token)})`,
          };
        }
      })());
    }
    return treeCache.get(cleanRef);
  }

  function getFileText(filePath, ref = DEFAULT_REF, fileOpts = {}) {
    const cleanRef = String(ref || DEFAULT_REF);
    const cleanPath = String(filePath || '').replace(/^\/+/, '');
    const checkTree = fileOpts.checkTree !== false;
    const key = `${cleanRef}:${cleanPath}:${checkTree ? '1' : '0'}`;
    if (!fileCache.has(key)) {
      fileCache.set(key, (async () => {
        let fetchRef = cleanRef;
        if (checkTree) {
          const tree = await getTree(cleanRef);
          if (tree.error) {
            return { text: null, notFound: false, sha: tree.sha || null, error: tree.error };
          }
          if (!tree.paths.has(cleanPath)) {
            return { text: null, notFound: true, sha: tree.sha || null, error: null };
          }
          fetchRef = tree.sha || cleanRef;
        } else if (cleanRef === DEFAULT_REF) {
          const mainRef = await getMainSha();
          if (mainRef.error || !mainRef.sha) {
            return { text: null, notFound: false, sha: null, error: mainRef.error || 'main ref unavailable' };
          }
          fetchRef = mainRef.sha;
        }

        if (localRoot && cleanRef === DEFAULT_REF) {
          try {
            const abs = path.resolve(localRoot, cleanPath);
            if (!cleanPath || !abs.startsWith(localRoot + path.sep)) {
              throw new Error('path outside repo');
            }
            const st = fs.lstatSync(abs);
            if (!st.isFile()) throw new Error('not a regular file');
            return { text: fs.readFileSync(abs, 'utf8'), notFound: false, sha: fetchRef, error: null };
          } catch (err) {
            if (!checkTree && err && err.code === 'ENOENT') {
              return { text: null, notFound: true, sha: fetchRef, error: null };
            }
            return {
              text: null,
              notFound: false,
              sha: fetchRef,
              error: `local repo file unavailable (${localErrorLabel(err)})`,
            };
          }
        }

        const encodedPath = encodeRepoPath(cleanPath);
        const encodedRef = encodeRef(fetchRef);
        // Use GitHub Contents API when authenticated (or forced in tests), and raw.githubusercontent.com
        // when unauthenticated so public builds don't exhaust the 60 req/hr REST API limit.
        const useApi = Boolean(token) || Boolean(opts.preferApiContents);
        const url = useApi
          ? `${apiBase}/contents/${encodedPath}?ref=${encodeURIComponent(fetchRef)}`
          : `https://raw.githubusercontent.com/${owner}/${repo}/${encodedRef}/${encodedPath}`;
        const reqHeaders = useApi ? apiHeaders : rawHeaders;

        try {
          const res = await doFetch(url, reqHeaders);
          if (!res.ok) {
            // For tree-checked files (known to exist in the tree), ANY non-2xx including 404
            // fails closed as an error (unknown) rather than a clean miss.
            if (!checkTree && res.status === 404) {
              return { text: null, notFound: true, sha: fetchRef, error: null };
            }
            throw new Error(`HTTP ${res.status || 'error'}`);
          }
          if (useApi) {
            const data = typeof res.json === 'function' ? await res.json() : JSON.parse(await res.text());
            if (typeof data === 'string') {
              return { text: data, notFound: false, sha: fetchRef, error: null };
            }
            if (data && typeof data.content === 'string') {
              const encoding = String(data.encoding || 'base64').toLowerCase();
              const text = encoding === 'base64'
                ? Buffer.from(data.content.replace(/\s+/g, ''), 'base64').toString('utf8')
                : data.content;
              return { text, notFound: false, sha: fetchRef, error: null };
            }
            throw new Error('unreadable file content');
          }
          const text = typeof res.text === 'function' ? await res.text() : '';
          return { text, notFound: false, sha: fetchRef, error: null };
        } catch (err) {
          return {
            text: null,
            notFound: false,
            sha: fetchRef,
            error: `repo file unavailable (${safeErrorLabel(err, token)})`,
          };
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
              error: file.error || null,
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
      if (tree.error) return { status: 'unknown', url: null, error: tree.error };
      const cleanPath = String(clause.path || '').replace(/^\/+/, '');
      if (tree.paths.has(cleanPath)) {
        return { status: 'pass', url: githubBlobUrl(cleanPath, tree.sha || ref, owner, repo) };
      }
      return { status: 'fail', url: null };
    }

    if (clause.type === 'dir-nonempty') {
      const tree = await getTree(ref);
      if (tree.error) return { status: 'unknown', url: null, error: tree.error };
      const cleanPrefix = String(clause.prefix || '').replace(/^\/+/, '').replace(/\/+$/, '');
      if (!cleanPrefix) return { status: 'fail', url: null };
      const prefixSlash = `${cleanPrefix}/`;
      for (const p of tree.blobs) {
        if (p.startsWith(prefixSlash) && p.length > prefixSlash.length) {
          return { status: 'pass', url: githubTreeUrl(cleanPrefix, tree.sha || ref, owner, repo) };
        }
      }
      return { status: 'fail', url: null };
    }

    if (clause.type === 'grep' || clause.type === 'route') {
      const cleanPath = String(clause.path || '').replace(/^\/+/, '');
      const file = await getFileText(cleanPath, ref, { checkTree: true });
      if (file.error) return { status: 'unknown', url: null, error: file.error };
      if (file.notFound || file.text == null) return { status: 'fail', url: null };

      let re;
      const wantsMinCount =
        clause.type === 'grep' &&
        typeof clause.minCount === 'number' &&
        Number.isFinite(clause.minCount);
      try {
        if (clause.type === 'route') {
          const methodPart = clause.method
            ? escapeRegex(String(clause.method).toLowerCase())
            : '(?:get|post|put|patch|delete|all|use)';
          re = new RegExp(`\\brouter\\.${methodPart}\\s*\\(\\s*['"]${escapeRegex(clause.route || '')}['"]`, 'm');
        } else {
          const rawFlags = String(clause.flags || '');
          const flags = wantsMinCount && !rawFlags.includes('g') ? `${rawFlags}g` : rawFlags;
          re = new RegExp(String(clause.pattern || ''), flags);
        }
      } catch {
        return { status: 'fail', url: null };
      }

      const matched = wantsMinCount
        ? [...file.text.matchAll(re)].length >= clause.minCount
        : re.test(file.text);

      if (matched) {
        return { status: 'pass', url: githubBlobUrl(cleanPath, file.sha || ref, owner, repo) };
      }
      return { status: 'fail', url: null };
    }

    if (clause.type === 'pr-merged') {
      if (!prs) {
        return { status: 'unknown', url: null, error: prsError || 'live PR data unavailable' };
      }
      const nums = Array.isArray(clause.numbers) ? clause.numbers.map(Number).filter(Number.isFinite) : [];
      if (!nums.length) return { status: 'fail', url: null };
      const matched = [];
      for (const num of nums) {
        // The bulk PR list only holds the newest page; look older PRs up one by one.
        let pr = prs.find((p) => p && Number(p.number) === num) || null;
        if (!pr) {
          const single = await getPr(num);
          if (single.error) return { status: 'unknown', url: null, error: single.error };
          pr = single.pr;
        }
        const ok =
          pr &&
          (pr.state === 'MERGED' || Boolean(pr.mergedAt)) &&
          (!clause.base || String(pr.baseRefName || '') === String(clause.base));
        if (!ok) return { status: 'fail', url: null };
        matched.push(pr);
      }
      const first = matched[0];
      return {
        status: 'pass',
        url: first.url || `https://github.com/${owner}/${repo}/pull/${first.number}`,
      };
    }

    if (clause.type === 'branch-merged' || clause.type === 'pr-title') {
      if (!prs) {
        return { status: 'unknown', url: null, error: prsError || 'live PR data unavailable' };
      }
      let re;
      try {
        re = new RegExp(String(clause.pattern || ''), String(clause.flags || 'i'));
      } catch {
        return { status: 'fail', url: null };
      }
      const found = prs.find((p) => {
        if (!p || !(p.state === 'MERGED' || Boolean(p.mergedAt))) return false;
        if (clause.base && String(p.baseRefName || '') !== String(clause.base)) return false;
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
        return { status: 'unknown', url: null, error: bo.error };
      }
      return { status: 'fail', url: null };
    }

    return { status: 'fail', url: null };
  }

  async function evalRule(rule) {
    const allClauses = Array.isArray(rule.all) ? rule.all : [];
    const anyClauses = Array.isArray(rule.any) ? rule.any : [];
    if (!allClauses.length && !anyClauses.length) {
      return {
        tracked: false,
        status: 'manual',
        autoChecked: false,
        unknown: false,
        manual: true,
        evidenceUrl: null,
        evidenceLabel: null,
      };
    }

    const [allResults, anyResults] = await Promise.all([
      Promise.all(allClauses.map(evalClause)),
      Promise.all(anyClauses.map(evalClause)),
    ]);

    const unkRes =
      allResults.find((r) => r.status === 'unknown') ||
      anyResults.find((r) => r.status === 'unknown');
    if (unkRes) {
      const source = String(unkRes.error || '').startsWith('local ') ? 'Local' : 'GitHub';
      addWarning(`${source} evidence unavailable (${unkRes.error}) — affected items marked unknown`);
      return {
        tracked: true,
        status: 'unknown',
        autoChecked: false,
        unknown: true,
        manual: false,
        evidenceUrl: null,
        evidenceLabel: null,
      };
    }

    if (allResults.some((r) => r.status !== 'pass')) {
      return {
        tracked: true,
        status: 'fail',
        autoChecked: false,
        unknown: false,
        manual: false,
        evidenceUrl: null,
        evidenceLabel: null,
      };
    }

    const urls = [];
    for (const r of allResults) {
      if (r.url) urls.push(r.url);
    }

    if (anyClauses.length) {
      const passRes = anyResults.find((r) => r.status === 'pass');
      if (!passRes) {
        return {
          tracked: true,
          status: 'fail',
          autoChecked: false,
          unknown: false,
          manual: false,
          evidenceUrl: null,
          evidenceLabel: null,
        };
      }
      if (passRes.url) urls.push(passRes.url);
    }

    const bestUrl = rule.url || pickPreferredUrl(urls, owner, repo);
    return {
      tracked: true,
      status: 'pass',
      autoChecked: true,
      unknown: false,
      manual: false,
      evidenceUrl: bestUrl,
      evidenceLabel: rule.label || 'Verified in repo',
    };
  }

  // Evaluate sections and items, preserving exact item order and ids.
  const sections = Array.isArray(checklist.sections) ? checklist.sections : [];
  const checklistIds = new Set(
    sections.flatMap((sec) => (sec.items || []).map((it) => it && it.id).filter(Boolean))
  );
  for (const ruleKey of Object.keys(rules)) {
    if (ruleKey.startsWith('_')) continue;
    if (!checklistIds.has(ruleKey)) {
      addWarning(`Evidence rule key "${ruleKey}" does not match any checklist item`);
    }
  }

  let total = 0;
  let tracked = 0;
  let autoCheckedCount = 0;
  let unknownCount = 0;
  let manualCount = 0;

  // Kick off read-only BUILD_ORDER fetch in parallel (skips quietly on any failure).
  const boFetch = typeof fetchFn === 'function' || localRoot ? getBuildOrder() : Promise.resolve({
    found: false, total: 0, done: 0, doneSlices: [], slices: [], error: null,
  });

  const evaluatedSections = await Promise.all(sections.map(async (sec) => {
    const items = await Promise.all((sec.items || []).map(async (it) => {
      total += 1;
      const hash = textHash(it.text);
      const hasRule = Object.prototype.hasOwnProperty.call(rules, it.id);
      const rule = hasRule ? rules[it.id] : null;
      if (!rule || typeof rule !== 'object') {
        manualCount += 1;
        return {
          id: it.id,
          text: it.text,
          textHash: hash,
          checked: Boolean(it.checked),
          tracked: false,
          status: 'manual',
          autoChecked: false,
          unknown: false,
          manual: true,
          evidenceUrl: null,
          evidenceLabel: null,
        };
      }

      if (rule.id && rule.id !== it.id) {
        tracked += 1;
        unknownCount += 1;
        addWarning(`Rule id mismatch for ${it.id} — marked unknown`);
        return {
          id: it.id,
          text: it.text,
          textHash: hash,
          checked: Boolean(it.checked),
          tracked: true,
          status: 'unknown',
          autoChecked: false,
          unknown: true,
          manual: false,
          evidenceUrl: null,
          evidenceLabel: null,
        };
      }

      if (typeof rule.text !== 'string' || rule.text !== it.text) {
        tracked += 1;
        unknownCount += 1;
        addWarning(`Rule text mismatch for ${it.id} — marked unknown`);
        return {
          id: it.id,
          text: it.text,
          textHash: hash,
          checked: Boolean(it.checked),
          tracked: true,
          status: 'unknown',
          autoChecked: false,
          unknown: true,
          manual: false,
          evidenceUrl: null,
          evidenceLabel: null,
        };
      }

      const res = await evalRule(rule);
      if (res.manual) {
        manualCount += 1;
      } else {
        tracked += 1;
        if (res.status === 'pass') autoCheckedCount += 1;
        else if (res.status === 'unknown') unknownCount += 1;
      }
      return {
        id: it.id,
        text: it.text,
        textHash: hash,
        checked: Boolean(it.checked),
        tracked: res.tracked,
        status: res.status,
        autoChecked: res.autoChecked,
        unknown: res.unknown,
        manual: res.manual,
        evidenceUrl: res.evidenceUrl,
        evidenceLabel: res.evidenceLabel,
      };
    }));
    return { ...sec, items };
  }));

  const [buildOrder, resolvedMain] = await Promise.all([
    boFetch,
    mainShaPromise ? mainShaPromise : Promise.resolve({ sha: null, error: null }),
  ]);
  const mainSha = resolvedMain && resolvedMain.sha ? resolvedMain.sha : null;
  const mainShortSha = mainSha ? mainSha.slice(0, 7) : null;
  const warnings = [...warningSet];
  const autoPending = tracked - autoCheckedCount - unknownCount;

  return {
    checklist: {
      ...checklist,
      sections: evaluatedSections,
      total,
      evidence: {
        total,
        tracked,
        autoChecked: autoCheckedCount,
        autoPending,
        unknown: unknownCount,
        manual: manualCount,
        mainSha,
        mainShortSha,
        checkedAtMT,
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
  githubTreeUrl,
};
