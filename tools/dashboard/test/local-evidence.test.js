'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { evaluateEvidence } = require('../lib/evidence');
const { build } = require('../scripts/build-static');

const SHA = 'a'.repeat(40);
const NOW = new Date('2026-12-01T18:00:00.000Z');

function makeRepo(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'intex-local-evidence-'));
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text, 'utf8');
  }
  return root;
}

function checklist(ids) {
  return {
    title: 't',
    intro: '',
    total: ids.length,
    sections: [{ id: 's', title: 'S', items: ids.map((id) => ({ id, text: `Text ${id}`, checked: false })) }],
  };
}

function rule(id, clause) {
  return { id, text: `Text ${id}`, all: [clause] };
}

// Every GitHub call fails like a rate-limited, unauthenticated build machine.
function makeForbidden(calls) {
  return async (url) => {
    calls.push(url);
    return { ok: false, status: 403, text: async () => 'rate limited' };
  };
}

async function run(root, rules, extra = {}) {
  const calls = [];
  const res = await evaluateEvidence({
    checklist: checklist(Object.keys(rules)),
    rules,
    prs: null,
    prsError: 'live PR data unavailable (HTTP 403)',
    fetchImpl: makeForbidden(calls),
    localRoot: root,
    localSha: SHA,
    now: NOW,
    ...extra,
  });
  const byId = {};
  for (const it of res.checklist.sections[0].items) byId[it.id] = it;
  return { res, byId, calls };
}

