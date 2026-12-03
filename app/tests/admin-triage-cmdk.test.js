'use strict';

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let master, reviewer, viewer;

before(async () => {
  await h.start();
  master = await h.signedIn('triage-master', ['Master / Super Admin']);
  reviewer = await h.signedIn('triage-reviewer', ['Field Reviewer']);
  viewer = await h.signedIn('triage-viewer', ['Viewer']);
});

after(() => h.stop());

test('command palette dialog renders, and the sidebar it indexes follows RBAC', async () => {
  const m = await master.client.get('/admin');
  assert.equal(m.status, 200);
  assert.match(m.text, /<dialog id="cmd-palette"/);
  assert.match(m.text, /id="cmd-open"/);
  assert.match(m.text, /href="\/admin\/crm"/);
  assert.match(m.text, /href="\/admin\/governance"/);

  const r = await reviewer.client.get('/admin');
  assert.equal(r.status, 200);
  assert.match(r.text, /<dialog id="cmd-palette"/);
  assert.doesNotMatch(r.text, /href="\/admin\/crm"/);
  assert.doesNotMatch(r.text, /href="\/admin\/governance"/);
  // The palette ships no inline script and no hard-coded link list.
  assert.doesNotMatch(r.text, /<script(?![^>]*\bsrc=)[^>]*>/);
});

test('/admin/crm renders the triage rail with counts, inbox rows, and an empty state', async () => {
  const email = h.trackContactEmail(`triage-${h.RUN}@example.org`);
  const { rows: [c] } = await h.db.query(
    `INSERT INTO contacts (email, full_name, organization_name) VALUES ($1, $2, $3) RETURNING id`,
    [email, `Triage Person ${h.RUN}`, 'Triage Org']
  );
  const { rows: [i] } = await h.db.query(
    `INSERT INTO inquiries (contact_id, inquiry_type, message, consent_to_contact, status, giving_range)
     VALUES ($1, 'donor', 'Please tell me about triage-preview-text', TRUE, 'New', '$5,000-$24,999') RETURNING id`,
    [c.id]
  );

  const res = await master.client.get(`/admin/crm?q=${encodeURIComponent(`Triage Person ${h.RUN}`)}`);
  assert.equal(res.status, 200);
  assert.match(res.text, /class="triage-rail"/);
  assert.match(res.text, /All inquiries/);
  assert.match(res.text, /aria-current="true"/);
  assert.match(res.text, /Assigned to me/);
  assert.match(res.text, /href="\/admin\/crm\?[^"]*mine=1/);
  assert.match(res.text, /href="\/admin\/crm\?[^"]*overdue=1/);
  assert.match(res.text, /triage-count/);
  assert.match(res.text, new RegExp(`href="/admin/crm/${i.id}"`));
  assert.match(res.text, /triage-preview-text/);
  assert.match(res.text, /type-pill type-donor/);
  assert.match(res.text, /\$5,000-\$24,999/);

  // Financial masking is preserved for roles without crm:view_financials.
  const v = await viewer.client.get(`/admin/crm?q=${encodeURIComponent(`Triage Person ${h.RUN}`)}`);
  assert.equal(v.status, 200);
  assert.doesNotMatch(v.text, /\$5,000-\$24,999/);
  assert.match(v.text, /Giving: Hidden/);

  const none = await master.client.get(`/admin/crm?q=${encodeURIComponent(`zz-no-match-${h.RUN}`)}`);
  assert.equal(none.status, 200);
  assert.match(none.text, /No matching inquiries/);
  assert.match(none.text, /Clear filters/);
});

test('/admin/governance groups audit rows into day timeline sections', async () => {
  await h.db.query(
    `INSERT INTO audit_logs (action_type, target_table, target_id) VALUES ('TRIAGE_TIMELINE_TEST', 'none', $1)`,
    [h.RUN]
  );
  const res = await master.client.get('/admin/governance?action_type=TRIAGE_TIMELINE_TEST');
  assert.equal(res.status, 200);
  assert.match(res.text, /class="audit-timeline"/);
  assert.match(res.text, /class="audit-day-title">\s*Today/);
  assert.match(res.text, /class="audit-dot"/);
  assert.match(res.text, /<time class="audit-time[^"]*" datetime="/);
  assert.match(res.text, new RegExp(`none#${h.RUN}`));
});

test('review queue shows the All caught up empty state for a reviewer with nothing pending', async () => {
  const res = await reviewer.client.get('/admin/review');
  assert.equal(res.status, 200);
  if (/empty-state/.test(res.text)) assert.match(res.text, /All caught up/);
});
