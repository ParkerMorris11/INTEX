/**
 * conflicts.js — "Your phone version" vs "Server version", choose one.
 *
 * A conflict happens when this phone edited an entry offline while someone
 * else (another worker or an admin) changed the same entry on the server.
 * The server refused our edit with HTTP 409 and sent its copy back. We never
 * pick a winner silently: both versions are shown, differing rows are
 * highlighted, and the worker taps one.
 *
 *  - Keep mine: re-send the phone version on top of the server's latest
 *    version_number (so the server accepts it this time).
 *  - Use server version: throw away the phone edit and take the server copy
 *    (re-sent once so the server's conflict flag is cleared).
 *
 * Either way the next PUT carries `resolution` ('kept_phone' or
 * 'kept_server'), so the server can close its saved conflict record and the
 * entry leaves the admin review queue's conflict list.
 */

import { h, TYPES } from './form.js';
import { serverToData } from './sync.js';

// Turns a stored value into words for the compare table.
function label(ref, key, value, data) {
  if (value === null || value === undefined || value === '') return '—';
  if (key === 'entry_type') return TYPES[value]?.label || value;
  if (key === 'project_id') return (ref?.projects || []).find((p) => p.id === Number(value))?.name || `Project #${value}`;
  if (key === 'location') return data.latitude != null ? `${Number(data.latitude).toFixed(5)}, ${Number(data.longitude).toFixed(5)}` : (data.location_note || '—');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

/** Rows to compare: the common fields plus every detail key either side has. */
function rows(mine, theirs) {
  const base = [
    ['entry_type', 'Type'],
    ['project_id', 'Project'],
    ['entry_date', 'Date'],
    ['people_served', 'People served'],
    ['location', 'Location'],
    ['notes', 'Note'],
  ];
  const type = TYPES[mine.entry_type] || TYPES[theirs.entry_type];
  const detailKeys = new Set([...Object.keys(mine.details || {}), ...Object.keys(theirs.details || {})]);
  const detailRows = [...detailKeys].map((k) => [`details.${k}`, type?.fields.find((f) => f.key === k)?.label || k]);
  return [...base, ...detailRows];
}

// The value to compare for one row.
function valueOf(data, key) {
  if (key === 'location') return `${data.latitude}|${data.longitude}|${data.location_note || ''}`;
  if (key.startsWith('details.')) return (data.details || {})[key.slice(8)];
  return data[key];
}

// Draws both copies. Rows that differ come first. The worker taps which one to keep.
export function renderConflict(root, { entry, ref, onKeepMine, onUseServer, onBack }) {
  const mine = entry.data;
  const theirs = serverToData(entry.server_copy);

  const table = h('div', { class: 'compare', role: 'table', 'aria-label': 'Compare versions' },
    h('div', { class: 'compare-row head', role: 'row' },
      h('span', { role: 'columnheader' }, ''),
      h('span', { role: 'columnheader' }, 'My phone\'s copy'),
      h('span', { role: 'columnheader' }, 'Office copy')));

  // Rows that differ come first, so the worker sees what is different without hunting.
  const isDiff = ([key]) => String(valueOf(mine, key) ?? '') !== String(valueOf(theirs, key) ?? '');
  const ordered = [...rows(mine, theirs).filter(isDiff), ...rows(mine, theirs).filter((r) => !isDiff(r))];
  for (const [key, name] of ordered) {
    const a = valueOf(mine, key);
    const b = valueOf(theirs, key);
    // Compare loosely so 5 and "5" (or null and "") don't show as a difference.
    const differs = String(a ?? '') !== String(b ?? '');
    const shortKey = key.startsWith('details.') ? key.slice(8) : key;
    table.append(h('div', { class: `compare-row${differs ? ' differs' : ''}`, role: 'row' },
      h('span', { role: 'rowheader' }, name, differs ? h('em', {}, ' (different)') : null),
      h('span', { role: 'cell' }, h('small', { class: 'who' }, 'Phone: '), label(ref, shortKey, a, mine)),
      h('span', { role: 'cell' }, h('small', { class: 'who' }, 'Office: '), label(ref, shortKey, b, theirs))));
  }

  const who = entry.server_copy.review_status === 'approved'
    ? 'A leader already approved the office copy.'
    : 'Someone else also changed this.';

  const help = entry.server_copy.review_status === 'approved'
    ? `${who} That approved copy stays active. The other copy is kept only in the conflict log.`
    : `${who} Pick which version becomes the active entry. If a leader already approved the office copy, that copy stays.`;

  root.replaceChildren(
    h('h2', {}, 'Pick one'),
    h('p', { class: 'help' }, help),
    table,
    h('div', { class: 'actions' },
      // If a leader already approved the office copy, the server refuses "keep mine", so do not offer it.
      entry.server_copy.review_status === 'approved' ? null
        : h('button', { type: 'button', class: 'btn secondary big', onclick: onKeepMine }, 'Keep phone'),
      h('button', { type: 'button', class: 'btn secondary big', onclick: onUseServer }, 'Use office'),
      h('button', { type: 'button', class: 'btn link', onclick: onBack }, 'Decide later')));
}

/** Applies "Keep mine": our data stays, but we now build on the server's latest version. */
export function keepMine(entry) {
  entry.version_number = entry.server_copy.version_number;
  entry.server_copy = null;
  entry.resolution = 'kept_phone';
  entry.dirty = true;
  entry.sync_state = 'local';
  entry.attempts = 0;
  entry.next_try_at = null;
  return entry;
}

/** Applies "Use server version": the phone copy is replaced by the server copy. */
export function useServer(entry) {
  const s = entry.server_copy;
  entry.data = serverToData(s);
  entry.version_number = s.version_number;
  entry.review_status = s.review_status;
  entry.reviewer_note = s.reviewer_note || null;
  entry.server_copy = null;
  entry.resolution = 'kept_server';
  // Send the server's own values back once (on top of its version) so the
  // server clears its 'conflict' flag. If it was approved meanwhile, the
  // server answers 423 and sync.js simply keeps the server copy.
  entry.dirty = true;
  entry.sync_state = 'local';
  return entry;
}
