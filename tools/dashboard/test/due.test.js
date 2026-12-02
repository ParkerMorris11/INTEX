'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { computeDueWindows } = require('../lib/due');
const { loadRequirements, parseLoose } = require('../lib/requirements');

const REAL_REQUIREMENTS_PATH = path.resolve(__dirname, '../../../docs/requirements.json');
const FIXED_NOW = new Date('2026-12-01T08:00:00-07:00');

describe('parseLoose', () => {
  it('parses morning, en-dash/hyphen ranges, date-only, and weekday+month+day with trailing text', () => {
    const morning = parseLoose('Fri Dec 4, morning MT');
    assert.ok(morning instanceof Date);
    assert.equal(morning.toISOString(), '2026-12-04T16:00:00.000Z'); // 9:00 AM MT

    const rangeEnDash = parseLoose('Fri Dec 4, 3:00–3:45 PM MT');
    assert.ok(rangeEnDash instanceof Date);
    assert.equal(rangeEnDash.toISOString(), '2026-12-04T22:00:00.000Z'); // 3:00 PM MT

    const rangeHyphen = parseLoose('Fri Dec 4, 3:00-3:45 PM MT');
    assert.ok(rangeHyphen instanceof Date);
    assert.equal(rangeHyphen.toISOString(), '2026-12-04T22:00:00.000Z');

    const withSuffix = parseLoose('Mon Nov 30 (kickoff / getting started)');
    assert.ok(withSuffix instanceof Date);
    assert.equal(withSuffix.toISOString(), '2026-12-01T06:59:00.000Z'); // Nov 30 11:59 PM MT

    const dateOnly = parseLoose('Wed Dec 2');
    assert.ok(dateOnly instanceof Date);
    assert.equal(dateOnly.toISOString(), '2026-12-03T06:59:00.000Z');

    assert.equal(parseLoose('All week (nightly / ongoing)'), null);
    assert.equal(parseLoose(''), null);
    assert.equal(parseLoose('garbage'), null);
  });
});

