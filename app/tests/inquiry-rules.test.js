'use strict';

/**
 * Conditional inquiry & field consent rules — end-to-end HTTP + DB checks.
 *
 * Covers:
 *   a) Consent required on public inquiries (HTML form, JSON API, and Postgres
 *      CHECK + NOT NULL without default via migration 010).
 *   b) Organization required for institutional types (funder, university,
 *      business) and optional for individual types (donor, volunteer_mentor,
 *      other), plus HTML `required` attributes on Get Involved paths.
 *   c) `giving_range` only allowed for donor and funder inquiries, and omitted
 *      from the business Get Involved form.
 *   d) `university_program` only allowed for university inquiries.
 *   e) Field entry consent required for person photos AND community story
 *      entries (POST create and PUT edit / type switch).
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let anon;
let worker;
let project;

// Unique IP per POST to /api/inquiries so the 5/10min per-IP limiter never trips.
let ipSeq = 0;
function nextIp() {
  ipSeq += 1;
  const third = Math.floor(ipSeq / 250);
  const fourth = (ipSeq % 250) + 1;
  return `10.215.${third}.${fourth}`;
}

// Tracked unique contact email per test case.
function trackedEmail(label) {
  return h.trackContactEmail(`rules-${h.RUN}-${label}@example.org`);
}

// Minimal 1x1 JPEG for multipart photo upload tests.
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64'
);

before(async () => {
  await h.start();
  anon = h.client();
  worker = await h.signedIn('fw-rules', ['Field Worker'], { entry: 'field' });
  project = await h.projectId('wash-stations');
});

after(() => h.stop());

/** Load an HTML form page, pull its CSRF token, and POST urlencoded like a browser. */
async function submitForm(c, fields, sourcePath = '/contact') {
  const page = await c.get(sourcePath);
  assert.equal(page.status, 200, `GET ${sourcePath}`);
  return c.request('POST', '/api/inquiries', {
    ip: nextIp(),
    form: {
      _csrf: h.csrfFromHtml(page.text),
      source_page: sourcePath,
      country_state: 'Utah, USA',
      ...fields,
    },
  });
}

/** Count contacts + inquiries stored for a given email. */
async function countsForEmail(addr) {
  const { rows } = await h.db.query(
    `SELECT
       (SELECT COUNT(*)::int FROM contacts WHERE email = $1) AS contacts,
       (SELECT COUNT(*)::int FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1) AS inquiries`,
    [addr.toLowerCase()]
  );
  return rows[0];
}

/** Upload a photo to a field entry via direct multipart upload. */
async function uploadPhoto(entryId, consent) {
  const photoUuid = h.uuid();
  const form = new FormData();
  form.append('photo_uuid', photoUuid);
  form.append('content_type', 'image/jpeg');
  form.append('width', '1');
  form.append('height', '1');
  form.append('caption', 'TEST rule photo');
  if (consent !== undefined) {
    form.append('consent', JSON.stringify(consent));
  }
  form.append('photo', new Blob([JPEG], { type: 'image/jpeg' }), 'photo.jpg');

  const res = await worker.client.request('POST', `/api/field/entries/${entryId}/photos`, {
    body: form,
    headers: { 'x-csrf-token': worker.client.csrfToken, accept: 'application/json' },
  });
  return { res, photoUuid };
}

// ===========================================================================
// (a) Consent required (HTTP + DB)
// ===========================================================================

