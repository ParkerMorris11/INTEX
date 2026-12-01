# Plan 11 — Friday Presentation Pack, Final AI Disclosure & IS 403 Submission Zip Script

**One-line goal:** Assemble the 20-minute Friday presentation deck outline, phone-first live demo script with per-step fallbacks, 40-question cross-layer Q&A bank, finalized `docs/AI_DISCLOSURE_DRAFT.md`, and a verified `scripts/make-submission-zip.sh` script for IS 403.

## Rubric Lines Covered
- **Presentation & Cross-Cutting:** `P-1`–`P-8` (`PRES-01`–`PRES-19`, 20% of total INTEX grade), `AI-03`–`AI-07` (AI Disclosure Statement, kept separate from `AI_PRODUCT_SPEC.md`)
- **IS 403:** `403-1` / `403-13` (Zipped clean source code from `main`, 10 pts group)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** The Friday presentation is **20% of the overall grade** (currently ~5% complete — run-of-show exists, no deck, no demo script, no refreshed Q&A bank, no rehearsal). Meanwhile, `app/package.json` has **no zip packaging script** for Thursday's IS 403 code turn-in, and `docs/AI_DISCLOSURE_DRAFT.md` still has stale `001–009` and `[in progress]` markers.
- **Suggested Timing:** **Wed Night** (deck outline + demo script + first ugly run-through at 9:00 PM MT), **Thu** (finalize Q&A bank, AI disclosure, and zip script after Thu noon feature freeze; target all uploads by **Thu 9:00 PM MT**).

## Current State (Verified on `feat/eb-runtime-config`)
- **Existing drafts:**
  - `docs/MASTER_ACTION_PLAN.md` §7: 20-minute phone-first run-of-show (Liam ~5:30, James ~5:00, Spencer ~5:15, Parker ~2:45; target 18:30, hard stop 19:30) and 11-topic Q&A ownership map.
  - `docs/neon-review/BRAND_PRESENTATION_REVIEW.md`: 12 repo-grounded Q&A answers (**stale in Q#8** — still lists TOTP plaintext & RDS TLS as open, even though PRs #4, #8, #9 fixed them).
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

## Steps
1. Write `docs/presentation/DECK_OUTLINE.md` (10–12 slides matching `docs/STRATEGY.md` §2.4):
   - Slide 1–2: Hook ("This phone is in airplane mode. So is most of the Solomon Islands."), Samuel & Sela, Corey's 90% WASH/education signal, thesis (*"Every number has a receipt"*).
   - Slide 3–4: Live Field PWA → Admin Review Queue → Public Site & Map transition slides (with 1–2 clean charts built from approved Nov 2026 baseline entries: 105 WASH / 450+ people, 977 kids, 65 widows, 110 staff).
   - Slide 5–6: Donor/Funder inquiry → Lite CRM (dedupe, 5-day flag, admin-only CSV, rules triage, AI off by default).
   - Slide 7–8: Handoff Architecture & Data Flow (using Plan 02's `architecture.png` & `data-flow.png`, `ap-southeast-2` Sydney rationale, Secrets Manager, least-privilege `srca_app`).
   - Slide 9: Build-vs-Buy, Monthly Running Cost Range (from Plan 09 `docs/ops/COSTS.md` + AWS Pricing Calculator), & SR&C account/brand ownership transfer.
   - Slide 10: Scope Changes & Why (matching Plan 10 Matrix Cols 3–5).
   - Slide 11: Honest Status (Built / Not Built / Known Issues — matching `IS404_HANDOFF_DRAFT.md` and Thursday overnight reality).
   - Slide 12: Close on thesis + Q&A.
2. Write `docs/presentation/DEMO_SCRIPT.md`:
   - Minute-by-minute clicks, exact URLs (`https://srca.life`, `/field`, `/admin/review`, `/admin/crm`, `/map`), and **explicit fallback per step** (90-sec recorded Android airplane-mode video if Wi-Fi/hotspot drops; laptop DevTools offline mode fallback; pre-captured screenshots if needed).
   - Pre-demo hygiene checklist: Provo test entries returned (not approved), GPS-off Honiara fallback tested, Fri 8:30 AM audit-log check for overnight faculty probing (no Friday deploys), TNRB 1216 room/time recheck Fri AM, HDMI/USB-C + 2 laptops + USB + business professional attire.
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
- `DECK_OUTLINE.md`, `DEMO_SCRIPT.md`, and `QA_BANK.md` (40+ verified Q&As) are committed and 100% consistent with shipped code and `docs/STRATEGY.md` §2.5.
- `docs/AI_DISCLOSURE_DRAFT.md` is accurate and ready for team sign-off and Thursday portal submission.
- `scripts/make-submission-zip.sh` executes cleanly and verifies zero secrets or excluded artifacts in the zip.

## Risks & Conflicts
- **Human-only steps:** Building the visual slide deck (Google Slides/PowerPoint/Figma), recording the 90-sec backup video, running two timed rehearsals (Wed 9 PM + Thu 9:30 PM + Fri 9 AM), running the cross-layer Q&A drill, submitting the zip/disclosure on `intex.schuetzler.net`, and submitting individual Friday peer evaluations (`XCT-09`) are all human tasks.
- **Timing dependency:** Final zip MUST be generated from `main` after PR #1 merges and after Thursday's noon feature freeze so `main`, deployed `srca.life`, and the IS 403 zip contain identical code.

## Out of Scope
- Merging PR #1 into `main` or deploying to AWS.
- Visual/brand redesign of the web app.
- Writing individual peer evaluations or the private IS 401 Honest Self-Evaluation.
