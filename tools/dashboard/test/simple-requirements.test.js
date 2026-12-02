'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseSimpleRequirements, slug, percent } = require('../lib/simple-requirements');

test('parses title, intro, headers, and unchecked items', () => {
  const data = parseSimpleRequirements(
    '# Title here\nDue tomorrow\n\n## Brand\n- [ ] Logo\n- [x] Fonts\n\n## Public site\n- [ ] Home page\n'
  );
  assert.equal(data.title, 'Title here');
  assert.equal(data.intro, 'Due tomorrow');
  assert.equal(data.total, 3);
  assert.equal(data.sections.length, 2);
  assert.equal(data.sections[0].id, 's-brand');
  assert.equal(data.sections[0].title, 'Brand');
  assert.equal(data.sections[0].items[0].id, 's-brand-1');
  assert.equal(data.sections[0].items[0].text, 'Logo');
  assert.equal(data.sections[0].items[0].checked, false);
  assert.equal(data.sections[0].items[1].checked, true);
  assert.equal(data.sections[1].id, 's-public-site');
  assert.equal(data.sections[1].items[0].text, 'Home page');
});

test('slug and percent helpers', () => {
  assert.equal(slug('IS 401 (project management)'), 'is-401-project-management');
  assert.equal(slug(''), 'section');
  assert.equal(percent(0, 10), 0);
  assert.equal(percent(1, 3), 33);
  assert.equal(percent(2, 3), 67);
  assert.equal(percent(5, 5), 100);
  assert.equal(percent(0, 0), 0);
});

test('bundled simple-requirements.md has 14 sections and 115 items', () => {
  const md = fs.readFileSync(
    path.join(__dirname, '..', 'data', 'simple-requirements.md'),
    'utf8'
  );
  const data = parseSimpleRequirements(md);
  assert.match(data.title, /INTEX Fall 2026/);
  assert.equal(data.sections.length, 14);
  assert.equal(data.total, 115);
  assert.ok(data.sections.every((s) => s.items.length > 0));
  const ids = data.sections.flatMap((s) => [s.id, ...s.items.map((i) => i.id)]);
  assert.equal(new Set(ids).size, ids.length, 'ids must be unique');
  assert.ok(!md.toLowerCase().includes('parkq15'), 'source md must not contain a personal email');
});

test('checked flag: "- [x]" and "- [X]" are checked, "- [ ]" is not, and text excludes the checkbox', () => {
  const data = parseSimpleRequirements('## A\n- [ ] One\n- [x] Two\n- [X] Three\n');
  const items = data.sections[0].items;
  assert.deepEqual(items.map((i) => i.checked), [false, true, true]);
  assert.deepEqual(items.map((i) => i.text), ['One', 'Two', 'Three']);
});
