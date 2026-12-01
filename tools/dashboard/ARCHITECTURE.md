# Dashboard architecture (module contract)

Read-only project dashboard. Plain Node.js 22, CommonJS, **zero dependencies**. Never part of `app/`. Runs locally via `server.js` (`mode: 'local'`) and also builds a static public snapshot for Vercel (`mode: 'static'`, output in `dist/`).

## Rules for every module
- Read-only at runtime. No git/gh writes, no AWS calls. Server only handles GET/HEAD. Only `scripts/build-static.js` writes generated files to `dist/`.
- Never read `.env` files. Never render or log `process.env` (exceptions: `server.js` reads `PORT`; `scripts/build-static.js` reads `VERCEL_GIT_COMMIT_SHA`, `VERCEL_GIT_COMMIT_REF`, and optional `GITHUB_TOKEN` solely for API auth headers; `scripts/scan-dist.js` compares against `GITHUB_TOKEN` without ever printing it).
- Everything rendered from markdown or command output is HTML-escaped. Command output and error messages pass through `scrub()` first; static builds deep-scrub every string in state through `scrubPublic()` and gate output with `scanDist()`.
- Parsers never throw: a missing section returns `{ found: false }`.
- Browser-safe modules (`lib/util.js`, `lib/requirements.js`, `lib/due.js`, `lib/render.js`) must never use Node built-ins or `process.env` at top level so the browser can reuse them (`lib/due-client.js` is inlined into the hosted page via `toString()`).

## Files and owners
| File | Exports |
|---|---|
| `lib/util.js` | `escapeHtml(s)`, `scrub(s)`, `scrubPublic(s)`, `stripInline(md)`, `formatMT(dateOrIso)`, `findSection(md, headingPrefix)`, `parseTable(lines)` |
| `lib/parse-command-center.js` | `parseCommandCenter(md)` |
| `lib/requirements.js` | `loadRequirements(text)`, `parseDue(str)`, `parseLoose(str)`, `getDenverParts(utcMs)`, `zonedWallTimeToDate(...)`, `STATUS_ORDER` |
| `lib/due.js` | `computeDueWindows(items, now)` |
| `lib/check-client.js` | Browser-safe `STORAGE_KEY_V1`, `STORAGE_KEY_V2`, `loadOverrides`, `resolveChecked`, `setOverride` (inlined via `toString()`) |
| `lib/evidence.js` | `evaluateEvidence(opts)`, `loadEvidenceRules(path)`, `parseBuildOrder(md, prs)`, `matchSliceInPr(id, pr)`, `githubBlobUrl(...)` |
| `lib/sources.js` | `getState(opts)`, `assembleState(opts)`, `isValidGitRef(ref)` |
| `lib/render.js` | `renderPage(state)`, `renderBody(state)`, `renderMain(state)` |
| `lib/render-static.js` | `renderStaticPage(state, opts)`, `renderSimpleChecklist(data)`, `renderRecentlyDone(prs, buildOrder)` |
| `server.js` | `createServer({ getState })`; listens on 127.0.0.1:4747 only when run directly |
| `scripts/build-static.js` | `build(opts)`; CLI `npm run build` writing `dist/state.json` + `dist/index.html` (evaluates `data/evidence-rules.json` against `origin/main` + merged PRs) |
| `scripts/scan-dist.js` | `scanDist(dir, opts)`; CLI `npm run check:dist` |

### `lib/util.js`
- `escapeHtml(s)`: `String(s ?? '')` with `& < > " '` → `&amp; &lt; &gt; &quot; &#39;`.
- `scrub(s)`: replaces token-like text with `[redacted]`: `gh[pousr]_[A-Za-z0-9]{20,}`, `github_pat_[A-Za-z0-9_]{20,}`, `AKIA[0-9A-Z]{16}`, `ASIA[0-9A-Z]{16}`, `(postgres(ql)?|mysql|mongodb(\+srv)?|redis|amqp)://\S+`, any `scheme://user:pass@` URL, `Bearer\s+\S+`, PEM private key blocks, `(password|passwd|pwd|secret|token|api[_-]?key)\s*[=:]\s*\S+` (case-insensitive), `sk-[A-Za-z0-9]{20,}`, `xox[abpr]-\S+`.
- `scrubPublic(s)`: runs `scrub(s)` plus redaction of AWS ARNs (`arn:aws[a-z-]*:…`), email addresses, international/US phone numbers (`+677 12345`, `(801) 555-1234`, `801-555-1234`, `+1 801 555 1234`), and bare 12-digit AWS account IDs (`\b\d{12}\b`) while preserving dates, times, PR numbers, hex SHAs, and requirement IDs.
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