test('consent required (HTTP): HTML and JSON reject missing/false consent and accept explicit consent', async () => {
  const c = h.client();

  // HTML form POST without consent_to_contact -> 303 ?error=missing + role="alert", nothing saved.
  const htmlNoConsent = trackedEmail('html-no-consent');
  const rHtmlMiss = await submitForm(c, {
    full_name: 'TEST No Consent HTML',
    email: htmlNoConsent,
    inquiry_type: 'other',
    message: 'TEST missing consent via HTML form',
  });
  assert.equal(rHtmlMiss.status, 303);
  assert.match(rHtmlMiss.location, /\/contact\?error=missing$/);

  const follow = await c.get(rHtmlMiss.location);
  assert.equal(follow.status, 200);
  assert.match(follow.text, /<p[^>]*role="alert"[^>]*>[^<]*contact me/i);
  assert.deepEqual(await countsForEmail(htmlNoConsent), { contacts: 0, inquiries: 0 });

  // JSON POST omitting consent_to_contact -> 400, nothing saved.
  const jsonOmit = trackedEmail('json-omit-consent');
  const rJsonOmit = await anon.postJson('/api/inquiries', {
    full_name: 'TEST Omit Consent JSON',
    email: jsonOmit,
    inquiry_type: 'other',
    message: 'TEST missing consent via JSON',
  }, { ip: nextIp() });
  assert.equal(rJsonOmit.status, 400);
  assert.equal(rJsonOmit.json().error, 'missing_fields');
  assert.deepEqual(await countsForEmail(jsonOmit), { contacts: 0, inquiries: 0 });

  // JSON POST with consent_to_contact: false -> 400, nothing saved.
  const jsonFalse = trackedEmail('json-false-consent');
  const rJsonFalse = await anon.postJson('/api/inquiries', {
    full_name: 'TEST False Consent JSON',
    email: jsonFalse,
    inquiry_type: 'other',
    message: 'TEST false consent via JSON',
    consent_to_contact: false,
  }, { ip: nextIp() });
  assert.equal(rJsonFalse.status, 400);
  assert.equal(rJsonFalse.json().error, 'missing_fields');
  assert.deepEqual(await countsForEmail(jsonFalse), { contacts: 0, inquiries: 0 });

  // HTML form POST WITH consent_to_contact: 'on' -> 303 + stored with consent_to_contact = true.
  const htmlOk = trackedEmail('html-ok-consent');
  const rHtmlOk = await submitForm(c, {
    full_name: 'TEST HTML Consent OK',
    email: htmlOk,
    inquiry_type: 'other',
    message: 'TEST valid HTML consent',
    consent_to_contact: 'on',
  });
  assert.equal(rHtmlOk.status, 303, rHtmlOk.text);
  assert.equal(rHtmlOk.location, '/contact?thanks=1');

  const htmlRows = await h.db.query(
    'SELECT i.consent_to_contact FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1',
    [htmlOk]
  );
  assert.equal(htmlRows.rows.length, 1);
  assert.equal(htmlRows.rows[0].consent_to_contact, true);

  // JSON POST WITH consent_to_contact: true -> 201 + stored with consent_to_contact = true.
  const jsonOk = trackedEmail('json-ok-consent');
  const rJsonOk = await anon.postJson('/api/inquiries', {
    full_name: 'TEST JSON Consent OK',
    email: jsonOk,
    country_state: 'Utah, USA',
    inquiry_type: 'other',
    message: 'TEST valid JSON consent',
    consent_to_contact: true,
  }, { ip: nextIp() });
  assert.equal(rJsonOk.status, 201, rJsonOk.text);
  assert.equal(rJsonOk.json().ok, true);

  const jsonRows = await h.db.query(
    'SELECT i.consent_to_contact FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1',
    [jsonOk]
  );
  assert.equal(jsonRows.rows.length, 1);
  assert.equal(jsonRows.rows[0].consent_to_contact, true);
});

test('consent required (DB): Postgres rejects FALSE (23514) and omitted consent (23502) and schema metadata matches', async () => {
  const addr = trackedEmail('db-consent');
  const { rows: contactRows } = await h.db.query(
    'INSERT INTO contacts (email, full_name) VALUES ($1, $2) RETURNING id',
    [addr, 'TEST DB Consent Contact']
  );
  const contactId = contactRows[0].id;

  // 1. Direct INSERT with consent_to_contact = FALSE rejects with 23514 (inquiries_consent_required).
  await assert.rejects(
    () => h.db.query(
      `INSERT INTO inquiries (contact_id, inquiry_type, message, consent_to_contact)
       VALUES ($1, 'other', 'TEST db false consent', FALSE)`,
      [contactId]
    ),
    (err) => {
      assert.equal(err.code, '23514', `expected 23514 CHECK violation, got ${err.code}: ${err.message}`);
      assert.equal(err.constraint, 'inquiries_consent_required');
      return true;
    }
  );

  // 2. Direct INSERT omitting consent_to_contact rejects with 23502 (NOT NULL; DEFAULT TRUE dropped).
  await assert.rejects(
    () => h.db.query(
      `INSERT INTO inquiries (contact_id, inquiry_type, message)
       VALUES ($1, 'other', 'TEST db omitted consent')`,
      [contactId]
    ),
    (err) => {
      assert.equal(err.code, '23502', `expected 23502 NOT NULL violation, got ${err.code}: ${err.message}`);
      return true;
    }
  );

  // 3. pg_constraint confirms inquiries_consent_required exists and is validated.
  const { rows: constraints } = await h.db.query(
    `SELECT conname, convalidated
       FROM pg_constraint
      WHERE conrelid = 'inquiries'::regclass
        AND conname = 'inquiries_consent_required'`
  );
  assert.equal(constraints.length, 1, 'inquiries_consent_required constraint exists');
  assert.equal(constraints[0].convalidated, true, 'inquiries_consent_required is validated');

  // 4. information_schema.columns confirms no default and NOT NULL.
  const { rows: cols } = await h.db.query(
    `SELECT column_default, is_nullable
       FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'inquiries'
        AND column_name = 'consent_to_contact'`
  );
  assert.equal(cols.length, 1);
  assert.equal(cols[0].column_default, null, 'consent_to_contact has no default');
  assert.equal(cols[0].is_nullable, 'NO', 'consent_to_contact is NOT NULL');

  const { rows: stored } = await h.db.query('SELECT COUNT(*)::int AS n FROM inquiries WHERE contact_id = $1', [contactId]);
  assert.equal(stored[0].n, 0);
});

