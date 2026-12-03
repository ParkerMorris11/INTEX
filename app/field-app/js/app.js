/**
 * app.js — screens and routing for the SR&C Field app.
 *
 * Screens (hash routes so the service worker only has to cache one page):
 *   #/              My Entries list + New Entry button
 *   #/new           new entry form
 *   #/entry/<id>    edit (or view, once approved)
 *   #/conflict/<id> choose between phone and server versions
 */

import * as store from './db.js';
import * as sync from './sync.js';
import { renderForm, h, TYPES } from './form.js';
import { renderConflict, keepMine, useServer } from './conflicts.js';
import { formatBytes } from './photos.js';

const main = document.getElementById('main');
const banner = document.getElementById('banner');
const pendingEl = document.getElementById('pending');
const userEl = document.getElementById('user');
const syncBtn = document.getElementById('sync-btn');
const wifiToggle = document.getElementById('wifi-only');
const signOutBtn = document.getElementById('sign-out');

let me = null;   // last known signed-in user (cached so offline entries can be tagged)
let ref = null;  // cached reference data (projects, pillars)

// ---------------------------------------------------------------------------
// Status badges. Two separate ideas, shown separately so nobody is confused:
//  - sync badge: where the entry is (phone → server)
//  - review badge: what the admin decided (only once it reached the server)
// ---------------------------------------------------------------------------
function syncBadge(e) {
  if (e.sync_state === 'conflict') return ['Conflict', 'conflict'];
  if (e.sync_state === 'locked') return ['Approved — edit not applied', 'review'];
  // 'error' on a sent entry = a rejected photo (needs the user). On an unsent
  // entry it is a network failure that retries by itself, so it stays "Saved on phone".
  if (e.sync_state === 'error' && e.server_id && !e.dirty) return ['Needs attention', 'conflict'];
  if (e.review_status === 'returned' && !e.dirty) return ['Needs attention', 'review'];
  if (e.sync_state === 'needs_fix') return ['Needs attention', 'review'];
  if (e.sync_state === 'photos_waiting') return ['Entry sent · photos waiting', 'syncing'];
  if (e.sync_state === 'syncing') return ['Syncing', 'syncing'];
  if (e.server_id && !e.dirty && e.sync_state === 'synced') return ['Synced', 'synced'];
  return ['Saved on phone', 'saved'];
}

function reviewBadge(e) {
  if (!e.server_id) return null;
  if (e.review_status === 'approved') return ['Approved', 'approved'];
  if (e.review_status === 'returned') return ['Returned — please fix', 'returned'];
  return ['Waiting for admin review', 'pending'];
}

function projectName(id) {
  return (ref?.projects || []).find((p) => p.id === Number(id))?.name || 'Project';
}

