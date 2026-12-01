/**
 * form.js — the New Entry / Edit Entry screen.
 *
 * Built for local staff using low-cost phones outdoors: one column, big
 * buttons, plain words, and only the questions that matter for the chosen
 * entry type. Target: one entry in under 2 minutes.
 *
 * Nothing on this screen needs signal. GPS works offline (it's satellites,
 * not data), and if GPS fails under trees or indoors, a typed place name is
 * enough — saving is never blocked by location.
 *
 * Consent comes BEFORE the camera: the Take photo button stays disabled
 * until consent for the person in the photo is filled in. A child needs a
 * parent/guardian's yes (tick + name + relationship), not just a name.
 * We also ask WHERE the photo may be used. The narrowest choice ("Only inside
 * SR&C") is picked by default, so nobody is put on the website unless they
 * said yes to that out loud.
 */

import { compressPhoto, formatBytes } from './photos.js';
import { uuid } from './db.js';

/**
 * Entry types and their extra questions. Keys match the field_entries CHECK
 * constraint and ENTRY_TYPES in src/routes/api/field.js; each extra question
 * key is a real column (units_count, receipt_amount, ...). The public site's
 * headline numbers are summed from these, so the words here say exactly what
 * gets counted.
 */
export const TYPES = {
  wash_station: {
    label: 'WASH station',
    hint: 'Water tank, toilet, shower and sink finished',
    people: 'People using the station(s)',
    notePlaceholder: 'Family name, anything to fix',
    fields: [
      { key: 'units_count', label: 'How many stations finished?', type: 'int', required: true },
    ],
  },
  school_fees: {
    label: 'School enrollment',
    hint: 'Children registered, school fee receipt',
    people: 'Children enrolled (fees paid)',
    notePlaceholder: 'School name and class',
    fields: [
      { key: 'receipt_amount', label: 'Fee amount on the receipt', type: 'money' },
      { key: 'currency_code', label: 'Receipt currency', type: 'choice', options: [['SBD', 'SBD (Solomon $)'], ['USD', 'USD']], default: 'SBD' },
    ],
  },
  food_support: {
    label: 'Food support',
    hint: 'Widows and single mothers given food',
    people: 'Widows / single mothers helped',
    notePlaceholder: 'What was given',
    fields: [],
  },
  business_metrics: {
    label: 'Business numbers',
    hint: 'Workers, hours, money earned',
    people: 'Customers served (optional)',
    peopleOptional: true,
    notePlaceholder: 'Anything the business needs',
    fields: [
      { key: 'active_employees', label: 'Workers right now', type: 'int', required: true },
      { key: 'hours_worked', label: 'Hours worked this month', type: 'number' },
      { key: 'monthly_revenue', label: 'Money earned this month', type: 'money' },
      { key: 'currency_code', label: 'Currency', type: 'choice', options: [['SBD', 'SBD (Solomon $)'], ['USD', 'USD']], default: 'SBD' },
    ],
  },
  visit: {
    label: 'Visit',
    hint: 'Household or project check-in, home repair',
    people: 'People helped (optional)',
    peopleOptional: true,
    notePlaceholder: 'What you saw, what the family needs',
    fields: [],
  },
  story: {
    label: 'Story (private draft)',
    hint: 'Staff must record each person’s consent and review it before publication',
    people: 'People served (optional)', peopleOptional: true,
    notePlaceholder: 'Write the story. It stays private until consent and publication review.', fields: [],
  },
};

const MAX_PHOTOS = 4;

export const PHOTO_CONSENT_GUIDANCE = 'Record one person per photo, or take photos with no faces.';

// Where a person's photo may be used, narrowest first. Keys match
// consent_records.permitted_uses on the server; the first one is the default.
const USES = [
  ['internal_only', 'Only inside SR&C (staff records)'],
  ['donor_reports_only', 'SR&C reports to donors and partners (not the website)'],
  ['website_and_donor_reports', 'SR&C website and donor reports'],
];
const useLabel = (key) => (USES.find(([k]) => k === key) || USES[0])[1];