// ===========================================================================
// (b) Organization required unless individual
// ===========================================================================

test('organization required for funder, university, business (JSON + HTML) and optional for individuals', async () => {
  const c = h.client();
  const institutionalTypes = ['funder', 'university', 'business'];
  const individualTypes = ['donor', 'volunteer_mentor', 'other'];

  // Institutional types WITHOUT organization -> rejected (JSON 400 + HTML 303 ?error=organization + alert).
  for (const type of institutionalTypes) {
    const addrJson = trackedEmail(`org-miss-json-${type}`);
    const rJson = await anon.postJson('/api/inquiries', {
      full_name: `TEST Missing Org ${type}`,
      email: addrJson,
      country_state: 'Utah, USA',
      inquiry_type: type,
      message: `TEST ${type} without org`,
      consent_to_contact: true,
    }, { ip: nextIp() });
    assert.equal(rJson.status, 400, `JSON ${type} without org`);
    assert.equal(rJson.json().error, 'organization_required');
    assert.deepEqual(await countsForEmail(addrJson), { contacts: 0, inquiries: 0 });

    const addrHtml = trackedEmail(`org-miss-html-${type}`);
    const rHtml = await submitForm(c, {
      full_name: `TEST Missing Org HTML ${type}`,
      email: addrHtml,
      inquiry_type: type,
      message: `TEST ${type} without org via HTML`,
      consent_to_contact: 'on',
    });
    assert.equal(rHtml.status, 303, `HTML ${type} without org`);
    assert.match(rHtml.location, /error=organization/);
    const follow = await c.get(rHtml.location);
    assert.equal(follow.status, 200);
    assert.match(follow.text, /<p[^>]*role="alert"[^>]*>[^<]*organization or school name/i);
    assert.deepEqual(await countsForEmail(addrHtml), { contacts: 0, inquiries: 0 });
  }

  // Institutional types WITH organization -> accepted (JSON 201 + HTML 303) and organization_name saved.
  for (const type of institutionalTypes) {
    const orgName = `TEST ${type} Org`;
    const addrJson = trackedEmail(`org-ok-json-${type}`);
    const rJson = await anon.postJson('/api/inquiries', {
      full_name: `TEST Valid Org ${type}`,
      email: addrJson,
      country_state: 'Utah, USA',
      inquiry_type: type,
      organization: orgName,
      message: `TEST ${type} with org`,
      consent_to_contact: true,
    }, { ip: nextIp() });
    assert.equal(rJson.status, 201, `JSON ${type} with org: ${rJson.text}`);

    const { rows: jRows } = await h.db.query(
      'SELECT c.organization_name, i.inquiry_type FROM contacts c JOIN inquiries i ON i.contact_id = c.id WHERE c.email = $1',
      [addrJson]
    );
    assert.equal(jRows.length, 1);
    assert.equal(jRows[0].organization_name, orgName);
    assert.equal(jRows[0].inquiry_type, type);

    const addrHtml = trackedEmail(`org-ok-html-${type}`);
    const rHtml = await submitForm(c, {
      full_name: `TEST Valid Org HTML ${type}`,
      email: addrHtml,
      inquiry_type: type,
      organization: `${orgName} HTML`,
      message: `TEST ${type} with org via HTML`,
      consent_to_contact: 'on',
    });
    assert.equal(rHtml.status, 303, `HTML ${type} with org: ${rHtml.text}`);
    assert.equal(rHtml.location, '/contact?thanks=1');

    const { rows: hRows } = await h.db.query(
      'SELECT c.organization_name FROM contacts c JOIN inquiries i ON i.contact_id = c.id WHERE c.email = $1',
      [addrHtml]
    );
    assert.equal(hRows.length, 1);
    assert.equal(hRows[0].organization_name, `${orgName} HTML`);
  }

  // Individual types WITHOUT organization -> accepted (201) with organization_name IS NULL.
  for (const type of individualTypes) {
    const addr = trackedEmail(`ind-no-org-${type}`);
    const res = await anon.postJson('/api/inquiries', {
      full_name: `TEST Individual ${type}`,
      email: addr,
      country_state: 'Utah, USA',
      inquiry_type: type,
      message: `TEST individual ${type} without org`,
      consent_to_contact: true,
    }, { ip: nextIp() });
    assert.equal(res.status, 201, `individual ${type}: ${res.text}`);

    const { rows } = await h.db.query(
      'SELECT c.organization_name, i.inquiry_type FROM contacts c JOIN inquiries i ON i.contact_id = c.id WHERE c.email = $1',
      [addr]
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].organization_name, null);
    assert.equal(rows[0].inquiry_type, type);
  }
});

