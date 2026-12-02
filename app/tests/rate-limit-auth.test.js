'use strict';

/**
 * Auth rate limits (09.1 / 403-08, CL-F04, CL-C01).
 *
 * Distinct limiters in app/src/middleware/rateLimit.js on auth routes:
 *   - loginLimiter (30 requests / 15 min) guards POST /login, POST /field/login,
 *     POST /api/auth/login, POST /mfa/setup, and POST /mfa/verify.
 *   - passwordLimiter (10 requests / 15 min) guards POST /account/password.
 *
 * Each test uses its own fixed X-Forwarded-For IP (tests set TRUST_PROXY=1) so
 * tests never interfere with each other or with other files.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

// Exact limits and messages from app/src/middleware/rateLimit.js.
const LOGIN_LIMIT = 30;
const LOGIN_LIMIT_MSG = 'Too many sign-in attempts from this network. Please wait 15 minutes and try again.';

const PASSWORD_LIMIT = 10;
const PASSWORD_LIMIT_MSG = 'Too many password change attempts. Please wait 15 minutes and try again.';

before(() => h.start());
after(() => h.stop());

test('loginLimiter: POST /login returns 429 past 30 tries from one IP, blocks shared auth routes on that IP, and leaves other IPs open', async () => {
  const user = await h.createUser('rl-login', ['Viewer']);
  const blockedBrowser = h.client({ ip: '10.91.0.1' });

  const page = await blockedBrowser.get('/login');
  assert.equal(page.status, 200);
  const csrf = h.csrfFromHtml(page.text);

  // Send LOGIN_LIMIT (30) failed sign-ins from one IP; the limiter must not fire yet.
  for (let i = 1; i <= LOGIN_LIMIT; i += 1) {
    const res = await blockedBrowser.request('POST', '/login', {
      form: { _csrf: csrf, email: user.email, password: `wrong-pass-${i}` },
    });
    assert.notEqual(
      res.text,
      LOGIN_LIMIT_MSG,
      `loginLimiter should not block attempt ${i} of ${LOGIN_LIMIT}`
    );
  }

  // Attempt 31 hits loginLimiter directly with 429 and its plain-text message.
  const limited = await blockedBrowser.request('POST', '/login', {
    form: { _csrf: csrf, email: user.email, password: 'wrong-pass-over-limit' },
  });
  assert.equal(limited.status, 429);
  assert.equal(limited.text, LOGIN_LIMIT_MSG);

  // Routes sharing loginLimiter (/field/login and /mfa/verify) are also blocked for this IP.
  const fieldBlocked = await blockedBrowser.request('POST', '/field/login', {
    form: { _csrf: csrf, email: user.email, password: 'wrong-pass-field' },
  });
  assert.equal(fieldBlocked.status, 429);
  assert.equal(fieldBlocked.text, LOGIN_LIMIT_MSG);

  const mfaBlocked = await blockedBrowser.request('POST', '/mfa/verify', {
    form: { _csrf: csrf, code: '000000' },
  });
  assert.equal(mfaBlocked.status, 429);
  assert.equal(mfaBlocked.text, LOGIN_LIMIT_MSG);

  // A different X-Forwarded-For IP is not blocked.
  const otherUser = await h.createUser('rl-other-ip', ['Viewer']);
  const otherBrowser = h.client({ ip: '10.91.0.2' });
  const otherPage = await otherBrowser.get('/login');
  const otherRes = await otherBrowser.request('POST', '/login', {
    form: { _csrf: h.csrfFromHtml(otherPage.text), email: otherUser.email, password: 'wrong-pass-other-ip' },
  });
  assert.equal(otherRes.status, 401, 'a different IP must not be rate-limited');
  assert.notEqual(otherRes.text, LOGIN_LIMIT_MSG);
});

test('passwordLimiter: POST /account/password returns 429 past 10 tries from one IP and leaves other IPs open', async () => {
  const user = await h.createUser('rl-pw', ['Viewer']);
  const blockedBrowser = h.client({ ip: '10.91.1.1' });
  await h.login(blockedBrowser, user);
  await blockedBrowser.get('/account/password');
  await blockedBrowser.refreshCsrf();

  // Short new password triggers 400 validation without locking the account,
  // so we cleanly observe passwordLimiter firing on attempt 11.
  const badForm = {
    current_password: user.password,
    new_password: 'short',
    confirm_password: 'short',
  };

  for (let i = 1; i <= PASSWORD_LIMIT; i += 1) {
    const res = await blockedBrowser.postForm('/account/password', badForm);
    assert.equal(res.status, 400, `attempt ${i} of ${PASSWORD_LIMIT} should reach validation, not 429`);
    assert.notEqual(res.text, PASSWORD_LIMIT_MSG);
  }

  // Attempt 11 hits passwordLimiter with 429 and its exact message.
  const limited = await blockedBrowser.postForm('/account/password', badForm);
  assert.equal(limited.status, 429);
  assert.equal(limited.text, PASSWORD_LIMIT_MSG);

  // Same route from a different X-Forwarded-For IP is not blocked.
  const otherIpRes = await blockedBrowser.postForm('/account/password', badForm, { ip: '10.91.1.2' });
  assert.equal(otherIpRes.status, 400, 'a different IP must not be rate-limited on /account/password');
  assert.notEqual(otherIpRes.text, PASSWORD_LIMIT_MSG);
});
