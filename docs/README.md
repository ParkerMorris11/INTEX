# docs/ — what to read, and what is history

Sorted Tue Dec 1. Rules for the repo live in [`../AGENTS.md`](../AGENTS.md); that file wins over anything here.

## Start here

| For | Read |
|---|---|
| **The Express app going live (forest / leaf / sand, public, admin, field, sign-in, code-only deploy)** | [`ops/GOING_LIVE.md`](ops/GOING_LIVE.md) |
| **Grader & automated check index (rubric ID → exact file & URL)** | [`GRADING_GUIDE.md`](GRADING_GUIDE.md) |
| Why we are building this: SR&C's mission, the problem, our strategy | [`STRATEGY.md`](STRATEGY.md) |
| What to build next, in order | [`plans/BUILD_ORDER.md`](plans/BUILD_ORDER.md) |
| The plan for each slice | [`plans/README.md`](plans/README.md) (plans 01–12) |
| Wednesday's four follow-on areas: donations, AI, low bandwidth, security | [`plans/DEC2_WORKSTREAMS.md`](plans/DEC2_WORKSTREAMS.md) |
| What was done each day: every PR, deploy and open item | [`worklog/`](worklog/) (one file per day) |
| Status of every graded requirement (check date at top; pair with `plans/DEC2_WORKSTREAMS.md` and `cd app && npm run rubric`) | [`REQUIREMENTS_PROGRESS.md`](REQUIREMENTS_PROGRESS.md) |
| Requirement text and rubric IDs | [`rubric/`](rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md) |
| Done, testing, AI evals | [`guidelines/`](guidelines/DEFINITION_OF_DONE.md) |
| Week schedule and due times | [`INTEX_WEEK_CHECKLIST.md`](INTEX_WEEK_CHECKLIST.md) |

## Folders

| Folder | What is in it |
|---|---|
| [`plans/`](plans/) | Current plans and the build order |
| [`rubric/`](rubric/), [`guidelines/`](guidelines/) | Requirements, self-grading rubric, definition of done, testing |
| [`is402/`](is402/), [`is404/`](is404/) | Database and infrastructure hand-ins and evidence. **IS 402 hand-in workbook:** [`is402/IS402_Team4-07_Normalization_Hybrid.xlsx`](is402/IS402_Team4-07_Normalization_Hybrid.xlsx) (refreshed through migration 022; paired with the 3NF baseline `IS402_Team4-07_Normalization.xlsx`) |
| [`ai/`](ai/), [`field/`](field/), [`design/`](design/) | IS 403 evidence: AI accuracy report, Slow 3G results, accessibility audit |
| [`figjam/`](figjam/) | IS 401 FigJam text (`01`–`05`, `drafts/`) and the board guide |
| [`admin/`](admin/) | Staff how-tos and the email runbook |
| [`ops/`](ops/) | Handoff and ops: [`GOING_LIVE.md`](ops/GOING_LIVE.md) (tonight's Express app and the code-only deploy), [`COSTS.md`](ops/COSTS.md) (monthly costs, account ownership), [`SES_SETUP.md`](ops/SES_SETUP.md) (turn real email on), [`BACKUP_RESTORE.md`](ops/BACKUP_RESTORE.md) (backups and restore test), plus build vs buy, retention matrix and the submission manifest |
| [`specs/`](specs/), [`layout/`](layout/), [`neon-ui/`](neon-ui/) | Design specs written before the build. Check the code before trusting a detail |
| [`branding/`](branding/), [`client-photos/`](client-photos/) | Brand history and client-supplied material. **The current brand package is [`../brand/`](../brand/)** (kit v3: Forest, Leaf, Tan); `branding/brand-kit-v2/` is the older flag-color kit and is kept for history only |
| [`context/`](context/) | Background that is still true: the client brief, kickoff notes, client deck digest, Solomon Islands research, founders research, the Monday service pitch |
| [`updates/`](updates/) | Drafts of messages to the client |
| [`archive/`](archive/) | History. Nothing there drives work now. See [`archive/README.md`](archive/README.md) |
| [`build-plan/`](build-plan/), [`neon-baseline/`](neon-baseline/) | History too (the Nov 30 build plan and baseline). Left in place because the secret scrubber allows SR&C's public contact details by these paths |

## Files at this level

| File | Use |
|---|---|
| [`STRATEGY.md`](STRATEGY.md) | Mission and strategy on one page |
| [`../context.md`](../context.md) | **Source of truth for progress numbers** (rubric grade, completion by area, criteria). Wins over any older percentage elsewhere |
| [`REQUIREMENTS_PROGRESS.md`](REQUIREMENTS_PROGRESS.md) | Requirement-by-requirement status (check date at top; pair with `plans/DEC2_WORKSTREAMS.md` and `cd app && npm run rubric`) |
| [`INTEX_WEEK_CHECKLIST.md`](INTEX_WEEK_CHECKLIST.md) | Day-by-day due list |
| [`AI_DISCLOSURE_DRAFT.md`](AI_DISCLOSURE_DRAFT.md) | Team AI disclosure, due Thursday |
| [`ADAPTIVE_SITE_PLAN.md`](ADAPTIVE_SITE_PLAN.md) | Lite and full site-mode rules (the code follows this) |
| [`SITE_CONTENT_INVENTORY.md`](SITE_CONTENT_INVENTORY.md), [`WEBSITE_LAYOUT.md`](WEBSITE_LAYOUT.md), [`WEBSITE_MASTER_PROMPT.md`](WEBSITE_MASTER_PROMPT.md) | Public site content and layout reference |
| [`REPO_STRUCTURE.md`](REPO_STRUCTURE.md) | Pointer to `../AGENTS.md` §2 (older Nov 30 / Dec 1 snapshots and trackers are archived in `docs/archive/` on GitHub and omitted from the submission ZIP) |

## System & Stack Diagrams

### High-Level Platform & Stack Overview
![SR&C System Architecture Overview](is404/diagrams/architecture-overview.png)

### AWS Infrastructure & Network Stack (`ap-southeast-2`)
![SR&C AWS Architecture Diagram](is404/diagrams/architecture.png)

### End-to-End Data Flow (Field PWA → API → Admin Review → Public Site)
![SR&C Data Flow Diagram](is404/diagrams/data-flow.png)

### Database Schema ERD (PostgreSQL 16)
![SR&C Database ERD](is402/SRCA_ERD.png)

## Key Security, AI & Field Docs

- [`SECURITY.md`](SECURITY.md) — IS 403 security control map and threat model
- [`ai/AI_PRODUCT_SPEC.md`](ai/AI_PRODUCT_SPEC.md) & [`ai/AI_ACCURACY_REPORT.md`](ai/AI_ACCURACY_REPORT.md) — Bedrock guardrails, zero-PII scrubber, and 30-inquiry eval report (replaces older `specs/ADMIN_AI_GUARDRAILS_SPEC.md`)
- [`field/ANDROID_ACCEPTANCE_TEST.md`](field/ANDROID_ACCEPTANCE_TEST.md) & [`field/FIELD_PERFORMANCE_REPORT.md`](field/FIELD_PERFORMANCE_REPORT.md) — Offline PWA acceptance & Slow-3G performance verification
- [`is404/IS404_PDF.md`](is404/IS404_PDF.md) & [`is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) — Authoritative AWS infrastructure hand-in and deploy history (older trackers & `IS404_HANDOFF_DRAFT.md` are in `archive/`)
