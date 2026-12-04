/**
 * sync.js — sends the outbox to the server when there is signal.
 *
 * When it runs: app open, the phone coming back online, the app coming back
 * to the foreground, the Sync Now button, and a Background Sync nudge from the
 * service worker where Android supports it. Android stops web apps that are
 * force-closed, so "sync on open" + the button are the honest guarantee.
 *
 * Order of work (cheap and important first, so metrics land even on 2G):
 *   1. Entry JSON (< 5 KB each): POST new ones, PUT edited ones.
 *   2. Photos, one at a time, each with its own status.
 *   3. Pull review status (pending / approved / returned) for my entries.
 *
 * Safety rules:
 *   - Only entries tagged with the signed-in user's id are sent. If someone
 *     else signs in on a shared phone, the first person's entries wait for them.
 *   - 401 pauses everything and keeps all data ("sign in to sync").
 *   - 409 means someone else changed the record: mark it Conflict and let the
 *     worker choose (conflicts.js). Never overwrite silently.
 *   - Network/server errors retry with exponential backoff.
 */

import * as store from './db.js';
import { uploadPhoto, AuthError, parseRetryAfterMs } from './photos.js';
import { syncNotes } from './notes.js';

const listeners = new Set();
const state = {
  running: false,
  online: typeof navigator !== 'undefined' && 'onLine' in navigator ? navigator.onLine : true,
  signedOut: false,
  wifiBlocked: false,
  message: '',
  lastSyncAt: null,
};
let retryTimer = null;
let fetchMeFailures = 0;
let nextFetchMeRetryAt = null;

// Call me when send status changes. The return function stops listening.
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
// Tells every listener the latest send status.
function emit() { for (const fn of listeners) fn({ ...state }); }
// A copy of the current send status.
export function getState() { return { ...state }; }

/** fetch with a timeout covering both headers and optional body consumption. */
export async function fetchWithTimeout(url, opts = {}, ms = 30000, consume = null) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { credentials: 'same-origin', ...opts, signal: ctrl.signal });
    if (typeof consume === 'function') return await consume(res);
    return res;
  } finally {
    clearTimeout(t);
  }
}

