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
 *   notes    — plain-text notes from the Notes tab (key: local_id = client_note_id)
 *
 * Nothing here is ever wiped automatically. Even if the session expires or a
 * different person signs in, saved entries stay until they reach the server.
 */

const DB_NAME = 'srca-field';
const DB_VERSION = 2; // 2: adds the notes store

let dbPromise = null;

// Opens the phone's saved box. The first time, it makes shelves for reports, photos, and notes.
function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    // First open, or after an update: make any shelf that is missing. Do not wipe what is already saved.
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
      if (!db.objectStoreNames.contains('notes')) {
        db.createObjectStore('notes', { keyPath: 'local_id' }).createIndex('by_owner', 'owner_user_id');
      }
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

/** Runs fn(stores) inside a multi-store transaction and waits until it commits. */
async function withStores(names, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, mode);
    let result;
    let fnError = null;
    const map = {};
    for (const n of Array.isArray(names) ? names : [names]) map[n] = tx.objectStore(n);
    Promise.resolve(fn(Array.isArray(names) ? map : map[names], tx))
      .then((r) => { result = r; })
      .catch((err) => {
        fnError = err;
        try { tx.abort(); } catch {}
        reject(err);
      });
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(fnError || tx.error);
    tx.onabort = () => reject(fnError || tx.error || new Error('Could not save. Try again.'));
  });
}

// Uses one shelf, with the same wait-until-saved rules as using several.
function withStore(name, mode, fn) {
  return withStores(name, mode, fn);
}

export const entries = {
  all: () => withStore('entries', 'readonly', (s) => done(s.getAll())),
  get: (id) => withStore('entries', 'readonly', (s) => done(s.get(id))),
  put: (entry) => {
    entry.updated_at = new Date().toISOString();
    return withStore('entries', 'readwrite', (s) => done(s.put(entry)));
  },
  remove: (id) => withStore('entries', 'readwrite', (s) => done(s.delete(id))),
  /**
   * Applies `updater(current)` only if `current.local_revision` still matches
   * `expectedRevision`. Prevents an in-flight sync from overwriting a newer
   * local edit made while the network request was waiting.
   */
  updateIfRevision: (localId, expectedRevision, updater) =>
    withStore('entries', 'readwrite', async (s) => {
      const cur = await done(s.get(localId));
      if (!cur) return { applied: false, current: null };
      if ((cur.local_revision || 0) !== (expectedRevision || 0)) {
        return { applied: false, current: cur };
      }
      const next = updater(cur);
      if (!next) return { applied: false, current: cur };
      next.updated_at = new Date().toISOString();
      await done(s.put(next));
      return { applied: true, current: next };
    }),
  /**
   * Stores `entry` only if no record with its local_id exists yet, in one
   * transaction. Used to copy entries made on another device onto this one
   * without ever overwriting a local copy (which may hold unsent edits).
   */
  addIfAbsent: (entry) =>
    withStore('entries', 'readwrite', async (s) => {
      if (await done(s.get(entry.local_id))) return false;
      entry.updated_at = new Date().toISOString();
      await done(s.put(entry));
      return true;
    }),
};

export const notes = {
  all: () => withStore('notes', 'readonly', (s) => done(s.getAll())),
  get: (id) => withStore('notes', 'readonly', (s) => done(s.get(id))),
  put: (note) => {
    note.updated_at = new Date().toISOString();
    return withStore('notes', 'readwrite', (s) => done(s.put(note)));
  },
  remove: (id) => withStore('notes', 'readwrite', (s) => done(s.delete(id))),
  /** Marks a note sent only if it was not edited while the request was in flight. */
  markSent: (id, updatedAt) =>
    withStore('notes', 'readwrite', async (s) => {
      const cur = await done(s.get(id));
      if (!cur) return false;
      cur.synced = true; // the office has a copy now, so a later delete must reach it
      const unchanged = cur.updated_at === updatedAt;
      if (unchanged) { cur.dirty = false; cur.last_error = null; }
      await done(s.put(cur));
      return unchanged;
    }),
  /** A refusal from the office: flag the note only if it was not edited while the request was in flight. */
  markRejected: (id, updatedAt, message) =>
    withStore('notes', 'readwrite', async (s) => {
      const cur = await done(s.get(id));
      if (!cur || cur.updated_at !== updatedAt) return false;
      cur.dirty = false;
      cur.last_error = message;
      await done(s.put(cur));
      return true;
    }),
  /** Takes the office's text for a note with no unsent change of its own. */
  applyServer: (id, body) =>
    withStore('notes', 'readwrite', async (s) => {
      const cur = await done(s.get(id));
      if (!cur || cur.dirty || cur.deleted || cur.last_error || cur.body === body) return false; // a flagged note keeps the worker's own text until they save again
      cur.body = body;
      await done(s.put(cur));
      return true;
    }),
  /** Drops a sent note the office no longer has (deleted on another device), if it has no unsent change. */
  removeIfClean: (id) =>
    withStore('notes', 'readwrite', async (s) => {
      const cur = await done(s.get(id));
      if (!cur || cur.dirty || !cur.synced) return false;
      await done(s.delete(id));
      return true;
    }),
  /** Copies a note made on another device; never overwrites a local copy. */
  addIfAbsent: (note) =>
    withStore('notes', 'readwrite', async (s) => {
      if (await done(s.get(note.local_id))) return false;
      await done(s.put(note));
      return true;
    }),
};

