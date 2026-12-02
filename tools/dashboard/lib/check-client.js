'use strict';
// Pure checklist override + localStorage v1->v2 migration logic shared by Node tests
// and the browser (inlined via Function.prototype.toString into lib/render-static.js).
//
// v2 storage shape: { [id]: { v: 'done' | 'not', at: <isoString>, h: <8-hex-fnv1a> } }
// Legacy boolean entries in v2 are also read cleanly.

const STORAGE_KEY_V1 = 'intex-407-simple-reqs-v1';
const STORAGE_KEY_V2 = 'intex-407-simple-reqs-v2';

function textHash(str) {
  var s = String(str == null ? '' : str);
  var h = 2166136261;
  for (var i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ('00000000' + (h >>> 0).toString(16)).slice(-8);
}

function loadOverrides(storage, itemHashes, keyV2, keyV1, nowIso) {
  var k2 = keyV2 || 'intex-407-simple-reqs-v2';
  var k1 = keyV1 || 'intex-407-simple-reqs-v1';
  var hashes = itemHashes && typeof itemHashes === 'object' ? itemHashes : {};
  var ts = typeof nowIso === 'string' && nowIso ? nowIso : new Date().toISOString();
  var map = {};
  if (!storage || typeof storage.getItem !== 'function') return map;
  try {
    var raw2 = storage.getItem(k2);
    if (raw2 !== null && raw2 !== undefined) {
      var parsed2 = JSON.parse(raw2 || '{}');
      var pruned = false;
      if (parsed2 && typeof parsed2 === 'object' && !Array.isArray(parsed2)) {
        for (var k in parsed2) {
          if (!Object.prototype.hasOwnProperty.call(parsed2, k)) continue;
          var entry = parsed2[k];
          var expectedH = Object.prototype.hasOwnProperty.call(hashes, k) ? String(hashes[k] || '') : '';
          if (typeof entry === 'boolean') {
            map[k] = { v: entry ? 'done' : 'not', at: ts, h: expectedH };
            pruned = true;
          } else if (entry && typeof entry === 'object' && (entry.v === 'done' || entry.v === 'not')) {
            var savedH = typeof entry.h === 'string' ? entry.h : '';
            if (expectedH && savedH && savedH !== expectedH) {
              pruned = true;
              continue;
            }
            map[k] = {
              v: entry.v,
              at: typeof entry.at === 'string' ? entry.at : ts,
              h: savedH || expectedH,
            };
          } else {
            pruned = true;
          }
        }
      }
      if (pruned && typeof storage.setItem === 'function') {
        try { storage.setItem(k2, JSON.stringify(map)); } catch (e) {}
      }
      return map;
    }
    var raw1 = storage.getItem(k1);
    if (raw1 !== null && raw1 !== undefined) {
      var parsed1 = JSON.parse(raw1 || '{}');
      if (parsed1 && typeof parsed1 === 'object' && !Array.isArray(parsed1)) {
        for (var k1Name in parsed1) {
          if (Object.prototype.hasOwnProperty.call(parsed1, k1Name) && parsed1[k1Name] === true) {
            var h1 = Object.prototype.hasOwnProperty.call(hashes, k1Name) ? String(hashes[k1Name] || '') : '';
            map[k1Name] = { v: 'done', at: ts, h: h1 };
          }
        }
      }
      if (typeof storage.setItem === 'function') {
        try { storage.setItem(k2, JSON.stringify(map)); } catch (e) {}
      }
    }
  } catch (e) {
    return {};
  }
  return map;
}

function getActiveOverride(id, itemHash, overrides) {
  if (!overrides || !Object.prototype.hasOwnProperty.call(overrides, id)) return null;
  var entry = overrides[id];
  if (typeof entry === 'boolean') return entry ? 'done' : 'not';
  if (!entry || typeof entry !== 'object' || (entry.v !== 'done' && entry.v !== 'not')) return null;
  if (itemHash && entry.h && entry.h !== itemHash) return null;
  return entry.v;
}

// Precedence: the viewer's own override, then a passing auto rule, then the team tick
// written in simple-requirements.md (`- [x]`, passed as fileChecked).
function resolveChecked(id, autoChecked, itemHash, overrides, fileChecked) {
  var v = getActiveOverride(id, itemHash, overrides);
  if (v === 'done') return true;
  if (v === 'not') return false;
  return Boolean(autoChecked) || Boolean(fileChecked);
}

function setOverride(overrides, id, checked, itemHash, nowIso) {
  var next = {};
  var ts = typeof nowIso === 'string' && nowIso ? nowIso : new Date().toISOString();
  if (overrides && typeof overrides === 'object') {
    for (var k in overrides) {
      if (!Object.prototype.hasOwnProperty.call(overrides, k)) continue;
      var entry = overrides[k];
      if (entry && typeof entry === 'object' && (entry.v === 'done' || entry.v === 'not')) {
        next[k] = { v: entry.v, at: entry.at || ts, h: typeof entry.h === 'string' ? entry.h : '' };
      }
    }
  }
  next[id] = {
    v: checked ? 'done' : 'not',
    at: ts,
    h: typeof itemHash === 'string' ? itemHash : '',
  };
  return next;
}

function clearOverride(overrides, id) {
  var next = {};
  if (overrides && typeof overrides === 'object') {
    for (var k in overrides) {
      if (k !== id && Object.prototype.hasOwnProperty.call(overrides, k)) {
        next[k] = overrides[k];
      }
    }
  }
  return next;
}

module.exports = {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  textHash,
  loadOverrides,
  getActiveOverride,
  resolveChecked,
  setOverride,
  clearOverride,
};
