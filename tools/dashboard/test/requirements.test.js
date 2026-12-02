'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { loadRequirements, parseDue, STATUS_ORDER } = require('../lib/requirements');

const REAL_REQUIREMENTS_PATH = path.resolve(__dirname, '../../../docs/requirements.json');

test('STATUS_ORDER ranks missing before partial before done', () => {
  assert.ok(STATUS_ORDER && typeof STATUS_ORDER === 'object');
  assert.ok(STATUS_ORDER.missing < STATUS_ORDER.partial);
  assert.ok(STATUS_ORDER.partial < STATUS_ORDER.done);
});

test('parseDue parses valid Mountain Time dates and rejects invalid strings', () => {
  // Standard datetime
  const tue = parseDue('Tue Dec 1, 11:30 PM');
  assert.ok(tue instanceof Date);
  assert.equal(tue.toISOString(), '2026-12-02T06:30:00.000Z');

  // Optional trailing " MT"
  const tueMt = parseDue('Tue Dec 1, 11:30 PM MT');
  assert.ok(tueMt instanceof Date);
  assert.equal(tueMt.toISOString(), '2026-12-02T06:30:00.000Z');

  // Noon (12:00 PM) and midnight (12:00 AM)
  const noon = parseDue('Tue Dec 1, 12:00 PM');
  assert.ok(noon instanceof Date);
  assert.equal(noon.toISOString(), '2026-12-01T19:00:00.000Z');

  const midnight = parseDue('Tue Dec 1, 12:00 AM');
  assert.ok(midnight instanceof Date);
  assert.equal(midnight.toISOString(), '2026-12-01T07:00:00.000Z');

  // Date-only defaults to 23:59 MT
  const dateOnly = parseDue('Thu Dec 3');
  assert.ok(dateOnly instanceof Date);
  assert.equal(dateOnly.toISOString(), '2026-12-04T06:59:00.000Z');

  const dateOnlyMt = parseDue('Thu Dec 3 MT');
  assert.ok(dateOnlyMt instanceof Date);
  assert.equal(dateOnlyMt.toISOString(), '2026-12-04T06:59:00.000Z');

  // Incorrect weekday is ignored (Dec 1, 2026 is Tuesday, not Friday)
  const wrongWeekday = parseDue('Fri Dec 1, 11:30 PM');
  assert.ok(wrongWeekday instanceof Date);
  assert.equal(wrongWeekday.toISOString(), '2026-12-02T06:30:00.000Z');

  // Daylight Saving Time (July in America/Denver is MDT, UTC-6)
  const summer = parseDue('Sat Jul 4, 12:00 PM');
  assert.ok(summer instanceof Date);
  assert.equal(summer.toISOString(), '2026-07-04T18:00:00.000Z');

  // Garbage / empty / out-of-range inputs return null
  for (const bad of [
    'garbage',
    '',
    '   ',
    null,
    undefined,
    12345,
    'Tue Dec 32, 11:30 PM',
    'Tue Feb 29, 11:30 PM',
    'Tue Dec 1, 13:00 PM',
    'Tue Dec 1, 0:00 AM',
    'Tue Dec 1, 11:60 PM',
    'Tue Dec 1, 11:30 PM EST',
    'Fri Dec 4, morning MT',
    'Fri Dec 4, 3:00–3:45 PM MT',
  ]) {
    assert.equal(parseDue(bad), null, `expected null for ${JSON.stringify(bad)}`);
  }
});

