# 11 · IS 401 Thursday section + submission hygiene

**Goal:** Draft verified Thursday FigJam templates from merged code, protect the private self-evaluation from public repos, audit Trello clock-in hours honestly, and export the complete Thursday PNG (including the full Problem/Solution Matrix) by 9:00 PM MT.

**Serves:** IS 401 · Presentation
**Rubric lines:** 401-2 (Problem/Solution Matrix cols 3–5 in Thu PNG, 12) · 401-8 (wireframe-vs-final, scope cuts/additions, future plans, handoff note, stand-out plan, 9) · 401-9 (retro stickies, private honest self-eval, hours table, nightly PNG hygiene, 10) · 401-1 (Thu before-work backlog screenshot + Trello discipline, 15) · P-1 (scope-change story reused in Friday presentation, 15) · Checklist IDs `401-72`–`401-90`.

**Type:** Mostly human (AI drafts 4 Markdown templates under `docs/figjam/drafts/` — never the private self-evaluation; humans capture the morning screenshot, verify every claim against merged code, fill retro/hours/self-eval, export the 2x PNG, and submit).
**Suggested owners:** **Liam Tanaka** (PO — Matrix cols 3–5, wireframe-vs-final table, Friday stand-out plan, Thursday 2x PNG export + submission) · **Spencer Warren** (SM — Thu before-work backlog screenshot, MoSCoW scope cuts/additions, Trello clock-in hours audit) · **Parker Morris** (future plans + candid client handoff note) · **James Richardson** (field/AI claim verification) · **All 4** (retro stickies, private self-eval huddle, individual table rows).
**Timing:** Thu before-work backlog screenshot **Thu Dec 3, 9:00 AM MT** (before any Thu work). Drafts complete **Thu 3:00 PM**. FigJam content placed **Thu 7:00 PM**. 2x PNG submitted **Thu by 9:00 PM** (official cutoff **11:59 PM MT**).

---

## Why it matters
- Thursday's FigJam PNG carries 31+ IS 401 points across `401-2`, `401-8`, `401-9`, and `401-1`, and supplies the honest scope-change story for Friday's presentation (`P-1`).
- Faculty cross-check Matrix column 3 ("Feature you built") and the handoff note's "known issues" directly against the live site overnight Thursday. Candor builds trust; overclaiming costs points.
- Omitting Section A (the Problem/Solution Matrix) from Thursday's PNG export is a high-frequency trap (`R1_is401.md` Trap 4).

## Current state (verified)
- **Monday Matrix cols 1–2** exist in `docs/figjam/01_problem_solution_matrix.md` (35 rows, Parts A–F) with proposed cols 3–5 that must be re-verified against what actually merges by Thu noon.
- **Monday wireframes and MoSCoW** exist in `docs/figjam/04_moscow_okr.md` and `docs/figjam/05_trello_wireframes_week.md` (4–5 hand-drawn wireframes uploaded Monday).
- **Verified code/ops facts to check on Thursday:** `app/BUILD_STATUS.md` and `docs/STRATEGY.md` §4.3/§6 show the current build state (4th submit-only `field` role, Bedrock AI off by default, SES log-only, single-AZ RDS, min 1 / max 2 Beanstalk instances, Sydney `ap-southeast-2`, S3 presigned photos with Postgres fallback, story consent recorded server-side but no public story page).
- **Git authorship reality:** Git log shows commits by Parker Morris and T3 agent workflows alongside team development; individual contribution rows must explain each teammate's real work honestly using Trello clock-in logs, code, docs, testing, and AWS/DB tasks.
- **Missing:** Verified Thursday drafts in `docs/figjam/drafts/`, Thursday before-work backlog screenshot, final 5 built-screen screenshots, 16 retro stickies, private self-evaluation, and Trello-verified hours table.

## Files to touch
AI creates 4 draft templates only; **never** draft the private self-evaluation into the repo.
- `docs/figjam/drafts/THU_MATRIX_3_5.md` (new — Matrix columns 3–5 verified against merged files, with `TODO(owner)` for anything unmerged)
- `docs/figjam/drafts/THU_WIREFRAME_VS_FINAL.md` (new — 5-row pairing of Monday wireframes with final built screens + capture instructions)
- `docs/figjam/drafts/THU_SCOPE_FUTURE_HANDOFF.md` (new — verified MoSCoW cuts/additions, next-week roadmap, 3-part client handoff note, and Friday stand-out plan)
- `docs/figjam/drafts/THU_RETRO_HOURS_TEMPLATE.md` (new — 8+8 retro sticky prompts, Trello clock-in hours table template, and a private-writing checklist for the self-evaluation)

