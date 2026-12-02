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
  ]);
  const keyPaths = { entries: 'local_id', photos: 'photo_uuid', meta: null };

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

  function makeStore(name, pending) {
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
      const tx = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        objectStore: (n) => {
          if (!list.includes(n)) throw new Error(`Store ${n} not in transaction`);
          return makeStore(n, pending);
        },
      };
      setImmediate(() => {
        if (tx.oncomplete) tx.oncomplete();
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
    if (url === '/api/field/entries?mine=1') return jsonRes(200, { entries: [] });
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
    if (url === '/api/field/entries?mine=1') return jsonRes(200, { entries: [] });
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
    if (url === '/api/field/entries?mine=1') return jsonRes(200, { entries: [] });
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
  assert.match(entry.last_error, /Approved on server/);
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
    if (url === '/api/field/entries?mine=1') return jsonRes(200, { entries: [] });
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
    if (url === '/api/field/entries?mine=1') return jsonRes(200, { entries: [] });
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
    if (url === '/api/field/entries?mine=1') {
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
    if (url === '/api/field/entries?mine=1') {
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
