'use strict';
// Submission portal checklist (data/submission-portal.json) → pinned top section of the hosted view.
// Items marked `submitted` start checked (manual tick can override); unsubmitted items carry an
// MT due time that feeds the right-panel "Due today" list until ticked.

const fs = require('fs');
const { formatMT } = require('./util');

const PORTAL_SECTION_ID = 's-submission-portal';

function normalizePortal(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const list = Array.isArray(data.items) ? data.items : [];
  const items = [];
  for (const it of list) {
    if (!it || typeof it.text !== 'string' || !it.text.trim()) continue;
    const t = it.due ? Date.parse(it.due) : NaN;
    const hasDue = !Number.isNaN(t);
    items.push({
      id: `${PORTAL_SECTION_ID}-${items.length + 1}`,
      text: it.text.trim(),
      submitted: it.submitted === true,
      dueAt: hasDue ? new Date(t).toISOString() : null,
      dueMT: hasDue ? formatMT(new Date(t)) : '',
    });
  }
  if (!items.length) return null;
  return {
    id: PORTAL_SECTION_ID,
    title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : `Submission portal (${items.length} required)`,
    items,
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
