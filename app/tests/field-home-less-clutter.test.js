// Field app home list: a returned entry is shown once (in the "needs fixing" box), the header
// says when work was last sent, and the fix screen folds the type tiles away.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'field-app', f), 'utf8');

test('returned entries are listed once, and the header shows when the app last checked in', () => {
  const app = read('js/app.js');
  assert.match(app, /entries\.filter\(\(e\) => !needsFix\(e\)\)\.map/);
  assert.match(app, /Last checked \$\{whenText\(s\.lastSyncAt\)\}/);
});

test('fix screen folds the type tiles away', () => {
  const form = read('js/form.js');
  assert.match(form, /tap to change the type/);
});

test('help box, tick on the chosen tile, no "keep mine" when a leader already approved', () => {
  assert.match(read('index.html'), /<summary>Help<\/summary>/);
  assert.match(read('css/field.css'), /\.type-tile:has\(input:checked\)::after/);
  assert.match(read('js/conflicts.js'), /review_status === 'approved' \? null/);
  assert.doesNotMatch(read('css/field.css'), /font-size: 1[45]px/, 'no text under 16px');
  const sync = read('js/sync.js');
  assert.match(sync, /err\.permanent\s*\?\s*'Photo not sent\. Tap Retry or remove it\.'/);
  assert.match(sync, /Could not send\. We will try again\./);
});
