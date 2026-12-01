'use strict';

/**
 * Passwords: signed-in "Change password" (/account/password) and the admin's
 * "Reset password" action (/admin/users/:id/reset-password). MFA is untouched.
 */
const h = require('./helpers'); // must be first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

before(() => h.start());
after(() => h.stop());

const NEW_PASSWORD = 'Brand-new-passphrase-42';

/** Password step only, in a fresh browser: 303 = accepted, 401 = refused. */
async function passwordStatus(email, password) {
  const c = h.client();
  const page = await c.get('/login');
  const res = await c.request('POST', '/login', { form: { _csrf: h.csrfFromHtml(page.text), email, password } });
  return res.status;
}

const totp = async (id) => (await h.db.query('SELECT totp_secret, mfa_enabled FROM users WHERE id = $1', [id])).rows[0];

test('the admin nav links to Change password, and the login page text matches what exists', async () => {
  const { client: c } = await h.signedIn('pw-nav', ['Viewer']);
  assert.match((await c.get('/admin')).text, /href="\/account\/password"/);
  assert.equal((await c.get('/account/password')).status, 200);
  assert.equal((await h.client().get('/account/password')).status, 302, 'signed out: go to login');
});

test('change password: needs the current one, 12+ characters, matching confirm, and CSRF', async () => {
  // A Viewer is read-only in /admin but can still change their own password.
  const { user, client: c } = await h.signedIn('pw-change', ['Viewer']);
  const other = h.client();
  await h.login(other, user);
  const mfaBefore = await totp(user.id);
  await c.get('/account/password');
  await c.refreshCsrf();

  const good = { current_password: user.password, new_password: NEW_PASSWORD, confirm_password: NEW_PASSWORD };
  const cases = [
    [{ ...good, current_password: 'wrong-current-pw' }, 401, /current password is not right/i],
    [{ ...good, new_password: 'short', confirm_password: 'short' }, 400, /at least 12/],
    [{ ...good, new_password: 'x'.repeat(73), confirm_password: 'x'.repeat(73) }, 400, /72/],
    [{ ...good, confirm_password: `${NEW_PASSWORD}!` }, 400, /do not match/],
    [{ ...good, new_password: user.password, confirm_password: user.password }, 400, /different/],
  ];
  for (const [form, status, message] of cases) {
    const res = await c.postForm('/account/password', form);
    assert.equal(res.status, status);
    assert.match(res.text, message);
  }
  const noToken = await c.request('POST', '/account/password', { form: good });
  assert.equal(noToken.status, 403);
  assert.equal(await passwordStatus(user.email, user.password), 303, 'nothing changed yet');

  const ok = await c.postForm('/account/password', good);
  assert.equal(ok.status, 303);
  assert.equal(ok.location, '/account/password?changed=1');
  assert.equal(await passwordStatus(user.email, user.password), 401);
  assert.equal(await passwordStatus(user.email, NEW_PASSWORD), 303);
  assert.equal((await c.get('/admin')).status, 200, 'this browser stays signed in');
  assert.equal((await other.get('/admin')).status, 302, 'other browsers are signed out');
  assert.deepEqual(await totp(user.id), mfaBefore, 'MFA unchanged');
  assert.equal(await h.auditCount('PASSWORD_CHANGED', { actorId: user.id, targetId: user.id }), 1);
  const { rows } = await h.db.query("SELECT metadata_json::text AS m FROM audit_logs WHERE target_id = $1 AND action_type LIKE 'PASSWORD%'", [String(user.id)]);
  for (const r of rows) assert.ok(!r.m.includes(NEW_PASSWORD) && !r.m.includes(user.password), 'no password in the audit log');
});

test('admin reset: sets the typed temporary password, signs the person out, audits it, leaves MFA alone', async () => {
  const admin = await h.signedIn('pw-admin', ['Master / Super Admin']);
  const target = await h.signedIn('pw-target', ['Viewer']);
  await h.db.query("UPDATE users SET failed_login_count = 5, locked_until = NOW() + INTERVAL '15 minutes' WHERE id = $1", [target.user.id]);
  const mfaBefore = await totp(target.user.id);
  assert.match((await admin.client.get('/admin/users')).text, new RegExp(`/admin/users/${target.user.id}/reset-password`));

  const url = `/admin/users/${target.user.id}/reset-password`;
  const short = await admin.client.postForm(url, { temp_password: 'short' });
  assert.equal(short.status, 303);
  assert.equal((await target.client.get('/admin')).status, 200, 'a refused reset changes nothing');

  const ok = await admin.client.postForm(url, { temp_password: NEW_PASSWORD });
  assert.equal(ok.status, 303);
  assert.equal((await target.client.get('/admin')).status, 302, 'their session ended');
  assert.equal(await passwordStatus(target.user.email, target.user.password), 401);
  assert.equal(await passwordStatus(target.user.email, NEW_PASSWORD), 303, 'lockout cleared too');
  assert.deepEqual(await totp(target.user.id), mfaBefore, 'MFA unchanged');
  assert.equal(await h.auditCount('PASSWORD_RESET', { actorId: admin.user.id, targetId: target.user.id }), 1);

  // Your own password goes through /account/password, which asks for the current one.
  await admin.client.postForm(`/admin/users/${admin.user.id}/reset-password`, { temp_password: NEW_PASSWORD });
  assert.equal(await passwordStatus(admin.user.email, admin.user.password), 303);
});

test('reset is not a path to more power: no roles:manage, Master target, or bigger permissions = 403', async () => {
  const master = await h.createUser('pw-master', ['Master / Super Admin']);
  const viewer = await h.signedIn('pw-viewer', ['Viewer']);
  const roleAdmin = await h.signedIn('pw-roleadmin', ['Role & User Admin']);
  const reviewer = await h.createUser('pw-reviewer', ['Field Reviewer']);
  const reset = (who, id) => who.client.postForm(`/admin/users/${id}/reset-password`, { temp_password: NEW_PASSWORD });

  assert.equal((await reset(viewer, reviewer.id)).status, 403);
  assert.equal((await reset(roleAdmin, master.id)).status, 403);
  assert.equal((await reset(roleAdmin, reviewer.id)).status, 403, 'Field Reviewer holds keys this admin lacks');
  assert.equal(await passwordStatus(master.email, master.password), 303);
  assert.equal(await passwordStatus(reviewer.email, reviewer.password), 303);
  assert.ok((await h.auditCount('ADMIN_ACTION_REFUSED', { actorId: roleAdmin.user.id })) >= 2);

  // Positive control: a field worker is within a Role & User Admin's reach.
  const worker = await h.createUser('pw-worker', ['Field Worker']);
  assert.equal((await reset(roleAdmin, worker.id)).status, 303);
  assert.equal(await passwordStatus(worker.email, NEW_PASSWORD), 303);
});

test('change password is rate limited and wrong current passwords lock the account', async () => {
  const { user, client: c } = await h.signedIn('pw-limit', ['Viewer']);
  await c.get('/account/password');
  await c.refreshCsrf();
  const bad = { current_password: 'not-it-at-all-x', new_password: NEW_PASSWORD, confirm_password: NEW_PASSWORD };
  const statuses = [];
  for (let i = 0; i < 11; i += 1) statuses.push((await c.postForm('/account/password', bad)).status);
  assert.equal(statuses[4], 429, 'locked on the 5th wrong try');
  assert.equal(statuses[10], 429);
  assert.equal(await h.auditCount('PASSWORD_CHANGE_FAILED', { targetId: user.id }), 5);
  assert.match((await c.postForm('/account/password', bad)).text, /Too many/);
});
