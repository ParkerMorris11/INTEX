# 10 · IS 401 Tuesday + Wednesday FigJam artifacts

**Goal:** Draft paste-ready text templates for Tuesday and Wednesday FigJam boxes and run the human capture, review, and nightly PNG submission workflow so Group 4-07 earns full marks on time.

**Serves:** IS 401
**Rubric lines:** 401-1 (Trello + sprint discipline, 15) · 401-5 (Tuesday 3 AI designs × 3 screens + pick, ERD, architecture, data flow, 12) · 401-6 (Wednesday 5-page review + real outside user test, 10) · 401-7 (Wednesday deployed vertical slice: URL + UI + DB row, 10) · 401-9 (nightly PNG hygiene + cross-class overlap, 10) · Checklist IDs `401-08`, `401-46`–`401-71`.

**Type:** Mostly human (AI drafts Markdown templates under `docs/figjam/drafts/`; humans capture screenshots, move Trello cards, paste into FigJam, export 2x PNGs, and submit).
**Suggested owners:** **Liam** (PO — AI designs, team pick, 5-page review table, nightly PNG exports) · **Spencer** (SM — ERD image from plan 09, Wed before-work burndown + backlog screenshots) · **Parker** (system architecture diagram shared with IS 404 PDF plan 12, DB-row proof) · **James** (data-flow diagram, field app row, real outside user test).
**Timing:** Tuesday PNG due **Tue Dec 1, 11:59 PM MT** (target submit **11:30 PM**; designs scored 2 PM, ERD 6 PM, diagrams 8 PM). Wednesday PNG due **Wed Dec 2, 11:59 PM MT** (target submit **11:30 PM**; before-work screenshots Wed 9 AM, vertical slice Wed 2 PM, user test Wed 3–5 PM, 5 changes live Thu noon).

---

## Why it matters
- Tuesday (`401-5`, 12 pts) and Wednesday (`401-6` + `401-7`, 20 pts) account for 32 of IS 401's 100 points, plus nightly hygiene (`401-9`) and sprint discipline (`401-1`).
- Before-work Trello screenshots and nightly PNG timestamps cannot be faked or recreated after work starts.
- The ERD (`401-53`) and system architecture diagram (`401-54`) must be submitted in **both** IS 401 and IS 402 / IS 404 (`401-08` overlap rule) and must match the real deployed code.

## Current state (verified)
- **Already captured (do not recreate):** Tuesday before-work Trello screenshots exist as untracked files in the main checkout at `/Users/parkermorris/Documents/Personal/INTEX.nosync/docs/screenshots/trello-sprint-backlog-2026-12-01-before.png` and `/Users/parkermorris/Documents/Personal/INTEX.nosync/docs/screenshots/trello-sprint-tuesday-2026-12-01-before.png`.
- **Ready prompts:** `docs/design/UI_UX_INSPIRATION.md` §9 has 9 paste-ready prompts (3 directions × 3 screens) and the 65-point scoring rubric.
- **Real stack verified in `app/`:** Node >=22 (`app/package.json`) + Express app, `ap-southeast-2` Sydney default (`app/src/config/env.js`), custom VPC `10.20.0.0/16` across 2 AZs (`docs/COMMAND_CENTER.md`), RDS PostgreSQL single-AZ using least-privilege role `srca_app` (`app/src/config/loadSecrets.js`, `app/src/db/bootstrap.js`) with Secrets Manager (`APP_SECRET_ARN` / `DB_SECRET_ARN`), field PWA (`app/field-app/js/db.js`, `app/src/routes/api/field.js`), Leaflet/OpenStreetMap map (`app/src/views/public/map.ejs`), S3 presigned uploads with Postgres fallback (`S3_BUCKET`, `app/src/services/photos.js`), SES log-only until configured (`SES_FROM_EMAIL`, `app/src/services/email.js`), Bedrock AI built but OFF (`ai_settings.ai_enabled = FALSE` in `app/src/db/migrations/006_ai_and_triage.sql`).
- **Missing:** All Tuesday FigJam boxes filled, ERD image (plan 09), architecture + data-flow diagrams, Wednesday before-work screenshots, 5-page review table, outside user test, and live vertical-slice proof (blocked on deploy).
- **Overlap note:** `docs/t3-prompts/d8-is401-drafts.md` on branch `docs/command-center-domains` covers these same draft files. Whichever thread runs D8 executes this plan.

## Files to touch
AI creates paste-ready drafts only; humans paste into FigJam (`hft5SECR1xbEoyaEczGHqt`) and export PNGs.
- `docs/figjam/drafts/TUE_DESIGN_PICK.md` (new — 3-direction scoring sheet + pick justification template)
- `docs/figjam/drafts/TUE_ARCH_DATAFLOW.md` (new — verified architecture + data-flow diagram specs and Mermaid/box text)
- `docs/figjam/drafts/WED_REVIEW_TABLE.md` (new — 5-page review table template with caught/uncaught error and heuristic prompts)
- `docs/figjam/drafts/WED_USER_TEST.md` (new — outside user test script, tester justification template, and 5-change tracker)

