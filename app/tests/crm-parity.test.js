'use strict';

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let master, editor, viewer, field, contactId, inquiryId;

before(async () => {
  await h.start();
  master = await h.signedIn('parity-master', ['Master / Super Admin']);
  editor = await h.signedIn('parity-editor', ['Website & Content Admin']);
  viewer = await h.signedIn('parity-viewer', ['Viewer']);
  field = await h.signedIn('parity-field', ['Field Worker']);

  const email = h.trackContactEmail(`parity-${h.RUN}@example.org`);
  const person = await h.db.query(
    `INSERT INTO contacts (email, full_name, organization_name, organization_role, country_state, newsletter_opt_in)
     VALUES ($1, $2, $3, $4, $5, FALSE) RETURNING id`,
    [email, '=CMD|calc', 'Test Org', 'Initial Role', 'Utah']
  );
  contactId = person.rows[0].id;

  const { rows: [inq] } = await h.db.query(
    `INSERT INTO inquiries (contact_id, inquiry_type, university_program, message, consent_to_contact, created_at, auto_reply_sent_at)
     VALUES ($1, 'university', 'BYU IS Capstone', 'Synthetic parity test', TRUE, NOW() - INTERVAL '14 days', NOW() - INTERVAL '13 days')
     RETURNING id`,
    [contactId]
  );
  inquiryId = inq.id;

  const { rows: [st] } = await h.db.query('SELECT id FROM support_types ORDER BY id LIMIT 1');
  if (st) {
    await h.db.query('INSERT INTO inquiry_support_types (inquiry_id, support_type_id) VALUES ($1, $2)', [inquiryId, st.id]);
  }
});

after(() => h.stop());

test('CRM contact edit updates organization_role, country_state, newsletter_opt_in with optimistic lock and RBAC', async () => {
  const detail = await master.client.get(`/admin/crm/${inquiryId}`);
  assert.equal(detail.status, 200);
  assert.match(detail.text, /name="organization_role"/);
  assert.match(detail.text, /name="country_state"/);
  assert.match(detail.text, /name="newsletter_opt_in"/);

  const { rows: [c0] } = await h.db.query('SELECT email, updated_at::text AS version FROM contacts WHERE id = $1', [contactId]);

  // Viewer and Field Worker cannot edit contact
  assert.equal((await viewer.client.postForm(`/admin/crm/${inquiryId}/contact`, {
    contact_version: c0.version, full_name: 'Blocked', email: c0.email,
  })).status, 403);
  assert.equal((await field.client.postForm(`/admin/crm/${inquiryId}/contact`, {
    contact_version: c0.version, full_name: 'Blocked', email: c0.email,
  })).status, 403);

  // Master Admin updates extended contact fields
  const res = await master.client.postForm(`/admin/crm/${inquiryId}/contact`, {
    contact_version: c0.version,
    full_name: '=CMD|calc',
    email: c0.email,
    phone: '+1-555-0100',
    organization_name: 'Updated Org',
    organization_role: 'Program Lead',
    country_state: 'Solomon Islands',
    newsletter_opt_in: 'on',
  });
  assert.equal(res.status, 303);

  // Stale version fails with 409
  assert.equal((await master.client.postForm(`/admin/crm/${inquiryId}/contact`, {
    contact_version: c0.version,
    full_name: 'Stale',
    email: c0.email,
  })).status, 409);

  const { rows: [updated] } = await h.db.query(
    'SELECT organization_role, country_state, newsletter_opt_in FROM contacts WHERE id = $1',
    [contactId]
  );
  assert.equal(updated.organization_role, 'Program Lead');
  assert.equal(updated.country_state, 'Solomon Islands');
  assert.equal(updated.newsletter_opt_in, true);
});

test('CRM CSV export includes all parity columns, neutralizes formulas, and blocks unauthorized roles', async () => {
  assert.equal((await viewer.client.get('/admin/crm/export.csv')).status, 403);
  assert.equal((await editor.client.get('/admin/crm/export.csv')).status, 403);
  assert.equal((await field.client.get('/admin/crm/export.csv')).status, 403);

  const res = await master.client.get('/admin/crm/export.csv');
  assert.equal(res.status, 200);
  const header = res.text.replace(/^\uFEFF/, '').split(/\r?\n/)[0];
  for (const col of ['organization_role', 'country_state', 'newsletter_opt_in', 'support_types', 'university_program']) {
    assert.match(header, new RegExp(`\\b${col}\\b`), `CSV header missing ${col}`);
  }
  assert.match(res.text, /"'=CMD\|calc"/, 'formula injection must be prefixed with apostrophe');
  assert.match(res.text, /"Program Lead"/);
  assert.match(res.text, /"Solomon Islands"/);
  assert.match(res.text, /"BYU IS Capstone"/);
});

test('auto-reply / provider-accepted receipt timestamp does not clear overdue inquiry flag', async () => {
  await h.db.query(
    `INSERT INTO email_outbox (inquiry_id, message_kind, recipient_email, event_key, state, attempts, accepted_at)
     VALUES ($1, 'receipt', $2, $3, 'accepted', 1, NOW() - INTERVAL '13 days')`,
    [inquiryId, `parity-${h.RUN}@example.org`, `parity-receipt-${h.RUN}`]
  );
  const res = await master.client.get('/admin/crm?overdue=1');
  assert.equal(res.status, 200);
  assert.match(res.text, new RegExp(`/admin/crm/${inquiryId}\\b`));
});
