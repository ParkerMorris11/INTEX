# INTEX Project Dashboard

Read-only status dashboard for the INTEX Team 4-07 repo. It is a standalone project tracker in `tools/dashboard/` — **not part of the SR&C app (`app/`)**. It runs locally via `server.js` and also builds a static public snapshot for Vercel (`dist/`).

Zero dependencies, plain Node.js 22 (CommonJS).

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

1. **Header (navy band)** — project title, current branch chip, refresh and `requirements.json` timestamps (Mountain Time), mode label (`local only` or `hosted snapshot · built … from …`), warning banner (`role="status"`) if any source degraded, and overall completion counts with a stacked progress bar.
2. **Due today + Due in the next 48 h** — two top-of-page tables computed in Mountain Time (`America/Denver`) from each non-done requirement's earliest in-window `next_due` (`internal target`) or `deadline` (`official deadline`), with urgency dots (red for missing or `< 3 h` / overdue, amber for partial `≥ 3 h`), explicit `Overdue` tags, and automatic midnight MT rollover in the hosted browser view.
3. **Next steps (all classes)** — not-done requirements with a dated `next_due`, sorted soonest first (missing before partial on ties), with explicit `Overdue` tags. Shows the first 12 rows and folds the rest into a `<details>` block.
4. **Requirements by class (main view)** — client-side filter bar (`status`, `owner`, `domain`, text search, live result count, URL query-string sync, and Reset), followed by one card per class (`IS 401`, `IS 402`, `IS 403`, `IS 404`, `Presentation`, `Other`) with stacked bars and full tables sorted not-done first.
5. **Project status (secondary panels)** — two-column grid on wide screens containing the PR stack (`#1`–`#9`), live Deploy status, Next up list, Domains & waves table, Update log (latest 15), and Recent commits.

## Hosted on Vercel

The dashboard can be deployed as a static team tracker on Vercel with **Root Directory** set to `tools/dashboard` (configured in `vercel.json`):

- **What the static build does (`npm run build`):** `scripts/build-static.js` reads `../../docs/requirements.json` and `../../docs/COMMAND_CENTER.md`, fetches public PRs and recent branch commits from the GitHub REST API (falling back to `COMMAND_CENTER.md` with a `live PR data unavailable` warning on failure), checks `https://srca.life/health` once at build time, runs every string through `util.scrubPublic()`, renders the hosted layout with `lib/render-static.js`, and writes `dist/index.html` + `dist/state.json`. Two independent leak gates (`scripts/scrub-check.js` before writing, `scripts/scan-dist.js` after) fail the build on any finding. In the browser, `lib/due-client.js` (inlined) recomputes Due today / Next 48 h / overdue / days left in America/Denver, so those roll over without a redeploy; everything else is as of the last push.
- **Environment variables read:** `VERCEL_GIT_COMMIT_SHA` and `VERCEL_GIT_COMMIT_REF` (for commit/branch metadata; falls back to `git rev-parse`), plus an optional `GITHUB_TOKEN` sent only as a `Bearer` header to the GitHub API to raise rate limits. **Evidence source:** when the build is for `main`, repo evidence (`file`, `grep`, `route`, `dir-nonempty`, `BUILD_ORDER.md`) is read from the build's own checkout and pinned to its commit SHA, so GitHub's unauthenticated rate limit cannot blank the checklist; PR data and recent commits still use the API and degrade on their own. Other branches use the API for everything. Vercel builds every push to `main` itself; `.github/workflows/dashboard-rebuild.yml` only runs on a 30-minute schedule and manual dispatch. Env values are never logged, written to `dist/`, or echoed in errors.
- **Public data boundary:** The hosted site is **public** — only team names, requirement text, statuses, PR titles, and commit subjects belong in it. Never put credentials, emails, phone numbers, AWS account IDs/ARNs, or database URLs in `docs/requirements.json` or `docs/COMMAND_CENTER.md`.
- **Hosted layout (`lib/render-static.js`):** two columns (stacks left-above-right under 700px). **Left:** a pinned **Submission portal (14 required)** dropdown (`data/submission-portal.json`; the 4 items already turned in start checked with a `submitted` badge, the other 10 show their MT due time), then one collapsible `<details>` dropdown per `data/simple-requirements.md` section whose checklist opens in place. **Right (sticky):** overall % bar (checklist + portal) with the `auto-checked against main@<sha>` stamp, per-section % bars (click opens that dropdown), a **Due today** list of unticked portal items due today or overdue in America/Denver (recomputed live every minute, so an item leaves the list the moment it is ticked), the team-task due strip from `docs/requirements.json`, and **Recently done** (last 5 merged PRs + completed `BUILD_ORDER.md` slices). Of the 115 checklist items, **42 conservative auto-tracked items** are evaluated at build time against `main@<sha>`, merged PRs, `main` `docs/plans/BUILD_ORDER.md`, and `https://srca.life/health` (showing an `auto · on main` badge and GitHub evidence link), while **73 items are manual**. Auto checks fail closed to `unknown` (never falsely checked) on API error, truncated GitHub tree, missing raw file, or checklist text mismatch. Manual ticks override auto/submitted state and persist in `localStorage` v2 (`intex-407-simple-reqs-v2`) as `{ [id]: { v: 'done'|'not', at, h } }`, displaying an `overridden` badge with a reset control, pruning stale overrides when an item's text hash `h` changes, and migrating `intex-407-simple-reqs-v1` once on first load while leaving the v1 key in place. Class-grouped requirements, full Due / Next 48 h tables, domains, PRs, deploy, and log stay hidden behind a closed **More** section.
- **Automatic rebuilds:** `.github/workflows/dashboard-rebuild.yml` (once merged to `main` with secret `VERCEL_DASHBOARD_DEPLOY_HOOK`) triggers a Vercel Deploy Hook every 30 minutes and on manual dispatch (pushes to `main` are built by Vercel itself, so there are no `push` or `pull_request` triggers).
- **Scrubber and dist scan:** Every string in static state is scrubbed by `util.scrubPublic()` (tokens, DB URLs, Vercel deploy hook URLs, private keys, emails, phone numbers, AWS ARNs, and bare 12-digit AWS account IDs). Both `scripts/scrub-check.js` (pre-write) and `scripts/scan-dist.js` (`npm run check:dist`, post-write) **fail the build (exit 1)** on any leak pattern — including short/prefix `ghp_`, `github_pat_`, and `gho_` tokens, `api.vercel.com/v1/integrations/deploy` (case-insensitive), and any literal runtime `GITHUB_TOKEN` value — without ever printing or echoing matched secrets.
- **Preview locally:**

