# Dashboard architecture (module contract)

Local, read-only dashboard. Plain Node.js 22, CommonJS, **zero dependencies**, no build step. Never part of `app/`, never deployed.

## Rules for every module
- Read-only. No file writes, no git/gh writes, no AWS, no deploy. Only GET routes.
- Never read `.env` files. Never render or log `process.env` (reading `process.env.PORT` for the port is the one exception).
- Everything rendered from markdown or command output is HTML-escaped. Command output and error messages pass through `scrub()` first.
- Parsers never throw: a missing section returns `{ found: false }`.

## Files and owners
| File | Exports |
|---|---|
| `lib/util.js` | `escapeHtml(s)`, `scrub(s)`, `stripInline(md)`, `formatMT(dateOrIso)`, `findSection(md, headingPrefix)`, `parseTable(lines)` |
| `lib/parse-command-center.js` | `parseCommandCenter(md)` |
| `lib/parse-checklist.js` | `parseChecklist(md)` |
| `lib/sources.js` | `getState(opts)` |
| `lib/render.js` | `renderPage(state)` |
| `server.js` | `createServer({ getState })`; listens on 127.0.0.1:4747 only when run directly |

### `lib/util.js`
- `escapeHtml(s)`: `String(s ?? '')` with `& < > " '` → `&amp; &lt; &gt; &quot; &#39;`.
- `scrub(s)`: replaces token-like text with `[redacted]`: `gh[pousr]_[A-Za-z0-9]{20,}`, `github_pat_[A-Za-z0-9_]{20,}`, `AKIA[0-9A-Z]{16}`, `ASIA[0-9A-Z]{16}`, `(postgres(ql)?|mysql|mongodb(\+srv)?|redis|amqp)://\S+`, any `scheme://user:pass@` URL, `Bearer\s+\S+`, `(password|passwd|pwd|secret|token|api[_-]?key)\s*[=:]\s*\S+` (case-insensitive), `sk-[A-Za-z0-9]{20,}`, `xox[abpr]-\S+`.
- `stripInline(md)`: plain text from inline markdown: `[text](url)` → `text`, removes `**`, `__`, backticks, collapses whitespace, trims. Does NOT escape (escaping happens at render).
- `formatMT(x)`: `"Tue Dec 1, 8:25 AM MT"` style via `Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', weekday:'short', month:'short', day:'numeric', hour:'numeric', minute:'2-digit' })` + `" MT"`. Invalid input → `"—"`.
- `findSection(md, prefix)`: finds the first ATX heading (`#`–`######`) whose text (after the hashes, trimmed) starts with `prefix` (case-insensitive). Returns `{ level, title, lines }` where `lines` are the body lines up to the next heading of the same or higher level (lower or equal number of `#`), or `null` if not found. Ignores headings inside fenced code blocks (```).
- `parseTable(lines)`: first GitHub markdown table found in `lines` → `{ headers: string[], rows: string[][] }` (cells trimmed, raw markdown kept, separator row skipped, handles leading/trailing pipes; escaped `\|` stays in the cell). No table → `null`.

### `lib/parse-command-center.js` → `parseCommandCenter(md)`
```js
{
  lastUpdated: string|null,           // text inside the "Last updated: **…**" line
  prs:     { found, rows: [{ number, title, head, base, firstReview, fixes, opusReview, codexReview, mergeNote }] },
  nextUp:  { found, items: [{ n, done, text }] },
  domains: { found, rows: [{ id, domain, rubric, wave, thread, models, owner, status, branch, lastUpdate }] },
  log:     { found, entries: [{ when, text, domain }] } // newest first, max 15; domain = 'D0'…'D9' or null
}
```
All string values are `stripInline`'d plain text (not escaped). `number` is an integer. Columns are matched by header name, never by position.

### `lib/parse-checklist.js` → `parseChecklist(md)`
```js
{ found, total, done, partial, missing,
  buckets: [{ name, total, done, partial, missing, sections: [{ name, total, done, partial, missing }] }] }
```
Buckets always in order `IS 401, IS 402, IS 403, IS 404, Presentation, Other` (empty buckets kept, with zeros).

### `lib/sources.js` → `getState({ repoRoot, exec, fetchImpl, now })`
`exec(cmd, args, { cwd, timeout })` → `Promise<string>` (stdout) defaults to a promisified `execFile`. `fetchImpl` defaults to global `fetch`. Both injectable for tests. Caches the result for 10 s.
```js
{
  generatedAt, generatedAtMT, branch, commandCenterUpdated,
  warnings: string[],
  panels: {
    prs:     { found, source: 'gh+md'|'md', rows: [{ ...md row, state: 'OPEN'|'MERGED'|'CLOSED'|null, mergedAt, mergedAtMT, url, reviewDecision, updatedAt, updatedAtMT }] },
    nextUp:  { found, items },
    domains: { found, rows },
    rubric:  { ...parseChecklist result },
    deploy:  { url: 'https://srca.life/health', reachable, httpStatus, ok, dbUp, responseMs, checkedAt, checkedAtMT, message, lastDeploy },
    log:     { found, entries },
    commits: { found, rows: [{ sha, refs, date, dateMT, subject }] }
  }
}
```

### `lib/render.js` → `renderPage(state)`
Returns a full HTML string from the state above. Every dynamic value goes through `escapeHtml`. A panel with `found: false` (or missing) shows "not found" text instead of crashing.

## Spec change (Tue 8:28 AM MT): requirements.json is the main view
`docs/requirements.json` replaces CHECKLIST.md as the requirements source. CHECKLIST.md is no longer parsed.

### `lib/requirements.js`
- `parseDue(str)` → `Date|null`. Accepts `"Tue Dec 1, 11:30 PM"`, with or without a trailing `" MT"`, and a date-only `"Thu Dec 3"` (→ 11:59 PM). The year is 2026. The time is Mountain Time (America/Denver, MST, UTC−07:00 in Nov/Dec; compute the offset with Intl rather than hard-coding it if you can). Empty or garbage → `null`.
- `loadRequirements(text)` → never throws:
```js
{ found, error,                    // found:false + error string on missing file / bad JSON / no requirements array
  schemaVersion, updated, updatedMT,
  statusValues, domains,           // domains = { D0: 'name', … } from the file
  total, done, partial, missing,
  invalid: [{ id, problem }],      // unknown status, unknown cls, missing/duplicate id
  people: ['Parker','Liam','Spencer','James','Claude'],   // filter options, only names that occur
  classes: [{ key: 'IS401', name: 'IS 401', total, done, partial, missing,
              requirements: [ /* items, sorted missing → partial → done, then file order */ ] }],
  nextSteps: [ /* not-done items with a parseable next_due, sorted by due asc, then missing before partial, then file order */ ] }
```
- Class order = the file's `classes` array (IS401, IS402, IS403, IS404, Presentation, Other). `name` inserts a space: `IS401` → `IS 401`.
- Each item in `requirements` and `nextSteps`: `{ id, cls, className, section, text, status, deadline, owner, people, domain, domainName, evidence, nextStep, nextDue, nextDueAt (ISO|null), nextDueMT, order }`. `people` = the known names found in `owner` (`"All four"` → Parker, Liam, Spencer, James; "Claude …" → Claude). All strings are plain text; rendering escapes them.

### State change
`panels.rubric` is replaced by `panels.requirements` (= `loadRequirements` result). Sources read `docs/requirements.json` only.
