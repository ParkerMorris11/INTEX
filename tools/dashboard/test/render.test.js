'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { renderPage } = require('../lib/render');
const { getState } = require('../lib/sources');
const { makeRenderStateFixture } = require('./fixtures/render-state');

const REPO_ROOT = path.resolve(__dirname, '../../..');

describe('lib/render renderPage', () => {
  it('renders all required headings, filter form, data-status rows, overdue tags, details overflow, and noscript', () => {
    const state = makeRenderStateFixture();
    const html = renderPage(state);

    assert.ok(html.startsWith('<!doctype html>'));
    assert.ok(html.includes('INTEX 4-07 · Project dashboard'));
    assert.ok(html.includes('Last refreshed Tue, Dec 1, 8:35 AM MT'));
    assert.ok(html.includes('requirements.json updated Tue, Dec 1, 8:35 AM MT'));
    assert.ok(html.includes('Read-only · local only · auto-refreshes every 45 s'));
    assert.ok(html.includes('role="status"'));
    assert.ok(html.includes('3 done · 4 partial · 3 missing of 10'));

    // Next steps heading & overflow into <details> "Show all 14"
    assert.match(html, /<h2[^>]*>Next steps \(all classes\)<\/h2>/);
    assert.ok(html.includes('Overdue'));
    assert.ok(html.includes('<details'));
    assert.ok(html.includes('Show all 14'));

    // All 6 class headings
    for (const clsName of ['IS 401', 'IS 402', 'IS 403', 'IS 404', 'Presentation', 'Other']) {
      assert.match(
        html,
        new RegExp(`<h2[^>]*>${clsName}\\b`),
        `expected class heading for ${clsName}`
      );
    }

    // Secondary panel headings
    assert.match(html, /<h2[^>]*>Project status<\/h2>/);
    assert.match(html, /<h3[^>]*>PR stack \(#1–#9\)<\/h3>/);
    assert.match(html, /<h3[^>]*>Deploy status<\/h3>/);
    assert.match(html, /<h3[^>]*>Next up<\/h3>/);
    assert.match(html, /<h3[^>]*>Domains &amp; waves<\/h3>/);
    assert.match(html, /<h3[^>]*>Update log<\/h3>/);
    assert.match(html, /<h3[^>]*>Recent commits<\/h3>/);

    // Filter form, data-status rows, noscript fallback, dark mode & brand comment
    assert.ok(html.includes('<form role="search"'));
    assert.ok(html.includes('D3 · Admin CRM + university board'));
    assert.ok(html.includes('No domain'));
    assert.ok(html.includes('aria-live="polite"'));
    assert.ok(html.includes('<tr data-status="'));
    assert.ok(html.includes('<noscript><meta http-equiv="refresh" content="45"></noscript>'));
    assert.ok(html.includes('docs/branding/brand-kit-v2/foundations/tokens.css'));
    assert.ok(html.includes('@media (prefers-color-scheme: dark)'));

    // Next up accessibility spans
    assert.ok(html.includes('aria-hidden="true">✅</span>'));
    assert.ok(html.includes('aria-hidden="true">⬜</span>'));
    assert.ok(html.includes('Done:</span>'));
    assert.ok(html.includes('To do:</span>'));

    // PR md-only fallback badge
    assert.ok(html.includes('>md only</span>'));

    // Link safety: only https://github.com/ URLs become <a href>, all with rel="noopener noreferrer"
    const hrefMatches = [...html.matchAll(/<a\s+([^>]*?)>/g)];
    assert.ok(hrefMatches.length >= 3, 'expected GitHub PR and evidence links');
    for (const m of hrefMatches) {
      const attrs = m[1];
      assert.match(attrs, /href="https:\/\/github\.com\//, `unexpected non-GitHub link: ${attrs}`);
      assert.ok(attrs.includes('rel="noopener noreferrer"'), `missing rel on link: ${attrs}`);
    }
    // Non-GitHub evidence URL stays plain <code>, not a link
    assert.ok(html.includes('<code class="evidence-code">https://example.com/not-a-github-link</code>'));
    assert.equal(html.includes('href="https://example.com/'), false);
  });

  it('escapes HTML injection payloads and blocks javascript: URLs', () => {
    const state = makeRenderStateFixture();
    state.panels.requirements.classes[0].requirements[0].text = '<img src=x onerror=alert(1)>';
    state.panels.requirements.classes[0].requirements[0].evidence = 'javascript:alert(1)';
    state.panels.prs.rows[0].title = '<script>alert(1)</script>';
    state.panels.prs.rows[0].url = 'javascript:alert(1)';

    const html = renderPage(state);

    assert.equal(html.includes('<img src=x'), false, 'raw <img injection must be escaped');
    assert.equal(html.includes('<script>alert'), false, 'raw <script> injection must be escaped');
    assert.equal(html.includes('href="javascript:'), false, 'javascript: href must never render');

    assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(html.includes('<code class="evidence-code">javascript:alert(1)</code>'));
  });

  it('does not throw on empty or nullish state and renders Not found fallbacks', () => {
    for (const input of [{}, null, undefined, { panels: {} }]) {
      const html = renderPage(input);
      assert.equal(typeof html, 'string');
      assert.ok(html.includes('<html'));
      assert.ok(html.includes('Not found'));
      assert.ok(html.includes('Not found in COMMAND_CENTER.md'));
      assert.ok(html.includes('git log unavailable'));
    }
  });

  it('includes numeric counts in stacked bar aria-labels', () => {
    const state = makeRenderStateFixture();
    const html = renderPage(state);

    assert.ok(html.includes('aria-label="Overall: 3 done, 4 partial, 3 missing of 10"'));
    assert.ok(html.includes('aria-label="IS 401: 1 done, 0 partial, 1 missing of 2"'));
    assert.ok(html.includes('aria-label="IS 402: 0 done, 1 partial, 1 missing of 2"'));
    assert.ok(html.includes('aria-label="IS 403: 0 done, 2 partial, 0 missing of 2"'));
    assert.ok(html.includes('aria-label="IS 404: 1 done, 0 partial, 1 missing of 2"'));
    assert.ok(html.includes('aria-label="Presentation: 0 done, 1 partial, 0 missing of 1"'));
    assert.ok(html.includes('aria-label="Other: 1 done, 0 partial, 0 missing of 1"'));
  });

  it('uses green badge only when deploy ok && isApp, amber when reachable otherwise, red when unreachable', () => {
    const liveState = makeRenderStateFixture();
    liveState.panels.deploy = {
      ...liveState.panels.deploy,
      reachable: true,
      ok: true,
      isApp: true,
      message: 'SR&C app is live',
    };
    const liveHtml = renderPage(liveState);
    assert.ok(liveHtml.includes('badge-success">SR&amp;C app is live</span>'));

    const ebState = makeRenderStateFixture();
    ebState.panels.deploy = {
      ...ebState.panels.deploy,
      reachable: true,
      ok: true,
      isApp: false,
      message: 'Responding, but not the SR&C app yet (default server page)',
    };
    const ebHtml = renderPage(ebState);
    assert.ok(
      ebHtml.includes('badge-warning">Responding, but not the SR&amp;C app yet (default server page)</span>')
    );

    const downState = makeRenderStateFixture();
    downState.panels.deploy = {
      ...downState.panels.deploy,
      reachable: false,
      ok: false,
      isApp: false,
      message: 'Not deployed yet / unreachable',
    };
    const downHtml = renderPage(downState);
    assert.ok(downHtml.includes('badge-error">Not deployed yet / unreachable</span>'));
  });

  it('end-to-end: real getState with stubbed exec/fetch renders 289 <tr data-status rows', async () => {
    const execStub = async (cmd, args) => {
      if (cmd === 'gh') return '[]';
      if (cmd === 'git' && args[0] === 'log') {
        return 'abc1234\x1fHEAD -> feat/project-dashboard\x1f2026-12-01T08:30:00-07:00\x1fDashboard e2e commit\n';
      }
      if (cmd === 'git' && args[0] === 'rev-parse') {
        return 'feat/project-dashboard\n';
      }
      throw new Error(`Unexpected command: ${cmd}`);
    };

    const fetchStub = async () => ({
      status: 200,
      ok: true,
      text: async () => '<!DOCTYPE html><html><body>AWS Elastic Beanstalk</body></html>',
    });

    const state = await getState({
      repoRoot: REPO_ROOT,
      exec: execStub,
      fetchImpl: fetchStub,
      now: () => new Date('2026-12-01T15:40:00.000Z'),
      cache: false,
    });

    assert.equal(state.panels.requirements.found, true);
    assert.equal(state.panels.requirements.total, 289);
    assert.equal(state.panels.deploy.isApp, false);

    const html = renderPage(state);
    const matches = html.match(/<tr data-status=/g) || [];
    assert.equal(matches.length, 289, `expected 289 <tr data-status rows, got ${matches.length}`);
    // Totals come from the live docs/requirements.json, so derive them instead of pinning a snapshot.
    const reqs = state.panels.requirements;
    assert.ok(html.includes(`${reqs.done} done · ${reqs.partial} partial · ${reqs.missing} missing of 289`));
    const is403 = reqs.classes.find((c) => c.key === 'IS403');
    assert.ok(html.includes(`aria-label="IS 403: ${is403.done} done, ${is403.partial} partial, ${is403.missing} missing of ${is403.total}"`));
    assert.ok(html.includes('Due today · Tue Dec 1'));
    assert.ok(html.includes('Due in the next 48 h'));
    assert.ok(
      html.indexOf('Due today · Tue Dec 1') < html.indexOf('Next steps (all classes)'),
      'Due today panel must appear above Next steps'
    );
    assert.ok(
      html.indexOf('Due in the next 48 h') < html.indexOf('Next steps (all classes)'),
      'Due in the next 48 h panel must appear above Next steps'
    );
  });

  it('renders due panels with dot sr-only labels, overdue tag, kind, and Nothing due when empty', () => {
    const state = makeRenderStateFixture();
    state.panels.due = {
      todayLabel: 'Tue Dec 1',
      today: [
        {
          id: 'Tue FJ-01',
          text: 'Screenshot backlog',
          className: 'IS 401',
          owner: 'Spencer',
          status: 'missing',
          dueAt: '2026-12-01T15:00:00.000Z',
          dueMT: '8:00 AM MT',
          kind: 'internal target',
          overdue: true,
          dot: 'red',
        },
        {
          id: 'Tue FJ-04',
          text: 'Add ERD diagram',
          className: 'IS 401',
          owner: 'Spencer',
          status: 'partial',
          dueAt: '2026-12-02T01:00:00.000Z',
          dueMT: '6:00 PM MT',
          kind: 'official deadline',
          overdue: false,
          dot: 'amber',
        },
      ],
      next48: [],
    };

    const html = renderPage(state);
    assert.ok(html.includes('<h2 id="heading-due-today">Due today · Tue Dec 1</h2>'));
    assert.ok(html.includes('<h2 id="heading-due-next48">Due in the next 48 h</h2>'));
    assert.ok(html.includes('Red: missing or due within 3 h'));
    assert.ok(html.includes('Amber: partial'));
    assert.ok(html.includes('internal target'));
    assert.ok(html.includes('official deadline'));
    assert.ok(html.includes('Nothing due'));
  });

  it('renders static mode header snapshot label and external app.js without location.reload', () => {
    const state = makeRenderStateFixture();
    state.mode = 'static';
    state.build = {
      commit: '57efe19',
      branch: 'feat/project-dashboard',
      generatedAtMT: 'Tue, Dec 1, 8:35 AM MT',
    };
    state.panels.deploy = {
      ...state.panels.deploy,
      reachable: null,
      message: 'Checked in your browser',
    };

    const html = renderPage(state);
    assert.ok(
      html.includes('Read-only · hosted snapshot · built Tue, Dec 1, 8:35 AM MT from 57efe19')
    );
    assert.equal(html.includes('local only'), false);
    assert.ok(html.includes('<script src="app.js" defer></script>'));
    assert.equal(html.includes('location.reload'), false);
    assert.equal(html.includes('http-equiv="refresh"'), false);
    assert.ok(html.includes('badge-neutral">Checked in your browser</span>'));
  });
});