// Asks the server for JSON, and gives up if it takes too long.
async function fetchJsonWithTimeout(url, opts = {}, ms = 30000) {
  return fetchWithTimeout(url, opts, ms, async (res) => {
    let json = null;
    try {
      const text = await res.text();
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { res, json };
  });
}

// ---------------------------------------------------------------------------
// Wi-Fi only (saves prepaid data). navigator.connection.type is only on
// Android Chrome; where it's missing we can't tell, so we don't block.
// ---------------------------------------------------------------------------
export async function getWifiOnly() { return (await store.meta.get('wifi_only')) === true; }
// Remembers "send photos on Wi-Fi only" and updates the screen.
export async function setWifiOnly(on) { await store.meta.set('wifi_only', !!on); emit(); }

// True when this phone says it is using mobile data, not Wi-Fi.
function onMobileData() {
  const c = navigator.connection;
  if (!c || !c.type) return false;
  return !['wifi', 'ethernet'].includes(c.type);
}

// ---------------------------------------------------------------------------
// Outbox helpers
// ---------------------------------------------------------------------------

/** Does this entry still need its JSON sent? */
function needsSend(e) {
  return e.sync_state !== 'conflict' && e.sync_state !== 'needs_fix' && e.sync_state !== 'locked' && (!e.server_id || e.dirty);
}

// Waits longer after each failed try, so we do not hammer a weak link.
function backoffMs(attempts) {
  // 5s, 10s, 20s … capped at 10 minutes, plus jitter so phones don't stampede.
  return Math.min(600000, 5000 * 2 ** Math.min(attempts, 7)) + Math.floor(Math.random() * 2000);
}

/** How many entries/photos are waiting for the current user and how many bytes they'll cost. */
export async function pendingSummary(ownerId) {
  const meId = ownerId !== undefined ? ownerId : (await store.meta.get('me'))?.id ?? null;
  const [entries, photos] = await Promise.all([store.entries.all(), store.photos.allMeta()]);
  const ownedIds = new Set();
  let count = 0;
  let bytes = 0;
  let otherUserEntries = 0;
  for (const e of entries) {
    if (meId !== null && e.owner_user_id !== meId) {
      if (needsSend(e) || e.sync_state === 'conflict' || e.sync_state === 'needs_fix' || e.sync_state === 'error' || e.sync_state === 'photos_waiting') {
        otherUserEntries += 1;
      }
      continue;
    }
    if (meId === null) continue;
    ownedIds.add(e.local_id);
    if (needsSend(e) || e.sync_state === 'conflict' || e.sync_state === 'needs_fix' || e.sync_state === 'locked' || e.sync_state === 'error') {
      count += 1;
      bytes += new Blob([JSON.stringify(e.data)]).size;
    }
  }
  let photoCount = 0;
  let failedPhotoCount = 0;
  for (const p of photos) {
    if (!ownedIds.has(p.entry_local_id)) continue;
    if (p.status === 'error') { failedPhotoCount += 1; }
    else if (p.status !== 'uploaded') { photoCount += 1; bytes += p.size || 0; }
  }
  return { count, photoCount, failedPhotoCount, bytes, otherUserEntries };
}

/** Who is signed in right now (server truth). Cached so offline entries can be tagged. */
async function fetchMe() {
  const { res, json: me } = await fetchJsonWithTimeout('/api/field/me');
  if (res.status === 401) throw new AuthError();
  if (!res.ok) {
    const err = new Error('Could not send. We will try again.');
    err.status = res.status;
    err.retryAfterMs = parseRetryAfterMs(res);
    throw err;
  }
  if (!me) throw new Error('Could not send. We will try again.');
  // Never let an in-flight sync restore an identity that was just signed out.
  const pl = await store.meta.get('pending_logout');
  if (pl) {
    if (pl.userId && me && me.id !== pl.userId) {
      await store.meta.set('pending_logout', null).catch(() => {});
    } else {
      throw new AuthError();
    }
  }
  await store.meta.set('me', me);
  return me;
}

/** Refreshes dropdown data for offline use. Failure is fine: we keep the old copy. */
export async function refreshReferenceData() {
  try {
    const { res, json: data } = await fetchJsonWithTimeout('/api/field/reference-data');
    if (!res.ok || !data) return null;
    await store.meta.set('reference', data);
    return data;
  } catch {
    return null;
  }
}

// Copies the office id and review result onto the phone's report.
function applyServer(e, server) {
  e.server_id = server.id;
  e.version_number = server.version_number;
  e.review_status = server.review_status;
  e.reviewer_note = server.reviewer_note || null;
}

/** Converts a server row back into the phone's `data` shape (used for "Use server version"). */
export function serverToData(s) {
  return {
    entry_type: s.entry_type,
    project_id: s.project_id,
    pillar_id: s.pillar_id,
    entry_date: s.entry_date,
    people_served: s.people_served,
    latitude: s.latitude,
    longitude: s.longitude,
    location_note: s.location_note || '',
    notes: s.notes || '',
    details: s.details || {},
    recorded_at: s.recorded_at,
  };
}

// Sends one saved report to the office.
async function sendEntry(e) {
  const sentRevision = e.local_revision || 0;
  await store.entries.updateIfRevision(e.local_id, sentRevision, (cur) => {
    cur.sync_state = 'syncing';
    cur.progress = 'Sending entry…';
    return cur;
  });
  emit();

  // expected_user_id: the server refuses (409 wrong_user) if the session cookie
  // now belongs to someone else, e.g. another tab signed in mid-pass.
  const body = { ...e.data, client_submission_id: e.client_submission_id, expected_user_id: e.owner_user_id };
  const { res, json } = !e.server_id
    ? await fetchJsonWithTimeout('/api/field/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    : await fetchJsonWithTimeout(`/api/field/entries/${e.server_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      // resolution is only set right after the worker picked a side on the
      // "Two versions" screen; it tells the server to close that conflict.
      body: JSON.stringify({ ...body, version_number: e.version_number, ...(e.resolution ? { resolution: e.resolution } : {}) }),
    });

  if (res.status === 401) throw new AuthError();
  // Signed in as someone else now: stop this pass without touching the entry.
  if (res.status === 409 && json && json.error === 'wrong_user') throw new AuthError();
  if (!(res.ok && json && json.entry) && !(res.status === 409 && json && json.server)
    && !(res.status === 423 && json && json.server)
    && !(res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429)) {
    const err = new Error((json && json.message) || 'Could not send. We will try again.');
    err.status = res.status;
    err.retryAfterMs = parseRetryAfterMs(res);
    throw err;
  }

  let needsPutAfterDuplicate = false;
  const outcome = await store.entries.updateIfRevision(e.local_id, sentRevision, (cur) => {
    if (res.ok && json && json.entry) {
      if (!e.server_id && json.duplicate) {
        // BUG-02: duplicate POST means an earlier create committed, NOT that
        // the current payload was applied. Recover identity/version and
        // either lock, surface a conflict, or follow up with an optimistic PUT.
        if (json.entry.review_status === 'approved') {
          cur.unapplied_data = cur.data;
          applyServer(cur, json.entry);
          cur.data = serverToData(json.entry);
          cur.server_copy = json.entry;
          cur.resolution = null;
          cur.dirty = false;
          cur.sync_state = 'locked';
          cur.last_error = 'A leader approved this first. Your change was not saved.';
        } else if ((json.entry.version_number || 1) > 1) {
          cur.server_id = json.entry.id;
          cur.version_number = json.entry.version_number;
          cur.review_status = json.entry.review_status;
          cur.reviewer_note = json.entry.reviewer_note || null;
          cur.sync_state = 'conflict';
          cur.server_copy = json.entry;
        } else {
          cur.server_id = json.entry.id;
          cur.version_number = json.entry.version_number;
          cur.review_status = json.entry.review_status;
          cur.reviewer_note = json.entry.reviewer_note || null;
          cur.sync_state = 'local';
          needsPutAfterDuplicate = true;
        }
      } else {
        applyServer(cur, json.entry);
        cur.resolution = null;
        cur.dirty = false;
        cur.attempts = 0;
        cur.last_error = null;
        cur.sync_state = 'synced';
      }
    } else if (res.status === 409 && json && json.server) {
      cur.sync_state = 'conflict';
      cur.server_copy = json.server;
    } else if (res.status === 423 && json && json.server) {
      // Approved while we were offline. The approved server copy becomes the
      // entry's data (applyServer moves version_number up to it, so keeping our
      // older numbers would later resend them over a reviewer's correction).
      // The edit that didn't apply is kept in unapplied_data, never thrown away.
      cur.unapplied_data = cur.data;
      applyServer(cur, json.server);
      cur.data = serverToData(json.server);
      cur.server_copy = json.server;
      cur.resolution = null;
      cur.dirty = false;
      cur.sync_state = 'locked';
      cur.last_error = 'A leader approved this first. Your change was not saved.';
    } else {
      cur.sync_state = 'needs_fix';
      cur.last_error = (json && (json.messages ? json.messages.join(' ') : json.message)) || 'Could not send. Please check this entry.';
    }
    cur.progress = null;
    return cur;
  });

  // If the user edited the entry while this request was in flight, preserve
  // their newer local data and dirty flag, and only attach server_id/version.
  if (!outcome.applied && outcome.current && res.ok && json && json.entry) {
    const cur = outcome.current;
    await store.entries.updateIfRevision(e.local_id, cur.local_revision || 0, (latest) => {
      if (!latest.server_id) latest.server_id = json.entry.id;
      latest.version_number = (!e.server_id && json.duplicate && (json.entry.version_number || 1) > 1)
        ? 1
        : json.entry.version_number;
      latest.progress = null;
      return latest;
    });
  }
  emit();
  if (needsPutAfterDuplicate && outcome.applied && outcome.current) {
    return sendEntry(outcome.current);
  }
}

