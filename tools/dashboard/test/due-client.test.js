'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { computeDue, timing } = require('../lib/due-client');
const { renderStaticPage } = require('../lib/render-static');

const H = 3600 * 1000;
// 2026-12-01 09:00 MT = 16:00Z
const now = Date.parse('2026-12-01T16:00:00Z');
const items = [
  { id: 'late', t: Date.parse('2026-12-01T15:00:00Z'), status: 'missing' },        // 8 AM MT today, overdue
  { id: 'tonight', t: Date.parse('2026-12-02T06:30:00Z'), status: 'partial' },     // 11:30 PM MT Dec 1 (next UTC day)
  { id: 'tomorrow', t: Date.parse('2026-12-02T15:00:00Z'), status: 'missing' },    // 8 AM MT Dec 2
  { id: 'far', t: Date.parse('2026-12-05T00:00:00Z'), status: 'missing' },
  { id: 'doneToday', t: Date.parse('2026-12-01T20:00:00Z'), status: 'done' },
];

test('buckets by America/Denver day, not UTC', () => {
  const d = computeDue(items, now, Date.parse('2026-12-05T00:00:00Z'));
  assert.deepStrictEqual(d.today.map((r) => r.id), ['late', 'tonight']);
  assert.deepStrictEqual(d.next48.map((r) => r.id), ['tomorrow']);
  assert.strictEqual(d.overdue, 1);
  assert.strictEqual(d.daysLeft, 4);
});

test('results move with the clock (stays correct between builds)', () => {
  const later = Date.parse('2026-12-02T16:00:00Z'); // Wed 9 AM MT
  const d = computeDue(items, later, null);
  assert.deepStrictEqual(d.today.map((r) => r.id), ['late', 'tonight', 'tomorrow']);
  assert.strictEqual(d.overdue, 3);
  assert.strictEqual(d.daysLeft, null);
});

test('timing labels', () => {
  assert.deepStrictEqual(timing(now - 1, now), ['missing', 'Overdue']);
  assert.deepStrictEqual(timing(now + 2 * H, now), ['partial', 'Due < 3h']);
  assert.deepStrictEqual(timing(now + 5 * H, now), ['done', 'On track']);
});

test('page embeds browser recompute + safe JSON payload and keeps build-time fallback', () => {
  const state = { panels: { requirements: { total: 1, done: 0, classes: [{ key: 'IS401', name: 'IS 401', total: 1, done: 0, partial: 0, missing: 1,
    requirements: [{ id: 'X', cls: 'IS401', section: 'Trello', text: '</script><script>alert(1)</script>', status: 'missing', nextDueAt: '2026-12-01T20:00:00Z', nextDueMT: 'Tue, Dec 1, 1:00 PM MT' }] }] } } };
  const html = renderStaticPage(state, { now: '2026-12-01T16:00:00Z' });
  assert.match(html, /id="due-data"/);
  assert.match(html, /var computeDue=function computeDue/);
  const payload = html.split('id="due-data">')[1].split('</script>')[0];
  assert.ok(!payload.includes('<'), 'payload must not contain a raw <');
  assert.match(html, /<tbody id="due-today-body"[^>]*><tr data-cls="IS401">/);
});
