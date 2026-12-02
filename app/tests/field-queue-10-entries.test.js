'use strict';

/**
 * The client acceptance test, automated: "10 entries with photos in airplane
 * mode, reconnect, all 10 in admin, no loss, no duplicates" (CL-D11), and
 * "a photo that fails mid-batch retries without resending its entry" (CL-D09).
 *
 * What is real here:
 *   - the phone's queue: field-app/js/db.js and sync.js (and photos.js, which
 *     sync.js imports), loaded into Node with an in-memory IndexedDB shim;
 *   - the server: the whole Express app, started in-process on a real Postgres
 *     database, with a signed-in Field Worker (login + MFA + CSRF).
 *
 * What is a stand-in: only the radio. The phone's fetch is a function that can
 * be switched offline and can lose a response or drop a request on purpose.
 * Photos are tiny synthetic JPEGs with "no people" consent. No S3 is used (the
 * server is in its Postgres photo mode). A real phone, a real airplane-mode
 * switch and real S3 stay a human test.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// Same one-pixel JPEG the other photo tests use. Not a photo of anyone.
const TINY_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64'
);

// --- the phone's IndexedDB (same idea as field-client-sync.test.js) -----------
function makeIdbShim() {
  const stores = new Map([['entries', new Map()], ['photos', new Map()], ['meta', new Map()]]);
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
  function makeStore(name) {
    const map = stores.get(name);
    const kp = keyPaths[name];
    return {
      getAll: () => reqWrap(() => [...map.values()].map((v) => structuredClone(v))),
      get: (k) => reqWrap(() => (map.has(k) ? structuredClone(map.get(k)) : undefined)),
      put: (val, key) => reqWrap(() => { const k = kp ? val[kp] : key; map.set(k, structuredClone(val)); return k; }),
      delete: (k) => reqWrap(() => { map.delete(k); }),
      index: (idxName) => ({
        getAll: (val) => reqWrap(() => (name === 'photos' && idxName === 'by_entry'
          ? [...map.values()].filter((p) => p.entry_local_id === val).map((v) => structuredClone(v))
          : [])),
      }),
    };
  }
  const db = {
    objectStoreNames: { contains: (n) => stores.has(n) },
    createObjectStore: () => ({ createIndex: () => {} }),
    transaction: (names) => {
      const list = Array.isArray(names) ? names : [names];
      const tx = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        abort: () => { if (tx.onabort) tx.onabort(); },
        objectStore: (n) => {
          if (!list.includes(n)) throw new Error(`Store ${n} not in transaction`);
          return makeStore(n);
        },
      };
      setImmediate(() => { if (tx.oncomplete) tx.oncomplete(); });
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

// --- the phone's radio: forwards to the real server, can be cut ---------------
const origFetch = globalThis.fetch;

const radio = {
  online: true,
  log: [], // every request that was attempted: { method, path, csid, photoUuid, delivered }
  rules: [], // { match(req), mode: 'drop' | 'lose-response', left }
  reset() { this.online = true; this.log = []; this.rules = []; },
  /** mode 'drop': request never reaches the server. 'lose-response': server handles it, phone never hears. */
  inject(match, mode, times = 1) { this.rules.push({ match, mode, left: times }); },
};

let baseUrl;
let worker;
let reviewer;
let project;
let idb;
let store;
let sync;

function describeRequest(url, opts) {
  const req = { method: (opts.method || 'GET').toUpperCase(), path: url, csid: null, photoUuid: null };
  if (typeof opts.body === 'string') {
    try {
      const j = JSON.parse(opts.body);
      req.csid = j.client_submission_id || null;
      req.photoUuid = j.photo_uuid || null;
    } catch { /* not JSON */ }
  } else if (opts.body && typeof opts.body.get === 'function') {
    req.photoUuid = opts.body.get('photo_uuid') || null; // multipart photo upload
  }
  return req;
}

/** The phone's `fetch`: relative URLs go to the test server with the worker's cookies and CSRF token. */
async function phoneFetch(url, opts = {}) {
  // The test's own HTTP clients (the reviewer) use absolute URLs and go straight through.
  if (/^https?:/.test(String(url))) return origFetch(url, opts);
  const req = describeRequest(url, opts);
  const entry = { ...req, delivered: false };
  radio.log.push(entry);
  if (!radio.online) throw new TypeError('fetch failed (offline)');
  const rule = radio.rules.find((r) => r.left > 0 && r.match(req));
  if (rule) {
    rule.left -= 1;
    if (rule.mode === 'drop') throw new TypeError('fetch failed (dropped)');
  }
  const headers = {
    ...(opts.headers || {}),
    cookie: worker.client.cookieHeader(),
    'x-forwarded-for': worker.client.ip,
    accept: 'application/json',
  };
  if (!headers['X-CSRF-Token'] && !headers['x-csrf-token']) headers['x-csrf-token'] = worker.client.csrfToken;
  const res = await origFetch(baseUrl + url, { method: opts.method, headers, body: opts.body, signal: opts.signal, redirect: 'manual' });
  entry.delivered = true;
  if (rule && rule.mode === 'lose-response') {
    await res.arrayBuffer();
    throw new TypeError('fetch failed (response lost)');
  }
  return res;
}