test('Get Involved forms mark organization required on university & business, not on donor', async () => {
  for (const path of ['/get-involved/university', '/get-involved/business']) {
    const page = await anon.get(path);
    assert.equal(page.status, 200, `GET ${path}`);
    const m = page.text.match(/<input[^>]*id="organization"[^>]*>/);
    assert.ok(m, `${path} renders id="organization"`);
    assert.match(m[0], /\brequired\b/, `${path} marks organization required`);
  }

  const donorPage = await anon.get('/get-involved/donor');
  assert.equal(donorPage.status, 200, 'GET /get-involved/donor');
  const donorInput = donorPage.text.match(/<input[^>]*id="organization"[^>]*>/);
  assert.ok(donorInput, '/get-involved/donor renders id="organization"');
  assert.doesNotMatch(donorInput[0], /\brequired\b/, '/get-involved/donor does not mark organization required');
});

// ===========================================================================
// (c) giving_range only for donor / funder
// ===========================================================================

test('giving_range is stored for donor and funder, rejected for all other types, and hidden on business form', async () => {
  const c = h.client();
  const sampleRange = '$1,000 - $4,999';

  // Allowed: donor and funder.
  for (const type of ['donor', 'funder']) {
    const addr = trackedEmail(`giving-ok-${type}`);
    const payload = {
      full_name: `TEST Giving ${type}`,
      email: addr,
      country_state: 'Utah, USA',
      inquiry_type: type,
      giving_range: sampleRange,
      message: `TEST ${type} with giving range`,
      consent_to_contact: true,
    };
    if (type === 'funder') payload.organization = 'TEST Funder Foundation';

    const res = await anon.postJson('/api/inquiries', payload, { ip: nextIp() });
    assert.equal(res.status, 201, `${type} with giving_range: ${res.text}`);

    const { rows } = await h.db.query(
      'SELECT i.giving_range FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1',
      [addr]
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].giving_range, sampleRange);
  }

  // Disallowed: university, business, volunteer_mentor, other.
  const disallowedTypes = ['university', 'business', 'volunteer_mentor', 'other'];
  for (const type of disallowedTypes) {
    const extraOrg = ['university', 'business'].includes(type) ? { organization: 'TEST Non-Donor Org' } : {};

    const addrJson = trackedEmail(`giving-bad-json-${type}`);
    const rJson = await anon.postJson('/api/inquiries', {
      full_name: `TEST Bad Giving JSON ${type}`,
      email: addrJson,
      country_state: 'Utah, USA',
      inquiry_type: type,
      giving_range: sampleRange,
      message: `TEST ${type} with giving range`,
      consent_to_contact: true,
      ...extraOrg,
    }, { ip: nextIp() });
    assert.equal(rJson.status, 400, `JSON ${type} with giving_range`);
    assert.equal(rJson.json().error, 'giving_range_not_allowed');
    assert.deepEqual(await countsForEmail(addrJson), { contacts: 0, inquiries: 0 });

    const addrHtml = trackedEmail(`giving-bad-html-${type}`);
    const rHtml = await submitForm(c, {
      full_name: `TEST Bad Giving HTML ${type}`,
      email: addrHtml,
      inquiry_type: type,
      giving_range: sampleRange,
      message: `TEST ${type} with giving range via HTML`,
      consent_to_contact: 'on',
      ...extraOrg,
    });
    assert.equal(rHtml.status, 303, `HTML ${type} with giving_range`);
    assert.match(rHtml.location, /error=giving_range/);
    const follow = await c.get(rHtml.location);
    assert.equal(follow.status, 200);
    assert.match(follow.text, /<p[^>]*role="alert"[^>]*>[^<]*Giving range is only accepted/i);
    assert.deepEqual(await countsForEmail(addrHtml), { contacts: 0, inquiries: 0 });
  }

  // /get-involved/business does not render name="giving_range".
  const bizPage = await anon.get('/get-involved/business');
  assert.equal(bizPage.status, 200);
  assert.doesNotMatch(bizPage.text, /name="giving_range"/);
});

