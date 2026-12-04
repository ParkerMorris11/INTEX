'use strict';

/**
 * Staff login puts the logo, title, fields, and button in the middle of the page.
 * Field login is a different split: a solid forest half and a solid sand half,
 * with the lockup and the card on the same vertical center. Change-password
 * uses the light layout, scoped so the short 404 message page stays put.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(app, rel), 'utf8');

function block(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp('(?:^|\\n)\\s*' + escaped + '\\s*\\{([^}]*)\\}'));
  assert.ok(match, `missing rule ${selector}`);
  return match[1];
}

function media(css, query) {
  const start = css.indexOf(query);
  assert.ok(start >= 0, `missing ${query}`);
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  assert.fail(`unclosed ${query}`);
}

test('staff sign-in centers the logo and form in the middle of the page', () => {
  const css = read('public/css/staff-auth.css');
  const auth = block(css, '.auth');
  assert.match(auth, /display:\s*flex/);
  assert.match(auth, /justify-content:\s*center/);
  assert.match(auth, /align-items:\s*center/);
  assert.match(auth, /min-height:\s*100dvh/);
  assert.doesNotMatch(auth, /grid-template-columns/);

  const form = block(css, '.auth-form');
  assert.match(form, /justify-content:\s*safe center/);
  assert.match(form, /align-items:\s*center/);
  assert.match(form, /margin-inline:\s*auto/);
  assert.match(form, /min-height:\s*100dvh/);
  assert.doesNotMatch(form, /justify-content:\s*flex-start/);
  assert.doesNotMatch(form, /align-items:\s*flex-start/);

  assert.doesNotMatch(css, /grid-template-columns:\s*80px/);
  assert.doesNotMatch(css, /justify-content:\s*flex-start/);

  assert.match(css, /background:\s*#ffffff/);
  assert.match(block(css, '.auth-form button:not(.reveal)'), /background:\s*var\(--leaf\)/);
  assert.match(block(css, '.brand'), /align-self:\s*center/);
  assert.match(block(css, '.brand'), /width:\s*min\(560px,\s*100%\)/);
  assert.match(block(css, '.brand img'), /width:\s*100%/);
});

test('field sign-in uses two even halves and centers the card with the lockup', () => {
  const css = read('field-app/css/field-login.css');
  const wrap = block(css, '.login-form-wrap');
  assert.match(wrap, /justify-content:\s*safe center/);
  assert.match(wrap, /min-height:\s*calc\(100dvh - 56px\)/);

  const wide = media(css, '@media (min-width: 960px)');
  assert.match(wide, /body\.field-staff-login > header\s*\{[^}]*display:\s*none/);
  assert.match(wide, /\.login-brand-panel\s*\{[^}]*flex:\s*1 1 50%[^}]*width:\s*50%[^}]*max-width:\s*50%[^}]*min-height:\s*100dvh[^}]*justify-content:\s*center/);
  assert.match(wide, /\.login-form-wrap\s*\{[^}]*flex:\s*1 1 50%[^}]*width:\s*50%[^}]*max-width:\s*50%[^}]*min-height:\s*100dvh[^}]*justify-content:\s*safe center/);
  assert.match(wide, /\.login-form-wrap\s*\{[^}]*align-items:\s*center/);
  assert.doesNotMatch(wide, /order:\s*-1/);
  assert.doesNotMatch(wide, /max-width:\s*560px/);
  assert.match(block(css, '.login-brand-logo'), /width:\s*min\(520px,\s*68%\)/);
  assert.doesNotMatch(block(css, '.login-brand-logo'), /176px/);

  const password = block(css, 'body:has(#current_password) main');
  assert.match(password, /justify-content:\s*safe center/);
  assert.match(password, /align-items:\s*flex-start/);

  const message = block(css, 'main');
  assert.match(message, /max-width:\s*400px/);
  assert.doesNotMatch(message, /justify-content/);
});

test('shared auth pages still have one form and the field sign-in link', () => {
  const login = read('src/views/auth/login.ejs');
  assert.equal((login.match(/<form\b/g) || []).length, 1);
  assert.match(login, /href="\/field\/login">Field sign in</);
  assert.match(login, /staffAuth-top/);
  assert.match(login, /fieldStaffLogin-top/);

  for (const view of ['src/views/auth/mfa-setup.ejs', 'src/views/auth/mfa-verify.ejs']) {
    const html = read(view);
    assert.match(html, /staffAuth-top/, view);
    assert.match(html, /fieldStaffLogin-top/, view);
  }

  const password = read('src/views/auth/password.ejs');
  assert.match(password, /fieldLogin-top/);
  assert.match(password, /id="current_password"/);

  const message = read('src/views/auth/message.ejs');
  assert.doesNotMatch(message, /current_password/);
  // message.ejs became its own page (public break pages) in "Restyle public break pages", so it no
  // longer includes the field sign-in layout. It must still load the shared break-page stylesheet.
  assert.match(message, /\/css\/break\.css/);
});
