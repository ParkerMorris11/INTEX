'use strict';

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let master, viewer, contactAId, contactBId, inqAId, inqBId, inqOverdueId;

before(async () => {
  await h.start();
  master = await h.signedIn('crmui-master', ['Master / Super Admin']);
  viewer = await h.signedIn('crmui-viewer', ['Viewer']);

  const emailA = h.trackContactEmail(`crmui-a-${h.RUN}@example.org`);
  const emailB = h.trackContactEmail(`crmui-b-${h.RUN}@example.org`);

  const cA = await h.db.query(
    `INSERT INTO contacts (email, full_name, organization_name)
     VALUES ($1, $2, $3) RETURNING id`,
    [emailA, `Alpha Person ${h.RUN}`, `Pacific_Org_${h.RUN}`]
  );
  contactAId = cA.rows[0].id;

  const cB = await h.db.query(
    `INSERT INTO contacts (email, full_name, organization_name)
     VALUES ($1, $2, $3) RETURNING id`,
    [emailB, `Beta Person ${h.RUN}`, `Other Org ${h.RUN}`]
  );
  contactBId = cB.rows[0].id;

  const { rows: [iA] } = await h.db.query(
    `INSERT INTO inquiries (contact_id, inquiry_type, message, consent_to_contact, status, owner_user_id, giving_range, is_spam_suspected, created_at)
     VALUES ($1, 'donor', 'Hello alpha', TRUE, 'Contacted', $2, '$5,000-$24,999', TRUE, NOW() - INTERVAL '2 days')
     RETURNING id`,
    [contactAId, master.user.id]
  );
  inqAId = iA.id;

  await h.db.query(
    `INSERT INTO inquiry_notes (inquiry_id, author_user_id, note_body, is_financial)
     VALUES ($1, $2, $3, TRUE)`,
    [inqAId, master.user.id, `SECRET_NOTE_TOKEN_${h.RUN}`]
  );

  const { rows: [iB] } = await h.db.query(
    `INSERT INTO inquiries (contact_id, inquiry_type, message, consent_to_contact, status, is_spam_suspected, created_at)
     VALUES ($1, 'business', 'Hello beta', TRUE, 'New', FALSE, NOW() - INTERVAL '1 day')
     RETURNING id`,
    [contactBId]
  );
  inqBId = iB.id;

  const { rows: [iO] } = await h.db.query(
    `INSERT INTO inquiries (contact_id, inquiry_type, university_program, message, consent_to_contact, status, is_spam_suspected, created_at)
     VALUES ($1, 'university', 'BYU IS', 'Overdue inquiry', TRUE, 'New', FALSE, NOW() - INTERVAL '14 days')
     RETURNING id`,
    [contactBId]
  );
  inqOverdueId = iO.id;
});

after(() => h.stop());

test('Dashboard shows grouped navigation and contextual help, respecting role permissions', async () => {
  const mDash = await master.client.get('/admin');
  assert.equal(mDash.status, 200);
  assert.match(mDash.text, /Staff portal/);
  assert.match(mDash.text, /How verified impact is counted/);
  assert.match(mDash.text, /\/admin\/conflicts/);
  assert.match(mDash.text, /\/admin\/site\?state=draft/);

  const vDash = await viewer.client.get('/admin');
  assert.equal(vDash.status, 200);
  assert.doesNotMatch(vDash.text, /\/admin\/users/);
  assert.doesNotMatch(vDash.text, /Log inquiry/);
});

test('CRM search matches ID/name/email/org, escapes wildcards, and never searches private notes or giving range', async () => {
  const byId = await master.client.get(`/admin/crm?q=${inqAId}`);
  assert.equal(byId.status, 200);
  assert.match(byId.text, new RegExp(`/admin/crm/${inqAId}\\b`));

  // Literal underscore in organization name must match Pacific_Org, not match Beta
  const byWildcard = await master.client.get(`/admin/crm?q=${encodeURIComponent(`Pacific_Org_${h.RUN}`)}`);
  assert.equal(byWildcard.status, 200);
  assert.match(byWildcard.text, new RegExp(`/admin/crm/${inqAId}\\b`));
  assert.doesNotMatch(byWildcard.text, new RegExp(`/admin/crm/${inqBId}\\b`));

  // Private note body and giving_range must NOT be searchable
  const byNote = await master.client.get(`/admin/crm?q=${encodeURIComponent(`SECRET_NOTE_TOKEN_${h.RUN}`)}`);
  assert.equal(byNote.status, 200);
  assert.doesNotMatch(byNote.text, new RegExp(`/admin/crm/${inqAId}\\b`));

  const byGiving = await viewer.client.get(`/admin/crm?q=${encodeURIComponent('$5,000-$24,999')}`);
  assert.equal(byGiving.status, 200);
  assert.doesNotMatch(byGiving.text, new RegExp(`/admin/crm/${inqAId}\\b`));
});

test('CRM filters, mine=1, spam, invalid date validation, and pagination work consistently', async () => {
  const mineRes = await master.client.get('/admin/crm?mine=1');
  assert.equal(mineRes.status, 200);
  assert.match(mineRes.text, new RegExp(`/admin/crm/${inqAId}\\b`));
  assert.doesNotMatch(mineRes.text, new RegExp(`/admin/crm/${inqBId}\\b`));

  const spamRes = await master.client.get('/admin/crm?spam=flagged');
  assert.equal(spamRes.status, 200);
  assert.match(spamRes.text, new RegExp(`/admin/crm/${inqAId}\\b`));
  assert.doesNotMatch(spamRes.text, new RegExp(`/admin/crm/${inqBId}\\b`));

  const badDates = await master.client.get('/admin/crm?from=2026-12-10&to=2026-12-01');
  assert.equal(badDates.status, 200);
  assert.match(badDates.text, /Start date cannot be after end date/);

  const clampedPage = await master.client.get('/admin/crm?per_page=25&page=9999');
  assert.equal(clampedPage.status, 200);
  assert.match(clampedPage.text, /Showing \d+–\d+ of \d+ matching inquiries/);
});

test('CRM overdue filter matches CSV export', async () => {
  const listRes = await master.client.get(`/admin/crm?overdue=1&q=${encodeURIComponent(`Beta Person ${h.RUN}`)}`);
  assert.equal(listRes.status, 200);
  assert.match(listRes.text, new RegExp(`/admin/crm/${inqOverdueId}\\b`));
  assert.doesNotMatch(listRes.text, new RegExp(`/admin/crm/${inqBId}\\b`));

  const csvRes = await master.client.get(`/admin/crm/export.csv?overdue=1&q=${encodeURIComponent(`Beta Person ${h.RUN}`)}`);
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.text, new RegExp(`"${inqOverdueId}"`));
  assert.doesNotMatch(csvRes.text, new RegExp(`"${inqBId}"`));
});

test('Site editor supports state=draft filter', async () => {
  const res = await master.client.get('/admin/site?state=draft');
  assert.equal(res.status, 200);
  assert.match(res.text, /How to use this page/);
});
