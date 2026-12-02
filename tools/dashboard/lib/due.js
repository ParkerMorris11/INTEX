'use strict';

const { parseLoose, getDenverParts, zonedWallTimeToDate } = require('./requirements');

const TIME_ZONE = 'America/Denver';
const THREE_HOURS_MS = 3 * 60 * 60 * 1000;
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;
const MAX_TEXT_LEN = 100;

const DOT_RANK = Object.freeze({
  red: 0,
  amber: 1,
  green: 2,
});

const MT_DISPLAY_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

function toDate(val) {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? new Date() : val;
  }
  if (val === undefined || val === null) {
    return new Date();
  }
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function getDisplayParts(date) {
  const parts = MT_DISPLAY_FORMATTER.formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  return map;
}

function formatDayLabel(date) {
  const p = getDisplayParts(date);
  return `${p.weekday} ${p.month} ${p.day}`;
}

function formatTimeMT(date) {
  const p = getDisplayParts(date);
  return `${p.hour}:${p.minute} ${p.dayPeriod} MT`;
}

function formatDayTimeMT(date) {
  const p = getDisplayParts(date);
  return `${p.weekday} ${p.month} ${p.day}, ${p.hour}:${p.minute} ${p.dayPeriod} MT`;
}

function truncateText(text, maxLen = MAX_TEXT_LEN) {
  const s = typeof text === 'string' ? text.trim() : '';
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen - 1).trimEnd()}…`;
}

function computeDot(status, dueMs, nowMs) {
  if (status === 'done') return 'green';
  if (status === 'missing' || dueMs - nowMs < THREE_HOURS_MS) return 'red';
  if (status === 'partial') return 'amber';
  return 'red';
}

function dotRank(dot) {
  return Object.prototype.hasOwnProperty.call(DOT_RANK, dot) ? DOT_RANK[dot] : 0;
}

function pickEarliestInWindow(candidates, minMs, maxMs, inclusiveMax) {
  let best = null;
  for (const cand of candidates) {
    if (!cand.date) continue;
    const ms = cand.date.getTime();
    if (ms < minMs) continue;
    if (inclusiveMax ? ms > maxMs : ms >= maxMs) continue;

    if (
      !best ||
      ms < best.ms ||
      (ms === best.ms && cand.kind === 'official deadline' && best.kind !== 'official deadline')
    ) {
      best = { date: cand.date, ms, kind: cand.kind };
    }
  }
  return best;
}

function buildRow(item, picked, nowMs, isToday) {
  const dueMs = picked.ms;
  const status = typeof item.status === 'string' ? item.status.trim() : '';
  const overdue = dueMs < nowMs;
  const dot = computeDot(status, dueMs, nowMs);

  return {
    id: typeof item.id === 'string' ? item.id : '',
    text: truncateText(item.text),
    className:
      typeof item.className === 'string' && item.className
        ? item.className
        : typeof item.cls === 'string'
          ? item.cls
          : '',
    owner: typeof item.owner === 'string' ? item.owner : '',
    status,
    dueAt: picked.date.toISOString(),
    dueMT: isToday ? formatTimeMT(picked.date) : formatDayTimeMT(picked.date),
    kind: picked.kind,
    overdue,
    dot,
  };
}

function sortEntries(entries) {
  entries.sort((a, b) => {
    if (a.dueMs !== b.dueMs) return a.dueMs - b.dueMs;
    const dotDiff = dotRank(a.row.dot) - dotRank(b.row.dot);
    if (dotDiff !== 0) return dotDiff;
    return a.order - b.order;
  });
  return entries.map((e) => e.row);
}

function computeDueWindows(items, now) {
  const nowDate = toDate(now);
  const nowMs = nowDate.getTime();

  const todayParts = getDenverParts(nowMs);
  const startOfTodayMs = zonedWallTimeToDate(
    todayParts.year,
    todayParts.month,
    todayParts.day,
    0,
    0
  ).getTime();

  const tomorrowCalendar = new Date(Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day + 1));
  const startOfTomorrowMs = zonedWallTimeToDate(
    tomorrowCalendar.getUTCFullYear(),
    tomorrowCalendar.getUTCMonth() + 1,
    tomorrowCalendar.getUTCDate(),
    0,
    0
  ).getTime();

  const endOf48hMs = nowMs + FORTY_EIGHT_HOURS_MS;
  const todayLabel = formatDayLabel(nowDate);

  const list = Array.isArray(items) ? items : [];
  const todayEntries = [];
  const next48Entries = [];

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (!item || typeof item !== 'object') continue;
    const status = typeof item.status === 'string' ? item.status.trim() : '';
    if (status === 'done') continue;

    const nextDueRaw = item.nextDue !== undefined ? item.nextDue : item.next_due;
    const deadlineRaw = item.deadline;

    const candidates = [
      { date: parseLoose(nextDueRaw), kind: 'internal target' },
      { date: parseLoose(deadlineRaw), kind: 'official deadline' },
    ];

    const order = Number.isFinite(item.order) ? item.order : i;

    const pickedToday = pickEarliestInWindow(candidates, startOfTodayMs, startOfTomorrowMs, false);
    if (pickedToday) {
      todayEntries.push({
        dueMs: pickedToday.ms,
        order,
        row: buildRow(item, pickedToday, nowMs, true),
      });
      continue;
    }

    const pickedNext48 = pickEarliestInWindow(candidates, startOfTomorrowMs, endOf48hMs, true);
    if (pickedNext48) {
      next48Entries.push({
        dueMs: pickedNext48.ms,
        order,
        row: buildRow(item, pickedNext48, nowMs, false),
      });
    }
  }

  return {
    todayLabel,
    today: sortEntries(todayEntries),
    next48: sortEntries(next48Entries),
  };
}

module.exports = {
  computeDueWindows,
};