before(async () => {
  baseUrl = await h.start();
  worker = await h.signedIn('fw-q10', ['Field Worker'], { entry: 'field' });
  reviewer = await h.signedIn('rev-q10', ['Field Reviewer']);
  project = await h.projectId('wash-stations');

  idb = makeIdbShim();
  globalThis.indexedDB = idb;
  if (!globalThis.self) globalThis.self = globalThis;
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: true, connection: null },
    configurable: true,
    writable: true,
  });
  // sync.js parks a retry timer after each pass; each scenario clears it
  // (sync.clearRetryTimer) so nothing runs behind the test's back.
  globalThis.fetch = phoneFetch;

  const base = path.resolve(__dirname, '../field-app/js');
  store = await import(pathToFileURL(path.join(base, 'db.js')).href);
  sync = await import(pathToFileURL(path.join(base, 'sync.js')).href);
});

beforeEach(() => { radio.reset(); globalThis.navigator.onLine = true; });

after(async () => {
  sync.clearRetryTimer();
  globalThis.fetch = origFetch;
  await h.stop();
});

// --- helpers ------------------------------------------------------------------

/** Saves one entry + one photo into the phone's queue, the way the form's Save does (app.js onSave). */
async function queueEntry(label, i) {
  const id = store.uuid();
  const record = {
    local_id: id,
    client_submission_id: id,
    owner_user_id: worker.user.id,
    owner_name: 'TEST Field Worker',
    server_id: null,
    version_number: null,
    review_status: null,
    created_at: new Date().toISOString(),
    data: {
      entry_type: 'visit',
      project_id: project,
      entry_date: h.today(),
      people_served: 2 + i,
      location_note: `TEST queue place ${label}-${i + 1}`,
      notes: `TEST queue entry ${label}-${i + 1} (${h.RUN})`,
      recorded_at: new Date().toISOString(),
    },
    dirty: true,
    sync_state: 'local',
    attempts: 0,
    next_try_at: null,
    last_error: null,
  };
  const photo = {
    photo_uuid: store.uuid(),
    blob: new Blob([TINY_JPEG], { type: 'image/jpeg' }),
    type: 'image/jpeg',
    size: TINY_JPEG.length,
    thumb: 'data:image/jpeg;base64,AAAA',
    width: 1,
    height: 1,
    caption: 'TEST synthetic photo',
    consent: { no_people: true, kind: 'site' }, // a place, nobody in it
    status: 'waiting',
    attempts: 0,
  };
  await store.saveEntryWithPhotos(record, [photo]);
  return { csid: id, photoUuid: photo.photo_uuid };
}

async function queueBatch(label, n) {
  const items = [];
  for (let i = 0; i < n; i += 1) items.push(await queueEntry(label, i));
  return items;
}

/** Is everything for this worker delivered? (Sent entries and uploaded photos stay on the phone as history.) */
async function queueIsEmpty() {
  const left = await sync.pendingSummary(worker.user.id);
  const entries = await store.entries.all();
  const photos = await store.photos.all();
  return left.count === 0 && left.photoCount === 0 && left.failedPhotoCount === 0
    && entries.every((e) => e.sync_state === 'synced')
    && photos.every((p) => p.status === 'uploaded');
}

/** The Sync Now button, pressed until nothing is left (bounded, so a bug fails instead of hanging). */
async function syncUntilEmpty(maxPasses = 6) {
  let passes = 0;
  while (passes < maxPasses && !(await queueIsEmpty())) {
    passes += 1;
    await sync.syncNow({ force: true });
  }
  return passes;
}

async function serverEntries(csids) {
  const { rows } = await h.db.query(
    `SELECT id, client_submission_id::text AS csid, review_status, recorded_by
       FROM field_entries WHERE client_submission_id::text = ANY($1::text[]) ORDER BY id`,
    [csids]
  );
  rows.forEach((r) => h.trackEntry(r.id));
  return rows;
}