// ===========================================================================
// (d) university_program only for university
// ===========================================================================

test('university_program is stored for university and rejected for all other inquiry types', async () => {
  const c = h.client();
  const sampleProgram = 'Global Health Engineering Capstone';

  // Allowed: university with organization + university_program (JSON and HTML).
  const uniJsonEmail = trackedEmail('uniprog-ok-json');
  const rUniJson = await anon.postJson('/api/inquiries', {
    full_name: 'TEST University JSON',
    email: uniJsonEmail,
    country_state: 'Utah, USA',
    inquiry_type: 'university',
    organization: 'TEST State University',
    university_program: sampleProgram,
    message: 'TEST university inquiry with program',
    consent_to_contact: true,
  }, { ip: nextIp() });
  assert.equal(rUniJson.status, 201, rUniJson.text);

  const { rows: uniRows } = await h.db.query(
    'SELECT i.university_program, c.organization_name FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1',
    [uniJsonEmail]
  );
  assert.equal(uniRows.length, 1);
  assert.equal(uniRows[0].university_program, sampleProgram);
  assert.equal(uniRows[0].organization_name, 'TEST State University');

  const uniHtmlEmail = trackedEmail('uniprog-ok-html');
  const rUniHtml = await submitForm(c, {
    full_name: 'TEST University HTML',
    email: uniHtmlEmail,
    inquiry_type: 'university',
    organization: 'TEST College',
    university_program: 'Water Systems Lab',
    message: 'TEST university inquiry via HTML',
    consent_to_contact: 'on',
  }, '/get-involved/university');
  assert.equal(rUniHtml.status, 303, rUniHtml.text);
  assert.equal(rUniHtml.location, '/contact?thanks=1');

  const { rows: uniHtmlRows } = await h.db.query(
    'SELECT i.university_program FROM inquiries i JOIN contacts c ON c.id = i.contact_id WHERE c.email = $1',
    [uniHtmlEmail]
  );
  assert.equal(uniHtmlRows.length, 1);
  assert.equal(uniHtmlRows[0].university_program, 'Water Systems Lab');

  // Disallowed: donor, funder, business, volunteer_mentor, other.
  const disallowedTypes = ['donor', 'funder', 'business', 'volunteer_mentor', 'other'];
  for (const type of disallowedTypes) {
    const extraOrg = ['funder', 'business'].includes(type) ? { organization: 'TEST Org' } : {};

    const addrJson = trackedEmail(`uniprog-bad-json-${type}`);
    const rJson = await anon.postJson('/api/inquiries', {
      full_name: `TEST Bad UniProg JSON ${type}`,
      email: addrJson,
      country_state: 'Utah, USA',
      inquiry_type: type,
      university_program: sampleProgram,
      message: `TEST ${type} with university_program`,
      consent_to_contact: true,
      ...extraOrg,
    }, { ip: nextIp() });
    assert.equal(rJson.status, 400, `JSON ${type} with university_program`);
    assert.equal(rJson.json().error, 'university_program_not_allowed');
    assert.deepEqual(await countsForEmail(addrJson), { contacts: 0, inquiries: 0 });

    const addrHtml = trackedEmail(`uniprog-bad-html-${type}`);
    const rHtml = await submitForm(c, {
      full_name: `TEST Bad UniProg HTML ${type}`,
      email: addrHtml,
      inquiry_type: type,
      university_program: sampleProgram,
      message: `TEST ${type} with university_program via HTML`,
      consent_to_contact: 'on',
      ...extraOrg,
    });
    assert.equal(rHtml.status, 303, `HTML ${type} with university_program`);
    assert.match(rHtml.location, /error=university_program/);
    const follow = await c.get(rHtml.location);
    assert.equal(follow.status, 200);
    assert.match(follow.text, /<p[^>]*role="alert"[^>]*>[^<]*University program is only accepted/i);
    assert.deepEqual(await countsForEmail(addrHtml), { contacts: 0, inquiries: 0 });
  }
});

