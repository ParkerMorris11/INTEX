'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const { getState, assembleState } = require('../lib/sources');

const { fixtureRepoRoot } = require('./helpers/fixture-root');
const REPO_ROOT = fixtureRepoRoot();
const FIXED_NOW = () => new Date('2026-12-01T15:30:00.000Z');

const SAMPLE_GIT_LOG = [
  'a1b2c3d\x1fHEAD -> feat/project-dashboard, origin/feat/project-dashboard, origin/HEAD\x1f2026-12-01T08:25:00-07:00\x1fAdd dashboard architecture contract',
  'e4f5a6b\x1fHEAD, origin/main\x1f2026-12-01T07:10:00-07:00\x1fInitial app baseline',
].join('\n');

const SAMPLE_GIT_REFS = [
  'refs/heads/feat/project-dashboard',
  'refs/remotes/origin/main',
].join('\n');

function makeExecStub({
  ghOutput,
  ghError,
  gitLog = SAMPLE_GIT_LOG,
  gitRefs = SAMPLE_GIT_REFS,
  branch = 'feat/project-dashboard',
  onGitLog,
} = {}) {
  return async (cmd, args) => {
    if (cmd === 'gh') {
      if (ghError) throw ghError;
      return typeof ghOutput === 'string' ? ghOutput : JSON.stringify(ghOutput ?? []);
    }
    if (cmd === 'git' && args[0] === 'for-each-ref') {
      return gitRefs;
    }
    if (cmd === 'git' && args[0] === 'log') {
      if (typeof onGitLog === 'function') onGitLog(args);
      return gitLog;
    }
    if (cmd === 'git' && args[0] === 'rev-parse') {
      return `${branch}\n`;
    }
    throw new Error(`Unexpected command: ${cmd} ${args.join(' ')}`);
  };
}

function makeOkFetch(body = '{"status":"ok","db":"up"}', status = 200, ok = true) {
  return async () => ({
    status,
    ok,
    text: async () => body,
  });
}

