'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { parseSimpleRequirements } = require('../lib/simple-requirements');
const { textHash } = require('../lib/check-client');
const { formatMT } = require('../lib/util');
const {
  evaluateEvidence,
  loadEvidenceRules,
  parseBuildOrder,
  matchSliceInPr,
} = require('../lib/evidence');

// Token prefix assembled at runtime so no token-shaped literal sits in the source (scrub-check).
const FAKE_GHP = ['gh', 'p_'].join('');
const FAKE_SHA = 'bdb408810c72a5fbd2f4b7d38af34586ed2f03e3';
const FIXED_NOW = new Date('2026-12-01T18:00:00.000Z');

function makeChecklist(items) {
  return {
    title: 'Test checklist',
    intro: '',
    total: items.length,
    sections: [
      {
        id: 's-test',
        title: 'Test section',
        items: items.map((it) => ({
          id: it.id,
          text: it.text || `Text for ${it.id}`,
          checked: false,
        })),
      },
    ],
  };
}

function makeMockFetch({
  sha = FAKE_SHA,
  failRef = false,
  refStatus = 200,
  tree = [],
  treeEntries = null,
  truncated = false,
  failTree = false,
  treeStatus = 200,
  files = {},
  fileStatuses = {},
  failFiles = false,
  buildOrderMd = null,
  buildOrderStatus = 404,
  throwBuildOrder = false,
} = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, headers: (init && init.headers) || {} });

    if (url.includes('/git/ref/heads/main')) {
      if (failRef) throw new Error('ref failed ' + FAKE_GHP + 'secret12345678901234567890');
      if (refStatus !== 200) {
        return { ok: false, status: refStatus, text: async () => 'ref error' };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ object: { sha } }),
      };
    }

    if (url.includes('/git/trees/')) {
      if (failTree) throw new Error('tree failed ' + FAKE_GHP + 'secret12345678901234567890');
      if (treeStatus !== 200) {
        return { ok: false, status: treeStatus, text: async () => 'tree error' };
      }
      const entries = treeEntries || tree.map((p) => ({ path: p, type: 'blob' }));
      return {
        ok: true,
        status: 200,
        json: async () => ({ truncated, tree: entries }),
      };
    }

    if (url.includes('BUILD_ORDER.md')) {
      if (throwBuildOrder) {
        throw new Error('network error fetching BUILD_ORDER');
      }
      if (buildOrderMd === null) {
        return { ok: false, status: buildOrderStatus, text: async () => 'unavailable' };
      }
      if (url.includes('/contents/')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            encoding: 'base64',
            content: Buffer.from(buildOrderMd, 'utf8').toString('base64'),
          }),
        };
      }
      return { ok: true, status: 200, text: async () => buildOrderMd };
    }

    if (failFiles) {
      return { ok: false, status: 500, text: async () => 'server error' };
    }

    for (const [filePath, status] of Object.entries(fileStatuses)) {
      if (url.includes(filePath)) {
        return { ok: false, status, text: async () => `HTTP ${status}` };
      }
    }

    for (const [filePath, body] of Object.entries(files)) {
      if (url.includes(filePath)) {
        if (url.includes('/contents/')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              encoding: 'base64',
              content: Buffer.from(body, 'utf8').toString('base64'),
            }),
          };
        }
        return { ok: true, status: 200, text: async () => body };
      }
    }

    return { ok: false, status: 404, text: async () => 'Not Found' };
  };
  return { fetchImpl, calls };
}

