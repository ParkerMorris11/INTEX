'use strict';

const { findSection, parseTable, stripInline } = require('./util');

const DAY_INDEX = {
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
  sun: 7,
};

function updateFence(line, fence) {
  if (!fence) {
    const m = /^\s{0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (m) {
      const char = m[1][0];
      if (char === '`' && m[2].includes('`')) return { fence: null, skip: false };
      return { fence: { char, len: m[1].length }, skip: true };
    }
    return { fence: null, skip: false };
  }
  const closeRe = new RegExp(`^\\s{0,3}${fence.char}{${fence.len},}\\s*$`);
  if (closeRe.test(line)) {
    return { fence: null, skip: true };
  }
  return { fence, skip: true };
}

function parseLastUpdated(md) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  let fence = null;
  for (const line of lines) {
    const state = updateFence(line, fence);
    fence = state.fence;
    if (state.skip) continue;

    const match = /Last updated:\s*\*\*(.+?)\*\*/i.exec(line);
    if (match) {
      const value = stripInline(match[1]);
      return value || null;
    }
  }
  return null;
}

function mapColumns(headers, matchers) {
  const indices = {};
  for (const [key] of matchers) {
    indices[key] = -1;
  }

  headers.forEach((rawHeader, idx) => {
    const normalized = stripInline(rawHeader).toLowerCase();
    for (const [key, predicate] of matchers) {
      if (indices[key] === -1 && predicate(normalized)) {
        indices[key] = idx;
        break;
      }
    }
  });

  return indices;
}

function getCell(row, idx) {
  if (idx < 0 || idx >= row.length) return '';
  return row[idx] ?? '';
}

function parsePrs(md) {
  const section = findSection(md, 'PR status');
  if (!section) return { found: false, rows: [] };

  const table = parseTable(section.lines);
  if (!table) return { found: false, rows: [] };

  const idx = mapColumns(table.headers, [
    ['pr', (h) => h === 'pr'],
    ['branch', (h) => h.includes('branch')],
    ['title', (h) => h.includes('title')],
    ['firstReview', (h) => h.includes('first review')],
    ['fixes', (h) => h.includes('fixes')],
    ['opusReview', (h) => h.includes('opus')],
    ['codexReview', (h) => h.includes('codex')],
    ['mergeNote', (h) => h.includes('merge')],
  ]);

  const rows = table.rows.map((row) => {
    const prText = stripInline(getCell(row, idx.pr));
    const prMatch = /#?(\d+)/.exec(prText);
    const number = prMatch ? Number.parseInt(prMatch[1], 10) : null;

    const branchRaw = stripInline(getCell(row, idx.branch));
    const arrowParts = branchRaw.split(/\s*(?:→|->)\s*/);
    const head = (arrowParts[0] ?? '').trim();
    const base = arrowParts.length > 1 ? arrowParts.slice(1).join(' → ').trim() : '';

    return {
      number,
      title: stripInline(getCell(row, idx.title)),
      head,
      base,
      firstReview: stripInline(getCell(row, idx.firstReview)),
      fixes: stripInline(getCell(row, idx.fixes)),
      opusReview: stripInline(getCell(row, idx.opusReview)),
      codexReview: stripInline(getCell(row, idx.codexReview)),
      mergeNote: stripInline(getCell(row, idx.mergeNote)),
    };
  });

  return { found: true, rows };
}

function parseNextUp(md) {
  const section = findSection(md, 'Next up');
  if (!section) return { found: false, items: [] };

  const items = [];
  let fence = null;
  for (const line of section.lines) {
    const state = updateFence(line, fence);
    fence = state.fence;
    if (state.skip) continue;

    const match = /^\s*(\d+)\.\s+\[( |x|X)\]\s+(.*)/.exec(line);
    if (match) {
      items.push({
        n: Number.parseInt(match[1], 10),
        done: match[2].toLowerCase() === 'x',
        text: stripInline(match[3]),
      });
    }
  }

  return { found: true, items };
}

function parseDomains(md) {
  const section = findSection(md, 'Domains & agents');
  if (!section) return { found: false, rows: [] };

  const table = parseTable(section.lines);
  if (!table) return { found: false, rows: [] };

  const idx = mapColumns(table.headers, [
    ['id', (h) => h.includes('#')],
    ['domain', (h) => h.includes('domain')],
    ['rubric', (h) => h.includes('rubric')],
    ['wave', (h) => h.includes('wave')],
    ['thread', (h) => h.includes('thread')],
    ['models', (h) => h.includes('builder')],
    ['owner', (h) => h.includes('owner')],
    ['status', (h) => h.includes('status')],
    ['branch', (h) => h.includes('branch')],
    ['lastUpdate', (h) => h.includes('last update')],
  ]);

  const rows = table.rows.map((row) => ({
    id: stripInline(getCell(row, idx.id)),
    domain: stripInline(getCell(row, idx.domain)),
    rubric: stripInline(getCell(row, idx.rubric)),
    wave: stripInline(getCell(row, idx.wave)),
    thread: stripInline(getCell(row, idx.thread)),
    models: stripInline(getCell(row, idx.models)),
    owner: stripInline(getCell(row, idx.owner)),
    status: stripInline(getCell(row, idx.status)),
    branch: stripInline(getCell(row, idx.branch)),
    lastUpdate: stripInline(getCell(row, idx.lastUpdate)),
  }));

  return { found: true, rows };
}

