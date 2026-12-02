'use strict';
const { fixtureRepoRoot } = require('./helpers/fixture-root');

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { build } = require('../scripts/build-static');
const { scanDist } = require('../scripts/scan-dist');

const FIXED_NOW = new Date('2026-12-01T15:30:00.000Z');
const FAKE_MAIN_SHA = 'bdb4088000000000000000000000000000000000';

const FAKE_PRS = [
  {
    number: 1,
    title: 'App baseline',
    state: 'open',
    merged_at: null,
    head: { ref: 'feature/app-scaffold' },
    base: { ref: 'main' },
    html_url: 'https://github.com/ParkerMorris11/INTEX/pull/1',
    updated_at: '2026-12-01T15:00:00Z',
  },
  {
    number: 2,
    title: 'IS 402 docs',
    state: 'closed',
    merged_at: '2026-12-01T14:00:00Z',
    head: { ref: 'chore/is402-docs' },
    base: { ref: 'feature/app-scaffold' },
    html_url: 'https://github.com/ParkerMorris11/INTEX/pull/2',
    updated_at: '2026-12-01T14:05:00Z',
  },
];

const FAKE_COMMITS = [
  {
    sha: '57efe19000000000000000000000000000000000',
    commit: {
      message: 'Add static dashboard build\n\nDetailed body line ignored',
      committer: { date: '2026-12-01T15:20:00Z' },
    },
  },
  {
    sha: 'a1b2c3d000000000000000000000000000000000',
    commit: {
      message: 'Wire due windows panel',
      author: { date: '2026-12-01T14:15:00Z' },
    },
  },
];

const FAKE_TREE = {
  truncated: false,
  tree: [
    { path: 'app/src/routes/public/index.js', type: 'blob' },
    { path: 'app/src/views/public/home.ejs', type: 'blob' },
  ],
};