// Sends the photos that belong to that report.
async function sendPhotos(e, me) {
  const allPhotos = await store.photos.forEntry(e.local_id);
  const retryable = allPhotos.filter((p) => p.status !== 'uploaded' && p.status !== 'error');
  if (!retryable.length) {
    // Update entry state if permanent failures remain.
    const failed = allPhotos.filter((p) => p.status === 'error');
    if (failed.length && e.sync_state !== 'error' && e.sync_state !== 'locked') {
      await store.entries.updateIfRevision(e.local_id, e.local_revision || 0, (cur) => {
        cur.sync_state = 'error';
        cur.last_error = 'A photo did not send. Open the entry to try again.';
        return cur;
      });
    }
    return;
  }
  // If the entry is already approved on the server and the user cannot review,
  // don't send new photos that will just receive 423 Locked.
  if (e.review_status === 'approved' && !me?.can_review) {
    for (const p of retryable) {
      p.status = 'error';
      p.next_try_at = null;
      p.last_error = 'A leader already approved this. New photos can\'t be added.';
      await store.photos.put(p);
    }
    await store.entries.updateIfRevision(e.local_id, e.local_revision || 0, (cur) => {
      cur.progress = null;
      cur.sync_state = 'locked';
      cur.last_error = 'A leader already approved this. Some photos were not added.';
      return cur;
    });
    emit();
    return;
  }

  const total = retryable.length;
  let i = 0;
  for (const p of retryable) {
    i += 1;
    if (p.next_try_at && p.next_try_at > Date.now()) continue;
    // Never write the stale `e` back: the user may have edited the entry while
    // an earlier photo was uploading. If they did, stop here; the next pass
    // sends the newer entry first, then the remaining photos.
    const marked = await store.entries.updateIfRevision(e.local_id, e.local_revision || 0, (cur) => {
      cur.sync_state = 'syncing';
      cur.progress = `Uploading photo ${i} of ${total}`;
      return cur;
    });
    if (!marked.applied) break;
    p.status = 'uploading';
    if (!(await store.photos.putIfExists(p))) continue;
    emit();
    try {
      await uploadPhoto(e.server_id, p, fetchWithTimeout);
      p.status = 'uploaded';
      p.blob = null; // free phone storage; the thumbnail stays for the list
      p.last_error = null;
      p.next_try_at = null;
    } catch (err) {
      if (err instanceof AuthError) { p.status = 'waiting'; await store.photos.putIfExists(p); throw err; }
      p.attempts = (p.attempts || 0) + 1;
      p.status = err.permanent ? 'error' : 'waiting';
      p.last_error = err.permanent
        ? 'Photo not sent. Tap Retry or remove it.'
        : (err.name === 'AbortError' ? 'Connection too slow. We will try again.' : 'Could not send. We will try again.');
      const delay = err.retryAfterMs || backoffMs(p.attempts);
      p.next_try_at = err.permanent ? null : Date.now() + delay;
    }
    await store.photos.putIfExists(p);
    emit();
  }
  const left = (await store.photos.forEntry(e.local_id)).filter((p) => p.status !== 'uploaded');
  const failed = left.filter((p) => p.status === 'error');
  await store.entries.updateIfRevision(e.local_id, e.local_revision || 0, (cur) => {
    cur.progress = null;
    if (cur.sync_state === 'syncing') {
      if (failed.length) cur.sync_state = 'error';
      else if (left.length) cur.sync_state = 'photos_waiting';
      else cur.sync_state = 'synced';
    }
    if (failed.length) cur.last_error = 'A photo did not send. Open the entry to try again.';
    else if (left.length) cur.last_error = 'Entry sent. Some photos are not sent yet.';
    else if (cur.sync_state !== 'locked') cur.last_error = null;
    return cur;
  });
}

