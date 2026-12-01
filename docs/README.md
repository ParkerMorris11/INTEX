# docs/ — what to read, and what is history

Sorted Tue Dec 1. Files were **not moved** (many branches and docs link to these paths). This page tells you which ones to trust.
Rules for the repo live in [`../AGENTS.md`](../AGENTS.md); that file wins over anything here.

## Act on these (current)

| For | Read |
|---|---|
| What to build next, in order | [`plans/BUILD_ORDER.md`](plans/BUILD_ORDER.md) |
| Plan for each slice | [`plans/README.md`](plans/README.md) (plans 01–12) |
| Wednesday's four follow-on areas: donations, AI, low bandwidth, security | [`plans/DEC2_WORKSTREAMS.md`](plans/DEC2_WORKSTREAMS.md) |
| Requirements and rubric IDs | [`rubric/`](rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md) |
| Done, testing, AI evals | [`guidelines/`](guidelines/DEFINITION_OF_DONE.md) |
| Week schedule and due times | [`INTEX_WEEK_CHECKLIST.md`](INTEX_WEEK_CHECKLIST.md) |

## Goes into a graded hand-in

| Hand-in | Files |
|---|---|
| IS 402 | [`is402/`](is402/) |
| IS 404 | [`is404/IS404_PDF.md`](is404/IS404_PDF.md), [`is404/evidence/`](is404/evidence/), [`is404/diagrams/`](is404/diagrams/) |
| IS 403 evidence | [`ai/AI_ACCURACY_REPORT.md`](ai/AI_ACCURACY_REPORT.md), [`field/PERF_RESULTS.md`](field/PERF_RESULTS.md), [`design/ACCESSIBILITY_AUDIT.md`](design/ACCESSIBILITY_AUDIT.md) |
| IS 401 FigJam text | [`figjam/01`–`05`](figjam/), [`figjam/drafts/`](figjam/drafts/) |
| AI disclosure | [`AI_DISCLOSURE_DRAFT.md`](AI_DISCLOSURE_DRAFT.md) |
| Staff how-tos | [`admin/`](admin/) |

## Still-true background

Client and context: [`context/INTEX_MASTER_SUMMARY.md`](context/INTEX_MASTER_SUMMARY.md), [`context/KICKOFF_NOTES_AND_TRANSCRIPT.md`](context/KICKOFF_NOTES_AND_TRANSCRIPT.md), [`context/PRESENTATION_DECKS_DIGEST.md`](context/PRESENTATION_DECKS_DIGEST.md), [`context/WEBSITE_BRIEF_ARCHIVE.md`](context/WEBSITE_BRIEF_ARCHIVE.md), [`context/SOLOMON_ISLANDS_RESEARCH.md`](context/SOLOMON_ISLANDS_RESEARCH.md), [`context/FOUNDERS_AND_USERS_PLAYBOOK.md`](context/FOUNDERS_AND_USERS_PLAYBOOK.md), [`client-photos/`](client-photos/).
Design and layout: [`layout/`](layout/), [`design/ACCESSIBILITY_STANDARD.md`](design/ACCESSIBILITY_STANDARD.md), [`branding/`](branding/), [`ADAPTIVE_SITE_PLAN.md`](ADAPTIVE_SITE_PLAN.md), [`SITE_CONTENT_INVENTORY.md`](SITE_CONTENT_INVENTORY.md).
Specs (James): [`specs/ADMIN_PORTAL_RBAC_SPEC.md`](specs/ADMIN_PORTAL_RBAC_SPEC.md), [`specs/FIELD_PWA_SPEC.md`](specs/FIELD_PWA_SPEC.md).

## Out of date: do not act on these without checking the code

| File | Why |
|---|---|
| [`REQUIREMENTS_PROGRESS.md`](REQUIREMENTS_PROGRESS.md) | Last updated Mon Nov 30; says the app is not built. Many rows marked "not started" are on `main`. Use `plans/DEC2_WORKSTREAMS.md` and `cd app && npm run rubric` |
| [`specs/ADMIN_AI_GUARDRAILS_SPEC.md`](specs/ADMIN_AI_GUARDRAILS_SPEC.md) | Names Gemini/GPT and says message text is sent. The code uses Bedrock, off by default, categories only. To be replaced by `ai/AI_PRODUCT_SPEC.md` (slice `07.4`) |
| [`REPO_STRUCTURE.md`](REPO_STRUCTURE.md) | Replaced by the "Real tree" in `AGENTS.md` §2 |
| [`COMMAND_CENTER.md`](COMMAND_CENTER.md), [`BUILD_COMMAND_CENTER.md`](BUILD_COMMAND_CENTER.md), [`MASTER_ACTION_PLAN.md`](MASTER_ACTION_PLAN.md) | Trackers from before `plans/BUILD_ORDER.md` became the one build order. Their decision logs are still useful; their status is not |
| [`AWS_STATUS_AND_NEXT_STEPS.md`](AWS_STATUS_AND_NEXT_STEPS.md) | Nov 30 snapshot. Current state: `is404/IS404_PDF.md` |
| [`archive/grading/SCORECARD.md`](archive/grading/SCORECARD.md) | Last updated Nov 30, 1:15 PM |

## History (kept for the record)

Nothing here drives work now.

- Night plans whose time has passed: [`archive/TONIGHT_PLAN.md`](archive/TONIGHT_PLAN.md), [`archive/sol-plan/PARKER_TONIGHT.md`](archive/sol-plan/PARKER_TONIGHT.md), [`archive/BUILD_PROMPTS.md`](archive/BUILD_PROMPTS.md), [`archive/FABLE_WIN_PLAN.md`](archive/FABLE_WIN_PLAN.md) (merged into `MASTER_ACTION_PLAN.md`), [`GAME_PLAN.md`](GAME_PLAN.md) (lane ownership still holds), [`archive/figjam/FIGJAM_GAME_PLAN.md`](archive/figjam/FIGJAM_GAME_PLAN.md).
- The Nov 30 build plan and its lane specs: [`build-plan/`](build-plan/), [`neon-baseline/`](neon-baseline/).
- Nov 30 reviews: [`archive/neon-review/`](archive/neon-review/), [`archive/grading/`](archive/grading/) (latest build review is `BUILD_REVIEW_2.md`).
- Earlier plan drafts: [`archive/plans-director/`](archive/plans-director/).
- Monday service pitch (submitted): [`context/SERVICE_PROJECT_PITCH.md`](context/SERVICE_PROJECT_PITCH.md).

## Not written yet

`docs/ops/` (build vs buy, costs, threat model, admin guide, runbook, SES setup, restore test), `docs/SECURITY.md`, `docs/ai/AI_PRODUCT_SPEC.md`, `docs/field/ANDROID_AIRPLANE_TEST.md`. See slices `09.2`, `09.3`, `07.4`, `08.2`.
