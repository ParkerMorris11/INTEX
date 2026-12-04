'use strict';

/**
 * Shared phone: the Notes screen must ask "is this still the worker signed in?"
 * after every slow read and before every save or delete, and the app must look
 * again whenever its tab is shown. (Source checks; the two-account run in a real
 * browser was done by hand.)
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../field-app', f), 'utf8');
const notes = read('js/notes.js');
const app = read('js/app.js');

test('Notes re-checks the signed-in worker before drawing, saving and deleting', () => {
  assert.match(notes, /async function stillMe\(me\)/);
  assert.equal((notes.match(/await stillMe\(me\)/g) || []).length >= 3, true, 'draw, save and delete each ask');
  assert.match(notes, /pending_logout/);
});

test('the app looks again at the signed-in worker when its tab is shown', () => {
  assert.match(app, /document\.addEventListener\('visibilitychange'/);
  assert.match(app, /window\.addEventListener\('focus', checkAccount\)/);
});

test('a note says plainly, and always, that leaders can read it', () => {
  assert.match(notes, /You and your leaders can read this note\./);
});