/** Pulls review status (and admin edits) for my entries that aren't being edited here. */
async function pullStatuses(me) {
  const cursorKey = `status_cursor_${me.id}`;
  let cursor = await store.meta.get(cursorKey);
  if (!cursor || !cursor.updated_since) {
    cursor = { updated_since: '1970-01-01T00:00:00.000Z', after_id: 0 };
  }

  for (let pageNum = 0; pageNum < 50; pageNum += 1) {
    const qs = `mine=1&limit=300&updated_since=${encodeURIComponent(cursor.updated_since)}&after_id=${encodeURIComponent(cursor.after_id ?? 0)}`;
    const { res, json } = await fetchJsonWithTimeout(`/api/field/entries?${qs}`);
    if (res.status === 401) throw new AuthError();
    if (!res.ok || !json || !Array.isArray(json.entries)) return;
    const serverRows = json.entries;
    if (!serverRows.length) break;

    const byCsid = new Map(serverRows.map((s) => [s.client_submission_id, s]));
    const allLocal = await store.entries.all();
    for (const e of allLocal) {
      const s = byCsid.get(e.client_submission_id);
      if (!s || e.owner_user_id !== me.id) continue;
      if (e.dirty || e.sync_state === 'conflict') continue; // local edits win until sent
      const unlocked = e.sync_state === 'locked' && s.review_status !== 'approved';
      if (e.sync_state === 'locked' && !unlocked) continue;
      const changed = s.version_number !== e.version_number || s.review_status !== e.review_status || (s.reviewer_note || null) !== e.reviewer_note;
      if (!changed && !unlocked) continue;
      await store.entries.updateIfRevision(e.local_id, e.local_revision || 0, (cur) => {
        if (cur.dirty || cur.sync_state === 'conflict') return null;
        const curUnlocked = cur.sync_state === 'locked' && s.review_status !== 'approved';
        if (cur.sync_state === 'locked' && !curUnlocked) return null;
        if (s.version_number > (cur.version_number || 0)) cur.data = serverToData(s); // an admin edited it
        applyServer(cur, s);
        if (curUnlocked) {
          cur.sync_state = 'synced';
          cur.last_error = null;
        }
        return cur;
      });
    }

    // Entries this person saved on ANOTHER device (laptop, second phone) are on
    // the server but not in this browser's IndexedDB. Copy them down so "My
    // entries" is the same everywhere. Photos stay on the server: downloading
    // them would cost prepaid data, and the entry itself is what workers check.
    const local = new Set(allLocal.map((e) => e.client_submission_id));
    for (const s of serverRows) {
      if (!s.client_submission_id || local.has(s.client_submission_id)) continue;
      const e = {
        local_id: s.client_submission_id, // same rule as a new entry: local_id = csid
        client_submission_id: s.client_submission_id,
        owner_user_id: me.id,
        owner_name: me.name,
        data: serverToData(s),
        dirty: false,
        sync_state: 'synced',
        local_revision: 0,
        attempts: 0,
        last_error: null,
        created_at: s.recorded_at || s.updated_at || new Date().toISOString(),
        from_other_device: true,
      };
      applyServer(e, s);
      await store.entries.addIfAbsent(e);
    }

    if (json.next_cursor) {
      cursor = json.next_cursor;
      await store.meta.set(cursorKey, cursor);
    }
    if (!json.has_more) break;
  }
}

