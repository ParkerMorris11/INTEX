'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { findLeaks } = require('../scripts/scrub-check');

test('flags secret-shaped strings without echoing them', () => {
  const fakeKey = ['AKIA', 'ABCDEFGHIJKLMNOP'].join('');
  const hits = findLeaks(`x ${fakeKey} y`, 'f');
  assert.deepStrictEqual(hits, [{ file: 'f', kind: 'AWS access key' }]);
});

test('passes ordinary dashboard text', () => {
  assert.deepStrictEqual(findLeaks('IS 401 · Due 11:59 PM MT · PR #4 merged · 53/53 tests', 'f', { env: {} }), []);
});

test('flags short/prefix ghp_, github_pat_, and gho_ tokens without echoing them', () => {
  const ghpPrefix = ['gh', 'p_'].join('');
  const ghpShort = `${ghpPrefix}abc123`;
  const patPrefix = ['github', '_pat_'].join('');
  const patShort = `${patPrefix}xyz789`;
  const ghoPrefix = ['gh', 'o_'].join('');
  const ghoShort = `${ghoPrefix}def456`;

  for (const sample of [ghpPrefix, ghpShort, patPrefix, patShort, ghoPrefix, ghoShort]) {
    const hits = findLeaks(`leak: ${sample}`, 'index.html', { env: {} });
    assert.deepStrictEqual(hits, [{ file: 'index.html', kind: 'GitHub token' }]);
    assert.strictEqual(JSON.stringify(hits).includes(sample), false);
  }
});

test('flags Vercel deploy hook URLs case-insensitively without echoing them', () => {
  const hookUrl = ['https://', 'api.vercel.com', '/v1/integrations/deploy/prj_xxx/yyy'].join('');
  const bareHook = ['API.VERCEL.COM', '/V1/INTEGRATIONS/DEPLOY'].join('');

  for (const sample of [hookUrl, bareHook]) {
    const hits = findLeaks(`deploy: ${sample}`, 'state.json', { env: {} });
    assert.deepStrictEqual(hits, [{ file: 'state.json', kind: 'Vercel deploy hook' }]);
    assert.strictEqual(JSON.stringify(hits).includes('prj_xxx'), false);
    assert.strictEqual(JSON.stringify(hits).includes('api.vercel.com'), false);
  }
});

test('flags literal injected GITHUB_TOKEN without echoing the token', () => {
  const fakeToken = ['runtime', 'Injected', 'Token', '987654'].join('_');

  const hitsFromEnv = findLeaks(`status ok ${fakeToken} end`, 'index.html', {
    env: { GITHUB_TOKEN: fakeToken },
  });
  assert.deepStrictEqual(hitsFromEnv, [{ file: 'index.html', kind: 'Runtime GITHUB_TOKEN' }]);
  assert.strictEqual(JSON.stringify(hitsFromEnv).includes(fakeToken), false);

  const hitsFromOpt = findLeaks(`status ok ${fakeToken} end`, 'state.json', {
    githubToken: fakeToken,
  });
  assert.deepStrictEqual(hitsFromOpt, [{ file: 'state.json', kind: 'Runtime GITHUB_TOKEN' }]);
  assert.strictEqual(JSON.stringify(hitsFromOpt).includes(fakeToken), false);
});
