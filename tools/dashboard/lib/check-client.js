'use strict';
// Pure checklist override + localStorage v1->v2 migration logic shared by Node tests
// and the browser (inlined via Function.prototype.toString into lib/render-static.js).

const STORAGE_KEY_V1 = 'intex-407-simple-reqs-v1';
const STORAGE_KEY_V2 = 'intex-407-simple-reqs-v2';

function loadOverrides(storage, keyV2, keyV1) {
  var k2 = keyV2 || 'intex-407-simple-reqs-v2';
  var k1 = keyV1 || 'intex-407-simple-reqs-v1';
  var map = {};
  if (!storage || typeof storage.getItem !== 'function') return map;
  try {
    var raw2 = storage.getItem(k2);
    if (raw2 !== null && raw2 !== undefined) {
      var parsed2 = JSON.parse(raw2 || '{}');
      if (parsed2 && typeof parsed2 === 'object' && !Array.isArray(parsed2)) {
        for (var k in parsed2) {
          if (Object.prototype.hasOwnProperty.call(parsed2, k) && typeof parsed2[k] === 'boolean') {
            map[k] = parsed2[k];
          }
        }
      }
      return map;
    }
    var raw1 = storage.getItem(k1);
    if (raw1 !== null && raw1 !== undefined) {
      var parsed1 = JSON.parse(raw1 || '{}');
      if (parsed1 && typeof parsed1 === 'object' && !Array.isArray(parsed1)) {
        for (var k1Name in parsed1) {
          if (Object.prototype.hasOwnProperty.call(parsed1, k1Name) && parsed1[k1Name] === true) {
            map[k1Name] = true;
          }
        }
      }
      if (typeof storage.setItem === 'function') {
        storage.setItem(k2, JSON.stringify(map));
      }
    }
  } catch (e) {
    return {};
  }
  return map;
}

function resolveChecked(id, autoChecked, overrides) {
  if (overrides && Object.prototype.hasOwnProperty.call(overrides, id) && typeof overrides[id] === 'boolean') {
    return overrides[id];
  }
  return Boolean(autoChecked);
}

function setOverride(overrides, id, checked) {
  var next = {};
  if (overrides && typeof overrides === 'object') {
    for (var k in overrides) {
      if (Object.prototype.hasOwnProperty.call(overrides, k) && typeof overrides[k] === 'boolean') {
        next[k] = overrides[k];
      }
    }
  }
  next[id] = Boolean(checked);
  return next;
}

module.exports = {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  loadOverrides,
  resolveChecked,
  setOverride,
};
