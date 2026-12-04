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

import { compressPhoto, formatBytes, photoFileProblem, ALLOWED_TYPES } from './photos.js';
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
    // Most installs are full stations. A tank-only job is rare, so it goes in the
    // note instead of a new question for everyone (open question for SR&C).
    tip: 'A station is a tank, toilet, shower and sink. Only tanks? Say so in the note.',
    fields: [
      { key: 'units_count', label: 'How many stations finished?', type: 'int', required: true },
    ],
  },
  school_fees: {
    label: 'School enrollment',
    hint: 'Children registered, school fee receipt',
    people: 'Children in school (fees paid)',
    notePlaceholder: 'School name and class',
    fields: [
      { key: 'receipt_amount', label: 'Money on the receipt', type: 'money' },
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
};

const MAX_PHOTOS = 4;

/**
 * One small line drawing per task, shown white on a coloured square (see
 * .ico-<type> in field.css). Plain SVG paths: no image files, no downloads.
 */
const ICON_PATHS = {
  wash_station: 'M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z',
  school_fees: 'M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z',
  food_support: 'M3 12h18a9 8 0 0 1-18 0zM8 8c0-1.5 1-2 1-3.5M12 8c0-1.5 1-2 1-3.5M16 8c0-1.5 1-2 1-3.5',
  business_metrics: 'M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M10 20v-6h4v6',
  visit: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5',
};
// Draws a small line icon. The picture is our own, not from the user.
const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
/** Coloured square icon for an entry type (the list in app.js uses it too). */
export function taskIcon(type, big = false) {
  return h('span', { class: `ico${big ? ' big' : ''} ico-${type}`, html: svg(ICON_PATHS[type] || ICON_PATHS.visit) });
}
const SPEAKER = svg('M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11');

/**
 * Big − and + buttons around a whole-number box. Typing still works; the
 * buttons fire an 'input' event so everything that listens to the box updates.
 */
function stepper(input) {
  const bump = (d) => () => {
    const cur = input.value === '' ? (d > 0 ? 0 : 1) : Number(input.value);
    input.value = String(Math.max(0, (Number.isFinite(cur) ? cur : 0) + d));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  return h('div', { class: 'stepper' },
    h('button', { type: 'button', class: 'step-btn', 'aria-label': 'One less', onclick: bump(-1) }, '−'),
    input,
    h('button', { type: 'button', class: 'step-btn', 'aria-label': 'One more', onclick: bump(1) }, '+'));
}

export const PHOTO_CONSENT_GUIDANCE = 'Record one person per photo, or take photos with no faces.';

// Where a person's photo may be used, narrowest first. Keys match
// consent_records.permitted_uses on the server; the first one is the default.
const USES = [
  ['internal_only', 'Only inside SR&C (staff records)'],
  ['donor_reports_only', 'SR&C reports to donors and partners (not the website)'],
  ['website_and_donor_reports', 'SR&C website and donor reports'],
];
// The plain words for how a photo may be used. The narrowest use is the default.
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

// Today's date on this phone, written as 2026-12-03.
function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Most entry types belong to one obvious project, so we pick it for the worker
// (they can still tap "Change"). Order: the project they used last time for
// this type, then the only project whose name matches the type.
const TYPE_PROJECT_HINT = { wash_station: /wash/i, school_fees: /school/i, food_support: /food/i };
const LAST_PROJECT_KEY = 'srca-field.lastProject.';

// The project this person used last time for this kind of report.
function readLastProject(type) {
  try { return globalThis.localStorage?.getItem(LAST_PROJECT_KEY + type) || null; } catch { return null; }
}
// Remembers that project for the next new report.
function rememberProject(type, id) {
  try { globalThis.localStorage?.setItem(LAST_PROJECT_KEY + type, String(id)); } catch { /* private mode: fine */ }
}
// Picks a starting project: last time, the only project, or the one whose name matches.
export function defaultProjectId(type, projects = []) {
  if (!type || !projects.length) return null;
  const last = readLastProject(type);
  if (last && projects.some((p) => String(p.id) === last)) return Number(last);
  if (projects.length === 1) return projects[0].id;
  const hint = TYPE_PROJECT_HINT[type];
  const matches = hint ? projects.filter((p) => hint.test(p.name)) : [];
  return matches.length === 1 ? matches[0].id : null;
}

let fieldSeq = 0;
// One question, with its label and a short help line.
function field(label, input, help) {
  const id = input.id || `f${++fieldSeq}`;
  input.id = id;
  // Whole-number boxes get − and + buttons. (getAttribute may be missing in the
  // tests' small fake DOM, so check it exists.)
  const whole = input.type === 'number' && typeof input.getAttribute === 'function' && input.getAttribute('step') === '1';
  return h('div', { class: 'field' }, h('label', { for: id }, label), whole ? stepper(input) : input, help ? h('p', { class: 'help' }, help) : null);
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

  // A NEW entry is asked one step at a time (big buttons, one question per
  // screen) for staff who don't read much. Editing or viewing an entry shows
  // everything on one page, so a returned entry can be fixed in one place.
  const wizard = !entry && !readOnly;
  const STEP_TITLES = ['What did you do?', 'Numbers', 'Receipt, photos, note', 'Check and save'];
  const steps = STEP_TITLES.map(() => h('div', { class: 'step' }));
  form.append(...steps);
  let current = 0;
  // Wizard only: which extras this job needs (receipt photo, photos, note). Filled in below.
  let syncAddOns = () => {};
  let addOnsTouched = false;
  let noteWanted = () => true; // new entries: an unticked "A note" box means no note is saved

  // "Add more (optional)": date, place name and note, folded away so the main path stays short.
  const more = h('details', { class: 'more', open: !wizard },
    h('summary', {}, wizard ? 'Add more (optional): date, place' : 'Add more (optional): date, place, note'));

  // --- 1. Entry type as big tiles --------------------------------------------
  const typeGroup = h('div', { class: 'type-grid', role: 'radiogroup', 'aria-label': 'Entry type' });
  for (const [key, t] of Object.entries(TYPES)) {
    const radio = h('input', { type: 'radio', name: 'entry_type', value: key, checked: state.type === key });
    radio.addEventListener('change', () => {
      state.type = key;
      renderTypeFields();
      syncAddOns(true);
      if (wizard && current === 0) goTo(1); // tapping a tile is the "Next"
    });
    typeGroup.append(h('label', { class: 'type-tile' }, radio, taskIcon(key, true), h('strong', {}, t.label), h('span', {}, t.hint)));
  }
  const typeFieldset = h('fieldset', {}, h('legend', {}, 'What are you recording?'), typeGroup);
  if (!wizard && entry && !readOnly) {
    // Fixing an entry: the type is rarely what is wrong, so fold the five big tiles away.
    const summary = h('summary', {}, `${TYPES[state.type]?.label || 'Entry'} (tap to change the type)`);
    typeGroup.addEventListener('change', () => { summary.textContent = `${TYPES[state.type]?.label || 'Entry'} (tap to change the type)`; });
    steps[0].append(h('details', { class: 'more' }, summary, typeFieldset));
  } else {
    steps[0].append(typeFieldset);
  }

  // --- 2. Project (the pillar comes from the project, never typed twice) -----
  // Short names only: long "Name — area (pillar)" labels get cut off on small phones.
  const projectSel = h('select', { name: 'project_id', required: true },
    h('option', { value: '' }, ref && ref.projects && ref.projects.length ? 'Choose…' : 'No projects saved — connect once to load them'));
  for (const p of ref?.projects || []) {
    projectSel.append(h('option', { value: p.id, selected: Number(d.project_id) === p.id }, p.name));
  }
  const projectField = field('Project or business', projectSel);
  const projectLine = h('p', { class: 'project-line', hidden: true });
  let projectPicked = false; // true once the worker chose a project themselves
  projectSel.addEventListener('change', () => { projectPicked = true; });
  const changeProject = h('button', { type: 'button', class: 'btn link', onclick: () => {
    projectPicked = true;
    showProject();
  } }, 'Change');

  /** Picks the obvious project for the chosen type (new entries only). */
  function autoProject() {
    if (wizard && !projectPicked) {
      const id = defaultProjectId(state.type, ref?.projects || []);
      projectSel.value = id ? String(id) : '';
    }
    showProject();
  }
  // Shows the picked project, or the full list when the worker taps Change.
  function showProject() {
    const p = (ref?.projects || []).find((x) => String(x.id) === projectSel.value);
    const showLine = wizard && !projectPicked && Boolean(p);
    projectLine.hidden = !showLine;
    projectField.hidden = showLine;
    if (showLine) projectLine.replaceChildren('Project: ', h('strong', {}, p.name), ' ✓ ', changeProject);
  }

  // --- 3. Date (defaults to today; editable for entries typed up later) ----
  const dateIn = h('input', { type: 'date', name: 'entry_date', value: d.entry_date || todayLocal(), max: todayLocal(), required: true });
  more.append(field('Date', dateIn));

  // --- 4. Type-specific questions --------------------------------------------
  const typeBox = h('div', { class: 'type-fields' });
  const peopleIn = h('input', { type: 'number', inputmode: 'numeric', min: '0', step: '1', name: 'people_served', value: d.people_served ?? '' });
  const peopleField = field('People served', peopleIn);
  steps[1].append(projectLine, projectField, typeBox, peopleField);

  // Draws the extra questions for this kind of report.
  function renderTypeFields() {
    // Remember what was typed before switching types so nothing is lost by a mis-tap.
    collectDetails();
    typeBox.replaceChildren();
    const t = TYPES[state.type];
    peopleField.hidden = !t;
    autoProject();
    if (!t) return;
    peopleField.querySelector('label').textContent = t.people;
    if (t.tip) typeBox.append(h('p', { class: 'help' }, t.tip));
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

  // Reads those extra answers into the report.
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
  steps[3].append(h('fieldset', {}, h('legend', {}, 'Location'), gpsStatus, gpsBtn), more);
  more.append(field('Place name (if the map can\'t find you)', placeIn));

  // Says whether a map spot was saved.
  function showGps() {
    gpsStatus.textContent = state.latitude !== null
      ? 'Location saved ✓'
      : 'No GPS yet. Type a place name below if GPS does not work.';
  }
  // Asks the phone where it is. If that fails, a place name is enough.
  function captureGps() {
    if (!navigator.geolocation) { gpsStatus.textContent = 'This phone has no GPS. Type a place name below.'; return; }
    gpsStatus.textContent = 'Getting location… (stand outside if you can)';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.latitude = pos.coords.latitude;
        state.longitude = pos.coords.longitude;
        state.accuracy = pos.coords.accuracy;
        showGps();
        saveDraft();
      },
      () => { gpsStatus.textContent = 'Could not get GPS. Type a place name below — that is fine.'; },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 120000 }
    );
  }
  gpsBtn.addEventListener('click', captureGps);

  // --- 6. Note --------------------------------------------------------------
  const notesIn = h('textarea', { name: 'notes', rows: '3', maxlength: '2000' }, d.notes || '');
  if (!wizard) more.append(field('Short note (optional)', notesIn));

  // --- 7. Photos with consent first -----------------------------------------
  const photoList = h('ul', { class: 'photo-list' });
  const photoSection = h('fieldset', {}, h('legend', {}, 'Photos (optional)'), photoList);

  // Draws each photo, who is in it, and whether it has been sent.
  function drawPhotos() {
    photoList.replaceChildren();
    const all = [...existingPhotos.filter((p) => !state.removed.has(p.photo_uuid)), ...state.newPhotos];
    for (const p of all) {
      const who = p.consent.pending_consent ? 'Needs consent confirmation — private' : p.consent.no_people ? (p.consent.kind === 'receipt' ? 'Receipt' : 'Place / station (no people)')
        : `${p.consent.person_name}${p.consent.is_minor ? ' (child — guardian agreed)' : ''} · ${useLabel(p.consent.permitted_uses)}`;
      const status = p.status === 'uploaded' ? 'Sent ✓' : p.status === 'error' ? (p.last_error || 'Could not send. We will try again.') : 'Not sent yet';
      const canRemove = !readOnly && p.status !== 'uploaded';
      const canRetry = !readOnly && p.status === 'error' && typeof opts.onRetryPhoto === 'function';
      photoList.append(h('li', { class: 'photo-item' },
        h('span', { class: 'thumb43' },
          h('img', { src: p.thumb, alt: 'Photo preview', width: '96', height: '72' }),
          h('span', { class: 'size-badge' }, formatBytes(p.size))),
        h('div', {}, h('strong', {}, who), h('span', {}, status)),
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
    syncAddOns(false);
  }

  const consentPanel = buildConsentPanel(async (consent, file, status) => {
    const remaining = MAX_PHOTOS - (existingPhotos.filter((p) => !state.removed.has(p.photo_uuid)).length + state.newPhotos.length);
    if (remaining <= 0) {
      status.textContent = `You already have ${MAX_PHOTOS} photos on this entry.`;
      consentPanel.hidden = true;
      return;
    }
    status.textContent = 'Making photo smaller…';
    try {
      const c = await compressPhoto(file, { crop: !(consent.no_people && consent.kind === 'receipt') });
      const stillLeft = MAX_PHOTOS - (existingPhotos.filter((p) => !state.removed.has(p.photo_uuid)).length + state.newPhotos.length);
      if (stillLeft <= 0) {
        status.textContent = `You already have ${MAX_PHOTOS} photos on this entry.`;
        consentPanel.hidden = true;
        return;
      }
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

  // --- 7b. New entry only: pick the extras this job needs, so nobody sees a photo
  // step they do not want. Receipts, photos and a note are all optional.
  if (wizard) {
    const noteField = field('Your note for this entry', notesIn);
    const box = (label, hint) => {
      const cb = h('input', { type: 'checkbox' });
      cb.addEventListener('change', () => { addOnsTouched = true; syncAddOns(false); });
      return { cb, row: h('label', { class: 'check' }, cb, h('span', {}, label, h('span', { class: 'help' }, hint))) };
    };
    const receipt = box('A photo of the receipt', 'Hold it flat. Use good light.');
    const photos = box('Photos of people or the place', 'Ask first. We ask you one question per photo.');
    const note = box('A note on this entry', 'One short line for your leader. Use the Notes tab for anything else.');
    // Called when the job type changes, when a draft comes back, and (through drawPhotos) when
    // photos are added or removed. `fresh` = the first look at this entry: only then may it
    // pre-tick boxes. After that the worker's own ticks and unticks are never changed.
    syncAddOns = (fresh) => {
      if (fresh && !addOnsTouched) {
        // School fees usually have a receipt, so that box starts ticked until the worker chooses.
        receipt.cb.checked = state.type === 'school_fees';
        if (notesIn.value.trim()) note.cb.checked = true; // text from a kept draft
      }
      const hasPhotos = existingPhotos.some((p) => !state.removed.has(p.photo_uuid)) || state.newPhotos.length > 0;
      photoSection.hidden = !(receipt.cb.checked || photos.cb.checked || hasPhotos);
      consentPanel.setMode(receipt.cb.checked && !photos.cb.checked ? 'receipt' : photos.cb.checked && !receipt.cb.checked ? 'photos' : 'both');
      noteField.hidden = !note.cb.checked;
    };
    steps[2].append(h('fieldset', { class: 'addons' }, h('legend', {}, 'What do you want to add? (all optional)'), receipt.row, photos.row, note.row), noteField, photoSection);
    noteWanted = () => note.cb.checked;
    syncAddOns(true);
  } else {
    steps[2].append(photoSection);
  }

  // --- 8. Save --------------------------------------------------------------
  const saveBtn = h('button', { type: 'submit', class: 'btn primary big' }, entry ? 'Save changes' : 'Save entry');
  const cancelBtn = h('button', { type: 'button', class: 'btn secondary big', onclick: opts.onCancel }, readOnly ? 'Back' : 'Cancel');
  const nextBtn = h('button', { type: 'button', class: 'btn primary big', onclick: () => goTo(current + 1) }, 'Next →');
  const backBtn = h('button', { type: 'button', class: 'btn secondary big', onclick: () => goTo(current - 1) }, '← Back');
  form.append(h('div', { class: 'actions' }, readOnly ? null : saveBtn, wizard ? nextBtn : null, wizard ? backBtn : null, cancelBtn));

  // Progress bar for the step-by-step new entry ("Step 2 of 4").
  const barFill = h('div', { class: 'progress-fill' });
  const stepText = h('p', { class: 'progress-text', 'aria-live': 'polite' });
  const progress = h('div', { class: 'progress', hidden: !wizard }, h('div', { class: 'progress-bar' }, barFill), stepText);

  /** Everything still missing, each tagged with the step where it is asked. */
  function problems() {
    collectDetails();
    const out = [];
    const t = TYPES[state.type];
    if (!t) out.push({ step: 0, msg: 'Choose what you are recording.' });
    if (!(ref?.projects || []).some((p) => String(p.id) === projectSel.value)) out.push({ step: 1, msg: 'Choose a project or business.' });
    const people = peopleIn.value === '' ? null : Number(peopleIn.value);
    if (t && !t.peopleOptional && people === null) out.push({ step: 1, msg: `Fill in "${t.people}".` });
    if (people !== null && !(Number.isInteger(people) && people >= 0)) out.push({ step: 1, msg: 'People must be a whole number.' });
    if (t) {
      for (const f of t.fields) {
        if (f.required && (state.details[f.key] === undefined || state.details[f.key] === '')) out.push({ step: 1, msg: `Fill in "${f.label}".` });
      }
    }
    if (!dateIn.value) out.push({ step: 3, msg: 'Choose a date.' });
    return out;
  }

  // Shows what to fix, and scrolls to that list.
  function showErrors(list) {
    if (!list.length) { errorBox.hidden = true; return; }
    errorBox.replaceChildren(h('strong', {}, 'Please fix:'), h('ul', {}, list.map((e) => h('li', {}, e.msg))));
    errorBox.hidden = false;
    if (typeof errorBox.focus === 'function') errorBox.focus();
    errorBox.scrollIntoView({ behavior: 'smooth' });
  }

  /** Moves the new-entry wizard to step i. Going forward checks the step being left. */
  function goTo(i) {
    if (!wizard) return;
    if (i < 0) { opts.onCancel(); return; }
    if (i > current) {
      const missing = problems().filter((p) => p.step <= current);
      if (missing.length) { showErrors(missing); return; }
    }
    errorBox.hidden = true;
    current = Math.min(i, steps.length - 1);
    steps.forEach((s, n) => { s.hidden = n !== current; });
    const last = current === steps.length - 1;
    saveBtn.hidden = !last;
    nextBtn.hidden = last;
    backBtn.hidden = current === 0;
    cancelBtn.hidden = current !== 0;
    if (barFill.style) barFill.style.width = `${((current + 1) / steps.length) * 100}%`;
    stepText.textContent = `Step ${current + 1} of ${steps.length}: ${STEP_TITLES[current]}`;
    if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0);
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    // The Enter key on a phone keyboard submits the form; mid-wizard that means "Next".
    if (wizard && current < steps.length - 1) { goTo(current + 1); return; }
    const errs = problems();
    if (errs.length) {
      if (wizard) { current = errs[0].step; goTo(current); }
      showErrors(errs);
      return;
    }
    errorBox.hidden = true;
    const t = TYPES[state.type];
    const project = (ref?.projects || []).find((p) => String(p.id) === projectSel.value);
    const people = peopleIn.value === '' ? null : Number(peopleIn.value);
    if (wizard) rememberProject(state.type, project.id);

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
      notes: noteWanted() ? notesIn.value.trim() : '',
      details,
      recorded_at: d.recorded_at || new Date().toISOString(),
    };
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      await opts.onSave(data, state.newPhotos, [...state.removed]);
      clearDraft();
    } catch (err) {
      saveBtn.disabled = false;
      saveBtn.textContent = entry ? 'Save changes' : 'Save entry';
      if (err && (err.code === 'LOCAL_REVISION_CONFLICT' || err.code === 'PHOTO_ALREADY_SENT' || err.code === 'PHOTO_UPLOADING')) {
        const title = err.code === 'PHOTO_ALREADY_SENT'
          ? 'Photo already sent'
          : (err.code === 'PHOTO_UPLOADING' ? 'Photo upload in progress' : 'Newer copy saved on this phone');
        errorBox.replaceChildren(
          h('strong', {}, title),
          h('p', {}, err.message),
          opts.onReload && err.code !== 'PHOTO_UPLOADING'
            ? h('button', { type: 'button', class: 'btn secondary', onclick: () => opts.onReload() }, 'Reload latest')
            : null
        );
      } else {
        errorBox.replaceChildren(`Could not save on this phone: ${err.message}. Free up some space and try again.`);
      }
      errorBox.hidden = false;
      if (typeof errorBox.focus === 'function') errorBox.focus();
    }
  });

  renderTypeFields();
  if (readOnly) form.querySelectorAll('input,select,textarea').forEach((el) => { el.disabled = true; });
  if (readOnly) gpsBtn.hidden = true;
  // Hear it: reads this step's question out loud with the phone's own voice.
  // (speechSynthesis is built into Android Chrome: nothing to download, works offline.)
  let hearRow = null;
  if (!readOnly && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const say = () => {
      const t = TYPES[state.type];
      let words;
      if (wizard && current === 0) words = 'What did you do? Tap a picture.';
      else if (t && (!wizard || current === 1)) words = [t.people, ...t.fields.filter((f) => f.type !== 'choice').map((f) => f.label)].join('. ');
      else words = wizard ? STEP_TITLES[current] : 'Fill in the boxes, then save.';
      try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(words)); } catch { /* no voice installed */ }
    };
    hearRow = h('div', { class: 'form-head' }, h('span', {}),
      h('button', { type: 'button', class: 'hear', html: `${SPEAKER}<span>Hear it</span>`, onclick: say }));
  }
  // --- Draft safety (new entries only) ---------------------------------------
  // What the worker has typed is copied to this phone as they go, so a dead battery,
  // the Back button or a closed tab does not wipe a half-finished entry. Photos are not
  // kept in the draft (they are large); the notice says so. The draft is cleared when
  // the entry is saved or the worker taps Cancel.
  const draftKey = wizard && opts.draftKey ? opts.draftKey : null;
  const draftStore = (() => { try { return window.localStorage; } catch { return null; } })();
  const clearDraft = () => { if (draftKey && draftStore) { try { draftStore.removeItem(draftKey); } catch { /* storage full or blocked */ } } };
  const saveDraft = () => {
    if (!draftKey || !draftStore || !state.type) return;
    collectDetails();
    try {
      draftStore.setItem(draftKey, JSON.stringify({
        type: state.type, details: state.details, project: projectSel.value, projectPicked,
        date: dateIn.value, people: peopleIn.value, place: placeIn.value, notes: notesIn.value,
        lat: state.latitude, lon: state.longitude, acc: state.accuracy, step: current, at: Date.now(),
      }));
    } catch { /* storage full or blocked: the form still works, there is just no draft */ }
  };
  const plainCancel = opts.onCancel;
  let draftNote = null;
  if (draftKey && draftStore) {
    let draft = null;
    try { draft = JSON.parse(draftStore.getItem(draftKey) || 'null'); } catch { draft = null; }
    if (draft && TYPES[draft.type] && Date.now() - (draft.at || 0) < 7 * 24 * 3600 * 1000) {
      state.type = draft.type;
      state.details = { ...(draft.details || {}) };
      state.latitude = draft.lat ?? null; state.longitude = draft.lon ?? null; state.accuracy = draft.acc ?? null;
      for (const r of form.querySelectorAll('input[name=entry_type]')) r.checked = r.value === draft.type;
      projectPicked = Boolean(draft.projectPicked);
      renderTypeFields();
      if (draft.project && [...projectSel.options].some((o) => o.value === String(draft.project))) projectSel.value = String(draft.project);
      showProject();
      if (draft.date) dateIn.value = draft.date;
      peopleIn.value = draft.people ?? '';
      placeIn.value = draft.place || '';
      notesIn.value = draft.notes || '';
      syncAddOns(true);
      draftNote = h('div', { class: 'fix-note', role: 'note' },
        h('strong', {}, 'We kept what you typed.'),
        h('p', {}, 'Photos were not kept. Add them again.'),
        h('button', { type: 'button', class: 'btn link', onclick: () => {
          clearDraft();
          renderForm(root, { ...opts, onCancel: plainCancel });
          root.querySelector('input, button')?.focus();
        } }, 'Start over'));
    } else if (draft) {
      clearDraft();
    }
    form.addEventListener('input', saveDraft);
    form.addEventListener('change', saveDraft);
  }
  showGps();
  // Fill GPS by itself on a new entry unless a restored draft already has a fix.
  if (!entry && !readOnly && state.latitude === null) captureGps();
  opts = { ...opts, onCancel: () => { clearDraft(); plainCancel(); } };
  cancelBtn.onclick = () => opts.onCancel();

  root.append(...[hearRow, progress, errorBox, draftNote, form].filter(Boolean));
  if (wizard) { goTo(0); if (draftNote) goTo(1); }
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
    field('How are you family to the child?', guardianRel));
  const peopleBlock = h('div', {},
    h('label', { class: 'check' }, consentBox, h('span', {}, 'They said yes. SR&C may use this photo.')),
    h('label', { class:'check' }, onlyPerson, h('span', {}, 'Only one person is in this photo, the one named below')),
    h('p', { class:'help' }, 'Group photos stay private until staff check that everyone in the photo said yes.'),
    field('Name of person in photo', nameIn),
    field('Time they said yes',consentTime,'Leave this empty if you are not sure. The photo then stays private.'),
    h('button',{type:'button',class:'btn secondary',onclick:()=>{consentTime.value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);refresh();}},'They said yes just now'),
    h('label', { class: 'check' }, minorBox, h('span', {}, 'Someone in the photo is under 18')),
    guardianBlock,
    usesBlock,
    // The escape hatch comes last, so the usual "they said yes" path is the first thing seen.
    h('label', { class:'check' }, pendingConsent, h('span', {}, 'I have not asked yet. Keep this photo private for now.')));

  // Two inputs: one opens the camera directly, one lets staff pick a saved photo (e.g. a receipt).
  const cameraIn = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
  const galleryIn = h('input', { type: 'file', accept: ALLOWED_TYPES.join(','), hidden: true });
  const takeBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => cameraIn.click() }, 'Take photo');
  const pickBtn = h('button', { type: 'button', class: 'btn secondary', 'aria-describedby': 'dz-rules', onclick: (ev) => { ev.stopPropagation(); galleryIn.click(); } }, 'Choose saved photo');
  // Tap or drop a photo here. Rules are shown up front so nobody is surprised by an error.
  const dzError = h('p', { class: 'dz-error', role: 'alert', hidden: true });
  const dropzone = h('div', { class: 'dropzone', onclick: () => { if (!pickBtn.disabled) galleryIn.click(); } },
    h('span', { class: 'dz-icon-row' },
      h('span', { class: 'dz-icon', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V5M8 9l4-4 4 4M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>' }),
      h('span', { class: 'dz-icon-word' }, 'Photo')),
    h('strong', {}, 'Drop a photo here'),
    h('span', { id: 'dz-rules', class: 'help' }, 'A photo from this phone, up to 20 MB. The phone makes it smaller.'),
    pickBtn);
  // Shows a photo problem, or hides the message.
  const showDzError = (msg) => { dzError.textContent = msg || ''; dzError.hidden = !msg; };
  let busy = false;
  for (const ev of ['dragenter', 'dragover']) {
    dropzone.addEventListener(ev, (e) => { e.preventDefault(); if (!pickBtn.disabled && !busy) dropzone.classList.add('over'); });
  }
  for (const ev of ['dragleave', 'drop']) dropzone.addEventListener(ev, () => dropzone.classList.remove('over'));
  dropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    if (busy) return;
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    const c = consent();
    if (!c) { showDzError('Answer the questions first. Then add the photo.'); return; }
    await takeFile(file, c);
  });

  // Reads the permission answers. Missing answers keep the camera shut.
  function consent() {
    // Receipts and finished stations have nobody in them: no person consent needed.
    if (receiptRadio.checked) return { no_people: true, kind: 'receipt' };
    if (siteRadio.checked) return { no_people: true, kind: 'site' };
    if (!peopleYes.checked) return null;
    if (pendingConsent.checked) return minorBox.checked ? null : { pending_consent: true, no_people: false, kind: 'person' };
    // The box shows the phone's own clock, so read it as local time (it used to be read as UTC).
    const consentStamp = consentTime.value ? Date.parse(consentTime.value) : null;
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
  // Shows the people questions only when needed, and opens the camera only when the answers are complete.
  function refresh() {
    peopleBlock.hidden = !peopleYes.checked;
    guardianBlock.hidden = !minorBox.checked;
    const ok = !busy && consent() !== null;
    takeBtn.disabled = !ok;
    pickBtn.disabled = !ok;
    if (!busy) status.textContent = ok ? '' : 'Answer the questions first. Then the camera opens.';
  }
  // The type of photo is chosen once, when the worker ticks a box on the "What do you want to add?"
  // step: only the receipt box means every photo here is a receipt (no question asked, so it can
  // never be filed as an ordinary place photo); only the photos box hides the receipt choice.
  const guidance = h('p', { class: 'help' }, PHOTO_CONSENT_GUIDANCE);
  const question = h('p', { class: 'consent-q' }, 'What is in this photo?');
  const rowPeople = h('label', { class: 'check' }, peopleYes, h('span', {}, 'People'));
  const rowReceipt = h('label', { class: 'check' }, receiptRadio, h('span', {}, 'A receipt (no people)'));
  const rowSite = h('label', { class: 'check' }, siteRadio, h('span', {}, 'A station, building or place (no people)'));
  const receiptNote = h('p', { class: 'consent-q' }, 'This photo is a receipt.');
  let mode = 'both'; // 'both' (edit screens), 'receipt' or 'photos'
  function applyMode() {
    const rec = mode === 'receipt';
    guidance.hidden = rec;
    question.hidden = rec;
    rowPeople.hidden = rec;
    rowSite.hidden = rec;
    rowReceipt.hidden = rec || mode === 'photos';
    receiptNote.hidden = !rec;
    if (rec) { peopleYes.checked = false; siteRadio.checked = false; receiptRadio.checked = true; }
    else if (mode === 'photos' && receiptRadio.checked) receiptRadio.checked = false;
  }
  const panel = h('div', { class: 'consent-panel' },
    guidance, receiptNote, question, rowPeople, rowReceipt, rowSite,
    peopleBlock, status, takeBtn, dropzone, dzError, cameraIn, galleryIn);
  panel.addEventListener('input', refresh);
  panel.addEventListener('change', refresh);

  // When a photo is chosen, keep it with the permission answers.
  const handleFile = (input) => async () => {
    const file = input.files && input.files[0];
    input.value = '';
    const c = consent();
    if (file && c) await takeFile(file, c);
  };
  // Checks the photo, then hands it over to shrink and save.
  async function takeFile(file, c) {
    if (busy) return;
    const problem = photoFileProblem(file);
    showDzError(problem);
    if (problem) return;
    busy = true;
    refresh();
    try {
      await onPhoto(c, file, status);
    } finally {
      busy = false;
      refresh();
    }
  }
  cameraIn.addEventListener('change', handleFile(cameraIn));
  galleryIn.addEventListener('change', handleFile(galleryIn));

  // Clears the permission answers so the next photo starts fresh. The narrowest use is picked again.
  panel.reset = () => {
    for (const el of [peopleYes, receiptRadio, siteRadio, consentBox, minorBox, guardianBox, pendingConsent, onlyPerson]) el.checked = false;
    consentTime.value = '';
    showDzError('');
    useRadios.forEach((r, i) => { r.checked = i === 0; }); // back to the narrowest use for every new photo
    nameIn.value = '';
    guardianName.value = '';
    guardianRel.value = '';
    applyMode();
    refresh();
  };
  panel.setMode = (m) => { mode = m; applyMode(); refresh(); };
  panel.reset();
  return panel;
}
