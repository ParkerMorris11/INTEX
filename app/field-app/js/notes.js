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

function when(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `Today · ${t}` : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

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
  const mine = (await store.notes.all())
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
  const area = h('textarea', { id: 'note-body', rows: 8, maxlength: String(NOTE_MAX), placeholder: 'Write here. Your leader can read this note.' });
  if (open) area.value = open.body;
  const error = h('p', { class: 'error', role: 'alert', hidden: true });
  const save = h('button', { class: 'btn primary big', type: 'button' }, 'Save note');
  const gone = open ? h('button', { class: 'btn secondary', type: 'button' }, 'Delete') : null;

  save.addEventListener('click', async () => {
    const body = area.value.trim();
    if (!body) { error.textContent = 'Write something first.'; error.hidden = false; area.focus(); return; }
    save.disabled = true;
    try {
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
      // Never sent: just remove it. Already sent: keep a marker so the office copy is deleted too.
      if (open.synced) await store.notes.put({ ...open, deleted: true, body: '', dirty: true });
      else await store.notes.remove(open.local_id);
      location.hash = '#/notes';
      document.dispatchEvent(new CustomEvent('srca-notes-saved'));
    });
  }

  const editor = editing ? h('section', { class: 'notes-editor', 'aria-label': open ? 'Your note' : 'Write a note' },
    h('label', { for: 'note-body' }, 'Your note'), area, error,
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
 * Sends changed notes, then copies down notes written on another device.
 * A note changed on two devices keeps the last one sent; an already-saved local
 * copy is never replaced by the pull (known limit, small notes only).
 * Best effort: anything that goes wrong here is retried at the next sync and
 * must never stop entries from sending, so only a sign-out (AuthError) escapes.
 */
export async function syncNotes(me, fetchJson, AuthError) {
  try {
    for (const n of await store.notes.all()) {
      if (n.owner_user_id !== me.id || !n.dirty) continue;
      const url = `/api/field/notes/${n.local_id}`;
      const sentAt = n.updated_at;
      let res;
      if (n.deleted) {
        res = await fetchJson(url, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        if (res.status === 401) throw new AuthError();
        if (res.ok) await store.notes.remove(n.local_id);
        continue;
      }
      res = await fetchJson(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: n.body, recorded_at: n.created_at, expected_user_id: n.owner_user_id }),
      });
      if (res.status === 401) throw new AuthError();
      if (res.ok) {
        await store.notes.markSent(n.local_id, sentAt);
      } else if (res.status === 400 || res.status === 403) {
        // The office refused it. Say so once; sending resumes after the worker edits it.
        n.last_error = 'The office could not take this note. Please change it and save again.';
        n.dirty = false;
        await store.notes.put(n);
      }
    }
    const res = await fetchJson('/api/field/notes');
    if (res.status === 401) throw new AuthError();
    if (!res.ok) return;
    const { notes: server } = await res.json();
    for (const s of server || []) {
      await store.notes.addIfAbsent({
        local_id: s.client_note_id, owner_user_id: me.id, body: s.body,
        created_at: s.recorded_at, dirty: false, synced: true,
      });
    }
  } catch (err) {
    if (AuthError && err instanceof AuthError) throw err;
  }
}
