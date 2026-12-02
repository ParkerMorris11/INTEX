'use strict';

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');

let master, viewer, field, seededInquiryId, mfaUserEmail, mfaUserPass;

before(async () => {
  await h.start();
  master = await h.signedIn('hostile-master', ['Master / Super Admin']);
  viewer = await h.signedIn('hostile-viewer', ['Viewer']);
  field = await h.signedIn('hostile-field', ['Field Worker']);

  const email = h.trackContactEmail(`hostile-${h.RUN}@example.org`);
  const { rows: [c] } = await h.db.query(
    'INSERT INTO contacts (email, full_name, country_state) VALUES ($1, $2, $3) RETURNING id',
    [email, 'Hostile Seed Contact', 'Utah']
  );
  const { rows: [inq] } = await h.db.query(
    "INSERT INTO inquiries (contact_id, inquiry_type, message, consent_to_contact) VALUES ($1, 'other', 'Seed', TRUE) RETURNING id",
    [c.id]
  );
  seededInquiryId = inq.id;

  mfaUserEmail = `hostile-mfa-${h.RUN}@example.org`;
  mfaUserPass = `HostileMfa!${h.RUN}`;
  const hash = await bcrypt.hash(mfaUserPass, 10);
  const { rows: [u] } = await h.db.query(
    `INSERT INTO users (email, full_name, password_hash, totp_secret, mfa_enabled, is_active)
     VALUES ($1, 'Hostile MFA User', $2, 'JBSWY3DPEHPK3PXP', TRUE, TRUE) RETURNING id`,
    [mfaUserEmail, hash]
  );
  const { rows: [role] } = await h.db.query("SELECT id FROM roles WHERE role_name = 'Master / Super Admin'");
  await h.db.query('INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)', [u.id, role.id]);
});

after(() => h.stop());

test('SQL injection strings in public inquiry and CRM filters do not 500 or leak DB errors', async () => {
  const sqli = "' OR '1'='1'; DROP TABLE inquiries; --";
  const email = h.trackContactEmail(`sqli-${h.RUN}@example.org`);
  const pubRes = await h.client().postJson('/api/inquiries', {
    inquiry_type: 'other',
    full_name: sqli,
    email,
    country_state: 'Utah',
    message: sqli,
    consent_to_contact: true,
  });
  assert.equal(pubRes.status, 201);

  for (const qs of [`type=${encodeURIComponent(sqli)}`, `owner=${encodeURIComponent(sqli)}`, `status=${encodeURIComponent(sqli)}`]) {
    const res = await master.client.get(`/admin/crm?${qs}`);
    assert.equal(res.status, 200);
    assert.ok(!/syntax error|pg_|postgres|stack/i.test(res.text), 'no DB error leaked');
  }
  const { rows: [{ n }] } = await h.db.query('SELECT COUNT(*)::int AS n FROM inquiries');
  assert.ok(n >= 1, 'inquiries table intact');
});

test('stored XSS payloads in inquiry and CRM notes are HTML-escaped on render', async () => {
  const xssName = '<script>window.__xss=1</script>';
  const xssNote = '<img src=x onerror=alert(1)>';
  const email = h.trackContactEmail(`xss-${h.RUN}@example.org`);

  const created = await h.client().postJson('/api/inquiries', {
    inquiry_type: 'other',
    full_name: xssName,
    email,
    country_state: 'Utah',
    message: xssNote,
    consent_to_contact: true,
  });
  assert.equal(created.status, 201);
  const { rows: [inq] } = await h.db.query(
    'SELECT i.id FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1 ORDER BY i.id DESC LIMIT 1',
    [email]
  );
  assert.ok(inq && inq.id, 'created inquiry persisted');

  const noteRes = await master.client.postForm(`/admin/crm/${inq.id}/note`, {
    note: xssNote,
  });
  assert.equal(noteRes.status, 303);

  const detail = await master.client.get(`/admin/crm/${inq.id}`);
  assert.equal(detail.status, 200);
  assert.ok(!detail.text.includes(xssName), 'raw <script> must not appear');
  assert.ok(!detail.text.includes(xssNote), 'raw <img onerror> must not appear');
  assert.ok(detail.text.includes('&lt;script&gt;'), 'script tag must be escaped');
  assert.ok(detail.text.includes('&lt;img'), 'img tag must be escaped');
});