describe('local evidence mode (build checkout of main)', () => {
  it('evaluates file, grep, route and dir-nonempty clauses from disk without any GitHub call', async () => {
    const root = makeRepo({
      'app/a.js': "router.post('/inquiries', h);\nconst x = 1;\nconst x2 = 1;\n",
      'docs/keep/one.md': 'hi',
    });
    fs.mkdirSync(path.join(root, 'docs', 'empty'), { recursive: true });
    try {
      const rules = {
        f1: rule('f1', { type: 'file', path: 'app/a.js' }),
        f2: rule('f2', { type: 'file', path: 'app/missing.js' }),
        g1: rule('g1', { type: 'grep', path: 'app/a.js', pattern: 'const x\\d?', minCount: 2 }),
        g2: rule('g2', { type: 'grep', path: 'app/a.js', pattern: 'nothing-here' }),
        r1: rule('r1', { type: 'route', path: 'app/a.js', route: '/inquiries', method: 'post' }),
        r2: rule('r2', { type: 'route', path: 'app/a.js', route: '/inquiries', method: 'get' }),
        d1: rule('d1', { type: 'dir-nonempty', prefix: 'docs/keep' }),
        d2: rule('d2', { type: 'dir-nonempty', prefix: 'docs/empty' }),
      };
      const { res, byId, calls } = await run(root, rules);
      assert.equal(calls.length, 0, 'no GitHub request in local mode');
      for (const id of ['f1', 'g1', 'r1', 'd1']) assert.equal(byId[id].status, 'pass', id);
      for (const id of ['f2', 'g2', 'r2', 'd2']) assert.equal(byId[id].status, 'fail', id);
      assert.equal(res.checklist.evidence.mainSha, SHA);
      assert.match(byId.f1.evidenceUrl, new RegExp(`/blob/${SHA}/app/a\\.js$`));
      assert.match(byId.d1.evidenceUrl, new RegExp(`/tree/${SHA}/docs/keep$`));
      assert.deepEqual(res.warnings, []);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('reads BUILD_ORDER.md locally', async () => {
    const md = '| Slice ID | Goal | Status |\n|---|---|---|\n| 1.1 | Do it | done |\n';
    const root = makeRepo({ 'docs/plans/BUILD_ORDER.md': md });
    try {
      const rules = { b1: rule('b1', { type: 'build-order', slice: '1.1' }) };
      const { byId, calls } = await run(root, rules);
      assert.equal(byId.b1.status, 'pass');
      assert.equal(calls.length, 0);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('PR API failure only blanks the pr-merged item, file rules still pass', async () => {
    const root = makeRepo({ 'app/a.js': 'x' });
    try {
      const rules = {
        f1: rule('f1', { type: 'file', path: 'app/a.js' }),
        p1: rule('p1', { type: 'pr-merged', numbers: [5] }),
      };
      const { res, byId } = await run(root, rules);
      assert.equal(byId.f1.status, 'pass');
      assert.equal(byId.p1.status, 'unknown');
      assert.equal(res.checklist.evidence.autoChecked, 1);
      assert.equal(res.checklist.evidence.unknown, 1);
      assert.ok(!res.warnings.some((w) => w.includes('main ref unavailable')));
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('fails closed to unknown when a local file cannot be read', async () => {
    const root = makeRepo({ 'app/a.js': 'x' });
    try {
      // In the tree, but a directory rather than a regular file.
      fs.mkdirSync(path.join(root, 'app', 'dir.js'));
      const rules = { g1: rule('g1', { type: 'grep', path: 'app/dir.js', pattern: 'x' }) };
      const { byId } = await run(root, rules);
      assert.equal(byId.g1.status, 'unknown');
      assert.equal(byId.g1.autoChecked, false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('fails closed to unknown when the checkout root is missing', async () => {
    const root = path.join(os.tmpdir(), 'intex-local-evidence-does-not-exist');
    const rules = { f1: rule('f1', { type: 'file', path: 'app/a.js' }) };
    const { byId, calls } = await run(root, rules);
    assert.equal(byId.f1.status, 'unknown');
    assert.equal(calls.length, 0);
  });

  it('rule text mismatch is still unknown in local mode', async () => {
    const root = makeRepo({ 'app/a.js': 'x' });
    try {
      const rules = { f1: { id: 'f1', text: 'Different text', all: [{ type: 'file', path: 'app/a.js' }] } };
      const { byId } = await run(root, rules);
      assert.equal(byId.f1.status, 'unknown');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('is ignored without a full 40-hex SHA (falls back to the API)', async () => {
    const root = makeRepo({ 'app/a.js': 'x' });
    try {
      const rules = { f1: rule('f1', { type: 'file', path: 'app/a.js' }) };
      const { byId, calls } = await run(root, rules, { localSha: 'abc123' });
      assert.equal(byId.f1.status, 'unknown');
      assert.ok(calls.length > 0);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('build-static local mode selection', () => {
  const MARKERS = { 'AGENTS.md': '# a', 'app/package.json': '{}', 'docs/requirements.json': '{}' };

  async function buildWith(env, { files = MARKERS, dirty = false } = {}) {
    const root = makeRepo(files);
    const out = path.join(root, 'out');
    const calls = [];
    try {
      await build({
        out,
        repoRoot: root,
        quiet: true,
        fetchImpl: makeForbidden(calls),
        env,
        gitRevParse: () => '',
        gitStatus: () => (dirty ? ' M file\n' : ''),
        now: NOW,
      });
      return calls;
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }

  const usedApiForEvidence = (calls) =>
    calls.some((u) => /\/git\/(ref|trees)\//.test(u) || u.includes('raw.githubusercontent') || u.includes('/contents/'));
  const prod = { VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'main', VERCEL_GIT_COMMIT_SHA: SHA };

  it('main on Vercel production (real rules): makes no ref, tree or contents API call', async () => {
    assert.equal(usedApiForEvidence(await buildWith(prod)), false);
  });

  it('main off Vercel with a clean tree uses local mode', async () => {
    const env = { VERCEL_GIT_COMMIT_REF: 'main', VERCEL_GIT_COMMIT_SHA: SHA };
    assert.equal(usedApiForEvidence(await buildWith(env)), false);
  });

  it('other branches keep using the GitHub API', async () => {
    const calls = await buildWith({ ...prod, VERCEL_GIT_COMMIT_REF: 'feat/something' });
    assert.ok(calls.some((u) => u.includes('/git/ref/heads/main')), calls.join('\n'));
  });

  it('main with no usable SHA falls back to the API', async () => {
    const calls = await buildWith({ VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'main' });
    assert.ok(calls.some((u) => u.includes('/git/ref/heads/main')));
  });

  it('a pull request id falls back to the API', async () => {
    const calls = await buildWith({ ...prod, VERCEL_GIT_PULL_REQUEST_ID: '12' });
    assert.ok(calls.some((u) => u.includes('/git/ref/heads/main')));
  });

  it('a dirty tree off Vercel falls back to the API', async () => {
    const env = { VERCEL_GIT_COMMIT_REF: 'main', VERCEL_GIT_COMMIT_SHA: SHA };
    const calls = await buildWith(env, { dirty: true });
    assert.ok(calls.some((u) => u.includes('/git/ref/heads/main')));
  });

  it('a partial checkout (no marker files) falls back to the API', async () => {
    const calls = await buildWith(prod, { files: { 'docs/requirements.json': '{}' } });
    assert.ok(calls.some((u) => u.includes('/git/ref/heads/main')));
  });
});

describe('local evidence error labels', () => {
  it('keeps absolute paths out of the warning and words it as local evidence', async () => {
    const root = makeRepo({ 'app/a.js': 'x' });
    try {
      fs.mkdirSync(path.join(root, 'app', 'dir.js'));
      const rules = { g1: rule('g1', { type: 'grep', path: 'app/dir.js', pattern: 'x' }) };
      const { res } = await run(root, rules);
      const text = res.warnings.join('\n');
      assert.match(text, /^Local evidence unavailable/);
      assert.ok(!text.includes(root), text);
      assert.ok(!text.includes(os.tmpdir()), text);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('does not walk dist directories', async () => {
    const root = makeRepo({ 'dist/x.js': 'x', 'app/a.js': 'x' });
    try {
      const rules = { f1: rule('f1', { type: 'file', path: 'dist/x.js' }) };
      const { byId } = await run(root, rules);
      assert.equal(byId.f1.status, 'fail');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