## Steps
1. **Capture Thursday before-work backlog screenshot (Spencer, Thu 9:00 AM — BEFORE any Thu work):** Confirm Sprint "Thursday" Backlog has 8+ cards sized 1–8 and 1 owner per card. Screenshot and paste into FigJam Section E with the Thursday `Sprint Goal:`. Never recreate or backdate.
2. **Draft Problem/Solution Matrix columns 3–5 (Liam + all, Thu 1:00–3:00 PM):** Audit every row in `docs/figjam/01_problem_solution_matrix.md` against `main` after the Thu noon feature freeze. Write `THU_MATRIX_3_5.md` so every `Yes` / `No` tag is backed by a real merged file path or marked `TODO(owner)`. Keep each cell ≤25 words for clean FigJam pasting.
3. **Build 5-row wireframe-vs-final table (Liam, Thu 3:00–5:00 PM):** In `THU_WIREFRAME_VS_FINAL.md`, pair the 4–5 Monday hand-drawn wireframes with final screenshots from `https://srca.life`:
   - Row 1: Public Home (`/`)
   - Row 2: Admin Field Review Queue (`/admin/review`)
   - Row 3: Offline Field App — New Entry (`/field`)
   - Row 4: Staff Login + MFA + Admin Dashboard (`/login`, `/admin`)
   - Row 5: Impact Map (`/map`) or Lite CRM (`/admin/crm`) — match whichever 5th wireframe is on Monday's board.
4. **Verify scope cuts and additions vs. MoSCoW (Spencer, Thu 3:00 PM):** In `THU_SCOPE_FUTURE_HANDOFF.md`, verify each candidate item against Monday's MoSCoW and merged `main` before pasting — do **not** assume any item without checking:
   - 4th submit-only `field` role added (explain least-privilege rationale)
   - English only (client Q&A decision; Solomon Pijin deferred)
   - No online payments (inquiry-first V1)
   - University board scoring and milestones possibly deferred (University inquiry path kept)
   - AI (AWS Bedrock) built but off by default (rules triage + templates + $0 fact sheet always on)
   - Donor video/animation layer deferred (lightweight <1 MB site for all users)
   - Public stories page deferred (the server records story consent, but no public story page exists in V1)
   - Single-AZ RDS database (cost-disciplined V1; daily backups + tested restore)
   - Elastic Beanstalk min 1 / max 2 instances across 2 AZs
   - Sydney region (`ap-southeast-2`) for lowest Solomon Islands latency
   - S3 presigned photo uploads (with Postgres fallback if bucket unavailable)
   - Plus any real mid-week additions from Wednesday's 5 user-test changes.
