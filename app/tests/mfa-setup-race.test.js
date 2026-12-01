'use strict';

/**
 * MFA enrollment is first-writer-wins: two half-finished logins for the same
 * new account (two tabs, two devices) each get their own setup secret, but only
 * one can be saved; the other is thrown away and that login starts again.
 * Also: no seed ever writes a TOTP secret (so there are no plaintext seeds).
 */
const h = require('./helpers'); // must be first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { decryptTotpSecret } = require('../src/services/totpCrypto');

before(() => h.start());
after(() => h.stop());

/** Password step + GET /mfa/setup in a fresh browser; returns { c, secret, csrf }. */
async function startSetup(user) {
  const c = h.client();
  const page = await c.get('/login');
  const res = await c.request('POST', '/login', { form: { _csrf: h.csrfFromHtml(page.text), email: user.email, password: user.password } });
  assert.equal(res.location, '/mfa/setup');
  const setup = await c.get('/mfa/setup');
  const pending = await h.pendingFromSessionRow(c);
  return { c, secret: pending.setupSecret, csrf: h.csrfFromHtml(setup.text) };
}

test('two setups racing for one account: exactly one secret is saved, the other login starts over', async () => {
  const user = await h.createUser('mfa-race', ['Viewer']);
  const a = await startSetup(user);
  const b = await startSetup(user);
  assert.notEqual(a.secret, b.secret);

  const post = (s) => s.c.request('POST', '/mfa/setup', { form: { _csrf: s.csrf, code: h.authenticator.generate(s.secret) } });
  const [ra, rb] = await Promise.all([post(a), post(b)]);
  const winners = [[a, ra], [b, rb]].filter(([, r]) => r.status === 303 && r.location !== '/login');
  const losers = [[a, ra], [b, rb]].filter(([, r]) => r.status === 303 && r.location === '/login');
  assert.equal(winners.length, 1, `statuses ${ra.status} ${ra.location} / ${rb.status} ${rb.location}`);
  assert.equal(losers.length, 1);

  const stored = decryptTotpSecret(await h.rawStoredSecret(user.id));
  assert.equal(stored, winners[0][0].secret, 'the saved secret is the winner\'s');
  assert.equal((await losers[0][0].c.get('/admin')).status, 302, 'the losing browser is not signed in');
  assert.equal(await h.auditCount('MFA_SETUP_SUPERSEDED', { targetId: user.id }), 1);
});

test('no seed or bootstrap SQL writes a TOTP secret (no plaintext secrets from seeds)', () => {
  const dir = path.join(__dirname, '../src/db/seeds');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql'))) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8').replace(/--.*$/gm, ''); // ignore comments
    assert.doesNotMatch(sql, /totp_secret/i, file);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../src/db/bootstrap.js'), 'utf8'), /totp_secret/i);
});
