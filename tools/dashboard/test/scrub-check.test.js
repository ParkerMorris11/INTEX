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
  assert.deepStrictEqual(findLeaks('IS 401 · Due 11:59 PM MT · PR #4 merged · 53/53 tests', 'f'), []);
});
