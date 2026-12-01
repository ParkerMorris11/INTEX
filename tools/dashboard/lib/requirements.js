'use strict';

const { formatMT, scrub } = require('./util');

const TIME_ZONE = 'America/Denver';
const TARGET_YEAR = 2026;

const STATUS_ORDER = Object.freeze({
  missing: 0,
  partial: 1,
  done: 2,
});

const DEFAULT_STATUS_VALUES = ['done', 'partial', 'missing'];
const DEFAULT_CLASSES = ['IS401', 'IS402', 'IS403', 'IS404', 'Presentation', 'Other'];

const TEAM_MEMBERS = ['Parker', 'Liam', 'Spencer', 'James'];
const KNOWN_PEOPLE = ['Parker', 'Liam', 'Spencer', 'James', 'Claude'];
const PERSON_PATTERNS = KNOWN_PEOPLE.map((name) => ({
  name,
  re: new RegExp(`\\b${name}\\b`, 'i'),
}));
const ALL_FOUR_RE = /\ball\s+(?:four|4)\b/i;

const MONTHS = Object.freeze({
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
});

const WEEKDAY_PATTERN =
  '(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)';

const DUE_RE = new RegExp(
  `^(?:${WEEKDAY_PATTERN},?\\s+)?` +
    '([a-z]+)\\s+(\\d{1,2})' +
    '(?:(?:\\s*,\\s*|\\s+)(\\d{1,2}):(\\d{2})\\s*(am|pm))?' +
    '(?:\\s+mt)?$',
  'i'
);

const LOOSE_MORNING_RE = new RegExp(
  `^(?:${WEEKDAY_PATTERN},?\\s+)?` +
    '([a-z]+)\\s+(\\d{1,2})' +
    '(?:\\s*,\\s*|\\s+)morning(?:\\s+mt)?$',
  'i'
);

const LOOSE_RANGE_RE = new RegExp(
  `^(?:${WEEKDAY_PATTERN},?\\s+)?` +
    '([a-z]+)\\s+(\\d{1,2})' +
    '(?:\\s*,\\s*|\\s+)(\\d{1,2}):(\\d{2})(?:\\s*(am|pm))?\\s*[-–—]\\s*(\\d{1,2}):(\\d{2})\\s*(am|pm)(?:\\s+mt)?$',
  'i'
);

const LOOSE_WEEKDAY_PREFIX_RE = new RegExp(
  `^${WEEKDAY_PATTERN},?\\s+([a-z]+)\\s+(\\d{1,2})(?=$|[\\s,(—–-])`,
  'i'
);

const ZONE_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function getDenverParts(utcMs) {
  const parts = ZONE_PARTS_FORMATTER.formatToParts(new Date(utcMs));
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

function getTimeZoneOffsetMs(utcMs) {
  const map = getDenverParts(utcMs);
  const asUtc = Date.UTC(map.year, map.month - 1, map.day, map.hour, map.minute, map.second);
  return asUtc - utcMs;
}

function zonedWallTimeToDate(year, month, day, hour, minute) {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const offset1 = getTimeZoneOffsetMs(utcGuess);
  let candidate = utcGuess - offset1;
  const offset2 = getTimeZoneOffsetMs(candidate);
  if (offset2 !== offset1) {
    candidate = utcGuess - offset2;
  }
  return new Date(candidate);
}

function parseMonthDay(monthStr, dayStr) {
  const month = MONTHS[String(monthStr || '').toLowerCase()];
  if (!month) return null;

  const day = Number(dayStr);
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;

  const calendarCheck = new Date(Date.UTC(TARGET_YEAR, month - 1, day));
  if (
    calendarCheck.getUTCFullYear() !== TARGET_YEAR ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    return null;
  }

  return { month, day };
}

function parseDue(str) {
  if (typeof str !== 'string') return null;
  const trimmed = str.trim();
  if (!trimmed) return null;

  const match = DUE_RE.exec(trimmed);
  if (!match) return null;

  const md = parseMonthDay(match[1], match[2]);
  if (!md) return null;

  let hour24 = 23;
  let minute = 59;

  if (match[3] !== undefined) {
    const hour12 = Number(match[3]);
    minute = Number(match[4]);
    const meridiem = match[5].toUpperCase();

    if (!Number.isInteger(hour12) || hour12 < 1 || hour12 > 12) return null;
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) return null;

    hour24 = (hour12 % 12) + (meridiem === 'PM' ? 12 : 0);
  }

  return zonedWallTimeToDate(TARGET_YEAR, md.month, md.day, hour24, minute);
}

