'use strict';

/**
 * Photo consent (build item B07 + migration 008).
 *
 *   1. A field worker uploads two photos of people from the phone:
 *        A: the person agreed to "website and donor reports"
 *        B: the person agreed to "internal only"
 *      Both arrive private: the public photo route answers 404.
 *   2. A Field Publisher approves the entry and publishes A (200 on the public
 *      route). Publishing B is refused because its own consent is narrower.
 *   3. Withdrawing A's consent takes A off the site at once: 404 again,
 *      is_public = false, and the withdrawal is in the audit log.
 *
 * Photos are stored in Postgres for the tests (no S3 bucket), the same path a
 * laptop uses.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let worker;
let publisher;
let anon;

// A 1x1 JPEG. The server stores the bytes as sent, so any small JPEG works.
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64'
);

before(async () => {
  await h.start();
  worker = await h.signedIn('fw-consent', ['Field Worker'], { entry: 'field' });
  // Field Publisher = review + consent:manage + cms:publish: can approve, publish photos and withdraw consent.
  publisher = await h.signedIn('publisher', ['Field Publisher']);
  anon = h.client();
});
after(() => h.stop());

/** Upload one photo the way the phone does without S3 (multipart + X-CSRF-Token). */
async function uploadPhoto(entryId, consent) {
  const photoUuid = h.uuid();
  const form = new FormData();
  form.append('photo_uuid', photoUuid);
  form.append('content_type', 'image/jpeg');
  form.append('width', '1');
  form.append('height', '1');
  form.append('caption', 'TEST photo');
  form.append('consent', JSON.stringify(consent));
  form.append('photo', new Blob([JPEG], { type: 'image/jpeg' }), 'photo.jpg');

  const res = await worker.client.request('POST', `/api/field/entries/${entryId}/photos`, {
    body: form,
    headers: { 'x-csrf-token': worker.client.csrfToken, accept: 'application/json' },
  });
  assert.equal(res.status, 201, res.text);

  const { rows } = await h.db.query(
    `SELECT fep.media_id, cr.id AS consent_id, cr.permitted_uses, m.is_public
       FROM field_entry_photos fep
       JOIN media_assets m ON m.id = fep.media_id
       LEFT JOIN consent_records cr ON cr.media_id = fep.media_id
      WHERE fep.photo_uuid = $1`,
    [photoUuid]
  );
  assert.equal(rows.length, 1);
  return { photoUuid, ...rows[0] };
}

async function isPublic(mediaId) {
  const { rows } = await h.db.query('SELECT is_public FROM media_assets WHERE id = $1', [mediaId]);
  return rows[0].is_public;
}

test('publishing needs website consent, and withdrawing it takes the photo down (404)', async () => {
  const created = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: await h.projectId('food-support'),
    entry_date: h.today(),
    location_note: 'TEST place',
    notes: `TEST consent entry ${h.RUN}`,
  });
  assert.equal(created.status, 201, created.text);
  const entryId = h.trackEntry(created.json().entry.id);

  const person = { consent_given: true, person_name: 'TEST Person', is_minor: false };
  const photoA = await uploadPhoto(entryId, { ...person, permitted_uses: 'website_and_donor_reports' });
  const photoB = await uploadPhoto(entryId, { ...person, permitted_uses: 'internal_only' });
  assert.equal(photoA.permitted_uses, 'website_and_donor_reports');
  assert.equal(photoB.permitted_uses, 'internal_only');
  assert.equal(photoA.is_public, false, 'photos always arrive private');

  // Both private: the public route acts like they don't exist.
  assert.equal((await anon.get(`/api/public/media/${photoA.media_id}`)).status, 404);
  assert.equal((await anon.get(`/api/public/media/${photoB.media_id}`)).status, 404);

  // Can't publish before the entry is approved.
  await publisher.client.postForm(`/admin/review/photos/${photoA.media_id}/publish`, { alt_text: 'TEST person at a water tank' });
  assert.equal(await isPublic(photoA.media_id), false);

  const approve = await publisher.client.postForm(`/admin/review/${entryId}/approve`);
  assert.equal(approve.status, 303);

  // B's own consent says internal only, so it can never be published.
  const refused = await publisher.client.postForm(`/admin/review/photos/${photoB.media_id}/publish`, { alt_text: 'TEST person' });
  assert.equal(refused.status, 303);
  assert.equal(await isPublic(photoB.media_id), false);
  assert.equal((await anon.get(`/api/public/media/${photoB.media_id}`)).status, 404);
  assert.equal(await h.auditCount('PHOTO_PUBLISH_REFUSED', { targetId: photoB.media_id }), 1);

  // A has website consent: it goes public and the bytes are served.
  const publish = await publisher.client.postForm(`/admin/review/photos/${photoA.media_id}/publish`, { alt_text: 'TEST person at a water tank' });
  assert.equal(publish.status, 303);
  assert.equal(await isPublic(photoA.media_id), true);
  const served = await anon.request('GET', `/api/public/media/${photoA.media_id}`, { raw: true });
  assert.equal(served.status, 200);
  assert.match(served.headers.get('content-type') || '', /image\/jpeg/);
  assert.match(served.headers.get('cache-control') || '', /no-store/, 'nobody may keep a copy');
  assert.ok(served.buffer.equals(JPEG), 'the public route serves the uploaded bytes');

  // One click withdraws consent: the photo is private again and the route 404s.
  const withdraw = await publisher.client.postForm(`/admin/consent/${photoA.consent_id}/withdraw`);
  assert.equal(withdraw.status, 303);

  const { rows } = await h.db.query('SELECT withdrawn_at, withdrawn_by FROM consent_records WHERE id = $1', [photoA.consent_id]);
  assert.ok(rows[0].withdrawn_at, 'withdrawn_at is stamped');
  assert.equal(rows[0].withdrawn_by, publisher.user.id);
  assert.equal(await isPublic(photoA.media_id), false);
  assert.equal((await anon.get(`/api/public/media/${photoA.media_id}`)).status, 404);
  assert.equal(await h.auditCount('CONSENT_WITHDRAWN', { targetId: photoA.consent_id }), 1);

  // And it can't simply be published again.
  await publisher.client.postForm(`/admin/review/photos/${photoA.media_id}/publish`, { alt_text: 'TEST again' });
  assert.equal(await isPublic(photoA.media_id), false);
});

