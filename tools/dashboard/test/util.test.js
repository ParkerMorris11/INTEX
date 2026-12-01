'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  escapeHtml,
  scrub,
  stripInline,
  formatMT,
  findSection,
  parseTable,
} = require('../lib/util');

describe('escapeHtml', () => {
  it('escapes &, <, >, ", and single quote', () => {
    assert.equal(
      escapeHtml('<script>alert("x")</script>&\''),
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;'
    );
  });

  it('handles null, undefined, and non-strings safely', () => {
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
    assert.equal(escapeHtml(123), '123');
  });
});

describe('scrub', () => {
  it('redacts GitHub, AWS, DB URL, credentialed URL, Bearer, password, sk-, and Slack tokens', () => {
    // Fake secrets are assembled at runtime so no token-shaped literal sits in the source
    // (keeps GitHub secret scanning quiet). Shapes and lengths match what scrub() targets.
    const GHP = ['gh', 'p_'].join('');
    const PAT = ['github', '_pat_'].join('');
    const PG = ['postgres', '://'].join('');
    const AKIA = ['AK', 'IA'].join('');
    const ASIA = ['AS', 'IA'].join('');
    const ghp = GHP + 'a1B2c3D4e5F6'.repeat(3); // gh p_ + 36 alphanumerics
    const pat = PAT + '11ABCDEFG_0123456789abcdefXYZ';
    const pgUrl = PG + 'u:p@h:5432/db';
    const akia = AKIA + 'ABCDEFGHIJKLMNOP'; // 4 + 16 chars
    const asia = ASIA + 'ABCDEFGHIJKLMNOP';
    const bearer = 'Bearer abc.def';
    const pwd = 'password=hunter2';
    const credUrl = 'https://user:pass@example.com/x';
    const sk = ['s', 'k-'].join('') + 'AbCdEfGhIjKlMnOpQrStUvWx';
    const slack = ['xo', 'xb-'].join('') + '1234567890-abcdef';

    const cases = [
      [ghp, GHP],
      [pat, PAT],
      [pgUrl, PG],
      [akia, AKIA],
      [asia, ASIA],
      [bearer, 'abc.def'],
      [pwd, 'hunter2'],
      [credUrl, 'user:pass'],
      [sk, 'AbCdEf'],
      [slack, '1234567890'],
    ];

    for (const [sample, secretPart] of cases) {
      const out = scrub(`prefix ${sample} suffix`);
      assert.ok(out.includes('[redacted]'), `expected [redacted] for ${sample}, got: ${out}`);
      assert.ok(!out.includes(secretPart), `expected ${secretPart} removed from: ${out}`);
    }
  });

  it('redacts case-insensitive key/value secret assignments', () => {
    const out = scrub('API_KEY: supersecret123 and PGPASSWORD=hunter2 and Secret=topsecret');
    assert.ok(!out.includes('supersecret123'));
    assert.ok(!out.includes('hunter2'));
    assert.ok(!out.includes('topsecret'));
    assert.ok(out.includes('[redacted]'));
  });

  it('leaves normal branch names, public URLs, and safe strings unchanged', () => {
    assert.equal(scrub('feat/eb-runtime-config'), 'feat/eb-runtime-config');
    assert.equal(scrub('https://srca.life/health'), 'https://srca.life/health');
    const taskId = ['ta', 'sk-'].join('') + '1234567890123456789012345'; // looks like sk- but must survive
    assert.equal(scrub(taskId), taskId);
    assert.equal(scrub(null), '');
  });
});

describe('stripInline', () => {
  it('strips links, bold, double underscores, and backticks while collapsing whitespace', () => {
    assert.equal(stripInline('**bold** [link](http://x) `code`'), 'bold link code');
    assert.equal(stripInline('  __hello__   [`docs/path`](a/b)  '), 'hello docs/path');
  });

  it('preserves single underscores in identifiers and does not HTML-escape', () => {
    assert.equal(stripInline('`srca_app` & <tag>'), 'srca_app & <tag>');
    assert.equal(stripInline(null), '');
  });
});

describe('formatMT', () => {
  it('formats ISO timestamps and Date objects in America/Denver ending with MT', () => {
    const out = formatMT('2026-12-01T15:25:00Z');
    assert.ok(out.includes('8:25 AM'), `expected 8:25 AM in "${out}"`);
    assert.ok(out.endsWith('MT'), `expected MT suffix in "${out}"`);

    const fromDate = formatMT(new Date('2026-12-01T15:25:00Z'));
    assert.equal(fromDate, out);
  });

  it('returns em dash for invalid inputs', () => {
    assert.equal(formatMT('garbage'), '—');
    assert.equal(formatMT(''), '—');
    assert.equal(formatMT(null), '—');
    assert.equal(formatMT(undefined), '—');
    assert.equal(formatMT(Number.NaN), '—');
  });
});

describe('findSection', () => {
  it('ignores headings inside fenced code blocks', () => {
    const md = [
      '# Top',
      '```md',
      '## Target section',
      'fake body',
      '```',
      '',
      '## Target section (real)',
      'line one',
      '```sh',
      '## Not a boundary',
      '```',
      'line two',
      '## Next section',
      'outside',
    ].join('\n');

    const sec = findSection(md, 'target section');
    assert.ok(sec);
    assert.equal(sec.level, 2);
    assert.equal(sec.title, 'Target section (real)');
    assert.ok(sec.lines.includes('line one'));
    assert.ok(sec.lines.includes('line two'));
    assert.ok(!sec.lines.includes('fake body'));
    assert.ok(!sec.lines.includes('outside'));
  });

  it('returns null for missing sections or non-string input', () => {
    assert.equal(findSection('# Only heading', 'missing'), null);
    assert.equal(findSection(null, 'anything'), null);
  });
});

describe('parseTable', () => {
  it('parses markdown tables, skips separator, and preserves escaped pipes in cells', () => {
    const lines = [
      'Intro text',
      '| Name | Expression | Notes |',
      '| --- | :---: | ---: |',
      '| alpha | `a \\| b` | **bold** |',
      '| beta | plain | ok |',
      '',
      '| Second | Table |',
      '|---|---|',
      '| ignored | row |',
    ];

    const table = parseTable(lines);
    assert.deepEqual(table, {
      headers: ['Name', 'Expression', 'Notes'],
      rows: [
        ['alpha', '`a \\| b`', '**bold**'],
        ['beta', 'plain', 'ok'],
      ],
    });
  });

  it('returns null when no table is present', () => {
    assert.equal(parseTable(['no table here', 'just text']), null);
    assert.equal(parseTable(null), null);
  });
});