test('loadRequirements handles missing, empty, invalid JSON, and bad shapes without throwing', () => {
  for (const input of ['{bad', undefined, null, '', '   ', '{"requirements":"x"}', '[]', 42]) {
    const res = loadRequirements(input);
    assert.equal(res.found, false);
    assert.equal(typeof res.error, 'string');
    assert.ok(res.error.length > 0);
    assert.equal(res.total, 0);
    assert.equal(res.done, 0);
    assert.equal(res.partial, 0);
    assert.equal(res.missing, 0);
    assert.deepEqual(res.classes, []);
    assert.deepEqual(res.nextSteps, []);
    assert.deepEqual(res.invalid, []);
    assert.deepEqual(res.people, []);
    assert.deepEqual(res.statusValues, []);
    assert.deepEqual(res.domains, {});
  }

  // Error message scrubs secret-like tokens if they appear in malformed JSON
  // Token assembled at runtime so no token-shaped literal sits in the source.
  const fakeToken = ['gh', 'p_'].join('') + '1234567890abcdefghij123456';
  const scrubbed = loadRequirements(`{ ${fakeToken} }`);
  assert.equal(scrubbed.found, false);
  assert.ok(!scrubbed.error.includes(fakeToken));
});

test('loadRequirements parses the real docs/requirements.json completely and validly', () => {
  const raw = fs.readFileSync(REAL_REQUIREMENTS_PATH, 'utf8');
  const res = loadRequirements(raw);

  assert.equal(res.found, true);
  assert.equal(res.error, null);
  assert.equal(res.schemaVersion, 1);
  assert.equal(typeof res.updated, 'string');
  assert.ok(res.updatedMT.endsWith(' MT'));
  assert.notEqual(res.updatedMT, '—');

  assert.equal(res.total, 289);
  assert.equal(res.done + res.partial + res.missing, 289);
  assert.deepEqual(res.invalid, []);

  const expectedClassKeys = ['IS401', 'IS402', 'IS403', 'IS404', 'Presentation', 'Other'];
  const expectedClassNames = ['IS 401', 'IS 402', 'IS 403', 'IS 404', 'Presentation', 'Other'];
  assert.deepEqual(
    res.classes.map((c) => c.key),
    expectedClassKeys
  );
  assert.deepEqual(
    res.classes.map((c) => c.name),
    expectedClassNames
  );

  const classTotalSum = res.classes.reduce((sum, c) => sum + c.total, 0);
  assert.equal(classTotalSum, 289);

  for (const key of ['IS401', 'IS402', 'IS403', 'IS404', 'Presentation']) {
    const bucket = res.classes.find((c) => c.key === key);
    assert.ok(bucket, `missing class ${key}`);
    assert.ok(bucket.total > 0, `expected ${key}.total > 0`);
  }

  const statusSet = new Set(res.statusValues);
  const seenIds = new Set();

  for (const bucket of res.classes) {
    assert.equal(bucket.requirements.length, bucket.total);
    assert.equal(bucket.done + bucket.partial + bucket.missing, bucket.total);

    let sawDone = false;
    let prevRank = -Infinity;
    let prevOrder = -1;

    for (const item of bucket.requirements) {
      assert.ok(item.cls, `item ${item.id} must have a class`);
      assert.equal(item.cls, bucket.key);
      assert.equal(item.className, bucket.name);
      assert.ok(statusSet.has(item.status), `status ${item.status} not in statusValues`);
      assert.ok(item.id.length > 0);
      assert.equal(seenIds.has(item.id), false, `duplicate id ${item.id}`);
      seenIds.add(item.id);

      if (item.status === 'done') {
        sawDone = true;
      } else {
        assert.equal(sawDone, false, `not-done item ${item.id} appeared after done in ${bucket.key}`);
      }

      const rank = STATUS_ORDER[item.status];
      assert.ok(rank >= prevRank, `status sort violation in ${bucket.key} at ${item.id}`);
      if (rank === prevRank) {
        assert.ok(item.order > prevOrder, `file order tie-break violated in ${bucket.key} at ${item.id}`);
      }
      prevRank = rank;
      prevOrder = item.order;
    }
  }

  assert.equal(seenIds.size, 289);
  assert.deepEqual(res.people, ['Parker', 'Liam', 'Spencer', 'James', 'Claude']);

  // Verify nextSteps invariants
  assert.ok(res.nextSteps.length > 0);
  for (let i = 0; i < res.nextSteps.length; i += 1) {
    const item = res.nextSteps[i];
    assert.notEqual(item.status, 'done');
    assert.equal(typeof item.nextDueAt, 'string');
    assert.ok(!Number.isNaN(Date.parse(item.nextDueAt)));
    assert.ok(item.nextDueMT.endsWith(' MT'));

    if (i > 0) {
      const prev = res.nextSteps[i - 1];
      const prevMs = Date.parse(prev.nextDueAt);
      const curMs = Date.parse(item.nextDueAt);
      assert.ok(prevMs <= curMs, `nextSteps not sorted ascending at index ${i}`);
      if (prevMs === curMs) {
        assert.ok(
          !(prev.status === 'partial' && item.status === 'missing'),
          `partial (${prev.id}) came before missing (${item.id}) at equal due time ${item.nextDueAt}`
        );
      }
    }
  }
});

