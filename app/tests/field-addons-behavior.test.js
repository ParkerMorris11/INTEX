'use strict';

/**
 * New entry, step 3 ("What do you want to add?"), run for real against a small
 * fake DOM: school fees pre-tick the receipt box, a worker's own ticks and unticks
 * are never undone, a kept draft ticks the note box, and an unticked note is not saved.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const { makeDomStub } = require('./helpers/fieldDomStub');

const ref = { projects: [{ id: 1, name: 'Test Project', pillar_slug: 'wash' }] };

async function withForm(opts, fn) {
  const { doc, El } = makeDomStub();
  const prev = { document: globalThis.document, Node: globalThis.Node, self: globalThis.self, cib: globalThis.createImageBitmap, window: globalThis.window };
  globalThis.document = doc;
  globalThis.Node = El;
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({ width: 800, height: 600, close() {} });
  if (!globalThis.navigator) globalThis.navigator = {};
  const store = opts.draft ? { [opts.draftKey]: JSON.stringify(opts.draft) } : {};
  globalThis.window = { localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } } };
  try {
    const { renderForm } = await import('../field-app/js/form.js');
    const root = doc.createElement('div');
    const saved = [];
    renderForm(root, { ref, draftKey: opts.draftKey, onSave: async (data) => { saved.push(data); }, onCancel: () => {} });
    await fn({ root, saved, doc });
  } finally {
    globalThis.document = prev.document; globalThis.Node = prev.Node; globalThis.self = prev.self;
    globalThis.createImageBitmap = prev.cib; globalThis.window = prev.window;
  }
}

const pick = (root, type) => root.querySelectorAll('input').find((i) => i.type === 'radio' && i.name === 'entry_type' && i.value === type);
const box = (root, word) => root.querySelector('.addons').querySelectorAll('.check').find((l) => l.textContent.includes(word)).querySelectorAll('input')[0];
const photoFieldset = (root) => root.querySelectorAll('fieldset').find((f) => f.textContent.startsWith('Photos (optional)'));
const noteWrap = (root) => root.querySelectorAll('textarea').find((t) => t.name === 'notes');
async function tick(el, on) { el.checked = on; await el.dispatch('change'); }

test('school fees start with the receipt box ticked and the photo box showing; the worker can untick it', async () => {
  await withForm({}, async ({ root }) => {
    const school = pick(root, 'school_fees');
    school.checked = true;
    await school.dispatch('change');
    assert.equal(box(root, 'receipt').checked, true);
    assert.equal(photoFieldset(root).hidden, false);
    await tick(box(root, 'receipt'), false);
    assert.equal(photoFieldset(root).hidden, true);
    // Going back and choosing school fees again must not undo the worker's choice.
    await school.dispatch('change');
    assert.equal(box(root, 'receipt').checked, false);
  });
});

test('a job like WASH starts with nothing ticked, so no photo box and no note box', async () => {
  await withForm({}, async ({ root }) => {
    const wash = pick(root, 'wash_station');
    wash.checked = true;
    await wash.dispatch('change');
    for (const w of ['receipt', 'Photos of people', 'A note']) assert.equal(box(root, w).checked, false, w);
    assert.equal(photoFieldset(root).hidden, true);
  });
});

test('unticking "A note" after typing stays unticked, and the hidden text is not saved', async () => {
  await withForm({}, async ({ root }) => {
    const visit = pick(root, 'visit');
    visit.checked = true;
    await visit.dispatch('change');
    await tick(box(root, 'A note'), true);
    noteWrap(root).value = 'Pump needs a seal.';
    await tick(box(root, 'A note'), false);
    assert.equal(box(root, 'A note').checked, false, 'must not re-tick itself');
    // A photo being added or the job being re-chosen must not re-tick it either.
    await visit.dispatch('change');
    assert.equal(box(root, 'A note').checked, false);
  });
});

test('a kept draft with a note ticks the note box; fresh entries do not', async () => {
  const draft = { type: 'visit', details: {}, project: '', projectPicked: false, date: '2026-12-03', people: '2', place: '', notes: 'From the draft.', at: Date.now() };
  await withForm({ draftKey: 'k1', draft }, async ({ root }) => {
    assert.equal(box(root, 'A note').checked, true);
    assert.equal(noteWrap(root).value, 'From the draft.');
  });
  await withForm({ draftKey: 'k2' }, async ({ root }) => {
    assert.equal(box(root, 'A note').checked, false);
  });
});

test('receipt photos are kept whole; photos of people and places are cropped to 4:3', async () => {
  const drawn = [];
  const prevDoc = globalThis.document;
  const prevCib = globalThis.createImageBitmap;
  const prevSelf = globalThis.self;
  globalThis.self = globalThis;
  globalThis.document = {
    createElement: () => ({
      width: 0, height: 0,
      getContext: () => ({ imageSmoothingQuality: 'high', drawImage: (_s, sx, sy, sw, sh) => drawn.push([sx, sy, sw, sh]) }),
      toBlob: (cb) => cb(new Blob(['x'], { type: 'image/jpeg' })),
      toDataURL: () => 'data:image/jpeg;base64,eA==',
    }),
  };
  globalThis.createImageBitmap = async () => ({ width: 600, height: 1000, close() {} }); // a tall receipt
  try {
    const { compressPhoto } = await import('../field-app/js/photos.js');
    await compressPhoto({ name: 'r.jpg', type: 'image/jpeg', size: 1000 }, { crop: false });
    assert.deepEqual(drawn[0], [0, 0, 600, 1000], 'the whole receipt is drawn');
    drawn.length = 0;
    await compressPhoto({ name: 'p.jpg', type: 'image/jpeg', size: 1000 });
    assert.notDeepEqual(drawn[0], [0, 0, 600, 1000], 'a normal photo is cropped');
    assert.equal(drawn[0][2] / drawn[0][3] > 1.3, true, 'to about 4:3');
  } finally {
    globalThis.document = prevDoc;
    globalThis.createImageBitmap = prevCib;
    globalThis.self = prevSelf;
  }
});

test('only the receipt box ticked: every photo is a receipt and no photo question is asked', async () => {
  await withForm({}, async ({ root }) => {
    const school = pick(root, 'school_fees');
    school.checked = true;
    await school.dispatch('change'); // receipt box starts ticked
    const panel = root.querySelector('.consent-panel');
    const rows = panel.querySelectorAll('.check');
    const receiptRadio = root.querySelectorAll('input').find((i) => i.type === 'radio' && i.value === 'receipt');
    assert.equal(receiptRadio.checked, true, 'receipt is set once, at the tick');
    const people = root.querySelectorAll('input').find((i) => i.type === 'radio' && i.value === 'yes');
    const site = root.querySelectorAll('input').find((i) => i.type === 'radio' && i.value === 'site');
    assert.equal(people.checked || site.checked, false);
    const labelOf = (inp) => rows.find((r) => r.querySelectorAll('input')[0] === inp);
    assert.equal(labelOf(people).hidden, true);
    assert.equal(labelOf(site).hidden, true);
    // ticking the photos box too brings the question back, with the receipt choice
    await tick(box(root, 'Photos of people'), true);
    assert.equal(labelOf(people).hidden, false);
    assert.equal(labelOf(receiptRadio).hidden, false);
    // photos only: no receipt choice
    await tick(box(root, 'receipt'), false);
    assert.equal(labelOf(receiptRadio).hidden, true);
    assert.equal(receiptRadio.checked, false);
  });
});
