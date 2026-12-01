# Repo structure: ParkerMorris11/INTEX

_Updated Tue Dec 1, 8:31 AM MT. Proposal for team review._ The app folder layout from Monday's plan is kept in [§7](#7-app-folder-layout-original-plan).

## TL;DR
- Three top-level areas: **`app/`** (the SRCA app, the only thing Beanstalk deploys), **`docs/`** (every class deliverable and plan) and **`tools/`** (team-only helpers like the dashboard, never deployed).
- **One source of truth per question:** what's left → `docs/requirements.json`; who's doing it → `docs/COMMAND_CENTER.md`; how it's built → `app/README.md`.
- **Branch flow:** `<domain>/<topic>` → PR into `feature/app-scaffold` → after the live smoke test, `feature/app-scaffold` → `main` (PR #1). Nobody pushes straight to `main`, and nobody force-pushes.
- **No files move until PRs #1–#9 merge.** The cleanup moves in §6 are a follow-up.

## 1. Current layout (audit, Tue 8:31 AM)
| Path | What's there | Verdict |
|---|---|---|
| `app/` | Express app: `src/`, `field-app/`, `public/`, `tests/`, `scripts/`, `infra/cloudformation/`, `.ebextensions/`, `.platform/`, `certs/`, `Procfile`, `BUILD_STATUS.md` | ✅ Good. Self-contained, and it's what gets zipped and deployed |
| `docs/` (root) | ~35 loose `.md` plans and memos (GAME_PLAN, MASTER_ACTION_PLAN, TONIGHT_PLAN, BIG_PICTURE_DIRECTION, WHOLE_PROJECT_ON_A_PAGE…) | ⚠️ Too flat: several plans overlap. Group them in §6 |
| `docs/branding/` | 528 files (concept rounds, proofs) | ⚠️ Heavy. Keep finals plus one archive folder |
| `docs/is402/`, `docs/is404/`, `docs/figjam/`, `docs/rubric/` | Class deliverables | ✅ Keep. Add `docs/is401/` and `docs/is403/` for symmetry |
| `docs/design/`, `docs/specs/`, `docs/ai/` | Design + specs | ✅ Keep |
| `docs/grading/`, `docs/neon-*`, `docs/sol-plan/` | AI review outputs | ⚠️ Move under `docs/reviews/` |
| `docs/screenshots/` | Evidence screenshots | ✅ Keep. Name files `<class>-<what>-<yyyy-mm-dd>.png` |
| `docs/t3-prompts/` | One T3 prompt per domain | ✅ New |
| `docs/requirements.json` | All 289 requirements, structured | ✅ New: the dashboard reads it |
| `tools/dashboard/` | Live project dashboard (`npm run dashboard`) | 🟡 Being built on `feat/project-dashboard` |
| `.github/` | (none yet) | ✅ Adding a PR template + issue template now |
| repo root | `README.md`, `.gitignore` | ✅ README gets a repo map |

## 2. Target layout
```
INTEX/
├─ README.md               # repo map + how to run + team (start here)
├─ app/                    # SRCA app: the ONLY deployable (EB zips this folder)
├─ tools/
│  └─ dashboard/           # local read-only dashboard: npm run dashboard → http://localhost:4747
├─ docs/
│  ├─ COMMAND_CENTER.md    # live board: PR stack, next up, domains, logs
│  ├─ requirements.json    # every requirement: status, owner, domain, evidence, next step
│  ├─ CHECKLIST.md         # human-readable checklist (requirements.json supersedes it for status)
│  ├─ REPO_STRUCTURE.md    # this file
│  ├─ rubric/              # official requirements + self-grading rubric
│  ├─ is401/  (figjam/)    # FigJam content, Trello exports, IS 401 drafts
│  ├─ is402/               # ERD, normalization workbook, init + roles SQL
│  ├─ is403/               # a11y, perf, AI doc, security/ops docs for the app grade
│  ├─ is404/               # handoff PDF source, diagrams, evidence, costs
│  ├─ presentation/        # deck outline, demo script, Q&A bank
│  ├─ design/ branding/ specs/
│  ├─ plans/               # GAME_PLAN, MASTER_ACTION_PLAN, TONIGHT_PLAN… (historical)
│  ├─ reviews/             # grading/, neon-*, sol-plan/ (AI review outputs)
│  ├─ t3-prompts/          # one prompt per domain
│  └─ screenshots/         # dated evidence
└─ .github/                # PR template, issue templates
```

## 3. Ownership by domain (CODEOWNERS-style)
This is a written list, not a GitHub `CODEOWNERS` file: we only have Parker's GitHub handle (`@ParkerMorris11`). Once each teammate's handle is confirmed, it can become `.github/CODEOWNERS`.

| Paths | Domain | Human owner | Agent |
|---|---|---|---|
| `app/.ebextensions/`, `app/.platform/`, `app/infra/`, `app/scripts/`, `app/src/config/`, `app/src/routes/auth/`, `app/src/middleware/` | D0 Deploy / D7 Security | Parker | T3 Wave 0 thread |
| `app/src/db/migrations/`, `docs/is402/` | D1 / D3 (only D3 adds migrations) | Spencer | D1, D3 threads |
| `docs/is404/` | D2 | Parker (diagrams, PDF), Spencer (costs) | D2 thread |
| `app/src/routes/admin/`, `app/src/views/admin/`, `app/src/routes/api/inquiries.js` | D3 | Spencer, James (university board) | D3 thread |
| `app/src/routes/public/`, `app/src/views/public/`, `app/public/`, `docs/branding/` | D4 | Liam | D4 thread |
| `app/field-app/`, `app/src/routes/api/field.js` | D5 | James | D5 thread |
| `app/src/services/ai/`, `docs/ai/` | D6 | James | D6 thread |
| `docs/ops/`, privacy views, `app/tests/hostile.test.js` | D7 | Parker, Spencer | D7 thread |
| `docs/figjam/`, `docs/is401/` | D8 | Liam (FigJam), Spencer (Trello) | D8 thread (drafts only) |
| `docs/presentation/`, `docs/AI_DISCLOSURE_DRAFT.md` | D9 | Liam, James, Parker | D9 thread |
| `docs/COMMAND_CENTER.md`, `docs/requirements.json`, `tools/` | Director | Parker | INTEX copilot |

## 4. Branches
| Pattern | Example | Base | Merges into |
|---|---|---|---|
| `d<N>/<topic>` (domain work) | `d1/is402-evidence` | `feature/app-scaffold` | `feature/app-scaffold` |
| `feat/<topic>`, `fix/<topic>`, `chore/<topic>` (cross-domain) | `feat/eb-runtime-config` | `feature/app-scaffold` | `feature/app-scaffold` |
| `docs/<topic>` (docs only) | `docs/command-center-domains` | the current stack top | `feature/app-scaffold` |
| `feature/app-scaffold` (integration) | | | `main`, only after the live smoke test (PR #1) |
| `main` | the graded, submitted code | | |

Until PRs #2–#9 merge, new branches start from `feat/eb-runtime-config`, the top of the stack.

## 5. PR rules
1. One domain per PR, and small. The title starts with the domain: `D3: additional contacts per CRM record`.
2. Before opening a PR: `npm test` is green on the Neon test DB (Node 22), there's a **Codex review** (gpt-6.2-sol, medium) with P0/P1 findings fixed, and the command-center section and `docs/requirements.json` statuses are updated.
3. No secrets, `.env` values or real personal data in code, tests or screenshots.
4. Merge order: the stack in order (no squash). Domain PRs go into `feature/app-scaffold` after review. `main` only through PR #1 after the live smoke test, with Parker's OK.
5. Never force-push, never rewrite pushed history, never commit straight to `main` or `feature/app-scaffold`.
6. The PR template (`.github/pull_request_template.md`) has the checklist.

**Suggested labels** (create on GitHub when convenient): `IS401`, `IS402`, `IS403`, `IS404`, `presentation`, `D0`…`D9`, `blocked`, `needs-codex-review`, `needs-human`, `deploy`, `evidence`.

## 6. Proposed moves (follow-up, only after #1–#9 merge and no thread is editing these paths)
| From | To | Why |
|---|---|---|
| `docs/GAME_PLAN.md`, `MASTER_ACTION_PLAN.md`, `TONIGHT_PLAN.md`, `FABLE_WIN_PLAN.md`, `INTEX_WEEK_CHECKLIST.md`, `BUILD_COMMAND_CENTER.md` (after its items fold into COMMAND_CENTER) | `docs/plans/` | One live board; the old plans become history |
| `docs/grading/`, `docs/neon-review/`, `docs/neon-baseline/`, `docs/neon-ui/`, `docs/sol-plan/` | `docs/reviews/` | All AI review output in one place |
| `docs/figjam/` | `docs/is401/figjam/` | Class symmetry |
| `docs/branding/concepts/round*` | `docs/branding/archive/` | Keep finals easy to find |
| `docs/SERVICE_PROJECT_PITCH.md`, `docs/Simpli_Soap_*.pdf` | `docs/service-project/` | Not part of the INTEX grade |
| `docs/WEBSITE_*.md`, `SITE_CONTENT_INVENTORY.md`, `ADAPTIVE_SITE_PLAN.md` | `docs/design/website/` | Group the site planning |
| `app/BUILD_STATUS.md` | `docs/is403/BUILD_STATUS.md` | Keep app/ code-only for the zip |

Do the moves with `git mv` in one `chore/docs-reorg` PR, update links in the same PR, and check with a link checker.

## 7. App folder layout (original plan)
See `app/README.md` for the current tree. The Monday plan (one Express app, three route groups `/`, `/admin`, `/field`, shared DB + auth, separate bundles) still holds.
