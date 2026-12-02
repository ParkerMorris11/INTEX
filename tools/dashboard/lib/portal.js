'use strict';
// Submission portal checklist (data/submission-portal.json) → pinned top section of the hosted view.
// Items marked `submitted` start checked (manual tick can override); unsubmitted items carry an
// MT due time that feeds the right-panel "Due today / Next 48h" card until ticked.
// Optional `extras` (e.g. Peer evaluation) render below the required items without counting toward
// the 14 required total, and honor an `opens` timestamp before appearing as due.

const fs = require('fs');
const { formatMT } = require('./util');

const PORTAL_SECTION_ID = 's-submission-portal';

function normalizePortalItem(it, id, extra) {
  if (!it || typeof it.text !== 'string' || !it.text.trim()) return null;
  const dueMs = it.due ? Date.parse(it.due) : NaN;
  const hasDue = !Number.isNaN(dueMs);
  const opensMs = it.opens ? Date.parse(it.opens) : NaN;
  const hasOpens = !Number.isNaN(opensMs);
  return {
    id,
    text: it.text.trim(),
    submitted: it.submitted === true,
    extra: Boolean(extra),
    opensAt: hasOpens ? new Date(opensMs).toISOString() : null,
    opensMT: hasOpens ? formatMT(new Date(opensMs)) : '',
    dueAt: hasDue ? new Date(dueMs).toISOString() : null,
    dueMT: hasDue ? formatMT(new Date(dueMs)) : '',
  };
}

function normalizePortal(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const list = Array.isArray(data.items) ? data.items : [];
  const items = [];
  for (const it of list) {
    const norm = normalizePortalItem(it, `${PORTAL_SECTION_ID}-${items.length + 1}`, false);
    if (norm) items.push(norm);
  }
  if (!items.length) return null;

  const extraList = Array.isArray(data.extras) ? data.extras : [];
  const extras = [];
  for (const it of extraList) {
    const norm = normalizePortalItem(it, `${PORTAL_SECTION_ID}-extra-${extras.length + 1}`, true);
    if (norm) extras.push(norm);
  }

  return {
    id: PORTAL_SECTION_ID,
    title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : `Submission portal (${items.length} required)`,
    items,
    extras,
    total: items.length,
    submitted: items.filter((i) => i.submitted).length,
  };
}

function loadPortal(filePath) {
  try {
    return normalizePortal(JSON.parse(fs.readFileSync(filePath, 'utf8')));
  } catch (e) {
    return null;
  }
}

module.exports = { PORTAL_SECTION_ID, normalizePortal, loadPortal };
