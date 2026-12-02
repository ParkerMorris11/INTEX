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
  assert.ok(rows[0].totp_secret.startsWith('enc:v1:'), 'the secret is stored encrypted at rest');
  assert.ok(!rows[0].totp_secret.includes(pending.setupSecret), 'the plaintext seed is not in the column');
  assert.equal(await h.storedSecret(user.id), pending.setupSecret, 'it decrypts back to the enrolled seed');
  assert.ok(browser.cookies.has(`srca_td_${user.id}`), 'ticking "trust this device" sets the device cookie');

  const dash = await browser.get('/admin');
  assert.equal(dash.status, 200);
});

test('an account named in MFA_EXEMPT_EMAILS signs in without setup; others and enrolled accounts do not', async () => {
  const env = require('../src/config/env');
  const exempt = await h.createUser('mfa-exempt', ['Viewer']);
  const other = await h.createUser('mfa-not-exempt', ['Viewer']);
  const before = env.MFA_EXEMPT_EMAILS;
  env.MFA_EXEMPT_EMAILS = [exempt.email.toLowerCase()];
  try {
    const signIn = async (user) => {
      const browser = h.client();
      const page = await browser.get('/login');
      const res = await browser.request('POST', '/login', {
        form: { _csrf: h.csrfFromHtml(page.text), email: user.email, password: user.password },
      });
      return { browser, res };
    };

    const a = await signIn(exempt);
    assert.equal(a.res.status, 303);
    assert.notEqual(a.res.location, '/mfa/setup', 'the named account skips authenticator setup');
    assert.notEqual(a.res.location, '/mfa/verify');
    assert.equal((await a.browser.get('/admin')).status, 200, 'and is really signed in');
    assert.equal(await h.storedSecret(exempt.id), null);

    const b = await signIn(other);
    assert.equal(b.res.location, '/mfa/setup', 'every other account still sets up an authenticator');

    // Once the named account has an authenticator, the exemption no longer applies.
    await h.db.query("UPDATE users SET totp_secret = 'JBSWY3DPEHPK3PXP', mfa_enabled = TRUE WHERE id = $1", [exempt.id]);
    const c = await signIn(exempt);
    assert.equal(c.res.location, '/mfa/verify', 'an enrolled account is asked for its code');
  } finally {
    env.MFA_EXEMPT_EMAILS = before;
  }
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
    form: { _csrf: h.csrfFromHtml(verify.text), code: await h.freshCode(user.id, secret) },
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

test('a code can only be used once: replay inside its 30-second window is refused', async () => {
  const user = await h.createUser('mfa-replay', ['Viewer']);
  assert.equal(await h.login(h.client(), user), '/admin'); // enrolls; burns one step
  const secret = await h.storedSecret(user.id);

  async function passwordStep() {
    const b = h.client();
    const page = await b.get('/login');
    const pw = await b.request('POST', '/login', {
      form: { _csrf: h.csrfFromHtml(page.text), email: user.email, password: user.password },
    });
    assert.equal(pw.location, '/mfa/verify');
    const verify = await b.get('/mfa/verify');
    return { b, csrf: h.csrfFromHtml(verify.text) };
  }

  // A fresh code works once...
  const code = await h.freshCode(user.id, secret);
  const one = await passwordStep();
  const ok = await one.b.request('POST', '/mfa/verify', { form: { _csrf: one.csrf, code } });
  assert.equal(ok.status, 303);

  // ...and the very same code on another browser is refused, with an audit row.
  const failsBefore = await h.auditCount('MFA_FAILED', { targetId: user.id });
  const two = await passwordStep();
  const replay = await two.b.request('POST', '/mfa/verify', { form: { _csrf: two.csrf, code } });
  assert.equal(replay.status, 401);
  assert.match(replay.text, /already used/);
  assert.equal(await h.auditCount('MFA_FAILED', { targetId: user.id }), failsBefore + 1);

  // An older code than the last accepted one is refused too.
  const { rows } = await h.db.query('SELECT totp_last_used_step FROM users WHERE id = $1', [user.id]);
  const older = h.codeAtStep(secret, Number(rows[0].totp_last_used_step) - 1);
  const three = await passwordStep();
  assert.equal((await three.b.request('POST', '/mfa/verify', { form: { _csrf: three.csrf, code: older } })).status, 401);
});

test('MFA secrets: AES-256-GCM round trip, tamper detection, plaintext rows still readable', () => {
  const { encryptTotpSecret, decryptTotpSecret, isEncrypted } = require('../src/services/totpCrypto');
  const seed = h.authenticator.generateSecret();
  const a = encryptTotpSecret(seed);
  const b = encryptTotpSecret(seed);
  assert.ok(isEncrypted(a));
  assert.notEqual(a, b, 'a fresh IV every time');
  assert.equal(decryptTotpSecret(a), seed);
  const tampered = a.slice(0, -2) + (a.slice(-2) === 'AA' ? 'BB' : 'AA');
  assert.throws(() => decryptTotpSecret(tampered), 'a changed ciphertext must not decrypt');
  assert.equal(decryptTotpSecret(seed), seed, 'pre-009 plaintext rows still work');
  assert.equal(encryptTotpSecret(null), null);
});