// ===========================================================================
// (e) Field entries consent for person photos AND stories
// ===========================================================================

test('field person photo upload rejects invalid/missing consent and records photo + consent when valid', async () => {
  const created = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: project,
    entry_date: h.today(),
    location_note: 'TEST village',
    notes: `TEST photo consent rules ${h.RUN}`,
  });
  assert.equal(created.status, 201, created.text);
  const entryId = h.trackEntry(created.json().entry.id);

  // Invalid consent payloads: missing, consent_given=false, empty person_name.
  const badCases = [
    ['missing consent', undefined],
    ['consent_given false', { consent_given: false, person_name: 'Test' }],
    ['empty person_name', { consent_given: true, person_name: '' }],
  ];
  for (const [label, consent] of badCases) {
    const { res } = await uploadPhoto(entryId, consent);
    assert.equal(res.status, 400, `photo upload (${label}) should fail with 400`);
  }

  const { rows: beforePhotos } = await h.db.query(
    'SELECT COUNT(*)::int AS n FROM field_entry_photos WHERE entry_id = $1', [entryId]
  );
  const { rows: beforeConsents } = await h.db.query(
    'SELECT COUNT(*)::int AS n FROM consent_records WHERE field_entry_id = $1', [entryId]
  );
  assert.equal(beforePhotos[0].n, 0, '0 field_entry_photos rows after rejected uploads');
  assert.equal(beforeConsents[0].n, 0, '0 consent_records rows after rejected uploads');

  // Valid person consent -> 201, 1 field_entry_photos row + 1 consent_records row with media_id set.
  const { res: okRes, photoUuid } = await uploadPhoto(entryId, {
    consent_given: true,
    person_name: 'TEST Person',
    is_minor: false,
    permitted_uses: 'internal_only',
  });
  assert.equal(okRes.status, 201, okRes.text);

  const { rows: photoRows } = await h.db.query(
    'SELECT id, media_id, photo_kind FROM field_entry_photos WHERE entry_id = $1 AND photo_uuid = $2',
    [entryId, photoUuid]
  );
  assert.equal(photoRows.length, 1);
  assert.ok(photoRows[0].media_id, 'photo row has media_id');

  const { rows: consentRows } = await h.db.query(
    'SELECT media_id, person_name, is_minor, permitted_uses FROM consent_records WHERE field_entry_id = $1',
    [entryId]
  );
  assert.equal(consentRows.length, 1);
  assert.equal(consentRows[0].media_id, photoRows[0].media_id, 'consent_records.media_id matches uploaded photo');
  assert.equal(consentRows[0].person_name, 'TEST Person');
  assert.equal(consentRows[0].is_minor, false);
  assert.equal(consentRows[0].permitted_uses, 'internal_only');
});