### `lib/due.js` → `computeDueWindows(items, now)`
Pure, browser-safe module computing the two top-of-page due windows in Mountain Time (`America/Denver`):
```js
{
  todayLabel: 'Tue Dec 1',
  today: [
    { id, text /* <= 100 chars */, className, owner, status,
      dueAt /* ISO */, dueMT /* "6:00 PM MT" */,
      kind: 'internal target'|'official deadline', overdue: boolean,
      dot: 'red'|'amber'|'green' }
  ],
  next48: [ /* same shape, dueMT like "Wed Dec 2, 6:00 PM MT" */ ]
}
```
- Skips `status === 'done'`. Uses `parseLoose` on both `nextDue` (`internal target`) and `deadline` (`official deadline`), picking the earliest date within each window. Items in `today` are excluded from `next48`.
- `dot` is `'red'` when `status === 'missing'` or `(dueAt - now) < 3 h` (including overdue), `'amber'` when `partial` and `≥ 3 h`, `'green'` if `done`.
- Sorted by `dueAt` asc, then `red` before `amber`, then file order (`item.order`).

### `lib/sources.js` → `assembleState(...)` & `getState({ repoRoot, exec, fetchImpl, now })`
- `assembleState({ ccText, reqText, prsLive, prsError, commits, commitsError, deploy, branch, now, mode, build })` is the shared state assembler used by both `getState` (`mode: 'local'`) and `scripts/build-static.js` (`mode: 'static'`).
- `getState` collects local docs, `gh pr list`, safe git refs (`git for-each-ref --format=%(refname) refs/heads refs/remotes` filtered by `isValidGitRef`, passed explicitly with `HEAD` to `git log` so refs with spaces never break `git log`), current branch, and `https://srca.life/health`. Caches for 10 s per `repoRoot`.
```js
{
  mode: 'local'|'static',
  generatedAt, generatedAtMT, branch, commandCenterUpdated,
  build?: { commit, branch, generatedAtMT },  // present in static mode
  warnings: string[],
  panels: {
    due:          { todayLabel, today: [...], next48: [...] },
    prs:          { found, source: 'gh+md'|'md', rows: [{ ...md row, state: 'OPEN'|'MERGED'|'CLOSED'|null, mergedAt, mergedAtMT, url, reviewDecision, updatedAt, updatedAtMT }] },
    nextUp:       { found, items },
    domains:      { found, rows },
    requirements: { ...loadRequirements result },
    deploy:       { url: 'https://srca.life/health', reachable, httpStatus, ok, isApp, dbUp, responseMs, checkedAt, checkedAtMT, message, reason, lastDeploy },
    log:          { found, entries },
    commits:      { found, rows: [{ sha, refs, date, dateMT, subject }] }
  }
}
```

### `lib/render.js` → `renderPage(state)`, `renderBody(state)`, `renderMain(state)`
- Local-server layout. Returns full HTML (`renderPage`) or inner fragments (`renderBody` / `renderMain`). Every dynamic value goes through `escapeHtml`.
- Renders **"Due today · `<todayLabel>`"** and **"Due in the next 48 h"** at the top of `<main>` above Next steps.
- In `mode === 'static'`, header label shows `"Read-only · hosted snapshot · built <generatedAtMT> from <commit>"` without `location.reload()` or meta-refresh (the hosted site itself uses `lib/render-static.js`).

### `scripts/build-static.js` & `scripts/scan-dist.js`
- `build({ out, fetchImpl, env, now, repoRoot, quiet })` reads `docs/requirements.json` and `docs/COMMAND_CENTER.md`, calls GitHub REST API for PRs and branch commits (10 s timeouts; optional `GITHUB_TOKEN`), assembles `mode: 'static'` state, deep-scrubs all strings with `scrubPublic`, checks srca.life `/health` once, renders `lib/render-static.js`, runs `scrub-check.findLeaks` before writing `dist/state.json` + `dist/index.html`, and gates completion on `scanDist(out, { env })`.
- `scanDist(dir, { env })` recursively scans every file in `dir` for emails, phone shapes, ARNs, 12-digit numbers, `postgres(ql)?://`, token shapes, PEM private keys, and exact runtime `GITHUB_TOKEN` matches, returning masked findings `[{ file, pattern, sample }]`.

## Spec change (Tue 8:28 AM MT): requirements.json is the main view
`docs/requirements.json` replaces CHECKLIST.md as the requirements source. CHECKLIST.md is no longer parsed.

### `lib/requirements.js`
- `parseDue(str)` → `Date|null`. Strict parser accepting `"Tue Dec 1, 11:30 PM"`, with or without `" MT"`, and date-only `"Thu Dec 3"` (→ 11:59 PM). Year is 2026 in Mountain Time (`America/Denver`).
- `parseLoose(str)` → `Date|null`. Lenient parser extending `parseDue` with `"morning"` (→ 9:00 AM MT), time ranges like `"Fri Dec 4, 3:00–3:45 PM MT"` (→ range start), and weekday+month+day prefixes with trailing notes (→ 11:59 PM MT); non-dated text like `"All week …"` returns `null`.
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
`panels.rubric` is replaced by `panels.requirements` (= `loadRequirements` result). Sources read `docs/requirements.json` only. `panels.due`, `state.mode`, and `state.build` support the top-of-page due windows and static Vercel builds.