const MIN_RETRY_DELAY_MS = 1500;

// Stops the wait-and-try-again clock.
export function clearRetryTimer() {
  clearTimeout(retryTimer);
  retryTimer = null;
}

// Picks a later time to try sending again.
function scheduleRetry(entries, photos, meId = null) {
  clearRetryTimer();
  if (state.signedOut || state.online === false) return;

  const now = Date.now();
  // Every item that can still make progress wakes the timer at its own deadline,
  // or soon if it has none (e.g. Retry/Save tapped while a pass was already
  // running, so that pass's syncNow() returned early). Never sooner than 1.5 s.
  const times = [];
  // Remembers a time to wake up. Never sooner than a second and a half.
  const wakeAt = (t) => times.push(Math.max(now + MIN_RETRY_DELAY_MS, t || now));

  for (const e of entries) {
    if (meId !== null && e.owner_user_id !== meId) continue;
    if (!needsSend(e)) continue;
    wakeAt(e.next_try_at);
  }

  const entryById = new Map(entries.map((e) => [e.local_id, e]));
  for (const p of photos) {
    if (p.status !== 'waiting' && p.status !== 'uploading') continue;
    const parent = entryById.get(p.entry_local_id);
    if (meId !== null && (!parent || parent.owner_user_id !== meId)) continue;
    // Photos only upload once their entry is on the server and settled. A photo
    // under a conflict/locked/needs_fix/unsent entry can't make progress, so it
    // must not keep waking the timer (an elapsed next_try_at would loop every 1.5 s).
    if (!parent || !parent.server_id || parent.dirty
      || ['conflict', 'locked', 'needs_fix'].includes(parent.sync_state)) continue;
    wakeAt(p.next_try_at);
  }

  if (!times.length) return;
  let wake = Math.min(...times);
  // While /me is failing (e.g. 429 Retry-After: 60) nothing can sync, so its
  // backoff gates every item: elapsed item deadlines must not re-hit /me early.
  if (nextFetchMeRetryAt) wake = Math.max(wake, nextFetchMeRetryAt);
  const delay = Math.max(MIN_RETRY_DELAY_MS, wake - now + 250);
  retryTimer = setTimeout(() => syncNow(), delay);
}

