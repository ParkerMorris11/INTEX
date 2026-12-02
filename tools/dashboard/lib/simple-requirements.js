'use strict';

// Parse the plain markdown checklist (## headers, - [ ] items) into
// a structure the hosted dashboard can render.

function slug(text) {
  const s = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return s || 'section';
}

function parseSimpleRequirements(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  let title = 'Simple checklist';
  const introParts = [];
  const sections = [];
  const usedIds = new Set();
  let current = null;
  let seenSection = false;

  function uniqueId(base) {
    let id = base;
    let n = 2;
    while (usedIds.has(id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    usedIds.add(id);
    return id;
  }

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    if (/^# /.test(line) && !/^## /.test(line)) {
      const t = line.replace(/^#\s+/, '').trim();
      if (t) title = t;
      continue;
    }
    if (/^## /.test(line)) {
      seenSection = true;
      const heading = line.replace(/^##\s+/, '').trim();
      current = {
        id: uniqueId(`s-${slug(heading)}`),
        title: heading,
        items: [],
      };
      sections.push(current);
      continue;
    }
    const m = line.match(/^- \[([ xX])\]\s+(.*)$/);
    if (m && current) {
      const text = m[2].trim();
      if (!text) continue;
      const itemId = uniqueId(`${current.id}-${current.items.length + 1}`);
      current.items.push({
        id: itemId,
        text,
        checked: m[1] !== ' ',
      });
      continue;
    }
    if (!seenSection && line.trim()) {
      introParts.push(line.trim());
    }
  }

  const total = sections.reduce((n, s) => n + s.items.length, 0);
  return {
    title,
    intro: introParts.join(' '),
    sections,
    total,
  };
}

function percent(done, total) {
  if (!total) return 0;
  return Math.round((done / total) * 100);
}

module.exports = { parseSimpleRequirements, slug, percent };