describe('lib/evidence', () => {
  it('resolves main SHA once, pins tree & raw fetches, emits blob/tree/<sha> permalinks, and supports dir-nonempty, minCount grep, route, and pr-merged base', async () => {
    const checklist = makeChecklist([
      { id: 'i-file-hit', text: 'File exists' },
      { id: 'i-file-miss', text: 'File missing' },
      { id: 'i-dir-hit', text: 'Dir non-empty' },
      { id: 'i-dir-miss', text: 'Dir empty' },
      { id: 'i-grep-min-hit', text: 'SQL has >=3 tables' },
      { id: 'i-grep-min-miss', text: 'SQL has >=10 tables' },
      { id: 'i-route-hit', text: 'Route registered' },
      { id: 'i-pr-hit', text: 'PR #1 merged to main' },
      { id: 'i-pr-wrong-base', text: 'PR #2 merged to main' },
      { id: 'i-manual', text: 'Manual item' },
    ]);

    const rules = {
      'i-file-hit': {
        id: 'i-file-hit',
        text: 'File exists',
        label: 'Home view exists',
        all: [{ type: 'file', path: 'app/src/views/public/home.ejs' }],
      },
      'i-file-miss': {
        id: 'i-file-miss',
        text: 'File missing',
        label: 'Missing file',
        all: [{ type: 'file', path: 'app/src/views/public/missing.ejs' }],
      },
      'i-dir-hit': {
        id: 'i-dir-hit',
        text: 'Dir non-empty',
        label: 'SVG dir populated',
        all: [{ type: 'dir-nonempty', prefix: 'docs/branding/brand-guide-v1/kit/svg/' }],
      },
      'i-dir-miss': {
        id: 'i-dir-miss',
        text: 'Dir empty',
        label: 'Empty dir',
        all: [{ type: 'dir-nonempty', prefix: 'docs/empty-dir/' }],
      },
      'i-grep-min-hit': {
        id: 'i-grep-min-hit',
        text: 'SQL has >=3 tables',
        label: 'At least 3 CREATE TABLE statements',
        all: [{ type: 'grep', path: 'docs/is402/srca_init.sql', pattern: 'CREATE TABLE', flags: 'i', minCount: 3 }],
      },
      'i-grep-min-miss': {
        id: 'i-grep-min-miss',
        text: 'SQL has >=10 tables',
        label: 'At least 10 CREATE TABLE statements',
        all: [{ type: 'grep', path: 'docs/is402/srca_init.sql', pattern: 'CREATE TABLE', flags: 'i', minCount: 10 }],
      },
      'i-route-hit': {
        id: 'i-route-hit',
        text: 'Route registered',
        label: 'Home route',
        all: [{ type: 'route', path: 'app/src/routes/public/index.js', route: '/', method: 'get' }],
      },
      'i-pr-hit': {
        id: 'i-pr-hit',
        text: 'PR #1 merged to main',
        label: 'PR #1 merged into main',
        all: [{ type: 'pr-merged', numbers: [1], base: 'main' }],
      },
      'i-pr-wrong-base': {
        id: 'i-pr-wrong-base',
        text: 'PR #2 merged to main',
        label: 'PR #2 merged into main',
        all: [{ type: 'pr-merged', numbers: [2], base: 'main' }],
      },
    };

    const { fetchImpl, calls } = makeMockFetch({
      treeEntries: [
        { path: 'app/src/views/public/home.ejs', type: 'blob' },
        { path: 'app/src/routes/public/index.js', type: 'blob' },
        { path: 'docs/branding/brand-guide-v1/kit/svg/logo.svg', type: 'blob' },
        { path: 'docs/empty-dir', type: 'tree' },
        { path: 'docs/is402/srca_init.sql', type: 'blob' },
      ],
      files: {
        'app/src/routes/public/index.js': "router.get('/', handler);",
        'docs/is402/srca_init.sql': 'CREATE TABLE a ();\ncreate table b ();\nCREATE TABLE c ();',
      },
    });

    const prs = [
      {
        number: 1,
        state: 'MERGED',
        mergedAt: '2026-12-01T16:49:37Z',
        headRefName: 'feature/app-scaffold',
        baseRefName: 'main',
        title: 'App baseline',
        url: 'https://github.com/ParkerMorris11/INTEX/pull/1',
      },
      {
        number: 2,
        state: 'MERGED',
        mergedAt: '2026-12-01T14:00:00Z',
        headRefName: 'chore/is402-docs',
        baseRefName: 'feature/app-scaffold',
        title: 'IS 402 docs',
        url: 'https://github.com/ParkerMorris11/INTEX/pull/2',
      },
    ];

    const { checklist: out, warnings } = await evaluateEvidence({
      checklist,
      rules,
      prs,
      fetchImpl,
      now: FIXED_NOW,
    });

    assert.deepEqual(warnings, []);
    const byId = Object.fromEntries(out.sections[0].items.map((it) => [it.id, it]));

    // Exact item fields including textHash
    assert.equal(byId['i-file-hit'].textHash, textHash('File exists'));
    assert.equal(byId['i-file-hit'].status, 'pass');
    assert.equal(byId['i-file-hit'].tracked, true);
    assert.equal(byId['i-file-hit'].autoChecked, true);
    assert.equal(byId['i-file-hit'].unknown, false);
    assert.equal(byId['i-file-hit'].manual, false);
    assert.equal(
      byId['i-file-hit'].evidenceUrl,
      `https://github.com/ParkerMorris11/INTEX/blob/${FAKE_SHA}/app/src/views/public/home.ejs`
    );

    // dir-nonempty uses tree/<sha>/... permalink; empty tree-only dir fails
    assert.equal(byId['i-dir-hit'].status, 'pass');
    assert.equal(byId['i-dir-hit'].autoChecked, true);
    assert.equal(
      byId['i-dir-hit'].evidenceUrl,
      `https://github.com/ParkerMorris11/INTEX/tree/${FAKE_SHA}/docs/branding/brand-guide-v1/kit/svg`
    );
    assert.equal(byId['i-dir-miss'].status, 'fail');
    assert.equal(byId['i-dir-miss'].autoChecked, false);
    assert.equal(byId['i-dir-miss'].unknown, false);

    // minCount grep
    assert.equal(byId['i-grep-min-hit'].status, 'pass');
    assert.equal(byId['i-grep-min-hit'].autoChecked, true);
    assert.equal(
      byId['i-grep-min-hit'].evidenceUrl,
      `https://github.com/ParkerMorris11/INTEX/blob/${FAKE_SHA}/docs/is402/srca_init.sql`
    );
    assert.equal(byId['i-grep-min-miss'].status, 'fail');
    assert.equal(byId['i-grep-min-miss'].autoChecked, false);

    // route + pr-merged with base check
    assert.equal(byId['i-route-hit'].status, 'pass');
    assert.equal(byId['i-pr-hit'].status, 'pass');
    assert.equal(byId['i-pr-hit'].evidenceUrl, 'https://github.com/ParkerMorris11/INTEX/pull/1');
    assert.equal(byId['i-pr-wrong-base'].status, 'fail');
    assert.equal(byId['i-pr-wrong-base'].autoChecked, false);

    // Misses stay tracked, fail, not manual
    assert.equal(byId['i-file-miss'].status, 'fail');
    assert.equal(byId['i-file-miss'].tracked, true);
    assert.equal(byId['i-file-miss'].manual, false);

    // Manual item
    assert.equal(byId['i-manual'].status, 'manual');
    assert.equal(byId['i-manual'].tracked, false);
    assert.equal(byId['i-manual'].manual, true);
    assert.equal(byId['i-manual'].unknown, false);
    assert.equal(byId['i-manual'].textHash, textHash('Manual item'));

    // Single ref resolution, single SHA-pinned recursive tree call, unauthenticated raw fetches without Authorization header
    const refCalls = calls.filter((c) => c.url.includes('/git/ref/heads/main'));
    const treeCalls = calls.filter((c) => c.url.includes('/git/trees/'));
    const rawSqlCalls = calls.filter((c) => c.url.includes('docs/is402/srca_init.sql'));
    assert.equal(refCalls.length, 1);
    assert.equal(treeCalls.length, 1);
    assert.equal(treeCalls[0].url, `https://api.github.com/repos/ParkerMorris11/INTEX/git/trees/${FAKE_SHA}?recursive=1`);
    assert.equal(rawSqlCalls.length, 1, 'file fetch must be cached across multiple grep clauses');
    assert.equal(
      rawSqlCalls[0].url,
      `https://raw.githubusercontent.com/ParkerMorris11/INTEX/${FAKE_SHA}/docs/is402/srca_init.sql`
    );
    assert.equal(rawSqlCalls[0].headers.Authorization, undefined);

    // Exact evidence summary contract
    assert.deepEqual(out.evidence, {
      total: 10,
      tracked: 9,
      autoChecked: 5,
      autoPending: 4,
      unknown: 0,
      manual: 1,
      mainSha: FAKE_SHA,
      mainShortSha: FAKE_SHA.slice(0, 7),
      checkedAtMT: formatMT(FIXED_NOW),
      warnings: [],
    });
  });

  it('uses GitHub Contents API with Bearer header when token is provided', async () => {
    const checklist = makeChecklist([{ id: 'i-grep', text: 'Check route' }]);
    const rules = {
      'i-grep': {
        id: 'i-grep',
        text: 'Check route',
        label: 'Route exists',
        all: [{ type: 'grep', path: 'app/src/app.js', pattern: 'express' }],
      },
    };
    const fakeToken = FAKE_GHP + 'TestTokenValue1234567890abcdef';
    const { fetchImpl, calls } = makeMockFetch({
      tree: ['app/src/app.js'],
      files: { 'app/src/app.js': 'const express = require("express");' },
    });

    const { checklist: out } = await evaluateEvidence({
      checklist,
      rules,
      prs: [],
      fetchImpl,
      token: fakeToken,
      now: FIXED_NOW,
    });

    assert.equal(out.sections[0].items[0].status, 'pass');
    const contentCall = calls.find((c) => c.url.includes('/contents/app/src/app.js'));
    assert.ok(contentCall, 'expected Contents API call when token is set');
    assert.equal(
      contentCall.url,
      `https://api.github.com/repos/ParkerMorris11/INTEX/contents/app/src/app.js?ref=${FAKE_SHA}`
    );
    assert.equal(contentCall.headers.Authorization, `Bearer ${fakeToken}`);
  });

  it('fails closed to status unknown when git tree returns truncated: true', async () => {
    const checklist = makeChecklist([
      { id: 'i-file', text: 'File rule' },
      { id: 'i-dir', text: 'Dir rule' },
      { id: 'i-grep', text: 'Grep rule' },
      { id: 'i-pr', text: 'PR rule' },
    ]);
    const rules = {
      'i-file': { id: 'i-file', text: 'File rule', label: 'File', all: [{ type: 'file', path: 'a.js' }] },
      'i-dir': { id: 'i-dir', text: 'Dir rule', label: 'Dir', all: [{ type: 'dir-nonempty', prefix: 'docs/' }] },
      'i-grep': { id: 'i-grep', text: 'Grep rule', label: 'Grep', all: [{ type: 'grep', path: 'a.js', pattern: 'ok' }] },
      'i-pr': { id: 'i-pr', text: 'PR rule', label: 'PR', all: [{ type: 'pr-merged', numbers: [1], base: 'main' }] },
    };
    const { fetchImpl } = makeMockFetch({
      tree: ['a.js', 'docs/x.md'],
      truncated: true,
      files: { 'a.js': 'ok' },
    });
    const prs = [
      { number: 1, state: 'MERGED', mergedAt: '2026-12-01T16:49:37Z', baseRefName: 'main', url: 'https://github.com/ParkerMorris11/INTEX/pull/1' },
    ];

    const { checklist: out, warnings } = await evaluateEvidence({
      checklist,
      rules,
      prs,
      fetchImpl,
      now: FIXED_NOW,
    });

    const byId = Object.fromEntries(out.sections[0].items.map((it) => [it.id, it]));
    for (const id of ['i-file', 'i-dir', 'i-grep']) {
      assert.equal(byId[id].status, 'unknown', `${id} must be unknown on truncated tree`);
      assert.equal(byId[id].autoChecked, false);
      assert.equal(byId[id].unknown, true);
      assert.equal(byId[id].manual, false);
    }
    // Non-tree PR clause still passes cleanly
    assert.equal(byId['i-pr'].status, 'pass');
    assert.equal(byId['i-pr'].autoChecked, true);
    assert.ok(warnings.some((w) => w.includes('truncated')));
    assert.equal(out.evidence.unknown, 3);
    assert.equal(out.evidence.autoChecked, 1);
  });

  it('fails closed to status unknown when raw file fetch returns 404 or 403', async () => {
    const checklist = makeChecklist([
      { id: 'i-raw-404', text: 'Raw 404' },
      { id: 'i-raw-403', text: 'Raw 403' },
      { id: 'i-ok', text: 'File ok' },
    ]);
    const rules = {
      'i-raw-404': { id: 'i-raw-404', text: 'Raw 404', label: '404 file', all: [{ type: 'grep', path: 'a.js', pattern: 'x' }] },
      'i-raw-403': { id: 'i-raw-403', text: 'Raw 403', label: '403 file', all: [{ type: 'grep', path: 'b.js', pattern: 'y' }] },
      'i-ok': { id: 'i-ok', text: 'File ok', label: 'OK file', all: [{ type: 'file', path: 'c.js' }] },
    };
    const { fetchImpl } = makeMockFetch({
      tree: ['a.js', 'b.js', 'c.js'],
      fileStatuses: { 'a.js': 404, 'b.js': 403 },
    });

    const { checklist: out, warnings } = await evaluateEvidence({
      checklist,
      rules,
      prs: [],
      fetchImpl,
      now: FIXED_NOW,
    });

    const byId = Object.fromEntries(out.sections[0].items.map((it) => [it.id, it]));
    assert.equal(byId['i-raw-404'].status, 'unknown');
    assert.equal(byId['i-raw-404'].autoChecked, false);
    assert.equal(byId['i-raw-404'].unknown, true);
    assert.equal(byId['i-raw-403'].status, 'unknown');
    assert.equal(byId['i-raw-403'].autoChecked, false);
    assert.equal(byId['i-raw-403'].unknown, true);
    assert.equal(byId['i-ok'].status, 'pass');
    assert.equal(out.evidence.unknown, 2);
    assert.equal(out.evidence.autoChecked, 1);
    assert.ok(warnings.length >= 2);
  });

  it('never auto-checks on ref/tree/PR API failure and scrubs tokens from warnings', async () => {
    const checklist = makeChecklist([{ id: 'i-file', text: 'File rule' }, { id: 'i-pr', text: 'PR rule' }]);
    const rules = {
      'i-file': { id: 'i-file', text: 'File rule', label: 'File rule', all: [{ type: 'file', path: 'app/src/app.js' }] },
      'i-pr': { id: 'i-pr', text: 'PR rule', label: 'PR rule', all: [{ type: 'pr-merged', numbers: [1], base: 'main' }] },
    };
    const { fetchImpl } = makeMockFetch({ failRef: true });
    const { checklist: out, warnings } = await evaluateEvidence({
      checklist,
      rules,
      prs: null,
      prsError: 'live PR data unavailable (HTTP 503)',
      fetchImpl,
      token: FAKE_GHP + 'secret12345678901234567890',
      now: FIXED_NOW,
    });

    const items = out.sections[0].items;
    assert.equal(items[0].status, 'unknown');
    assert.equal(items[0].autoChecked, false);
    assert.equal(items[0].unknown, true);
    assert.equal(items[1].status, 'unknown');
    assert.equal(items[1].autoChecked, false);
    assert.equal(items[1].unknown, true);
    assert.ok(warnings.length >= 1, 'expected calm warning on API failure');
    for (const w of warnings) {
      assert.equal(w.includes('ghp_secret'), false, 'warning must never include token');
    }
    assert.equal(out.evidence.unknown, 2);
    assert.equal(out.evidence.autoChecked, 0);
    assert.equal(out.evidence.mainSha, null);
    assert.equal(out.evidence.mainShortSha, null);
  });

  it('marks item unknown and emits warning on rule text mismatch or orphan rule key', async () => {
    const checklist = makeChecklist([
      { id: 'i-mismatch', text: 'Current checklist text' },
      { id: 'i-good', text: 'Good text' },
    ]);
    const rules = {
      'i-mismatch': {
        id: 'i-mismatch',
        text: 'Stale old text',
        label: 'Stale rule',
        all: [{ type: 'file', path: 'a.js' }],
      },
      'i-good': {
        id: 'i-good',
        text: 'Good text',
        label: 'Good rule',
        all: [{ type: 'file', path: 'a.js' }],
      },
      'i-orphan': {
        id: 'i-orphan',
        text: 'Deleted item',
        label: 'Orphan rule',
        all: [{ type: 'file', path: 'a.js' }],
      },
    };
    const { fetchImpl } = makeMockFetch({ tree: ['a.js'] });
    const { checklist: out, warnings } = await evaluateEvidence({
      checklist,
      rules,
      prs: [],
      fetchImpl,
      now: FIXED_NOW,
    });

    const byId = Object.fromEntries(out.sections[0].items.map((it) => [it.id, it]));
    assert.equal(byId['i-mismatch'].status, 'unknown');
    assert.equal(byId['i-mismatch'].autoChecked, false);
    assert.equal(byId['i-mismatch'].unknown, true);
    assert.equal(byId['i-good'].status, 'pass');
    assert.equal(byId['i-good'].autoChecked, true);
    assert.ok(warnings.some((w) => w.includes('i-mismatch') && w.toLowerCase().includes('mismatch')));
    assert.ok(warnings.some((w) => w.includes('i-orphan')));
  });

  it('rule text still matches a hand-ticked "- [x]" line (checkbox is not part of the text) and carries checked', async () => {
    const checklist = parseSimpleRequirements('## T\n- [x] Good text\n- [ ] Other text\n');
    const rules = {
      's-t-1': { id: 's-t-1', text: 'Good text', label: 'Good rule', all: [{ type: 'file', path: 'a.js' }] },
    };
    const { fetchImpl } = makeMockFetch({ tree: [] });
    const { checklist: out, warnings } = await evaluateEvidence({
      checklist,
      rules,
      prs: [],
      fetchImpl,
      now: FIXED_NOW,
    });
    const [ruled, plain] = out.sections[0].items;
    assert.notEqual(ruled.status, 'unknown');
    assert.equal(ruled.checked, true);
    assert.equal(plain.checked, false);
    assert.ok(!warnings.some((w) => w.includes('mismatch')));
  });

  it('parses BUILD_ORDER.md when present and hides it quietly with zero warnings on 404, 403, or network error', async () => {
    const md = [
      '| # | Slice ID | Plan File | One-Line Goal | 20% Bucket(s) | Depends On | Owner / Model | Status |',
      '|---:|---|---|---|---|---|---|---|',
      '| 1 | `01.1` | plan.md | Fix DBML defects | IS 402 | None | Neon | done |',
      '| 2 | `11.3` | plan.md | Add submission zip script | IS 403 | None | Neon | not started |',
      '| 3 | `07.1` | plan.md | Add draft replies | IS 403 | None | Neon | not started |',
    ].join('\n');

    const prs = [
      { number: 25, state: 'MERGED', mergedAt: '2026-12-02T12:00:00Z', headRefName: 'feat/11.3-zip', title: 'Slice 11.3 submission zip', url: 'https://github.com/ParkerMorris11/INTEX/pull/25' },
    ];

    const parsed = parseBuildOrder(md, prs);
    assert.equal(parsed.found, true);
    assert.equal(parsed.total, 3);
    assert.equal(parsed.done, 2);
    assert.deepEqual(parsed.doneSlices.map((s) => s.id), ['01.1', '11.3']);
    assert.equal(matchSliceInPr('11.3', prs[0]), true);
    assert.equal(matchSliceInPr('07.1', prs[0]), false);

    // 404, 403, and network throw all return found:false with ZERO warnings
    for (const opts of [
      { buildOrderMd: null, buildOrderStatus: 404 },
      { buildOrderMd: null, buildOrderStatus: 403 },
      { throwBuildOrder: true },
    ]) {
      const mock = makeMockFetch(opts);
      const { checklist: out, warnings } = await evaluateEvidence({
        checklist: makeChecklist([{ id: 'i-manual', text: 'Manual' }]),
        rules: {},
        prs: [],
        fetchImpl: mock.fetchImpl,
        now: FIXED_NOW,
      });
      assert.deepEqual(out.buildOrder, { found: false, total: 0, done: 0, doneSlices: [] });
      assert.deepEqual(warnings, []);
    }
  });

  it('bundled evidence-rules.json has strictly 42 rules with exact id, exact text, required labels, and zero deploy clauses', () => {
    const md = fs.readFileSync(path.join(__dirname, '..', 'data', 'simple-requirements.md'), 'utf8');
    const checklist = parseSimpleRequirements(md);
    const rules = loadEvidenceRules(path.join(__dirname, '..', 'data', 'evidence-rules.json'));
    const byId = new Map(checklist.sections.flatMap((s) => s.items.map((i) => [i.id, i])));

    assert.equal(checklist.total, 115, 'expected 115 total items in simple-requirements.md');
    const ruleKeys = Object.keys(rules);
    assert.equal(ruleKeys.length, 42, 'expected strictly 42 auto-tracked rules in evidence-rules.json');

    for (const key of ruleKeys) {
      const item = byId.get(key);
      assert.ok(item, `rule key ${key} does not match any item in simple-requirements.md`);
      const r = rules[key];
      assert.equal(r.id, key, `rule ${key} must include matching id`);
      assert.equal(r.text, item.text, `rule ${key} text must exactly match simple-requirements.md`);
      const hasAll = Array.isArray(r.all) && r.all.length > 0;
      const hasAny = Array.isArray(r.any) && r.any.length > 0;
      assert.ok(hasAll || hasAny, `rule ${key} must define non-empty all or any clauses`);
      assert.ok(typeof r.label === 'string' && r.label.trim().length > 0, `rule ${key} must have a label`);

      const clauses = [...(r.all || []), ...(r.any || [])];
      for (const c of clauses) {
        assert.notEqual(c.type, 'deploy', `rule ${key} must not use deploy clauses`);
      }
    }

    // Specific required labels
    assert.equal(rules['s-ai-features-1'].label, 'rules engine; Bedrock off by default');
    assert.equal(rules['s-is-404-infrastructure-10'].label, 'IGW, no NAT');

    // Verify explicitly manual items stay manual (no rule)
    assert.equal(rules['s-other-1'], undefined, 'AI disclosure draft must stay manual');
    assert.equal(rules['s-other-2'], undefined, 'Peer evals must stay manual');
    assert.equal(rules['s-field-app-pwa-offline-first-9'], undefined, 'Airplane mode test must stay manual');
    assert.equal(rules['s-technical-security-handoff-8'], undefined, 'WCAG 2.2 AA must stay manual');
    assert.equal(rules['s-technical-security-handoff-11'], undefined, 'Staff member alone test must stay manual');
  });
});

