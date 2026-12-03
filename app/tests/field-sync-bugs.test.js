'use strict';
// Behavioral regression tests for BUG-02, BUG-03, BUG-08, BUG-13.
const test = require('node:test');
const assert = require('node:assert/strict');

function makeIdbStub() {
  const stores = { entries: new Map(), photos: new Map(), meta: new Map() };
  function makeReq(fn) {
    const req = { result: undefined, error: null, onsuccess: null, onerror: null };
    queueMicrotask(() => {
      try {
        req.result = fn();
        if (req.onsuccess) req.onsuccess({ target: req });
      } catch (err) {
        req.error = err;
        if (req.onerror) req.onerror({ target: req });
      }
    });
    return req;
  }
  function makeStore(name) {
    const map = stores[name];
    return {
      get: (k) => makeReq(() => (map.has(k) ? structuredClone(map.get(k)) : undefined)),
      getAll: () => makeReq(() => [...map.values()].map((v) => structuredClone(v))),
      put: (v, k) => makeReq(() => {
        const key = k !== undefined ? k : (name === 'entries' ? v.local_id : v.photo_uuid);
        map.set(key, structuredClone(v));
        return key;
      }),
      delete: (k) => makeReq(() => { map.delete(k); }),
      index: () => ({
        getAll: (entryId) => makeReq(() => [...map.values()].filter((p) => p.entry_local_id === entryId).map((v) => structuredClone(v))),
      }),
    };
  }
  const db = {
    objectStoreNames: { contains: () => true },
    transaction(names) {
      const tx = {
        error: null,
        oncomplete: null,
        onerror: null,
        onabort: null,
        objectStore: (n) => makeStore(n),
      };
      // Fire oncomplete after pending microtasks drain
      setTimeout(() => { if (tx.oncomplete) tx.oncomplete(); }, 0);
      return tx;
    },
  };
  return {
    stores,
    indexedDB: {
      open() {
        const req = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null };
        queueMicrotask(() => { if (req.onsuccess) req.onsuccess({ target: req }); });
        return req;
      },
    },
  };
}

test('BUG-03 & BUG-13: saveEntryWithPhotos rejects stale local revisions and uploading/uploaded photo removals', async () => {
  const idb = makeIdbStub();
  const prevIdb = globalThis.indexedDB;
  globalThis.indexedDB = idb.indexedDB;
  try {
    const db = await import('../field-app/js/db.js');
    const entry = {
      local_id: 'e1',
      client_submission_id: 'e1',
      owner_user_id: 7,
      data: { people_served: 3 },
      local_revision: 1,
      dirty: true,
      sync_state: 'local',
    };
    await db.saveEntryWithPhotos(structuredClone(entry), [
      { photo_uuid: 'p-wait', status: 'waiting', size: 100 },
      { photo_uuid: 'p-up', status: 'uploading', size: 100 },
      { photo_uuid: 'p-done', status: 'uploaded', size: 100 },
    ], []);

    // Tab B saves revision 2 -> becomes revision 3
    const tabB = await db.entries.get('e1');
    tabB.data.people_served = 9;
    await db.saveEntryWithPhotos(tabB, [], [], tabB.local_revision);
    assert.equal((await db.entries.get('e1')).data.people_served, 9);

    // Tab A still has stale revision 2 -> must reject and preserve Tab B's 9
    await assert.rejects(
      () => db.saveEntryWithPhotos({ ...structuredClone(entry), local_revision: 2, data: { people_served: 4 } }, [], [], 2),
      (err) => err.code === 'LOCAL_REVISION_CONFLICT'
    );
    assert.equal((await db.entries.get('e1')).data.people_served, 9);

    // Save-during-sync: sync attaches server_id without bumping local_revision
    await db.entries.updateIfRevision('e1', 3, (cur) => ({ ...cur, server_id: 55, version_number: 1 }));
    const curForm = await db.entries.get('e1');
    curForm.server_id = null;
    curForm.data.people_served = 12;
    await db.saveEntryWithPhotos(curForm, [], [], 3);
    const afterSyncSave = await db.entries.get('e1');
    assert.equal(afterSyncSave.server_id, 55);
    assert.equal(afterSyncSave.data.people_served, 12);

    // BUG-13: removing uploading or uploaded photo must be refused without deleting
    await assert.rejects(
      () => db.saveEntryWithPhotos(structuredClone(afterSyncSave), [], ['p-up'], afterSyncSave.local_revision),
      (err) => err.code === 'PHOTO_UPLOADING'
    );
    await assert.rejects(
      () => db.saveEntryWithPhotos(structuredClone(afterSyncSave), [], ['p-done'], afterSyncSave.local_revision),
      (err) => err.code === 'PHOTO_ALREADY_SENT'
    );
    assert.equal((await db.photos.forEntry('e1')).length, 3);

    // Removing waiting photo succeeds
    await db.saveEntryWithPhotos(structuredClone(afterSyncSave), [], ['p-wait'], afterSyncSave.local_revision);
    assert.equal((await db.photos.forEntry('e1')).length, 2);
  } finally {
    globalThis.indexedDB = prevIdb;
  }
});