## Steps

### Tuesday (due Tue Dec 1, submit by 11:30 PM MT)
1. **Place existing before-work screenshots + sprint goal (Liam, now):** Drop `trello-sprint-backlog-2026-12-01-before.png` and `trello-sprint-tuesday-2026-12-01-before.png` from `/Users/parkermorris/Documents/Personal/INTEX.nosync/docs/screenshots/` onto FigJam Section C. Do not recreate them. Write the Tuesday `Sprint Goal:` (verify 8+ cards sized 1–8, 1 owner per card).
2. **Generate 3 AI designs × 3 screens + pick (Liam, by 2 PM):** Run the 9 prompts in `docs/design/UI_UX_INSPIRATION.md` §9 using the locked flag-color palette (navy `#0B3A7E`, blue `#0051BA`, green `#1B6B33`, lagoon `#0A8FC7`, yellow `#FCD116` accent only). Keep the 3 directions genuinely distinct. All 4 teammates score them on the §9.2 rubric. Fill `TUE_DESIGN_PICK.md` with evaluation stickies (≤25 words), `Final design choice`, and a 3–4 sentence justification citing WCAG 2.2 AA, <1 MB Android speed, Grade 5–7 clarity, and partner trust.
3. **Place ERD image (Spencer, by 6 PM):** Export the high-res ERD PNG from plan 09 (`docs/is402/SRCA_ERD.png`) and place it in the Tuesday `ERD` box. Use the exact same ERD for IS 402 (`401-08`).
4. **Build System Architecture Diagram (Parker, by 8 PM):** Draft from `TUE_ARCH_DATAFLOW.md` and draw one clean diagram to reuse verbatim in the IS 404 PDF (plan 12). Must show:
   - Browser → Route 53 (`srca.life`) → ALB (HTTPS, HTTP→HTTPS redirect) → Elastic Beanstalk Node 22 Express app (`ap-southeast-2` Sydney, custom VPC `10.20.0.0/16`, 2 AZs) → RDS PostgreSQL (single-AZ, app role `srca_app`, credentials via AWS Secrets Manager).
   - S3 presigned photo uploads (Postgres fallback when `S3_BUCKET` is unset).
   - SES email (log-only until `SES_FROM_EMAIL` / domain verification is configured).
   - AWS Bedrock AI (wired in code, `ai_enabled = FALSE` by default).
   - Leaflet + OpenStreetMap tile API for `/map`.
5. **Build Data-Flow Diagram (James, by 8 PM):** Draft from `TUE_ARCH_DATAFLOW.md` tracing:
   - Field PWA (`app/field-app/`) → IndexedDB outbox (`js/db.js`) → `POST /api/field/entries` (idempotent by `client_uuid`, `PUT` 409 conflicts) → `pending` → admin review queue (`/admin/review`) → `approved` → live public stats (`stats.js`) + Leaflet/OpenStreetMap map (`public_map_pins`, ~11 km rounding).
   - Photo presign → S3 upload (or DB fallback) → consent-gated publish / immediate 404 on withdrawal.
   - Public inquiry (`/get-involved`) → contact dedupe → Lite CRM + rules triage (`ai_enabled = FALSE`).
6. **Run Tuesday nightly PNG checklist (Liam, by 11:30 PM):** Complete the checklist below and upload to `intex.schuetzler.net`.

### Wednesday (due Wed Dec 2, submit by 11:30 PM MT)
7. **Capture Wednesday before-work screenshots (Spencer, Wed 9 AM — BEFORE any Wed work):** Screenshot the Trello Burndown Chart and Sprint "Wednesday" Backlog (8+ cards sized 1–8, 1 owner per card). Paste immediately into FigJam Section D and write the Wednesday `Sprint Goal:`.
8. **Capture deployed vertical slice evidence (Parker + Spencer + James, by Wed 2 PM):** Using plan 04's live run on `https://srca.life`, paste into Section D:
   - Live deployed URL (never `localhost`).
   - UI screenshot showing the submitted/approved record on the live site.
   - PostgreSQL database row screenshot showing the exact same persisted record (`field_entries` / `inquiries`), captured by a human via an approved read-only query.
