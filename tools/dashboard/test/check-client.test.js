'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  loadOverrides,
  resolveChecked,
  setOverride,
} = require('../lib/check-client');

function makeStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    dump: () => Object.fromEntries(store.entries()),
  };
}

describe('lib/check-client (localStorage v1->v2 migration and overrides)', () => {
  it('migrates v1 true keys to v2 on first load and ignores non-true entries', () => {
    const storage = makeStorage({
      [STORAGE_KEY_V1]: JSON.stringify({ 's-brand-1': true, 's-other-1': true, 's-bad': false, 's-str': 'yes' }),
    });
    const overrides = loadOverrides(storage, STORAGE_KEY_V2, STORAGE_KEY_V1);
    assert.deepEqual(overrides, { 's-brand-1': true, 's-other-1': true });
    assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEY_V2)), { 's-brand-1': true, 's-other-1': true });
  });

  it('prefers v2 once present and supports explicit false overrides on auto-checked items', () => {
    const storage = makeStorage({
      [STORAGE_KEY_V1]: JSON.stringify({ 's-brand-1': true }),
      [STORAGE_KEY_V2]: JSON.stringify({ 's-brand-1': false, 's-manual-1': true }),
    });
    const overrides = loadOverrides(storage, STORAGE_KEY_V2, STORAGE_KEY_V1);
    assert.deepEqual(overrides, { 's-brand-1': false, 's-manual-1': true });

    // Auto-checked item overridden to false -> unchecked
    assert.equal(resolveChecked('s-brand-1', true, overrides), false);
    // Auto-checked item with no override -> checked
    assert.equal(resolveChecked('s-brand-2', true, overrides), true);
    // Manual item overridden to true -> checked
    assert.equal(resolveChecked('s-manual-1', false, overrides), true);
    // Manual item with no override -> unchecked
    assert.equal(resolveChecked('s-manual-2', false, overrides), false);
  });

  it('setOverride writes explicit true/false while preserving unrelated keys', () => {
    const initial = { 's-legacy-99': true, 's-brand-1': true };
    const afterUncheck = setOverride(initial, 's-brand-1', false);
    assert.deepEqual(afterUncheck, { 's-legacy-99': true, 's-brand-1': false });
    const afterCheck = setOverride(afterUncheck, 's-other-2', true);
    assert.deepEqual(afterCheck, { 's-legacy-99': true, 's-brand-1': false, 's-other-2': true });
    // Original object not mutated
    assert.deepEqual(initial, { 's-legacy-99': true, 's-brand-1': true });
  });

  it('degrades cleanly on corrupt JSON or unavailable storage', () => {
    const badStorage = makeStorage({ [STORAGE_KEY_V2]: '{not-json' });
    assert.deepEqual(loadOverrides(badStorage, STORAGE_KEY_V2, STORAGE_KEY_V1), {});
    assert.deepEqual(loadOverrides(null, STORAGE_KEY_V2, STORAGE_KEY_V1), {});
  });
});
