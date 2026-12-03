'use strict';

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let master, viewer;

before(async () => {
  await h.start();
  master = await h.signedIn('shell-master', ['Master / Super Admin']);
  viewer = await h.signedIn('shell-viewer', ['Viewer']);
});

after(() => h.stop());

test('header shows the bell with a count, the settings gear and the profile menu for a Master Admin', async () => {
  const email = h.trackContactEmail(`shell-${h.RUN}@example.org`);
  const { rows: [c] } = await h.db.query(
    `INSERT INTO contacts (email, full_name) VALUES ($1, 'Shell Person') RETURNING id`, [email]);
  await h.db.query(
    `INSERT INTO inquiries (contact_id, inquiry_type, message, consent_to_contact, status)
     VALUES ($1, 'donor', 'shell test', TRUE, 'New')`, [c.id]);

  const res = await master.client.get('/admin');
  assert.equal(res.status, 200);
  assert.match(res.text, /class="toolbar-bell"/);
  assert.match(res.text, /class="toolbar-badge"/);
  assert.match(res.text, /href="\/admin\/crm"[^>]*>\s*<span class="toolbar-menu-text">Open inquir/);
  assert.match(res.text, /aria-label="Settings"/);
  assert.match(res.text, /View public site/);
  assert.match(res.text, /id="admin-help-open"/);
  // No theme switch, and no inline script (strict CSP).
  assert.doesNotMatch(res.text, /Theme/);
  assert.doesNotMatch(res.text, /<script(?![^>]*\bsrc=)[^>]*>/);
});

test('sidebar groups Sync conflicts under Field results and is a flat list with no collapsible groups', async () => {
  const res = await master.client.get('/admin');
  assert.match(res.text, /Field results[\s\S]*?href="\/admin\/conflicts"[\s\S]*?Website/);
  assert.doesNotMatch(res.text, /<details class="nav-group/);
});

test('a Viewer sees no settings gear and no bell rows for pages they cannot open', async () => {
  const res = await viewer.client.get('/admin');
  assert.equal(res.status, 200);
  assert.doesNotMatch(res.text, /aria-label="Settings"/);
  assert.doesNotMatch(res.text, /href="\/admin\/conflicts"/);
});