/** Explicitly retries a permanently failed photo after the user taps "Retry" on the entry screen. */
export async function retryPhoto(photoUuid) {
  const all = await store.photos.all();
  const p = all.find((x) => x.photo_uuid === photoUuid);
  if (!p || p.status === 'uploaded') return;
  p.status = 'waiting';
  p.attempts = 0;
  p.next_try_at = null;
  p.last_error = null;
  await store.photos.put(p);
  const entry = await store.entries.get(p.entry_local_id);
  if (entry && entry.sync_state === 'error') {
    await store.entries.updateIfRevision(entry.local_id, entry.local_revision || 0, (cur) => {
      if (cur.sync_state !== 'error') return null;
      cur.sync_state = 'photos_waiting';
      cur.last_error = null;
      return cur;
    });
  }
  emit();
  await syncNow({ force: true });
  // Hand back the real outcome so the open form shows it (it may fail again).
  return (await store.photos.all()).find((x) => x.photo_uuid === photoUuid);
}

const TAB_LOCK_OWNER = store.uuid();

/** Runs fn only if no other tab holds the sync lock; returns undefined if one does. */
export function runExclusive(fn) {
  return withCrossTabLock(fn);
}

// Only one open tab may send at a time, so two tabs do not send the same report twice.
async function withCrossTabLock(fn) {
  if (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function') {
    return navigator.locks.request('srca-field-sync', { ifAvailable: true }, async (lock) => {
      if (!lock) return;
      return fn();
    });
  }
  const LEASE_TTL_MS = 150000;
  const acquired = await store.meta.acquireLease('sync_lock', TAB_LOCK_OWNER, LEASE_TTL_MS);
  if (!acquired) return;
  const renewTimer = setInterval(() => {
    store.meta.acquireLease('sync_lock', TAB_LOCK_OWNER, LEASE_TTL_MS).catch(() => {});
  }, 60000);
  if (typeof renewTimer.unref === 'function') renewTimer.unref();
  try {
    return await fn();
  } finally {
    clearInterval(renewTimer);
    await store.meta.releaseLease('sync_lock', TAB_LOCK_OWNER).catch(() => {});
  }
}

/**
 * Runs one sync pass. `force` (the Sync Now button) ignores backoff timers
 * and the Wi-Fi-only setting for this one tap.
 */
