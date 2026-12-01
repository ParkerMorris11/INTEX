'use strict';

/**
 * Public inquiry form: the official draft fields (country/state, organization
 * + role, support types, newsletter opt-in) reach the CRM, and consent rules
 * hold. Posted as a real browser form (urlencoded, repeated checkboxes).
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

before(() => h.start());
after(() => h.stop());

const email = (label) => `form-${h.RUN}-${label}@example.org`;

/** Post like a browser: load the form first, then send its CSRF token. */
async function submit(c, ip, fields) {
  const page = await c.get('/contact');
  return c.request('POST', '/api/inquiries', { ip, form: { _csrf: h.csrfFromHtml(page.text), ...fields } });
}

async function formPage(c, path) {
  const page = await c.get(path);
  assert.equal(page.status, 200, `GET ${path}`);
  return page;
}

test('every public form shows the new fields, with labels, and newsletter starts unticked', async () => {
  const c = h.client();
  for (const path of ['/contact', '/get-involved/donor', '/get-involved/university']) {
    const { text } = await formPage(c, path);
    for (const id of ['country_state', 'organization_role']) {
      assert.match(text, new RegExp(`<label for="${id}"`), `${path}: ${id} has a label`);
    }
    assert.match(text, /id="country_state"[^>]*required/, `${path}: country is required`);
    assert.match(text, /name="support_types" value="one_time_gift"/, `${path}: support types listed`);
    assert.match(text, /<legend>How would you like to help\?/);
    assert.match(text, /name="newsletter_opt_in" value="on">/, `${path}: newsletter box not pre-ticked`);
    assert.match(text, /name="consent_to_contact" value="on" required/);
  }
  const donor = (await formPage(c, '/get-involved/donor')).text;
  assert.match(donor, /value="one_time_gift" checked/, 'the donor path pre-ticks a sensible support type');
});

test('a full form post saves country, role, support types and the newsletter opt-in', async () => {
  const c = h.client();
  const addr = email('full');
  h.trackContactEmail(addr);
  const res = await submit(c, '10.210.0.1', {
      full_name: 'TEST Form Person',
      email: addr,
      organization: 'TEST Foundation',
      organization_role: 'Program officer',
      country_state: 'Utah, USA',
      inquiry_type: 'funder',
      support_types: ['grant_funding', 'mentoring', 'not a key!'],
      newsletter_opt_in: 'on',
      message: 'TEST: we fund clean water projects.',
      consent_to_contact: 'on',
      source_page: '/get-involved/funder',
  });
  assert.equal(res.status, 303, res.text);

  const { rows } = await h.db.query(
    `SELECT c.organization_name, c.organization_role, c.country_state, c.newsletter_opt_in, i.id AS inquiry_id,
            i.consent_to_contact,
            ARRAY(SELECT st.support_key FROM inquiry_support_types ist JOIN support_types st ON st.id = ist.support_type_id
                   WHERE ist.inquiry_id = i.id ORDER BY st.support_key) AS support
       FROM contacts c JOIN inquiries i ON i.contact_id = c.id WHERE c.email = $1`,
    [addr]
  );
  assert.equal(rows.length, 1);
  const r = rows[0];
  assert.equal(r.organization_name, 'TEST Foundation');
  assert.equal(r.organization_role, 'Program officer');
  assert.equal(r.country_state, 'Utah, USA');
  assert.equal(r.newsletter_opt_in, true);
  assert.equal(r.consent_to_contact, true);
  assert.deepEqual(r.support, ['grant_funding', 'mentoring'], 'unknown keys are ignored');
});

test('newsletter is opt-in only: consent to contact alone never subscribes, and a later post never unsubscribes', async () => {
  const c = h.client();
  const addr = email('news');
  h.trackContactEmail(addr);
  const base = { full_name: 'TEST News', email: addr, message: 'TEST hello', consent_to_contact: 'on', country_state: 'Honiara, Solomon Islands' };

  assert.equal((await submit(c, '10.210.1.1', base)).status, 303);
  let { rows } = await h.db.query('SELECT newsletter_opt_in FROM contacts WHERE email = $1', [addr]);
  assert.equal(rows[0].newsletter_opt_in, false, 'consent to contact is not newsletter consent');

  await submit(c, '10.210.1.2', { ...base, newsletter_opt_in: 'on' });
  await submit(c, '10.210.1.3', base);
  ({ rows } = await h.db.query('SELECT newsletter_opt_in FROM contacts WHERE email = $1', [addr]));
  assert.equal(rows[0].newsletter_opt_in, true, 'a later post without the box keeps the earlier opt-in');
});

test('without consent nothing is saved, even with every other field filled in', async () => {
  const c = h.client();
  const addr = email('noconsent');
  h.trackContactEmail(addr);
  const res = await submit(c, '10.210.2.1', {
    full_name: 'TEST No', email: addr, message: 'TEST', country_state: 'X', newsletter_opt_in: 'on', support_types: 'in_kind',
  });
  assert.equal(res.status, 303);
  assert.match(res.location, /error=missing/);
  const { rows } = await h.db.query('SELECT 1 FROM contacts WHERE email = $1', [addr]);
  assert.equal(rows.length, 0);
});

test('staff see the new details on the CRM inquiry page', async () => {
  const c = h.client();
  const addr = email('crm');
  h.trackContactEmail(addr);
  await submit(c, '10.210.3.1', {
    full_name: 'TEST Crm', email: addr, message: 'TEST', consent_to_contact: 'on',
    country_state: 'Western Province, Solomon Islands', organization_role: 'Teacher', support_types: ['in_kind'],
  });
  const { rows } = await h.db.query('SELECT i.id FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1', [addr]);
  const { client: staff } = await h.signedIn('form-viewer', ['Viewer']);
  const page = await staff.get(`/admin/crm/${rows[0].id}`);
  assert.equal(page.status, 200);
  assert.match(page.text, /Western Province, Solomon Islands/);
  assert.match(page.text, /Teacher/);
  assert.match(page.text, /In-kind donation/);
  assert.match(page.text, /Not opted in/);
});

test('the form and privacy page describe the newsletter truthfully and list the new fields', async () => {
  const c = h.client();
  const form = await c.get('/contact');
  assert.match(form.text, /email hello@srca\.life any time to stop/);
  assert.doesNotMatch(form.text, /unsubscribe any time/);
  const privacy = await c.get('/privacy');
  for (const words of [/country and state or province/, /your role there/, /how you would like to help/, /newsletter box is optional/]) {
    assert.match(privacy.text, words);
  }
});
