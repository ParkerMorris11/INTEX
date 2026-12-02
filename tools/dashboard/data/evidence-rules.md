# Evidence rules summary (`evidence-rules.json`)

Auto-tracking coverage across the **115** items in `simple-requirements.md`:

- **42 auto-tracked** (rules in `evidence-rules.json`, evaluated at build time against a single resolved `main` commit SHA and merged PRs — auto means "built on `main`", never live prod deploys)
- **73 manual-only** (human review, live/deploy checks, subjective/cultural checks, FigJam/Trello, Excel, AWS console, IS 404 PDF screenshots, presentation, AI disclosure statement, peer evaluations, and unbuilt slices)

| Section | Total | Auto-tracked | Manual |
|---|---:|---:|---:|
| Brand | 7 | 3 | 4 |
| Public site | 10 | 5 | 5 |
| Inquiry form fields | 4 | 4 | 0 |
| Admin site | 17 | 11 | 6 |
| Low bandwidth / mobile first | 5 | 1 | 4 |
| Field app (PWA, offline first) | 9 | 6 | 3 |
| AI features | 8 | 4 | 4 |
| Technical / security / handoff | 11 | 1 | 10 |
| IS 401 (project management) | 8 | 0 | 8 |
| IS 402 (database) | 5 | 2 | 3 |
| IS 403 (business programming) | 6 | 3 | 3 |
| IS 404 (infrastructure) | 16 | 2 | 14 |
| Presentation (20 min + 5 Q&A) | 7 | 0 | 7 |
| Other | 2 | 0 | 2 |
| **Total** | **115** | **42** | **73** |

Where evidence is read from:
- **Clean build of `main`** (branch is `main`; `VERCEL_GIT_PULL_REQUEST_ID` unset; `VERCEL_ENV=production`, or off Vercel an empty `git status --porcelain`; `AGENTS.md` and `app/package.json` present): `file`, `grep`, `route`, `dir-nonempty` and `docs/plans/BUILD_ORDER.md` are read from the build's own checkout (repo root two levels above `tools/dashboard`). The checkout's full commit SHA (`VERCEL_GIT_COMMIT_SHA`, else `git rev-parse HEAD`) is the pinned SHA for labels and permalinks. No GitHub call is needed, so unauthenticated rate limits (HTTP 403) cannot blank these items. Local mode is not used without a 40-character SHA, and the walk skips `.git`, `node_modules` and `dist`. Local warnings say "Local evidence unavailable" and show only an error code, never a path.
- **Any other branch**: the GitHub API as before (main ref, recursive tree, raw/contents files), so "auto" still means "on main".
- `pr-merged`, `pr-title`, `branch-merged` and the PR panel / recent commits always use the GitHub API. If those calls fail, only those items (and panels) show a warning or `unknown`.

Fail-closed guarantees:
- In local mode, an unreadable directory or file (or a path that is not a regular file) marks the item `unknown`; a missing file is a clean miss only where the API path would also treat it as one.
- `main` commit SHA is resolved once (`/git/ref/heads/main`) and pinned for the recursive tree call, all raw/contents file fetches, and all GitHub permalinks (`blob/<sha>/...` and `tree/<sha>/...`).
- If `main` ref resolution fails, the tree fetch fails or returns `truncated: true`, a raw/contents file fetch fails (including 404/403/429/5xx), live PR data is unavailable for a PR clause, or a rule's `id`/`text` does not exactly match `simple-requirements.md`, affected items are marked `status: 'unknown'` (`autoChecked: false`, `unknown: true`) and emit a build warning — never auto-checked on error.
- `docs/plans/BUILD_ORDER.md` on `main` (same pinned SHA) is read-only and optional; any fetch failure hides it quietly with zero warnings.