async function serverPhotos(csids) {
  const { rows } = await h.db.query(
    `SELECT fep.photo_uuid::text AS photo_uuid, fep.entry_id, fe.client_submission_id::text AS csid
       FROM field_entry_photos fep JOIN field_entries fe ON fe.id = fep.entry_id
      WHERE fe.client_submission_id::text = ANY($1::text[])`,
    [csids]
  );
  return rows;
}

const postsFor = (csid) => radio.log.filter((r) => r.method === 'POST' && r.path === '/api/field/entries' && r.csid === csid);

function assertOnePerEntry(items, entries, photos) {
  assert.equal(entries.length, items.length, 'one row per queued entry');
  assert.equal(new Set(entries.map((e) => e.csid)).size, items.length, 'all client_submission_id values are distinct');
  assert.deepEqual(entries.map((e) => e.csid).sort(), items.map((i) => i.csid).sort(), 'exactly the queued ids');
  assert.ok(entries.every((e) => Number(e.recorded_by) === worker.user.id), 'all recorded by this worker');
  assert.equal(photos.length, items.length, 'one photo row per entry');
  assert.deepEqual(photos.map((p) => p.photo_uuid).sort(), items.map((i) => i.photoUuid).sort(), 'exactly the queued photo ids');
  assert.equal(new Set(photos.map((p) => p.entry_id)).size, items.length, 'each photo is on a different entry');
  for (const it of items) {
    const p = photos.find((x) => x.photo_uuid === it.photoUuid);
    assert.equal(p.csid, it.csid, 'each photo is linked to its own entry');
  }
}

// --- scenarios ----------------------------------------------------------------

let batch1;

test('1. offline capture: 10 entries with photos are kept on the phone and nothing reaches the server', async () => {
  radio.online = false;
  globalThis.navigator.onLine = false;
  batch1 = await queueBatch('A', 10);

  // Phone says offline: the sync pass does not even try.
  await sync.syncNow({ force: true });
  // Phone thinks it is online but the network is dead (captive portal, no signal): the pass fails, keeps everything.
  globalThis.navigator.onLine = true;
  await sync.syncNow({ force: true });
  sync.clearRetryTimer();
  assert.ok(radio.log.every((r) => !r.delivered), 'no request got through');

  assert.equal((await serverEntries(batch1.map((b) => b.csid))).length, 0, '0 entry rows on the server');
  assert.equal((await serverPhotos(batch1.map((b) => b.csid))).length, 0, '0 photo rows on the server');

  const entries = (await store.entries.all()).filter((e) => batch1.some((b) => b.csid === e.client_submission_id));
  const photos = (await store.photos.all()).filter((p) => batch1.some((b) => b.photoUuid === p.photo_uuid));
  assert.equal(entries.length, 10);
  assert.equal(photos.length, 10);
  assert.ok(entries.every((e) => !e.server_id && e.dirty), 'every entry still waits to be sent');
  assert.ok(photos.every((p) => p.status !== 'uploaded' && p.blob), 'every photo still holds its bytes');
  const left = await sync.pendingSummary(worker.user.id);
  assert.equal(left.count, 10);
  assert.equal(left.photoCount, 10);
});

test('2. reconnect: the queue drains; 10 entries and 10 photos on the server, all pending review, none twice', async () => {
  assert.ok(batch1, 'scenario 1 ran first');
  radio.online = true;
  const passes = await syncUntilEmpty();
  sync.clearRetryTimer();
  assert.ok(passes <= 2, `drained in a pass or two (took ${passes})`);

  const csids = batch1.map((b) => b.csid);
  const entries = await serverEntries(csids);
  const photos = await serverPhotos(csids);
  assertOnePerEntry(batch1, entries, photos);
  assert.ok(entries.every((e) => e.review_status === 'pending'), 'all entries wait in the review queue');

  for (const csid of csids) assert.equal(postsFor(csid).length, 1, 'each entry was sent exactly once');

  // The reviewer sees all 10 in the admin queue.
  const queue = await reviewer.client.get('/admin/review');
  assert.equal(queue.status, 200);
  for (const e of entries) assert.ok(queue.text.includes(`/admin/review/${e.id}/approve`), `entry #${e.id} is in the admin review queue`);

  // The phone's queue is empty: everything is synced and every photo is uploaded.
  assert.equal(await queueIsEmpty(), true, 'nothing left to send');
  const localPhotos = (await store.photos.all()).filter((p) => csids.includes(p.entry_local_id));
  assert.ok(localPhotos.every((p) => p.status === 'uploaded' && p.blob === null), 'photo bytes freed after upload');
});