test('a photo of a child is refused without a guardian\'s name and relationship', async () => {
  const created = await worker.client.postJson('/api/field/entries', {
    client_submission_id: h.uuid(),
    entry_type: 'visit',
    project_id: await h.projectId('school-fees'),
    entry_date: h.today(),
    notes: `TEST minor consent ${h.RUN}`,
  });
  assert.equal(created.status, 201, created.text);
  const entryId = h.trackEntry(created.json().entry.id);

  const form = new FormData();
  form.append('photo_uuid', h.uuid());
  form.append('content_type', 'image/jpeg');
  form.append('consent', JSON.stringify({ consent_given: true, person_name: 'TEST Child', is_minor: true, guardian_agrees: true }));
  form.append('photo', new Blob([JPEG], { type: 'image/jpeg' }), 'photo.jpg');
  const res = await worker.client.request('POST', `/api/field/entries/${entryId}/photos`, {
    body: form,
    headers: { 'x-csrf-token': worker.client.csrfToken, accept: 'application/json' },
  });
  assert.equal(res.status, 400);
  const { rows } = await h.db.query('SELECT COUNT(*)::int AS n FROM field_entry_photos WHERE entry_id = $1', [entryId]);
  assert.equal(rows[0].n, 0, 'nothing is stored without valid consent');
});

/** Minimal DOM stub for exercising field-app/js/form.js without a browser dependency. */
function withFakeDom(fn) {
  class FakeNode {
    constructor(text = '') { this.nodeValue = text; this.parentNode = null; this.children = []; }
    get textContent() { return this.nodeValue; }
    set textContent(v) { this.nodeValue = String(v ?? ''); }
  }
  class FakeElement extends FakeNode {
    constructor(tag) {
      super('');
      this.tagName = tag.toUpperCase();
      this.attrs = {};
      this.dataset = {};
      this.listeners = {};
      this.className = '';
      this.hidden = false;
      this.disabled = false;
      this.checked = false;
      this.value = '';
    }
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k === 'hidden') this.hidden = true;
      else if (k === 'checked') this.checked = true;
      else if (k === 'value') this.value = String(v);
      else if (k === 'type') this.type = String(v);
      else if (k === 'name') this.name = String(v);
      else if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v);
    }
    addEventListener(type, cb) { (this.listeners[type] ||= []).push(cb); }
    dispatch(type) {
      for (let cur = this; cur; cur = cur.parentNode) {
        for (const cb of cur.listeners?.[type] || []) cb({ target: this });
      }
    }
    append(...nodes) {
      for (const n of nodes) {
        if (!n) continue;
        n.parentNode = this;
        this.children.push(n);
      }
    }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
    get textContent() { return this.children.map((c) => c.textContent).join(''); }
    set textContent(v) { this.children = [new FakeNode(String(v ?? ''))]; }
    findAll(pred, out = []) {
      for (const c of this.children) {
        if (c instanceof FakeElement) {
          if (pred(c)) out.push(c);
          c.findAll(pred, out);
        }
      }
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    querySelectorAll(sel) {
      const parts = sel.split(',').map((s) => s.trim());
      return this.findAll((el) => parts.some((p) => (
        p === '[data-key]' ? 'key' in el.dataset : el.tagName === p.toUpperCase()
      )));
    }
    scrollIntoView() {}
  }

  const saved = { document: globalThis.document, Node: globalThis.Node };
  globalThis.Node = FakeNode;
  globalThis.document = {
    createElement: (tag) => new FakeElement(tag),
    createTextNode: (text) => new FakeNode(String(text)),
  };
  return Promise.resolve()
    .then(() => fn(new FakeElement('div')))
    .finally(() => {
      if (saved.document === undefined) delete globalThis.document; else globalThis.document = saved.document;
      if (saved.Node === undefined) delete globalThis.Node; else globalThis.Node = saved.Node;
    });
}