```sh
cd tools/dashboard
npm run build
npm run check:dist
npx --yes serve dist -l 4748
# Or with plain Node (no npx needed):
node -e "const h=require('http'),f=require('fs'),p=require('path'),m={'.html':'text/html','.js':'application/javascript','.json':'application/json'};h.createServer((q,s)=>{const fp=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);f.readFile(fp,(e,d)=>{s.writeHead(e?404:200,{'Content-Type':m[path.extname(fp)]||'text/plain'});s.end(e?'Not found':d);});}).listen(4748,'127.0.0.1',()=>console.log('http://127.0.0.1:4748'));"
```

## How agents edit docs/requirements.json

- Only change `status` (`done`, `partial`, or `missing`), `evidence`, `next_step`, and `next_due` (format `Tue Dec 1, 6:00 PM`, Mountain Time; empty string `""` if none). Change `owner` and `domain` only when the director reassigns them.
- Never change or reuse `id`, `cls`, `section`, or `text`. Never delete items. Keep valid JSON (2-space indent). Bump the top-level `updated` ISO timestamp whenever you edit the file.
- Commit your `docs/requirements.json` updates on your own domain branch with the rest of your work.
- Run `npm run test:dashboard` from the repo root to validate the JSON schema, IDs, classes, statuses, and due dates before committing.

## How to tick an item for the whole team

The hosted checklist reads `data/simple-requirements.md`. A box you click is saved only in your own browser, so teammates never see it. To tick one for everyone:

1. Edit the item's line in `tools/dashboard/data/simple-requirements.md` from `- [ ]` to `- [x]` (GitHub's web editor is fine). Change only the checkbox, never the text.
2. Open a PR and merge it. The page rebuilds from `main`.

File-ticked items show a `manual · team` badge (auto-rule items show `auto · on main`) and count toward the section and overall percentages. Precedence: your own browser override, then a passing auto rule, then the tick in the file.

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

- `server.js` — local HTTP server (`GET /`, `GET /api/state`, `GET /healthz`) and security headers
- `lib/sources.js` — shared `assembleState` + local parallel data collection (`getState`), 10 s cache, PR merge, safe git ref listing, and health normalization
- `lib/util.js` — HTML escaping, `scrub` + `scrubPublic`, inline markdown stripping, MT timestamps, section/table helpers
- `lib/requirements.js` — `docs/requirements.json` loader, Mountain Time `parseDue` + `parseLoose`, validation, and sorting
- `lib/due.js` — browser-safe Mountain Time due-window calculator (`Due today` and `Due in the next 48 h`)
- `lib/parse-command-center.js` — `docs/COMMAND_CENTER.md` parser
- `lib/render.js` — pure, browser-safe HTML renderer (`renderPage`, `renderBody`, `renderMain`)
- `scripts/build-static.js` — static Vercel build (`dist/index.html`, `dist/state.json`), hosted layout from `lib/render-static.js`
- `scripts/scan-dist.js` — recursive leak scanner (`npm run check:dist`) that gates static builds
- `lib/portal.js` + `data/submission-portal.json` — pinned Submission portal section (14 deliverables, due times in MT)
- `vercel.json` — Vercel build, CSP, and `/state.json` cache headers
- `test/` — `node:test` suites (`util.test.js`, `requirements.test.js`, `due.test.js`, `parse-command-center.test.js`, `degrade-parse.test.js`, `sources.test.js`, `render.test.js`, `server.test.js`, `scrub-public.test.js`, `static-build.test.js`, `scrub-check.test.js`)
