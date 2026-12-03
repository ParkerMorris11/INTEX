// Field app: a half-typed new entry is kept on the phone, and sign-out always asks first.
// (The browser behaviour was checked by hand; this guards the wiring from silent removal.)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'field-app', f), 'utf8');

test('new entries keep a draft on the phone, per signed-in worker, and clear it on save or cancel', () => {
  const form = read('js/form.js');
  const app = read('js/app.js');
  assert.match(app, /draftKey: !entry && me \? `srca-field-draft-\$\{formOwnerId\}`/);
  assert.match(app, /if \(!me \|\| me\.id !== formOwnerId\)/);
  assert.match(app, /if \(userChanged && screen\) location\.hash = '#\/'/);
  assert.match(form, /form\.addEventListener\('input', saveDraft\)/);
  assert.match(form, /await opts\.onSave\([^)]*\);\s*clearDraft\(\);/);
  assert.match(form, /opts = \{ \.\.\.opts, onCancel: \(\) => \{ clearDraft\(\); plainCancel\(\); \} \}/);
  assert.match(form, /renderForm\(root, \{ \.\.\.opts, onCancel: plainCancel \}\)/);
  assert.match(form, /if \(!entry && !readOnly && state\.latitude === null\) captureGps\(\)/);
  assert.match(form, /Photos were not kept/);
});

test('sign out always asks, and says the work stays safe on the phone', () => {
  const app = read('js/app.js');
  assert.match(app, /You need internet to sign in again\. Sign out\?/);
  assert.match(app, /They stay safe on this phone/);
});
