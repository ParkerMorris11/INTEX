'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { createServer } = require('../server');

const EXPECTED_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const STUB_STATE = {
  generatedAt: '2026-12-01T15:30:00.000Z',
  generatedAtMT: 'Tue, Dec 1, 8:30 AM MT',
  branch: 'feat/project-dashboard',
  commandCenterUpdated: 'Tue Dec 1, 8:25 AM MT',
  warnings: [],
  panels: {
    prs: {
      found: true,
      source: 'gh+md',
      rows: [
        {
          number: 1,
          title: 'App baseline',
          head: 'feature/app-scaffold',
          base: 'main',
          firstReview: 'changes requested',
          fixes: 'pushed',
          opusReview: 'pending',
          codexReview: 'pending',
          mergeNote: 'open',
          state: 'OPEN',
          mergedAt: null,
          mergedAtMT: '—',
          url: 'https://github.com/ParkerMorris11/INTEX/pull/1',
          reviewDecision: null,
          updatedAt: '2026-12-01T15:00:00Z',
          updatedAtMT: 'Tue, Dec 1, 8:00 AM MT',
        },
      ],
    },
    nextUp: {
      found: true,
      items: [{ n: 1, done: false, text: 'Run Node 22 tests' }],
    },
    domains: {
      found: true,
      rows: [
        {
          id: 'D0',
          domain: 'PR stack, deploy, merge to main',
          rubric: '403-all',
          wave: '0',
          thread: 'INTEX build 1',
          models: 'Neon / Opus + Codex',
          owner: 'Parker',
          status: 'running',
          branch: 'feat/eb-runtime-config',
          lastUpdate: 'Tue 8:15 AM',
        },
      ],
    },
    requirements: {
      found: true,
      error: null,
      schemaVersion: 1,
      updated: '2026-12-01T08:35:00-07:00',
      updatedMT: 'Tue, Dec 1, 8:35 AM MT',
      statusValues: ['done', 'partial', 'missing'],
      domains: { D0: 'PR stack, deploy, merge to main' },
      total: 2,
      done: 1,
      partial: 1,
      missing: 0,
      invalid: [],
      people: ['Parker'],
      classes: [
        {
          key: 'IS401',
          name: 'IS 401',
          total: 2,
          done: 1,
          partial: 1,
          missing: 0,
          requirements: [
            {
              id: 'Sub-01',
              cls: 'IS401',
              className: 'IS 401',
              section: 'Submissions',
              text: 'Submit Monday PNG',
              status: 'partial',
              deadline: 'Mon Nov 30, 11:59 PM MT',
              owner: 'Parker',
              people: ['Parker'],
              domain: 'D0',
              domainName: 'PR stack, deploy, merge to main',
              evidence: 'docs/figjam/*',
              nextStep: 'Confirm portal submission',
              nextDue: 'Tue Dec 1, 6:00 PM',
              nextDueAt: '2026-12-02T01:00:00.000Z',
              nextDueMT: 'Tue, Dec 1, 6:00 PM MT',
              order: 0,
            },
            {
              id: 'Sub-02',
              cls: 'IS401',
              className: 'IS 401',
              section: 'Submissions',
              text: 'Submit board link',
              status: 'done',
              deadline: 'Mon Nov 30, 11:59 PM MT',
              owner: 'Parker',
              people: ['Parker'],
              domain: 'D0',
              domainName: 'PR stack, deploy, merge to main',
              evidence: 'docs/COMMAND_CENTER.md',
              nextStep: '',
              nextDue: '',
              nextDueAt: null,
              nextDueMT: '',
              order: 1,
            },
          ],
        },
      ],
      nextSteps: [
        {
          id: 'Sub-01',
          cls: 'IS401',
          className: 'IS 401',
          section: 'Submissions',
          text: 'Submit Monday PNG',
          status: 'partial',
          deadline: 'Mon Nov 30, 11:59 PM MT',
          owner: 'Parker',
          people: ['Parker'],
          domain: 'D0',
          domainName: 'PR stack, deploy, merge to main',
          evidence: 'docs/figjam/*',
          nextStep: 'Confirm portal submission',
          nextDue: 'Tue Dec 1, 6:00 PM',
          nextDueAt: '2026-12-02T01:00:00.000Z',
          nextDueMT: 'Tue, Dec 1, 6:00 PM MT',
          order: 0,
        },
      ],
    },
    deploy: {
      url: 'https://srca.life/health',
      reachable: false,
      httpStatus: null,
      ok: false,
      isApp: false,
      dbUp: null,
      responseMs: null,
      checkedAt: '2026-12-01T15:30:00.000Z',
      checkedAtMT: 'Tue, Dec 1, 8:30 AM MT',
      message: 'Not deployed yet / unreachable',
      reason: 'ENOTFOUND',
      lastDeploy: 'Tue 8:15 AM · pre-deploy fixes pushed',
    },
    log: {
      found: true,
      entries: [{ when: 'Tue 8:25 AM', text: 'Board reorganized', domain: null }],
    },
    commits: {
      found: true,
      rows: [
        {
          sha: 'abc1234',
          refs: 'feat/project-dashboard',
          date: '2026-12-01T08:25:00-07:00',
          dateMT: 'Tue, Dec 1, 8:25 AM MT',
          subject: 'Add dashboard',
        },
      ],
    },
  },
};

