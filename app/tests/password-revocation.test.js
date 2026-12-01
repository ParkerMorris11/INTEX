'use strict';

/**
 * A password change or reset really ends the old credential:
 *
 *   - every other session ends, trusted devices are revoked (MFA asked again),
 *     and a session or half-finished login from before the change is refused
 *     even if its session row survived (credential_version);
 *   - an admin reset forces the user to choose their own password first;
 *   - the change is one transaction: if the audit row fails, nothing changes.
 */
const h = require('./helpers'); // must be first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const { setPassword } = require('../src/middleware/auth');

before(() => h.start());
after(() => h.stop());

const NEW_PASSWORD = 'Another-new-passphrase-77';

const row = async (id) => (await h.db.query(
  'SELECT password_hash, credential_version, must_change_password FROM users WHERE id = $1', [id]
)).rows[0];
const liveDevices = async (id) => (await h.db.query(
  'SELECT COUNT(*)::int AS n FROM trusted_devices WHERE user_id = $1 AND revoked_at IS NULL', [id]
)).rows[0].n;

/** Password step only in browser c; returns where it sends us. */
async function passwordStep(c, email, password) {
  const page = await c.get('/login');
  const res = await c.request('POST', '/login', { form: { _csrf: h.csrfFromHtml(page.text), email, password } });
  return res.location;
}

test('self change: other sessions end, trusted devices are revoked, this session stays', async () => {
  const { user, client: c } = await h.signedIn('rev-self', ['Viewer']);
  const other = h.client();
  await h.login(other, user); // trusts this browser too
  assert.ok((await liveDevices(user.id)) >= 2);
  const before = await row(user.id);

  await c.get('/account/password');
  await c.refreshCsrf();
  const res = await c.postForm('/account/password', {
    current_password: user.password, new_password: NEW_PASSWORD, confirm_password: NEW_PASSWORD,
  });
  assert.equal(res.status, 303);

  const after = await row(user.id);
  assert.equal(after.credential_version, before.credential_version + 1);
  assert.equal(await liveDevices(user.id), 0, 'every trusted device revoked');
  assert.equal((await c.get('/admin')).status, 200, 'the changing session stays signed in');
  assert.equal((await other.get('/admin')).status, 302, 'the other session is gone');
  assert.equal(await h.auditCount('PASSWORD_CHANGED', { targetId: user.id }), 1);

  // The once-trusted browser must enter a code again.
  assert.equal(await passwordStep(other, user.email, NEW_PASSWORD), '/mfa/verify');
});

test('a session from before a password change is refused even if its row survived', async () => {
  const { user, client: c } = await h.signedIn('rev-stale', ['Viewer']);
  assert.equal((await c.get('/admin')).status, 200);
  await h.db.query('UPDATE users SET credential_version = credential_version + 1 WHERE id = $1', [user.id]);
  const res = await c.get('/admin');
  assert.equal(res.status, 302);
  assert.match(res.location, /\/login/);
});

test('a login started with the old password cannot finish after the change', async () => {
  const { user } = await h.signedIn('rev-pending', ['Viewer'], { trust: false });
  const p = h.client();
  assert.equal(await passwordStep(p, user.email, user.password), '/mfa/verify');
  // The password changes while p waits for its code.
  await h.db.query('UPDATE users SET credential_version = credential_version + 1 WHERE id = $1', [user.id]);
  const verify = await p.get('/mfa/verify');
  const code = await h.freshCode(user.id, await h.storedSecret(user.id));
  const done = await p.request('POST', '/mfa/verify', { form: { _csrf: h.csrfFromHtml(verify.text), code } });
  assert.equal(done.status, 303);
  assert.equal(done.location, '/login');
  assert.equal((await p.get('/admin')).status, 302, 'not signed in');
});

test('admin reset: the temporary password must be replaced before anything else works', async () => {
  const { client: master } = await h.signedIn('rev-master', ['Master / Super Admin']);
  const { user } = await h.signedIn('rev-target', ['Viewer']);
  await master.get('/admin/users');
  await master.refreshCsrf();
  const TEMP = 'Temporary-pass-1234';
  const reset = await master.postForm(`/admin/users/${user.id}/reset-password`, { temp_password: TEMP });
  assert.equal(reset.status, 303);
  assert.equal((await row(user.id)).must_change_password, true);
  assert.equal(await liveDevices(user.id), 0);

  user.password = TEMP;
  const c = h.client();
  await h.login(c, user);
  const page = await c.get('/admin');
  assert.equal(page.status, 303);
  assert.equal(page.location, '/account/password?required=1');
  const api = await c.get('/api/field/reference-data');
  assert.equal(api.status, 403);
  assert.match(api.text, /password_change_required/);
  assert.equal((await c.get('/')).status, 200, 'the public site still works');
  assert.match((await c.get('/account/password')).text, /temporary password/);

  await c.refreshCsrf();
  const changed = await c.postForm('/account/password', {
    current_password: TEMP, new_password: NEW_PASSWORD, confirm_password: NEW_PASSWORD,
  });
  assert.equal(changed.status, 303);
  assert.equal((await row(user.id)).must_change_password, false);
  assert.equal((await c.get('/admin')).status, 200);
});

test('all or nothing: if the audit row cannot be written, the password does not change', async () => {
  const user = await h.createUser('rev-atomic', ['Viewer']);
  const before = await row(user.id);
  await assert.rejects(setPassword({ user: { id: user.id } }, user.id, await bcrypt.hash(NEW_PASSWORD, 4), {
    mustChange: false, auditAction: 'X'.repeat(200), // too long for audit_logs.action_type
  }));
  const after = await row(user.id);
  assert.equal(after.password_hash, before.password_hash);
  assert.equal(after.credential_version, before.credential_version);
});
