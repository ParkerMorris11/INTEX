'use strict';

/**
 * Role-based access, checked on the server (hiding a button is not security).
 *
 *   - Viewer: can look at the CRM, gets 403 on EVERY CRM write and the CSV export.
 *   - Field Worker: /login sends them to /field; anything under /admin is 403.
 *   - Role & User Admin (roles:manage only): can't hand out Master Admin in
 *     any way (assign, create a user with it, build a role with all 8 keys).
 *   - Preview-as-Role: while previewing, every write is 403, even ones the
 *     previewed role could normally do.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let viewer;
let editor;
let fieldWorker;
let roleAdmin;
let master;
let inquiryId;
let inquiryEmail;

/** A public "Get Involved" post (JSON, so no CSRF token needed), returning the new inquiry id. */
async function postInquiry(fields) {
  const anon = h.client();
  const res = await anon.postJson('/api/inquiries', fields);
  assert.equal(res.status, 201, `inquiry post failed: ${res.text}`);
  const { rows } = await h.db.query(
    `SELECT i.id FROM inquiries i JOIN contacts c ON c.id = i.contact_id
      WHERE c.email = $1 ORDER BY i.id DESC LIMIT 1`,
    [fields.email.toLowerCase()]
  );
  return rows[0].id;
}

async function inquiryStatus(id) {
  const { rows } = await h.db.query('SELECT status FROM inquiries WHERE id = $1', [id]);
  return rows[0] && rows[0].status;
}

before(async () => {
  await h.start();
  viewer = await h.signedIn('viewer', ['Viewer']);
  editor = await h.signedIn('editor', ['Website & Content Admin']);
  roleAdmin = await h.signedIn('roleadmin', ['Role & User Admin']);
  master = await h.signedIn('master', ['Master / Super Admin']);
  fieldWorker = await h.signedIn('field', ['Field Worker']); // signs in on the desktop page on purpose

  inquiryEmail = h.trackContactEmail(`rbac-${h.RUN}@example.org`);
  inquiryId = await postInquiry({
    full_name: 'RBAC Test Donor',
    email: inquiryEmail,
    country_state: 'Utah, USA',
    message: 'Test inquiry for the permission tests.',
    inquiry_type: 'donor',
    giving_range: '$10,000+',
    consent_to_contact: true,
  });
});
after(() => h.stop());

test('Viewer can open the CRM but never sees the giving range', async () => {
  assert.equal((await viewer.client.get('/admin')).status, 200);
  assert.equal((await viewer.client.get('/admin/crm')).status, 200);
  const detail = await viewer.client.get(`/admin/crm/${inquiryId}`);
  assert.equal(detail.status, 200);
  assert.ok(detail.text.includes('Hidden (needs financial access)'));
  assert.ok(!detail.text.includes('$10,000+'), 'the money category must not reach a Viewer\'s browser');
});

test('Viewer gets 403 on every CRM POST, and nothing changes', async () => {
  const { rows: before } = await h.db.query('SELECT COUNT(*)::int AS n FROM inquiries');
  const posts = [
    ['/admin/crm', { full_name: 'Should Not Save', email: `viewer-made-${h.RUN}@example.org`, message: 'x', inquiry_type: 'donor' }],
    [`/admin/crm/${inquiryId}/status`, { status: 'Contacted' }],
    [`/admin/crm/${inquiryId}/note`, { note: 'viewer note', replied: 'on' }],
    [`/admin/crm/${inquiryId}/owner`, { owner_user_id: String(viewer.user.id) }],
    [`/admin/crm/${inquiryId}/triage`, { inquiry_type: 'other', pillar_id: '' }],
    [`/admin/crm/${inquiryId}/contact`, { full_name: 'Changed Name', email: inquiryEmail }],
    [`/admin/crm/${inquiryId}/notes/1/delete`, { confirm: 'on' }],
    [`/admin/crm/${inquiryId}/delete`, { confirm: 'on', reason: 'viewer tried' }],
  ];
  for (const [path, fields] of posts) {
    // The CSRF token is valid, so a 403 here is the permission check, not CSRF.
    const res = await viewer.client.postForm(path, fields);
    assert.equal(res.status, 403, `Viewer POST ${path} should be 403, got ${res.status}`);
  }
  assert.equal(await inquiryStatus(inquiryId), 'New');
  const notes = await h.db.query('SELECT COUNT(*)::int AS n FROM inquiry_notes WHERE inquiry_id = $1', [inquiryId]);
  assert.equal(notes.rows[0].n, 0);
  const contact = await h.db.query('SELECT full_name FROM contacts WHERE email = $1', [inquiryEmail]);
  assert.equal(contact.rows[0].full_name, 'RBAC Test Donor');
  const { rows: after } = await h.db.query('SELECT COUNT(*)::int AS n FROM inquiries');
  assert.equal(after[0].n, before[0].n, 'no inquiry was created or deleted');
});

