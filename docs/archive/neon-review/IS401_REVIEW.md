# IS 401 Review — Project Management & Design (Group 4-07)

**Reviewer:** Neon Sub-Agent (IS 401)  
**Timestamp:** Mon Nov 30, 2026 — ~10:00 PM MST  
**Scope:** IS 401 (20% of INTEX grade — Dr. Cutler): Scrum, design thinking, FigJam (Mon–Thu), daily PNGs, time-sensitive screenshots, Problem/Solution Matrix, Trello backlog/burndown/time-tracking, and PO/SM roles.  
**Sources Reviewed:** [`R1_is401.md`](../../rubric/R1_is401.md), [`INTEX_REQUIREMENTS_AND_RUBRIC.md`](../../rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md), [`WEBSITE_BRIEF_ARCHIVE.md`](../../context/WEBSITE_BRIEF_ARCHIVE.md), `docs/figjam/*`, [`FIGJAM_SNAPSHOT.md`](../grading/FIGJAM_SNAPSHOT.md), [`BOARD_LIVE_TEXT.md`](../grading/BOARD_LIVE_TEXT.md), [`FIGJAM_REVIEW_MON_NIGHT.md`](../grading/FIGJAM_REVIEW_MON_NIGHT.md), [`TRELLO_SNAPSHOT.md`](../grading/TRELLO_SNAPSHOT.md), [`SCORECARD.md`](../grading/SCORECARD.md), [`TONIGHT_PLAN.md`](../TONIGHT_PLAN.md), [`INTEX_WEEK_CHECKLIST.md`](../../INTEX_WEEK_CHECKLIST.md), [`COMMAND_CENTER.md`](../../COMMAND_CENTER.md), [`REQUIREMENTS_PROGRESS.md`](../../REQUIREMENTS_PROGRESS.md).

---

## 1. TL;DR & Estimated Score

