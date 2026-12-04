'use strict';

/**
 * New entry, step 3: the worker picks which extras a job needs (receipt photo,
 * photos, note). Plain source checks so a refactor cannot quietly drop them.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const form = fs.readFileSync(path.resolve(__dirname, '../field-app/js/form.js'), 'utf8');

test('new entry offers receipt, photos and a note as optional extras', () => {
  for (const words of ['What do you want to add? (all optional)', 'A photo of the receipt', 'Photos of people or the place', "'A note on this entry'"]) {
    assert.ok(form.includes(words), `form.js should contain ${words}`);
  }
});

test('the photo box and the note box stay hidden until asked, and the note is still saved', () => {
  assert.match(form, /photoSection\.hidden = !\(receipt\.cb\.checked \|\| photos\.cb\.checked \|\| hasPhotos\)/);
  assert.match(form, /noteField\.hidden = !note\.cb\.checked/);
  assert.match(form, /notes: noteWanted\(\) \? notesIn\.value\.trim\(\) : ''/);
});

test('editing an old entry keeps the note on the same page as before', () => {
  assert.match(form, /if \(!wizard\) more\.append\(field\('Short note \(optional\)', notesIn\)\)/);
});
