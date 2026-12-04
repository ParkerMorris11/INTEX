'use strict';
// Behavioral regression test for BUG-01: field photo selection callback
// must work for both new and existing entries and enforce the 4-photo cap.
const test = require('node:test');
const assert = require('node:assert/strict');

const { makeDomStub } = require('./helpers/fieldDomStub');

test('BUG-01: selecting a photo works on new and existing entries and enforces 4-photo cap', async () => {
  const { doc, El } = makeDomStub();
  const prevDoc = globalThis.document;
  const prevNode = globalThis.Node;
  const prevSelf = globalThis.self;
  const prevCIB = globalThis.createImageBitmap;
  const prevWin = globalThis.window;

  globalThis.document = doc;
  globalThis.Node = El;
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({ width: 800, height: 600, close() {} });
  if (!globalThis.navigator) globalThis.navigator = {};
  globalThis.window = { localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };

  try {
    const { renderForm } = await import('../field-app/js/form.js');
    const ref = { projects: [{ id: 1, name: 'Test Project', pillar_slug: 'wash' }] };
    const fakeFile = { name: 'station.jpg', type: 'image/jpeg', size: 12345 };

    // 1. New entry: add first photo
    const rootNew = doc.createElement('div');
    let savedNew = null;
    renderForm(rootNew, {
      ref,
      onSave: async (data, newPhotos, removed) => { savedNew = { data, newPhotos, removed }; },
      onCancel: () => {},
    });

    const receiptRadio = rootNew.querySelectorAll('input').find((i) => i.type === 'radio' && i.value === 'receipt');
    receiptRadio.checked = true;
    await rootNew.querySelector('.consent-panel').dispatch('change');

    const galleryIn = rootNew.querySelectorAll('input').find((i) => i.type === 'file' && !i.capture);
    galleryIn.files = [fakeFile];
    await galleryIn.dispatch('change');

    assert.equal(rootNew.querySelectorAll('.photo-item').length, 1, 'new entry should show 1 photo thumbnail');

    // Fill minimal required fields to save
    const visitRadio = rootNew.querySelectorAll('input').find((i) => i.type === 'radio' && i.value === 'visit');
    visitRadio.checked = true;
    await visitRadio.dispatch('change');
    const projSel = rootNew.querySelectorAll('select').find((s) => s.name === 'project_id');
    projSel.value = '1';
    const summaryIn = rootNew.querySelectorAll('input, textarea').find((el) => el.name === 'summary');
    if (summaryIn) summaryIn.value = 'Checked pump';
    const formEl = rootNew.querySelector('form');
    await formEl.dispatch('submit'); // step 1 -> 2
    await formEl.dispatch('submit'); // step 2 -> 3
    await formEl.dispatch('submit'); // step 3 -> save
    const errText = rootNew.querySelector('.errors')?.textContent || '';
    assert.ok(savedNew, `new entry should save (errors: ${errText})`);
    assert.equal(savedNew.newPhotos.length, 1);

    // 2. Existing entry with 3 waiting photos: add 4th, reject 5th, remove 1 then add another
    const rootExisting = doc.createElement('div');
    let savedExisting = null;
    const existingPhotos = [1, 2, 3].map((n) => ({
      photo_uuid: `existing-${n}`,
      thumb: 'data:image/jpeg;base64,AA==',
      size: 1000,
      status: 'waiting',
      consent: { no_people: true, kind: 'site' },
    }));
    renderForm(rootExisting, {
      ref,
      entry: {
        local_id: 1,
        data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-03', details: { summary: 'Checked pump' } },
      },
      existingPhotos,
      onSave: async (data, newPhotos, removed) => { savedExisting = { data, newPhotos, removed }; },
      onCancel: () => {},
    });

    const receipt2 = rootExisting.querySelectorAll('input').find((i) => i.type === 'radio' && i.value === 'receipt');
    const gallery2 = rootExisting.querySelectorAll('input').find((i) => i.type === 'file' && !i.capture);

    // Add 4th photo
    receipt2.checked = true;
    await rootExisting.querySelector('.consent-panel').dispatch('change');
    gallery2.files = [fakeFile];
    await gallery2.dispatch('change');
    assert.equal(rootExisting.querySelectorAll('.photo-item').length, 4, 'should reach 4 photos');

    // Attempt 5th photo
    receipt2.checked = true;
    await rootExisting.querySelector('.consent-panel').dispatch('change');
    gallery2.files = [fakeFile];
    await gallery2.dispatch('change');
    assert.equal(rootExisting.querySelectorAll('.photo-item').length, 4, 'cap must stay at 4 photos');

    // Remove 1 existing photo, then add 1 new photo
    const removeBtns = rootExisting.querySelectorAll('button').filter((b) => b.textContent === 'Remove');
    assert.equal(removeBtns.length, 4);
    await removeBtns[0].click();
    assert.equal(rootExisting.querySelectorAll('.photo-item').length, 3);

    receipt2.checked = true;
    await rootExisting.querySelector('.consent-panel').dispatch('change');
    gallery2.files = [fakeFile];
    await gallery2.dispatch('change');
    assert.equal(rootExisting.querySelectorAll('.photo-item').length, 4);

    const projSel2 = rootExisting.querySelectorAll('select').find((s) => s.name === 'project_id');
    if (projSel2) projSel2.value = '1';
    await rootExisting.querySelector('form').dispatch('submit');
    const errText2 = rootExisting.querySelector('.errors')?.textContent || '';
    assert.ok(savedExisting, `existing entry should save (errors: ${errText2})`);
    assert.equal(savedExisting.newPhotos.length, 2);
    assert.deepEqual(savedExisting.removed, ['existing-1']);
  } finally {
    globalThis.document = prevDoc;
    globalThis.Node = prevNode;
    globalThis.self = prevSelf;
    globalThis.createImageBitmap = prevCIB;
    globalThis.window = prevWin;
  }
});