function parseLoose(str) {
  if (typeof str !== 'string') return null;
  const trimmed = str.trim();
  if (!trimmed) return null;

  const strict = parseDue(trimmed);
  if (strict) return strict;

  const morningMatch = LOOSE_MORNING_RE.exec(trimmed);
  if (morningMatch) {
    const md = parseMonthDay(morningMatch[1], morningMatch[2]);
    if (!md) return null;
    return zonedWallTimeToDate(TARGET_YEAR, md.month, md.day, 9, 0);
  }

  const rangeMatch = LOOSE_RANGE_RE.exec(trimmed);
  if (rangeMatch) {
    const md = parseMonthDay(rangeMatch[1], rangeMatch[2]);
    if (!md) return null;

    const startHour12 = Number(rangeMatch[3]);
    const startMinute = Number(rangeMatch[4]);
    const endHour12 = Number(rangeMatch[6]);
    const endMinute = Number(rangeMatch[7]);
    const startMeridiem = (rangeMatch[5] || rangeMatch[8]).toUpperCase();

    if (
      !Number.isInteger(startHour12) ||
      startHour12 < 1 ||
      startHour12 > 12 ||
      !Number.isInteger(startMinute) ||
      startMinute < 0 ||
      startMinute > 59 ||
      !Number.isInteger(endHour12) ||
      endHour12 < 1 ||
      endHour12 > 12 ||
      !Number.isInteger(endMinute) ||
      endMinute < 0 ||
      endMinute > 59
    ) {
      return null;
    }

    const hour24 = (startHour12 % 12) + (startMeridiem === 'PM' ? 12 : 0);
    return zonedWallTimeToDate(TARGET_YEAR, md.month, md.day, hour24, startMinute);
  }

  const prefixMatch = LOOSE_WEEKDAY_PREFIX_RE.exec(trimmed);
  if (prefixMatch) {
    const md = parseMonthDay(prefixMatch[1], prefixMatch[2]);
    if (!md) return null;
    return zonedWallTimeToDate(TARGET_YEAR, md.month, md.day, 23, 59);
  }

  return null;
}

function statusRank(status) {
  return Object.prototype.hasOwnProperty.call(STATUS_ORDER, status)
    ? STATUS_ORDER[status]
    : -1;
}

function formatClassName(key) {
  const s = String(key ?? '').trim();
  if (!s) return 'Unclassified';
  return s.replace(/^([A-Za-z]+)(\d+)$/, '$1 $2');
}

function extractPeople(owner) {
  if (typeof owner !== 'string' || !owner.trim()) return [];
  const found = new Set();
  if (ALL_FOUR_RE.test(owner)) {
    for (const member of TEAM_MEMBERS) {
      found.add(member);
    }
  }
  for (const { name, re } of PERSON_PATTERNS) {
    if (re.test(owner)) {
      found.add(name);
    }
  }
  return KNOWN_PEOPLE.filter((name) => found.has(name));
}

function cleanString(value) {
  return typeof value === 'string' ? value : '';
}

function createClassBucket(key, name) {
  return {
    key,
    name,
    total: 0,
    done: 0,
    partial: 0,
    missing: 0,
    requirements: [],
  };
}

function emptyResult(error) {
  return {
    found: false,
    error,
    schemaVersion: null,
    updated: null,
    updatedMT: '—',
    statusValues: [],
    domains: {},
    total: 0,
    done: 0,
    partial: 0,
    missing: 0,
    invalid: [],
    people: [],
    classes: [],
    nextSteps: [],
  };
}

function compareByStatusThenOrder(a, b) {
  const rankDiff = statusRank(a.status) - statusRank(b.status);
  if (rankDiff !== 0) return rankDiff;
  return a.order - b.order;
}

