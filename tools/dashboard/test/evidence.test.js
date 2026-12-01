'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { parseSimpleRequirements } = require('../lib/simple-requirements');
const {
  evaluateEvidence,
  loadEvidenceRules,
  parseBuildOrder,
  matchSliceInPr,
} = require('../lib/evidence');

function makeChecklist(items) {
  return {
    title: 'Test checklist',
    intro: '',
    total: items.length,
    sections: [
      {
        id: 's-test',
        title: 'Test section',
        items: items.map((it) => ({ id: it.id, text: it.text || it.id, checked: false })),
      },
    ],
  };
}

function makeMockFetch({ tree = [], files = {}, buildOrderMd = null, failTree = false, failFiles = false } = {}) {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    if (url.includes('/git/trees/')) {
      if (failTree) throw new Error('tree failed ghp_secret12345678901234567890');
      return {
        ok: true,
        status: 200,
        json: async () => ({ tree: tree.map((p) => ({ path: p, type: 'blob' })) }),
      };
    }
    if (url.includes('BUILD_ORDER.md')) {
      if (buildOrderMd === null) {
        return { ok: false, status: 404, text: async () => 'Not Found' };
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
  it('evaluates file, grep, route, pr-merged, branch-merged, pr-title, and deploy rules and caches tree/file fetches', async () => {
    const checklist = makeChecklist([
      { id: 'i-file-hit' },
      { id: 'i-file-miss' },
      { id: 'i-grep-hit' },
      { id: 'i-grep-miss' },
      { id: 'i-route-hit' },
      { id: 'i-pr-hit' },
      { id: 'i-branch-hit' },
      { id: 'i-title-hit' },
      { id: 'i-deploy-hit' },
      { id: 'i-manual' },
    ]);

    const rules = {
      'i-file-hit': {
        label: 'Home view exists',
        all: [{ type: 'file', path: 'app/src/views/public/home.ejs' }],
      },
      'i-file-miss': {
        label: 'Missing file',
        all: [{ type: 'file', path: 'app/src/views/public/missing.ejs' }],
      },
      'i-grep-hit': {
        label: 'FORCE_HTTPS present',
        all: [{ type: 'grep', path: 'app/src/app.js', pattern: 'FORCE_HTTPS' }],
      },
      'i-grep-miss': {
        label: 'Missing pattern',
        all: [{ type: 'grep', path: 'app/src/app.js', pattern: 'DOES_NOT_EXIST' }],
      },
      'i-route-hit': {
        label: 'About route registered',
        all: [{ type: 'route', path: 'app/src/routes/public/index.js', route: '/about', method: 'get' }],
      },
      'i-pr-hit': {
        label: 'PR #1 merged',
        all: [{ type: 'pr-merged', numbers: [1] }],
      },
      'i-branch-hit': {
        label: 'Branch merged',
        all: [{ type: 'branch-merged', pattern: 'feat/wave1-secrets-mfa' }],
      },
      'i-title-hit': {
        label: 'Slice PR merged',
        all: [{ type: 'pr-title', pattern: '01\\.1' }],
      },
      'i-deploy-hit': {
        label: 'Live HTTPS + EB config',
        all: [
          { type: 'file', path: 'app/.ebextensions/01_node.config' },
          { type: 'deploy', field: 'ok' },
        ],
      },
    };

    const { fetchImpl, calls } = makeMockFetch({
      tree: [
        'app/src/views/public/home.ejs',
        'app/src/app.js',
        'app/src/routes/public/index.js',
        'app/.ebextensions/01_node.config',
      ],
      files: {
        'app/src/app.js': 'if (!env.FORCE_HTTPS) return next();',
        'app/src/routes/public/index.js': "router.get('/about', wrap(async (req, res) => {}));",
      },
    });

    const prs = [
      { number: 1, state: 'MERGED', mergedAt: '2026-12-01T16:49:37Z', headRefName: 'feature/app-scaffold', title: 'App baseline', url: 'https://github.com/ParkerMorris11/INTEX/pull/1' },
      { number: 4, state: 'MERGED', mergedAt: '2026-12-01T16:40:48Z', headRefName: 'feat/wave1-secrets-mfa', title: 'Wave 1 security', url: 'https://github.com/ParkerMorris11/INTEX/pull/4' },
      { number: 12, state: 'MERGED', mergedAt: '2026-12-01T18:00:00Z', headRefName: 'feat/erd-fix', title: '[01.1] Fix DBML defects', url: 'https://github.com/ParkerMorris11/INTEX/pull/12' },
    ];

    const { checklist: out, warnings } = await evaluateEvidence({
      checklist,
      rules,
      prs,
      deploy: { ok: true, url: 'https://srca.life/health' },
      fetchImpl,
    });

    const byId = Object.fromEntries(out.sections[0].items.map((it) => [it.id, it]));
    assert.equal(warnings.length, 0);

    // Hits
    assert.equal(byId['i-file-hit'].autoChecked, true);
    assert.equal(byId['i-file-hit'].manual, false);
    assert.equal(byId['i-file-hit'].evidenceUrl, 'https://github.com/ParkerMorris11/INTEX/blob/main/app/src/views/public/home.ejs');
    assert.equal(byId['i-grep-hit'].autoChecked, true);
    assert.equal(byId['i-route-hit'].autoChecked, true);
    assert.equal(byId['i-pr-hit'].autoChecked, true);
    assert.equal(byId['i-pr-hit'].evidenceUrl, 'https://github.com/ParkerMorris11/INTEX/pull/1');
    assert.equal(byId['i-branch-hit'].autoChecked, true);
    assert.equal(byId['i-title-hit'].autoChecked, true);
    assert.equal(byId['i-deploy-hit'].autoChecked, true);
    // Prefers GitHub blob URL over srca.life when both exist in `all`
    assert.equal(byId['i-deploy-hit'].evidenceUrl, 'https://github.com/ParkerMorris11/INTEX/blob/main/app/.ebextensions/01_node.config');

    // Misses stay auto-tracked (manual: false) but NOT autoChecked
    assert.equal(byId['i-file-miss'].autoChecked, false);
    assert.equal(byId['i-file-miss'].manual, false);
    assert.equal(byId['i-file-miss'].evidenceUrl, null);
    assert.equal(byId['i-grep-miss'].autoChecked, false);
    assert.equal(byId['i-grep-miss'].manual, false);

    // Manual-only item has no rule
    assert.equal(byId['i-manual'].autoChecked, false);
    assert.equal(byId['i-manual'].manual, true);

    // Tree fetched exactly ONCE; app/src/app.js fetched ONCE despite 2 grep clauses
    assert.equal(calls.filter((u) => u.includes('/git/trees/')).length, 1);
    assert.equal(calls.filter((u) => u.includes('app/src/app.js')).length, 1);

    // Summary counts
    assert.deepEqual(out.evidence, {
      total: 10,
      tracked: 9,
      autoChecked: 7,
      autoPending: 2,
      manual: 1,
      warnings: [],
    });
  });

  it('never auto-checks on API failure, leaves affected items manual, and scrubs tokens from warnings', async () => {
    const checklist = makeChecklist([{ id: 'i-file' }, { id: 'i-pr' }]);
    const rules = {
      'i-file': { label: 'File rule', all: [{ type: 'file', path: 'app/src/app.js' }] },
      'i-pr': { label: 'PR rule', all: [{ type: 'pr-merged', numbers: [1] }] },
    };
    const { fetchImpl } = makeMockFetch({ failTree: true });
    const { checklist: out, warnings } = await evaluateEvidence({
      checklist,
      rules,
      prs: null,
      prsError: 'live PR data unavailable (HTTP 503)',
      fetchImpl,
      token: 'ghp_secret12345678901234567890',
    });

    const items = out.sections[0].items;
    assert.equal(items[0].autoChecked, false);
    assert.equal(items[0].manual, true);
    assert.equal(items[1].autoChecked, false);
    assert.equal(items[1].manual, true);
    assert.ok(warnings.length >= 1, 'expected calm warning on API failure');
    for (const w of warnings) {
      assert.equal(w.includes('ghp_secret'), false, 'warning must never include token');
    }
    assert.equal(out.evidence.manual, 2);
    assert.equal(out.evidence.autoChecked, 0);
  });

  it('parses BUILD_ORDER.md and marks slices done from status or merged PRs, skipping quietly when missing', async () => {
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

    // Evaluate build-order clauses against mock fetch
    const checklist = makeChecklist([{ id: 'i-bo-done' }, { id: 'i-bo-pr' }, { id: 'i-bo-pending' }]);
    const rules = {
      'i-bo-done': { label: 'Slice 01.1', all: [{ type: 'build-order', slice: '01.1' }] },
      'i-bo-pr': { label: 'Slice 11.3', all: [{ type: 'build-order', slice: '11.3' }] },
      'i-bo-pending': { label: 'Slice 07.1', all: [{ type: 'build-order', slice: '07.1' }] },
    };
    const { fetchImpl } = makeMockFetch({ buildOrderMd: md });
    const { checklist: out } = await evaluateEvidence({ checklist, rules, prs, fetchImpl });
    const byId = Object.fromEntries(out.sections[0].items.map((it) => [it.id, it]));
    assert.equal(byId['i-bo-done'].autoChecked, true);
    assert.equal(byId['i-bo-pr'].autoChecked, true);
    assert.equal(byId['i-bo-pr'].evidenceUrl, 'https://github.com/ParkerMorris11/INTEX/pull/25');
    assert.equal(byId['i-bo-pending'].autoChecked, false);
    assert.equal(out.buildOrder.found, true);
    assert.equal(out.buildOrder.done, 2);

    // Missing BUILD_ORDER.md (404) skips quietly with zero warnings
    const missingFetch = makeMockFetch({ buildOrderMd: null });
    const { checklist: outMissing, warnings: warnMissing } = await evaluateEvidence({
      checklist: makeChecklist([{ id: 'i-bo-pending' }]),
      rules: { 'i-bo-pending': { label: 'Slice 07.1', all: [{ type: 'build-order', slice: '07.1' }] } },
      prs: [],
      fetchImpl: missingFetch.fetchImpl,
    });
    assert.equal(outMissing.sections[0].items[0].autoChecked, false);
    assert.equal(outMissing.buildOrder.found, false);
    assert.equal(warnMissing.length, 0);
  });

  it('bundled evidence-rules.json only references valid ids from simple-requirements.md', () => {
    const md = fs.readFileSync(path.join(__dirname, '..', 'data', 'simple-requirements.md'), 'utf8');
    const checklist = parseSimpleRequirements(md);
    const rules = loadEvidenceRules(path.join(__dirname, '..', 'data', 'evidence-rules.json'));
    const validIds = new Set(checklist.sections.flatMap((s) => s.items.map((i) => i.id)));

    const ruleKeys = Object.keys(rules);
    assert.equal(ruleKeys.length, 70, 'expected 70 auto-tracked rules in evidence-rules.json');
    for (const id of ruleKeys) {
      assert.ok(validIds.has(id), `rule key ${id} does not match any item in simple-requirements.md`);
      const r = rules[id];
      const hasAll = Array.isArray(r.all) && r.all.length > 0;
      const hasAny = Array.isArray(r.any) && r.any.length > 0;
      assert.ok(hasAll || hasAny, `rule ${id} must define non-empty all or any clauses`);
      assert.ok(typeof r.label === 'string' && r.label.trim().length > 0, `rule ${id} must have a label`);
    }
    // Verify explicitly manual items stay manual (no rule)
    assert.equal(rules['s-other-1'], undefined, 'AI disclosure draft must stay manual');
    assert.equal(rules['s-other-2'], undefined, 'Peer evals must stay manual');
    assert.equal(rules['s-field-app-pwa-offline-first-9'], undefined, 'Airplane mode test must stay manual');
    assert.equal(rules['s-technical-security-handoff-8'], undefined, 'WCAG 2.2 AA must stay manual');
    assert.equal(rules['s-technical-security-handoff-11'], undefined, 'Staff member alone test must stay manual');
  });
});