test('CSV export: 403 for Viewer and for an editor without financials, 200 for Master Admin', async () => {
  assert.equal((await viewer.client.get('/admin/crm/export.csv')).status, 403);
  assert.equal((await editor.client.get('/admin/crm/export.csv')).status, 403);
  const ok = await master.client.get('/admin/crm/export.csv');
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('content-type') || '', /text\/csv/);
});

test('Field Worker: /login sends them to /field and /admin is 403', async () => {
  assert.equal(fieldWorker.landing, '/field/', 'signing in on the desktop page still lands on /field');

  const login = await fieldWorker.client.get('/login');
  assert.equal(login.status, 302);
  assert.equal(login.location, '/field/');

  for (const path of ['/admin', '/admin/crm', '/admin/review', '/admin/users']) {
    assert.equal((await fieldWorker.client.get(path)).status, 403, `GET ${path}`);
  }
  const post = await fieldWorker.client.postForm(`/admin/crm/${inquiryId}/status`, { status: 'Contacted' });
  assert.equal(post.status, 403);
  assert.equal(await inquiryStatus(inquiryId), 'New');
});

test('roles:manage alone cannot hand out Master Admin in any way', async () => {
  const masterRole = await h.roleId('Master / Super Admin');
  const fieldRole = await h.roleId('Field Worker');
  const target = await h.createUser('grant-target', []);
  const refusedBefore = await h.auditCount('ADMIN_ACTION_REFUSED', { actorId: roleAdmin.user.id });
  const c = roleAdmin.client;

  // 1. Give someone else the Master role.
  assert.equal((await c.postForm(`/admin/users/${target.id}/roles`, { role_id: masterRole })).status, 403);
  // 2. Give themself the Master role.
  assert.equal((await c.postForm(`/admin/users/${roleAdmin.user.id}/roles`, { role_id: masterRole })).status, 403);
  // 3. Create a brand-new account that is a Master Admin.
  const newEmail = `made-master-${h.RUN}@example.org`;
  assert.equal((await c.postForm('/admin/users', {
    full_name: 'Sneaky Master', email: newEmail, temp_password: 'Long-enough-password-1', role_id: masterRole,
  })).status, 403);
  // 4. Build a custom role with all 8 permissions (Master under another name).
  const allKeys = ['field:submit_own', 'field:review_all', 'cms:edit', 'cms:publish', 'consent:manage',
    'crm:view_general', 'crm:view_financials', 'roles:manage'];
  const roleName = `Everything ${h.RUN}`;
  assert.equal((await c.postForm('/admin/roles', { role_name: roleName, permissions: allKeys })).status, 403);
  // 5. Take the Master role away from a real Master Admin.
  assert.equal((await c.postForm(`/admin/users/${master.user.id}/roles`, { role_id: masterRole, action: 'remove' })).status, 403);

  const held = await h.db.query(
    'SELECT user_id FROM user_roles WHERE role_id = $1 AND user_id = ANY($2::int[])',
    [masterRole, [target.id, roleAdmin.user.id, master.user.id]]
  );
  assert.deepEqual(held.rows.map((r) => r.user_id), [master.user.id], 'only the real Master still holds the role');
  assert.equal((await h.db.query('SELECT 1 FROM users WHERE email = $1', [newEmail])).rowCount, 0);
  assert.equal((await h.db.query('SELECT 1 FROM roles WHERE role_name = $1', [roleName])).rowCount, 0);
  assert.equal(await h.auditCount('ADMIN_ACTION_REFUSED', { actorId: roleAdmin.user.id }), refusedBefore + 5,
    'every refusal is written to the audit log');

  // Control: the same admin CAN set up a field worker, so the 403s above are the Master rule, not a broken route.
  const ok = await c.postForm(`/admin/users/${target.id}/roles`, { role_id: fieldRole });
  assert.equal(ok.status, 303);
  const granted = await h.db.query('SELECT 1 FROM user_roles WHERE user_id = $1 AND role_id = $2', [target.id, fieldRole]);
  assert.equal(granted.rowCount, 1);
});