function loadRequirements(text) {
  if (text === undefined || text === null) {
    return emptyResult('requirements.json not found');
  }
  if (typeof text !== 'string') {
    return emptyResult('Invalid requirements input: expected a JSON string');
  }
  if (!text.trim()) {
    return emptyResult('requirements.json is empty');
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    const reason = err && err.message ? scrub(err.message) : 'parse error';
    return emptyResult(`Invalid requirements.json: ${reason}`);
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return emptyResult('Invalid requirements.json: root must be a JSON object');
  }
  if (!Array.isArray(data.requirements)) {
    return emptyResult('Invalid requirements.json: missing requirements array');
  }

  const schemaVersion = data.schema_version ?? null;
  const updated =
    typeof data.updated === 'string' && data.updated.trim() ? data.updated.trim() : null;
  const updatedMT = updated ? formatMT(updated) : '—';

  const statusValues = Array.isArray(data.status_values)
    ? data.status_values
        .filter((s) => typeof s === 'string' && s.trim())
        .map((s) => s.trim())
    : [...DEFAULT_STATUS_VALUES];
  const statusSet = new Set(statusValues);

  const domains = {};
  if (data.domains && typeof data.domains === 'object' && !Array.isArray(data.domains)) {
    for (const [k, v] of Object.entries(data.domains)) {
      domains[k] = typeof v === 'string' ? v : String(v ?? '');
    }
  }

  const declaredClasses = Array.isArray(data.classes)
    ? data.classes
        .filter((c) => typeof c === 'string' && c.trim())
        .map((c) => c.trim())
    : [...DEFAULT_CLASSES];

  const classes = [];
  const classMap = new Map();
  for (const key of declaredClasses) {
    if (!classMap.has(key)) {
      const bucket = createClassBucket(key, formatClassName(key));
      classMap.set(key, bucket);
      classes.push(bucket);
    }
  }
  const declaredClassSet = new Set(classMap.keys());

  let unclassifiedBucket = null;
  const invalid = [];
  const seenIds = new Set();
  const seenPeople = new Set();
  const nextStepCandidates = [];

  let total = 0;
  let done = 0;
  let partial = 0;
  let missing = 0;

  for (let i = 0; i < data.requirements.length; i += 1) {
    const raw = data.requirements[i];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      invalid.push({ id: '', problem: `Requirement at index ${i} is not an object` });
      continue;
    }

    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!id) {
      invalid.push({ id: '', problem: `Missing or empty id at index ${i}` });
    } else if (seenIds.has(id)) {
      invalid.push({ id, problem: `Duplicate id "${id}"` });
    } else {
      seenIds.add(id);
    }

    const status = typeof raw.status === 'string' ? raw.status.trim() : '';
    if (!statusSet.has(status)) {
      invalid.push({ id, problem: `Unknown status "${status}"` });
    }

    const cls = typeof raw.cls === 'string' ? raw.cls.trim() : '';
    const isKnownClass = declaredClassSet.has(cls);
    let bucket;
    if (isKnownClass) {
      bucket = classMap.get(cls);
    } else {
      invalid.push({ id, problem: `Unknown class "${cls}"` });
      if (!unclassifiedBucket) {
        unclassifiedBucket = classMap.get('Unclassified') || createClassBucket('Unclassified', 'Unclassified');
      }
      bucket = unclassifiedBucket;
    }

    const owner = cleanString(raw.owner);
    const people = extractPeople(owner);
    for (const person of people) {
      seenPeople.add(person);
    }

    const domain =
      typeof raw.domain === 'string' && raw.domain.trim() ? raw.domain.trim() : null;
    const domainName =
      domain && Object.prototype.hasOwnProperty.call(domains, domain) ? domains[domain] : '';

    const nextDue = cleanString(raw.next_due);
    const dueDate = parseDue(nextDue);
    const nextDueAt = dueDate ? dueDate.toISOString() : null;
    const nextDueMT = dueDate ? formatMT(dueDate) : '';

    const item = {
      id,
      cls,
      className: isKnownClass ? bucket.name : 'Unclassified',
      section: cleanString(raw.section),
      text: cleanString(raw.text),
      status,
      deadline: cleanString(raw.deadline),
      owner,
      people,
      domain,
      domainName,
      evidence: cleanString(raw.evidence),
      nextStep: cleanString(raw.next_step),
      nextDue,
      nextDueAt,
      nextDueMT,
      order: i,
    };

    total += 1;
    bucket.total += 1;
    if (status === 'done') {
      done += 1;
      bucket.done += 1;
    } else if (status === 'partial') {
      partial += 1;
      bucket.partial += 1;
    } else if (status === 'missing') {
      missing += 1;
      bucket.missing += 1;
    }

    bucket.requirements.push(item);

    if (status !== 'done' && dueDate !== null) {
      nextStepCandidates.push({ item, dueMs: dueDate.getTime() });
    }
  }

  if (unclassifiedBucket && !classMap.has('Unclassified')) {
    classes.push(unclassifiedBucket);
  }

  for (const bucket of classes) {
    bucket.requirements.sort(compareByStatusThenOrder);
  }

  nextStepCandidates.sort((a, b) => {
    const timeDiff = a.dueMs - b.dueMs;
    if (timeDiff !== 0) return timeDiff;
    return compareByStatusThenOrder(a.item, b.item);
  });
  const nextSteps = nextStepCandidates.map((entry) => entry.item);

  const people = KNOWN_PEOPLE.filter((name) => seenPeople.has(name));

  return {
    found: true,
    error: null,
    schemaVersion,
    updated,
    updatedMT,
    statusValues,
    domains,
    total,
    done,
    partial,
    missing,
    invalid,
    people,
    classes,
    nextSteps,
  };
}

module.exports = {
  loadRequirements,
  parseDue,
  parseLoose,
  getDenverParts,
  zonedWallTimeToDate,
  STATUS_ORDER,
};