function request(port, method, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, method, path: reqPath },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

describe('server.js', () => {
  let server;
  let port;

  before(async () => {
    server = createServer({ getState: async () => STUB_STATE });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    port = server.address().port;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET / returns 200 text/html containing <html and security headers', async () => {
    const res = await request(port, 'GET', '/');
    assert.equal(res.statusCode, 200);
    assert.match(res.headers['content-type'], /^text\/html\b/i);
    assert.ok(res.body.toLowerCase().includes('<html'), 'expected <html in response body');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['content-security-policy'], EXPECTED_CSP);
    assert.equal(res.headers['referrer-policy'], 'no-referrer');
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.headers['x-frame-options'], 'DENY');
  });

  it('HEAD / returns 200 text/html with empty body and security headers', async () => {
    const res = await request(port, 'HEAD', '/');
    assert.equal(res.statusCode, 200);
    assert.match(res.headers['content-type'], /^text\/html\b/i);
    assert.equal(res.body, '');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['content-security-policy'], EXPECTED_CSP);
  });

  it('GET /api/state returns 200 JSON with all 7 panel keys and security headers', async () => {
    const res = await request(port, 'GET', '/api/state');
    assert.equal(res.statusCode, 200);
    assert.match(res.headers['content-type'], /^application\/json\b/i);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['content-security-policy'], EXPECTED_CSP);

    const parsed = JSON.parse(res.body);
    assert.deepEqual(
      Object.keys(parsed.panels).sort(),
      ['commits', 'deploy', 'domains', 'log', 'nextUp', 'prs', 'requirements']
    );
    assert.equal(parsed.branch, 'feat/project-dashboard');
  });

  it('GET /healthz returns 200 ok', async () => {
    const res = await request(port, 'GET', '/healthz');
    assert.equal(res.statusCode, 200);
    assert.equal(res.body, 'ok');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
  });

  it('POST / returns 405 with Allow: GET, HEAD and security headers', async () => {
    const res = await request(port, 'POST', '/');
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'GET, HEAD');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['content-security-policy'], EXPECTED_CSP);
  });

  it('GET /nope returns 404 plain text with security headers', async () => {
    const res = await request(port, 'GET', '/nope');
    assert.equal(res.statusCode, 404);
    assert.match(res.headers['content-type'], /^text\/plain\b/i);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['content-security-policy'], EXPECTED_CSP);
  });

  it('returns 500 generic message without leaking error stack on failure', async () => {
    const failingServer = createServer({
      getState: async () => {
        throw new Error('SECRET_INTERNAL_DETAIL_12345');
      },
    });
    await new Promise((resolve) => failingServer.listen(0, '127.0.0.1', resolve));
    const failingPort = failingServer.address().port;

    try {
      const res = await request(failingPort, 'GET', '/api/state');
      assert.equal(res.statusCode, 500);
      assert.equal(res.body.includes('SECRET_INTERNAL_DETAIL_12345'), false);
      assert.equal(res.headers['x-content-type-options'], 'nosniff');
      assert.equal(res.headers['content-security-policy'], EXPECTED_CSP);
    } finally {
      await new Promise((resolve) => failingServer.close(resolve));
    }
  });
});