- **Estimated IS 401 Score (Team-Proposed 100-pt Rubric in `R1_is401.md`):**
  - **Earned right now (Mon 10:00 PM, whole-week view):** **~31 / 100** (Monday written content + initial Trello setup are strong, but Monday's PNG/link submission is still unsubmitted, only 3 of 4 hand-drawn wireframes exist, and Tue–Thu account for ~60% of IS 401).
  - **Monday-only readiness right now:** **~62 / 100** *(drops sharply if 11:59 PM export is missed)* → **~94 / 100** as soon as teammates upload the missing hand-drawn wireframe(s) and Liam exports/submits the Monday PNG (Section A + Section B) + Figma/Trello links by **11:30 PM tonight**.
  - **Projected Final IS 401 Score (Thu 11:59 PM) if Top 10 actions are executed:** **92–96 / 100**.
- **What is already winning:** Monday's problem-first narrative is cohesive and grounded in Corey/Janis/Devin's real constraints (90% WASH & education, cheap Androids, ~17% grid power, church Starlink/hotspots, Facebook Messenger). Team Block is fixed to `4-07`, all 35 client wishlist rows are mapped in Matrix Cols 1–2, both pre-work Monday Trello screenshots (`backlog` + `burndown`) are captured and saved in `docs/screenshots/`, and a single Trello board spans all 4 classes (`401–404`) + `Client`.
- **Biggest immediate grading risks:**
  1. **Tonight (<2 hrs left):** Only **3 hand-drawn wireframes** (`IMG_2304–2306`, uploaded by Liam) are on the board (`FIGJAM_REVIEW_MON_NIGHT.md`), violating the "one per teammate" rule (`401-34`) and leaving Thursday's 5-row review table short. (`REQUIREMENTS_PROGRESS.md` prematurely marked `401-34` as `✅`.)
  2. **Tonight (<2 hrs left):** Monday PNG (`Section A + Section B`) + FigJam link + Trello link are **not yet submitted** (`401-43`–`401-45`). Missing this forfeits Monday credit.
  3. **Trello time-tracking & owner drift (`401-10`, `401-13`, `401-14`):** `TONIGHT_PLAN.md` pre-logged 7.5 h across 8 Product Backlog cards for Parker before Tuesday's screenshot; Liam/Spencer/James's live clock-in compliance is **not verifiable from repo**; AWS ownership shifted from Parker to Spencer at ~9 PM, so Trello card owners are now stale; and burndown capacity (`157` vs `176` vs `~184` after 4 deferred cards) is out of sync.
  4. **Tuesday design bottleneck (`401-48`–`401-52`):** The 3 AI UI design options (9 screens) are on hold until the logo is picked (Tue midday), and Neon's v1 mockups were rejected as generic. Any logo slip threatens Tuesday's 11:59 PM PNG.
  5. **Wednesday live vertical slice (`401-65`–`401-67`):** Requires a **deployed** URL (not `localhost`) writing to AWS RDS PostgreSQL with both UI and DB table screenshots — gated on Spencer standing up `srca.life` + RDS + Beanstalk.

---

## 2. Strategic Audit of Core IS 401 Areas

| Area | Current State | Key Gaps & Strategic Recommendations |
|---|---|---|
| **Mon–Thu FigJam Deliverables** | **Mon:** ~92% complete (all text, personas, 13-step journey, 4 pains, 5 Whys, MoSCoW, OKR, Trello box done; missing 1+ teammate wireframe & PNG export). **Tue–Thu:** Planned in `05_trello_wireframes_week.md`, not yet on board. | Get Parker/James/Spencer's paper sketches onto FigJam tonight before export. Tuesday: unlock 3 AI UI options by 1:00 PM even if logo is a clean wordmark/placeholder lockup; draw ERD (Spencer), System Architecture (Parker), and DFD (Parker/James) in sync with IS 402/404. Book Wednesday's real outside user tester on Tuesday. |
| **Daily PNGs** | 0 of 4 submitted (`Mon` due tonight 11:59 PM; `Tue–Thu` nightly 11:59 PM). | Liam (PO) must export **Section A (Matrix) + Section B** tonight and **Section A (Matrix Cols 1–5) + Section E** on Thursday (`Export Selection > PNG > Export`, 2x). Open every PNG before uploading to verify row 35 and sticky text are legible. Fix Trello so Liam (not James) owns Wednesday's PNG export (`401-03`, `401-71`). |
| **Time-Sensitive Screenshots** | 2 of 6 captured (`Mon Backlog`, `Mon Burndown` in `docs/screenshots/`). 4 irreversible before-work shots remain (`Tue Backlog`, `Wed Burndown`, `Wed Backlog`, `Thu Backlog`). | Spencer (SM) must enforce a hard morning lock: **zero card drags or clock-ins** until Liam/Spencer captures and pastes that morning's screenshot(s) into FigJam. Add short timestamp captions (e.g., `"Mon 1:15 PM, before work"`) so Dr. Cutler can verify timing at a glance. |
| **Problem/Solution Matrix (Cols 3–5 Thu)** | Cols 1–2 complete (35 rows, plain English, 6 rows polished Mon ~1:50 PM; 7 remaining rows queued for minor cleanup). Cols 3–5 are correctly blank on Monday and drafted in `01_problem_solution_matrix.md`. | **Where to change client requirements (and highlight Friday):** Use Col 4 = `No` + Col 5 rationale on **5 high-persuasion calls**: (1) **Row 21** Native app → installable offline PWA (cheap Androids, lost phones, <1 MB); (2) **Row 10** Full University grant-scoring engine → open-problems showcase + pre-filled inquiry path (protects 90% WASH/education core); (3) **Row 6** Impact Map → province/community pins only, never exact child-home GPS; (4) **Row 14** Custom mail server → managed AWS SES on `srca.life` (note: if SES SPF/DKIM/DMARC goes live on `srca.life`, Row 34 flips to `Yes`!); (5) **Row 18** Full visual/versioned CMS → lightweight structured editor (or honest deferral if cut). *Flag headcount discrepancy:* Brief says `~115 employees`, client deck says `110 local staff` — note both rather than silently picking one. |
| **Trello Backlog (All Classes)** | Single board (`xs9etxoz`) with 48+ cards covering `IS 401`, `IS 402`, `IS 403`, `IS 404`, and `Client`, all pointed 1–8 (`TRELLO_SNAPSHOT.md`). | Before Tuesday's before-work screenshot: (a) add the 4 deferred cards (`Live numbers`, `About/Accountability`, `DB roles/grants`, `Grader logins`); (b) update AWS card owners from Parker → Spencer to match `TONIGHT_PLAN.md`; (c) split the 8-pt offline form and Thursday's mixed Must/Cut cards so cut work returns cleanly to Product Backlog; (d) move `Export Wednesday's PNG` to Liam and `AI Disclosure` to Liam; (e) check `Personas` card owner. |
| **One Burndown for Whole Week** | Sprint `"INTEX"` created (Nov 30 – Dec 3, DoD = `Done`, single chart across all columns). Starting capacity was `157`, now `35 / 176` after 4 extra Monday cards (`COMMAND_CENTER.md`). | Never create per-day sprints. Spencer (SM) must update sprint capacity to `176` (and to `~184` once the 4 deferred cards are added Tuesday morning) so the ideal burn line stays accurate. Ensure Monday's remaining cards actually move to `Done` before Tuesday's burndown check. |
| **Time Tracking (1 Card at a Time)** | Parker logged 6.0 h (Mon 11–5) + 7.5 h pre-logged on 8 backlog cards (`TONIGHT_PLAN.md`). Teammates' live clock-in logs are **not verifiable from repo**. | **High audit risk:** Stop pre-logging hours on Product Backlog cards; clock in live on **one active card at a time** only when working on it. Do not backdate un-tracked time. Spencer (SM) should audit all 4 members' Trello logs every evening so Thursday's Individual Table (`401-87`) matches Trello 1:1. |
| **PO & SM Roles** | **PO:** Liam Tanaka (+ Dev). **SM:** Spencer Warren (+ Dev). Both listed on FigJam Team Block (`4-07`) and own dev cards. | Protect role boundaries: Liam (PO) owns backlog priority, accepting Done cards, and **all 4 nightly PNG exports** (fix Wed export card). Spencer (SM) owns daily standups, morning screenshot gates, burndown integrity, WIP/single-card clock-in enforcement, and cross-layer Q&A drills. Verify all 4 teammates have real dev commits + Trello hours so `401-05` is indisputable. |

---

## 3. Complete IS 401 Rubric Table (All 90 Items: `401-01` – `401-90`)

**Legend:** `✅` Verified done · `🟡` In progress / partial / needs verification · `⬜` Not started (future day) · `⚠️` At risk / overdue / conflict.

| ID | Status | Evidence | Risk |
|---|:---:|---|---|
| 401-01 | ✅ | Team 4-07 FigJam copied (`hft5SECR1xbEoyaEczGHqt`) per `FIGJAM_SNAPSHOT.md`. | Low — verify board is viewable without login wall before submitting link. |
| 401-02 | ✅ | Team 4-07 Trello copied (`xs9etxoz`) per `TRELLO_SNAPSHOT.md`. | Low — verify board visibility for Dr. Cutler in a private browser window. |
| 401-03 | 🟡 | Liam Tanaka listed as PO in FigJam Team Block (`FIGJAM_SNAPSHOT.md`). | Medium — Trello currently assigns Wed PNG export to James; reassign to Liam so PO owns all 4 PNGs. |
| 401-04 | ✅ | Spencer Warren listed as SM in FigJam Team Block (`FIGJAM_SNAPSHOT.md`). | Low — must actively enforce morning screenshot gates and clock-in hygiene Tue–Thu. |
| 401-05 | 🟡 | All 4 members own dev cards on Trello (`TRELLO_SNAPSHOT.md`). Live commits/hours for Liam, Spencer, James not verifiable from repo. | Medium — Dr. Cutler checks Trello + Thu Individual Table to prove PO and SM also coded. |
| 401-06 | 🟡 | Monday sprint active (`TRELLO_SNAPSHOT.md`); Tue–Thu planned (`INTEX_WEEK_CHECKLIST.md`). | Medium — requires distinct daily Sprint Backlogs, Sprint Goals, and nightly PNGs all 4 days. |
| 401-07 | 🟡 | Both Monday before-work shots captured (`docs/screenshots/trello_*_mon_2026-11-30.png`). | High — 4 more irreversible before-work screenshots remain (Tue/Wed/Thu mornings). |
| 401-08 | ⬜ | Cross-class overlap rule documented in `R1_is401.md`; no Tue/Thu submissions yet. | High — forgetting to submit ERD in both 401+402 or Architecture in both 401+404 costs points in both classes. |
| 401-09 | ✅ | Single Trello board has 48+ cards labeled `IS 401`, `IS 402`, `IS 403`, `IS 404`, `Client` (`TRELLO_SNAPSHOT.md`). | Low — add the 4 deferred cards (`SCORECARD.md`) at Tuesday planning so no requirement is missing. |
| 401-10 | 🟡 | Single sprint `"INTEX"` (Nov 30–Dec 3, DoD = `Done`) created; `COMMAND_CENTER.md` shows `35 / 176` pts. | High — capacity still needs raising from `157` → `176` (then `~184` Tue AM); Monday cards not all moved to Done. |
| 401-11 | ✅ | All 48 backlog/sprint cards have Scrum Poker points 1–8 (`TRELLO_SNAPSHOT.md`). | Low — ensure the 4 extra Monday cards and 4 deferred Tuesday cards are also pointed. |
| 401-12 | 🟡 | Monday has 11 cards (1–5 pts); Tue/Wed/Thu planned with 12–13 cards each (`TRELLO_SNAPSHOT.md`). | Medium — split 8-pt offline form and mixed Thursday cards before screenshots; keep every card 1–8 pts. |
| 401-13 | 🟡 | Monday cards have 1 owner each (`TRELLO_SNAPSHOT.md`). | Medium — AWS ownership moved Parker→Spencer at 9 PM; `Personas` owner unverified (`SCORECARD.md`). Sync Trello before Tue shot. |
| 401-14 | ⚠️ | Parker logged 6 h (Mon 11–5) + **pre-logged 7.5 h across 8 Product Backlog cards** (`TONIGHT_PLAN.md`). Other 3 members' clock-ins not verifiable from repo. | **High** — pre-logging or simultaneous timers violate strict "1 active card at a time" rule; Dr. Cutler audits live Trello logs. |
| 401-15 | ✅ | Team Block reads `Team Number: 4-07` + all 4 names/roles (`FIGJAM_SNAPSHOT.md`). | Low — double-check in tonight's exported PNG that `4-17` typo is gone. |
| 401-16 | ✅ | Matrix Col 1 has 35 rows covering full client wishlist (`BOARD_LIVE_TEXT.md`). | Low — verify all 35 rows are included in tonight's PNG selection. |
| 401-17 | ✅ | Matrix Col 2 states real problems for all 35 rows; 6 key rows polished (`SCORECARD.md`, `BOARD_LIVE_TEXT.md`). | Low — 7 minor "would/could" rows queued for cleanup before Thursday's second Matrix export (`SCORECARD.md`). |
| 401-18 | ✅ | Two named fictional personas on live board: `Sela Monlux (fictional)` and `Samuel Ini (fictional)` (`BOARD_LIVE_TEXT.md`). | Low — ensure team aligns on Q&A answer for picking an individual donor vs. World Vision (`SCORECARD.md`). |
| 401-19 | ✅ | Both personas have AI-generated adult portrait photos (`FIGJAM_SNAPSHOT.md`, `FIGJAM_REVIEW_MON_NIGHT.md`). | Low — must list AI-generated persona photos in Thursday's AI Disclosure Statement. |
| 401-20 | ✅ | `Demographics` filled for both; `About a 7th-grade education` added to Samuel (`BOARD_LIVE_TEXT.md`). | Low — verify readability in tonight's PNG. |
| 401-21 | ✅ | `Behaviors` filled for both (incl. church charging/Messenger for Samuel) (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-22 | ✅ | `Goals` filled for both; Sela's first goal fixed to WASH/school fees (`BOARD_LIVE_TEXT.md`, `SCORECARD.md`). | Low. |
| 401-23 | ✅ | `Frustrations` filled for both (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-24 | ✅ | `Pain Points` filled for both; Samuel's re-typing inconsistency fixed (`BOARD_LIVE_TEXT.md`, `SCORECARD.md`). | Low. |
| 401-25 | ✅ | `Quotes` filled for both (1 quote each) (`BOARD_LIVE_TEXT.md`). | Low — optional 2nd quote each noted as nice-to-have in `SCORECARD.md`. |
| 401-26 | ✅ | Written persona justification on live board (`[8415:310]` in `BOARD_LIVE_TEXT.md`). | Low — mentions WASH/education 90% funding and single pipeline. |
| 401-27 | ✅ | 13-step Journey Map for Samuel Ini (≥10 required) (`BOARD_LIVE_TEXT.md`). | Low — explicitly labeled "assumed from kickoff; to confirm with SR&C." |
| 401-28 | ✅ | `Task`, `Emotion`, and `Pain points` populated across all 13 rows; Step 2 moved outside Honiara (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-29 | ✅ | 4 ranked top pain point stickies on board; #4 90% wording fixed (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-30 | ✅ | Completed 5 Whys chain on Pain Point #1; Why 5 rewritten to avoid circularity (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-31 | ✅ | MoSCoW table covers IS 401–404 + client requirements; data minimization & AI docs added (`COMMAND_CENTER.md`, `BOARD_LIVE_TEXT.md`). | Low — verify teammate's rewritten MoSCoW didn't drop any `403-13`/`403-14` zip/URL requirement (`SCORECARD.md`). |
| 401-32 | ✅ | 7+ team-generated nice-to-have ideas in Could/Should (`BOARD_LIVE_TEXT.md`, `FIGJAM_REVIEW_MON_NIGHT.md`). | Low. |
| 401-33 | ✅ | Won't Have justification (Native iOS/Android apps) rewritten accurately (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-34 | ⚠️ | **Only 3 images (`IMG_2304–2306`)** uploaded by Liam (`FIGJAM_REVIEW_MON_NIGHT.md`, `COMMAND_CENTER.md` line 97). | **High (due tonight)** — rule requires **4 hand-drawn wireframes, 1 per teammate** (plus a 5th for Thu's 5-row table). Fix before PNG export! |
| 401-35 | ✅ | Crisp Objective on live board (`[10401:315]` in `BOARD_LIVE_TEXT.md`). | Low. |
| 401-36 | ✅ | Single measurable KR1 (100% offline entries sync, 10-entry test) (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-37 | ✅ | Distinct measurable KR2 (90%+ partner/donor inquiries replied within 5 business days) (`BOARD_LIVE_TEXT.md`). | Low — note `BOARD_LIVE_TEXT.md` uses reply-rate KR2 while `REQUIREMENTS_PROGRESS.md` says "Live-numbers KR"; both are valid, keep consistent in pitch. |
| 401-38 | ✅ | Written OKR justification linking KRs to 90% WASH/education & World Vision (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-39 | ✅ | Clickable Trello link (`https://trello.com/b/xs9etxoz/2026f-intex-4-07`) on FigJam (`BOARD_LIVE_TEXT.md`). | Low. |
| 401-40 | ✅ | Product Goal on FigJam and synced to Trello description with fixed 90% wording (`BOARD_LIVE_TEXT.md`, `SCORECARD.md`). | Low. |
| 401-41 | ✅ | Monday backlog screenshot placed on FigJam; copy saved at `docs/screenshots/trello_backlog_mon_2026-11-30.png`. | Low — optional timestamp caption helps graders confirm pre-work timing. |
| 401-42 | ✅ | Monday burndown screenshot placed on FigJam; copy saved at `docs/screenshots/trello_burndown_mon_2026-11-30.png`. | Low. |
| 401-43 | ⚠️ | **Not yet exported/submitted** (`FIGJAM_REVIEW_MON_NIGHT.md`, `COMMAND_CENTER.md`). | **Critical (due 11:59 PM tonight)** — must select **Section A (Matrix) + Section B** at 2x PNG and verify legibility. |
| 401-44 | ⚠️ | **Not yet submitted** on `intex.schuetzler.net` (`REQUIREMENTS_PROGRESS.md`). | **Critical (due 11:59 PM tonight)** — submit despite Slide 15 vs. Slide 25 conflict. |
| 401-45 | ⚠️ | **Not yet submitted** on `intex.schuetzler.net` (`REQUIREMENTS_PROGRESS.md`). | **Critical (due 11:59 PM tonight)** — verify board is public/accessible to faculty. |
| 401-46 | ⬜ | Drafted in `05_trello_wireframes_week.md`; not yet on Tue FigJam. | Low — add to Tue FigJam and Trello description Tuesday morning. |
| 401-47 | ⬜ | Due Tue morning **before** starting Tuesday's work. | **High** — irreversible if cards move first. Update AWS owners, add 4 deferred cards, and split big cards *before* screenshotting. |
| 401-48 | ⚠️ | **On hold** until logo is picked Tue midday (`COMMAND_CENTER.md`); Neon v1 mockups rejected as generic. | **High** — 3 screens + eval due Tue 11:59 PM; logo delay risks missing Tuesday PNG. |
| 401-49 | ⚠️ | **On hold** (same logo dependency as `401-48`). | **High** — assign James to generate Design 2 × 3 screens in parallel as soon as palette/direction locks. |
| 401-50 | ⚠️ | **On hold** (same logo dependency as `401-48`). | **High** — assign Spencer (or split with Parker) to generate Design 3 × 3 screens so Liam isn't bottlenecked. |
| 401-51 | ⬜ | Depends on `401-48`–`401-50`. | Medium — pick winner by Tue 6:00 PM so PNG export isn't rushed. |
| 401-52 | ⬜ | Depends on `401-51`. | Medium — tie justification to WCAG AA, <1 MB / slow 3G, Grade 5–7 clarity, and NGO trust. |
| 401-53 | ⬜ | Merged schema exists in `app/src/db/migrations/` (`FIGJAM_REVIEW_MON_NIGHT.md`); ERD not yet drawn on FigJam. | Medium — must match IS 402 ERD and be submitted in both 401 & 402 (`401-08`). |
| 401-54 | 🟡 | Sol drafted Mermaid architecture in `docs/archive/sol-plan/APP_STRUCTURE.md` (`FIGJAM_REVIEW_MON_NIGHT.md`); not yet on FigJam. | Medium — must reflect Spencer's actual AWS setup (`srca.life`, `ap-southeast-2`, no NAT, S3 presigned) and match IS 404 PDF. |
| 401-55 | 🟡 | Sol drafted Mermaid DFD in `docs/archive/sol-plan/APP_STRUCTURE.md`; not yet on FigJam. | Medium — must trace offline PWA sync → Review Queue → live public stats + AI triage. |
| 401-56 | ⬜ | Due Tue 11:59 PM (Liam, PO). | High — hard nightly deadline; export even if AWS hello-world is still finishing. |
| 401-57 | ⬜ | Due Wed morning **before** starting Wednesday's work. | **High** — irreversible time-sensitive screenshot. |
| 401-58 | ⬜ | Drafted in `05_trello_wireframes_week.md`; due Wed. | Low. |
| 401-59 | ⬜ | Due Wed morning **before** starting Wednesday's work (8+ cards, 1–8 pts, 1 owner). | **High** — irreversible time-sensitive screenshot. |
| 401-60 | ⬜ | 5 pages planned in `05_trello_wireframes_week.md`; due Wed 11:59 PM. | High — **trap:** must visibly **circle** working features and **X out** non-functional features on all 5 desktop shots. |
| 401-61 | ⬜ | Due Wed 11:59 PM. | Medium — capture at 360–390 px cheap-Android viewport matching the 5 desktop pages. |
| 401-62 | ⬜ | Due Wed 11:59 PM. | Medium — run real Chrome Lighthouse Accessibility audits on all 5 pages and log numeric scores. |
| 401-63 | ⬜ | Due Wed 11:59 PM. | Medium — document both caught AND uncaught errors candidly; faculty test bad input Thursday night. |
| 401-64 | ⬜ | Due Wed 11:59 PM. | Medium — include broken principle, user impact, and suggested fix for all 5 rows. |
| 401-65 | ⬜ | Depends on AWS deployment (`srca.life`, RDS, Beanstalk). | **High** — must be a **live deployed URL** (never `localhost`) by Wed 11:59 PM. |
| 401-66 | ⬜ | Depends on `401-65`. | High — show submitted/approved record clearly on the live deployed UI. |
| 401-67 | ⬜ | Depends on `401-65`. | High — show matching PostgreSQL/RDS table row (`psql`/pgAdmin) proving persistence. |
| 401-68 | ⬜ | No tester booked yet (`COMMAND_CENTER.md`). | Medium — book a real non-team outside tester on Tuesday so Wed session doesn't slip. |
| 401-69 | ⬜ | Template in `05_trello_wireframes_week.md`; due Wed. | Low — tie tester profile to SR&C personas (non-tech phone user or first-time donor/partner). |
| 401-70 | ⬜ | Due Wed 11:59 PM. | High — list 5 concrete, buildable changes and **actually ship them Thursday** (faculty check). |
| 401-71 | ⬜ | Due Wed 11:59 PM. | High — reassign Trello card from James → **Liam (PO)** so PO submits. |
| 401-72 | ⬜ | Drafted in `01_problem_solution_matrix.md`; due Thu 11:59 PM. | High — must reflect **exact built reality** Thursday evening; faculty cross-check against live site overnight. |
| 401-73 | ⬜ | Drafted in `01_problem_solution_matrix.md`; due Thu 11:59 PM. | Medium — ensure `Yes`/`No` tags accurately reflect cuts (e.g., University Board, PWA, CMS, SES). |
| 401-74 | ⬜ | Drafted in `01_problem_solution_matrix.md`; due Thu 11:59 PM. | Medium — persuasive SR&C-grounded rationale for every row (especially `No` rows) feeds Friday Q&A. |
| 401-75 | ⬜ | Drafted in `05_trello_wireframes_week.md`; due Thu. | Low. |
| 401-76 | ⬜ | Due Thu morning **before** starting Thursday's work (8+ cards, 1–8 pts, 1 owner). | **High** — irreversible time-sensitive screenshot. |
| 401-77 | ⬜ | Depends on Monday wireframes (`401-34`). | High — needs **5** original wireframes (currently only 3 on board!). |
| 401-78 | ⬜ | Due Thu 11:59 PM. | Medium — pair 5 final live-site screenshots side-by-side with the 5 Monday wireframes. |
| 401-79 | ⬜ | Scaffolding in `05_trello_wireframes_week.md`; due Thu. | Medium — must trace honestly back to Monday's MoSCoW table (no contradictions). |
| 401-80 | ⬜ | Scaffolding in `05_trello_wireframes_week.md`; due Thu. | Medium — log real mid-week additions (e.g., Wednesday user-feedback fixes), not items already in Monday Must Have. |
| 401-81 | ⬜ | Drafted in `05_trello_wireframes_week.md`; due Thu. | Low — prioritize Phase 2 (Pijin toggle, University Board, live SR&C field test). |
| 401-82 | ⬜ | Template in `05_trello_wireframes_week.md`; due Thu. | High — must candidly cover **built / not built / known issues**; hiding bugs hurts credibility overnight. |
| 401-83 | 🟡 | Airplane-mode demo plan drafted in `05_trello_wireframes_week.md` and `BIG_PICTURE_DIRECTION.md`; not yet on Thu FigJam. | Low — transfer to Thu FigJam and rehearse. |
| 401-84 | ⬜ | Due Thu 11:59 PM (2 stickies × 4 teammates = 8 total). | Low — schedule 15-min team retro Thu 8:00 PM so no one forgets. |
| 401-85 | ⬜ | Due Thu 11:59 PM (2 stickies × 4 teammates = 8 total). | Low — include specific process/scope improvements, not generic fluff. |
| 401-86 | ⬜ | Guide in `05_trello_wireframes_week.md`; due Thu 11:59 PM. | High — **private to Dr. Cutler (not shown to judges)**; marketing spin loses points, candid reflection earns full credit. |
| 401-87 | ⬜ | Due Thu 11:59 PM (4 rows). | High — logged hours must match live Trello time tracking; enforce single-card clock-ins all week. |
| 401-88 | ⬜ | Due Thu 11:59 PM (4 rows). | Low — list 3 concrete technical/product deliverables per person (including dev work for PO & SM). |
| 401-89 | ⬜ | Due Thu 11:59 PM (4 rows). | Low — document a real blocker and resolution per person. |
| 401-90 | ⬜ | Due Thu 11:59 PM (target 9:00 PM). | **Critical** — must export **BOTH Section A (Matrix Cols 1–5) AND Section E** at 2x PNG and verify legibility. |

---

## 4. Every Time-Sensitive Screenshot (When to Take Each One)

> **SM Hard Gate (Spencer):** No teammate may drag a card or clock in on a new sprint day until that morning's screenshot(s) are captured, checked for legibility, and pasted into FigJam.

| # | Screenshot | Status | Exact Moment to Take It | Required Contents & Traps | Owner |
|---|---|---:|---|---|---|
| 1 | **Monday Trello Backlog** (`401-41`) | ✅ Done | **After** Monday sprint planning and **before** starting Monday's work. *(Captured Mon 1:15 PM; copy in `docs/screenshots/trello_backlog_mon_2026-11-30.png`.)* | Product Backlog + Sprint Monday Backlog, Scrum Poker points on every card, 1 owner per sprint card. | Liam |
| 2 | **Monday Trello Burndown Chart** (`401-42`) | ✅ Done | **After** Monday sprint planning and **before** finishing Monday's work. *(Captured Mon 1:15 PM; copy in `docs/screenshots/trello_burndown_mon_2026-11-30.png`.)* | Single week-long sprint (`INTEX`, Nov 30–Dec 3) covering all columns/classes. | Spencer / Liam |
| 3 | **Tuesday Sprint Backlog** (`401-47`) | ⬜ Pending | **Tue Dec 1 morning — AFTER Tuesday sprint planning and BEFORE starting any Tuesday work** (before dragging any Tue card to In Progress). | **8+ cards** sized **1–8 pts**, **exactly 1 owner** per card (with updated AWS owners + 4 deferred cards added + split cards). | Liam & Spencer |
| 4 | **Wednesday Burndown Chart** (`401-57`) | ⬜ Pending | **Wed Dec 2 morning — BEFORE starting any Wednesday work** (shows Tue end-of-day burn progress). | Same single week-long burndown chart (`INTEX`), showing real progress from Mon–Tue Done cards. | Spencer / Liam |
| 5 | **Wednesday Sprint Backlog** (`401-59`) | ⬜ Pending | **Wed Dec 2 morning — AFTER Wednesday sprint planning and BEFORE starting any Wednesday work.** | **8+ cards** sized **1–8 pts**, **exactly 1 owner** per card. | Liam & Spencer |
| 6 | **Wednesday Working Page Demo (UI + DB Table)** (`401-66`, `401-67`) | ⬜ Pending | **Wed Dec 2 afternoon/evening — IMMEDIATELY after verifying a live write on deployed `https://srca.life/...`** (before Wed 11:59 PM PNG export). | **Pair of matching screenshots:** (a) deployed UI showing the created/approved entry, AND (b) AWS RDS PostgreSQL query/table showing that exact persisted row/timestamp. Never `localhost`. | Parker & Spencer |
| 7 | **Wednesday 5-Page Review (Desktop Annotated + Mobile)** (`401-60`, `401-61`) | ⬜ Pending | **Wed Dec 2 evening — AFTER the 5 core pages are live/testable and BEFORE Wed 11:59 PM PNG export.** | 5 desktop screenshots with **working features circled** and **non-functional features X'd out** + 5 matching mobile-viewport screenshots + Lighthouse a11y scores. | Liam & James |
| 8 | **Thursday Sprint Backlog** (`401-76`) | ⬜ Pending | **Thu Dec 3 morning — AFTER Thursday sprint planning and BEFORE starting any Thursday work.** | **8+ cards** sized **1–8 pts**, **exactly 1 owner** per card. | Liam & Spencer |
| 9 | **Thursday Final 5 Screens** (`401-78`) | ⬜ Pending | **Thu Dec 3 evening — AFTER final bug fixes (target 6:00 PM) and BEFORE Thu 9:00 PM PNG export.** | 5 final live-site screens matching the 5 Monday hand-drawn wireframes side-by-side. | Liam |

---

## 5. Top 10 Actions (Ranked by Points + Persuasion per Hour)

| Rank | Action | Owner | Deadline (MST) | Why It Matters (Rubric IDs) |
|---:|---|---|---|---|
| **1** | **Upload missing hand-drawn wireframes:** Parker, James, and Spencer each sketch 1 screen on pen & paper (plus a 5th for Impact Map), write their name on the page, photograph it, and place it on Monday FigJam (label Liam's existing 3). | **Parker, James, Spencer** *(James collects)* | **Mon Nov 30, 11:00 PM** *(before export)* | Fixes tonight's #1 confirmed grading risk (`401-34`: 1 per teammate) and supplies all 5 rows for Thursday's Wireframe-vs-Final table (`401-77`). |
| **2** | **Export Monday PNG (Section A + Section B) & submit PNG + FigJam link + Trello link:** Select BOTH Problem/Solution Matrix (Cols 1–2) and Monday section → Export Selection PNG (2x) → verify row 35 & stickies are legible → verify both links open in a private window → upload all 3 on `intex.schuetzler.net`. | **Liam (PO)** | **Mon Nov 30, 11:30 PM** *(hard cutoff 11:59 PM)* | Protects all Monday IS 401 credit (`401-43`, `401-44`, `401-45`) and resolves Slide 15 vs. Slide 25 conflict. |
| **3** | **Fix Trello hygiene, owners, burndown capacity & clock-in discipline BEFORE Tuesday's screenshot:** (a) Raise burndown capacity to `176` (then `~184` after adding the 4 deferred cards); (b) update AWS card owners Parker → Spencer; (c) reassign `Export Wednesday's PNG` to Liam and `AI Disclosure` to Liam; (d) split 8-pt offline form & mixed Thu cards; (e) stop pre-logging hours on backlog cards and audit all 4 members' single-card clock-ins. | **Spencer (SM)** *(with Liam)* | **Tue Dec 1, 9:00 AM** *(strictly before Tue work)* | Protects 15-pt Agile/Trello criterion (`401-03`, `401-10`, `401-12`, `401-13`, `401-14`, `401-71`). |
| **4** | **Capture Tuesday "Before-Work" Sprint Backlog screenshot + Sprint Goal** immediately after Action #3 and before anyone moves a Tuesday card. | **Liam (PO) & Spencer (SM)** | **Tue Dec 1, 9:15 AM** | Irreversible screenshot gate (`401-46`, `401-47`). |
| **5** | **Unblock & parallelize Tuesday's 3 AI UI Design Options (9 screens):** Cap the logo decision at Tue 12:00 PM (use clean text/draft mark if needed) and split Designs 1/2/3 across Liam, James, and Spencer so evaluation + winner + justification finish by 6:00 PM. | **Liam (lead), James, Spencer** | **Tue Dec 1, 6:00 PM** *(PNG due 11:59 PM)* | Closes the #1 Tuesday bottleneck (`401-48`–`401-52`, `401-56`). |
| **6** | **Draw Tuesday's 3 Diagrams (ERD, System Architecture, Data Flow) on FigJam & enforce cross-class overlap:** Sync ERD with Spencer's IS 402 workbook/SQL and Architecture with Spencer's live AWS (`srca.life`, Sydney `ap-southeast-2`, no NAT, S3 presigned) for IS 404; export Tuesday PNG by 11:30 PM. | **Spencer (ERD), Parker (Arch/DFD), James (DFD), Liam (PNG)** | **Tue Dec 1, 11:30 PM** | 12-pt Tuesday criterion + verbal cross-class overlap rule (`401-08`, `401-53`–`401-56`). |
| **7** | **Book Wednesday's real outside user tester on Tuesday** (non-tech friend/roommate or BYU business/nonprofit peer who hasn't seen the app) and run the session Wed ~5:00 PM to log 5 concrete, buildable fixes for Thursday. | **Liam (book Tue), James (run Wed)** | **Book: Tue 5:00 PM · Run: Wed 6:00 PM** | Prevents fabricated/generic feedback (`401-68`–`401-70`) and ensures Thursday has real fixes to ship. |
| **8** | **Capture Wednesday Morning Screenshots (Burndown FIRST, then Sprint Backlog) + Deliver Deployed Vertical Slice Proof:** Enforce Wed AM lock, then capture live `https://srca.life/...` URL + UI screenshot + matching RDS PostgreSQL row screenshot + 5-page review (with circles & X's, mobile shots, Lighthouse a11y) + Wed PNG. | **Spencer (AM shots + DB), Parker (URL), Liam (5-page + PNG)** | **AM shots: Wed 9:00 AM · Slice & PNG: Wed 11:30 PM** | 20 pts combined across Wednesday criteria (`401-57`–`401-67`, `401-71`). |
| **9** | **Capture Thursday Morning Screenshot + Complete Problem/Solution Matrix Cols 3–5 Honestly:** Take Thu Backlog shot before work; update Matrix Cols 3–5 to match **actual shipped code** (cleaning up the 7 minor Col 2 phrasing items, flagging the ~115 vs. 110 headcount note, and highlighting our 5 strategic `No` scope calls for judges). | **Spencer (AM shot), Liam (Matrix Cols 3–5)** | **AM shot: Thu 9:00 AM · Matrix: Thu 7:00 PM** | 12-pt Matrix criterion (`401-72`–`401-74`, `401-76`) + Friday pitch backbone. |
| **10** | **Run Thursday 8:00 PM Team Retro & Export Final Thursday PNG (Section A + Section E) by 9:00 PM:** Complete 5-row Wireframe-vs-Final + Scope Cuts/Additions, Future Plans + candid Client Handoff Note, Stand-Out Plan, 16 Retro stickies (8+8), private **Honest Self-Evaluation** (no hype!), and 4-row Individual Table matching Trello hours; export Section A (Cols 1–5) + Section E at 2x PNG. | **All 4 teammates; Liam exports** | **Thu Dec 3, 9:00 PM** *(hard cutoff 11:59 PM)* | 19 pts combined across final Thursday criteria (`401-77`–`401-90`). |