describe('pr-merged: PRs older than the bulk list page', () => {
  const rules = {
    'i-pr': { id: 'i-pr', text: 'PR rule', label: 'PR', all: [{ type: 'pr-merged', numbers: [1], base: 'main' }] },
  };
  const checklist = () => makeChecklist([{ id: 'i-pr', text: 'PR rule' }]);
  const newer = [{ number: 60, state: 'MERGED', mergedAt: '2026-12-01T20:00:00Z', baseRefName: 'main' }];
  const single = (body, status = 200) => async (url) => {
    assert.match(String(url), /\/pulls\/1$/);
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };

  it('looks the PR up by number and passes when it merged into main', async () => {
    const { checklist: out } = await evaluateEvidence({
      checklist: checklist(), rules, prs: newer, now: FIXED_NOW,
      fetchImpl: single({ number: 1, state: 'closed', merged_at: '2026-12-01T16:49:37Z', base: { ref: 'main' }, html_url: 'https://github.com/ParkerMorris11/INTEX/pull/1' }),
    });
    const it0 = out.sections[0].items[0];
    assert.equal(it0.status, 'pass');
    assert.equal(it0.autoChecked, true);
  });

  it('fails closed to unknown (never checked) when the lookup errors', async () => {
    const { checklist: out, warnings } = await evaluateEvidence({
      checklist: checklist(), rules, prs: newer, now: FIXED_NOW,
      fetchImpl: async () => { throw new Error('network down'); },
    });
    const it0 = out.sections[0].items[0];
    assert.equal(it0.status, 'unknown');
    assert.equal(it0.autoChecked, false);
    assert.ok(warnings.some((w) => w.includes('PR #1 unavailable')));
  });

  it('fails when the looked-up PR is not merged', async () => {
    const { checklist: out } = await evaluateEvidence({
      checklist: checklist(), rules, prs: newer, now: FIXED_NOW,
      fetchImpl: single({ number: 1, state: 'open', merged_at: null, base: { ref: 'main' } }),
    });
    assert.equal(out.sections[0].items[0].status, 'fail');
  });
});
