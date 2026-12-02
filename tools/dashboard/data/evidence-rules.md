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

Fail-closed guarantees:
- `main` commit SHA is resolved once (`/git/ref/heads/main`) and pinned for the recursive tree call, all raw/contents file fetches, and all GitHub permalinks (`blob/<sha>/...` and `tree/<sha>/...`).
- If `main` ref resolution fails, the tree fetch fails or returns `truncated: true`, a raw/contents file fetch fails (including 404/403/429/5xx), live PR data is unavailable for a PR clause, or a rule's `id`/`text` does not exactly match `simple-requirements.md`, affected items are marked `status: 'unknown'` (`autoChecked: false`, `unknown: true`) and emit a build warning — never auto-checked on error.
- `docs/plans/BUILD_ORDER.md` on `main` (same pinned SHA) is read-only and optional; any fetch failure hides it quietly with zero warnings.
