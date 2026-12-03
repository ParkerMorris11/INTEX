'use strict';

/**
 * Auth UI polish (IS 403 CL-C01): 6-box OTP, password strength meter, Show/Hide.
 * Markup is server-rendered so every form still posts with JS off; auth-ui.js only
 * enhances it. The strength scoring is checked against the server's own rules.
 */
const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { passwordProblem } = require('../src/services/passwordRules');
const authUi = require('../public/js/auth-ui.js');

before(() => h.start());
after(() => h.stop());

const SCRIPT = /<script src="\/js\/auth-ui\.js\?v=[0-9a-f]{10}" defer><\/script>/;
const NO_INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>/i;

function assertReveal(html, id) {
  const re = new RegExp(`<button type="button"[^>]*data-reveal[^>]*aria-pressed="false"[^>]*aria-controls="${id}"[^>]*hidden>Show</button>`);
  assert.match(html, re, `reveal toggle for #${id}`);
}

test('/login and /field/login: Show/Hide toggle, no strength meter, deferred external script', async () => {
  for (const url of ['/login', '/field/login?full=1']) {
    const res = await h.client().get(url);
    assert.equal(res.status, 200, url);
    assertReveal(res.text, 'password');
    assert.match(res.text, /<input id="password" name="password" type="password" autocomplete="current-password" required>/);
    assert.match(res.text, SCRIPT, url);
    assert.doesNotMatch(res.text, NO_INLINE_SCRIPT, 'strict CSP: no inline script');
    assert.doesNotMatch(res.text, /role="meter"|data-strength/, 'no strength meter when signing in');
  }
});

test('MFA pages keep the real code input and mark it for the 6-box enhancement', async () => {
  const user = await h.createUser('ui-otp', ['Viewer']);
  const b = h.client();
  const page = await b.get('/login');
  const res = await b.request('POST', '/login', { form: { _csrf: h.csrfFromHtml(page.text), email: user.email, password: user.password } });
  assert.equal(res.location, '/mfa/setup');
  const setup = await b.get('/mfa/setup');
  const secret = (await h.pendingFromSessionRow(b)).setupSecret;
  const done = await b.request('POST', '/mfa/setup', { form: { _csrf: h.csrfFromHtml(setup.text), code: h.authenticator.generate(secret) } });
  assert.equal(done.status, 303);

  // A second browser lands on /mfa/verify; /mfa/setup was rendered above for the first.
  const other = h.client();
  const lp = await other.get('/login');
  await other.request('POST', '/login', { form: { _csrf: h.csrfFromHtml(lp.text), email: user.email, password: user.password } });
  const verify = await other.get('/mfa/verify');
  for (const html of [setup.text, verify.text]) {
    assert.match(html, /<div data-otp-input data-otp-length="6" data-otp-label="code-label">/);
    assert.match(html, /<label id="code-label" for="code">/);
    assert.match(html, /<input id="code" name="code" type="text" class="code" inputmode="numeric" pattern="\[0-9\]\*" maxlength="7" autocomplete="one-time-code" required autofocus>/);
    assert.match(html, SCRIPT);
    assert.doesNotMatch(html, NO_INLINE_SCRIPT);
  }
});

test('/account/password: meter, live rules, describedby and reveal toggles', async () => {
  const { client: c } = await h.signedIn('ui-pw', ['Viewer']);
  const res = await c.get('/account/password');
  assert.equal(res.status, 200);
  const html = res.text;
  for (const id of ['current_password', 'new_password', 'confirm_password']) assertReveal(html, id);
  assert.match(html, /<div class="pw-strength" data-strength="new_password" hidden>/);
  assert.match(html, /role="meter"[^>]*aria-valuemin="0"[^>]*aria-valuemax="4"[^>]*aria-valuenow="0"[^>]*aria-valuetext="Too short"/);
  assert.match(html, /<p id="pw-summary"[^>]*role="status"/);
  assert.match(html, /id="new_password"[^>]*aria-describedby="pw-summary pw-rules"/);
  for (const rule of ['length', 'bytes', 'mixed', 'number', 'symbol']) assert.match(html, new RegExp(`data-rule="${rule}"`));
  assert.match(html, /name="new_password"[^>]*minlength="12" maxlength="72" [^>]*required/, 'plain HTML rules still apply with JS off');
  assert.match(html, SCRIPT);
  assert.doesNotMatch(html, NO_INLINE_SCRIPT);
});

test('auth-ui.js is served and its strength rules match passwordRules.js', async () => {
  const res = await h.client().get('/js/auth-ui.js');
  assert.equal(res.status, 200);
  assert.equal(authUi.MIN_LENGTH, require('../src/services/passwordRules').MIN_LENGTH);
  assert.equal(authUi.MAX_BYTES, require('../src/services/passwordRules').MAX_BYTES);

  const samples = ['', 'short', 'elevenchars', 'twelvechars!', 'x'.repeat(72), 'x'.repeat(73), 'é'.repeat(37), '😀'.repeat(19), 'correct horse battery staple'];
  for (const s of samples) {
    assert.equal(authUi.assess(s).accepted, passwordProblem(s) === null, JSON.stringify(s));
  }
});

test('strength levels: required rules gate, boosters only raise the label', () => {
  const a = authUi.assess;
  assert.deepEqual([a('abc').level, a('abc').text, a('abc').remaining], [0, 'Too short', 9]);
  assert.deepEqual([a('x'.repeat(73)).level, a('x'.repeat(73)).text], [0, 'Too long']);
  assert.deepEqual([a('lowercaseonly').level, a('lowercaseonly').text], [1, 'Weak']);
  assert.deepEqual([a('Lowercaseonly').level, a('Lowercaseonly').text], [2, 'Fair']);
  assert.deepEqual([a('Lowercase0nly').level, a('Lowercase0nly').text], [3, 'Good']);
  assert.deepEqual([a('Lowercase0nly!').level, a('Lowercase0nly!').text], [4, 'Strong']);
  const passphrase = a('correct horse battery staple');
  assert.equal(passphrase.accepted, true, 'a long lowercase passphrase is never blocked');
  assert.equal(passphrase.level, 1);
});

test('the decorative photo and navy logo: staff sign-in only, never field or Lite mode', async () => {
  const photo = /auth-aerial\.jpg/;
  const staff = await h.client().get('/login');
  assert.match(staff.text, photo, 'full staff sign-in shows the photo panel');
  assert.match(staff.text, /srca-logo-horizontal-solomon-flag\.svg/, 'logo with words');
  const field = await h.client().get('/field/login?full=1');
  assert.doesNotMatch(field.text, photo, 'field sign-in never loads the photo');
  const liteClient = h.client();
  await liteClient.get('/login?lite=1');
  const lite = await liteClient.get('/login');
  assert.equal(lite.status, 200);
  assert.doesNotMatch(lite.text, photo, 'Lite mode never loads the photo');
  assert.doesNotMatch(staff.text, /outline:3px solid var\(--sun\)/, 'focus ring is not yellow on white');
});
