/**
 * notes.js — the Notes tab: plain-text notes, saved on the device first.
 *
 * Text only (no photos), so a note costs a few hundred bytes to send. Saved in
 * IndexedDB (store "notes"), sent by syncNotes() at the end of every sync, and
 * kept after a send so the worker can read it again offline.
 *
 * Screens (hash routes, drawn into #main by app.js):
 *   #/notes        list of my notes (+ the editor beside it on a wide screen)
 *   #/note/new     write a note
 *   #/note/<id>    read, change or delete a note
 */

import * as store from './db.js';
import { h } from './form.js';

export const NOTE_MAX = 2000;

// A short time: today shows the clock, older days show the date.
function when(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `Today · ${t}` : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

/**
 * Is `me` still the worker signed in on this phone? Another tab can switch the
 * account at any time, so every screen and every save asks again (it reads the
 * identity kept on the phone) instead of trusting the id it was drawn with.
 */
async function stillMe(me) {
  try {
    if (await store.meta.get('pending_logout')) return false;
    const cur = await store.meta.get('me');
    return Boolean(cur) && cur.id === me.id;
  } catch {
    return false;
  }
}

// Says if a note is still on the phone, already sent, or needs a look.
function stateOf(n) {
  if (n.last_error) return ['Please check', 'conflict'];
  return n.dirty ? ['Saved on phone', 'saved'] : ['Sent', 'synced'];
}

/** One screen: the list, and the editor when `id` is given ('new' or a note id). */
export async function renderNotes(main, { me, id }) {
  if (!me) {
    main.replaceChildren(h('p', { class: 'empty' }, 'Sign in once while you have signal. After that, the app works offline.'),
      h('a', { class: 'btn primary big', href: '/field/login' }, 'Sign in'));
    return;
  }
  const all = await store.notes.all();
  // A slower read can finish after the worker already tapped another tab. Don't draw over it.
  if (!/^#\/notes?(\/|$)/.test(location.hash || '')) return;
  // ...or after someone else signed in on this phone. Never draw the old worker's notes.
  if (!(await stillMe(me))) {
    main.replaceChildren(h('p', { class: 'empty' }, 'Someone else signed in on this phone. Sign in again to see your notes.'),
      h('a', { class: 'btn primary big', href: '/field/login' }, 'Sign in'));
    return;
  }
  if (!/^#\/notes?(\/|$)/.test(location.hash || '')) return;
  const mine = all
    .filter((n) => n.owner_user_id === me.id && !n.deleted)
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const open = id && id !== 'new' ? mine.find((n) => n.local_id === id) : null;
  if (id && id !== 'new' && !open) { location.hash = '#/notes'; return; }

  const items = mine.map((n) => {
    const [label, cls] = stateOf(n);
    return h('li', {}, h('a', { class: `entry-card note-card${open && open.local_id === n.local_id ? ' current' : ''}`, href: `#/note/${n.local_id}` },
      h('strong', { class: 'note-text' }, n.body.slice(0, 120)),
      h('div', { class: 'entry-meta' }, when(n.created_at), ' ', h('span', { class: `badge small ${cls}` }, label)),
      n.last_error ? h('p', { class: 'note' }, n.last_error) : null));
  });
  const list = h('section', { class: 'notes-list', 'aria-label': 'My notes' },
    items.length ? h('ul', { class: 'entry-list' }, items)
      : h('p', { class: 'empty' }, 'No notes yet. Tap "+ Write a note".'));

  const editing = id === 'new' || open;
  const area = h('textarea', { id: 'note-body', rows: 8, maxlength: String(NOTE_MAX), placeholder: 'Write here.' });
  if (open) area.value = open.body;
  const error = h('p', { class: 'error', role: 'alert', hidden: true });
  const save = h('button', { class: 'btn primary big', type: 'button' }, 'Save note');
  const gone = open ? h('button', { class: 'btn secondary', type: 'button' }, 'Delete') : null;

  save.addEventListener('click', async () => {
    const body = area.value.trim();
    if (!body) { error.textContent = 'Write something first.'; error.hidden = false; area.focus(); return; }
    save.disabled = true;
    try {
      if (!(await stillMe(me))) {
        error.textContent = 'Someone else signed in on this phone. Sign in again, then write your note.';
        error.hidden = false;
        save.disabled = false;
        return;
      }
      const now = new Date().toISOString();
      const note = open || { local_id: store.uuid(), owner_user_id: me.id, created_at: now, synced: false };
      note.body = body.slice(0, NOTE_MAX);
      note.dirty = true;
      note.last_error = null;
      await store.notes.put(note);
      store.requestPersistence();
      location.hash = '#/notes';
      document.dispatchEvent(new CustomEvent('srca-notes-saved'));
    } catch {
      error.textContent = 'Could not save. Try again.';
      error.hidden = false;
      save.disabled = false;
    }
  });
  if (gone) {
    gone.addEventListener('click', async () => {
      if (!confirm('Delete this note?')) return;
      if (!(await stillMe(me))) { location.hash = '#/'; return; }
      // Always keep a marker (read fresh: an upload may have finished since this screen opened),
      // so the office copy is deleted too, and a copy still on its way cannot come back.
      const cur = (await store.notes.get(open.local_id)) || open;
      await store.notes.put({ ...cur, deleted: true, body: '', dirty: true });
      location.hash = '#/notes';
      document.dispatchEvent(new CustomEvent('srca-notes-saved'));
    });
  }

  const editor = editing ? h('section', { class: 'notes-editor', 'aria-label': open ? 'Your note' : 'Write a note' },
    h('label', { for: 'note-body' }, 'Your note'), area, error,
    h('p', { class: 'help' }, 'You and your leaders can read this note.'),
    h('p', { class: 'help' }, 'No internet? It saves on your phone. It sends later.'),
    h('div', { class: 'notes-actions' }, save, gone, h('a', { class: 'btn link', href: '#/notes' }, 'Close'))) : null;

  main.replaceChildren(...[
    h('h2', {}, 'Notes'),
    h('div', { class: `notes-split${editing ? ' editing' : ''}` }, list, editor),
    editing ? null : h('div', { class: 'add-bar' }, h('a', { class: 'btn primary big new-btn', href: '#/note/new' }, '+ Write a note')),
  ].filter(Boolean));
  if (editing) area.focus();
}

/**
 * Sends changed notes, then brings down changes made on another device.
 * Best effort: anything that goes wrong here is retried at the next sync and
 * must never stop entries from sending, so only a sign-out (AuthError) escapes.
 *
 * Shared-device safety: every write carries expected_user_id, and the list the
 * office sends back is only used if it says it belongs to the worker we synced
 * for. A different account's notes are never stored under this one.
 */
export async function syncNotes(me, fetchJson, AuthError) {
  try {
    for (const n of await store.notes.all()) {
      if (n.owner_user_id !== me.id || !n.dirty) continue;
      const url = `/api/field/notes/${n.local_id}`;
      const sentAt = n.updated_at;
      const json = { 'Content-Type': 'application/json', 'X-Expected-User-Id': String(me.id) };
      if (n.deleted) {
        const res = await fetchJson(url, { method: 'DELETE', headers: json, body: JSON.stringify({ expected_user_id: me.id }) });
        if (res.status === 401) throw new AuthError();
        // Only a real "deleted" answer clears the queue; 409 (other account) and errors keep it.
        if (res.ok && (await res.json().catch(() => ({}))).deleted) await store.notes.remove(n.local_id);
        continue;
      }
      const res = await fetchJson(url, {
        method: 'PUT',
        headers: json,
        body: JSON.stringify({ body: n.body, recorded_at: n.created_at, client_updated_at: sentAt, expected_user_id: me.id }),
      });
      if (res.status === 401) throw new AuthError();
      if (res.ok) {
        // Deleted on another device: the office keeps it deleted, so drop it here too.
        const ans = await res.json().catch(() => ({}));
        if (ans.deleted) await store.notes.remove(n.local_id);
        else if (ans.stale) {
          // The office already has a newer version (from another phone). Keep this worker's text
          // and say so, instead of calling it sent and letting the pull replace it.
          await store.notes.markRejected(n.local_id, sentAt, 'Another phone saved a newer version of this note. Read it, then save again if you still want your change.');
        } else await store.notes.markSent(n.local_id, sentAt);
      } else if (res.status === 400 || res.status === 403) {
        await store.notes.markRejected(n.local_id, sentAt, 'The office could not take this note. Please change it and save again.');
      }
    }
    const res = await fetchJson('/api/field/notes');
    if (res.status === 401) throw new AuthError();
    if (!res.ok) return;
    const data = await res.json();
    if (data.user_id !== me.id) return; // the session now belongs to someone else: keep nothing from it
    const server = Array.isArray(data.notes) ? data.notes : [];
    const seen = new Set();
    for (const s of server) {
      seen.add(s.client_note_id);
      const added = await store.notes.addIfAbsent({
        local_id: s.client_note_id, owner_user_id: me.id, body: s.body,
        created_at: s.recorded_at, dirty: false, synced: true,
      });
      if (!added) await store.notes.applyServer(s.client_note_id, s.body);
    }
    // The list stops at 300, so only trust "missing" when it came back short.
    if (server.length < 300) {
      for (const n of await store.notes.all()) {
        if (n.owner_user_id === me.id && !seen.has(n.local_id)) await store.notes.removeIfClean(n.local_id);
      }
    }
  } catch (err) {
    if (AuthError && err instanceof AuthError) throw err;
  }
}