// ---------------------------------------------------------------------------
// Header: offline banner, sign-in banner, pending count + upload size
// ---------------------------------------------------------------------------
async function renderHeader(s = sync.getState()) {
  const { count, photoCount, failedPhotoCount, bytes } = await sync.pendingSummary(me ? me.id : null);
  const parts = [];
  if (count) parts.push(`${count} ${count === 1 ? 'entry' : 'entries'}`);
  if (photoCount) parts.push(`${photoCount} photo${photoCount === 1 ? '' : 's'}`);
  if (parts.length) {
    pendingEl.textContent = `${parts.join(' + ')} waiting · ${formatBytes(bytes)} to upload` +
      (failedPhotoCount ? ` (${failedPhotoCount} photo${failedPhotoCount === 1 ? '' : 's'} need attention)` : '');
  } else if (failedPhotoCount) {
    pendingEl.textContent = `${failedPhotoCount} photo${failedPhotoCount === 1 ? '' : 's'} need attention`;
  } else {
    pendingEl.textContent = 'Everything is sent';
  }

  banner.className = 'banner';
  banner.replaceChildren();
  if (!navigator.onLine) {
    banner.classList.add('offline');
    banner.append('You are offline. Keep working — entries are saved on this phone.');
  } else if (s.signedOut) {
    banner.classList.add('warn');
    banner.append('Session expired — sign in to sync your saved entries. ',
      h('a', { href: '/field/login' }, 'Sign in'));
  } else if (s.message && s.message !== 'All caught up.') {
    banner.classList.add('info');
    banner.append(s.message);
  }
  banner.hidden = banner.childNodes.length === 0;

  syncBtn.disabled = s.running;
  syncBtn.textContent = s.running ? 'Syncing…' : 'Sync now';
  userEl.textContent = me ? `Signed in as ${me.name}` : 'Not signed in';
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------
async function showList() {
  const [allEntries, photos] = await Promise.all([store.entries.all(), store.photos.all()]);
  const entries = me ? allEntries.filter((e) => e.owner_user_id === me.id) : [];
  const otherCount = me ? allEntries.length - entries.length : 0;
  entries.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

  const items = entries.map((e) => {
    const [sLabel, sClass] = syncBadge(e);
    const rb = reviewBadge(e);
    const ps = photos.filter((p) => p.entry_local_id === e.local_id);
    const sent = ps.filter((p) => p.status === 'uploaded').length;
    const href = e.sync_state === 'conflict' ? `#/conflict/${e.local_id}` : `#/entry/${e.local_id}`;
    return h('li', {},
      h('a', { class: 'entry-card', href },
        h('div', { class: 'entry-top' },
          h('strong', {}, TYPES[e.data.entry_type]?.label || 'Entry'),
          h('span', { class: `badge ${sClass}` }, sLabel)),
        h('div', { class: 'entry-meta' }, `${projectName(e.data.project_id)} · ${e.data.entry_date}`,
          e.data.people_served != null ? ` · ${e.data.people_served} people` : ''),
        ps.length ? h('div', { class: 'entry-meta' }, `Photos: ${sent} of ${ps.length} uploaded`) : null,
        e.progress ? h('div', { class: 'entry-meta' }, e.progress) : null,
        rb ? h('span', { class: `badge small ${rb[1]}` }, rb[0]) : null,
        e.review_status === 'returned' && e.reviewer_note ? h('p', { class: 'note' }, `Admin says: ${e.reviewer_note}`) : null,
        e.last_error && e.sync_state !== 'synced' ? h('p', { class: 'note' }, e.last_error) : null));
  });

  let otherNotice = null;
  if (!me && allEntries.length > 0) {
    otherNotice = h('p', { class: 'help' }, `${allEntries.length} ${allEntries.length === 1 ? 'entry is' : 'entries are'} saved on this phone. Sign in to view or send ${allEntries.length === 1 ? 'it' : 'them'}.`);
  } else if (otherCount > 0) {
    otherNotice = h('p', { class: 'help' }, `${otherCount} ${otherCount === 1 ? 'entry' : 'entries'} from another worker ${otherCount === 1 ? 'is' : 'are'} saved on this phone. They must sign in to view or send ${otherCount === 1 ? 'it' : 'them'}.`);
  }

  main.replaceChildren(
    h('a', { class: 'btn primary big new-btn', href: '#/new' }, '+ New entry'),
    h('h2', {}, 'My entries'),
    items.length ? h('ul', { class: 'entry-list' }, items) : h('p', { class: 'empty' }, 'No entries yet. Tap "New entry" to start.'),
    // replaceChildren() turns null into the text "null", so only pass the notice when there is one.
    ...(otherNotice ? [otherNotice] : []));
}

async function showForm(localId) {
  if (!me) {
    // Every entry must be tagged with a real user id, so the first sign-in must happen online.
    main.replaceChildren(h('p', { class: 'empty' }, 'Sign in once while you have signal. After that, the app works offline.'),
      h('a', { class: 'btn primary big', href: '/field/login' }, 'Sign in'));
    return;
  }
  const entry = localId ? await store.entries.get(localId) : null;
  if (localId && (!entry || entry.owner_user_id !== me.id)) { location.hash = '#/'; return; }
  const existingPhotos = entry ? await store.photos.forEntry(entry.local_id) : [];
  // Approved entries are locked from edits.
  const readOnly = Boolean(entry && entry.review_status === 'approved');

  const wrap = h('div', {});
  main.replaceChildren(h('h2', {}, entry ? (readOnly ? 'Entry (view only)' : 'Edit entry') : 'New entry'), wrap);
  renderForm(wrap, {
    ref, entry, existingPhotos, readOnly,
    onRetryPhoto: (photoUuid) => sync.retryPhoto(photoUuid),
    onCancel: () => { location.hash = '#/'; },
    onSave: async (data, newPhotos, removed) => {
      const now = new Date().toISOString();
      const id = entry ? entry.local_id : store.uuid();
      const record = entry || {
        local_id: id,
        client_submission_id: id, // same UUID: the server dedupes on it
        owner_user_id: me.id,
        owner_name: me.name,
        server_id: null,
        version_number: null,
        review_status: null,
        created_at: now,
      };
      record.data = data;
      record.dirty = true;
      record.sync_state = 'local';
      record.attempts = 0;
      record.next_try_at = null;
      record.last_error = null;
      await store.saveEntryWithPhotos(record, newPhotos, removed);

      store.requestPersistence();
      sync.requestBackgroundSync();
      location.hash = '#/';
      sync.syncNow();
    },
  });
}

async function showConflict(localId) {
  const entry = await store.entries.get(localId);
  // Same rule as the form: only the signed-in owner may see or settle it.
  if (!me || !entry || entry.owner_user_id !== me.id
    || entry.sync_state !== 'conflict' || !entry.server_copy) { location.hash = '#/'; return; }
  const wrap = h('div', {});
  main.replaceChildren(wrap);
  renderConflict(wrap, {
    entry, ref,
    onKeepMine: async () => { await store.saveEntryWithPhotos(keepMine(entry)); location.hash = '#/'; sync.syncNow({ force: true }); },
    onUseServer: async () => { await store.saveEntryWithPhotos(useServer(entry)); location.hash = '#/'; sync.syncNow({ force: true }); },
    onBack: () => { location.hash = '#/'; },
  });
}

async function route() {
  const [, screen, id] = (location.hash || '#/').split('/');
  if (screen === 'new') await showForm(null);
  else if (screen === 'entry' && id) await showForm(id);
  else if (screen === 'conflict' && id) await showConflict(id);
  else await showList();
  window.scrollTo(0, 0);
  renderHeader();
}

// ---------------------------------------------------------------------------
// Sign out with an unsynced-work guard (phones are shared between staff)
// ---------------------------------------------------------------------------
signOutBtn.addEventListener('click', async () => {
  const { count, photoCount } = await sync.pendingSummary(me ? me.id : null);
  if (count || photoCount) {
    const ok = confirm(`You have ${count} unsynced entries and ${photoCount} photos on this phone. ` +
      'Signing out before they sync may delay your records. They will stay on this phone and send next time you sign in. Sign out anyway?');
    if (!ok) return;
  }
  // Clear cached user identity so another person on a shared phone cannot
  // record entries under the previous user while offline. Never clear entries/photos.
  await store.meta.set('me', null).catch(() => {});
  me = null;
  try {
    await fetch('/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entry: 'field' }),
    });
  } catch { /* offline: the cookie stays until it expires */ }
  location.href = '/field/login';
});

