'use strict';

const MT_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Denver',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const SCRUB_PATTERNS = [
  // Database connection URLs (with or without credentials)
  /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/\S+/gi,
  // Any URL embedding user:pass@ credentials
  /\b[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^:\s/@]+:[^\s/@]+@\S*/g,
  // Vercel deploy hook URLs (with or without scheme)
  /(?:https?:\/\/)?api\.vercel\.com\/v\d+\/integrations\/deploy[^\s"'<>)]*/gi,
  // GitHub tokens (classic and fine-grained)
  /\bgh[pousr]_[A-Za-z0-9]{20,}/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/g,
  // AWS access keys
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  // OpenAI / Anthropic style sk- keys
  /\bsk-(?:proj-|ant-)?[A-Za-z0-9]{20,}/g,
  // Slack tokens
  /\bxox[abpr]-\S+/g,
  // HTTP auth headers
  /\bBearer\s+\S+/g,
  // PEM private key blocks
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|$)/g,
  // Key-value secret assignments
  /\b[A-Za-z0-9_]*(?:password|passwd|pwd|secret|token|api[_-]?key)\s*[=:]\s*\S+/gi,
];

const PUBLIC_SCRUB_PATTERNS = [
  // AWS ARNs
  /\barn:aws[a-z-]*:[^\s"'<>)]+/gi,
  // Email addresses
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g,
  // International phone numbers with leading plus
  /(?<![A-Za-z0-9_])\+\d{1,3}(?:[\s.-]\(\d{2,4}\)[\s.-]?\d{3,4}[\s.-]?\d{3,4}|[\s.-]\d{5,10}|(?:[\s.-]\d{2,4}){2,4})(?![A-Za-z0-9_:])/g,
  // Compact international E.164 numbers
  /(?<![A-Za-z0-9_])\+\d{10,15}(?![A-Za-z0-9_:])/g,
  // Parenthesized area-code phone numbers
  /(?<![A-Za-z0-9_])\(\d{3}\)[\s.-]?\d{3}[\s.-]\d{4}\b/g,
  // Ten-digit separated phone numbers
  /(?<![A-Za-z0-9_.-])\d{3}[-.\s]\d{3}[-.\s]\d{4}(?![A-Za-z0-9_.-])/g,
  // Bare 12-digit AWS account IDs
  /\b\d{12}\b/g,
];

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scrub(s) {
  let out = String(s ?? '');
  for (const re of SCRUB_PATTERNS) {
    out = out.replace(re, '[redacted]');
  }
  return out;
}

function scrubPublic(s) {
  let out = scrub(s);
  for (const re of PUBLIC_SCRUB_PATTERNS) {
    out = out.replace(re, '[redacted]');
  }
  return out;
}

function stripInline(md) {
  return String(md ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__/g, '')
    .replace(/`/g, '')
    .replace(/\\\|/g, '|')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatMT(dateOrIso) {
  let date;
  if (dateOrIso instanceof Date) {
    date = dateOrIso;
  } else if (typeof dateOrIso === 'number') {
    if (!Number.isFinite(dateOrIso)) return '—';
    date = new Date(dateOrIso);
  } else if (typeof dateOrIso === 'string') {
    if (dateOrIso.trim() === '') return '—';
    date = new Date(dateOrIso);
  } else {
    return '—';
  }

  if (Number.isNaN(date.getTime())) return '—';
  const formatted = MT_FORMATTER.format(date).replace(/[\u202f\u00a0]/g, ' ');
  return `${formatted} MT`;
}

function updateFenceState(line, fence) {
  if (!fence) {
    const openMatch = /^\s{0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (openMatch) {
      const char = openMatch[1][0];
      // Per CommonMark, backtick fence info strings cannot contain backticks.
      if (char === '`' && openMatch[2].includes('`')) return null;
      return {
        char,
        len: openMatch[1].length,
        toggled: true,
      };
    }
    return null;
  }

  const closeRe = new RegExp(`^\\s{0,3}${fence.char}{${fence.len},}\\s*$`);
  if (closeRe.test(line)) {
    return { closed: true };
  }
  return fence;
}

function parseAtxHeading(line) {
  const match = /^\s{0,3}(#{1,6})(?:[ \t]+(.*))?$/.exec(line);
  if (!match) return null;
  const level = match[1].length;
  const raw = match[2] ?? '';
  const title = raw.replace(/[ \t]+#+[ \t]*$/, '').trim();
  return { level, title };
}

function findSection(md, headingPrefix) {
  if (typeof md !== 'string' || typeof headingPrefix !== 'string') return null;
  const prefix = headingPrefix.trim().toLowerCase();
  if (!prefix) return null;

  const allLines = md.replace(/\r\n?/g, '\n').split('\n');
  let fence = null;
  let found = null;

  for (let i = 0; i < allLines.length; i += 1) {
    const line = allLines[i];
    const nextFence = updateFenceState(line, fence);

    if (nextFence && nextFence.toggled) {
      fence = { char: nextFence.char, len: nextFence.len };
      if (found) found.lines.push(line);
      continue;
    }
    if (nextFence && nextFence.closed) {
      fence = null;
      if (found) found.lines.push(line);
      continue;
    }

    if (fence) {
      if (found) found.lines.push(line);
      continue;
    }

    const heading = parseAtxHeading(line);
    if (heading) {
      if (!found) {
        if (heading.title.toLowerCase().startsWith(prefix)) {
          found = { level: heading.level, title: heading.title, lines: [] };
        }
      } else if (heading.level <= found.level) {
        break;
      } else {
        found.lines.push(line);
      }
    } else if (found) {
      found.lines.push(line);
    }
  }

  return found;
}

function hasUnescapedPipe(str) {
  for (let i = 0; i < str.length; i += 1) {
    if (str[i] === '\\') {
      i += 1;
      continue;
    }
    if (str[i] === '|') return true;
  }
  return false;
}

function endsWithUnescapedPipe(str) {
  if (!str.endsWith('|')) return false;
  let backslashes = 0;
  for (let i = str.length - 2; i >= 0 && str[i] === '\\'; i -= 1) {
    backslashes += 1;
  }
  return backslashes % 2 === 0;
}

function splitTableRow(line) {
  let s = String(line ?? '').trim();
  if (!s || !hasUnescapedPipe(s)) return null;

  if (s.startsWith('|')) {
    s = s.slice(1);
  }
  if (endsWithUnescapedPipe(s)) {
    s = s.slice(0, -1);
  }

  const cells = [];
  let current = '';
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length) {
      current += ch + s[i + 1];
      i += 1;
    } else if (ch === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isSeparatorRow(cells) {
  if (!cells || cells.length === 0) return false;
  return cells.every((cell) => /^:?-{1,}:?$/.test(cell));
}

function parseTable(lines) {
  let list;
  if (typeof lines === 'string') {
    list = lines.replace(/\r\n?/g, '\n').split('\n');
  } else if (Array.isArray(lines)) {
    list = lines;
  } else {
    return null;
  }

  let fence = null;
  for (let i = 0; i < list.length - 1; i += 1) {
    const line = String(list[i] ?? '');
    const nextFence = updateFenceState(line, fence);
    if (nextFence && nextFence.toggled) {
      fence = { char: nextFence.char, len: nextFence.len };
      continue;
    }
    if (nextFence && nextFence.closed) {
      fence = null;
      continue;
    }
    if (fence) continue;

    const headerCells = splitTableRow(line);
    if (!headerCells) continue;

    const sepLine = String(list[i + 1] ?? '');
    const sepCells = splitTableRow(sepLine);
    if (!sepCells || sepCells.length !== headerCells.length || !isSeparatorRow(sepCells)) {
      continue;
    }

    const rows = [];
    for (let j = i + 2; j < list.length; j += 1) {
      const rowLine = String(list[j] ?? '');
      const trimmed = rowLine.trim();
      if (!trimmed) break;
      if (updateFenceState(rowLine, null)) break;
      if (parseAtxHeading(rowLine)) break;

      const rowCells = splitTableRow(rowLine);
      if (!rowCells) break;

      if (rowCells.length < headerCells.length) {
        while (rowCells.length < headerCells.length) {
          rowCells.push('');
        }
      }
      rows.push(rowCells);
    }

    return { headers: headerCells, rows };
  }

  return null;
}

module.exports = {
  escapeHtml,
  scrub,
  scrubPublic,
  stripInline,
  formatMT,
  findSection,
  parseTable,
};
