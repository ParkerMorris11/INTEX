'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { renderStaticPage, initials, textStatus } = require('../lib/render-static');

const state = {
  generatedAtMT: 'Tue, Dec 1, 9:00 AM MT',
  simpleChecklist: {
    title: 'INTEX Fall 2026 (SRCA): simple checklist',
    intro: 'Due Thursday',
    total: 2,
    sections: [
      { id: 's-brand', title: 'Brand', items: [{ id: 's-brand-1', text: '<b>x</b> logo' }] },
      { id: 's-public-site', title: 'Public site', items: [{ id: 's-public-site-1', text: 'Home page' }] },
    ],
  },
  panels: {
    requirements: {
      total: 2, done: 1, partial: 1, missing: 0,
      classes: [{ key: 'IS401', name: 'IS 401', total: 2, done: 1, partial: 1, missing: 0, requirements: [
        { id: 'A-1', cls: 'IS401', section: 'IS 401 — Tuesday FigJam content', text: '<b>x</b>', status: 'partial', owner: 'Liam', nextStep: 'Do it', nextDueAt: '2026-12-01T20:00:00Z', nextDueMT: 'Tue, Dec 1, 1:00 PM MT' },
        { id: 'A-2', cls: 'IS401', section: 'Trello', text: 'y', status: 'done', owner: 'Spencer' },
      ] }],
    },
    prs: { rows: [{ number: 1, title: 't', mergeNote: 'open' }] },
    domains: { rows: [{ id: 'D0', domain: 'Deploy', owner: 'Parker', status: '🟡 running' }] },
  },
};

test('groups by class then requirement group, escapes text, links due items into groups', () => {
  const html = renderStaticPage(state, { now: '2026-12-01T16:00:00Z' });
  assert.match(html, /id="c-is401"/);
  assert.match(html, /id="g-is401-tuesday-figjam-content"/);
  assert.match(html, /id="g-is401-trello"/);
  assert.match(html, /href="#g-is401-tuesday-figjam-content"/);
  assert.ok(!html.includes('<b>x</b>'));
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
});

test('simple checklist is the main view with escaped items and percentage bars', () => {
  const html = renderStaticPage(state, { now: '2026-12-01T16:00:00Z' });
  assert.match(html, /id="checklist"/);
  assert.match(html, /id="check-overall-bar"/);
  assert.match(html, /id="s-brand"/);
  assert.match(html, /id="s-public-site"/);
  assert.match(html, /data-id="s-brand-1"/);
  assert.match(html, /Due today/);
  assert.match(html, /By class/);
  assert.match(html, /intex-407-simple-reqs-v1/);
  assert.match(html, /localStorage/);
  assert.ok(!html.includes('<b>x</b> logo'));
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt; logo/);
  // Official class groups stay on the page, further down.
  assert.ok(html.indexOf('id="checklist"') < html.indexOf('id="c-is401"'));
  assert.ok(html.indexOf('id="s-brand"') < html.indexOf('id="c-is401"'));
});

test('helpers', () => {
  assert.strictEqual(initials('Spencer (Parker backup)'), 'S');
  assert.strictEqual(textStatus('✅ merged'), 'done');
  assert.strictEqual(textStatus('🟡 running'), 'partial');
  assert.strictEqual(textStatus('⏸️ prompt ready'), 'blocked');
});