describe('computeDueWindows — inline fixtures', () => {
  it('separates today vs next 48 h, picks earliest date with kind, excludes done, and truncates text', () => {
    const longText = 'A'.repeat(120);
    const items = [
      {
        id: 'T-both',
        text: longText,
        className: 'IS 401',
        owner: 'Spencer',
        status: 'partial',
        deadline: 'Tue Dec 1, 11:59 PM MT',
        nextDue: 'Tue Dec 1, 6:00 PM',
        order: 0,
      },
      {
        id: 'T-official-only',
        text: 'Official deadline today only',
        className: 'IS 402',
        owner: 'Liam',
        status: 'partial',
        deadline: 'Tue Dec 1, 11:59 PM MT',
        nextDue: '',
        order: 1,
      },
      {
        id: 'T-done',
        text: 'Already completed today',
        className: 'IS 401',
        owner: 'Parker',
        status: 'done',
        deadline: 'Tue Dec 1, 11:59 PM MT',
        nextDue: 'Tue Dec 1, 9:00 AM',
        order: 2,
      },
      {
        id: 'N48-wed',
        text: 'Due tomorrow evening',
        className: 'IS 403',
        owner: 'James',
        status: 'missing',
        deadline: 'Wed Dec 2, 11:59 PM MT',
        nextDue: 'Wed Dec 2, 6:00 PM',
        order: 3,
      },
      {
        id: 'N48-thu-exact-boundary',
        text: 'Due exactly 48h from 8:00 AM Tue',
        className: 'IS 404',
        owner: 'Parker',
        status: 'partial',
        deadline: 'Thu Dec 3, 11:59 PM MT',
        nextDue: 'Thu Dec 3, 8:00 AM',
        order: 4,
      },
      {
        id: 'BEYOND-48',
        text: 'Due 48h + 1 min from now',
        className: 'IS 404',
        owner: 'Parker',
        status: 'missing',
        deadline: 'Thu Dec 3, 11:59 PM MT',
        nextDue: 'Thu Dec 3, 8:01 AM',
        order: 5,
      },
      {
        id: 'T-also-has-wed-deadline',
        text: 'Internal target today, deadline tomorrow — must NOT duplicate into next48',
        className: 'IS 401',
        owner: 'Liam',
        status: 'missing',
        deadline: 'Wed Dec 2, 11:59 PM MT',
        nextDue: 'Tue Dec 1, 9:00 PM',
        order: 6,
      },
      {
        id: 'NO-DATE',
        text: 'Ongoing all week',
        className: 'Other',
        owner: 'All four',
        status: 'missing',
        deadline: 'All week (nightly / ongoing)',
        nextDue: '',
        order: 7,
      },
    ];

    const res = computeDueWindows(items, FIXED_NOW);
    assert.equal(res.todayLabel, 'Tue Dec 1');

    assert.deepEqual(
      res.today.map((r) => r.id),
      ['T-both', 'T-also-has-wed-deadline', 'T-official-only']
    );

    const tBoth = res.today.find((r) => r.id === 'T-both');
    assert.equal(tBoth.kind, 'internal target');
    assert.equal(tBoth.dueMT, '6:00 PM MT');
    assert.equal(tBoth.text.length, 100);
    assert.ok(tBoth.text.endsWith('…'));

    const tOfficial = res.today.find((r) => r.id === 'T-official-only');
    assert.equal(tOfficial.kind, 'official deadline');
    assert.equal(tOfficial.dueMT, '11:59 PM MT');

    assert.deepEqual(
      res.next48.map((r) => r.id),
      ['N48-wed', 'N48-thu-exact-boundary']
    );
    assert.equal(res.next48[0].dueMT, 'Wed Dec 2, 6:00 PM MT');
    assert.equal(res.next48[0].kind, 'internal target');
    assert.equal(res.next48[1].dueMT, 'Thu Dec 3, 8:00 AM MT');
  });

  it('assigns dot colors (red for missing or < 3h, amber for partial >= 3h) and sorts by dueAt, red before amber, then file order', () => {
    const items = [
      {
        id: 'overdue-partial',
        text: 'Past due today',
        className: 'IS 401',
        owner: 'Liam',
        status: 'partial',
        deadline: 'Tue Dec 1, 7:30 AM MT',
        nextDue: '',
        order: 0,
      },
      {
        id: 'partial-under-3h',
        text: 'Partial due in 2h59m',
        className: 'IS 401',
        owner: 'Liam',
        status: 'partial',
        deadline: 'Tue Dec 1, 10:59 AM MT',
        nextDue: '',
        order: 1,
      },
      {
        id: 'partial-exact-3h',
        text: 'Partial due in exactly 3h',
        className: 'IS 401',
        owner: 'Liam',
        status: 'partial',
        deadline: 'Tue Dec 1, 11:00 AM MT',
        nextDue: '',
        order: 2,
      },
      {
        id: 'tie-amber-first-in-file',
        text: 'Amber at 6 PM listed first',
        className: 'IS 402',
        owner: 'Spencer',
        status: 'partial',
        deadline: 'Tue Dec 1, 6:00 PM MT',
        nextDue: '',
        order: 3,
      },
      {
        id: 'tie-red-second-in-file',
        text: 'Missing (red) at 6 PM listed second',
        className: 'IS 402',
        owner: 'Spencer',
        status: 'missing',
        deadline: 'Tue Dec 1, 6:00 PM MT',
        nextDue: '',
        order: 4,
      },
      {
        id: 'tie-red-third-in-file',
        text: 'Missing (red) at 6 PM listed third',
        className: 'IS 402',
        owner: 'Parker',
        status: 'missing',
        deadline: 'Tue Dec 1, 6:00 PM MT',
        nextDue: '',
        order: 5,
      },
    ];

    const res = computeDueWindows(items, FIXED_NOW);
    assert.deepEqual(
      res.today.map((r) => [r.id, r.dot, r.overdue]),
      [
        ['overdue-partial', 'red', true],
        ['partial-under-3h', 'red', false],
        ['partial-exact-3h', 'amber', false],
        ['tie-red-second-in-file', 'red', false],
        ['tie-red-third-in-file', 'red', false],
        ['tie-amber-first-in-file', 'amber', false],
      ]
    );
  });

  it('handles morning, range, and trailing-text deadlines inside computeDueWindows', () => {
    const friNow = new Date('2026-12-04T08:00:00-07:00');
    const items = [
      {
        id: 'F-morning',
        text: 'Morning check',
        className: 'Presentation',
        owner: 'All four',
        status: 'partial',
        deadline: 'Fri Dec 4, morning MT',
        nextDue: '',
        order: 0,
      },
      {
        id: 'F-range',
        text: 'Presentation slot',
        className: 'Presentation',
        owner: 'All four',
        status: 'partial',
        deadline: 'Fri Dec 4, 3:00–3:45 PM MT',
        nextDue: '',
        order: 1,
      },
      {
        id: 'F-suffix',
        text: 'Extra text after date',
        className: 'Other',
        owner: 'Parker',
        status: 'partial',
        deadline: 'Fri Dec 4 (wrap-up)',
        nextDue: '',
        order: 2,
      },
    ];

    const res = computeDueWindows(items, friNow);
    assert.equal(res.todayLabel, 'Fri Dec 4');
    assert.deepEqual(
      res.today.map((r) => [r.id, r.dueMT, r.dot]),
      [
        ['F-morning', '9:00 AM MT', 'red'],
        ['F-range', '3:00 PM MT', 'amber'],
        ['F-suffix', '11:59 PM MT', 'amber'],
      ]
    );
  });

  it('rolls over cleanly at midnight MT (2026-12-02T00:00:01-07:00)', () => {
    const items = [
      {
        id: 'TUE-ITEM',
        text: 'Tuesday item',
        className: 'IS 401',
        owner: 'Liam',
        status: 'missing',
        deadline: 'Tue Dec 1, 11:59 PM MT',
        nextDue: 'Tue Dec 1, 8:00 PM',
        order: 0,
      },
      {
        id: 'WED-ITEM',
        text: 'Wednesday item',
        className: 'IS 401',
        owner: 'Liam',
        status: 'missing',
        deadline: 'Wed Dec 2, 11:59 PM MT',
        nextDue: 'Wed Dec 2, 8:00 AM',
        order: 1,
      },
      {
        id: 'THU-ITEM',
        text: 'Thursday morning item',
        className: 'IS 401',
        owner: 'Spencer',
        status: 'partial',
        deadline: 'Thu Dec 3, 11:59 PM MT',
        nextDue: 'Thu Dec 3, 8:00 AM',
        order: 2,
      },
    ];

    const afterMidnight = new Date('2026-12-02T00:00:01-07:00');
    const res = computeDueWindows(items, afterMidnight);

    assert.equal(res.todayLabel, 'Wed Dec 2');
    assert.deepEqual(
      res.today.map((r) => r.id),
      ['WED-ITEM']
    );
    assert.equal(res.today.some((r) => r.id === 'TUE-ITEM'), false);
    assert.deepEqual(
      res.next48.map((r) => r.id),
      ['THU-ITEM']
    );
  });
});

