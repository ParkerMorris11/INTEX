# Plan 11 — Friday Presentation Prep (20% Slice), Final AI Disclosure & IS 403 Submission Zip

**One-line goal:** Execute a complete, non-stub prep plan for the **20% Friday presentation** (Fri Dec 4, 3:00–3:45 PM MT, TNRB 1216: 20 min pitch + live demo, 5 min Q&A), finalize `docs/AI_DISCLOSURE_DRAFT.md`, and add a verified `scripts/make-submission-zip.sh` script for IS 403.  
**Serves:** Presentation | IS 403

## Suggested Team Owners
- **Liam:** Deck & problem-centered story, public site demo, scope-change justification, Friday AM room/time recheck.
- **James:** Live offline Field PWA demo (airplane mode → sync → approve → map updates) & 90-second backup video.
- **Parker:** Architecture, data flow, accounts/ownership & monthly running-cost handoff slides, IS 403 zip script & final verification.
- **Spencer:** Timekeeper (hard 20:00 cap, target 18:30), Admin/CRM/Review Queue demo, Honest Status slide (done / not done / known issues), and cross-training Q&A drill.

## Rubric Lines Covered
- **Presentation & Cross-Cutting:** `P-1`–`P-8` (`PRES-01`–`PRES-19`, 20% of total INTEX grade), `AI-03`–`AI-07` (AI Disclosure Statement, kept separate from `AI_PRODUCT_SPEC.md`)
- **IS 403:** `403-1` / `403-13` (Zipped clean source code from `main`, 10 pts group)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** The Friday presentation is **20% of the overall grade** (currently ~5% complete — run-of-show exists, no deck, no demo script, no refreshed Q&A bank, no rehearsal). Meanwhile, `app/package.json` has **no zip packaging script** for Thursday's IS 403 code turn-in, and `docs/AI_DISCLOSURE_DRAFT.md` still has stale `001–009` and `[in progress]` markers.
- **Suggested Timing:** **Wed Night** (deck outline + demo script + first ugly run-through at 9:00 PM MT), **Thu** (finalize Q&A bank, AI disclosure, and zip script after Thu noon feature freeze; target all uploads by **Thu 9:00 PM MT**).

