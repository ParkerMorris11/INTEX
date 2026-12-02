'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { parseCommandCenter } = require('../lib/parse-command-center');
const { loadRequirements } = require('../lib/requirements');

const MISSING_FIXTURE = path.resolve(__dirname, 'fixtures/command-center-missing.md');

describe('degradation when sections or files are missing', () => {
  it('parses command-center-missing.md with missing PRs and Domains without throwing', () => {
    const md = fs.readFileSync(MISSING_FIXTURE, 'utf8');
    const res = parseCommandCenter(md);

    assert.equal(res.lastUpdated, null);
    assert.deepEqual(res.prs, { found: false, rows: [] });
    assert.deepEqual(res.domains, { found: false, rows: [] });
    assert.equal(res.nextUp.found, true);
    assert.equal(res.nextUp.items.length, 2);
    assert.equal(res.nextUp.items[0].done, true);
    assert.equal(res.nextUp.items[1].done, false);
    assert.equal(res.log.found, true);
    assert.equal(res.log.entries.length, 2);
    assert.equal(res.log.entries[0].when, 'Tue 9:10 AM');
  });

  it('returns found:false and empty collections on empty or undefined command-center input', () => {
    for (const input of ['', undefined, null]) {
      const res = parseCommandCenter(input);
      assert.equal(res.lastUpdated, null);
      assert.deepEqual(res.prs, { found: false, rows: [] });
      assert.deepEqual(res.nextUp, { found: false, items: [] });
      assert.deepEqual(res.domains, { found: false, rows: [] });
      assert.deepEqual(res.log, { found: false, entries: [] });
    }
  });

  it('returns found:false and empty collections on missing or invalid requirements input', () => {
    for (const input of ['', undefined, null, '{not-json', '{"other":1}']) {
      const res = loadRequirements(input);
      assert.equal(res.found, false);
      assert.equal(typeof res.error, 'string');
      assert.equal(res.total, 0);
      assert.equal(res.done, 0);
      assert.equal(res.partial, 0);
      assert.equal(res.missing, 0);
      assert.deepEqual(res.classes, []);
      assert.deepEqual(res.nextSteps, []);
    }
  });
});
