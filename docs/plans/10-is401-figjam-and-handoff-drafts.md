# Plan 10 — IS 401 FigJam Written Drafts & Non-Developer Acceptance Test Script

**One-line goal:** Draft all remaining written IS 401 FigJam text (Tuesday design-pick + diagram checklist, Wednesday 5-page review + vertical-slice evidence slots + user-test script, Thursday Matrix Cols 3–5, scope cuts/additions, roadmap, client handoff note, retro/hours checklist, nightly PNG checklist) plus the non-developer handoff acceptance test script (`CL-F11`).  
**Serves:** IS 401 | IS 403

## Rubric Lines Covered
- **IS 401:** `401-2` (Problem/Solution Matrix Cols 3–5, 12 pts), `401-5` (Tuesday design pick rationale, 12 pts), `401-6` (Wednesday 5-page review + real outside user feedback & 5 changes, 10 pts), `401-7` (Wednesday deployed vertical slice checklist, 10 pts), `401-8` (Thursday wireframe-vs-final, scope cuts/additions, future plans, client handoff note, stand-out plan, 9 pts), `401-9` (Thursday reflection hygiene & nightly PNGs, 10 pts)
- **IS 403 / Client:** `CL-F11` (Non-developer acceptance test: publish update, approve field entry, export CRM), `CL-F12` (Problem-first scoping)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** IS 401 is 20% of the entire INTEX grade, and nightly FigJam PNGs cannot be recreated once missed. Preparing crisp, repo-accurate drafts under `docs/figjam/drafts/` lets Liam, Spencer, James, and Parker review, edit, paste into FigJam, and export on time without last-minute writing bottlenecks.
- **Suggested Timing:** **Tue–Thu (rolling)** — Tuesday draft in `10.1` after `02.1` is opened, Wednesday templates by **Wed 10:00 AM MT**, Thursday drafts by **Thu 2:00 PM** (after noon feature freeze).

## Current State (Verified)
- `docs/figjam/FIGJAM_BOARD_GUIDE.md` and `docs/rubric/R1_is401.md` specify every required box in Sections A–E (`401-01`–`401-90`).
- Monday FigJam work is done (Liam to confirm portal upload of Monday PNG + Figma & Trello links).
- **Missing:** Written draft files under `docs/figjam/drafts/` for Tuesday, Wednesday, and Thursday, plus a structured test script for `CL-F11` (non-developer unaided handoff test).
- **Privacy rule (`R1_is401.md:99`):** The **Honest Self-Evaluation Paragraph (`401-86`) is private to Dr. Cutler** — **NEVER draft or commit it to this public GitHub repository.** Humans write it directly on FigJam.