describe('scripts/build-static', () => {
  it('writes index.html and state.json with 289 requirements, 42-rule auto evidence, two-column layout, and zero scanDist findings', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'intex-static-build-'));
    try {
      const requestedUrls = [];
      const fetchStub = async (url) => {
        requestedUrls.push(url);
        if (url.includes('/pulls')) {
          return { ok: true, status: 200, json: async () => FAKE_PRS };
        }
        if (url.includes('/commits/main')) {
          return { ok: true, status: 200, json: async () => ({ sha: FAKE_MAIN_SHA }) };
        }
        if (url.includes('/git/ref/heads/main')) {
          return { ok: true, status: 200, json: async () => ({ object: { sha: FAKE_MAIN_SHA } }) };
        }
        if (url.includes('/commits')) {
          return { ok: true, status: 200, json: async () => FAKE_COMMITS };
        }
        if (url.includes('/git/trees/')) {
          return { ok: true, status: 200, json: async () => FAKE_TREE };
        }
        if (url.includes('app/src/routes/public/index.js')) {
          return { ok: true, status: 200, text: async () => "router.get('/', handler);" };
        }
        if (url.includes('BUILD_ORDER.md')) {
          return { ok: false, status: 404, text: async () => 'Not Found' };
        }
        throw new Error(`Unexpected URL: ${url}`);
      };

      const summary = await build({
        out: tmpDir,
        fetchImpl: fetchStub,
        env: {
          VERCEL_GIT_COMMIT_REF: 'feat/project-dashboard',
          VERCEL_GIT_COMMIT_SHA: '57efe19abcdef0123456789',
        },
        now: FIXED_NOW,
        quiet: true,
      });

      // GitHub API: pulls + commits + main ref + main git tree (4 calls; file reads use raw.githubusercontent.com).
      assert.equal(requestedUrls.filter((u) => u.startsWith('https://api.github.com/')).length, 4);
      assert.ok(requestedUrls.includes('https://srca.life/health'));
      assert.equal(summary.requirements, 289);
      assert.equal(summary.prSource, 'gh+md');
      assert.equal(summary.commits, 2);
      assert.equal(summary.evidence.tracked, 42);
      assert.equal(summary.evidence.manual, 73);
      assert.equal(summary.evidence.autoChecked, 1, 's-public-site-1 should auto-check from mock tree + route');
      assert.equal(summary.evidence.mainShortSha, 'bdb4088');

      const indexPath = path.join(tmpDir, 'index.html');
      const statePath = path.join(tmpDir, 'state.json');

      assert.ok(fs.existsSync(indexPath), 'index.html must exist');
      assert.deepEqual(fs.readdirSync(tmpDir).sort(), ['index.html', 'state.json']);
      assert.ok(fs.existsSync(statePath), 'state.json must exist');

      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      assert.equal(state.mode, 'static');
      assert.equal(state.build.commit, '57efe19');
      assert.equal(state.build.branch, 'feat/project-dashboard');
      assert.deepEqual(
        Object.keys(state.panels).sort(),
        ['commits', 'deploy', 'domains', 'due', 'log', 'nextUp', 'prs', 'requirements']
      );
      assert.equal(state.panels.requirements.found, true);
      assert.equal(state.panels.requirements.total, 289);
      assert.equal(state.panels.prs.source, 'gh+md');
      assert.equal(state.panels.commits.rows.length, 2);
      assert.equal(state.panels.commits.rows[0].sha, '57efe19');
      assert.equal(state.panels.commits.rows[0].subject, 'Add static dashboard build');
      assert.equal(state.panels.deploy.reachable, false);
      assert.equal(state.panels.deploy.message, 'Not deployed yet / unreachable');

      const html = fs.readFileSync(indexPath, 'utf8');
      assert.ok(html.includes('data-theme="dark"'), 'hosted layout is render-static');
      assert.ok(html.includes('id="checklist"'), 'simple checklist is the main view');
      assert.ok(html.includes('id="sections"'), 'left collapsible sections column present');
      assert.ok(html.includes('id="progress-panel"'), 'right progress panel present');
      assert.ok(!html.includes('<dialog'), 'no modal dialogs for checklist sections');
      assert.ok(html.includes('id="check-overall-bar"'), 'overall percentage bar is present');
      assert.ok(html.includes('auto-checked against main@bdb4088'), 'main@sha stamp is shown');
      assert.ok(html.includes('id="due-strip"'), 'due today strip is present');
      assert.ok(html.includes('id="recently-done"'), 'recently done renders for merged PR #2');
      assert.equal((html.match(/<details class="sec-drop"/g) || []).length, 14, 'one collapsible section per checklist group');
      assert.ok(html.includes('<details class="more" id="more">'), 'secondary content is collapsed under More');
      assert.ok(html.includes('intex-407-simple-reqs-v2'), 'checkbox overrides use v2 localStorage');
      assert.ok(html.includes('data-id="s-public-site-1"'), 's-public-site-1 present');
      assert.ok(html.includes('data-auto="1" checked'), 'auto-verified item is pre-checked');
      assert.ok(html.includes('auto · on main'), 'auto badge renders');
      assert.equal(state.simpleChecklist.total, 115);
      assert.equal(state.simpleChecklist.sections.length, 14);
      assert.ok(html.includes('57efe19'), 'build commit is stamped on the page');
      assert.equal(html.includes('location.reload'), false);

      assert.deepEqual(scanDist(tmpDir, { env: {} }), []);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('forwards injected GITHUB_TOKEN as Bearer header and never leaks it into any dist file', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'intex-static-token-'));
    try {
      const fakeToken = ['gh', 'p_'].join('') + 'Z9y8X7w6V5u4'.repeat(3);
      const seenAuthHeaders = [];

      let healthAuth = 'not called';
      const fetchStub = async (url, init) => {
        if (url === 'https://srca.life/health') {
          healthAuth = init && init.headers ? init.headers.Authorization : undefined;
          throw new Error('offline in test');
        }
        seenAuthHeaders.push(init && init.headers ? init.headers.Authorization : undefined);
        if (url.includes('/pulls')) {
          return { ok: true, status: 200, json: async () => FAKE_PRS };
        }
        if (url.includes('/commits/main')) {
          return { ok: true, status: 200, json: async () => ({ sha: FAKE_MAIN_SHA }) };
        }
        if (url.includes('/git/ref/heads/main')) {
          return { ok: true, status: 200, json: async () => ({ object: { sha: FAKE_MAIN_SHA } }) };
        }
        if (url.includes('/commits')) {
          return { ok: true, status: 200, json: async () => FAKE_COMMITS };
        }
        if (url.includes('/git/trees/')) {
          return { ok: true, status: 200, json: async () => FAKE_TREE };
        }
        if (url.includes('/contents/app/src/routes/public/index.js')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              encoding: 'base64',
              content: Buffer.from("router.get('/', handler);", 'utf8').toString('base64'),
            }),
          };
        }
        if (url.includes('BUILD_ORDER.md')) {
          return { ok: false, status: 404, text: async () => 'Not Found' };
        }
        throw new Error(`Unexpected URL: ${url}`);
      };

      await build({
        out: tmpDir,
        fetchImpl: fetchStub,
        env: {
          GITHUB_TOKEN: fakeToken,
          VERCEL_GIT_COMMIT_REF: 'feat/project-dashboard',
          VERCEL_GIT_COMMIT_SHA: '57efe19000000000',
        },
        now: FIXED_NOW,
        quiet: true,
      });

      assert.ok(seenAuthHeaders.length >= 5, 'expected GitHub pulls, commits, main ref, tree, and contents requests');
      for (const h of seenAuthHeaders) {
        assert.equal(h, `Bearer ${fakeToken}`);
      }
      assert.equal(healthAuth, undefined, 'the GitHub token must never be sent to srca.life');

      for (const name of fs.readdirSync(tmpDir)) {
        const content = fs.readFileSync(path.join(tmpDir, name), 'utf8');
        assert.equal(content.includes(fakeToken), false, `token must be absent from ${name}`);
      }

      assert.deepEqual(scanDist(tmpDir, { env: { GITHUB_TOKEN: fakeToken } }), []);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('fails closed on API failure: 0 auto-checked, 42 unknown, 73 manual, and calm warning banner', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'intex-static-fail-'));
    try {
      const fetchReject = async () => {
        throw new Error('network down');
      };

      const summary = await build({
        out: tmpDir,
        fetchImpl: fetchReject,
        repoRoot: fixtureRepoRoot(),
        env: {
          VERCEL_GIT_COMMIT_REF: 'feat/project-dashboard',
          VERCEL_GIT_COMMIT_SHA: '57efe19000000000',
        },
        now: FIXED_NOW,
        quiet: true,
      });

      assert.equal(summary.prSource, 'md');
      assert.equal(summary.evidence.tracked, 42);
      assert.equal(summary.evidence.autoChecked, 0);
      assert.equal(summary.evidence.unknown, 42);
      assert.equal(summary.evidence.manual, 73);
      const state = JSON.parse(fs.readFileSync(path.join(tmpDir, 'state.json'), 'utf8'));
      assert.equal(state.panels.prs.source, 'md');
      assert.equal(state.panels.prs.rows.length, 9);
      assert.ok(
        state.warnings.some((w) => w.includes('live PR data unavailable')),
        `expected "live PR data unavailable" warning, got: ${JSON.stringify(state.warnings)}`
      );
      assert.ok(
        state.warnings.some((w) => w.includes('GitHub evidence unavailable')),
        `expected "GitHub evidence unavailable" warning, got: ${JSON.stringify(state.warnings)}`
      );
      const html = fs.readFileSync(path.join(tmpDir, 'index.html'), 'utf8');
      assert.ok(html.includes('class="ev-warn"'), 'expected calm evidence warning banner in HTML');
      assert.deepEqual(scanDist(tmpDir, { env: {} }), []);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
