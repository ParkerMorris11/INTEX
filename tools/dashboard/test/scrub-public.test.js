'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { scrubPublic } = require('../lib/util');
const { scanDist } = require('../scripts/scan-dist');

describe('scrubPublic', () => {
  it('redacts emails, phone numbers, AWS ARNs, 12-digit account IDs, DB URLs, and tokens', () => {
    const email = ['team.member', 'example.org'].join('@');
    const solomonPhone = ['+677', '12345'].join(' ');
    const parenPhone = ['(801)', '555', '1234'].join(' ').replace('555 1234', '555-1234');
    const dashPhone = ['801', '555', '1234'].join('-');
    const intlPhone = ['+1', '801', '555', '1234'].join(' ');
    const acctId = ['1234', '5678', '9012'].join('');
    const arn = ['arn', 'aws', 'rds', 'us-east-1', acctId, 'db', 'srca-db'].join(':');
    const pgUrl = ['postgres', '://user:pass', '@', 'db.internal:5432/srca'].join('');
    const ghTok = ['gh', 'p_'].join('') + 'AbCdEf123456'.repeat(3);
    const pemHeader = ['-----BEGIN ', 'RSA ', 'PRIVATE KEY-----'].join('');

    const cases = [
      [email, 'example.org'],
      [solomonPhone, '12345'],
      [parenPhone, '555-1234'],
      [dashPhone, '555-1234'],
      [intlPhone, '1234'],
      [arn, 'srca-db'],
      [acctId, acctId],
      [pgUrl, 'db.internal'],
      [ghTok, 'AbCdEf'],
      [pemHeader, 'PRIVATE KEY'],
    ];

    for (const [sample, sensitivePart] of cases) {
      const out = scrubPublic(`before ${sample} after`);
      assert.ok(out.includes('[redacted]'), `expected [redacted] for sample, got: ${out}`);
      assert.equal(out.includes(sensitivePart), false, `expected sensitive part removed from: ${out}`);
    }
  });

  it('preserves safe dashboard strings (dates, PR numbers, hex SHAs, requirement IDs, URLs)', () => {
    const safeSamples = [
      'Tue Dec 1, 11:59 PM MT',
      'Fri Dec 4, 3:00–3:45 PM MT',
      '2026-12-01T15:25:00Z',
      '2026-12-01T08:35:00-07:00',
      'PR #9',
      '#1–#9',
      '57efe19',
      'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678',
      'IS402-07',
      'Tue FJ-04',
      'https://srca.life/health',
      'https://github.com/ParkerMorris11/INTEX/pull/1',
      'INTEX 4-07',
      '127.0.0.1',
    ];

    for (const s of safeSamples) {
      assert.equal(scrubPublic(s), s, `safe string should survive untouched: ${s}`);
    }
  });
});

describe('scanDist', () => {
  it('reports planted email, phone, ARN, 12-digit ID, postgres URL, tokens, and runtime GITHUB_TOKEN', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'intex-scan-dist-'));
    try {
      const email = ['leak', 'domain.test'].join('@');
      const phone = ['801', '555', '9876'].join('-');
      const acctId = ['9876', '5432', '1098'].join('');
      const arn = ['arn', 'aws', 'iam', '', acctId, 'role/admin'].join(':');
      const pgUrl = ['postgresql', '://dbhost/srca'].join('');
      const akia = ['AK', 'IA'].join('') + '1234567890ABCDEF';
      const runtimeToken = ['custom', 'Secret', 'Build', 'Token99'].join('_');

      fs.writeFileSync(
        path.join(tmpDir, 'leaks.txt'),
        [
          `contact: ${email}`,
          `tel: ${phone}`,
          `resource: ${arn}`,
          `account: ${acctId}`,
          `db: ${pgUrl}`,
          `aws: ${akia}`,
          `env: ${runtimeToken}`,
        ].join('\n'),
        'utf8'
      );

      const findings = scanDist(tmpDir, { env: { GITHUB_TOKEN: runtimeToken } });
      const patterns = new Set(findings.map((f) => f.pattern));

      assert.ok(patterns.has('email'), 'expected email finding');
      assert.ok(patterns.has('phone'), 'expected phone finding');
      assert.ok(patterns.has('aws-arn'), 'expected aws-arn finding');
      assert.ok(patterns.has('aws-account-12digit'), 'expected 12-digit account finding');
      assert.ok(patterns.has('postgres-url'), 'expected postgres-url finding');
      assert.ok(patterns.has('aws-access-key'), 'expected aws-access-key finding');
      assert.ok(patterns.has('github-token-env'), 'expected runtime GITHUB_TOKEN finding');

      // Samples must be masked and never echo the raw secret or runtime token
      for (const f of findings) {
        assert.equal(f.file, 'leaks.txt');
        assert.equal(f.sample.includes(runtimeToken), false);
        assert.equal(f.sample.includes(email), false);
        assert.equal(f.sample.includes(akia), false);
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('returns empty array on clean directory', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'intex-scan-clean-'));
    try {
      fs.writeFileSync(
        path.join(tmpDir, 'clean.json'),
        JSON.stringify({
          id: 'IS402-07',
          sha: '57efe19',
          due: 'Tue Dec 1, 6:00 PM MT',
          iso: '2026-12-01T15:25:00Z',
          url: 'https://srca.life/health',
        }),
        'utf8'
      );
      assert.deepEqual(scanDist(tmpDir, { env: {} }), []);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
