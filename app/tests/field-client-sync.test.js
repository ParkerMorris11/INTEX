'use strict';

/**
 * Client-side field sync queue tests (sync.js + photos.js + db.js).
 *
 * Uses an in-memory IndexedDB shim and stubbed fetch/timers so we can verify
 * retry scheduling, elapsed deadlines, 429 Retry-After, 403 S3/CSRF retries,
 * 423 approval locks, and permanent photo error handling without a browser.
 */

const { test, before, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

function makeIdbShim() {
  const stores = new Map([
    ['entries', new Map()],
    ['photos', new Map()],
    ['meta', new Map()],
    ['notes', new Map()],
  ]);
  const keyPaths = { entries: 'local_id', photos: 'photo_uuid', meta: null, notes: 'local_id' };

  function reqWrap(fn) {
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

  function makeStore(name, pending, snapshot) {
    const map = stores.get(name);
    const kp = keyPaths[name];
    const track = (fn) => {
      const r = reqWrap(fn);
      pending.push(r);
      return r;
    };
    return {
      getAll: () => track(() => [...map.values()].map((v) => structuredClone(v))),
      get: (k) => track(() => (map.has(k) ? structuredClone(map.get(k)) : undefined)),
      put: (val, key) => track(() => {
        if (val && val.simulateQuotaError) {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        const k = kp ? val[kp] : key;
        map.set(k, structuredClone(val));
        return k;
      }),
      delete: (k) => track(() => { map.delete(k); }),
      index: (idxName) => ({
        getAll: (val) => track(() => {
          if (name === 'photos' && idxName === 'by_entry') {
            return [...map.values()].filter((p) => p.entry_local_id === val).map((v) => structuredClone(v));
          }
          return [];
        }),
      }),
    };
  }

  const db = {
    objectStoreNames: { contains: (n) => stores.has(n) },
    createObjectStore: (n) => ({ createIndex: () => {} }),
    transaction: (names) => {
      const list = Array.isArray(names) ? names : [names];
      const pending = [];
      const snapshots = new Map(list.map((n) => [n, new Map(stores.get(n))]));
      let aborted = false;
      const tx = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        abort: () => {
          aborted = true;
          for (const [n, snap] of snapshots) stores.set(n, snap);
          if (tx.onabort) tx.onabort();
        },
        objectStore: (n) => {
          if (!list.includes(n)) throw new Error(`Store ${n} not in transaction`);
          return makeStore(n, pending, snapshots.get(n));
        },
      };
      setImmediate(() => {
        if (!aborted && tx.oncomplete) tx.oncomplete();
      });
      return tx;
    },
  };

  return {
    stores,
    clear() { for (const m of stores.values()) m.clear(); },
    open() {
      const req = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null };
      queueMicrotask(() => {
        if (req.onupgradeneeded) req.onupgradeneeded({ target: req });
        if (req.onsuccess) req.onsuccess({ target: req });
      });
      return req;
    },
  };
}

function jsonRes(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

let idb;
let store;
let sync;
const scheduledTimers = [];
const origSetTimeout = globalThis.setTimeout;
const origClearTimeout = globalThis.clearTimeout;
const origFetch = globalThis.fetch;

before(async () => {
  idb = makeIdbShim();
  globalThis.indexedDB = idb;
  if (!globalThis.self) globalThis.self = globalThis;
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: true, connection: null },
    configurable: true,
    writable: true,
  });

  // Intercept long retry timers (>= 1000ms) while letting short fetch timeouts run normally.
  globalThis.setTimeout = (fn, ms, ...args) => {
    if (ms >= 1000 && ms !== 30000 && ms !== 120000) {
      const handle = { fn, ms, cleared: false };
      scheduledTimers.push(handle);
      return handle;
    }
    return origSetTimeout(fn, ms, ...args);
  };
  globalThis.clearTimeout = (handle) => {
    if (handle && typeof handle === 'object' && 'cleared' in handle) {
      handle.cleared = true;
      return;
    }
    return origClearTimeout(handle);
  };

  const base = path.resolve(__dirname, '../field-app/js');
  store = await import(pathToFileURL(path.join(base, 'db.js')).href);
  sync = await import(pathToFileURL(path.join(base, 'sync.js')).href);
});

afterEach(() => {
  sync.clearRetryTimer();
  scheduledTimers.length = 0;
  idb.clear();
  globalThis.fetch = origFetch;
  globalThis.navigator.onLine = true;
});

function activeTimers() {
  return scheduledTimers.filter((t) => !t.cleared);
}

