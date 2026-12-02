'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  textHash,
  loadOverrides,
  getActiveOverride,
  resolveChecked,
  setOverride,
  clearOverride,
} = require('../lib/check-client');

function makeStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    dump: () => Object.fromEntries(store.entries()),
  };
}

describe('lib/check-client (v2 schema, v1->v2 migration, stale hash pruning, overrides)', () => {
  const NOW = '2026-12-01T18:00:00.000Z';

  it('textHash produces deterministic 8-hex-char FNV-1a hashes', () => {
    const h1 = textHash('Logo files');
    const h2 = textHash('Logo files');
    const h3 = textHash('Logo files updated');
    assert.match(h1, /^[0-9a-f]{8}$/);
    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
  });

  it('migrates v1 true keys to v2 { v: "done", at, h }, ignores non-true entries, and leaves v1 key in place', () => {
    const hBrand = textHash('Logo files');
    const hOther = textHash('Color palette');
    const v1Raw = JSON.stringify({ 's-brand-1': true, 's-other-1': true, 's-bad': false, 's-str': 'yes' });
    const storage = makeStorage({ [STORAGE_KEY_V1]: v1Raw });
    const itemHashes = { 's-brand-1': hBrand, 's-other-1': hOther };

    const overrides = loadOverrides(storage, itemHashes, STORAGE_KEY_V2, STORAGE_KEY_V1, NOW);

    assert.deepEqual(overrides, {
      's-brand-1': { v: 'done', at: NOW, h: hBrand },
      's-other-1': { v: 'done', at: NOW, h: hOther },
    });
    assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEY_V2)), overrides);
    // v1 key MUST remain untouched in storage
    assert.equal(storage.getItem(STORAGE_KEY_V1), v1Raw);
  });

  it('drops stale overrides whose saved text hash does not match the current item hash', () => {
    const oldH = textHash('Old requirement wording');
    const newH = textHash('Rewritten requirement wording');
    const keepH = textHash('Unchanged item');
    const storage = makeStorage({
      [STORAGE_KEY_V2]: JSON.stringify({
        's-changed': { v: 'not', at: NOW, h: oldH },
        's-same': { v: 'done', at: NOW, h: keepH },
      }),
    });

    const overrides = loadOverrides(
      storage,
      { 's-changed': newH, 's-same': keepH },
      STORAGE_KEY_V2,
      STORAGE_KEY_V1,
      NOW
    );

    assert.deepEqual(overrides, {
      's-same': { v: 'done', at: NOW, h: keepH },
    });
    assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEY_V2)), {
      's-same': { v: 'done', at: NOW, h: keepH },
    });
    // Also verify getActiveOverride / resolveChecked ignore a stale hash directly
    const staleMap = { 's-changed': { v: 'not', at: NOW, h: oldH } };
    assert.equal(getActiveOverride('s-changed', newH, staleMap), null);
    assert.equal(resolveChecked('s-changed', true, newH, staleMap), true);
  });

  it('manual overrides beat auto in both directions ("done" and "not")', () => {
    const h1 = textHash('Auto checked item');
    const h2 = textHash('Auto unchecked item');
    const h3 = textHash('Auto checked untouched');
    const h4 = textHash('Manual untouched');

    let overrides = {};
    overrides = setOverride(overrides, 's-auto-on', false, h1, NOW);
    overrides = setOverride(overrides, 's-auto-off', true, h2, NOW);

    assert.deepEqual(overrides['s-auto-on'], { v: 'not', at: NOW, h: h1 });
    assert.deepEqual(overrides['s-auto-off'], { v: 'done', at: NOW, h: h2 });

    // Auto-checked overridden to "not" -> unchecked
    assert.equal(resolveChecked('s-auto-on', true, h1, overrides), false);
    // Auto-unchecked overridden to "done" -> checked
    assert.equal(resolveChecked('s-auto-off', false, h2, overrides), true);
    // Untouched auto-checked -> checked
    assert.equal(resolveChecked('s-auto-keep', true, h3, overrides), true);
    // Untouched manual/unchecked -> unchecked
    assert.equal(resolveChecked('s-manual-keep', false, h4, overrides), false);
  });

  it('clearOverride resets an item back to its auto state without mutating input', () => {
    const h1 = textHash('Auto item');
    const h2 = textHash('Other item');
    const initial = {
      's-1': { v: 'not', at: NOW, h: h1 },
      's-2': { v: 'done', at: NOW, h: h2 },
    };

    const cleared = clearOverride(initial, 's-1');
    assert.deepEqual(cleared, { 's-2': { v: 'done', at: NOW, h: h2 } });
    // Original object not mutated
    assert.ok('s-1' in initial);

    // Back to auto state (true -> true, false -> false)
    assert.equal(getActiveOverride('s-1', h1, cleared), null);
    assert.equal(resolveChecked('s-1', true, h1, cleared), true);
    assert.equal(resolveChecked('s-1', false, h1, cleared), false);
    // Unrelated override preserved
    assert.equal(resolveChecked('s-2', false, h2, cleared), true);
  });

  it('never crashes when storage.getItem or storage.setItem throws or JSON is corrupt', () => {
    const throwingGet = {
      getItem: () => { throw new Error('SecurityError'); },
      setItem: () => { throw new Error('QuotaExceededError'); },
    };
    assert.deepEqual(loadOverrides(throwingGet, {}, STORAGE_KEY_V2, STORAGE_KEY_V1, NOW), {});

    const h1 = textHash('Item 1');
    const throwingSetOnMigrate = {
      getItem: (k) => (k === STORAGE_KEY_V1 ? JSON.stringify({ 's-1': true }) : null),
      setItem: () => { throw new Error('QuotaExceededError'); },
    };
    assert.deepEqual(
      loadOverrides(throwingSetOnMigrate, { 's-1': h1 }, STORAGE_KEY_V2, STORAGE_KEY_V1, NOW),
      { 's-1': { v: 'done', at: NOW, h: h1 } }
    );

    const throwingSetOnPrune = {
      getItem: (k) => (k === STORAGE_KEY_V2 ? JSON.stringify({ 's-1': { v: 'done', at: NOW, h: '00000000' } }) : null),
      setItem: () => { throw new Error('QuotaExceededError'); },
    };
    assert.deepEqual(
      loadOverrides(throwingSetOnPrune, { 's-1': h1 }, STORAGE_KEY_V2, STORAGE_KEY_V1, NOW),
      {}
    );

    const badJson = makeStorage({ [STORAGE_KEY_V2]: '{not-json' });
    assert.deepEqual(loadOverrides(badJson, {}, STORAGE_KEY_V2, STORAGE_KEY_V1, NOW), {});
    assert.deepEqual(loadOverrides(null, {}, STORAGE_KEY_V2, STORAGE_KEY_V1, NOW), {});
  });
});

