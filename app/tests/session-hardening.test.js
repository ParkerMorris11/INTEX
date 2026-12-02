'use strict';

/**
 * Session hardening (09.1 / 403-08, CL-F04).
 *
 *   - the srca.sid session cookie carries HttpOnly and SameSite=Lax
 *     (Secure is only set when NODE_ENV=production, which helpers/env.js refuses
 *     in the test suite, so Secure is documented here rather than asserted)
 *   - session fixation: the session id before sign-in differs from the id after
 *     a full sign-in (password + MFA), and the pre-login cookie cannot reach /admin
 *   - logout destroys the session: after POST /logout the session row is gone
 *     from the Postgres session table and replaying the old cookie redirects to /login
 *   - an anonymous GET /admin redirects to /login and sets no authenticated state
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const COOKIE_NAME = 'srca.sid';

function sessionTableName() {
  const table = require('../src/config/env').SESSION_TABLE || 'session';
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) throw new Error(`Bad SESSION_TABLE: ${table}`);
  return table;
}

function findSetCookie(res, name) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  return list.find((line) => line.startsWith(`${name}=`)) || null;
}

function cookieAttrs(setCookieLine) {
  return setCookieLine
    .split(';')
    .slice(1)
    .map((part) => part.trim().toLowerCase());
}

before(() => h.start());
after(() => h.stop());

test('session cookie carries HttpOnly and SameSite=Lax', async () => {
  const browser = h.client();
  // GET /login renders a CSRF token, which initializes the session and sets srca.sid.
  const page = await browser.get('/login');
  assert.equal(page.status, 200);

  const setCookie = findSetCookie(page, COOKIE_NAME);
  assert.ok(setCookie, `expected ${COOKIE_NAME} Set-Cookie header on GET /login`);
  const attrs = cookieAttrs(setCookie);
  assert.ok(attrs.includes('httponly'), `expected HttpOnly on ${COOKIE_NAME}: ${setCookie}`);
  assert.ok(attrs.includes('samesite=lax'), `expected SameSite=Lax on ${COOKIE_NAME}: ${setCookie}`);
  // Note: app.js sets cookie.secure = env.isProduction (NODE_ENV === 'production').
  // helpers/env.js refuses NODE_ENV=production so Secure is not asserted here.
});

test('session fixation: session id rotates after full sign-in (password + MFA)', async () => {
  const user = await h.createUser('sess-fix', ['Viewer']);
  const browser = h.client();

  // Pre-login session established on GET /login.
  const page = await browser.get('/login');
  assert.equal(page.status, 200);
  const sidBefore = browser.sessionId();
  const rawCookieBefore = browser.cookies.get(COOKIE_NAME);
  assert.ok(sidBefore, 'expected a session id before sign-in');

  // Password step.
  const pw = await browser.request('POST', '/login', {
    form: { _csrf: h.csrfFromHtml(page.text), email: user.email, password: user.password },
  });
  assert.equal(pw.status, 303);
  assert.equal(pw.location, '/mfa/setup');
  const sidPending = browser.sessionId();

  // MFA enrollment step completes sign-in and calls req.session.regenerate().
  const setup = await browser.get('/mfa/setup');
  assert.equal(setup.status, 200);
  const pending = await h.pendingFromSessionRow(browser);
  assert.ok(pending && pending.setupSecret);
  const done = await browser.request('POST', '/mfa/setup', {
    form: { _csrf: h.csrfFromHtml(setup.text), code: h.authenticator.generate(pending.setupSecret) },
  });
  assert.equal(done.status, 303);
  assert.equal(done.location, '/admin');

  // The regenerated session cookie also carries HttpOnly and SameSite=Lax.
  const rotatedHeader = findSetCookie(done, COOKIE_NAME);
  assert.ok(rotatedHeader, `expected rotated ${COOKIE_NAME} Set-Cookie after MFA`);
  const attrs = cookieAttrs(rotatedHeader);
  assert.ok(attrs.includes('httponly'), `expected HttpOnly after rotation: ${rotatedHeader}`);
  assert.ok(attrs.includes('samesite=lax'), `expected SameSite=Lax after rotation: ${rotatedHeader}`);

  const sidAfter = browser.sessionId();
  assert.ok(sidAfter, 'expected a session id after sign-in');
  assert.notEqual(sidAfter, sidBefore, 'session id must change between pre-login and authenticated session');
  assert.notEqual(sidAfter, sidPending, 'session id must change between MFA-pending and authenticated session');

  // The new session reaches /admin; replaying the pre-login cookie does not.
  assert.equal((await browser.get('/admin')).status, 200);
  const replay = h.client();
  replay.cookies.set(COOKIE_NAME, rawCookieBefore);
  const replayRes = await replay.get('/admin');
  assert.equal(replayRes.status, 302);
  assert.match(replayRes.location || '', /^\/login/);
});

test('logout destroys the session row and invalidates the old cookie', async () => {
  const { client: browser } = await h.signedIn('sess-logout', ['Viewer']);
  assert.equal((await browser.get('/admin')).status, 200);

  const sid = browser.sessionId();
  const oldCookie = browser.cookies.get(COOKIE_NAME);
  assert.ok(sid && oldCookie, 'signed-in client holds an active session');

  const table = sessionTableName();
  const beforeRows = await h.db.query(`SELECT sid FROM "${table}" WHERE sid = $1`, [sid]);
  assert.equal(beforeRows.rowCount, 1, 'session row exists in Postgres before logout');

  const out = await browser.postForm('/logout');
  assert.equal(out.status, 303);
  assert.match(out.location || '', /^\/login\?signedout=1/);

  const afterRows = await h.db.query(`SELECT sid FROM "${table}" WHERE sid = $1`, [sid]);
  assert.equal(afterRows.rowCount, 0, 'session row is removed from Postgres on logout');

  // Replaying the old cookie on a fresh client must redirect to /login.
  const replayed = h.client();
  replayed.cookies.set(COOKIE_NAME, oldCookie);
  const adminRes = await replayed.get('/admin');
  assert.equal(adminRes.status, 302);
  assert.match(adminRes.location || '', /^\/login/);
  assert.equal((await replayed.get('/api/auth/me')).status, 401);
});

test('anonymous GET /admin redirects to /login and sets no authenticated state', async () => {
  const anon = h.client();
  const res = await anon.get('/admin');
  assert.equal(res.status, 302);
  assert.match(res.location || '', /^\/login/);

  // No authenticated user on this client.
  const me = await anon.get('/api/auth/me');
  assert.equal(me.status, 401);

  // If a session row was created (e.g. for returnTo), it holds no userId.
  const sid = anon.sessionId();
  if (sid) {
    const table = sessionTableName();
    const { rows } = await h.db.query(`SELECT sess FROM "${table}" WHERE sid = $1`, [sid]);
    if (rows[0] && rows[0].sess) {
      assert.equal(rows[0].sess.userId, undefined, 'anonymous session must not carry a userId');
    }
  }
});