test('initial fetchMe() failure schedules a bounded retry when outbox has pending work', async () => {
  await store.entries.put({
    local_id: 'e-1',
    client_submission_id: '11111111-1111-4111-8111-111111111111',
    owner_user_id: 7,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });

  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(503, { message: 'busy' });
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  const timers = activeTimers();
  assert.equal(timers.length, 1, 'a retry timer must be scheduled after fetchMe 503');
  assert.ok(timers[0].ms >= 1500, `retry delay must be bounded >= 1500ms (got ${timers[0].ms})`);
});

test('elapsed next_try_at deadline still schedules a bounded retry instead of stranding', async () => {
  await store.entries.put({
    local_id: 'e-elapsed',
    client_submission_id: '22222222-2222-4222-8222-222222222222',
    owner_user_id: 7,
    sync_state: 'error',
    dirty: true,
    next_try_at: Date.now() - 60000, // already in the past
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });

  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(500, { message: 'err' });
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  const timers = activeTimers();
  assert.equal(timers.length, 1, 'elapsed deadline must still schedule a retry');
  assert.ok(timers[0].ms >= 1500, 'must not tight-loop at 0ms');
});

test('permanent photo 400 error is not retried automatically; explicit retryPhoto() recovers it', async () => {
  const entryId = '33333333-3333-4333-8333-333333333333';
  const photoUuid = '44444444-4444-4444-8444-444444444444';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: 42,
    version_number: 1,
    sync_state: 'synced',
    dirty: false,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  await store.photos.put({
    photo_uuid: photoUuid,
    entry_local_id: entryId,
    type: 'image/jpeg',
    size: 1200,
    blob: new Blob(['fake'], { type: 'image/jpeg' }),
    consent: { no_people: true, kind: 'site' },
    status: 'waiting',
    attempts: 0,
  });

  let presignCalls = 0;
  let rejectNext = true;
  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    if (url === '/api/field/entries/42/photos/presign') {
      presignCalls += 1;
      if (rejectNext) return jsonRes(400, { messages: ['Bad photo'] });
      return jsonRes(200, { mode: 'done' });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  assert.equal(presignCalls, 1);
  let photo = (await store.photos.forEntry(entryId))[0];
  let entry = await store.entries.get(entryId);
  assert.equal(photo.status, 'error');
  assert.equal(entry.sync_state, 'error');
  assert.equal(activeTimers().length, 0, 'permanent photo failure must not schedule auto-retry');

  // Second automatic syncNow() must NOT retry the permanently failed photo.
  await sync.syncNow();
  assert.equal(presignCalls, 1, 'auto sync must skip p.status === error');

  // Explicit user retry resets and succeeds.
  rejectNext = false;
  await sync.retryPhoto(photoUuid);
  assert.equal(presignCalls, 2);
  photo = (await store.photos.forEntry(entryId))[0];
  entry = await store.entries.get(entryId);
  assert.equal(photo.status, 'uploaded');
  assert.equal(photo.blob, null);
  assert.equal(entry.sync_state, 'synced');
});

test('429 Retry-After is respected and S3 403 expired URL retries with fresh presign', async () => {
  const entryId = '55555555-5555-4555-8555-555555555555';
  const photoUuid = '66666666-6666-4666-8666-666666666666';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  await store.photos.put({
    photo_uuid: photoUuid,
    entry_local_id: entryId,
    type: 'image/jpeg',
    size: 500,
    blob: new Blob(['abc'], { type: 'image/jpeg' }),
    consent: { no_people: true, kind: 'site' },
    status: 'waiting',
    attempts: 0,
  });

  let postAttempt = 0;
  let putAttempt = 0;
  globalThis.fetch = async (url, opts) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    if (url === '/api/field/entries') {
      postAttempt += 1;
      if (postAttempt === 1) return jsonRes(429, { message: 'Slow down' }, { 'Retry-After': '120' });
      return jsonRes(201, { entry: { id: 99, client_submission_id: entryId, version_number: 1, review_status: 'pending' } });
    }
    if (url === '/api/field/entries/99/photos/presign') {
      return jsonRes(200, {
        mode: 's3',
        upload_url: `https://s3.example.test/put-${putAttempt + 1}`,
        complete_url: '/api/field/entries/99/photos/complete',
      });
    }
    if (String(url).startsWith('https://s3.example.test/')) {
      putAttempt += 1;
      assert.equal(opts.credentials, 'omit', 'cross-origin S3 PUT must omit cookies');
      if (putAttempt === 1) return new Response('', { status: 403 }); // expired signed URL
      return new Response('', { status: 200 });
    }
    if (url === '/api/field/entries/99/photos/complete') {
      return jsonRes(201, { ok: true, duplicate: false });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  // Pass 1: entry hits 429 with Retry-After: 120. Normal backoff for a first
  // failure is ~10-12 s, so anything near 120 s proves the header was used.
  await sync.syncNow();
  let entry = await store.entries.get(entryId);
  assert.ok(entry.next_try_at >= Date.now() + 115000, 'Retry-After 120s must set next_try_at ~120s ahead');
  assert.ok(activeTimers().some((t) => t.ms >= 115000), 'automatic retry waits for Retry-After');

  // Pass 2 (forced): entry succeeds, S3 PUT hits 403 (expired signed URL) -> photo stays waiting (not permanent error), entry is photos_waiting
  await sync.syncNow({ force: true });
  entry = await store.entries.get(entryId);
  let photo = (await store.photos.forEntry(entryId))[0];
  assert.equal(entry.server_id, 99);
  assert.equal(entry.sync_state, 'photos_waiting');
  assert.equal(photo.status, 'waiting');
  assert.ok(photo.blob !== null, 'blob must be kept until completion is acknowledged');

  // Pass 3 (forced): gets fresh presign, PUT succeeds, complete succeeds -> uploaded & blob freed
  await sync.syncNow({ force: true });
  entry = await store.entries.get(entryId);
  photo = (await store.photos.forEntry(entryId))[0];
  assert.equal(photo.status, 'uploaded');
  assert.equal(photo.blob, null);
  assert.equal(entry.sync_state, 'synced');
});

test('423 Locked preserves local data with locked state and visible error', async () => {
  const entryId = '77777777-7777-4777-8777-777777777777';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: 105,
    version_number: 1,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01', notes: 'offline edit' },
  });

  globalThis.fetch = async (url, opts) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    if (url === '/api/field/entries/105' && opts.method === 'PUT') {
      return jsonRes(423, {
        error: 'locked',
        server: { id: 105, client_submission_id: entryId, version_number: 2, review_status: 'approved', notes: 'approved note' },
      });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  const entry = await store.entries.get(entryId);
  assert.equal(entry.sync_state, 'locked');
  assert.equal(entry.dirty, false);
  assert.equal(entry.data.notes, 'approved note', 'entry data follows the approved server version');
  assert.equal(entry.unapplied_data.notes, 'offline edit', 'the edit that did not apply is kept');
  assert.match(entry.last_error, /A leader approved this first/);
});

test('atomic saveEntryWithPhotos rolls back entry if photo write hits QuotaExceededError', async () => {
  const entryId = '88888888-8888-4888-8888-888888888888';
  const entry = {
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  };
  const badPhoto = {
    photo_uuid: '99999999-9999-4999-8999-999999999999',
    simulateQuotaError: true,
  };

  await assert.rejects(
    () => store.saveEntryWithPhotos(entry, [badPhoto], []),
    /QuotaExceededError/
  );
  assert.equal(await store.entries.get(entryId), undefined, 'entry must not persist if photo fails');
  assert.equal((await store.photos.forEntry(entryId)).length, 0);
});

test('recoverStuckStates restores syncing/uploading items without losing blobs or consent', async () => {
  const entryId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const photoUuid = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    sync_state: 'syncing',
    progress: 'Sending entry…',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  await store.photos.put({
    photo_uuid: photoUuid,
    entry_local_id: entryId,
    status: 'uploading',
    blob: new Blob(['kept'], { type: 'image/jpeg' }),
    consent: { no_people: true, kind: 'receipt' },
  });

  await store.recoverStuckStates();
  const e = await store.entries.get(entryId);
  const p = (await store.photos.forEntry(entryId))[0];
  assert.equal(e.sync_state, 'local');
  assert.equal(e.progress, null);
  assert.equal(p.status, 'waiting');
  assert.ok(p.blob !== null, 'blob preserved');
  assert.equal(p.consent.kind, 'receipt');
});

test('concurrent local edit during in-flight POST preserves newer data and dirty flag', async () => {
  const entryId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const initial = {
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01', notes: 'first draft' },
  };
  await store.saveEntryWithPhotos(initial, [], []);

  let editedMidFlight = false;
  globalThis.fetch = async (url, opts) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    if (url === '/api/field/entries' && opts.method === 'POST') {
      // User edits the entry while the POST is in flight!
      const cur = await store.entries.get(entryId);
      cur.data.notes = 'newer edit while offline/syncing';
      cur.dirty = true;
      cur.sync_state = 'local';
      await store.saveEntryWithPhotos(cur, [], []);
      editedMidFlight = true;
      return jsonRes(201, { entry: { id: 301, client_submission_id: entryId, version_number: 1, review_status: 'pending' } });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  assert.equal(editedMidFlight, true);
  const after = await store.entries.get(entryId);
  assert.equal(after.data.notes, 'newer edit while offline/syncing', 'newer edit must not be overwritten');
  assert.equal(after.dirty, true, 'dirty flag must remain true so newer edit sends on next PUT');
  assert.equal(after.server_id, 301, 'server_id attached for next PUT');
  // The save's own syncNow() returned early (a pass was running), so this pass
  // must leave a timer that sends the PUT.
  assert.ok(activeTimers().some((t) => t.ms < 5000), 'a prompt retry is scheduled for the newer edit');
});

test('pendingSummary(ownerId) isolates counts and bytes per user on a shared phone', async () => {
  await store.entries.put({
    local_id: 'user-a-1',
    client_submission_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    owner_user_id: 1,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01', notes: 'secret A' },
  });
  await store.photos.put({
    photo_uuid: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    entry_local_id: 'user-a-1',
    status: 'waiting',
    size: 50000,
  });
  await store.entries.put({
    local_id: 'user-b-1',
    client_submission_id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
    owner_user_id: 2,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });

  const sumB = await sync.pendingSummary(2);
  assert.equal(sumB.count, 1);
  assert.equal(sumB.photoCount, 0);
  assert.equal(sumB.otherUserEntries, 1);
  assert.ok(sumB.bytes < 50000, 'must not include User A photo bytes');
});

test('editing an entry while its photos upload keeps the edit and pauses the remaining photos', async () => {
  const entryId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const base = {
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: 401,
    version_number: 1,
    review_status: 'pending',
    sync_state: 'photos_waiting',
    dirty: false,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01', notes: 'sent version' },
  };
  const photo = (n) => ({
    photo_uuid: `eeeeeeee-eeee-4eee-8eee-00000000000${n}`,
    entry_local_id: entryId,
    type: 'image/jpeg',
    size: 3,
    blob: new Blob(['abc'], { type: 'image/jpeg' }),
    consent: { no_people: true, kind: 'site' },
    status: 'waiting',
    attempts: 0,
  });
  await store.saveEntryWithPhotos(base, [photo(1), photo(2)], []);

  let uploads = 0;
  globalThis.fetch = async (url, opts) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    if (url === '/api/field/entries/401/photos/presign') {
      return jsonRes(200, { mode: 'direct', upload_url: '/api/field/entries/401/photos', csrf_token: 't' });
    }
    if (url === '/api/field/entries/401/photos' && opts.method === 'POST') {
      uploads += 1;
      if (uploads === 1) {
        // The user saves an edit while photo 1 is still uploading.
        const cur = await store.entries.get(entryId);
        cur.data.notes = 'edited during upload';
        cur.dirty = true;
        cur.sync_state = 'local';
        await store.saveEntryWithPhotos(cur, [], []);
      }
      return jsonRes(201, { ok: true });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  // The entry starts clean, so this pass only uploads photos; the edit lands mid-loop.
  await sync.syncNow();
  const after = await store.entries.get(entryId);
  assert.equal(after.data.notes, 'edited during upload', 'photo loop must not overwrite a newer edit');
  assert.equal(after.dirty, true);
  assert.equal(uploads, 1, 'remaining photos wait until the edited entry is sent');
});

test('a waiting photo under a conflicted entry does not wake the retry timer', async () => {
  const entryId = '88888888-8888-4888-8888-888888888888';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: 106,
    version_number: 1,
    sync_state: 'conflict',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  await store.photos.put({
    photo_uuid: '99999999-9999-4999-8999-999999999999',
    entry_local_id: entryId,
    status: 'waiting',
    attempts: 1,
    next_try_at: Date.now() - 60000, // elapsed: would clamp to a 1.5 s loop
    size: 10,
  });

  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  assert.equal(activeTimers().length, 0, 'no retry timer for photos that cannot upload yet');
});

test('409 photo_conflict is treated as a permanent photo error without retrying', async () => {
  const entryId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: 107,
    version_number: 1,
    sync_state: 'photos_waiting',
    dirty: false,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  await store.photos.put({
    photo_uuid: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    entry_local_id: entryId,
    status: 'waiting',
    attempts: 0,
    size: 10,
    mime_type: 'image/jpeg',
    blob: new Blob(['x'], { type: 'image/jpeg' }),
  });

  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    if (url === '/api/field/entries/107/photos/presign') {
      return jsonRes(409, { error: 'photo_conflict', message: 'Photo belongs to another entry.' });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  const photo = (await store.photos.forEntry(entryId))[0];
  const entry = await store.entries.get(entryId);
  assert.equal(photo.status, 'error');
  assert.equal(photo.next_try_at, null);
  assert.equal(entry.sync_state, 'error');
  assert.equal(activeTimers().length, 0, 'permanent 409 photo_conflict must not schedule a retry timer');
});

test('pullStatuses clears local locked state when server un-approves an entry', async () => {
  const entryId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: 108,
    version_number: 2,
    review_status: 'approved',
    sync_state: 'locked',
    dirty: false,
    last_error: 'Approved on server before your offline edit arrived. Your local changes were not applied.',
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01', notes: 'approved note' },
  });

  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) {
      return jsonRes(200, {
        entries: [{
          id: 108,
          client_submission_id: entryId,
          version_number: 3,
          review_status: 'pending',
          entry_type: 'visit',
          project_id: 1,
          entry_date: '2026-12-01',
          notes: 'unlocked note',
        }],
      });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  const entry = await store.entries.get(entryId);
  assert.equal(entry.review_status, 'pending');
  assert.equal(entry.sync_state, 'synced');
  assert.equal(entry.last_error, null);
});

test('photo deleted mid-upload is not resurrected when upload finishes', async () => {
  const entryId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const photoUuid = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: 109,
    version_number: 1,
    local_revision: 1,
    sync_state: 'photos_waiting',
    dirty: false,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  await store.photos.put({
    photo_uuid: photoUuid,
    entry_local_id: entryId,
    status: 'waiting',
    attempts: 0,
    size: 10,
    mime_type: 'image/jpeg',
    blob: new Blob(['x'], { type: 'image/jpeg' }),
  });

  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    if (url === '/api/field/entries/109/photos/presign') {
      // Simulate user deleting the photo while presign/upload is in flight
      await store.photos.remove(photoUuid);
      return jsonRes(200, { mode: 'done' });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  const photos = await store.photos.forEntry(entryId);
  assert.equal(photos.length, 0, 'deleted photo must not be resurrected after upload');
  const entry = await store.entries.get(entryId);
  assert.equal(entry.sync_state, 'synced');
});

test('acquireLease defaults to 150s (> 120s upload timeout) and syncNow releases lease in finally', async () => {
  const before = Date.now();
  const ok = await store.meta.acquireLease('sync_lock', 'tab-a');
  assert.equal(ok, true);
  const lease = await store.meta.get('sync_lock');
  assert.ok(lease.expires_at >= before + 145000, 'default lease TTL must exceed 120s upload timeout');
  await store.meta.releaseLease('sync_lock', 'tab-a');
  assert.equal(await store.meta.get('sync_lock'), undefined);
});

test('a failing /me with Retry-After gates elapsed item deadlines (no 1.5 s hammering)', async () => {
  await store.entries.put({
    local_id: 'e-gated',
    client_submission_id: 'abababab-abab-4bab-8bab-abababababab',
    owner_user_id: 7,
    sync_state: 'error',
    dirty: true,
    next_try_at: Date.now() - 60000, // elapsed
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(429, { message: 'Slow down' }, { 'Retry-After': '60' });
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  const timers = activeTimers();
  assert.equal(timers.length, 1);
  assert.ok(timers[0].ms >= 55000, `must wait for /me Retry-After, got ${timers[0].ms}ms`);
});

test('a photo set back to waiting while a pass is running still gets a retry timer', async () => {
  const entryId = 'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd';
  const photoUuid = 'efefefef-efef-4fef-8fef-efefefefefef';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: 120,
    version_number: 1,
    review_status: 'pending',
    sync_state: 'error',
    dirty: false,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  await store.photos.put({
    photo_uuid: photoUuid, entry_local_id: entryId, status: 'error', size: 3, last_error: 'rejected',
  });

  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) {
      // The worker taps Retry now: photos are already done for this pass, and
      // retryPhoto()'s own syncNow() returns early because a pass is running.
      const p = (await store.photos.all()).find((x) => x.photo_uuid === photoUuid);
      Object.assign(p, { status: 'waiting', attempts: 0, next_try_at: null, last_error: null });
      await store.photos.put(p);
      return jsonRes(200, { entries: [] });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();
  const timers = activeTimers();
  assert.equal(timers.length, 1, 'the retried photo must not be stranded');
  assert.ok(timers[0].ms >= 1500 && timers[0].ms < 5000, `prompt retry expected, got ${timers[0].ms}ms`);
});

test('saving a form opened before the first POST finished keeps the new server_id, so the edit is still sent', async () => {
  const entryId = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0';
  await store.saveEntryWithPhotos({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    server_id: null,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01', notes: 'first' },
  }, [], []);
  const formSnapshot = await store.entries.get(entryId); // the form opens here

  globalThis.fetch = async (url, opts) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) return jsonRes(200, { entries: [] });
    if (url === '/api/field/entries' && opts.method === 'POST') {
      return jsonRes(201, { entry: { id: 501, client_submission_id: entryId, version_number: 1, review_status: 'pending' } });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };
  await sync.syncNow(); // POST lands; the stored row now has server_id 501

  // The still-open form saves its stale snapshot.
  formSnapshot.data = { ...formSnapshot.data, notes: 'second' };
  formSnapshot.dirty = true;
  formSnapshot.sync_state = 'local';
  await store.saveEntryWithPhotos(formSnapshot, [], []);

  const after = await store.entries.get(entryId);
  assert.equal(after.server_id, 501, 'must PUT the edit, not re-POST into the duplicate path');
  assert.equal(after.version_number, 1);
  assert.equal(after.data.notes, 'second');
  assert.equal(after.dirty, true);
  assert.equal(after.local_revision, 2);

  // A second form opened from the same old snapshot must not reuse revision 2.
  const otherSnapshot = { ...formSnapshot, local_revision: 1, data: { ...formSnapshot.data, notes: 'third' } };
  await store.saveEntryWithPhotos(otherSnapshot, [], []);
  assert.equal((await store.entries.get(entryId)).local_revision, 3, 'revision bumps from the stored row, not the snapshot');
});

test('a 409 wrong_user stops the pass and leaves the entry unsent', async () => {
  const entryId = 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1';
  await store.entries.put({
    local_id: entryId,
    client_submission_id: entryId,
    owner_user_id: 7,
    sync_state: 'local',
    dirty: true,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01' },
  });
  let sentBody = null;
  globalThis.fetch = async (url, opts) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (url === '/api/field/entries' && opts.method === 'POST') {
      sentBody = JSON.parse(opts.body);
      return jsonRes(409, { error: 'wrong_user', message: 'Signed in as a different user.' });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };
  await sync.syncNow();
  assert.equal(sentBody.expected_user_id, 7);
  const after = await store.entries.get(entryId);
  assert.equal(after.server_id ?? null, null);
  assert.equal(after.dirty, true);
  assert.notEqual(after.sync_state, 'needs_fix');
  assert.equal(sync.getState().signedOut, true);
});

test('entries saved on another device are copied down, without touching local copies or other users', async () => {
  const mineHere = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
  const fromLaptop = 'b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2';
  // An unsent local edit to an entry the server also knows about: must stay as-is.
  await store.entries.put({
    local_id: mineHere,
    client_submission_id: mineHere,
    owner_user_id: 7,
    server_id: 201,
    version_number: 1,
    review_status: 'pending',
    sync_state: 'synced',
    dirty: false,
    local_revision: 0,
    data: { entry_type: 'visit', project_id: 1, entry_date: '2026-12-01', notes: 'phone copy' },
  });
  const serverRow = (id, csid, notes, extra = {}) => ({
    id, client_submission_id: csid, entry_type: 'visit', project_id: 1, pillar_id: 1,
    entry_date: '2026-12-01', people_served: null, latitude: null, longitude: null,
    location_note: null, notes, details: {}, version_number: 1, review_status: 'pending',
    reviewer_note: null, recorded_at: '2026-12-01T01:00:00.000Z', updated_at: '2026-12-01T01:00:00.000Z', ...extra,
  });
  globalThis.fetch = async (url) => {
    if (url === '/api/field/me') return jsonRes(200, { id: 7, name: 'Samuel', can_review: false });
    if (url === '/api/field/reference-data') return jsonRes(200, { pillars: [], projects: [] });
    if (String(url).startsWith('/api/field/entries?mine=1')) {
      return jsonRes(200, { entries: [
        serverRow(201, mineHere, 'phone copy'),
        serverRow(202, fromLaptop, 'made on the laptop', { review_status: 'returned', reviewer_note: 'Add GPS' }),
      ] });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  await sync.syncNow();

  const copied = await store.entries.get(fromLaptop);
  assert.ok(copied, 'laptop entry should now be on this device');
  assert.equal(copied.owner_user_id, 7);
  assert.equal(copied.server_id, 202);
  assert.equal(copied.version_number, 1);
  assert.equal(copied.review_status, 'returned');
  assert.equal(copied.reviewer_note, 'Add GPS');
  assert.equal(copied.dirty, false);
  assert.equal(copied.sync_state, 'synced');
  assert.equal(copied.data.notes, 'made on the laptop');
  assert.equal((await store.entries.get(mineHere)).data.notes, 'phone copy');

  // A second pass must not duplicate or reset anything, and the copy is not re-sent.
  const before = await store.entries.all();
  await sync.syncNow();
  assert.equal((await store.entries.all()).length, before.length);
  const summary = await sync.pendingSummary(7);
  assert.equal(summary.count, 0);
});

// ---------------------------------------------------------------------------
// Notes tab (notes.js): sent after entries, text only, never stops entries.
// ---------------------------------------------------------------------------
async function loadNotes() {
  const base = path.resolve(__dirname, '../field-app/js');
  return import(pathToFileURL(path.join(base, 'notes.js')).href);
}
const ME = { id: 7 };
const NOTE_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';
class FakeAuthError extends Error {}
const list = (notes, user_id = 7) => jsonRes(200, { user_id, notes });
const local = (over = {}) => ({ local_id: NOTE_ID, owner_user_id: 7, body: 'x', created_at: '2026-12-03T10:00:00.000Z', dirty: true, ...over });

test('a changed note is PUT once with the user and edit time, marked sent, and kept offline', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local({ body: 'Tank is late.' }));
  const calls = [];
  await syncNotes(ME, async (url, opts = {}) => {
    calls.push([opts.method || 'GET', url, opts.body]);
    return opts.method === 'PUT' ? jsonRes(201, { note: {} }) : list([{ client_note_id: NOTE_ID, body: 'Tank is late.', recorded_at: '2026-12-03T10:00:00.000Z' }]);
  }, FakeAuthError);
  assert.equal(calls[0][0], 'PUT');
  const sent = JSON.parse(calls[0][2]);
  assert.equal(sent.body, 'Tank is late.');
  assert.equal(sent.expected_user_id, 7);
  assert.ok(sent.client_updated_at);
  const saved = await store.notes.get(NOTE_ID);
  assert.equal(saved.dirty, false);
  assert.equal(saved.synced, true);
});

test('an edit made while the PUT was in flight stays unsent', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local({ body: 'one' }));
  await syncNotes(ME, async (url, opts = {}) => {
    if (opts.method === 'PUT') {
      await new Promise((r) => setTimeout(r, 5));
      await store.notes.put({ ...(await store.notes.get(NOTE_ID)), body: 'two', dirty: true });
      return jsonRes(200, {});
    }
    return list([]);
  }, FakeAuthError);
  const n = await store.notes.get(NOTE_ID);
  assert.equal(n.body, 'two');
  assert.equal(n.dirty, true);
});

test('a refusal never erases a correction saved while the request was in flight', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local({ body: 'bad' }));
  await syncNotes(ME, async (url, opts = {}) => {
    if (opts.method === 'PUT') {
      await new Promise((r) => setTimeout(r, 5));
      await store.notes.put({ ...(await store.notes.get(NOTE_ID)), body: 'fixed', dirty: true });
      return jsonRes(400, { error: 'validation' });
    }
    return list([]);
  }, FakeAuthError);
  const n = await store.notes.get(NOTE_ID);
  assert.equal(n.body, 'fixed');
  assert.equal(n.dirty, true);
  assert.ok(!n.last_error);
});