describe('lib/sources getState', () => {
  it('merges gh PR JSON with COMMAND_CENTER.md rows (PR #1 MERGED, source gh+md, 9 rows)', async () => {
    const ghPrs = [
      {
        number: 1,
        title: 'PR #1 from gh',
        state: 'MERGED',
        mergedAt: '2026-12-01T15:00:00Z',
        headRefName: 'feature/app-scaffold',
        baseRefName: 'main',
        url: 'https://github.com/ParkerMorris11/INTEX/pull/1',
        reviewDecision: 'APPROVED',
        updatedAt: '2026-12-01T15:05:00Z',
      },
    ];

    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({ ghOutput: ghPrs }),
      fetchImpl: makeOkFetch(),
      now: FIXED_NOW,
      cache: false,
    });

    assert.equal(state.panels.prs.source, 'gh+md');
    assert.equal(state.panels.prs.found, true);
    assert.equal(state.panels.prs.rows.length, 9);

    const pr1 = state.panels.prs.rows.find((r) => r.number === 1);
    assert.ok(pr1, 'expected PR #1 row');
    assert.equal(pr1.state, 'MERGED');
    assert.equal(pr1.url, 'https://github.com/ParkerMorris11/INTEX/pull/1');
    assert.equal(pr1.reviewDecision, 'APPROVED');
    assert.equal(pr1.mergedAt, '2026-12-01T15:00:00Z');
    assert.match(pr1.mergedAtMT, /MT$/);
    assert.match(pr1.updatedAtMT, /MT$/);
    // Markdown title wins when non-empty
    assert.notEqual(pr1.title, 'PR #1 from gh');
    assert.ok(pr1.title.length > 0);
  });

  it('falls back to md when gh throws and scrubs leaked tokens from warnings', async () => {
    const GHP = ['gh', 'p_'].join(''); // assembled at runtime: no token-shaped literal in source
    const leakedToken = GHP + 'A1b2C3d4E5f6'.repeat(3);
    assert.equal(leakedToken.length, 40);

    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({
        ghError: new Error(`HTTP 401 bad credentials for token ${leakedToken}`),
      }),
      fetchImpl: makeOkFetch(),
      now: FIXED_NOW,
      cache: false,
    });

    assert.equal(state.panels.prs.source, 'md');
    assert.equal(state.panels.prs.rows.length, 9);
    assert.ok(
      state.warnings.some((w) => w.startsWith('gh unavailable')),
      `expected a warning starting with "gh unavailable", got: ${JSON.stringify(state.warnings)}`
    );
    assert.equal(state.panels.prs.rows[0].state, null);

    const serialized = JSON.stringify(state);
    assert.equal(
      serialized.includes(leakedToken),
      false,
      'leaked GitHub token must not appear anywhere in serialized state'
    );
    assert.equal(
      serialized.includes(GHP),
      false,
      'scrubbed state must not retain the GitHub token prefix of leaked token'
    );
  });

  it('reports unreachable deploy state when fetch rejects', async () => {
    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({ ghOutput: [] }),
      fetchImpl: async () => {
        throw new TypeError('fetch failed');
      },
      now: FIXED_NOW,
      cache: false,
    });

    const { deploy } = state.panels;
    assert.equal(deploy.url, 'https://srca.life/health');
    assert.equal(deploy.reachable, false);
    assert.equal(deploy.ok, false);
    assert.equal(deploy.isApp, false);
    assert.equal(deploy.httpStatus, null);
    assert.equal(deploy.message, 'Not deployed yet / unreachable');
    assert.equal(typeof deploy.reason, 'string');
    assert.ok(deploy.reason.length > 0);
    assert.match(deploy.checkedAtMT, /MT$/);
  });

  it('parses healthy deploy JSON response with isApp:true, dbUp, and responseMs', async () => {
    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({ ghOutput: [] }),
      fetchImpl: makeOkFetch('{"status":"ok","db":"up"}', 200, true),
      now: FIXED_NOW,
      cache: false,
    });

    const { deploy } = state.panels;
    assert.equal(deploy.reachable, true);
    assert.equal(deploy.ok, true);
    assert.equal(deploy.isApp, true);
    assert.equal(deploy.httpStatus, 200);
    assert.equal(deploy.dbUp, 'up');
    assert.equal(deploy.message, 'SR&C app is live');
    assert.equal(typeof deploy.responseMs, 'number');
    assert.ok(deploy.responseMs >= 0);
    assert.match(deploy.checkedAtMT, /MT$/);
  });

  it('flags HTTP 200 HTML default server page with isApp:false and non-app message', async () => {
    const ebHtml =
      '<!DOCTYPE html><html><head><title>Elastic Beanstalk</title></head><body>Congratulations!</body></html>';
    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({ ghOutput: [] }),
      fetchImpl: makeOkFetch(ebHtml, 200, true),
      now: FIXED_NOW,
      cache: false,
    });

    const { deploy } = state.panels;
    assert.equal(deploy.reachable, true);
    assert.equal(deploy.ok, true);
    assert.equal(deploy.isApp, false);
    assert.equal(deploy.httpStatus, 200);
    assert.equal(deploy.dbUp, null);
    assert.equal(deploy.message, 'Responding, but not the SR&C app yet (default server page)');
  });

  it('reports HTTP status message when reachable but not ok', async () => {
    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({ ghOutput: [] }),
      fetchImpl: makeOkFetch('{"status":"degraded","db":false}', 503, false),
      now: FIXED_NOW,
      cache: false,
    });

    const { deploy } = state.panels;
    assert.equal(deploy.reachable, true);
    assert.equal(deploy.ok, false);
    assert.equal(deploy.isApp, true);
    assert.equal(deploy.httpStatus, 503);
    assert.equal(deploy.dbUp, false);
    assert.equal(deploy.message, 'Responding with HTTP 503');
  });

  it('parses git log stub output into commit rows with cleaned refs and dateMT', async () => {
    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({ ghOutput: [], gitLog: SAMPLE_GIT_LOG }),
      fetchImpl: makeOkFetch(),
      now: FIXED_NOW,
      cache: false,
    });

    const { commits } = state.panels;
    assert.equal(commits.found, true);
    assert.equal(commits.rows.length, 2);

    assert.equal(commits.rows[0].sha, 'a1b2c3d');
    assert.equal(commits.rows[0].refs, 'feat/project-dashboard, origin/feat/project-dashboard');
    assert.match(commits.rows[0].dateMT, /MT$/);
    assert.equal(commits.rows[0].subject, 'Add dashboard architecture contract');

    assert.equal(commits.rows[1].sha, 'e4f5a6b');
    assert.equal(commits.rows[1].refs, 'origin/main');
    assert.match(commits.rows[1].dateMT, /MT$/);
    assert.equal(commits.rows[1].subject, 'Initial app baseline');
  });

  it('returns all 8 panel keys (including due) and top-level metadata', async () => {
    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({ ghOutput: [] }),
      fetchImpl: makeOkFetch(),
      now: FIXED_NOW,
      cache: false,
    });

    assert.equal(state.mode, 'local');
    assert.deepEqual(
      Object.keys(state.panels).sort(),
      ['commits', 'deploy', 'domains', 'due', 'log', 'nextUp', 'prs', 'requirements']
    );
    assert.equal(state.panels.due.todayLabel, 'Tue Dec 1');
    assert.ok(Array.isArray(state.panels.due.today));
    assert.ok(Array.isArray(state.panels.due.next48));
    assert.ok(state.panels.due.today.length > 0);
    assert.equal(state.panels.requirements.found, true);
    assert.equal(state.panels.requirements.total, 289);
    assert.equal(state.branch, 'feat/project-dashboard');
    assert.match(state.generatedAtMT, /MT$/);
    assert.equal(typeof state.commandCenterUpdated, 'string');
    assert.ok(Array.isArray(state.warnings));
    assert.match(state.panels.deploy.lastDeploy, /deploy/i);
  });

  it('filters broken git ref names (e.g. spaces) from for-each-ref before calling git log', async () => {
    let capturedGitLogArgs = null;
    const brokenRef = 'refs/heads/docs/command-center-domains 2';
    const gitRefs = [
      'refs/heads/feat/project-dashboard',
      brokenRef,
      'refs/heads/bad..ref',
      'refs/heads/bad~1',
      'refs/heads/bad:ref',
      'refs/heads/bad?ref',
      'refs/heads/bad*ref',
      'refs/heads/bad[ref',
      'refs/heads/bad\\ref',
      '-bad-flag-ref',
      'refs/remotes/origin/main',
    ].join('\n');

    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: makeExecStub({
        ghOutput: [],
        gitRefs,
        onGitLog: (args) => {
          capturedGitLogArgs = args;
        },
      }),
      fetchImpl: makeOkFetch(),
      now: FIXED_NOW,
      cache: false,
    });

    assert.equal(state.panels.commits.found, true);
    assert.ok(Array.isArray(capturedGitLogArgs), 'expected git log to be called');
    assert.equal(capturedGitLogArgs.includes('--all'), false, 'must not pass --all');
    assert.equal(capturedGitLogArgs.includes(brokenRef), false, 'must not pass broken ref with space');
    assert.equal(capturedGitLogArgs.includes('refs/heads/bad..ref'), false);
    assert.equal(capturedGitLogArgs.includes('refs/heads/bad~1'), false);
    assert.equal(capturedGitLogArgs.includes('-bad-flag-ref'), false);
    assert.ok(capturedGitLogArgs.includes('refs/heads/feat/project-dashboard'));
    assert.ok(capturedGitLogArgs.includes('refs/remotes/origin/main'));
    assert.ok(capturedGitLogArgs.includes('HEAD'));
  });

  it('assembleState supports static mode and computes panels.due', () => {
    const state = assembleState({
      ccText: '# Command Center\nLast updated: **Tue Dec 1, 8:25 AM MT**\n',
      reqText: JSON.stringify({
        schema_version: 1,
        updated: '2026-12-01T08:35:00-07:00',
        classes: ['IS401'],
        status_values: ['done', 'partial', 'missing'],
        domains: {},
        requirements: [
          {
            id: 'R-1',
            cls: 'IS401',
            section: 'S',
            text: 'Check static assemble',
            status: 'missing',
            deadline: 'Tue Dec 1, 11:59 PM MT',
            owner: 'Parker',
            domain: null,
            evidence: '',
            next_step: 'Ship',
            next_due: 'Tue Dec 1, 6:00 PM',
          },
        ],
      }),
      prsLive: null,
      prsError: 'live PR data unavailable',
      commits: [],
      commitsError: null,
      deploy: { url: 'https://srca.life/health', reachable: null, message: 'Checked in your browser' },
      branch: 'feat/project-dashboard',
      now: FIXED_NOW(),
      mode: 'static',
    });

    assert.equal(state.mode, 'static');
    assert.equal(state.panels.deploy.reachable, null);
    assert.equal(state.panels.deploy.message, 'Checked in your browser');
    assert.equal(state.panels.due.todayLabel, 'Tue Dec 1');
    assert.equal(state.panels.due.today.length, 1);
    assert.equal(state.panels.due.today[0].id, 'R-1');
    assert.ok(state.warnings.includes('live PR data unavailable'));
  });

  it('caches state for 10s per repoRoot and refreshes after TTL or when cache:false', async () => {
    let calls = 0;
    const countingExec = async (cmd, args) => {
      calls += 1;
      return makeExecStub({ ghOutput: [] })(cmd, args);
    };

    const t0 = new Date('2026-12-01T16:00:00.000Z');
    const t5 = new Date('2026-12-01T16:00:05.000Z');
    const t11 = new Date('2026-12-01T16:00:11.000Z');

    const first = await getState({
      repoRoot: REPO_ROOT,
      exec: countingExec,
      fetchImpl: makeOkFetch(),
      now: () => t0,
    });
    const callsAfterFirst = calls;
    assert.ok(callsAfterFirst > 0);

    const second = await getState({
      repoRoot: REPO_ROOT,
      exec: countingExec,
      fetchImpl: makeOkFetch(),
      now: () => t5,
    });
    assert.equal(calls, callsAfterFirst, 'expected cached result within 10s');
    assert.strictEqual(second, first);

    const third = await getState({
      repoRoot: REPO_ROOT,
      exec: countingExec,
      fetchImpl: makeOkFetch(),
      now: () => t11,
    });
    assert.ok(calls > callsAfterFirst, 'expected cache refresh after 10s');
    assert.notStrictEqual(third, first);
  });

  it('handles missing docs without rejecting and adds gh PRs 1–9 when absent from markdown', async () => {
    const missingRoot = path.join(REPO_ROOT, 'tools', 'dashboard', '__nonexistent_root__');
    const ghPrs = [
      {
        number: 2,
        title: 'Docs PR',
        state: 'OPEN',
        mergedAt: null,
        headRefName: 'chore/is402-docs',
        baseRefName: 'feature/app-scaffold',
        url: 'https://github.com/ParkerMorris11/INTEX/pull/2',
        reviewDecision: '',
        updatedAt: '2026-12-01T15:00:00Z',
      },
      {
        number: 12,
        title: 'Out-of-range PR',
        state: 'OPEN',
        mergedAt: null,
        headRefName: 'feat/extra',
        baseRefName: 'main',
        url: 'https://github.com/ParkerMorris11/INTEX/pull/12',
        reviewDecision: '',
        updatedAt: '2026-12-01T15:00:00Z',
      },
    ];

    const state = await getState({
      repoRoot: missingRoot,
      exec: makeExecStub({ ghOutput: ghPrs }),
      fetchImpl: makeOkFetch('{"database":{"ok":true}}', 200, true),
      now: FIXED_NOW,
      cache: false,
    });

    assert.ok(state.warnings.includes('docs/COMMAND_CENTER.md not found'));
    assert.ok(state.warnings.includes('docs/requirements.json not found'));
    assert.equal(state.panels.requirements.found, false);
    assert.equal(state.panels.prs.source, 'gh+md');
    assert.deepEqual(
      state.panels.prs.rows.map((r) => r.number),
      [2]
    );
    assert.equal(state.panels.deploy.isApp, true);
    assert.equal(state.panels.deploy.dbUp, true);
    assert.equal(state.panels.deploy.lastDeploy, 'unknown');
  });

  it('handles invalid requirements.json with found:false and a warning without rejecting', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'intex-dash-badreq-'));
    try {
      await fs.mkdir(path.join(tmpRoot, 'docs'), { recursive: true });
      await fs.writeFile(path.join(tmpRoot, 'docs', 'requirements.json'), '{not valid json', 'utf8');

      const state = await getState({
        repoRoot: tmpRoot,
        exec: makeExecStub({ ghOutput: [] }),
        fetchImpl: makeOkFetch(),
        now: FIXED_NOW,
        cache: false,
      });

      assert.equal(state.panels.requirements.found, false);
      assert.ok(
        state.warnings.some((w) => /requirements\.json/i.test(w)),
        `expected warning mentioning requirements.json, got: ${JSON.stringify(state.warnings)}`
      );
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });
});
