/**
 * db.js — the phone's outbox, stored in IndexedDB.
 *
 * Why a hand-written wrapper instead of Dexie: Dexie is ~90 KB and the whole
 * field app has to stay under 300 KB on prepaid Solomon Islands data. We only
 * need get/put/delete/list on three stores, which is ~100 lines.
 *
 * Stores:
 *   entries  — one record per field entry (key: local_id = client_submission_id)
 *   photos   — compressed photo blobs + consent, uploaded one at a time (key: photo_uuid)
 *   meta     — small key/value things: signed-in user, reference data, settings
 *
 * Nothing here is ever wiped automatically. Even if the session expires or a
 * different person signs in, saved entries stay until they reach the server.
 */

const DB_NAME = 'srca-field';
const DB_VERSION = 1;

let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('entries')) {
        const entries = db.createObjectStore('entries', { keyPath: 'local_id' });
        entries.createIndex('by_owner', 'owner_user_id');
      }
      if (!db.objectStoreNames.contains('photos')) {
        const photos = db.createObjectStore('photos', { keyPath: 'photo_uuid' });
        photos.createIndex('by_entry', 'entry_local_id');
      }
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

/** Turns an IDBRequest into a promise. */
function done(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Runs fn(store) inside a transaction and waits until it is committed to disk. */
async function withStore(name, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode);
    let result;
    Promise.resolve(fn(tx.objectStore(name)))
      .then((r) => { result = r; })
      .catch(reject);
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

export const entries = {
  all: () => withStore('entries', 'readonly', (s) => done(s.getAll())),
  get: (id) => withStore('entries', 'readonly', (s) => done(s.get(id))),
  put: (entry) => {
    entry.updated_at = new Date().toISOString();
    return withStore('entries', 'readwrite', (s) => done(s.put(entry)));
  },
  remove: (id) => withStore('entries', 'readwrite', (s) => done(s.delete(id))),
};

export const photos = {
  all: () => withStore('photos', 'readonly', (s) => done(s.getAll())),
  forEntry: (localId) =>
    withStore('photos', 'readonly', (s) => done(s.index('by_entry').getAll(localId))),
  put: (photo) => withStore('photos', 'readwrite', (s) => done(s.put(photo))),
  remove: (uuid) => withStore('photos', 'readwrite', (s) => done(s.delete(uuid))),
};

export const meta = {
  get: (key) => withStore('meta', 'readonly', (s) => done(s.get(key))),
  set: (key, value) => withStore('meta', 'readwrite', (s) => done(s.put(value, key))),
};

/**
 * UUID v4 for client_submission_id and photo_uuid. crypto.randomUUID exists on
 * modern Android Chrome over HTTPS; the fallback covers older WebViews.
 */
export function uuid() {
  if (self.crypto && crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * Asks the browser not to evict our data when the phone is low on space.
 * Chrome grants this to installed PWAs; elsewhere it's a harmless no-op.
 */
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch { /* not supported */ }
  return false;
}