describe('computeDueWindows — real docs/requirements.json at fixed clock', () => {
  it('produces expected Tue Dec 1 due list and prints full today table', () => {
    const raw = fs.readFileSync(REAL_REQUIREMENTS_PATH, 'utf8');
    const loaded = loadRequirements(raw);
    assert.equal(loaded.found, true);

    const allItems = loaded.classes.flatMap((c) => c.requirements);
    const due = computeDueWindows(allItems, FIXED_NOW);

    assert.equal(due.todayLabel, 'Tue Dec 1');
    const byId = new Map(due.today.map((r) => [r.id, r]));

    for (const id of ['Tue FJ-01', 'Tue FJ-02', 'Tue FJ-03', 'Tue FJ-04', 'Tue FJ-05', 'Tue FJ-06']) {
      assert.ok(byId.has(id), `expected ${id} in today list`);
    }

    // Tue FJ-01's internal target moves as agents update the file; only pin the stable shape.
    const fj01 = byId.get('Tue FJ-01');
    assert.equal(fj01.overdue, false);
    assert.ok(['red', 'amber'].includes(fj01.dot));
    assert.ok(['internal target', 'official deadline'].includes(fj01.kind));

    const fj04 = byId.get('Tue FJ-04');
    assert.equal(fj04.kind, 'internal target');
    assert.equal(fj04.dueMT, '6:00 PM MT');

    const fj05 = byId.get('Tue FJ-05');
    assert.equal(fj05.kind, 'internal target');
    assert.equal(fj05.dueMT, '8:00 PM MT');

    const fj06 = byId.get('Tue FJ-06');
    assert.equal(fj06.kind, 'internal target');
    assert.equal(fj06.dueMT, '8:00 PM MT');

    console.log('\n--- Due today (Tue Dec 1 @ 2026-12-01T08:00:00-07:00) ---');
    for (const r of due.today) {
      console.log(`${r.id} | ${r.dueMT} | ${r.kind} | ${r.dot} | ${r.status} | ${r.owner}`);
    }
    console.log(`--- Total today: ${due.today.length}, next 48 h: ${due.next48.length} ---\n`);
  });
});
