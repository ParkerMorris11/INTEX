# Evidence rules summary (`evidence-rules.json`)

Auto-tracking coverage across the **115** items in `simple-requirements.md`:

- **70 auto-tracked** (rules in `evidence-rules.json`, evaluated at build time against `origin/main`, merged PRs, `docs/next-plans` `BUILD_ORDER.md`, and live `https://srca.life/health`)
  - **61 auto-checked** on current `origin/main`
  - **9 auto-pending** (waiting on upcoming `BUILD_ORDER.md` slices: `01.1`, `03.1`, `06.1–06.3`, `07.1`, `07.2`, `07.4`, `09.3`)
- **45 manual-only** (human, live-test, subjective, FigJam/Trello, Excel, AWS console, IS 404 PDF screenshots, presentation, AI disclosure finalization, peer evaluations)

| Section | Total | Auto-tracked | Manual |
|---|---:|---:|---:|
| Brand | 7 | 6 | 1 |
| Public site | 10 | 10 (9 pass, 1 pending) | 0 |
| Inquiry form fields | 4 | 4 | 0 |
| Admin site | 17 | 15 (14 pass, 1 pending) | 2 |
| Low bandwidth / mobile first | 5 | 1 | 4 |
| Field app (PWA, offline first) | 9 | 8 | 1 |
| AI features | 8 | 7 (4 pass, 3 pending) | 1 |
| Technical / security / handoff | 11 | 6 (3 pass, 3 pending) | 5 |
| IS 401 (project management) | 8 | 0 | 8 |
| IS 402 (database) | 5 | 3 (2 pass, 1 pending) | 2 |
| IS 403 (business programming) | 6 | 5 | 1 |
| IS 404 (infrastructure) | 16 | 5 | 11 |
| Presentation (20 min + 5 Q&A) | 7 | 0 | 7 |
| Other | 2 | 0 | 2 |
| **Total** | **115** | **70** | **45** |

If a GitHub API request fails during build, affected rules fall back to `manual: true` (never auto-checked on error) and emit a calm warning.