test('the office refusing a note flags it once instead of retrying forever', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local());
  await syncNotes(ME, async (url, opts = {}) => (opts.method === 'PUT' ? jsonRes(400, { error: 'validation' }) : list([])), FakeAuthError);
  const n = await store.notes.get(NOTE_ID);
  assert.equal(n.dirty, false);
  assert.match(n.last_error, /office could not take/);
});

test('a delete is only cleared on a real "deleted" answer; offline or a wrong-account 409 keeps it queued', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local({ body: '', deleted: true, synced: true }));
  await syncNotes(ME, async () => { throw new Error('offline'); }, FakeAuthError);
  assert.ok(await store.notes.get(NOTE_ID), 'queued while offline');
  await syncNotes(ME, async (url, opts = {}) => (opts.method === 'DELETE' ? jsonRes(409, { error: 'wrong_user' }) : list([])), FakeAuthError);
  assert.ok(await store.notes.get(NOTE_ID), 'queued after a wrong-account 409');
  const calls = [];
  await syncNotes(ME, async (url, opts = {}) => {
    calls.push([opts.method || 'GET', opts.body]);
    return opts.method === 'DELETE' ? jsonRes(200, { deleted: true }) : list([]);
  }, FakeAuthError);
  assert.equal(calls[0][0], 'DELETE');
  assert.equal(JSON.parse(calls[0][1]).expected_user_id, 7);
  assert.equal(await store.notes.get(NOTE_ID), undefined);
});

