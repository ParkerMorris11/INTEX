// Field app: the conflict screen tells the truth about what happens, and the photo consent
// card uses plain words with the common "they said yes" path first. (Checked by hand in a
// browser; this guards the wording and order from silent change.)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'field-app', f), 'utf8');

test('conflict screen: does not claim nothing is lost, labels each cell, shows differences first', () => {
  const c = read('js/conflicts.js');
  assert.doesNotMatch(c, /Nothing is lost/);
  assert.doesNotMatch(c, /will be thrown away/);
  assert.match(c, /Pick which version becomes the active entry/);
  assert.match(c, /If a leader already approved the office copy, that copy stays/);
  assert.match(c, /'Phone: '/);
  assert.match(c, /'Office: '/);
  assert.match(c, /filter\(isDiff\)/);
});

test('consent card: plain words, "they said yes" first and "not asked yet" last, local time', () => {
  const f = read('js/form.js');
  assert.doesNotMatch(f, /identifiable|\(UTC\)|upload privately|Permission was given just now/);
  assert.match(f, /Group photos stay private until staff check that everyone in the photo said yes\./);
  const yes = f.indexOf('They said yes. SR&C may use this photo.');
  const notYet = f.indexOf('I have not asked yet');
  assert.ok(yes > 0 && notYet > yes, 'the escape hatch comes after the yes box');
  assert.match(f, /Date\.parse\(consentTime\.value\)/);
});