9. **Complete 5-page review table (Liam + lane owners, Wed afternoon):** Draft in `WED_REVIEW_TABLE.md`, then paste into FigJam Section D for 5 key pages: Home (`/`), one Our Work pillar page (`/our-work/clean-water-shelter` or `/our-work/education`), Impact Map (`/map`), Get Involved form (`/get-involved`), and Field app (`/field`). Fill all 5 columns per row:
   - Desktop screenshot with working features **circled** and broken/unbuilt features **X'd**.
   - Mobile viewport screenshot (360–390 px).
   - Lighthouse Accessibility score (from plan 06; target ≥95, map floor ≥90).
   - Error handling audit (explicitly list what errors are caught vs. uncaught).
   - Heuristic evaluation notes (design principle broken, user impact, concrete fix).
10. **Run real outside user test (James + Liam, Wed 3–5 PM):** Test with at least 1 real outside person (booked Tue 5 PM; never a teammate, never invented). Record in `WED_USER_TEST.md` and FigJam: tester's real name, why they are a good source, and **5 specific, buildable changes**. Add all 5 changes to Thursday's sprint so they ship by **Thu noon**.
11. **Run Wednesday nightly PNG checklist (Liam, by 11:30 PM):** Complete the checklist below and upload to `intex.schuetzler.net`.

### Nightly PNG export checklist (Tue & Wed)
- Export selected section at **2x PNG** (`Export Selection > PNG > 2x`).
- Zoom to 100% and verify every label, sticky, diagram box, and screenshot is legible and uncropped.
- Confirm every required box for that day is filled (no empty placeholders or `TODO` tags).
- Submit on `intex.schuetzler.net` by **11:30 PM MT** (30-minute buffer before 11:59 PM cutoff).
- Refresh the portal submission page and confirm the uploaded PNG renders cleanly.

## Tests (evidence checks)
Before each export, a second teammate (not the exporter) verifies:
- **Tuesday check:** Both pre-work screenshots are visible; 9 distinct AI screens (3×3) + evaluation notes + pick justification; ERD matches `001`–`011`; architecture diagram matches IS 404 plan 12 and real `app/` code (no Multi-AZ claim, no AI-on claim); DFD traces `/api/field` → `pending` → `approved` → live stats/map.
- **Wednesday check:** Morning burndown + backlog screenshots pre-date Wed card moves; all 5 pages have circles and X's on desktop, mobile shots, real Lighthouse numbers, caught/uncaught error notes, and heuristic fixes; vertical slice URL is `https://srca.life/...` and UI + DB screenshots match the same record ID; tester is a real named person with 5 concrete changes.

## Acceptance criteria
- [ ] All 4 draft templates exist in `docs/figjam/drafts/` with zero invented SR&C facts.
- [ ] Tuesday FigJam PNG (2x) is legible, complete, and confirmed on `intex.schuetzler.net` by Tue 11:30 PM MT.
- [ ] Wednesday FigJam PNG (2x) is legible, complete, and confirmed on `intex.schuetzler.net` by Wed 11:30 PM MT.
- [ ] System architecture diagram matches IS 404 PDF (plan 12), and ERD matches IS 402 (plan 09).
- [ ] All 5 Wednesday user-test changes are logged on Thursday's Trello sprint to ship by Thu noon.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Tuesday drafts** · branch `plan10/s1-tue-drafts` · docs ~200 lines
- Goal: `TUE_DESIGN_PICK.md` and `TUE_ARCH_DATAFLOW.md`.
- Files: `docs/figjam/drafts/` (2 files)
- Tests: Every architecture fact cites a file; no Multi-AZ/AI-on claims.
- Done when: Paste-ready for tonight's board.

**Slice 2 — Wednesday drafts** · branch `plan10/s2-wed-drafts` · docs ~200 lines
- Goal: `WED_REVIEW_TABLE.md` and `WED_USER_TEST.md` templates.
- Files: `docs/figjam/drafts/` (2 files)
- Tests: Templates match the 5 required columns.
- Done when: Ready before Wednesday's test.

_Human steps (screenshots, FigJam paste, PNG export, submission) are not PRs and never go into git as fakes._

## Risks / conflicts
- **Never fake or backdate screenshots:** If a morning screenshot is missed, state so honestly rather than fabricating timestamps.
- **Blocked on deploy for Wed vertical slice:** If `srca.life` is not serving our app by Wed noon, escalate immediately — `localhost` loses `401-7` points.
- **Overclaiming in diagrams:** Do not draw Multi-AZ RDS, NAT Gateway, live SES sending, or Bedrock enabled unless actually live on AWS.
- **D8 overlap:** Coordinate with `docs/t3-prompts/d8-is401-drafts.md` so two threads do not edit `docs/figjam/drafts/` at once.

## Out of scope
- Monday FigJam items (already handled Monday night) and Thursday FigJam items (plan 11).
- Generating the ERD itself (plan 09), assembling the IS 404 PDF (plan 12), running Lighthouse scripts (plan 06), or building the vertical-slice scripts (plan 04).
- Editing app source code or running git/AWS commands from this plan.