export async function syncNow({ force = false } = {}) {
  if (state.running) return;
  const pendingLogoutPre = await store.meta.get('pending_logout');
  state.online = typeof navigator !== 'undefined' && 'onLine' in navigator ? navigator.onLine : true;
  if (!state.online) {
    if (pendingLogoutPre) {
      state.signedOut = true;
      state.message = 'Please sign in again to send work.';
      await store.meta.set('me', null).catch(() => {});
      emit();
      return;
    }
    state.message = 'No net. Work stays safe on this phone.';
    emit();
    return;
  }

  state.wifiBlocked = !force && (await getWifiOnly()) && onMobileData();
  if (state.wifiBlocked) { state.message = 'Waiting for Wi Fi. Tap Send now.'; emit(); return; }

  return withCrossTabLock(async () => {
    if (state.running) return;
    state.running = true;
    state.message = 'Sending…';
    emit();
    let me = null;
    try {
      const pl = await store.meta.get('pending_logout');
      if (pl) {
        // Check who holds the server cookie before calling /logout so we never
        // destroy a different worker's newly created session on a shared phone.
        const whoRes = await fetchWithTimeout('/api/field/me');
        if (whoRes.status === 401) {
          await store.meta.set('pending_logout', null).catch(() => {});
          throw new AuthError('Signed out on this phone.');
        }
        if (whoRes.ok) {
          const cur = await whoRes.json();
          if (pl.userId && cur && cur.id !== pl.userId) {
            await store.meta.set('pending_logout', null).catch(() => {});
            await store.meta.set('me', cur);
            me = cur;
          } else {
            const loRes = await fetchWithTimeout('/logout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ entry: 'field' }),
            });
            if (loRes.ok || loRes.status === 401) {
              await store.meta.set('pending_logout', null).catch(() => {});
            }
            throw new AuthError('Signed out on this phone.');
          }
        } else {
          throw new AuthError('Signed out on this phone.');
        }
      } else {
        me = await fetchMe();
      }
      fetchMeFailures = 0;
      nextFetchMeRetryAt = null;
      state.signedOut = false;
      await refreshReferenceData();

      const now = Date.now();
      const all = await store.entries.all();
      for (const e of all) {
        if (e.owner_user_id !== me.id) continue; // never send under the wrong person
        if (!needsSend(e)) continue;
        if (!force && e.next_try_at && e.next_try_at > now) continue;
        try {
          await sendEntry(e);
        } catch (err) {
          if (err instanceof AuthError) throw err;
          await store.entries.updateIfRevision(e.local_id, e.local_revision || 0, (cur) => {
            cur.attempts = (cur.attempts || 0) + 1;
            cur.sync_state = 'error';
            cur.progress = null;
            cur.last_error = err.name === 'AbortError' ? 'Connection too slow — will retry.' : 'Could not send. We will try again.';
            cur.next_try_at = Date.now() + (err.retryAfterMs || backoffMs(cur.attempts));
            return cur;
          });
          emit();
        }
      }

      for (const e of await store.entries.all()) {
        if (e.owner_user_id === me.id && e.server_id && !e.dirty && e.sync_state !== 'conflict' && e.sync_state !== 'locked') {
          if (force) {
            for (const p of await store.photos.forEntry(e.local_id)) {
              if (p.status === 'waiting') { p.next_try_at = null; await store.photos.put(p); }
            }
          }
          await sendPhotos(e, me);
        }
      }

      await syncNotes(me, fetchWithTimeout, AuthError);
      await pullStatuses(me);
      state.lastSyncAt = new Date().toISOString();
      await store.meta.set('last_sync_at', state.lastSyncAt);
      const left = await pendingSummary(me.id);
      state.message = left.count || left.photoCount || left.failedPhotoCount
        ? 'Some work is not sent. We will try again.'
        : 'All caught up.';
    } catch (err) {
      if (err instanceof AuthError) {
        fetchMeFailures = 0;
        nextFetchMeRetryAt = null;
        state.signedOut = true;
        state.message = 'Please sign in again to send work.';
        // Lock the local UI immediately on a shared phone while keeping unsent work safe.
        await store.meta.set('me', null).catch(() => {});
        me = null;
        // Put anything left mid-flight back to "waiting"; nothing is deleted.
        for (const e of await store.entries.all()) {
          if (e.sync_state !== 'syncing') continue;
          await store.entries.updateIfRevision(e.local_id, e.local_revision || 0, (cur) => {
            if (cur.sync_state !== 'syncing') return null;
            cur.sync_state = 'local';
            cur.progress = null;
            return cur;
          });
        }
      } else {
        fetchMeFailures += 1;
        nextFetchMeRetryAt = Date.now() + (err.retryAfterMs || backoffMs(fetchMeFailures));
        state.message = 'Could not send. We will try again.';
      }
    } finally {
      state.running = false;
      scheduleRetry(await store.entries.all(), await store.photos.all(), me ? me.id : null);
      emit();
    }
  });
}

/** Wires up all the automatic triggers. Called once from app.js. */
export function startAutoSync() {
  window.addEventListener('online', () => { state.online = true; emit(); syncNow(); });
  window.addEventListener('offline', () => { state.online = false; state.message = 'No net. Work stays safe on this phone.'; emit(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  if (navigator.connection && navigator.connection.addEventListener) {
    navigator.connection.addEventListener('change', () => syncNow());
  }
  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'sync-now') syncNow();
    });
  }
  store.meta.get('last_sync_at').then((t) => { state.lastSyncAt = t || null; emit(); });
  syncNow(); // sync on app open
}

/** Asks the service worker to wake us when signal returns (Android Chrome only). */
export async function requestBackgroundSync() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg && reg.sync) await reg.sync.register('srca-field-outbox');
  } catch { /* unsupported — sync-on-open still covers it */ }
}