## Current State (Verified on `feat/eb-runtime-config`, merged as PR #9)
- **Existing drafts:**
  - `docs/MASTER_ACTION_PLAN.md` §7: 20-minute phone-first run-of-show (Liam ~5:30, James ~5:00, Spencer ~5:15, Parker ~2:45; target 18:30, hard stop 19:30) and 11-topic Q&A ownership map.
  - `docs/archive/neon-review/BRAND_PRESENTATION_REVIEW.md`: 12 repo-grounded Q&A answers (**stale in Q#8** — still lists TOTP plaintext & RDS TLS as open, even though PRs #4, #8, #9 fixed them).
  - `docs/AI_DISCLOSURE_DRAFT.md` (59 lines): Solid 4-section draft, **but** line 16 still says `migrations 001–009` (now `001–011+`), line 9 still says app is not deployed, and it lacks the Design.com logo human-redraw provenance note.
- **Missing:**
  1. `docs/presentation/DECK_OUTLINE.md` (10–12 slide blueprint with exact claims, verified Nov 2026 numbers, chart specs, and honest status slide).
  2. `docs/presentation/DEMO_SCRIPT.md` (exact click-by-click sequence + per-step backup plan + clean stage-state checklist + A/V & backup video checklist).
  3. `docs/presentation/QA_BANK.md` (40+ cross-layer Q&A items so **every** teammate can explain IS 401/402/403/404/PWA/AI, `PRES-18`).
  4. `scripts/make-submission-zip.sh` (builds clean IS 403 zip from `main`, excluding `node_modules/`, `.localpg/`, `uploads/`, `.env*`, and internal scratch docs, while keeping `.env.example`, `tests/`, `docs/ops/`, `docs/ai/`, `docs/is402/srca_init.sql`, and brand assets, plus a secret-leak check).

## Files to Touch
- `docs/presentation/DECK_OUTLINE.md` (new)
- `docs/presentation/DEMO_SCRIPT.md` (new)
- `docs/presentation/QA_BANK.md` (new)
- `docs/AI_DISCLOSURE_DRAFT.md` (update migrations `001–011+`, shipped controls, Design.com logo redraw note, and final team-review checklist)
- `scripts/make-submission-zip.sh` (new — executable POSIX shell script)
- `app/.ebignore` (optional check: verify `infra/` exclusion if desired, without breaking EB deploy)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — Friday 20-Min Deck Outline + Visitor/Staff/Offline Demo Script (`~260 lines`)**
  - **Goal:** Deliver the timed 10–12 slide outline (target 18:30, hard stop 20:00, 5 min Q&A) and click-by-click demo script covering every visitor type, admin/CRM, offline field airplane-mode loop, backup video plan, and rehearsal schedule.
  - **Files:** `docs/presentation/DECK_OUTLINE.md`, `docs/presentation/DEMO_SCRIPT.md`.
  - **Tests:** Verify each metric against approved source evidence and each route against `app/`; mark unshipped or unverified items as fallback-only.
  - **Acceptance:** Liam, James, Parker, and Spencer have an unambiguous timed script with a fallback for every demo step.

- **Slice 2 — 40-Question Cross-Training Q&A Bank (`~220 lines`)**
  - **Goal:** Prepare 40+ repo-grounded answers across all six layers and a 20-minute cross-training quiz (`PRES-18`).
  - **Files:** `docs/presentation/QA_BANK.md`.
  - **Tests:** Verify every cited file path in `QA_BANK.md` exists and no stale pre-PR claims remain.
  - **Acceptance:** Every teammate can drill any layer.

- **Slice 3 — Verified IS 403 Submission Zip Script (`scripts/make-submission-zip.sh`) (`~140 lines`)**
  - **Goal:** Add a reproducible shell script that builds `dist/INTEX-Team-4-07-IS403.zip` from `main`, includes handoff docs/tests/`.env.example`, excludes `node_modules`/`.localpg`/`.env*`, and runs an automated secret/exclusion gate.
  - **Files:** `scripts/make-submission-zip.sh`.
  - **Tests:** Dry-run `bash scripts/make-submission-zip.sh` into temp dir; assert exit 0, zero excluded files, zero secret matches, and clean unzip.
  - **Acceptance:** Script produces a clean, runnable IS 403 archive ready for Thursday 9 PM submission.

- **Slice 4 — Team AI Disclosure (`~90 lines`)**
  - **Goal:** Finalize the academic disclosure (`AI-03`–`AI-07`), separately from the product spec.
  - **Files:** `docs/AI_DISCLOSURE_DRAFT.md`.
  - **Tests:** Verify migration range and completion claims against frozen `main`; confirm contributor/tool and logo provenance with the team.
  - **Acceptance:** Team signs off on an accurate, secret-free disclosure before Thursday portal upload.

## Steps
1. Write `docs/presentation/DECK_OUTLINE.md` (10–12 slides following this run of show, strictly timed to **18:30 target / 20:00 hard cap**, leaving full **5 minutes for Q&A**):
   - Slide 1–2 (Liam, 0–3 min): Problem-centered story — show why the app must work when a phone loses connectivity. Label Samuel and Sela as fictional personas, and use only sourced, client-approved figures. Thesis: *Every number has a receipt*.
   - Slide 3–4 (James & Spencer, 3–11 min): Live Staff Demo — **Offline Field PWA** on real Android against the isolated Neon-backed test app with synthetic records (airplane mode → capture WASH + school-fee receipt with photo & consent → reconnect sync → **Admin Review Queue** approve → **Home & Impact Map update live** → consent withdrawal immediately returns 404 → Viewer role blocked).
   - Slide 5–6 (Liam & Spencer, 11–13 min): Live Visitor Demo across **every visitor type** — donor, institutional funder, partner/business, and university paths on `https://srca.life` (DB-backed live stats with as-of dates, Impact Map + table, Get Involved pre-filled inquiry shown without submitting on production; demonstrate Lite CRM dedupe in the Neon-backed test app, 5-day flag, admin-only CSV, rules triage, AI off by default).
   - Slide 7–8 (Parker, 13–15 min): Technical Handoff — system parts & AWS architecture (`architecture.png`, `ap-southeast-2` Sydney rationale, 2-AZ ALB/EB, private RDS, Secrets Manager, least-privilege `srca_app`), end-to-end **data flow** (`data-flow.png`), and **how SR&C or future developers change/extend** the plain Node/Express/EJS/PostgreSQL codebase (plus build-vs-buy rationale).
   - Slide 9 (Parker, 15–16 min): Accounts, Access & Running Costs — SR&C ownership transfer checklist (AWS account, `srca.life` domain, brand rights, MFA/RBAC admin guide & runbook) + itemized monthly cost range (`docs/ops/COSTS.md` + AWS Pricing Calculator).
   - Slide 10 (Liam, 16–17:30 min): Changed Requirements & Why — explicit scope adjustments vs. client wishlist (aligned to IS 401 Matrix Cols 3–5: WASH/education offline priority, 4th submit-only `field` role, Phase-2 deferrals for video hero / University milestone accounting / AI auto-send).
   - Slide 11 (Spencer, 17:30–19 min): Honest Status — candidly state **what is done, what is not done, and known issues** (matching overnight Thursday faculty findings and `IS404_HANDOFF_DRAFT.md`).
   - Slide 12 (Liam, by 20:00; rehearse to 18:30 by trimming transitions): Close on thesis + hand over for **5-minute Q&A** (all 4 teammates answer across any layer).
2. Write `docs/presentation/DEMO_SCRIPT.md`:
   - Minute-by-minute clicks covering **every visitor type** (donor, funder, partner/business, university) and **every staff workflow** (offline field airplane mode → sync → admin review approve → map & Home update → consent withdrawal → Lite CRM & audit log), with an **explicit fallback per step** (90-sec recorded Android airplane-mode backup video if Wi-Fi/hotspot drops; laptop DevTools offline mode fallback; pre-captured screenshots).
   - Timed rehearsal schedule: **Wed 9:00 PM** (first ugly full run-through), **Thu 9:30 PM** (recorded dress rehearsal after freeze), **Fri 9:00 AM** (final timed polish), **Fri 10:15 AM** (cross-training Q&A quiz), **Fri 2:15 PM** (TNRB 1216 A/V check).
   - Pre-demo hygiene checklist: Neon test fixtures isolated from the live site, GPS-off fallback verified in the test app, Fri 8:30 AM authorized read-only audit-log check for overnight faculty feedback (no Friday deploys), TNRB 1216 room/time recheck Fri AM, KPMG lunch (11:30 AM, W408/410), HDMI/USB-C + 2 laptops + USB + backup video on desktop + business professional attire.
3. Write `docs/presentation/QA_BANK.md`:
   - 40+ targeted questions across all 6 areas: IS 401/Scope (6), IS 402/DB & 3NF (8), IS 403/App/CRM/CMS/Consent (8), Field PWA/Offline/Perf (6), AI & Guardrails (6), IS 404/AWS/Security/Costs (8).
   - Every answer is 2–4 sentences, cites the exact file/test that proves it, and reflects post-PR reality (encrypted TOTP `009`, consent CHECK `010`, `credential_version` `011`, RDS TLS CA, `/health` 503, `srca_app` + `db:bootstrap`, rules 19/30, single-AZ RDS, accepted-risk note).
   - Include a 20-minute cross-layer quiz protocol so all 4 teammates practice answering outside their own lane (`PRES-18`).
4. Update `docs/AI_DISCLOSURE_DRAFT.md`:
   - Sync migration range (`001–011+`), verify `[done]` vs `[planned]` tags, add Design.com AI-logo-to-human-redraw provenance note, and keep explicitly separate from `docs/ai/AI_PRODUCT_SPEC.md` (`AI-07`).
5. Write `scripts/make-submission-zip.sh`:
   - Uses `git archive` (or clean temp copy from `HEAD`/`main`) to build `dist/INTEX-Team-4-07-IS403.zip`.
   - Excludes `node_modules/`, `.localpg/`, `uploads/`, `.env`, `.env.*` (keeps `.env.example`), `*.log`, `.DS_Store`, `tools/dashboard/`, and internal review/plan scratch docs.
   - Includes `app/` source, `app/tests/`, `docs/ops/`, `docs/ai/`, `docs/is402/srca_init.sql`, `docs/SECURITY.md`, and brand assets.
   - Runs automated checks on the generated zip: fails if `.env`, `node_modules/`, `.localpg/`, or any secret pattern appears; prints total zip size and file count.

## Tests
- Run `bash scripts/make-submission-zip.sh` on this branch/worktree (dry-run output to `/tmp` or gitignored `dist/`) and verify:
  - Exits `0`, lists zero excluded paths (`node_modules`, `.localpg`, `.env`), and passes secret grep check.
  - Unzipping into a temp folder and checking `package.json`, `.env.example`, and `docs/ops/` confirms a clean, runnable archive.
- Verify every file path cited in `QA_BANK.md` and `DECK_OUTLINE.md` actually exists in the repo.

## Acceptance Criteria
- `DECK_OUTLINE.md`, `DEMO_SCRIPT.md`, and `QA_BANK.md` (40+ verified Q&As) are committed and 100% consistent with shipped code and the presentation rubric.
- `docs/AI_DISCLOSURE_DRAFT.md` is accurate and ready for team sign-off and Thursday portal submission.
- `scripts/make-submission-zip.sh` executes cleanly and verifies zero secrets or excluded artifacts in the zip.

## Risks & Conflicts
- **Human-only steps:** Building the visual slide deck (Google Slides/PowerPoint/Figma), recording the 90-sec backup video, running three timed rehearsals (Wed 9 PM + Thu 9:30 PM + Fri 9 AM), running the cross-layer Q&A drill, submitting the zip/disclosure on `intex.schuetzler.net`, and submitting individual Friday peer evaluations (`XCT-09`) are all human tasks.
- **Timing dependency:** Final zip MUST be generated from `main` after all approved code slices merge and after Thursday’s noon feature freeze so `main`, deployed `srca.life`, and the IS 403 zip contain identical code.

## Out of Scope
- Merging to `main` or deploying to AWS.
- Visual/brand redesign of the web app.
- Writing individual peer evaluations or the private IS 401 Honest Self-Evaluation.
