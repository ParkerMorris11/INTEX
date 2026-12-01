'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { parseCommandCenter } = require('../lib/parse-command-center');

const COMMAND_CENTER_PATH = path.resolve(__dirname, '../../../docs/COMMAND_CENTER.md');

function whenToMinutes(when) {
  const days = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 7 };
  const m = /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s+(\d{1,2}):(\d{2})\s*(am|pm)\b/i.exec(when);
  if (!m) return null;
  let h = Number.parseInt(m[2], 10) % 12;
  if (m[4].toLowerCase() === 'pm') h += 12;
  return days[m[1].toLowerCase()] * 1440 + h * 60 + Number.parseInt(m[3], 10);
}

describe('parseCommandCenter — real docs/COMMAND_CENTER.md', () => {
  const md = fs.readFileSync(COMMAND_CENTER_PATH, 'utf8');
  const parsed = parseCommandCenter(md);

  it('extracts lastUpdated', () => {
    assert.ok(typeof parsed.lastUpdated === 'string' && parsed.lastUpdated.length > 0);
  });

  it('parses all 9 PR rows with numbers 1..9 and branch head/base', () => {
    assert.equal(parsed.prs.found, true);
    assert.equal(parsed.prs.rows.length, 9);
    assert.deepEqual(
      parsed.prs.rows.map((r) => r.number),
      [1, 2, 3, 4, 5, 6, 7, 8, 9]
    );

    const pr1 = parsed.prs.rows[0];
    assert.equal(pr1.head, 'feature/app-scaffold');
    assert.equal(pr1.base, 'main');
    assert.ok(pr1.title.length > 0);
    assert.ok(!pr1.mergeNote.includes('**'), 'inline markdown should be stripped');

    const pr3 = parsed.prs.rows[2];
    assert.equal(pr3.head, 'docs/truth-pass');
    assert.equal(pr3.base, 'feature/app-scaffold');
  });

  it('parses all 8 next-up items with n 1..8', () => {
    assert.equal(parsed.nextUp.found, true);
    assert.equal(parsed.nextUp.items.length, 8);
    assert.deepEqual(
      parsed.nextUp.items.map((item) => item.n),
      [1, 2, 3, 4, 5, 6, 7, 8]
    );
    for (const item of parsed.nextUp.items) {
      assert.equal(typeof item.done, 'boolean');
      assert.ok(item.text.length > 0);
    }
  });

  it('parses all 10 domain rows D0..D9', () => {
    assert.equal(parsed.domains.found, true);
    assert.equal(parsed.domains.rows.length, 10);
    assert.deepEqual(
      parsed.domains.rows.map((r) => r.id),
      ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9']
    );
    assert.equal(parsed.domains.rows[0].wave, '0');
    assert.equal(parsed.domains.rows[0].owner, 'Parker');
  });

  it('parses and sorts log entries newest first (<= 15)', () => {
    assert.equal(parsed.log.found, true);
    assert.ok(parsed.log.entries.length > 0);
    assert.ok(parsed.log.entries.length <= 15);

    const keys = parsed.log.entries.map((e) => whenToMinutes(e.when));
    for (let i = 1; i < keys.length; i += 1) {
      if (keys[i - 1] !== null && keys[i] !== null) {
        assert.ok(
          keys[i - 1] >= keys[i],
          `expected newest first: ${parsed.log.entries[i - 1].when} >= ${parsed.log.entries[i].when}`
        );
      }
    }

    const idxDirector = parsed.log.entries.findIndex(
      (e) => e.when === 'Tue 8:25 AM' && e.domain === null
    );
    const idxD0 = parsed.log.entries.findIndex(
      (e) => e.when === 'Tue 8:15 AM' && e.domain === 'D0'
    );
    assert.ok(idxDirector !== -1, 'expected director Tue 8:25 AM log entry');
    assert.ok(idxD0 !== -1, 'expected D0 Tue 8:15 AM log entry');
    assert.ok(idxDirector < idxD0, 'expected Tue 8:25 AM to sort ahead of Tue 8:15 AM');
  });
});

describe('parseCommandCenter — inline markdown behavior', () => {
  it('maps a reordered PR table by header name rather than column position', () => {
    const md = [
      '# Board',
      'Last updated: **Wed Dec 2, 10:00 AM MT**.',
      '',
      '### PR status (reordered)',
      '| Merge state | Codex (ChatGPT Sol) review | Title | Opus re-review | Fixes | Branch -> base | First review | PR |',
      '|---|---|---|---|---|---|---|---|',
      '| merged | approved | Add feature | lgtm | done | `feat/reordered` -> `main` | nits | #12 |',
    ].join('\n');

    const res = parseCommandCenter(md);
    assert.equal(res.lastUpdated, 'Wed Dec 2, 10:00 AM MT');
    assert.equal(res.prs.found, true);
    assert.deepEqual(res.prs.rows, [
      {
        number: 12,
        title: 'Add feature',
        head: 'feat/reordered',
        base: 'main',
        firstReview: 'nits',
        fixes: 'done',
        opusReview: 'lgtm',
        codexReview: 'approved',
        mergeNote: 'merged',
      },
    ]);
  });

  it('sorts director and domain logs newest first, preserves unparseable order, and caps at 15', () => {
    const manyEntries = Array.from({ length: 16 }, (_, i) => {
      const minute = String(i).padStart(2, '0');
      return `- Mon 9:${minute} AM · Entry ${i} · sha${i}`;
    });

    const md = [
      '## Domain checklists',
      '### D0 · Stack',
      '- [x] done',
      '- Log:',
      '  - Tue 8:15 AM · D0 pushed fixes',
      '  - unknown-time · D0 unparseable first',
      '',
      '## Update log (director)',
      '- Tue 8:25 AM · Board updated',
      '- unparseable · director unparseable second',
      ...manyEntries,
    ].join('\n');

    const res = parseCommandCenter(md);
    assert.equal(res.log.found, true);
    assert.equal(res.log.entries.length, 15);
    assert.equal(res.log.entries[0].when, 'Tue 8:25 AM');
    assert.equal(res.log.entries[0].domain, null);
    assert.equal(res.log.entries[1].when, 'Tue 8:15 AM');
    assert.equal(res.log.entries[1].domain, 'D0');
    assert.equal(res.log.entries[2].when, 'Mon 9:15 AM');
    assert.equal(res.log.entries[2].text, 'Entry 15 · sha15');

    // Verify unparseable entries sort after parseable entries in file order.
    const smallMd = [
      '## Domain checklists',
      '### D2 · Arch',
      '- Log:',
      '  - soon · first unparseable',
      '  - Tue 8:15 AM · older parseable',
      '',
      '## Update log (director)',
      '- later · second unparseable',
      '- Tue 8:25 AM · newest parseable',
    ].join('\n');

    const smallRes = parseCommandCenter(smallMd);
    assert.deepEqual(
      smallRes.log.entries.map((e) => [e.when, e.domain]),
      [
        ['Tue 8:25 AM', null],
        ['Tue 8:15 AM', 'D2'],
        ['soon', 'D2'],
        ['later', null],
      ]
    );
  });
});