test('field story entry requires person consent on create, keeps consent on edit, and blocks visit->story without consent', async () => {
  const storyBase = (csid, extra = {}) => ({
    client_submission_id: csid,
    entry_type: 'story',
    project_id: project,
    entry_date: h.today(),
    location_note: 'TEST story village',
    notes: `TEST community story ${h.RUN}`,
    ...extra,
  });

  // Rejected story creations: missing consent, no_people, consent_given=false, minor without guardian details.
  const badStories = [
    ['missing consent', {}],
    ['no_people true', { consent: { no_people: true } }],
    ['consent_given false', { consent: { consent_given: false, person_name: 'TEST' } }],
    ['minor without guardian details', {
      consent: { consent_given: true, person_name: 'TEST Child', is_minor: true, guardian_agrees: true },
    }],
  ];

  for (const [label, extra] of badStories) {
    const csid = h.uuid();
    const res = await worker.client.postJson('/api/field/entries', storyBase(csid, extra));
    assert.equal(res.status, 400, `story create (${label}) should fail with 400`);

    const { rows } = await h.db.query(
      'SELECT COUNT(*)::int AS n FROM field_entries WHERE client_submission_id = $1', [csid]
    );
    assert.equal(rows[0].n, 0, `0 field_entries rows saved for rejected story (${label})`);
  }

  // Valid story creation -> 201, 1 field_entries row + 1 story-level consent_records row (media_id IS NULL).
  const okCsid = h.uuid();
  const created = await worker.client.postJson('/api/field/entries', storyBase(okCsid, {
    consent: {
      consent_given: true,
      person_name: 'TEST Storyteller',
      is_minor: false,
      permitted_uses: 'website_and_donor_reports',
    },
  }));
  assert.equal(created.status, 201, created.text);
  const story = created.json().entry;
  h.trackEntry(story.id);
  assert.equal(story.entry_type, 'story');

  const { rows: entryRows } = await h.db.query(
    'SELECT id, entry_type FROM field_entries WHERE id = $1', [story.id]
  );
  assert.equal(entryRows.length, 1);
  assert.equal(entryRows[0].entry_type, 'story');

  const { rows: storyConsents } = await h.db.query(
    'SELECT field_entry_id, media_id, person_name, is_minor, permitted_uses FROM consent_records WHERE field_entry_id = $1',
    [story.id]
  );
  assert.equal(storyConsents.length, 1);
  assert.equal(storyConsents[0].field_entry_id, story.id);
  assert.equal(storyConsents[0].media_id, null, 'story-level consent has media_id IS NULL');
  assert.equal(storyConsents[0].person_name, 'TEST Storyteller');
  assert.equal(storyConsents[0].permitted_uses, 'website_and_donor_reports');

  // Editing that story via PUT without re-sending consent succeeds (200) because story-level consent is already on file.
  const edited = await worker.client.putJson(`/api/field/entries/${story.id}`, {
    entry_type: 'story',
    project_id: story.project_id,
    entry_date: story.entry_date,
    location_note: story.location_note,
    notes: `TEST community story edited ${h.RUN}`,
    version_number: story.version_number,
  });
  assert.equal(edited.status, 200, edited.text);
  assert.equal(edited.json().entry.version_number, 2);
  assert.equal(edited.json().entry.notes, `TEST community story edited ${h.RUN}`);

  // Switching a visit entry to story via PUT without consent fails with 400.
  const visitCreated = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: project,
    entry_date: h.today(),
    location_note: 'TEST visit place',
    notes: `TEST visit to story ${h.RUN}`,
  });
  assert.equal(visitCreated.status, 201, visitCreated.text);
  const visitEntry = visitCreated.json().entry;
  h.trackEntry(visitEntry.id);

  const switchFail = await worker.client.putJson(`/api/field/entries/${visitEntry.id}`, {
    entry_type: 'story',
    project_id: visitEntry.project_id,
    entry_date: visitEntry.entry_date,
    location_note: visitEntry.location_note,
    notes: visitEntry.notes,
    version_number: visitEntry.version_number,
  });
  assert.equal(switchFail.status, 400, switchFail.text);
  assert.equal(switchFail.json().error, 'validation');

  const { rows: stillVisit } = await h.db.query(
    'SELECT entry_type, version_number FROM field_entries WHERE id = $1', [visitEntry.id]
  );
  assert.equal(stillVisit[0].entry_type, 'visit');
  assert.equal(stillVisit[0].version_number, 1);
});

// ===========================================================================
// (f) Server-side country_state validation + /contact CSP-safe toggle
// ===========================================================================

test('country_state is required on POST /api/inquiries (JSON and HTML) and stored when valid', async () => {
  const c = h.client();

  // JSON: omitted and whitespace-only -> 400 country_state_required, nothing saved.
  for (const [label, extra] of [['omitted', {}], ['blank', { country_state: '   ' }]]) {
    const addr = trackedEmail(`country-json-${label}`);
    const res = await anon.postJson('/api/inquiries', {
      full_name: 'TEST Missing Country JSON',
      email: addr,
      inquiry_type: 'other',
      message: `TEST country_state ${label}`,
      consent_to_contact: true,
      ...extra,
    }, { ip: nextIp() });
    assert.equal(res.status, 400, `JSON country_state ${label}`);
    assert.equal(res.json().error, 'country_state_required');
    assert.deepEqual(await countsForEmail(addr), { contacts: 0, inquiries: 0 });
  }

  // HTML: empty country_state -> 303 ?error=country_state + alert, nothing saved.
  const htmlMiss = trackedEmail('country-html-miss');
  const rHtmlMiss = await submitForm(c, {
    full_name: 'TEST Missing Country HTML',
    email: htmlMiss,
    country_state: '   ',
    inquiry_type: 'other',
    message: 'TEST missing country_state via HTML',
    consent_to_contact: 'on',
  });
  assert.equal(rHtmlMiss.status, 303);
  assert.match(rHtmlMiss.location, /\/contact\?error=country_state$/);
  const follow = await c.get(rHtmlMiss.location);
  assert.equal(follow.status, 200);
  assert.match(follow.text, /<p[^>]*role="alert"[^>]*>[^<]*country and state or province/i);
  assert.deepEqual(await countsForEmail(htmlMiss), { contacts: 0, inquiries: 0 });

  // Valid country_state -> 201 and stored on contacts.
  const jsonOk = trackedEmail('country-json-ok');
  const rOk = await anon.postJson('/api/inquiries', {
    full_name: 'TEST Valid Country',
    email: jsonOk,
    country_state: 'Guadalcanal, Solomon Islands',
    inquiry_type: 'other',
    message: 'TEST valid country_state',
    consent_to_contact: true,
  }, { ip: nextIp() });
  assert.equal(rOk.status, 201, rOk.text);
  const { rows } = await h.db.query('SELECT country_state FROM contacts WHERE email = $1', [jsonOk]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].country_state, 'Guadalcanal, Solomon Islands');
});

