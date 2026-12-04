'use strict';

/**
 * A phone that already has this app keeps its cached files until sw.js changes.
 * So whenever a cached field-app file changes, sw.js must change too: bump
 * CACHE_VERSION and update the "shell-hash" line. This test fails until both
 * are done, and prints the new hash.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const dir = path.resolve(__dirname, '../field-app');
const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');

function shellHash() {
  const shell = sw.slice(sw.indexOf('const SHELL = ['), sw.indexOf('];', sw.indexOf('const SHELL = [')));
  const files = [...shell.matchAll(/'\/field\/([^']*)'/g)].map((m) => m[1]).filter((f) => f && !f.endsWith('/') && fs.existsSync(path.join(dir, f))).sort();
  const h = crypto.createHash('sha256');
  for (const f of files) h.update(f).update(fs.readFileSync(path.join(dir, f)));
  h.update(fs.readFileSync(path.join(dir, 'index.html')));
  return h.digest('hex').slice(0, 16);
}

test('sw.js is bumped whenever a cached field-app file changes', () => {
  const m = sw.match(/\/\/ shell-hash: ([0-9a-f]{16})/);
  assert.ok(m, 'sw.js needs a "// shell-hash: <16 hex>" line');
  const now = shellHash();
  assert.equal(m[1], now, `cached field-app files changed. Bump CACHE_VERSION in sw.js and set "// shell-hash: ${now}".`);
});
