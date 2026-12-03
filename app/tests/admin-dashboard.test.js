'use strict';

/**
 * Dashboard layout, permission-scoped projections, bounds, and map isolation.
 */

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let master, viewer, contentAdmin, reviewer, contactId;
const createdInquiryIds = [];

/** A signed-in user whose only role is a new custom role with exactly these permissions. */
async function customRoleUser(label, permissionKeys) {
  const roleName = `Test-${label}-${h.RUN}`;
  const { rows: [role] } = await h.db.query(
    `INSERT INTO roles (role_name, description, is_system_role)
     VALUES ($1, 'TEST custom dashboard role', FALSE) RETURNING id`,
    [roleName]
  );
  await h.db.query(
    `INSERT INTO role_permissions (role_id, permission_id)
     SELECT $1, id FROM permissions WHERE permission_key = ANY($2::text[])`,
    [role.id, permissionKeys]
  );
  h.onCleanup(async () => {
    await h.db.query('DELETE FROM user_roles WHERE role_id = $1', [role.id]).catch(() => {});
    await h.db.query('DELETE FROM roles WHERE id = $1', [role.id]).catch(() => {});
  });
  return h.signedIn(label, [roleName]);
}

before(async () => {
  await h.start();
  master = await h.signedIn('dash-master', ['Master / Super Admin']);
  viewer = await h.signedIn('dash-viewer', ['Viewer']);
  // Custom roles, so each branch is tested with exactly the permissions it names. The seeded
  // 'Website & Content Admin' role also has crm:view_general, so it cannot stand in for "CMS only".
  contentAdmin = await customRoleUser('dash-cms', ['cms:edit', 'cms:publish']);
  reviewer = await customRoleUser('dash-reviewer', ['field:review_all']);

  const email = h.trackContactEmail(`dash-${h.RUN}@example.org`);
  const cRes = await h.db.query(
    `INSERT INTO contacts (email, full_name, organization_name)
     VALUES ($1, $2, $3) RETURNING id`,
    [email, `Dash Contact ${h.RUN}`, `Dash Org ${h.RUN}`]
  );
  contactId = cRes.rows[0].id;

  // Insert 6 inquiries so we can verify the 5-row LIMIT on Recent inquiries.
  const statuses = ['New', 'Contacted', 'In Conversation', 'Partner-Donor', 'Closed', 'New'];
  for (let idx = 0; idx < statuses.length; idx++) {
    const { rows: [inq] } = await h.db.query(
      `INSERT INTO inquiries (contact_id, inquiry_type, message, consent_to_contact, status, giving_range, created_at, closed_at)
       VALUES ($1, 'donor', $2, TRUE, $3::text, '$25,000+', NOW() - ($4 || ' hours')::interval,
               CASE WHEN $3::text = 'Closed' THEN NOW() END)
       RETURNING id`,
      [contactId, `Dash inquiry ${idx}`, statuses[idx], String(idx + 1)]
    );
    createdInquiryIds.push(inq.id);
  }
});

after(() => h.stop());

test('CRM-authorized dashboard renders toolbar, inquiry-status donut, map preview, 5-row recent inquiries, and summary stack', async () => {
  const res = await viewer.client.get('/admin');
  assert.equal(res.status, 200);

  // Toolbar & account disclosure (no duplicate sidebar footer userbox)
  assert.match(res.text, /class="admin-toolbar"/);
  assert.match(res.text, /View public site/);
  assert.match(res.text, /Change password/);
  assert.match(res.text, /Sign out/);

  // Chart, map, recent inquiries, and summary stack
  assert.match(res.text, /Inquiry status/);
  assert.match(res.text, /All inquiry statuses/);
  assert.match(res.text, /Public impact map — Solomon Islands/);
  assert.match(res.text, /id="admin-impact-map"/);
  assert.match(res.text, /\/js\/admin-map\.js/);
  assert.doesNotMatch(res.text, /leaflet/);
  assert.match(res.text, /Recent inquiries/);
  assert.match(res.text, /My follow-ups/);
  assert.match(res.text, /Verified impact/);
  assert.match(res.text, /Backups/);

  // 5-row bound: newest 5 inquiries appear, oldest (6th) does not
  const newestFive = createdInquiryIds.slice(0, 5);
  const oldestOne = createdInquiryIds[5];
  for (const id of newestFive) {
    assert.match(res.text, new RegExp(`/admin/crm/${id}\\b`));
  }
  assert.doesNotMatch(res.text, new RegExp(`/admin/crm/${oldestOne}\\b`));

  // Restricted financial field must not leak into dashboard HTML
  assert.doesNotMatch(res.text, /\$25,000\+/);
});

test('Field-reviewer without CRM sees Work overview and Entries awaiting review, not CRM widgets', async () => {
  const res = await reviewer.client.get('/admin');
  assert.equal(res.status, 200);

  assert.match(res.text, /Work overview/);
  assert.match(res.text, /Entries awaiting review/);
  assert.doesNotMatch(res.text, /All inquiry statuses/);
  assert.doesNotMatch(res.text, /Recent inquiries/);
  assert.doesNotMatch(res.text, /id="followups-h"/); // the widget; the help banner names it for everyone
  assert.doesNotMatch(res.text, new RegExp(`/admin/crm/${createdInquiryIds[0]}\\b`));
});

test('CMS-only role sees Work overview and Quick links, not CRM or review queues', async () => {
  const res = await contentAdmin.client.get('/admin');
  assert.equal(res.status, 200);

  assert.match(res.text, /Work overview/);
  assert.match(res.text, /Quick links/);
  assert.doesNotMatch(res.text, /All inquiry statuses/);
  assert.doesNotMatch(res.text, /Recent inquiries/);
  assert.doesNotMatch(res.text, /Entries awaiting review/);
  assert.doesNotMatch(res.text, /id="followups-h"/); // the widget; the help banner names it for everyone
});

test('admin-map.js (plain SVG, no Leaflet) only loads on /admin dashboard, not on other admin pages', async () => {
  const crmRes = await master.client.get('/admin/crm');
  assert.equal(crmRes.status, 200);
  assert.doesNotMatch(crmRes.text, /\/js\/admin-map\.js/);
  assert.doesNotMatch(crmRes.text, /leaflet\.js/);
});