test('BUG-02 & BUG-08: duplicate POST triggers PUT/conflict/lock and fetchWithTimeout bounds body reads', async () => {
  const idb = makeIdbStub();
  const prevIdb = globalThis.indexedDB;
  const prevFetch = globalThis.fetch;
  const prevSelf = globalThis.self;
  const prevWin = globalThis.window;

  globalThis.indexedDB = idb.indexedDB;
  globalThis.self = globalThis;
  globalThis.window = { addEventListener() {} };
  if (!globalThis.navigator) globalThis.navigator = { onLine: true };

  try {
    const db = await import('../field-app/js/db.js');
    const sync = await import('../field-app/js/sync.js');

    // BUG-08: headers arrive immediately, body hangs forever -> fetchWithTimeout aborts promptly
    globalThis.fetch = (_url, opts) => Promise.resolve({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: () => new Promise((_, reject) => {
        opts.signal.addEventListener('abort', () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })));
      }),
    });
    const t0 = Date.now();
    await assert.rejects(
      () => sync.fetchWithTimeout('/api/field/me', {}, 40, (res) => res.text()),
      (err) => err.name === 'AbortError'
    );
    assert.ok(Date.now() - t0 < 500, 'body timeout must abort promptly');

    // BUG-02a: duplicate POST with version_number=1 recovers server_id and sends PUT with edited value 9
    let serverRow = { id: 101, client_submission_id: 'c1', entry_type: 'visit', project_id: 1, entry_date: '2026-12-03', people_served: 3, version_number: 1, review_status: 'pending', details: {} };
    const calls = [];
    globalThis.fetch = async (url, opts = {}) => {
      calls.push({ method: opts.method || 'GET', url });
      if (url === '/api/field/me') return new Response(JSON.stringify({ id: 7, name: 'Worker', can_review: false }), { status: 200 });
      if (url.startsWith('/api/field/entries?')) return new Response(JSON.stringify({ entries: [serverRow], has_more: false }), { status: 200 });
      if (url === '/api/field/entries' && opts.method === 'POST') {
        return new Response(JSON.stringify({ entry: serverRow, duplicate: true }), { status: 200 });
      }
      if (url === '/api/field/entries/101' && opts.method === 'PUT') {
        const body = JSON.parse(opts.body);
        assert.equal(body.version_number, 1);
        serverRow = { ...serverRow, people_served: body.people_served, version_number: 2 };
        return new Response(JSON.stringify({ entry: serverRow }), { status: 200 });
      }
      throw new Error(`Unexpected fetch ${opts.method} ${url}`);
    };

    await db.saveEntryWithPhotos({
      local_id: 'c1', client_submission_id: 'c1', owner_user_id: 7,
      server_id: null, version_number: null, dirty: true, sync_state: 'local',
      data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-03', people_served: 9, details: {} },
    }, [], []);

    await sync.syncNow();
    sync.clearRetryTimer();
    const afterPut = await db.entries.get('c1');
    assert.equal(afterPut.sync_state, 'synced');
    assert.equal(afterPut.dirty, false);
    assert.equal(afterPut.server_id, 101);
    assert.equal(serverRow.people_served, 9);
    assert.ok(calls.some((c) => c.method === 'PUT' && c.url === '/api/field/entries/101'));

    // BUG-02b: duplicate POST when server already moved to version_number=2 -> conflict, not silent overwrite
    serverRow = { id: 102, client_submission_id: 'c2', entry_type: 'visit', project_id: 1, entry_date: '2026-12-03', people_served: 5, version_number: 2, review_status: 'pending', details: {} };
    await db.saveEntryWithPhotos({
      local_id: 'c2', client_submission_id: 'c2', owner_user_id: 7,
      server_id: null, version_number: null, dirty: true, sync_state: 'local',
      data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-03', people_served: 9, details: {} },
    }, [], []);
    await sync.syncNow();
    sync.clearRetryTimer();
    const conflictEntry = await db.entries.get('c2');
    assert.equal(conflictEntry.sync_state, 'conflict');
    assert.equal(conflictEntry.data.people_served, 9);
    assert.equal(conflictEntry.server_copy.people_served, 5);
  } finally {
    globalThis.indexedDB = prevIdb;
    globalThis.fetch = prevFetch;
    globalThis.self = prevSelf;
    globalThis.window = prevWin;
  }
});
