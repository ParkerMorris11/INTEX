/**
 * app.js — screens and routing for the SR&C Field app.
 *
 * Screens (hash routes so the service worker only has to cache one page):
 *   #/              My Entries list + New Entry button
 *   #/new           new entry form
 *   #/entry/<id>    edit (or view, once approved)
 *   #/conflict/<id> choose between phone and server versions
 *   #/notes, #/note/new, #/note/<id>   the Notes tab (notes.js)
 *   #/help          the Help tab (help.js)
 */

import * as store from './db.js';
import * as sync from './sync.js';
import { renderForm, h, TYPES, taskIcon } from './form.js';
import { renderConflict, keepMine, useServer } from './conflicts.js';
import { formatBytes } from './photos.js';
import { renderNotes } from './notes.js';
import { renderHelp } from './help.js';

const main = document.getElementById('main');
const banner = document.getElementById('banner');
const pendingEl = document.getElementById('pending');
const userEl = document.getElementById('user');
const syncBtn = document.getElementById('sync-btn');
const wifiToggle = document.getElementById('wifi-only');
const signOutBtn = document.getElementById('sign-out');
const menuBtn = document.getElementById('menu-btn');
const menuEl = document.getElementById('menu');

// Three-line menu: bring the menu into view and move focus to it (no screen change).
menuBtn.addEventListener('click', () => {
  menuEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  menuEl.focus({ preventScroll: true });
});

let me = null;   // last known signed-in user (cached so offline entries can be tagged)
let ref = null;  // cached reference data (projects, pillars)

// ---------------------------------------------------------------------------
// Status badges. Two separate ideas, shown separately so nobody is confused:
//  - sync badge: where the entry is (phone → server)
//  - review badge: what the admin decided (only once it reached the server)
// ---------------------------------------------------------------------------
function syncBadge(e) {
  if (e.sync_state === 'conflict') return ['Conflict', 'conflict'];
  if (e.sync_state === 'locked') return ['Approved. Not saved.', 'review'];
  // 'error' on a sent entry = a rejected photo (needs the user). On an unsent
  // entry it is a network failure that retries by itself, so it stays "Saved on phone".
  if (e.sync_state === 'error' && e.server_id && !e.dirty) return ['Please check', 'conflict'];
  if (e.review_status === 'returned' && !e.dirty) return ['Please check', 'review'];
  if (e.sync_state === 'needs_fix') return ['Please check', 'review'];
  if (e.sync_state === 'photos_waiting') return ['Sent. Photos wait.', 'syncing'];
  if (e.sync_state === 'syncing') return ['Sending…', 'syncing'];
  if (e.server_id && !e.dirty && e.sync_state === 'synced') return ['Sent', 'synced'];
  return ['Saved on phone', 'saved'];
}

// What a leader decided, once the report has reached the office.
function reviewBadge(e) {
  if (!e.server_id) return null;
  if (e.review_status === 'approved') return ['Approved', 'approved'];
  if (e.review_status === 'returned') return ['Please fix this one', 'returned'];
  return ['Not checked yet', 'pending'];
}

/**
 * True when the worker must do something with this entry: a leader sent it
 * back, the server refused it, a photo failed, or two copies disagree. These
 * go in the "Needs fixing" box at the top so nobody has to hunt for them.
 */
function needsFix(e) {
  if (e.sync_state === 'conflict' || e.sync_state === 'needs_fix') return true;
  if (e.sync_state === 'error' && e.server_id && !e.dirty) return true;
  return e.review_status === 'returned' && !e.dirty;
}

// Opens the fix screen when two copies disagree. Otherwise opens the report.
function entryHref(e) {
  return e.sync_state === 'conflict' ? `#/conflict/${e.local_id}` : `#/entry/${e.local_id}`;
}

/** Why the entry needs fixing, in the worker's words. */
function fixReason(e) {
  if (e.sync_state === 'conflict') return 'Someone else also changed this. Pick the one to keep.';
  if (e.review_status === 'returned' && e.reviewer_note) return `Leader says: ${e.reviewer_note}`;
  if (e.review_status === 'returned') return 'A leader sent this back. Open it and check it.';
  return e.last_error || 'Open it and check it.';
}

// The project name for a saved id, or the word Project.
function projectName(id) {
  return (ref?.projects || []).find((p) => p.id === Number(id))?.name || 'Project';
}