function splitLogEntry(raw, domain) {
  const cleaned = stripInline(raw);
  const sepIdx = cleaned.indexOf(' · ');
  if (sepIdx === -1) {
    return { when: '', text: cleaned, domain };
  }
  return {
    when: cleaned.slice(0, sepIdx).trim(),
    text: cleaned.slice(sepIdx + 3).trim(),
    domain,
  };
}

function parseWhenKey(when) {
  if (typeof when !== 'string' || !when.trim()) return null;
  const match =
    /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s+(?:[a-z]{3,9}\s+\d{1,2},?\s+)?(\d{1,2}):(\d{2})\s*(am|pm)\b/i.exec(
      when.trim()
    );
  if (!match) return null;

  const day = DAY_INDEX[match[1].toLowerCase()];
  const hour = Number.parseInt(match[2], 10);
  const minute = Number.parseInt(match[3], 10);
  const ampm = match[4].toLowerCase();

  if (!day || hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;

  let hour24 = hour % 12;
  if (ampm === 'pm') hour24 += 12;

  return day * 1440 + hour24 * 60 + minute;
}

function findHeadingLineIndex(md, title) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  let fence = null;
  for (let i = 0; i < lines.length; i += 1) {
    const state = updateFence(lines[i], fence);
    fence = state.fence;
    if (state.skip) continue;

    const m = /^\s{0,3}(#{1,6})[ \t]+(.*)$/.exec(lines[i]);
    if (m) {
      const text = m[2].replace(/[ \t]+#+[ \t]*$/, '').trim();
      if (text === title) return i;
    }
  }
  return Number.MAX_SAFE_INTEGER;
}

function parseLog(md) {
  const updateSec = findSection(md, 'Update log');
  const checklistsSec = findSection(md, 'Domain checklists');

  if (!updateSec && !checklistsSec) {
    return { found: false, entries: [] };
  }

  const collected = [];
  let order = 0;

  function collectUpdateLog() {
    if (!updateSec) return;
    let fence = null;
    for (const line of updateSec.lines) {
      const state = updateFence(line, fence);
      fence = state.fence;
      if (state.skip) continue;

      const match = /^-[ \t]+(.+)/.exec(line);
      if (match) {
        const entry = splitLogEntry(match[1], null);
        collected.push({ ...entry, key: parseWhenKey(entry.when), order: order++ });
      }
    }
  }

  function collectDomainLogs() {
    if (!checklistsSec) return;
    let fence = null;
    let currentDomain = null;
    let inLog = false;

    for (const line of checklistsSec.lines) {
      const state = updateFence(line, fence);
      fence = state.fence;
      if (state.skip) continue;

      const headingMatch = /^\s{0,3}(#{1,6})[ \t]+(.*)$/.exec(line);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const title = headingMatch[2].replace(/[ \t]+#+[ \t]*$/, '').trim();
        inLog = false;
        if (level === 3) {
          const domMatch = /^(D\d+)\b/i.exec(title);
          currentDomain = domMatch ? domMatch[1].toUpperCase() : null;
        } else {
          currentDomain = null;
        }
        continue;
      }

      if (!currentDomain) continue;

      if (/^-[ \t]+\*{0,2}Log:\*{0,2}\s*$/i.test(line)) {
        inLog = true;
        continue;
      }

      if (/^-[ \t]+/.test(line)) {
        inLog = false;
        continue;
      }

      if (inLog) {
        const subMatch = /^[ \t]+-[ \t]+(.+)/.exec(line);
        if (subMatch) {
          const entry = splitLogEntry(subMatch[1], currentDomain);
          collected.push({ ...entry, key: parseWhenKey(entry.when), order: order++ });
        } else if (line.trim() !== '' && !/^[ \t]/.test(line)) {
          inLog = false;
        }
      }
    }
  }

  const updateLine = updateSec ? findHeadingLineIndex(md, updateSec.title) : Number.MAX_SAFE_INTEGER;
  const checklistsLine = checklistsSec
    ? findHeadingLineIndex(md, checklistsSec.title)
    : Number.MAX_SAFE_INTEGER;

  if (checklistsLine < updateLine) {
    collectDomainLogs();
    collectUpdateLog();
  } else {
    collectUpdateLog();
    collectDomainLogs();
  }

  collected.sort((a, b) => {
    if (a.key !== null && b.key !== null) {
      if (b.key !== a.key) return b.key - a.key;
      return a.order - b.order;
    }
    if (a.key !== null) return -1;
    if (b.key !== null) return 1;
    return a.order - b.order;
  });

  const entries = collected.slice(0, 15).map(({ when, text, domain }) => ({
    when,
    text,
    domain,
  }));

  return { found: true, entries };
}

function parseCommandCenter(md) {
  if (typeof md !== 'string' || md.trim() === '') {
    return {
      lastUpdated: null,
      prs: { found: false, rows: [] },
      nextUp: { found: false, items: [] },
      domains: { found: false, rows: [] },
      log: { found: false, entries: [] },
    };
  }

  return {
    lastUpdated: parseLastUpdated(md),
    prs: parsePrs(md),
    nextUp: parseNextUp(md),
    domains: parseDomains(md),
    log: parseLog(md),
  };
}

module.exports = { parseCommandCenter };