test('inline fixture: nextSteps tie-break puts missing before partial and excludes empty next_due and done', () => {
  const fixture = JSON.stringify({
    schema_version: 1,
    updated: '2026-12-01T08:00:00-07:00',
    classes: ['IS401'],
    status_values: ['done', 'partial', 'missing'],
    domains: { D1: 'Database' },
    requirements: [
      {
        id: 'R-partial-first',
        cls: 'IS401',
        section: 'S',
        text: 'Partial item listed first',
        status: 'partial',
        deadline: 'Tue Dec 1, 11:59 PM MT',
        owner: 'All four',
        domain: 'D1',
        evidence: '',
        next_step: 'Finish partial',
        next_due: 'Tue Dec 1, 8:00 PM',
      },
      {
        id: 'R-missing-second',
        cls: 'IS401',
        section: 'S',
        text: 'Missing item listed second',
        status: 'missing',
        deadline: 'Tue Dec 1, 11:59 PM MT',
        owner: 'Claude (automated)',
        domain: 'D1',
        evidence: '',
        next_step: 'Start missing',
        next_due: 'Tue Dec 1, 8:00 PM',
      },
      {
        id: 'R-no-due',
        cls: 'IS401',
        section: 'S',
        text: 'No due date',
        status: 'missing',
        deadline: '',
        owner: 'Liam',
        domain: null,
        evidence: '',
        next_step: 'Unscheduled',
        next_due: '',
      },
      {
        id: 'R-done-with-due',
        cls: 'IS401',
        section: 'S',
        text: 'Already done',
        status: 'done',
        deadline: '',
        owner: 'Parker',
        domain: 'D1',
        evidence: 'ok',
        next_step: 'None',
        next_due: 'Tue Dec 1, 7:00 PM',
      },
    ],
  });

  const res = loadRequirements(fixture);
  assert.equal(res.found, true);
  assert.deepEqual(res.invalid, []);
  assert.deepEqual(
    res.nextSteps.map((r) => r.id),
    ['R-missing-second', 'R-partial-first']
  );

  // Verify people expansion ("All four" + "Claude (automated)")
  const allFourItem = res.nextSteps.find((r) => r.id === 'R-partial-first');
  assert.deepEqual(allFourItem.people, ['Parker', 'Liam', 'Spencer', 'James']);
  assert.equal(allFourItem.domainName, 'Database');
  assert.equal(allFourItem.nextDueAt, '2026-12-02T03:00:00.000Z');
  assert.ok(allFourItem.nextDueMT.endsWith(' MT'));

  const claudeItem = res.nextSteps.find((r) => r.id === 'R-missing-second');
  assert.deepEqual(claudeItem.people, ['Claude']);

  const noDueItem = res.classes[0].requirements.find((r) => r.id === 'R-no-due');
  assert.equal(noDueItem.nextDueAt, null);
  assert.equal(noDueItem.nextDueMT, '');
  assert.equal(noDueItem.domain, null);
  assert.equal(noDueItem.domainName, '');
});