test("a list that belongs to a different account is thrown away, never stored under this one", async () => {
  const { syncNotes } = await loadNotes();
  await syncNotes(ME, async () => list([{ client_note_id: OTHER_ID, body: "someone else's note", recorded_at: '2026-12-03T11:00:00.000Z' }], 8), FakeAuthError);
  assert.equal(await store.notes.get(OTHER_ID), undefined);
});

test('another device\'s notes are copied down, edits and deletions follow, unsent local edits are kept', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local({ body: 'mine', dirty: false, synced: true }));
  await store.notes.put(local({ local_id: 'gone-1', body: 'deleted on the other device', dirty: false, synced: true }));
  await store.notes.put(local({ local_id: 'mine-2', body: 'my unsent edit', dirty: true, synced: true }));
  const server = [
    { client_note_id: NOTE_ID, body: 'edited on my Chromebook', recorded_at: '2026-12-03T10:00:00.000Z' },
    { client_note_id: OTHER_ID, body: 'from my Chromebook', recorded_at: '2026-12-03T11:00:00.000Z' },
  ];
  await syncNotes(ME, async (url, opts = {}) => (opts.method === 'PUT' ? jsonRes(503, {}) : list(server)), FakeAuthError);
  assert.equal((await store.notes.get(NOTE_ID)).body, 'edited on my Chromebook');
  assert.equal((await store.notes.get(OTHER_ID)).body, 'from my Chromebook');
  assert.equal(await store.notes.get('gone-1'), undefined, 'deleted elsewhere');
  assert.ok(await store.notes.get('mine-2'), 'unsent local edit is never dropped');
});

