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
  assert.strictEqual(p.extras.length, 1);
  assert.strictEqual(p.extras[0].id, `${PORTAL_SECTION_ID}-extra-1`);
  assert.strictEqual(p.extras[0].text, 'Peer evaluation');
  assert.strictEqual(p.extras[0].extra, true);
  assert.strictEqual(p.extras[0].opensMT, 'Fri, Dec 4, 12:00 AM MT');
  assert.strictEqual(p.extras[0].dueMT, 'Fri, Dec 4, 11:59 PM MT');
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
    { text: 'Wednesday PNG', due: '2026-12-03T06:59:00Z' },
    { text: 'Thursday PNG', due: '2026-12-04T06:59:00Z' },
  ],
  extras: [
    { text: 'Peer evaluation', opens: '2026-12-04T07:00:00Z', due: '2026-12-05T06:59:00Z' },
  ],
});

test('renderPortal: submitted items start checked (preset), due today + next 48h shown, Peer eval hidden until Friday', () => {
  const r = renderPortal(portal, Date.parse('2026-12-01T18:00:00Z')); // Tue Dec 1, 11:00 AM MT
  assert.strictEqual(r.total, 4, 'extra Peer evaluation must not count toward required total');
  assert.strictEqual(r.done, 1);
  assert.ok(r.dropHtml.includes('class="sec-drop portal"'));
  assert.ok(r.dropHtml.includes('data-preset="1" checked'));
  assert.ok(r.dropHtml.includes('data-id="s-submission-portal-extra-1"'));
  assert.ok(r.dropHtml.includes('data-extra="1"'), 'extra checkbox marked data-extra="1" so client excludes it from count');
  assert.ok(r.dropHtml.includes('Memo &lt;b&gt;'), 'escapes text');
  assert.ok(!r.dropHtml.includes('data-auto="1"'), 'portal items are never repo-evidence auto items');
  assert.match(r.dueHtml, /<li data-portal-due="s-submission-portal-2" data-t="\d+">/);
  assert.match(r.dueHtml, /<li data-portal-due="s-submission-portal-3" data-t="\d+" hidden>/);
  assert.match(r.dueHtml, /<li data-portal-due48="s-submission-portal-3" data-t="\d+">/, 'Wednesday PNG appears in Next 48h on Tuesday');
  assert.match(r.dueHtml, /<li data-portal-due48="s-submission-portal-4" data-t="\d+" hidden>/, 'Thursday PNG (>48h away on Tue 11 AM) stays hidden');
  assert.match(r.dueHtml, /<li data-portal-due48="s-submission-portal-extra-1" data-t="\d+" data-opens="\d+" hidden>/, 'Peer eval stays hidden before Friday');
  assert.ok(r.dueHtml.includes('<span id="portal-due-n">1</span>'));
  assert.ok(r.dueHtml.includes('<span id="portal-due48-n">1</span>'));
  assert.ok(r.progHtml.includes('data-prog="s-submission-portal"'));
});

test('renderPortal: Peer evaluation stays hidden on Thu Dec 3 evening and appears on Fri Dec 4 after 12:00 AM MT', () => {
  const thuNight = renderPortal(portal, Date.parse('2026-12-04T06:00:00Z')); // Thu Dec 3, 11:00 PM MT (1h before Fri open)
  assert.match(thuNight.dueHtml, /<li data-portal-due="s-submission-portal-extra-1" data-t="\d+" data-opens="\d+" hidden>/);
  assert.match(thuNight.dueHtml, /<li data-portal-due48="s-submission-portal-extra-1" data-t="\d+" data-opens="\d+" hidden>/);

  const friMorning = renderPortal(portal, Date.parse('2026-12-04T15:00:00Z')); // Fri Dec 4, 8:00 AM MT
  assert.match(friMorning.dueHtml, /<li data-portal-due="s-submission-portal-extra-1" data-t="\d+" data-opens="\d+">/);
});

test('renderPortal: after midnight MT the Tuesday item is overdue and stays listed until ticked', () => {
  const r = renderPortal(portal, Date.parse('2026-12-02T08:00:00Z'));
  assert.match(r.dueHtml, /data-portal-due="s-submission-portal-2" data-t="\d+" class="late"/);
});

test('renderStaticPage pins the portal above the checklist sections and folds required items (not extras) into overall progress', () => {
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
  assert.ok(html.includes('id="check-overall-sub">1 / 5</span>'));
  assert.ok(html.includes('id="portal-due"'));
  assert.ok(html.indexOf('id="portal-due"') > html.indexOf('id="progress-panel"'), 'Due today lives in the right column');
  assert.ok(html.includes("data-preset')==='1'"), 'client treats preset like a default-checked item');
  assert.ok(html.includes(':not([data-extra="1"])'), 'client excludes extra items from required progress count');
});
