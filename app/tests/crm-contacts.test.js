'use strict';
const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
let master, editor, viewer, field, caseId, otherCase, primaryId, extraId, extraEmail;
before(async () => {
  await h.start();
  master = await h.signedIn('contacts-master', ['Master / Super Admin']);
  editor = await h.signedIn('contacts-editor', ['Website & Content Admin']);
  viewer = await h.signedIn('contacts-viewer', ['Viewer']);
  field = await h.signedIn('contacts-field', ['Field Worker']);
  const email = h.trackContactEmail('contacts-' + h.RUN + '@example.org');
  const person = await h.db.query('INSERT INTO contacts(email,full_name) VALUES ($1,$2) RETURNING id', [email, 'Primary test contact']);
  primaryId = person.rows[0].id;
  const cases = await h.db.query(`INSERT INTO inquiries(contact_id,inquiry_type,message,consent_to_contact)
    VALUES ($1,'other','Synthetic test',TRUE),($1,'other','Synthetic other case',TRUE) RETURNING id`, [primaryId]);
  [caseId, otherCase] = cases.rows.map(r => r.id);
  extraEmail = h.trackContactEmail('secondary-' + h.RUN + '@example.org');
});
after(() => h.stop());
const url = () => '/admin/crm/' + caseId;
const attach = (overrides = {}) => ({
  email: extraEmail, full_name: 'Secondary test contact', relationship_label: 'Partner', ...overrides,
});
test('link, edit, unlink preserves canonical contacts and other cases; duplicate and stale requests fail', async () => {
  const post = (path, data) => master.client.postForm(path, data);
  assert.equal((await post(url() + '/contacts', attach())).status, 303);
  extraId = (await h.db.query('SELECT id FROM contacts WHERE email=$1', [extraEmail])).rows[0].id;
  assert.equal((await post('/admin/crm/' + otherCase + '/contacts', attach({ email: extraEmail.toUpperCase() }))).status, 303);
  assert.equal((await h.db.query('SELECT count(*)::int n FROM contacts WHERE email=$1', [extraEmail])).rows[0].n, 1);
  assert.equal((await post(url() + '/contacts', attach())).status, 409);
  const edit = url() + '/contacts/' + extraId;
  const originalLink = (await h.db.query('SELECT version_number,link_token FROM inquiry_contacts WHERE inquiry_id=$1 AND contact_id=$2', [caseId,extraId])).rows[0];
  assert.equal((await post(edit, { ...originalLink, relationship_label: 'Mentor' })).status, 303);
  assert.equal((await post(edit, { ...originalLink, relationship_label: 'Stale' })).status, 409);
  const row = (await h.db.query('SELECT updated_at::text stamp FROM contacts WHERE id=$1', [extraId])).rows[0];
  const details = { link_token: originalLink.link_token, full_name: 'Corrected test contact', email: extraEmail, phone: 'test', organization_name: '', updated_at: row.stamp };
  assert.equal((await post(edit + '/details', details)).status, 303);
  assert.equal((await post(edit + '/details', details)).status, 409);
  assert.match((await master.client.get('/admin/crm/' + otherCase + '/contacts')).text, /Corrected test contact/);
  assert.equal((await post(edit, { ...originalLink, version_number: 2, action: 'unlink', confirm: 'on' })).status, 303);
  assert.equal((await post(url() + '/contacts', attach())).status, 303);
  assert.equal((await post(edit, { ...originalLink, action: 'unlink', confirm: 'on' })).status, 409, 'old form cannot delete recreated link');
  const recreated = (await h.db.query('SELECT version_number,link_token FROM inquiry_contacts WHERE inquiry_id=$1 AND contact_id=$2', [caseId,extraId])).rows[0];
  assert.equal((await post(edit, { ...recreated, action: 'unlink', confirm: 'on' })).status, 303);
  assert.equal((await h.db.query('SELECT 1 FROM contacts WHERE id=$1', [extraId])).rowCount, 1);
  assert.equal((await h.db.query('SELECT 1 FROM inquiry_contacts WHERE inquiry_id=$1 AND contact_id=$2', [otherCase, extraId])).rowCount, 1);
});
test('validation and cross-case tampering do not create or change relationships', async () => {
  const primaryEmail = (await h.db.query('SELECT email FROM contacts WHERE id=$1', [primaryId])).rows[0].email;
  for (const data of [attach({ email: primaryEmail }), attach({ email: 'bad' }), attach({ relationship_label: '' })]) {
    assert.equal((await master.client.postForm(url() + '/contacts', data)).status, 400);
  }
  const before = (await h.db.query('SELECT full_name FROM contacts WHERE id=$1', [extraId])).rows[0].full_name;
  const token = (await h.db.query(`SELECT c.updated_at::text stamp,ic.link_token FROM contacts c
    JOIN inquiry_contacts ic ON ic.contact_id=c.id WHERE ic.inquiry_id=$1 AND c.id=$2`, [otherCase,extraId])).rows[0];
  assert.equal((await master.client.postForm(url() + '/contacts/' + extraId + '/details', {
    full_name: 'Tampered', email: extraEmail, updated_at: token.stamp, link_token: token.link_token,
  })).status, 409);
  assert.equal((await h.db.query('SELECT full_name FROM contacts WHERE id=$1', [extraId])).rows[0].full_name, before);
  const absentEmail = h.trackContactEmail('absent-' + h.RUN + '@example.org');
  assert.equal((await master.client.postForm('/admin/crm/2147483647/contacts', attach({ email: absentEmail }))).status, 404);
  assert.equal((await h.db.query('SELECT 1 FROM contacts WHERE email=$1', [absentEmail])).rowCount, 0);
  assert.equal((await master.client.get('/admin/crm/1bad/contacts')).status, 404);
});
test('deleting a primary inquiry keeps its person when another case links to them', async () => {
  const r = await h.db.query(`INSERT INTO inquiries(contact_id,inquiry_type,message,consent_to_contact)
    VALUES ($1,'other','Synthetic temporary case',TRUE) RETURNING id`, [extraId]);
  const token = (await h.db.query(`SELECT c.updated_at::text stamp,ic.link_token FROM contacts c
    JOIN inquiry_contacts ic ON ic.contact_id=c.id WHERE ic.inquiry_id=$1 AND c.id=$2`, [otherCase,extraId])).rows[0];
  assert.equal((await master.client.postForm('/admin/crm/' + otherCase + '/contacts/' + extraId + '/details', {
    full_name: 'New shared correction', email: extraEmail, updated_at: token.stamp, link_token: token.link_token,
  })).status, 303);
  assert.equal((await master.client.postForm('/admin/crm/' + r.rows[0].id + '/contact', {
    full_name: 'Old primary form', email: extraEmail, contact_version: token.stamp,
  })).status, 409);
  const response = await master.client.postForm('/admin/crm/' + r.rows[0].id + '/delete', { confirm: 'on' });
  assert.equal(response.status, 303);
  assert.equal((await h.db.query('SELECT 1 FROM inquiries WHERE id=$1', [r.rows[0].id])).rowCount, 0);
  assert.equal((await h.db.query('SELECT 1 FROM contacts WHERE id=$1', [extraId])).rowCount, 1);
  assert.equal((await h.db.query('SELECT 1 FROM inquiry_contacts WHERE inquiry_id=$1 AND contact_id=$2', [otherCase, extraId])).rowCount, 1);
});
test('audit failure rolls back both a new contact and its relationship', async () => {
  const email = h.trackContactEmail('rollback-' + h.RUN + '@example.org');
  await h.db.query(`CREATE FUNCTION test_crm_contact_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF NEW.action_type = 'CRM_CONTACT_LINKED' THEN RAISE EXCEPTION 'Synthetic audit failure'; END IF;
    RETURN NEW; END; $$`);
  try {
    await h.db.query('CREATE TRIGGER test_crm_contact_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION test_crm_contact_audit_failure()');
    const r = await master.client.postForm(url() + '/contacts', attach({ email }));
    assert.equal(r.status, 500);
    assert.equal((await h.db.query('SELECT 1 FROM contacts WHERE email=$1', [email])).rowCount, 0);
  } finally {
    await h.db.query('DROP TRIGGER IF EXISTS test_crm_contact_audit_failure ON audit_logs');
    await h.db.query('DROP FUNCTION test_crm_contact_audit_failure()');
  }
});
test('note corrections use ownership, financial visibility and versions without changing response time', async () => {
  assert.equal((await editor.client.postForm(url() + '/note', { note: 'Original', replied: 'on' })).status, 303);
  const r = await h.db.query('SELECT id FROM inquiry_notes WHERE inquiry_id=$1 AND author_user_id=$2 ORDER BY id DESC LIMIT 1', [caseId,editor.user.id]);
  const repliedAt = (await h.db.query('SELECT last_human_response_at FROM inquiries WHERE id=$1', [caseId])).rows[0].last_human_response_at.toISOString();
  const noteId = r.rows[0].id;
  const path = url() + '/notes/' + noteId + '/edit';
  assert.equal((await editor.client.postForm(path, { note: 'Corrected', version_number: 1 })).status, 303);
  assert.equal((await editor.client.postForm(path, { note: 'Stale', version_number: 1 })).status, 409);
  const saved = (await h.db.query('SELECT note_body,edited_at,version_number FROM inquiry_notes WHERE id=$1', [noteId])).rows[0];
  assert.equal(saved.note_body, 'Corrected'); assert.ok(saved.edited_at); assert.equal(saved.version_number, 2);
  const rev = (await h.db.query('SELECT version_number,previous_body,edited_by FROM inquiry_note_revisions WHERE note_id=$1', [noteId])).rows;
  assert.equal(rev.length, 1);
  assert.equal(rev[0].version_number, 1);
  assert.equal(rev[0].previous_body, 'Original');
  assert.equal(rev[0].edited_by, editor.user.id);
  assert.equal((await h.db.query('SELECT last_human_response_at FROM inquiries WHERE id=$1', [caseId])).rows[0].last_human_response_at.toISOString(), repliedAt);
  assert.equal((await editor.client.postForm(url() + '/notes/' + noteId + '/delete', { confirm: 'on', version_number: 1 })).status, 409);
  const financial = await h.db.query(`INSERT INTO inquiry_notes(inquiry_id,author_user_id,note_body,is_financial)
    VALUES ($1,$2,'Restricted test note',TRUE) RETURNING id`, [caseId, master.user.id]);
  const secretPath = url() + '/notes/' + financial.rows[0].id + '/edit';
  assert.equal((await editor.client.get(secretPath)).status, 403);
  assert.equal((await editor.client.postForm(secretPath, { note: 'Tampered', version_number: 1 })).status, 403);
  assert.doesNotMatch((await editor.client.get(url())).text, /Restricted test note/);
  assert.equal((await master.client.get('/admin/crm/' + otherCase + '/notes/' + noteId + '/edit')).status, 404);
});
test('all new routes respect viewer, field-only, CSRF and role preview restrictions', async () => {
  const paths = [url() + '/contacts', url() + '/contacts/' + extraId,
    url() + '/contacts/' + extraId + '/details', url() + '/notes/1/edit'];
  for (const c of [viewer.client, field.client]) for (const path of paths) {
    assert.equal((await c.postForm(path, attach())).status, 403);
  }
  const viewerPage = await viewer.client.get(url() + '/contacts');
  assert.equal(viewerPage.status, 200);
  assert.doesNotMatch(viewerPage.text, /Attach a contact|Save relationship|Edit shared contact details/);
  assert.equal((await field.client.get(url() + '/contacts')).status, 403);
  assert.equal((await h.client().get(url() + '/contacts')).status, 302);
  assert.equal((await master.client.request('POST', url() + '/contacts', { form: attach() })).status, 403);
  const sid = master.client.sessionId();
  await h.db.query(`UPDATE session SET sess = sess::jsonb || jsonb_build_object('previewRoleId',$2::int) WHERE sid=$1`, [sid, await h.roleId('Website & Content Admin')]);
  assert.equal((await master.client.postForm(url() + '/contacts', attach())).status, 403);
  await h.db.query(`UPDATE session SET sess = sess::jsonb - 'previewRoleId' WHERE sid=$1`, [sid]);
});
test('owner updates accept only eligible active staff and only explicit blank unassigns', async () => {
  const ownerPath = url() + '/owner';
  const crmStaff = require('../src/services/crmStaff');
  const eligibleIds = (await crmStaff.owners(h.db)).map(r => r.id);
  assert.ok(eligibleIds.includes(master.user.id));
  assert.ok(eligibleIds.includes(editor.user.id));
  assert.ok(!eligibleIds.includes(viewer.user.id), 'read-only Viewer must not appear in eligible staff');
  assert.ok(!eligibleIds.includes(field.user.id));
  for (const bad of ['1x', ' ', undefined, String(field.user.id), String(viewer.user.id)]) {
    assert.equal((await master.client.postForm(ownerPath, { owner_user_id: bad, expected_owner_id: '' })).status, 400);
  }
  assert.equal((await master.client.postForm(ownerPath, { owner_user_id: editor.user.id, expected_owner_id: '' })).status, 303);
  assert.equal((await master.client.postForm(ownerPath, { owner_user_id: '', expected_owner_id: '' })).status, 409);
  const count = await h.auditCount('TRIAGE_OVERRIDE', { targetId: caseId });
  assert.equal((await master.client.postForm(ownerPath, { owner_user_id: editor.user.id, expected_owner_id: editor.user.id })).status, 303);
  assert.equal(await h.auditCount('TRIAGE_OVERRIDE', { targetId: caseId }), count);
  assert.equal((await master.client.postForm(ownerPath, { owner_user_id: '', expected_owner_id: editor.user.id })).status, 303);
});