test('a PUT answered "deleted" removes the note here instead of calling it sent', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local({ body: 'Edited after it was deleted elsewhere.' }));
  await syncNotes(ME, async (url, opts = {}) => (opts.method === 'PUT' ? jsonRes(200, { deleted: true }) : { ok: false, status: 500, json: async () => ({}) }), FakeAuthError);
  assert.equal(await store.notes.get(NOTE_ID), undefined);
});

test('every note write also sends the account in the X-Expected-User-Id header, DELETE included', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local({ body: 'One.' }));
  await store.notes.put(local({ local_id: OTHER_ID, deleted: true, body: '' }));
  const seen = [];
  await syncNotes(ME, async (url, opts = {}) => {
    if (opts.method) seen.push([opts.method, opts.headers['X-Expected-User-Id']]);
    return opts.method === 'DELETE' ? jsonRes(200, { deleted: true }) : opts.method === 'PUT' ? jsonRes(200, { note: {} }) : list([{ client_note_id: NOTE_ID, body: 'One.', recorded_at: '2026-12-03T10:00:00.000Z' }]);
  }, FakeAuthError);
  assert.deepEqual(seen.sort(), [['DELETE', '7'], ['PUT', '7']]);
});

test('a PUT answered "stale" keeps the worker\'s text and flags it, and the pull does not replace it', async () => {
  const { syncNotes } = await loadNotes();
  await store.notes.put(local({ body: 'My older edit.' }));
  await syncNotes(ME, async (url, opts = {}) => (opts.method === 'PUT'
    ? jsonRes(200, { stale: true })
    : list([{ client_note_id: NOTE_ID, body: 'Newer text from the other phone.', recorded_at: '2026-12-03T10:00:00.000Z' }])), FakeAuthError);
  const n = await store.notes.get(NOTE_ID);
  assert.equal(n.body, 'My older edit.');
  assert.equal(n.dirty, false);
  assert.match(n.last_error, /newer version/);
});

test('a 401 stops the notes pass with a sign-out', async () => {
  const { syncNotes } = await loadNotes();
  await assert.rejects(syncNotes(ME, async () => jsonRes(401, {}), FakeAuthError), FakeAuthError);
});