test('Preview-as-Role: every write is 403 while previewing, then works again after Stop', async () => {
  const c = master.client;
  const publisherRole = await h.roleId('Field Publisher'); // has cms:edit and field:submit_own

  const start = await c.postForm('/admin/preview/start', { role_id: publisherRole });
  assert.equal(start.status, 303);
  assert.equal(start.location, '/admin');
  assert.equal((await c.get('/admin')).status, 200, 'looking is fine');

  const csid = h.uuid();
  const { rows: hero } = await h.db.query(
    "SELECT draft_title FROM cms_sections WHERE page_slug = 'home' AND section_key = 'hero'"
  );

  const blocked = [
    await c.postForm(`/admin/crm/${inquiryId}/status`, { status: 'Contacted' }),
    await c.postForm('/admin/site/home.hero/draft', { title: `Preview write ${h.RUN}`, body: 'should not save' }),
    await c.postJson('/api/field/entries', {
      client_submission_id: csid, entry_type: 'visit', project_id: await h.projectId(), entry_date: h.today(),
    }),
    await c.postJson('/api/inquiries', {
      full_name: 'Preview', email: `preview-${h.RUN}@example.org`, message: 'x', consent_to_contact: true,
    }),
    await c.postForm(`/admin/users/${viewer.user.id}/active`, { active: 'false' }),
  ];
  blocked.forEach((res, i) => assert.equal(res.status, 403, `write #${i + 1} during preview gave ${res.status}`));

  assert.equal(await inquiryStatus(inquiryId), 'New');
  assert.equal((await h.db.query('SELECT 1 FROM field_entries WHERE client_submission_id = $1', [csid])).rowCount, 0);
  const { rows: heroAfter } = await h.db.query(
    "SELECT draft_title FROM cms_sections WHERE page_slug = 'home' AND section_key = 'hero'"
  );
  assert.deepEqual(heroAfter, hero);
  assert.equal((await h.db.query('SELECT is_active FROM users WHERE id = $1', [viewer.user.id])).rows[0].is_active, true);

  // Stop is the one write allowed, and afterwards the admin's own permissions are back.
  const stop = await c.postForm('/admin/preview/stop');
  assert.equal(stop.status, 303);
  const status = await c.postForm(`/admin/crm/${inquiryId}/status`, { status: 'Contacted' });
  assert.equal(status.status, 303);
  assert.equal(await inquiryStatus(inquiryId), 'Contacted');
});

test('Preview-as-Role: a Role & User Admin cannot preview a role with permissions they lack (no read leak)', async () => {
  const c = roleAdmin.client;
  const masterRole = await h.roleId('Master / Super Admin');

  // Control: without a preview, the export is off limits.
  assert.equal((await c.get('/admin/crm/export.csv')).status, 403);

  // Trying to preview Master is refused and audited...
  const start = await c.postForm('/admin/preview/start', { role_id: masterRole });
  assert.equal(start.status, 403);
  assert.ok(await h.auditCount('PREVIEW_ROLE_REFUSED', { actorId: roleAdmin.user.id }) >= 1);

  // ...so the donor export, consent list and AI settings stay closed.
  assert.equal((await c.get('/admin/crm/export.csv')).status, 403);
  assert.equal((await c.get('/admin/consent')).status, 403);
  assert.equal((await c.get('/admin/settings/ai')).status, 403);
});

test('MFA reset and deactivate end the user\'s live sessions (a lost phone is signed out)', async () => {
  // MFA reset: the worker's open session is gone on their very next click.
  const phone = await h.signedIn('lostphone', ['Field Worker'], { entry: 'field' });
  assert.equal((await phone.client.get('/api/field/me')).status, 200);
  const reset = await roleAdmin.client.postForm(`/admin/users/${phone.user.id}/reset-mfa`, {});
  assert.equal(reset.status, 303);
  assert.equal((await phone.client.get('/api/field/me', { headers: { accept: 'application/json' } })).status, 401);
  const { rows: mfa } = await h.db.query('SELECT totp_secret, mfa_enrolled_at FROM users WHERE id = $1', [phone.user.id]);
  assert.equal(mfa[0].totp_secret, null);
  assert.equal(mfa[0].mfa_enrolled_at, null);

  // Deactivate: the session row itself is deleted, not just refused later.
  const other = await h.signedIn('leaver', ['Field Worker'], { entry: 'field' });
  const sid = other.client.sessionId();
  const off = await roleAdmin.client.postForm(`/admin/users/${other.user.id}/active`, { active: 'false' });
  assert.equal(off.status, 303);
  const { rows: live } = await h.db.query('SELECT COUNT(*)::int AS n FROM session WHERE sid = $1', [sid]);
  assert.equal(live[0].n, 0, 'the deactivated user\'s session row is gone');
  const { rows: audit } = await h.db.query(
    `SELECT metadata_json FROM audit_logs WHERE action_type = 'USER_DEACTIVATED' AND target_id = $1 ORDER BY id DESC LIMIT 1`,
    [String(other.user.id)]
  );
  assert.ok(audit[0].metadata_json.sessions_ended >= 1);
});