test('invalid fixture flags unknown status, duplicate id, missing id, and routes unknown cls to Unclassified', () => {
  const fixture = JSON.stringify({
    schema_version: 1,
    updated: '2026-12-01T08:00:00-07:00',
    classes: ['IS401'],
    status_values: ['done', 'partial', 'missing'],
    domains: {},
    requirements: [
      {
        id: 'DUP-1',
        cls: 'IS401',
        section: 'S',
        text: 'Done item',
        status: 'done',
        deadline: '',
        owner: 'Parker',
        domain: null,
        evidence: '',
        next_step: '',
        next_due: '',
      },
      {
        id: 'DUP-1',
        cls: 'IS401',
        section: 'S',
        text: 'Duplicate id + missing status',
        status: 'missing',
        deadline: '',
        owner: 'Liam',
        domain: null,
        evidence: '',
        next_step: '',
        next_due: '',
      },
      {
        id: 'BAD-STATUS',
        cls: 'IS401',
        section: 'S',
        text: 'Unknown status should sort first',
        status: 'blocked',
        deadline: '',
        owner: 'Spencer',
        domain: null,
        evidence: '',
        next_step: 'Unblock',
        next_due: 'Tue Dec 1, 9:00 PM',
      },
      {
        id: 'BAD-CLS',
        cls: 'IS999',
        section: 'S',
        text: 'Unknown class goes to Unclassified',
        status: 'partial',
        deadline: '',
        owner: 'James',
        domain: null,
        evidence: '',
        next_step: '',
        next_due: '',
      },
      {
        id: '',
        cls: 'IS401',
        section: 'S',
        text: 'Missing id',
        status: 'partial',
        deadline: '',
        owner: '',
        domain: null,
        evidence: '',
        next_step: '',
        next_due: '',
      },
    ],
  });

  const res = loadRequirements(fixture);
  assert.equal(res.found, true);
  assert.equal(res.total, 5);
  assert.equal(res.done, 1);
  assert.equal(res.partial, 2);
  assert.equal(res.missing, 1);

  // All expected problems appear in invalid[]
  assert.ok(
    res.invalid.some((e) => e.id === 'DUP-1' && /duplicate/i.test(e.problem)),
    'expected duplicate id problem'
  );
  assert.ok(
    res.invalid.some((e) => e.id === 'BAD-STATUS' && /status/i.test(e.problem)),
    'expected unknown status problem'
  );
  assert.ok(
    res.invalid.some((e) => e.id === 'BAD-CLS' && /class/i.test(e.problem)),
    'expected unknown class problem'
  );
  assert.ok(
    res.invalid.some((e) => e.id === '' && /id/i.test(e.problem)),
    'expected missing id problem'
  );

  // Unclassified synthetic class is appended at the end
  assert.deepEqual(
    res.classes.map((c) => c.key),
    ['IS401', 'Unclassified']
  );
  const unclassified = res.classes[1];
  assert.equal(unclassified.name, 'Unclassified');
  assert.equal(unclassified.total, 1);
  assert.equal(unclassified.partial, 1);
  assert.equal(unclassified.requirements[0].id, 'BAD-CLS');
  assert.equal(unclassified.requirements[0].className, 'Unclassified');

  // Inside IS401, unknown status ('blocked') sorts first, then missing, partial, done
  const is401 = res.classes[0];
  assert.deepEqual(
    is401.requirements.map((r) => r.status),
    ['blocked', 'missing', 'partial', 'done']
  );

  // Unknown-status item with a valid next_due still surfaces in nextSteps
  assert.deepEqual(
    res.nextSteps.map((r) => r.id),
    ['BAD-STATUS']
  );

  // Top-level people only lists known names that actually occur (Claude is absent here)
  assert.deepEqual(res.people, ['Parker', 'Liam', 'Spencer', 'James']);
});