describe('lib/check-client file tick precedence (own override > auto rule > "- [x]" in the file)', () => {
  const NOW = '2026-12-01T18:00:00.000Z';

  it('file tick checks an item with no auto rule and no override', () => {
    assert.equal(resolveChecked('s-a-1', false, 'h', {}, true), true);
    assert.equal(resolveChecked('s-a-1', false, 'h', {}, false), false);
    assert.equal(resolveChecked('s-a-1', false, 'h', {}), false);
  });

  it('a passing auto rule still checks the item; a missing rule does not block the file tick', () => {
    assert.equal(resolveChecked('s-a-1', true, 'h', {}, false), true);
    assert.equal(resolveChecked('s-a-1', false, 'h', {}, true), true);
  });

  it('a viewer override wins over both the auto rule and the file tick', () => {
    const off = setOverride({}, 's-a-1', false, 'h', NOW);
    assert.equal(resolveChecked('s-a-1', true, 'h', off, true), false);
    const on = setOverride({}, 's-a-2', true, 'h', NOW);
    assert.equal(resolveChecked('s-a-2', false, 'h', on, false), true);
    // clearing the override falls back to the file tick
    assert.equal(resolveChecked('s-a-1', false, 'h', clearOverride(off, 's-a-1'), true), true);
  });
});
