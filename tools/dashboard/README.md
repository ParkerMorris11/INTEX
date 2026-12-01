# INTEX Project Dashboard

Local, read-only status dashboard for the INTEX Team 4-07 repo. It is a standalone developer tool in `tools/dashboard/` — **not part of the SRCA app (`app/`) and never deployed**.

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

- `docs/COMMAND_CENTER.md` — parsed by heading (PR status table, Next up list, Domains board, Update/domain logs)
- `docs/CHECKLIST.md` — rubric completion counts grouped by bucket
- `gh pr list` — live PR state, merge timestamps, review decisions, and URLs
- `git log` (and `git rev-parse --abbrev-ref HEAD`) — recent commits across branches and current branch
- `https://srca.life/health` — live deployment reachability, HTTP status, DB status, and latency

## Refresh & caching

- The browser page auto-refreshes every **45 seconds**.
- The server caches collected state for **10 seconds** per repo root to avoid hammering `gh`, `git`, or the health endpoint.

## Read-only & security guarantees

- **GET and HEAD only** — any other HTTP method returns `405 Method Not Allowed` with `Allow: GET, HEAD`.
- **Loopback only** — binds strictly to `127.0.0.1` (host is not configurable).
- **No writes or AWS calls** — never writes files, never runs mutating `git`/`gh` commands, never calls AWS.
- **No secrets or env exposure** — never reads `.env` files, never renders or logs `process.env` (only `process.env.PORT` is read for the listen port).
- **Scrubbing, escaping, and CSP** — command output and errors pass through `scrub()` before entering state; rendered values are HTML-escaped; every response sets strict `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, and `X-Frame-Options: DENY`.

## File layout

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full module contract and state schema.

- `server.js` — HTTP server (`GET /`, `GET /api/state`, `GET /healthz`) and security headers
- `lib/sources.js` — parallel data collection, 10 s cache, PR merge, git/health normalization
- `lib/util.js` — HTML escaping, secret scrubbing, inline markdown stripping, MT timestamps, section/table helpers
- `lib/parse-command-center.js` — `docs/COMMAND_CENTER.md` parser
- `lib/parse-checklist.js` — `docs/CHECKLIST.md` parser
- `lib/render.js` — self-contained HTML page renderer
- `test/` — `node:test` suites (`sources.test.js`, `server.test.js`, and parser/render tests)