test('missing or invalid CSRF token is rejected with 403 on state-changing admin POSTs', async () => {
  const res = await master.client.request('POST', `/admin/crm/${seededInquiryId}/status`, {
    form: { status: 'Contacted' },
  });
  assert.equal(res.status, 403);
});

test('IDOR, non-numeric IDs, and private/unconsented media return 404 without leaking traces', async () => {
  for (const path of ['/admin/crm/abc', '/admin/crm/-1', '/admin/crm/99999999', '/api/public/media/abc', '/api/public/media/99999999']) {
    const res = await master.client.get(path);
    assert.equal(res.status, 404, `expected 404 for ${path}, got ${res.status}`);
    assert.ok(!/Error:|at Object\.|pg-pool/i.test(res.text), 'no stack trace leaked');
  }

  const anonAdmin = await h.client().get('/admin/crm');
  assert.ok([302, 303].includes(anonAdmin.status), `expected 302/303 redirect, got ${anonAdmin.status}`);
  assert.match(anonAdmin.headers.get('location') || '', /\/login/);

  const anonField = await h.client().get('/api/field/bootstrap');
  assert.equal(anonField.status, 401);

  const { rows: [m] } = await h.db.query(
    `INSERT INTO media_assets (s3_key, storage_kind, mime_type, file_bytes, file_size_bytes, alt_text, is_public, uploaded_by)
     VALUES (NULL, 'db', 'image/png', decode('89504e470d0a1a0a', 'hex'), 8, 'Private photo', FALSE, $1) RETURNING id`,
    [master.user.id]
  );
  h.onCleanup(() => h.db.query('DELETE FROM media_assets WHERE id = $1', [m.id]).catch(() => {}));
  assert.equal((await h.client().get(`/api/public/media/${m.id}`)).status, 404);
});

test('MFA-pending session cannot access /admin routes before /mfa/verify', async () => {
  const c = h.client();
  const page = await c.get('/login');
  const loginRes = await c.request('POST', '/login', {
    form: { _csrf: h.csrfFromHtml(page.text), email: mfaUserEmail, password: mfaUserPass },
  });
  assert.ok([302, 303].includes(loginRes.status), `expected redirect on login, got ${loginRes.status}`);
  assert.match(loginRes.location || '', /\/mfa\/verify/);

  for (const path of ['/admin', '/admin/crm', '/admin/users']) {
    const res = await c.get(path);
    assert.ok([302, 303].includes(res.status), `expected redirect before MFA on ${path}, got ${res.status}`);
    assert.match(res.location || '', /\/mfa\/verify|\/login/);
  }
});

test('oversized JSON payload and public inquiry rate limit return 4xx (413/429) without crashing', async () => {
  const huge = await h.client().postJson('/api/inquiries', {
    inquiry_type: 'other',
    full_name: 'Huge',
    email: `huge-${h.RUN}@example.org`,
    country_state: 'Utah',
    message: 'x'.repeat(1500000),
    consent_to_contact: true,
  });
  assert.ok([400, 413, 429].includes(huge.status), `expected 400/413/429 for oversized payload, got ${huge.status}`);

  const burstClient = h.client();
  let hit429 = huge.status === 429;
  for (let i = 0; i < 8 && !hit429; i++) {
    const r = await burstClient.postJson('/api/inquiries', {
      inquiry_type: 'other',
      full_name: `Burst ${i}`,
      email: h.trackContactEmail(`burst-${i}-${h.RUN}@example.org`),
      country_state: 'Utah',
      message: 'burst',
      consent_to_contact: true,
    });
    if (r.status === 429) hit429 = true;
  }
  assert.ok(hit429, 'expected public inquiry rate limiter to return 429');
});