/** Tiny DOM helper: h('div', { class: 'x', onclick }, child, 'text'). */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v; // only ever used with our own static strings
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

let fieldSeq = 0;
function field(label, input, help) {
  const id = input.id || `f${++fieldSeq}`;
  input.id = id;
  return h('div', { class: 'field' }, h('label', { for: id }, label), input, help ? h('p', { class: 'help' }, help) : null);
}

/**
 * Renders the form into `root`.
 * opts: { ref, entry, existingPhotos, readOnly, onSave(data, newPhotos, removedUuids), onCancel }
 */
export function renderForm(root, opts) {
  const { ref, entry, existingPhotos = [], readOnly = false } = opts;
  const d = entry ? structuredClone(entry.data) : {};
  const state = {
    type: d.entry_type || '',
    details: { ...(d.details || {}) },
    latitude: d.latitude ?? null,
    longitude: d.longitude ?? null,
    accuracy: d.gps_accuracy ?? null,
    newPhotos: [],
    removed: new Set(),
  };

  root.replaceChildren();
  const errorBox = h('div', { class: 'errors', role: 'alert', tabindex: '-1', hidden: true });
  const form = h('form', { class: 'entry-form', novalidate: true });

  // --- 1. Entry type as big tiles --------------------------------------------
  const typeGroup = h('div', { class: 'type-grid', role: 'radiogroup', 'aria-label': 'Entry type' });
  for (const [key, t] of Object.entries(TYPES)) {
    const radio = h('input', { type: 'radio', name: 'entry_type', value: key, checked: state.type === key });
    radio.addEventListener('change', () => { state.type = key; renderTypeFields(); });
    typeGroup.append(h('label', { class: 'type-tile' }, radio, h('strong', {}, t.label), h('span', {}, t.hint)));
  }
  form.append(h('fieldset', {}, h('legend', {}, 'What are you recording?'), typeGroup));

  // --- 2. Project (the pillar comes from the project, never typed twice) -----
  const projectSel = h('select', { name: 'project_id', required: true },
    h('option', { value: '' }, ref && ref.projects && ref.projects.length ? 'Choose…' : 'No projects saved — connect once to load them'));
  const pillarName = (id) => (ref?.pillars || []).find((p) => p.id === id)?.name || '';
  for (const p of ref?.projects || []) {
    projectSel.append(h('option', { value: p.id, selected: Number(d.project_id) === p.id },
      `${p.name}${p.area ? ` — ${p.area}` : ''}${pillarName(p.pillar_id) ? ` (${pillarName(p.pillar_id)})` : ''}`));
  }
  form.append(field('Project or business', projectSel));

  // --- 3. Date (defaults to today; editable for entries typed up later) ----
  const dateIn = h('input', { type: 'date', name: 'entry_date', value: d.entry_date || todayLocal(), max: todayLocal(), required: true });
  form.append(field('Date', dateIn));

  // --- 4. Type-specific questions --------------------------------------------
  const typeBox = h('div', { class: 'type-fields' });
  const peopleIn = h('input', { type: 'number', inputmode: 'numeric', min: '0', step: '1', name: 'people_served', value: d.people_served ?? '' });
  const peopleField = field('People served', peopleIn);
  form.append(typeBox, peopleField);

  function renderTypeFields() {
    // Remember what was typed before switching types so nothing is lost by a mis-tap.
    collectDetails();
    typeBox.replaceChildren();
    const t = TYPES[state.type];
    peopleField.hidden = !t;
    if (!t) return;
    peopleField.querySelector('label').textContent = t.people;
    notesIn.placeholder = t.notePlaceholder || '';
    for (const f of t.fields) {
      const val = state.details[f.key] ?? f.default ?? '';
      let input;
      if (f.type === 'choice') {
        input = h('select', { 'data-key': f.key }, h('option', { value: '' }, 'Choose…'),
          f.options.map(([v, l]) => h('option', { value: v, selected: val === v }, l)));
      } else if (f.type === 'bool') {
        input = h('input', { type: 'checkbox', 'data-key': f.key, checked: val === true });
        typeBox.append(h('label', { class: 'check' }, input, h('span', {}, f.label)));
        continue;
      } else if (f.type === 'text') {
        input = h('input', { type: 'text', 'data-key': f.key, value: val, maxlength: '200' });
      } else {
        const decimal = f.type !== 'int';
        input = h('input', { type: 'number', 'data-key': f.key, value: val, min: '0',
          step: decimal ? '0.01' : '1', inputmode: decimal ? 'decimal' : 'numeric' });
      }
      typeBox.append(field(f.label, input));
    }
    if (readOnly) typeBox.querySelectorAll('input,select').forEach((el) => { el.disabled = true; });
  }

  function collectDetails() {
    for (const el of typeBox.querySelectorAll('[data-key]')) {
      const key = el.dataset.key;
      if (el.type === 'checkbox') state.details[key] = el.checked;
      else if (el.value === '') delete state.details[key];
      else state.details[key] = el.type === 'number' ? Number(el.value) : el.value;
    }
  }

  // --- 5. Location -------------------------------------------------------------
  const gpsStatus = h('p', { class: 'gps-status', 'aria-live': 'polite' });
  const gpsBtn = h('button', { type: 'button', class: 'btn secondary' }, 'Get GPS location');
  const placeIn = h('input', { type: 'text', name: 'location_note', value: d.location_note || '', maxlength: '300',
    placeholder: 'e.g. Auki village, near church' });
  form.append(h('fieldset', {}, h('legend', {}, 'Location'), gpsStatus, gpsBtn, field('Place name (if no GPS)', placeIn)));

  function showGps() {
    gpsStatus.textContent = state.latitude !== null
      ? `Location saved (${state.latitude.toFixed(5)}, ${state.longitude.toFixed(5)}${state.accuracy ? `, ±${Math.round(state.accuracy)} m` : ''})`
      : 'No GPS yet. Type a place name below if GPS does not work.';
  }
  function captureGps() {
    if (!navigator.geolocation) { gpsStatus.textContent = 'This phone has no GPS. Type a place name below.'; return; }
    gpsStatus.textContent = 'Getting location… (stand outside if you can)';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.latitude = pos.coords.latitude;
        state.longitude = pos.coords.longitude;
        state.accuracy = pos.coords.accuracy;
        showGps();
      },
      () => { gpsStatus.textContent = 'Could not get GPS. Type a place name below — that is fine.'; },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 120000 }
    );
  }
  gpsBtn.addEventListener('click', captureGps);
  showGps();
  // Fill GPS by itself on a new entry so staff don't have to remember.
  if (!entry && !readOnly) captureGps();

  // --- 6. Note --------------------------------------------------------------
  const notesIn = h('textarea', { name: 'notes', rows: '3', maxlength: '2000' }, d.notes || '');
  form.append(field('Short note (optional)', notesIn));

  // --- 7. Photos with consent first -----------------------------------------
  const photoList = h('ul', { class: 'photo-list' });
  const photoSection = h('fieldset', {}, h('legend', {}, 'Photos (optional)'), photoList);
  form.append(photoSection);

  function drawPhotos() {
    photoList.replaceChildren();
    const all = [...existingPhotos.filter((p) => !state.removed.has(p.photo_uuid)), ...state.newPhotos];
    for (const p of all) {
      const who = p.consent.pending_consent ? 'Needs consent confirmation — private' : p.consent.no_people ? (p.consent.kind === 'receipt' ? 'Receipt' : 'Place / station (no people)')
        : `${p.consent.person_name}${p.consent.is_minor ? ' (child — guardian agreed)' : ''} · ${useLabel(p.consent.permitted_uses)}`;
      const status = p.status === 'uploaded' ? 'Uploaded' : p.status === 'error' ? `Problem: ${p.last_error || 'upload failed'}` : 'Waiting to upload';
      const canRemove = !readOnly && p.status !== 'uploaded';
      const canRetry = !readOnly && p.status === 'error' && typeof opts.onRetryPhoto === 'function';
      photoList.append(h('li', { class: 'photo-item' },
        h('img', { src: p.thumb, alt: '', width: '64', height: '64' }),
        h('div', {}, h('strong', {}, who), h('span', {}, `${formatBytes(p.size)} · ${status}`)),
        canRemove || canRetry ? h('div', {},
          canRetry ? h('button', { type: 'button', class: 'btn link', onclick: async (ev) => {
            ev.currentTarget.disabled = true;
            const fresh = await opts.onRetryPhoto(p.photo_uuid);
            p.status = fresh ? fresh.status : 'waiting';
            p.last_error = fresh ? fresh.last_error : null;
            drawPhotos();
          } }, 'Retry') : null,
          canRemove ? h('button', { type: 'button', class: 'btn link', onclick: () => {
            if (state.newPhotos.includes(p)) state.newPhotos = state.newPhotos.filter((x) => x !== p);
            else state.removed.add(p.photo_uuid);
            drawPhotos();
          } }, 'Remove') : null) : null));
    }
    addBtn.hidden = readOnly || all.length >= MAX_PHOTOS;
  }

  const consentPanel = buildConsentPanel(async (consent, file, status) => {
    status.textContent = 'Shrinking photo…';
    try {
      const c = await compressPhoto(file);
      state.newPhotos.push({
        photo_uuid: uuid(), blob: c.blob, type: c.type, size: c.size, thumb: c.thumb, width: c.width, height: c.height,
        consent, status: 'waiting', attempts: 0,
      });
      status.textContent = '';
      consentPanel.hidden = true;
      drawPhotos();
    } catch (err) {
      status.textContent = `Could not use that photo: ${err.message}`;
    }
  });
  consentPanel.hidden = true;
  const addBtn = h('button', { type: 'button', class: 'btn secondary', onclick: () => {
    consentPanel.reset();
    consentPanel.hidden = false;
    consentPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } }, '+ Add photo');
  photoSection.append(addBtn, consentPanel);
  drawPhotos();

  // --- 8. Save --------------------------------------------------------------
  const saveBtn = h('button', { type: 'submit', class: 'btn primary big' }, entry ? 'Save changes' : 'Save entry');
  const cancelBtn = h('button', { type: 'button', class: 'btn secondary big', onclick: opts.onCancel }, readOnly ? 'Back' : 'Cancel');
  form.append(h('div', { class: 'actions' }, readOnly ? null : saveBtn, cancelBtn));

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    collectDetails();
    const errors = [];
    const t = TYPES[state.type];
    if (!t) errors.push('Choose what you are recording.');
    const project = (ref?.projects || []).find((p) => String(p.id) === projectSel.value);
    if (!project) errors.push('Choose a project or business.');
    if (!dateIn.value) errors.push('Choose a date.');
    if (state.type === 'story' && !notesIn.value.trim()) errors.push('Write the story before saving.');
    const people = peopleIn.value === '' ? null : Number(peopleIn.value);
    if (t && !t.peopleOptional && people === null) errors.push(`Fill in "${t.people}".`);
    if (people !== null && !(Number.isInteger(people) && people >= 0)) errors.push('People must be a whole number.');
    if (t) {
      for (const f of t.fields) {
        if (f.required && (state.details[f.key] === undefined || state.details[f.key] === '')) errors.push(`Fill in "${f.label}".`);
      }
    }
    if (errors.length) {
      errorBox.replaceChildren(h('strong', {}, 'Please fix:'), h('ul', {}, errors.map((e) => h('li', {}, e))));
      errorBox.hidden = false;
      errorBox.focus();
      errorBox.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    errorBox.hidden = true;

    // Keep only the detail keys for this type (switching types leaves old ones behind).
    const details = {};
    for (const f of t.fields) if (state.details[f.key] !== undefined) details[f.key] = state.details[f.key];

    const data = {
      entry_type: state.type,
      project_id: project.id,
      pillar_id: project.pillar_id,
      entry_date: dateIn.value,
      people_served: people,
      latitude: state.latitude,
      longitude: state.longitude,
      gps_accuracy: state.accuracy,
      location_note: placeIn.value.trim(),
      notes: notesIn.value.trim(),
      details,
      recorded_at: d.recorded_at || new Date().toISOString(),
      ...(state.type === 'story' ? { consent: { pending_consent: true } } : {}),
    };
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      await opts.onSave(data, state.newPhotos, [...state.removed]);
    } catch (err) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save entry';
      errorBox.replaceChildren(`Could not save on this phone: ${err.message}. Free up some space and try again.`);
      errorBox.hidden = false;
    }
  });

  renderTypeFields();
  if (readOnly) form.querySelectorAll('input,select,textarea').forEach((el) => { el.disabled = true; });
  if (readOnly) gpsBtn.hidden = true;
  root.append(errorBox, form);
}

