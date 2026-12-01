'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { normalizePortal, loadPortal, PORTAL_SECTION_ID } = require('../lib/portal');
const { renderPortal, renderStaticPage } = require('../lib/render-static');

const DATA = path.join(__dirname, '..', 'data', 'submission-portal.json');

test('data/submission-portal.json: 14 required items, 4 already submitted, the rest due by Thu 11:59 PM MT', () => {
  const p = loadPortal(DATA);
  assert.ok(p, 'portal data should load');
  assert.strictEqual(p.total, 14);
  assert.strictEqual(p.submitted, 4);
  assert.match(p.title, /Submission portal \(14 required\)/);
  const submitted = p.items.filter((i) => i.submitted).map((i) => i.text);
  assert.deepStrictEqual(submitted, ['Service project memo', 'Figma board link', 'Trello board link', 'IS 401 Monday FigJam PNG']);
  const open = p.items.filter((i) => !i.submitted);
  assert.strictEqual(open.length, 10);
  for (const it of open) assert.ok(it.dueAt, `${it.text} needs a due time`);
  const tue = p.items.find((i) => /Tuesday/.test(i.text));
  assert.strictEqual(tue.dueMT, 'Tue, Dec 1, 11:59 PM MT');
  const wed = p.items.find((i) => /Wednesday/.test(i.text));
  assert.strictEqual(wed.dueMT, 'Wed, Dec 2, 11:59 PM MT');
  for (const it of open.filter((i) => !/Tuesday|Wednesday/.test(i.text))) {
    assert.strictEqual(it.dueMT, 'Thu, Dec 3, 11:59 PM MT', it.text);
  }
  assert.ok(p.items.every((i, n) => i.id === `${PORTAL_SECTION_ID}-${n + 1}`));
});

test('normalizePortal drops blank items and returns null when empty', () => {
  assert.strictEqual(normalizePortal(null), null);
  assert.strictEqual(normalizePortal({ items: [{ text: '  ' }] }), null);
  const p = normalizePortal({ items: [{ text: 'A', submitted: true }, { text: 'B', due: 'nope' }] });
  assert.strictEqual(p.total, 2);
  assert.strictEqual(p.items[1].dueAt, null);
  assert.strictEqual(p.title, 'Submission portal (2 required)');
});

const portal = normalizePortal({
  title: 'Submission portal (3 required)',
  items: [
    { text: 'Memo <b>', submitted: true },
    { text: 'Tuesday PNG', due: '2026-12-02T06:59:00Z' },
    { text: 'Thursday PNG', due: '2026-12-04T06:59:00Z' },
  ],
});

test('renderPortal: submitted items start checked (preset), due today shows in Due today, later items hidden', () => {
  const r = renderPortal(portal, Date.parse('2026-12-01T18:00:00Z'));
  assert.strictEqual(r.total, 3);
  assert.strictEqual(r.done, 1);
  assert.ok(r.dropHtml.includes('class="sec-drop portal"'));
  assert.ok(r.dropHtml.includes('data-preset="1" checked'));
  assert.ok(r.dropHtml.includes('Memo &lt;b&gt;'), 'escapes text');
  assert.ok(!r.dropHtml.includes('data-auto="1"'), 'portal items are never repo-evidence auto items');
  assert.match(r.dueHtml, /<li data-portal-due="s-submission-portal-2" data-t="\d+">/);
  assert.match(r.dueHtml, /<li data-portal-due="s-submission-portal-3" data-t="\d+" hidden>/);
  assert.ok(r.dueHtml.includes('<span id="portal-due-n">1</span>'));
  assert.ok(r.progHtml.includes('data-prog="s-submission-portal"'));
});

test('renderPortal: after midnight MT the Tuesday item is overdue and stays listed until ticked', () => {
  const r = renderPortal(portal, Date.parse('2026-12-02T08:00:00Z'));
  assert.match(r.dueHtml, /data-portal-due="s-submission-portal-2" data-t="\d+" class="late"/);
});

test('renderStaticPage pins the portal above the checklist sections and folds it into overall progress', () => {
  const state = {
    generatedAtMT: 'Tue, Dec 1, 9:00 AM MT',
    submissionPortal: portal,
    simpleChecklist: { total: 1, sections: [{ id: 's-brand', title: 'Brand', items: [{ id: 's-brand-1', text: 'Logo' }] }] },
    panels: {},
  };
  const html = renderStaticPage(state, { now: '2026-12-01T18:00:00Z' });
  const iPortal = html.indexOf('id="s-submission-portal"');
  const iBrand = html.indexOf('id="s-brand"');
  assert.ok(iPortal > -1 && iBrand > iPortal, 'portal is the first section');
  assert.ok(html.includes('id="check-overall-sub">1 / 4</span>'));
  assert.ok(html.includes('id="portal-due"'));
  assert.ok(html.indexOf('id="portal-due"') > html.indexOf('id="progress-panel"'), 'Due today lives in the right column');
  assert.ok(html.includes("data-preset')==='1'"), 'client treats preset like a default-checked item');
});