test('3. a lost response and a failed photo: no duplicate entry, the entry is not resent for the photo, every photo stored once', async () => {
  const batch = await queueBatch('B', 10);
  const csids = batch.map((b) => b.csid);
  const entry4 = batch[3];
  const entry7 = batch[6];

  // Entry 4: the server saves it but the answer never reaches the phone.
  radio.inject((r) => r.method === 'POST' && r.path === '/api/field/entries' && r.csid === entry4.csid, 'lose-response', 1);
  // Entry 7's photo: the first upload attempt never reaches the server.
  radio.inject((r) => r.method === 'POST' && /\/photos$/.test(r.path) && r.photoUuid === entry7.photoUuid, 'drop', 1);

  await sync.syncNow({ force: true }); // pass 1: failures happen here
  sync.clearRetryTimer();

  const afterPass1 = await store.entries.get(entry4.csid);
  assert.equal(afterPass1.server_id, null, 'phone never heard the answer for entry 4');
  assert.notEqual(afterPass1.sync_state, 'synced');
  assert.equal((await serverEntries([entry4.csid])).length, 1, 'but the server already has entry 4');
  const photo7 = (await store.photos.all()).find((p) => p.photo_uuid === entry7.photoUuid);
  assert.equal(photo7.status, 'waiting', 'photo 7 waits for a retry');
  assert.ok(photo7.blob, 'photo 7 keeps its bytes');
  assert.equal(await queueIsEmpty(), false);

  // Backoff is respected: a normal (not forced) pass does not hammer the failed items.
  // The real backoff is 5 s or more; on a slow machine that can pass before
  // this line runs, so pin the retry time well ahead to keep the test steady.
  const farAhead = Date.now() + 10 * 60 * 1000;
  await store.entries.put({ ...(await store.entries.get(entry4.csid)), next_try_at: farAhead });
  await store.photos.put({ ...(await store.photos.all()).find((p) => p.photo_uuid === entry7.photoUuid), next_try_at: farAhead });
  const logBefore = radio.log.length;
  await sync.syncNow();
  sync.clearRetryTimer();
  assert.ok(!radio.log.slice(logBefore).some((r) => r.csid === entry4.csid || r.photoUuid === entry7.photoUuid),
    'an unforced pass leaves entry 4 and photo 7 alone until their backoff is over');

  const passes = await syncUntilEmpty();
  sync.clearRetryTimer();
  assert.ok(passes <= 3, `drained in a few passes (took ${passes})`);

  const entries = await serverEntries(csids);
  const photos = await serverPhotos(csids);
  assertOnePerEntry(batch, entries, photos); // no duplicate for entry 4, every photo stored exactly once
  assert.ok(entries.every((e) => e.review_status === 'pending'));

  assert.equal(postsFor(entry4.csid).length, 2, 'entry 4 was sent twice: the retry got "duplicate" and linked up');
  assert.equal(postsFor(entry7.csid).length, 1, 'entry 7 was sent exactly once');
  for (const b of batch) if (b !== entry4) assert.equal(postsFor(b.csid).length, 1, 'every other entry was sent once');

  const uploads7 = radio.log.filter((r) => r.photoUuid === entry7.photoUuid && /\/photos$/.test(r.path));
  assert.equal(uploads7.length, 2, 'photo 7 was uploaded twice: one dropped, one stored');
  assert.deepEqual(uploads7.map((r) => r.delivered), [false, true]);
  const queue = await reviewer.client.get('/admin/review');
  for (const e of entries) assert.ok(queue.text.includes(`/admin/review/${e.id}/approve`), `entry #${e.id} is in the admin review queue`);
});

// The client lets only one pass run: syncNow returns early while another pass
// is running (and a cross-tab lock guards the rest). So the second call below
// is expected to do nothing. This proves the client guard, not the server's
// own handling of a repeated POST (that is covered in field-sync.test.js).
test('4. a second Sync Now tap while a pass is running does nothing; no duplicates', async () => {
  const batch = await queueBatch('C', 6);
  const csids = batch.map((b) => b.csid);

  await Promise.all([sync.syncNow({ force: true }), sync.syncNow({ force: true })]);
  sync.clearRetryTimer();
  await syncUntilEmpty();
  sync.clearRetryTimer();

  assertOnePerEntry(batch, await serverEntries(csids), await serverPhotos(csids));
  for (const csid of csids) assert.equal(postsFor(csid).length, 1, 'each entry went out once even with two passes');
  assert.equal(await queueIsEmpty(), true);
});