5. **Write Future Plans, Client Handoff Note, and Friday Stand-Out Plan (Parker + Liam, Thu 3:00 PM):** Add all three to `THU_SCOPE_FUTURE_HANDOFF.md`:
   - **Next-week roadmap:** Prioritized Phase-2 items with brief "why" (native-reviewed Pijin, University board scoring, live verified SES domain sending, multi-person photo consent, Honiara device field test).
   - **Client handoff note:** Candid 3-part list — **What's built**, **What's not built**, and **Known issues** (list real bugs/limits from the Thu 3–5 PM hostile pass; never hide broken features).
   - **Friday stand-out plan:** Concrete strategy for Fri 3:00 PM in TNRB 1216 (live airplane-mode field-to-map demo, SR&C's 90% WASH/education math, CFO-grade restraint, cross-layer Q&A).
6. **Fill Retrospective Stickies (All 4 teammates, Thu 6:00 PM):** Each teammate writes **2 Shoutouts** and **2 "What could we have done better?"** stickies directly on FigJam (8 + 8 = 16 stickies total, ≤25 words each).
7. **Write Honest Self-Evaluation directly in FigJam — NEVER in the repo (All 4 huddle, Thu 6:30 PM):** Because this paragraph is **private to Dr. Cutler** (not shown to judges) and the repo may be public, **do not draft or commit it to git**. Use the private-writing checklist in `THU_RETRO_HOURS_TEMPLATE.md`:
   - State plainly what solves SR&C's problem well today (offline capture → consent-gated review → live public proof).
   - Name candidly where V1 still falls short for real Solomon Islands conditions (untested on Honiara cell towers, plain English not Pijin, log-only email, unverified client placeholders).
   - Note rushed areas or technical debt from the 4-day sprint without sales hype.
8. **Fill Individual Contribution Table (All 4 teammates, Thu 6:45 PM):** Complete 1 row each for **Liam Tanaka (PO)**, **Spencer Warren (SM)**, **James Richardson**, and **Parker Morris**:
   - **Total hours:** Pull exact logged totals from **Trello clock-in data** — never estimate or round up.
   - **Top 3 contributions:** Specific deliverables owned. Explain contributions honestly given that Git history shows a T3 agent author alongside Parker (cite Trello cards, AWS/DB work, testing, FigJam, brand kit, and code reviews accurately).
   - **Blocker + resolution:** One real technical or process blocker and how it was solved.
9. **Export and submit Thursday 2x PNG (Liam, by Thu 9:00 PM MT):** Select **BOTH Section A (completed Problem/Solution Matrix, cols 1–5) AND all of Section E**, run `Export Selection > PNG > 2x`, inspect legibility at 100% zoom, upload to `intex.schuetzler.net`, and verify the upload renders on the portal.

## Tests (evidence checks)
Before exporting Thursday's PNG at 8:30 PM, Spencer and Parker run a full gate check:
- **Matrix check (`401-2`):** Both Section A (all 5 columns) and Section E are inside the export selection; zero `TODO` or unverified `[VERIFY]` claims left in col 3; every `Yes`/`No` matches merged `main`.
- **Table & scope check (`401-8`):** All 5 wireframe-vs-final rows populated; every scope cut/addition matches actual Monday MoSCoW and merged code; handoff note lists real known issues candidly.
- **Reflection & privacy check (`401-9`):** Exactly 8 Shoutout + 8 improvement stickies; honest self-eval is in FigJam only (**grep repo to confirm zero self-eval text in git**); all 4 individual rows match Trello clock-in hours with honest contribution notes.
- **Trello & hygiene check (`401-1`, `401-9`):** Thursday before-work backlog screenshot present; PNG is 2x, uncropped, readable at 100%, and confirmed live on `intex.schuetzler.net` by 9:00 PM MT.

## Acceptance criteria
- [ ] All 4 draft templates exist in `docs/figjam/drafts/` with zero invented SR&C facts and zero private self-evaluation text.
- [ ] Thursday before-work backlog screenshot is on FigJam Section E (8+ cards, 1–8 pts, 1 owner each).
- [ ] Problem/Solution Matrix columns 1–5 are verified against `main` and included in Thursday's PNG export.
- [ ] All 5 wireframe-vs-final rows, verified scope cuts/additions, future plans, candid handoff note, and stand-out plan are on FigJam.
- [ ] All 16 retro stickies, private honest self-evaluation (in FigJam only), and 4 Trello-backed individual rows are complete.
- [ ] Thursday 2x PNG is uploaded and confirmed on `intex.schuetzler.net` by **Thu 9:00 PM MT** (official cutoff 11:59 PM).

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Matrix columns 3–5** · branch `plan11/s1-thu-matrix` · docs ~150 lines
- Goal: `THU_MATRIX_3_5.md` verified against merged `main` after the freeze.
- Files: `docs/figjam/drafts/THU_MATRIX_3_5.md`
- Tests: Every Yes/No cites a file or `TODO(owner)`.
- Done when: Ready to paste by 3 PM.

**Slice 2 — Wireframe vs final + scope/future/handoff** · branch `plan11/s2-thu-scope-handoff` · docs ~200 lines
- Goal: `THU_WIREFRAME_VS_FINAL.md` and `THU_SCOPE_FUTURE_HANDOFF.md`.
- Files: `docs/figjam/drafts/` (2 files)
- Tests: Scope list checked against MoSCoW and merged code.
- Done when: Reused by plan 13's scope slide.

**Slice 3 — Retro + hours template** · branch `plan11/s3-thu-retro-hours` · docs ~80 lines
- Goal: `THU_RETRO_HOURS_TEMPLATE.md` with a private-writing checklist; **no self-evaluation text**.
- Files: that file
- Tests: grep finds no self-evaluation paragraph in the repo.
- Done when: Template ready for 6 PM.

## Risks / conflicts
- **Leaking the private self-evaluation:** Never write or paste the self-evaluation paragraph into any file in this repo.
- **Omitting Section A on export:** Selecting only Section E drops the Problem/Solution Matrix (12 pts). Always select Section A + Section E together.
- **Hours or Git mismatch:** Dr. Cutler checks hours against Trello timers and contributions against Git; never estimate hours or hide AI/agent commits.
- **Over-rosy handoff note:** Faculty run a hostile pass overnight Thursday — hiding known bugs hurts credibility on both `401-8` and `401-9`.
- **D8 overlap:** If a thread runs `docs/t3-prompts/d8-is401-drafts.md`, remind it to skip drafting the private self-evaluation into git (per `docs/STRATEGY.md` §5.3).

## Out of scope
- Tuesday and Wednesday FigJam artifacts (plan 10).
- Final IS 402 workbook/SQL submission, IS 403 code zip, IS 404 PDF assembly, and Friday presentation deck/rehearsal (separate plans).
- Editing app code, running AWS/DB commands, or committing/pushing from this plan.
