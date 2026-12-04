'use strict';

/**
 * Field + field-login UI copy stays at about 3rd-grade reading level (CL-B01).
 * Strings are listed here so wording changes update the test on purpose.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fleschKincaidGrade } = require('./helpers/flesch-kincaid');

const MAX_GRADE = 3.0;
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'field-app', f), 'utf8');
const readView = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', 'views', f), 'utf8');

/** @param {string} text @param {string} label */
function assertGrade(text, label) {
  const g = fleschKincaidGrade(text);
  assert.ok(g <= MAX_GRADE, `${label}: FK grade ${g.toFixed(2)} > ${MAX_GRADE} for "${text}"`);
}

const UI_STRINGS = [
  ['Send now', 'sync button'],
  ['Sending…', 'sync running'],
  ['Saved on phone', 'sync badge'],
  ['Please fix this one', 'review badge returned'],
  ['Not checked yet', 'review badge pending'],
  ['No net. Keep working. Work stays on this phone.', 'offline banner'],
  ['Please sign in again to send work.', 'sign-in banner'],
  ['All your work is sent.', 'pending all sent'],
  ['No saved drafts yet', 'empty drafts title'],
  ['All sent. Nothing waits.', 'empty caught up body'],
  ['Sign in once when you have net. Then you can work with no net.', 'unsigned form gate'],
  ['Saved on this phone. It will send when you have signal.', 'saved screen lead'],
  ['It is sending now. You can keep working.', 'saved screen online hint'],
  ['Send on Wi Fi only. Saves data.', 'wifi toggle'],
  ['Work saves on your phone first. No net needed.', 'help 1'],
  ['When you have net, tap Send now.', 'help 2'],
  ['Please fix this one means a leader sent it back. Read the note.', 'help 3'],
  ['Stuck? Ask your leader.', 'help 4'],
  ['Field sign in', 'login heading'],
  ['Sign in when you have net. Then you can work with no net.', 'login lead'],
  ['Enter your code', 'mfa verify heading'],
  ['Open your code app. Type the 6 numbers.', 'mfa verify lead'],
  ['They said yes. SR&C may use this photo.', 'consent yes'],
  ['I have not asked yet. Keep this photo private for now.', 'consent not yet'],
];

test('field UI strings: Flesch–Kincaid grade ≤ 3', () => {
  for (const [text, label] of UI_STRINGS) assertGrade(text, label);
});

test('index.html help and wifi use grade-3 copy', () => {
  const html = read('index.html');
  assert.match(html, /Send on Wi Fi only\. Saves data\./);
  assert.match(html, /<span class="menu-label">Menu<\/span>/);
});

test('app.js uses simplified staff banners and badges', () => {
  const app = read('js/app.js');
  assert.match(app, /Not checked yet/);
  assert.match(app, /No net\. Keep working/);
  assert.match(app, /All sent\. Nothing waits\./);
});

test('login.ejs field copy is simplified', () => {
  const login = readView('auth/login.ejs');
  assert.match(login, /Sign in when you have net\. Then you can work with no net\./);
});

test('field shell uses forest/leaf/sand only (no gold) and system fonts', () => {
  const css = read('css/field.css');
  const loginLayout = fs.readFileSync(path.join(__dirname, '..', 'src', 'views', 'layouts', 'fieldLogin-top.ejs'), 'utf8');
  assert.match(css, /--forest: #0B1E1B/);
  assert.match(css, /--leaf: #1F6B45/);
  assert.match(css, /--sand: #F4F1E8/);
  assert.doesNotMatch(css, /--sun:|amber-bg|#FCD116|#C8963E|#F8E7C4/i);
  assert.doesNotMatch(loginLayout, /fonts\.googleapis|@font-face|FCD116|--sun|<style/i);
  assert.match(loginLayout, /\/field\/css\/field-login\.css/);
});

test('after save, the lead line matches Parker copy', () => {
  const app = read('js/app.js');
  assert.match(app, /Saved on this phone\. It will send when you have signal\./);
});