// ---------------------------------------------------------------------------
// Header: offline banner, sign-in banner, pending count + upload size
// ---------------------------------------------------------------------------
/** "10:42" for today, "2 Dec" for an earlier day. */
function whenText(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

// Fills the top bar: who is signed in, and how much is still waiting to send.
async function renderHeader(s = sync.getState()) {
  const { count, photoCount, failedPhotoCount, bytes } = await sync.pendingSummary(me ? me.id : null);
  const parts = [];
  const myNotes = me ? (await store.notes.all()).filter((n) => n.owner_user_id === me.id && n.dirty) : [];
  const unsentNotes = myNotes.filter((n) => !n.deleted).length;
  const unsentDeletes = myNotes.length - unsentNotes; // deleted here, not yet told to the office
  if (count) parts.push(`${count} ${count === 1 ? 'entry' : 'entries'}`);
  if (photoCount) parts.push(`${photoCount} photo${photoCount === 1 ? '' : 's'}`);
  if (unsentNotes) parts.push(`${unsentNotes} note${unsentNotes === 1 ? '' : 's'}`);
  if (unsentDeletes) parts.push(`${unsentDeletes} deleted note${unsentDeletes === 1 ? '' : 's'}`);
  if (parts.length) {
    pendingEl.textContent = `${parts.join(' + ')} not sent yet · ${formatBytes(bytes)}` +
      (failedPhotoCount ? ` (${failedPhotoCount} photo${failedPhotoCount === 1 ? '' : 's'} need attention)` : '');
  } else if (failedPhotoCount) {
    pendingEl.textContent = `${failedPhotoCount} photo${failedPhotoCount === 1 ? '' : 's'} need attention`;
  } else {
    pendingEl.textContent = 'All your work is sent.';
  }
  // When the app last checked in with the office. Useful when signal is rare and data is prepaid.
  if (s.lastSyncAt) pendingEl.textContent += ` · Last checked ${whenText(s.lastSyncAt)}`;

  banner.className = 'banner';
  banner.replaceChildren();
  if (!navigator.onLine) {
    banner.classList.add('offline');
    banner.append('No net. Keep working. Work stays on this phone.');
  } else if (s.signedOut) {
    banner.classList.add('warn');
    banner.append('Please sign in again to send work. ',
      h('a', { href: '/field/login' }, 'Sign in'));
  } else if (s.message && s.message !== 'All caught up.') {
    banner.classList.add('info');
    banner.append(s.message);
  }
  banner.hidden = banner.childNodes.length === 0;

  syncBtn.disabled = s.running;
  syncBtn.textContent = s.running ? 'Sending…' : 'Send now';
  userEl.textContent = me ? `Signed in as ${me.name}` : 'Not signed in';
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------
// One shared look for every empty state: same circle, same line style, same spacing.
const EMPTY_ART = {
  offline: '<path d="M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.4 9.3 4.5 4.5 0 0 0 7 18z"/><path d="M4 4l16 16"/>',
  caughtUp: '<circle cx="12" cy="12" r="8"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
  drafts: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
};

/** A friendly card: picture, short title, one plain sentence, and (optionally) one big button. */
function emptyState(kind, title, text, action) {
  const iconWord = kind === 'es-offline' ? 'Off' : kind === 'es-caught' ? 'OK' : 'New';
  return h('section', { class: `empty-state ${kind}`, 'aria-label': title },
    h('div', { class: 'es-art-row' },
      h('span', { class: 'es-art', 'aria-hidden': 'true',
        html: `<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${EMPTY_ART[kind === 'es-offline' ? 'offline' : kind === 'es-caught' ? 'caughtUp' : 'drafts']}</svg>` }),
      h('span', { class: 'icon-word' }, iconWord)),
    h('h3', {}, title),
    h('p', {}, text),
    action ? h('a', { class: 'btn primary', href: '#/new' }, action) : null);
}

// The list of this person's reports on the phone.
async function showList() {
  const [allEntries, photos] = await Promise.all([store.entries.all(), store.photos.allMeta()]);
  const photosByEntry = new Map();
  for (const p of photos) {
    let stat = photosByEntry.get(p.entry_local_id);
    if (!stat) { stat = { total: 0, uploaded: 0 }; photosByEntry.set(p.entry_local_id, stat); }
    stat.total += 1;
    if (p.status === 'uploaded') stat.uploaded += 1;
  }
  // A live refresh can finish after the worker already opened another screen
  // (e.g. tapped "+ New entry" just as the signal dropped). Don't draw over it.
  if (['new', 'entry', 'conflict', 'saved', 'notes', 'note', 'help'].includes((location.hash || '#/').split('/')[1])) return;
  const entries = me ? allEntries.filter((e) => e.owner_user_id === me.id) : [];
  const otherCount = me ? allEntries.length - entries.length : 0;
  // Newest first, but anything that needs fixing goes to the very top.
  entries.sort((a, b) => (Number(needsFix(b)) - Number(needsFix(a)))
    || (b.created_at || '').localeCompare(a.created_at || ''));

  const toFix = entries.filter(needsFix);
  const fixBox = toFix.length ? h('section', { class: 'fix-box', 'aria-labelledby': 'fix-title' },
    h('h2', { id: 'fix-title' }, `Fix: ${toFix.length} ${toFix.length === 1 ? 'needs' : 'need'} a fix`),
    h('ul', {}, toFix.map((e) => h('li', {},
      h('a', { href: entryHref(e) },
        h('strong', {}, TYPES[e.data.entry_type]?.label || 'Entry'),
        h('span', { class: 'fix-date' }, e.data.entry_date),
        h('span', {}, fixReason(e)),
        h('span', { class: 'fix-go' }, 'Tap to fix ›')))))) : null;

  // Entries in the "needs fixing" box above are not listed a second time.
  const items = entries.filter((e) => !needsFix(e)).map((e) => {
    const [sLabel, sClass] = syncBadge(e);
    const rb = reviewBadge(e);
    const ps = photosByEntry.get(e.local_id) || { total: 0, uploaded: 0 };
    const sent = ps.uploaded;
    const href = entryHref(e);
    return h('li', {},
      h('a', { class: 'entry-card', href },
        taskIcon(e.data.entry_type in TYPES ? e.data.entry_type : 'visit'),
        h('div', { class: 'entry-top' },
          h('strong', {}, TYPES[e.data.entry_type]?.label || 'Entry'),
          h('span', { class: `badge ${sClass}` }, sLabel)),
        h('div', { class: 'entry-meta' }, `${projectName(e.data.project_id)} · ${e.data.entry_date}`,
          e.data.people_served != null ? ` · ${e.data.people_served} people` : ''),
        ps.total ? h('div', { class: 'entry-meta' }, `Photos: ${sent} of ${ps.total} uploaded`) : null,
        e.progress ? h('div', { class: 'entry-meta' }, e.progress) : null,
        rb ? h('span', { class: `badge small ${rb[1]}` }, rb[0]) : null,
        e.review_status === 'returned' && e.reviewer_note ? h('p', { class: 'note' }, `Leader says: ${e.reviewer_note}`) : null,
        e.last_error && e.sync_state !== 'synced' ? h('p', { class: 'note' }, e.last_error) : null));
  });

  let otherNotice = null;
  if (!me && allEntries.length > 0) {
    otherNotice = h('p', { class: 'help' }, `${allEntries.length} ${allEntries.length === 1 ? 'entry is' : 'entries are'} saved on this phone. Sign in to view or send ${allEntries.length === 1 ? 'it' : 'them'}.`);
  } else if (otherCount > 0) {
    otherNotice = h('p', { class: 'help' }, `${otherCount} ${otherCount === 1 ? 'entry' : 'entries'} from another worker ${otherCount === 1 ? 'is' : 'are'} saved on this phone. They must sign in to view or send ${otherCount === 1 ? 'it' : 'them'}.`);
  }

  const offlineCard = navigator.onLine ? null
    : emptyState('es-offline', 'No net', 'No net. Work stays on your phone. It sends later.');
  let queueCard = null;
  if (me && entries.length === 0 && !toFix.length) {
    queueCard = emptyState('es-drafts', 'No saved drafts yet', 'Nothing is saved on this phone yet. Start your first entry.', 'Record a new entry');
  } else if (me && !toFix.length) {
    const { count, photoCount } = await sync.pendingSummary(me.id);
    if (!count && !photoCount) {
      queueCard = emptyState('es-caught', 'All caught up', 'All sent. Nothing waits.', 'Record a new entry');
    }
  }

  // Recheck the active route after async work so a sync refresh never replaces an open form.
  if (location.hash && location.hash !== '#' && location.hash !== '#/') return;

  // replaceChildren() turns null into the text "null", so drop empty parts first.
  main.replaceChildren(...[
    h('h2', {}, 'Today'),
    offlineCard,
    fixBox,
    items.length ? h('ul', { class: 'entry-list' }, items) : null,
    queueCard,
    otherNotice,
    // Stays at the bottom of the screen while the list scrolls.
    h('div', { class: 'add-bar' }, h('a', { class: 'btn primary big new-btn', href: '#/new' }, '+ New entry')),
  ].filter(Boolean));
}

// The new-report form, or an old report. An approved report can be read but not changed.
async function showForm(localId) {
  if (!me) {
    // Every entry must be tagged with a real user id, so the first sign-in must happen online.
    main.replaceChildren(h('p', { class: 'empty' }, 'Sign in once when you have net. Then you can work with no net.'),
      h('a', { class: 'btn primary big', href: '/field/login' }, 'Sign in'));
    return;
  }
  const entry = localId ? await store.entries.get(localId) : null;
  if (localId && (!entry || entry.owner_user_id !== me.id)) { location.hash = '#/'; return; }
  const existingPhotos = entry ? await store.photos.forEntry(entry.local_id) : [];
  // Approved entries are locked from edits.
  const readOnly = Boolean(entry && entry.review_status === 'approved');

  const wrap = h('div', {});
  // Keep the reason in view while the worker fixes the entry.
  const fixNote = entry && !readOnly && needsFix(entry)
    ? h('div', { class: 'fix-note', role: 'note' }, h('strong', {}, 'What to fix'), h('p', {}, fixReason(entry)))
    : null;
  main.replaceChildren(...[h('h2', {}, entry ? (readOnly ? 'Entry (view only)' : (fixNote ? 'Fix this entry' : 'Edit entry')) : 'New entry'), fixNote, wrap]
    .filter(Boolean));
  const formOwnerId = me.id;
  const formOwnerName = me.name;
  const expectedRevision = entry ? (entry.local_revision || 0) : null;
  renderForm(wrap, {
    ref, entry, existingPhotos, readOnly,
    draftKey: !entry && me ? `srca-field-draft-${formOwnerId}` : null,
    onRetryPhoto: (photoUuid) => sync.retryPhoto(photoUuid),
    onReload: entry ? () => showForm(entry.local_id) : null,
    onCancel: () => { location.hash = '#/'; },
    onSave: async (data, newPhotos, removed) => {
      if (!me || me.id !== formOwnerId) {
        location.hash = '#/';
        throw new Error('Signed-in worker changed. Please sign in and try again.');
      }
      const now = new Date().toISOString();
      const id = entry ? entry.local_id : store.uuid();
      const record = entry ? structuredClone(entry) : {
        local_id: id,
        client_submission_id: id, // same UUID: the server dedupes on it
        owner_user_id: formOwnerId,
        owner_name: formOwnerName,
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
      await store.saveEntryWithPhotos(record, newPhotos, removed, expectedRevision);

      store.requestPersistence();
      sync.requestBackgroundSync();
      // A clear "it worked" screen, so nobody wonders if the entry was kept.
      location.hash = entry ? '#/saved/edit' : '#/saved/new';
      sync.syncNow();
    },
  });
}

/** Shown right after Save: one big tick, plain words, two big buttons. */
function showSaved() {
  const online = navigator.onLine;
  const savedLead = 'Saved on this phone. It will send when you have signal.';
  main.replaceChildren(h('section', { class: 'saved', 'aria-labelledby': 'saved-title' },
    h('p', { id: 'saved-title', class: 'saved-lead', tabindex: '-1' }, savedLead),
    h('div', { class: 'saved-head', 'aria-hidden': 'true' },
      h('span', { class: 'saved-tick' }, '✓'),
      h('span', { class: 'saved-word' }, 'Saved')),
    online ? h('p', { class: 'saved-more' }, 'It is sending now. You can keep working.') : null,
    h('a', { class: 'btn primary big', href: '#/new' }, '+ Add another'),
    h('a', { class: 'btn secondary big', href: '#/' }, 'Done')));
  main.querySelector('#saved-title')?.focus();
}

// Shows the phone copy and the office copy, and lets the worker pick one.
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

// Looks at the link after the # and draws that screen.
async function route() {
  const [, screen, id] = (location.hash || '#/').split('/');
  if (screen === 'new') await showForm(null);
  else if (screen === 'entry' && id) await showForm(id);
  else if (screen === 'conflict' && id) await showConflict(id);
  else if (screen === 'saved') showSaved(id);
  else if (screen === 'help') renderHelp(main);
  else if (screen === 'notes') await renderNotes(main, { me, id: null });
  else if (screen === 'note' && id) await renderNotes(main, { me, id });
  else await showList();
  window.scrollTo(0, 0);
  const tab = screen === 'notes' || screen === 'note' ? '#/notes' : screen === 'help' ? '#/help' : '#/';
  for (const a of document.querySelectorAll('.tabs a')) {
    const on = a.getAttribute('href') === tab;
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  renderHeader();
}

// ---------------------------------------------------------------------------
// Sign out with an unsynced-work guard (phones are shared between staff)
// ---------------------------------------------------------------------------
signOutBtn.addEventListener('click', async () => {
  const { count, photoCount } = await sync.pendingSummary(me ? me.id : null);
  const unsentNotes = me ? (await store.notes.all()).filter((n) => n.owner_user_id === me.id && n.dirty).length : 0;
  if (count || photoCount || unsentNotes) {
    const ok = confirm(`${count} ${count === 1 ? 'entry' : 'entries'} and ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}` +
      `${unsentNotes ? ` and ${unsentNotes} ${unsentNotes === 1 ? 'note' : 'notes'}` : ''} not sent yet. ` +
      'They stay safe on this phone and send after you sign in again. Sign out anyway?');
    if (!ok) return;
  } else if (!confirm('You need internet to sign in again. Sign out?')) {
    return;
  }
  // Clear cached user identity so another person on a shared phone cannot
  // record entries under the previous user while offline. Never clear entries/photos.
  const signingOutId = me ? me.id : null;
  await store.meta.set('pending_logout', { userId: signingOutId, at: Date.now() }).catch(() => {});
  await store.meta.set('me', null).catch(() => {});
  me = null;
  try {
    const res = await fetch('/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entry: 'field' }),
    });
    if (res.ok || res.status === 401) {
      await store.meta.set('pending_logout', null).catch(() => {});
    }
  } catch { /* offline: pending_logout keeps the UI locked until /logout is confirmed */ }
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
    const pendingLogout = await store.meta.get('pending_logout');
    me = pendingLogout ? null : ((await store.meta.get('me')) || null);
    ref = (await store.meta.get('reference')) || null;
    wifiToggle.checked = await sync.getWifiOnly();
  } catch {
    pendingEl.textContent = 'Could not save. Try again.';
    main.replaceChildren(h('p', { class: 'empty' }, 'This app can\'t save here. Open it in normal Chrome.'));
    return;
  }

  sync.onChange(async (s) => {
    const pendingLogout = await store.meta.get('pending_logout');
    const fresh = pendingLogout ? null : await store.meta.get('me');
    const prevId = me ? me.id : null;
    const nextId = fresh ? fresh.id : null;
    const userChanged = prevId !== nextId;
    me = fresh || null;
    ref = (await store.meta.get('reference')) || ref;
    renderHeader(s);
    // Refresh the list live while it's on screen. If the signed-in worker changed
    // or signed out in another tab, dismiss any open form/conflict so drafts never
    // stay visible or save under the wrong worker.
    const screen = (location.hash || '#/').split('/')[1];
    if (userChanged && screen) location.hash = '#/';
    else if (!screen || userChanged) showList();
    else if (screen === 'notes') route(); // list only: refresh the Sent badges, never an open editor
  });

  window.addEventListener('hashchange', route);
  // Another tab may have signed a different worker in. Look again when this tab is shown,
  // so the old worker's list or notes are never left on the screen.
  async function checkAccount() {
    const pendingLogout = await store.meta.get('pending_logout').catch(() => null);
    const fresh = pendingLogout ? null : await store.meta.get('me').catch(() => null);
    if ((me ? me.id : null) === (fresh ? fresh.id : null)) return;
    me = fresh || null;
    renderHeader();
    location.hash = '#/';
    await route();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkAccount(); });
  window.addEventListener('focus', checkAccount);
  document.addEventListener('srca-notes-saved', () => { sync.requestBackgroundSync(); sync.syncNow(); });
  window.addEventListener('online', () => renderHeader());
  window.addEventListener('offline', () => renderHeader());

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/field/sw.js', { scope: '/field/' }).catch(() => {});
  }

  await route();
  sync.startAutoSync();
}

start();
