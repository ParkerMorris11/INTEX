'use strict';

/**
 * The fixed bottom tab bar must never hide content: the page leaves room for
 * it (plus the phone's safe-area inset), the stuck "+ Add" bar sits above it,
 * and on short screens that bar scrolls with the page. (Source checks; the
 * 360x640 and 200% zoom pass was done in a real browser.)
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.resolve(__dirname, '../field-app/css/field.css'), 'utf8');

test('the page leaves room for the bottom tab bar and the safe-area inset', () => {
  assert.match(css, /body \{ padding-bottom: calc\(var\(--tabs-h\) \+ env\(safe-area-inset-bottom\)\); \}/);
  assert.match(css, /\.add-bar \{ bottom: calc\(var\(--tabs-h\) \+ env\(safe-area-inset-bottom\)\); \}/);
  assert.match(css, /\.tabs \{\s*position: fixed;[^}]*padding: 0 0 env\(safe-area-inset-bottom\)/);
});

test('on short screens the add bar scrolls with the page', () => {
  assert.match(css, /@media \(max-height: 480px\) \{\s*\.add-bar \{ position: static;/);
});

test('on a Chromebook the tabs become a left rail and the page makes room for it', () => {
  assert.match(css, /@media \(min-width: 900px\) \{\s*body \{ padding: 0 0 0 200px; \}/);
});