/**
 * The consent card shown before the camera opens. Calls onPhoto(consent, file, statusEl)
 * once the photo is taken. Returns the panel element (with a .reset() method).
 */
function buildConsentPanel(onPhoto) {
  const status = h('p', { class: 'help', 'aria-live': 'polite' });
  const peopleYes = h('input', { type: 'radio', name: 'has_people', value: 'yes' });
  const receiptRadio = h('input', { type: 'radio', name: 'has_people', value: 'receipt' });
  const siteRadio = h('input', { type: 'radio', name: 'has_people', value: 'site' });
  const consentBox = h('input', { type: 'checkbox' });
  const pendingConsent = h('input', { type:'checkbox' });
  const onlyPerson = h('input', { type:'checkbox' });
  const consentTime = h('input',{type:'datetime-local'});
  const nameIn = h('input', { type: 'text', maxlength: '150', autocomplete: 'off' });
  const minorBox = h('input', { type: 'checkbox' });
  const guardianBox = h('input', { type: 'checkbox' });
  const guardianName = h('input', { type: 'text', maxlength: '150', autocomplete: 'off' });
  const guardianRel = h('select', {}, h('option', { value: '' }, 'Choose…'),
    ['Parent', 'Legal guardian', 'Grandparent', 'Other relative'].map((r) => h('option', { value: r }, r)));
  const useRadios = USES.map(([key]) => h('input', { type: 'radio', name: 'permitted_uses', value: key }));
  const usesBlock = h('fieldset', { class: 'uses' },
    h('legend', {}, 'Where may SR&C use this photo? Ask them.'),
    USES.map(([, text], i) => h('label', { class: 'check' }, useRadios[i], h('span', {}, text))));

  const guardianBlock = h('div', { class: 'guardian' },
    h('label', { class: 'check' }, guardianBox, h('span', {}, 'Parent or guardian says yes')),
    field('Guardian name', guardianName),
    field('Relationship to the child', guardianRel));
  const peopleBlock = h('div', {},
    h('label', { class:'check' }, pendingConsent, h('span', {}, 'Consent is not ready — upload privately for staff follow-up')),
    h('label', { class: 'check' }, consentBox, h('span', {}, 'I asked, and they said yes to SR&C using this photo')),
    h('label', { class:'check' }, onlyPerson, h('span', {}, 'The person named below is the only identifiable person in this photo')),
    h('p', { class:'help' }, 'Group photos stay private until staff record every person and check full coverage.'),
    field('Name of person in photo', nameIn),
    field('When consent was given (UTC)',consentTime,'Enter the actual event time. Leave blank if unknown; the photo stays private.'),
    h('button',{type:'button',class:'btn secondary',onclick:()=>{consentTime.value=new Date().toISOString().slice(0,16);refresh();}},'Permission was given just now'),
    h('label', { class: 'check' }, minorBox, h('span', {}, 'Someone in the photo is under 18')),
    guardianBlock,
    usesBlock);

  // Two inputs: one opens the camera directly, one lets staff pick a saved photo (e.g. a receipt).
  const cameraIn = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
  const galleryIn = h('input', { type: 'file', accept: 'image/*', hidden: true });
  const takeBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => cameraIn.click() }, 'Take photo');
  const pickBtn = h('button', { type: 'button', class: 'btn secondary', onclick: () => galleryIn.click() }, 'Choose saved photo');

  function consent() {
    // Receipts and finished stations have nobody in them: no person consent needed.
    if (receiptRadio.checked) return { no_people: true, kind: 'receipt' };
    if (siteRadio.checked) return { no_people: true, kind: 'site' };
    if (!peopleYes.checked) return null;
    if (pendingConsent.checked) return minorBox.checked ? null : { pending_consent: true, no_people: false, kind: 'person' };
    const consentStamp = consentTime.value ? Date.parse(consentTime.value + 'Z') : null;
    if (consentStamp !== null && !Number.isFinite(consentStamp)) return null;
    const c = {
      consent_given: consentBox.checked,
      consent_given_at: consentStamp === null ? null : new Date(consentStamp).toISOString(),
      all_people_covered: onlyPerson.checked,
      people_count: 1,
      person_name: nameIn.value.trim(),
      is_minor: minorBox.checked,
      guardian_agrees: minorBox.checked && guardianBox.checked,
      guardian_name: minorBox.checked ? guardianName.value.trim() : null,
      guardian_relationship: minorBox.checked ? guardianRel.value : null,
      // Nothing ticked (should not happen) falls back to the narrowest use.
      permitted_uses: (useRadios.find((r) => r.checked) || useRadios[0]).value,
    };
    if (!c.consent_given || !c.person_name) return null;
    if (c.is_minor && !(c.guardian_agrees && c.guardian_name && c.guardian_relationship)) return null;
    return c;
  }
  function refresh() {
    peopleBlock.hidden = !peopleYes.checked;
    guardianBlock.hidden = !minorBox.checked;
    const ok = consent() !== null;
    takeBtn.disabled = !ok;
    pickBtn.disabled = !ok;
    status.textContent = ok ? '' : 'Fill in consent first — then the camera opens.';
  }
  const panel = h('div', { class: 'consent-panel' },
    h('p', { class: 'help' }, PHOTO_CONSENT_GUIDANCE),
    h('p', { class: 'consent-q' }, 'What is in this photo?'),
    h('label', { class: 'check' }, peopleYes, h('span', {}, 'People')),
    h('label', { class: 'check' }, receiptRadio, h('span', {}, 'A receipt (no people)')),
    h('label', { class: 'check' }, siteRadio, h('span', {}, 'A station, building or place (no people)')),
    peopleBlock, status, takeBtn, pickBtn, cameraIn, galleryIn);
  panel.addEventListener('input', refresh);
  panel.addEventListener('change', refresh);

  const handleFile = (input) => async () => {
    const file = input.files && input.files[0];
    input.value = '';
    const c = consent();
    if (file && c) await onPhoto(c, file, status);
  };
  cameraIn.addEventListener('change', handleFile(cameraIn));
  galleryIn.addEventListener('change', handleFile(galleryIn));

  panel.reset = () => {
    for (const el of [peopleYes, receiptRadio, siteRadio, consentBox, minorBox, guardianBox, pendingConsent, onlyPerson]) el.checked = false;
    consentTime.value = '';
    useRadios.forEach((r, i) => { r.checked = i === 0; }); // back to the narrowest use for every new photo
    nameIn.value = '';
    guardianName.value = '';
    guardianRel.value = '';
    refresh();
  };
  panel.reset();
  return panel;
}