export const photos = {
  all: () => withStore('photos', 'readonly', (s) => done(s.getAll())),
  allMeta: () =>
    withStore('photos', 'readonly', (s) => {
      if (typeof s.openCursor !== 'function') {
        return done(s.getAll()).then((rows) => rows.map((p) => ({
          photo_uuid: p.photo_uuid, entry_local_id: p.entry_local_id, status: p.status,
          size: p.size || 0, next_try_at: p.next_try_at || null, last_error: p.last_error || null, attempts: p.attempts || 0,
        })));
      }
      return new Promise((resolve, reject) => {
        const out = [];
        const req = s.openCursor();
        req.onsuccess = (ev) => {
          const cur = ev.target.result;
          if (!cur) return resolve(out);
          const p = cur.value;
          out.push({
            photo_uuid: p.photo_uuid, entry_local_id: p.entry_local_id, status: p.status,
            size: p.size || 0, next_try_at: p.next_try_at || null, last_error: p.last_error || null, attempts: p.attempts || 0,
          });
          cur.continue();
        };
        req.onerror = () => reject(req.error);
      });
    }),
  forEntry: (localId) =>
    withStore('photos', 'readonly', (s) => done(s.index('by_entry').getAll(localId))),
  put: (photo) => withStore('photos', 'readwrite', (s) => done(s.put(photo))),
  putIfExists: (photo) =>
    withStore('photos', 'readwrite', async (s) => {
      const cur = await done(s.get(photo.photo_uuid));
      if (!cur) return false;
      await done(s.put(photo));
      return true;
    }),
  remove: (uuid) => withStore('photos', 'readwrite', (s) => done(s.delete(uuid))),
};

/**
 * Atomically persists an entry and all its photo additions/removals in a
 * single IndexedDB transaction. If any write fails (e.g. QuotaExceededError),
 * the entire transaction aborts so no partial entry/photo set is saved.
 */
export function saveEntryWithPhotos(entry, newPhotos = [], removedPhotoUuids = [], expectedRevision = undefined) {
  entry.updated_at = new Date().toISOString();
  return withStores(['entries', 'photos'], 'readwrite', async ({ entries: es, photos: ps }) => {
    // The form holds a snapshot from when it opened. Sync may have created the
    // entry on the server since then: keep that server_id/version, or the next
    // POST hits the duplicate path and the edit is marked sent without being sent.
    // (A server_id the form already had keeps its own older version, so an
    // admin edit made meanwhile still shows up as a conflict, not an overwrite.)
    const cur = await done(es.get(entry.local_id));
    if (expectedRevision !== undefined) {
      if ((expectedRevision === null && cur) || (expectedRevision !== null && cur && (cur.local_revision || 0) !== expectedRevision)) {
        const err = new Error('This entry was saved in another tab while you were editing. Reload to see the newer copy.');
        err.code = 'LOCAL_REVISION_CONFLICT';
        err.current = cur;
        throw err;
      }
      if (cur && cur.review_status === 'approved' && entry.review_status !== 'approved') {
        const err = new Error('A leader approved this entry while you were editing. Reload to see the approved copy.');
        err.code = 'LOCAL_REVISION_CONFLICT';
        err.current = cur;
        throw err;
      }
    }
    if (cur && cur.server_id && !entry.server_id) {
      entry.server_id = cur.server_id;
      entry.version_number = cur.version_number;
      entry.review_status = cur.review_status;
      entry.reviewer_note = cur.reviewer_note || null;
    }
    for (const id of removedPhotoUuids) {
      const curPhoto = await done(ps.get(id));
      if (curPhoto && curPhoto.status === 'uploaded') {
        const err = new Error('A photo you tried to remove was already sent to the server. Reload to see its current status.');
        err.code = 'PHOTO_ALREADY_SENT';
        throw err;
      }
      if (curPhoto && curPhoto.status === 'uploading') {
        const err = new Error('A photo is uploading right now. Wait a moment, then save again.');
        err.code = 'PHOTO_UPLOADING';
        throw err;
      }
    }
    // Bump from the newest revision, read inside this transaction, so two saves
    // from stale snapshots can never claim the same revision.
    entry.local_revision = Math.max(entry.local_revision || 0, (cur && cur.local_revision) || 0) + 1;
    await done(es.put(entry));
    for (const p of newPhotos) {
      await done(ps.put({ ...p, entry_local_id: entry.local_id }));
    }
    for (const id of removedPhotoUuids) {
      await done(ps.delete(id));
    }
  });
}

/**
 * Recovers entries/photos left in 'syncing' or 'uploading' after a reload or
 * browser kill, preserving all blobs, UUIDs, and consent metadata.
 */
export async function recoverStuckStates() {
  return withStores(['entries', 'photos'], 'readwrite', async ({ entries: es, photos: ps }) => {
    const [allEntries, allPhotos] = await Promise.all([done(es.getAll()), done(ps.getAll())]);
    for (const e of allEntries) {
      if (e.sync_state === 'syncing') {
        e.sync_state = e.server_id ? (e.dirty ? 'local' : 'photos_waiting') : 'local';
        e.progress = null;
        e.updated_at = new Date().toISOString();
        await done(es.put(e));
      }
    }
    for (const p of allPhotos) {
      if (p.status === 'uploading') {
        p.status = 'waiting';
        await done(ps.put(p));
      }
    }
  });
}

export const meta = {
  get: (key) => withStore('meta', 'readonly', (s) => done(s.get(key))),
  set: (key, value) => withStore('meta', 'readwrite', (s) => done(s.put(value, key))),
  acquireLease: (key, owner, ttlMs = 150000) =>
    withStore('meta', 'readwrite', async (s) => {
      const now = Date.now();
      const cur = await done(s.get(key));
      if (cur && cur.owner !== owner && cur.expires_at > now) return false;
      await done(s.put({ owner, expires_at: now + ttlMs }, key));
      return true;
    }),
  releaseLease: (key, owner) =>
    withStore('meta', 'readwrite', async (s) => {
      const cur = await done(s.get(key));
      if (cur && cur.owner === owner) await done(s.delete(key));
    }),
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
