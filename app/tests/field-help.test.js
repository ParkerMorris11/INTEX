'use strict';

/**
 * Help tab: every button name and screen word the answers mention must still
 * exist in the app, the tab is cached for offline use, and nothing in it needs
 * the network. (Plain source checks: no browser needed.)
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.resolve(__dirname, '../field-app');
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const help = read('js/help.js');
const appText = ['js/app.js', 'js/form.js', 'js/conflicts.js', 'js/notes.js', 'index.html'].map(read).join('\n');

test('words the Help answers tell workers to tap or look for exist in the app', () => {
  for (const words of ['Send now', 'Please fix this one', 'A receipt (no people)', 'What is in this photo?',
    '+ New entry', '+ Write a note', 'Sign out', "My phone\\'s copy", 'Office copy']) {
    const needle = words.replace(/\\'/g, "'");
    assert.ok(help.includes(words) || help.includes(needle), `Help should mention "${words}"`);
    assert.ok(appText.includes(needle) || appText.includes(words), `App should still contain "${words}"`);
  }
});

test('Help is a tab, is routed, and is cached so it opens offline', () => {
  assert.match(read('index.html'), /href="#\/help">.*Help</s);
  assert.match(read('js/app.js'), /screen === 'help'\) renderHelp\(main\)/);
  const sw = read('sw.js');
  assert.ok(sw.includes("'/field/js/help.js'") && sw.includes("'/field/js/notes.js'"));
});

test('Help makes no network calls and has no inline styles', () => {
  assert.ok(!/fetch\(|XMLHttpRequest|style=/.test(help));
});

test('sw.js lists help.js in the offline cache, and every field-app script and the stylesheet are listed', () => {
  const sw = read('sw.js');
  const shell = sw.slice(sw.indexOf('const SHELL = ['), sw.indexOf('];', sw.indexOf('const SHELL = [')));
  const listed = [...shell.matchAll(/'(\/field\/[^']+)'/g)].map((m) => m[1]);
  assert.ok(listed.includes('/field/js/help.js'), 'help.js must be cached so Help opens offline');
  for (const f of fs.readdirSync(path.join(dir, 'js')).filter((n) => n.endsWith('.js'))) {
    assert.ok(listed.includes(`/field/js/${f}`), `${f} must be in the sw.js SHELL list`);
  }
  assert.ok(listed.includes('/field/css/field.css'));
});
