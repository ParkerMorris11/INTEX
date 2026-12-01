'use strict';

/**
 * Sign-in and MFA (authenticator codes), end to end.
 *
 * First sign-in: password -> /mfa/setup -> code from the new secret -> in.
 * New browser:   password -> /mfa/verify -> code from the SAVED secret -> in.
 * Trusted browser: password -> straight in (MFA once per device, decision D1).
 * Codes are made with otplib from the secret read out of the database,
 * exactly like an authenticator app would make them.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

before(() => h.start());
after(() => h.stop());

test('first sign-in goes through MFA setup and saves the secret', async () => {
  const user = await h.createUser('mfa-new', ['Website & Content Admin']);
  const browser = h.client();

  const page = await browser.get('/login');
  assert.equal(page.status, 200);
  const res = await browser.request('POST', '/login', {
    form: { _csrf: h.csrfFromHtml(page.text), email: user.email, password: user.password },
  });
  assert.equal(res.status, 303);
  assert.equal(res.location, '/mfa/setup', 'a user with no authenticator must set one up');

  // Password alone is not a sign-in: /admin still bounces to the login page.
  const tooEarly = await browser.get('/admin');
  assert.equal(tooEarly.status, 302);
  assert.match(tooEarly.location, /^\/login/);

  const setup = await browser.get('/mfa/setup');
  assert.equal(setup.status, 200);
  const pending = await h.pendingFromSessionRow(browser);
  assert.ok(pending && pending.setupSecret, 'the new secret waits in the session row');
  assert.ok(setup.text.includes(pending.setupSecret), 'the page shows the same key for typing in by hand');
  assert.equal(await h.storedSecret(user.id), null, 'nothing is saved on the account until a code works');

  // A wrong code (the right one shifted by half a million) is refused and nothing is saved.
  const right = Number(h.authenticator.generate(pending.setupSecret));
  const wrongCode = String((right + 500000) % 1000000).padStart(6, '0');
  const wrong = await browser.request('POST', '/mfa/setup', {
    form: { _csrf: h.csrfFromHtml(setup.text), code: wrongCode },
  });
  assert.equal(wrong.status, 401);
  assert.equal(await h.storedSecret(user.id), null);

  const ok = await browser.request('POST', '/mfa/setup', {
    form: { _csrf: h.csrfFromHtml(wrong.text), code: h.authenticator.generate(pending.setupSecret), trust: 'on' },
  });
  assert.equal(ok.status, 303);
  assert.equal(ok.location, '/admin');

  const { rows } = await h.db.query('SELECT totp_secret, mfa_enabled FROM users WHERE id = $1', [user.id]);
  assert.equal(rows[0].mfa_enabled, true);
  assert.equal(rows[0].totp_secret, pending.setupSecret);
  assert.ok(browser.cookies.has(`srca_td_${user.id}`), 'ticking "trust this device" sets the device cookie');

  const dash = await browser.get('/admin');
  assert.equal(dash.status, 200);
});

test('a new browser needs a code from the saved secret; a trusted one does not', async () => {
  const user = await h.createUser('mfa-again', ['Website & Content Admin']);
  const first = h.client();
  assert.equal(await h.login(first, user), '/admin'); // enrolls MFA and trusts this browser
  const secret = await h.storedSecret(user.id);
  assert.ok(secret);

  // Second browser: no device cookie, so the server asks for a code.
  const second = h.client();
  const page = await second.get('/login');
  const pw = await second.request('POST', '/login', {
    form: { _csrf: h.csrfFromHtml(page.text), email: user.email, password: user.password },
  });
  assert.equal(pw.location, '/mfa/verify');
  const verify = await second.get('/mfa/verify');
  const done = await second.request('POST', '/mfa/verify', {
    form: { _csrf: h.csrfFromHtml(verify.text), code: h.authenticator.generate(secret) },
  });
  assert.equal(done.status, 303);
  assert.equal(done.location, '/admin');
  assert.equal((await second.get('/admin')).status, 200);

  // First browser signs out, then back in: trusted, so no code is asked for.
  await first.refreshCsrf();
  const out = await first.postForm('/logout');
  assert.equal(out.status, 303);
  assert.match(out.location, /^\/login\?signedout=1/);
  assert.equal((await first.get('/admin')).status, 302, 'signed out means /admin sends you to log in');

  const again = await first.get('/login');
  const back = await first.request('POST', '/login', {
    form: { _csrf: h.csrfFromHtml(again.text), email: user.email, password: user.password },
  });
  assert.equal(back.status, 303);
  assert.equal(back.location, '/admin', 'a trusted browser skips the code');
});

test('a wrong password and an unknown email get the same answer', async () => {
  const user = await h.createUser('mfa-pw', ['Viewer']);
  const browser = h.client();
  const page = await browser.get('/login');
  const token = h.csrfFromHtml(page.text);

  const bad = await browser.request('POST', '/login', { form: { _csrf: token, email: user.email, password: 'not-the-password' } });
  const unknown = await browser.request('POST', '/login', {
    form: { _csrf: token, email: `nobody-${h.RUN}@example.org`, password: 'not-the-password' },
  });
  assert.equal(bad.status, 401);
  assert.equal(unknown.status, 401);
  const message = (html) => (/<div class="error"[^>]*>([^<]*)</.exec(html) || [])[1];
  assert.ok(message(bad.text), 'an error message is shown');
  assert.equal(message(bad.text), message(unknown.text), 'no hint about which emails have accounts');
});