syncBtn.addEventListener('click', () => sync.syncNow({ force: true }));
wifiToggle.addEventListener('change', () => sync.setWifiOnly(wifiToggle.checked));

// ---------------------------------------------------------------------------
// Start-up
// ---------------------------------------------------------------------------
async function start() {
  try {
    // Another open tab may be mid-sync; only reset "syncing"/"uploading" leftovers
    // when we can take the sync lock (if we can't, that tab owns them).
    await sync.runExclusive(() => store.recoverStuckStates());
    me = (await store.meta.get('me')) || null;
    ref = (await store.meta.get('reference')) || null;
    wifiToggle.checked = await sync.getWifiOnly();
  } catch {
    pendingEl.textContent = 'Storage unavailable';
    main.replaceChildren(h('p', { class: 'empty' }, 'Offline storage is blocked in this browser (e.g. Private Browsing). Use a normal browser window.'));
    return;
  }

  sync.onChange(async (s) => {
    const fresh = await store.meta.get('me');
    const userChanged = fresh && (!me || fresh.id !== me.id);
    me = fresh || me;
    ref = (await store.meta.get('reference')) || ref;
    renderHeader(s);
    // Refresh the list live while it's on screen (not while someone is typing in a form).
    const screen = (location.hash || '#/').split('/')[1];
    if (!screen || userChanged) showList();
  });

  window.addEventListener('hashchange', route);
  window.addEventListener('online', () => renderHeader());
  window.addEventListener('offline', () => renderHeader());

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/field/sw.js', { scope: '/field/' }).catch(() => {});
  }

  await route();
  sync.startAutoSync();
}

start();