test('field PWA shows one-person-per-photo consent guidance without enabling new entry types', async () => {
  const expectedGuidance = 'Record one person per photo, or take photos with no faces.';

  // 1. Served asset on the test app carries the exact wording under the strict field CSP.
  const res = await anon.get('/field/js/form.js');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /javascript/);
  assert.match(res.headers.get('content-security-policy') || '', /script-src 'self'/);
  assert.ok(res.text.includes(expectedGuidance), 'served form.js includes photo consent guidance');

  // 2. Module exports and rendered DOM keep existing entry types and consent gating intact.
  const { TYPES, PHOTO_CONSENT_GUIDANCE, renderForm } = await import('../field-app/js/form.js');
  assert.equal(PHOTO_CONSENT_GUIDANCE, expectedGuidance);
  assert.deepEqual(
    Object.keys(TYPES),
    ['wash_station', 'school_fees', 'food_support', 'business_metrics', 'visit'],
    'no new entry type (such as story) is enabled in /field UI'
  );

  await withFakeDom((root) => {
    renderForm(root, {
      ref: { projects: [], pillars: [] },
      readOnly: false,
      onSave: async () => {},
      onCancel: () => {},
    });

    const photoSection = root.findAll((el) => el.tagName === 'FIELDSET')
      .find((fs) => fs.findAll((el) => el.tagName === 'LEGEND').some((l) => l.textContent === 'Photos (optional)'));
    assert.ok(photoSection, 'Photos (optional) fieldset is rendered');

    const sectionHelp = photoSection.children.find((c) => c.tagName === 'P' && c.className === 'help');
    assert.ok(sectionHelp && !sectionHelp.hidden, 'guidance is visible in the photo section');
    assert.equal(sectionHelp.textContent, expectedGuidance);

    const panel = photoSection.findAll((el) => el.className === 'consent-panel')[0];
    assert.ok(panel, 'consent panel is rendered');
    const panelHelp = panel.findAll((el) => el.tagName === 'P' && el.className === 'help')
      .find((p) => p.textContent === expectedGuidance);
    assert.ok(panelHelp && !panelHelp.hidden, 'guidance is shown inside the consent panel beside the photo input');

    // Existing consent gating behavior is unchanged: buttons stay disabled until consent is complete.
    const buttons = panel.findAll((el) => el.tagName === 'BUTTON');
    const takeBtn = buttons.find((b) => b.textContent === 'Take photo');
    const pickBtn = buttons.find((b) => b.textContent === 'Choose saved photo');
    assert.equal(takeBtn.disabled, true);
    assert.equal(pickBtn.disabled, true);

    const radios = panel.findAll((el) => el.tagName === 'INPUT' && el.type === 'radio' && el.name === 'has_people');
    const peopleYes = radios.find((r) => r.value === 'yes');
    const receiptRadio = radios.find((r) => r.value === 'receipt');

    // No-people photo enables camera/picker immediately.
    receiptRadio.checked = true;
    receiptRadio.dispatch('change');
    assert.equal(takeBtn.disabled, false);
    assert.equal(pickBtn.disabled, false);

    // Switching to People requires consent tick + person name (and guardian details for minors).
    receiptRadio.checked = false;
    peopleYes.checked = true;
    peopleYes.dispatch('change');
    assert.equal(takeBtn.disabled, true);

    const checkboxes = panel.findAll((el) => el.tagName === 'INPUT' && el.type === 'checkbox');
    const [consentBox, minorBox, guardianBox] = checkboxes;
    const textInputs = panel.findAll((el) => el.tagName === 'INPUT' && el.type === 'text');
    const [nameIn, guardianName] = textInputs;
    const guardianRel = panel.findAll((el) => el.tagName === 'SELECT')[0];

    consentBox.checked = true;
    nameIn.value = 'TEST Person';
    nameIn.dispatch('input');
    assert.equal(takeBtn.disabled, false);

    minorBox.checked = true;
    minorBox.dispatch('change');
    assert.equal(takeBtn.disabled, true, 'minor photo stays blocked without guardian details');

    guardianBox.checked = true;
    guardianName.value = 'TEST Guardian';
    guardianRel.value = 'Parent';
    guardianRel.dispatch('change');
    assert.equal(takeBtn.disabled, false);
  });
});