## Files to Touch
- `docs/figjam/drafts/tue-design-pick.md` (new — evaluation rubric + selection justification template for Liam after scoring 3 AI designs × 3 screens)
- `docs/figjam/drafts/wed-page-review-and-user-test.md` (new — 5-page error-handling & heuristic audit template + outside user-tester script + 5-planned-changes tracker + Wednesday deployed vertical-slice checklist)
- `docs/figjam/drafts/thu-matrix-cols-3-5.md` (new — complete draft of Problem/Solution Matrix Columns 3, 4 [`Yes`/`No`], and 5 grounded in what actually shipped, including Corey's 90% WASH/education priority and honest Phase-2 cuts)
- `docs/figjam/drafts/thu-review-handoff-standout.md` (new — 5-row wireframe-vs-final scope cuts & additions, next-week Phase-2 roadmap, candid 3-part client handoff note [built / not built / known issues], and Friday stand-out plan)
- `docs/figjam/drafts/nightly-png-checklist.md` (new — Mon–Thu 11:59 PM MT export & pre-work Trello screenshot checklist: Tue pre-work backlog + 3 designs + ERD/arch/DFD; Wed pre-work burndown/backlog + 5-page review + vertical slice URL/UI/DB + user test; Thu pre-work backlog + Matrix Cols 1–5 + retro 8+8 stickies + hours table matching Trello)
- `docs/ops/NON_DEV_ACCEPTANCE_TEST.md` (new — `CL-F11` unaided test script + evidence log for a non-developer to: [1] publish a CMS update, [2] approve a field entry, [3] export CRM CSV)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — Tue/Wed FigJam Drafts + Nightly PNG Checklist (`~220 lines`)**
  - **Goal:** Give Liam/Spencer/James ready-to-paste templates for Tuesday's design pick, Wednesday's 5-page error/heuristic review, outside user-test protocol + 5-changes tracker, vertical-slice checklist, and Mon–Thu nightly PNG hygiene.
  - **Files:** `docs/figjam/drafts/tue-design-pick.md`, `docs/figjam/drafts/wed-page-review-and-user-test.md`, `docs/figjam/drafts/nightly-png-checklist.md`.
  - **Tests:** Cross-check error-handling notes against `app/src/routes/` and verify zero secrets/private self-eval text.
  - **Acceptance:** All 3 files concise, paste-ready for FigJam, and flag every irreversible pre-work screenshot.

- **Slice 2 — Thu Matrix Cols 3–5, Scope Cuts/Handoff/Stand-Out & `CL-F11` Non-Dev Test (`~260 lines`)**
  - **Goal:** Draft Thursday's Matrix Cols 3–5 (matching shipped code), 5-row scope cuts/additions, roadmap, candid client handoff note, stand-out plan, and the unaided non-developer acceptance test script.
  - **Files:** `docs/figjam/drafts/thu-matrix-cols-3-5.md`, `docs/figjam/drafts/thu-review-handoff-standout.md`, `docs/ops/NON_DEV_ACCEPTANCE_TEST.md`.
  - **Tests:** Cross-check every Col 3 claim against `app/` routes; confirm private Honest Self-Evaluation (`401-86`) is NOT in the repo.
  - **Acceptance:** Every Thursday written block is ready for human paste/review; `CL-F11` script covers publish, approve, and CSV export.

## Steps
1. Create `docs/figjam/drafts/tue-design-pick.md`:
   - Structured comparison table for Design 1 / Design 2 / Design 3 across SR&C criteria (low-bandwidth clarity, ~7th-grade English readability, donor trust, WCAG AA contrast, flag-color fit) + fill-in justification paragraph for Liam.
2. Create `docs/figjam/drafts/wed-page-review-and-user-test.md`:
   - Pre-filled error-handling audit (caught vs. uncaught) for the 5 key pages (`/`, `/map`, `/contact`, `/field`, `/admin/review`) based on actual route code in `app/src/routes/`.
   - Heuristic evaluation checklist (visibility of system status, match between system & real world, error prevention, recognition over recall, accessibility) with space for desktop/mobile/Lighthouse scores.
   - Outside user-tester protocol (an anonymized tester ID, why they fit SR&C personas, 3–4 timed tasks, and five proposed changes, marked shipped vs. deferred; add no unapproved scope).
   - Wednesday vertical-slice proof checklist (`https://srca.life` live URL + UI screenshot + sanitized row evidence from the Neon test DB using Plan 01’s `LIVE_CRUD_PROOF.sql` (label it separately from the live URL)).
3. Create `docs/figjam/drafts/thu-matrix-cols-3-5.md`:
   - Map every Monday Matrix row to: Col 3 (exact feature built in `app/`), Col 4 (`Yes`/`No`), and Col 5 (SR&C-grounded reason — e.g., why PWA + offline outbox beats complex desktop features, why 4th submit-only `field` role was added, why University scoring/video hero/AI auto-send were cut or gated).
4. Create `docs/figjam/drafts/thu-review-handoff-standout.md`:
   - 5-row Scope Cuts & Scope Additions table reconciled with Monday's MoSCoW.
   - Next-week Phase-2 roadmap (SES production approval, S3/multi-person consent, University board milestones, donor video/CDN layer, real SR&C copy & consented photography).
   - Candid 3-part client handoff note (built / not built / known issues) — 100% consistent with `IS404_HANDOFF_DRAFT.md` and Friday's Honest Status slide.
   - Concrete presentation stand-out plan (live airplane-mode Android sync → admin approval → Home & Map update live).
   - Explicit reminder note: **do NOT commit `401-86` Honest Self-Evaluation or personal Trello hours/retro stickies to Git; enter directly in FigJam.**
5. Create `docs/ops/NON_DEV_ACCEPTANCE_TEST.md` (`CL-F11`):
   - Step-by-step script for a non-developer using `docs/ops/ADMIN_GUIDE.md` with zero developer intervention to complete: (1) edit & publish a CMS update, (2) approve a field entry, (3) export CRM CSV, plus a friction/fixes log table.

## Tests
- Cross-check `thu-matrix-cols-3-5.md` and `thu-review-handoff-standout.md` against `app/` routes so zero claims contradict shipped code.
- Confirm zero private self-evaluation text, zero grader passwords, and zero secrets appear in `docs/figjam/drafts/`.

## Acceptance Criteria
- All 5 markdown files exist, are concise enough to paste cleanly into FigJam stickies/tables, and accurately match shipped features.
- Every human-only action (pre-work Trello screenshots, 3 AI designs, outside user test, 8+8 retro stickies, private self-eval, individual hours table, nightly 2x PNG exports) is clearly flagged.

## Risks & Conflicts
- **Irreversible human gates:** Pre-work Trello backlog/burndown screenshots (Tue/Wed/Thu AM), live timer clock-ins, and nightly 11:59 PM PNG exports (including Matrix on Mon & Thu!) are 100% human and cannot be backdated.
- **Public repo privacy:** Never commit the private IS 401 Honest Self-Evaluation (`401-86`) to Git.

## Out of Scope
- Logging into FigJam or Trello, taking screenshots, or uploading PNGs to `intex.schuetzler.net`.
- Writing the private Honest Self-Evaluation or individual retro stickies/hours.
- App code or AWS changes.
