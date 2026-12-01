# INTEX Project Dashboard

Local, read-only status dashboard for the INTEX Team 4-07 repo. It is a standalone developer tool in `tools/dashboard/` — **not part of the SR&C app (`app/`) and never deployed**.

Zero dependencies, plain Node.js 22 (CommonJS), no build step.

## Run

From the repository root:

```sh
npm run dashboard
# → http://localhost:4747

# Custom port
PORT=5000 npm run dashboard

# Run dashboard tests
npm run test:dashboard
```

**Requirements:** Node.js 22+. An authenticated GitHub CLI (`gh`) enables live PR status; if `gh` is unavailable or unauthenticated, the dashboard still runs and falls back to `docs/COMMAND_CENTER.md` with a warning banner.

## What it reads

- `docs/requirements.json` — **main view**: all 289 project requirements grouped by class, completion totals, overdue/upcoming next steps, owners, and domains. (`docs/CHECKLIST.md` is no longer read.)
- `docs/COMMAND_CENTER.md` — parsed by heading (PR status table, Next up list, Domains & waves board, Update/domain logs)
- `gh pr list` — live PR state, merge timestamps, review decisions, and GitHub URLs
- `git log` (and `git rev-parse --abbrev-ref HEAD`) — recent commits across branches and current branch
- `https://srca.life/health` — live deployment reachability, HTTP status, whether the response is the SR&C JSON app (`isApp`) or a default server page, DB status, and latency

## Page layout

1. **Header (navy band)** — project title, current branch chip, refresh and `requirements.json` timestamps (Mountain Time), warning banner (`role="status"`) if any source degraded, and overall completion counts with a stacked progress bar.
2. **Next steps (all classes)** — not-done requirements with a dated `next_due`, sorted soonest first (missing before partial on ties), with explicit `Overdue` tags. Shows the first 12 rows and folds the rest into a `<details>` block.
3. **Requirements by class (main view)** — client-side filter bar (`status`, `owner`, `domain`, text search, live result count, URL query-string sync, and Reset), followed by one card per class (`IS 401`, `IS 402`, `IS 403`, `IS 404`, `Presentation`, `Other`) with stacked bars and full tables sorted not-done first.
4. **Project status (secondary panels)** — two-column grid on wide screens containing the PR stack (`#1`–`#9`), live Deploy status, Next up list, Domains & waves table, Update log (latest 15), and Recent commits.

## How agents edit docs/requirements.json

- Only change `status` (`done`, `partial`, or `missing`), `evidence`, `next_step`, and `next_due` (format `Tue Dec 1, 6:00 PM`, Mountain Time; empty string `""` if none). Change `owner` and `domain` only when the director reassigns them.
- Never change or reuse `id`, `cls`, `section`, or `text`. Never delete items. Keep valid JSON (2-space indent). Bump the top-level `updated` ISO timestamp whenever you edit the file.
- Commit your `docs/requirements.json` updates on your own domain branch with the rest of your work.
- Run `npm run test:dashboard` from the repo root to validate the JSON schema, IDs, classes, statuses, and due dates before committing.

## Refresh & caching

- The browser page auto-refreshes every **45 seconds** (preserving active filter parameters via the URL query string, with a `<noscript>` meta-refresh fallback).
- The server caches collected state for **10 seconds** per repo root to avoid hammering `gh`, `git`, or the health endpoint.

## Read-only & security guarantees

- **GET and HEAD only** — any other HTTP method returns `405 Method Not Allowed` with `Allow: GET, HEAD`.
- **Loopback only** — binds strictly to `127.0.0.1` (host is not configurable).
- **No writes or AWS calls** — never writes files, never runs mutating `git`/`gh` commands, never calls AWS.
- **No secrets or env exposure** — never reads `.env` files, never renders or logs `process.env` (only `process.env.PORT` is read for the listen port).
- **Scrubbing, escaping, and CSP** — command output and errors pass through `scrub()` before entering state; every rendered value and attribute is HTML-escaped; only `https://github.com/` URLs render as links (`rel="noopener noreferrer"`); every response sets strict `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, and `X-Frame-Options: DENY`.

## File layout

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full module contract and state schema.

- `server.js` — HTTP server (`GET /`, `GET /api/state`, `GET /healthz`) and security headers
- `lib/sources.js` — parallel data collection, 10 s cache, PR merge, git/health normalization
- `lib/util.js` — HTML escaping, secret scrubbing, inline markdown stripping, MT timestamps, section/table helpers
- `lib/requirements.js` — `docs/requirements.json` loader, Mountain Time `parseDue`, validation, and sorting
- `lib/parse-command-center.js` — `docs/COMMAND_CENTER.md` parser
- `lib/render.js` — pure, self-contained HTML page renderer (no Node built-ins; uses only `./util`)
- `test/` — `node:test` suites (`util.test.js`, `requirements.test.js`, `parse-command-center.test.js`, `degrade-parse.test.js`, `sources.test.js`, `render.test.js`, `server.test.js`)