test('/contact serves conditional field markup, external inquiry-form.js, and strict CSP without inline scripts', async () => {
  const page = await anon.get('/contact');
  assert.equal(page.status, 200);

  // Conditional containers exist and are rendered visible, so the form works
  // without JS; inquiry-form.js hides them per inquiry_type (see inquiry-form-toggle.test.js).
  assert.match(page.text, /<div[^>]*data-conditional="university_program"[^>]*>/);
  assert.match(page.text, /<div[^>]*data-conditional="giving_range"[^>]*>/);
  assert.doesNotMatch(page.text, /<div[^>]*data-conditional="[^"]*"[^>]*\bhidden\b[^>]*>/);
  assert.match(page.text, /name="university_program"/);
  assert.match(page.text, /name="giving_range"/);

  // External deferred script loaded; no inline event handlers or inline script bodies.
  assert.match(page.text, /<script src="\/js\/inquiry-form\.js(?:\?v=[0-9a-f]+)?" defer><\/script>/);
  assert.doesNotMatch(page.text, /\bon(change|click|submit|input)=/i);
  assert.doesNotMatch(page.text, /<script(?![^>]*\bsrc=)[^>]*>/i);

  // Strict CSP header remains intact (no unsafe-inline in script-src).
  const csp = page.headers.get('content-security-policy') || '';
  assert.match(csp, /script-src[^;]*'self'/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);

  // External JS asset is served cleanly.
  const js = await anon.get('/js/inquiry-form.js');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type') || '', /javascript/i);
  assert.match(js.text, /data-conditional="/);
  assert.match(js.text, /'giving_range'/);
  assert.match(js.text, /'university_program'/);
});

// ===========================================================================
// (g) /privacy retention and AI-boundary disclosures
// ===========================================================================

test('/privacy includes honest retention and AI-boundary disclosures with strict CSP', async () => {
  const page = await anon.get('/privacy');
  assert.equal(page.status, 200);

  // Retention section: states schedule is pending confirmation and documents deletion contact.
  assert.match(page.text, /<h2>How long we keep your information<\/h2>/);
  assert.match(page.text, /pending confirmation with SR&amp;C leadership/i);
  assert.match(page.text, /href="\/contact"/);
  assert.match(page.text, /mailto:hello@srca\.life/);
  assert.match(page.text, /until SR&amp;C staff delete them\. Nothing is deleted automatically yet\./);
  // No invented retention period anywhere in the retention section.
  const retention = page.text.split('<h2>How long we keep your information</h2>')[1].split('<h2>')[0];
  assert.doesNotMatch(retention, /\b\d+\s*(days?|weeks?|months?|years?)\b/i);

  // AI-boundary section: rules default, Bedrock off by default, categories/counts only, no beneficiary/child/photo data.
  assert.match(page.text, /<h2>Automated helpers \(AI\)<\/h2>/);
  assert.match(page.text, /Simple rules sort incoming inquiries by default/i);
  assert.match(page.text, /Amazon Bedrock/i);
  assert.match(page.text, /off by default/i);
  assert.match(page.text, /categories and counts/i);
  assert.match(page.text, /organization, and message text are never sent\./);
  assert.match(page.text, /field notes, and photos are never sent to AI\./);
  assert.match(page.text, /never assigns an owner, sends email, or publishes/i);

  // CSP-safe: no inline event handlers or inline scripts.
  assert.doesNotMatch(page.text, /\bon(change|click|submit|input)=/i);
  assert.doesNotMatch(page.text, /<script(?![^>]*\bsrc=)[^>]*>/i);
  const csp = page.headers.get('content-security-policy') || '';
  assert.match(csp, /script-src[^;]*'self'/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
});
