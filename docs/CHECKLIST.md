# INTEX Fall 2026 — Exhaustive Requirements Checklist

Team **4-07** · Client **Solomon Rise & Care Association (SRCA)** · Aiming for #1 of 43.

**Status as of Mon Nov 30, 11:45 PM MT (America/Denver)**, from `RUBRIC_MAP.md` evidence, plus a pass over the official brief and the local app files named in Evidence. Overnight AWS and code work started after this snapshot may not be reflected here.

## How to use this list

- Checkboxes follow GitHub style: `- [x]` means **done**; `- [ ]` means **partial** or **missing**. Partial items stay unchecked until they are fully done.
- Each line is one atomic, testable item, with a deadline, a status, and an evidence path (paths are relative to `~/Documents/Personal/INTEX` unless noted).
- **(verify)** means the source is ambiguous, the evidence was not independently confirmed, or the item comes from the official FigJam template, a verbal kickoff note, or the team's rubric rather than the public brief.
- The official public brief has **no per-item point values**. Each of IS 401, IS 402, IS 403, IS 404, and Presentation is 20% of the grade (kickoff deck).
- Faculty test the live site overnight Thursday. Anything marked done only in local code still has to work at the submitted HTTPS URL.
- This list does not invent requirements. Daily FigJam *content* is taken from the official 2026F FigJam template, transcribed in `docs/FIGJAM_BOARD_GUIDE.md`, because the public page only says to complete that day's section.

**Sources:** [official brief](https://intex.schuetzler.net/projects/intex-f26) (re-fetched and checked against `/workspace/intex/web/intex-f26.md`), kickoff deck text, `RUBRIC_MAP.md`, `GAME_PLAN.md`, `CONTEXT_BRIEF.md`, and the FigJam template transcription.

## Counts

**Total: 289** · Done: 30 · Partial: 169 · Missing: 90

| Section | Total | Done | Partial | Missing |
|---|---:|---:|---:|---:|
| Submissions and hard deadlines | 16 | 0 | 7 | 9 |
| IS 401 — Process and Trello (all week) | 12 | 4 | 8 | 0 |
| IS 401 — Monday FigJam content | 12 | 9 | 3 | 0 |
| IS 401 — Tuesday FigJam content | 6 | 0 | 3 | 3 |
| IS 401 — Wednesday FigJam content | 13 | 0 | 0 | 13 |
| IS 401 — Thursday FigJam content | 13 | 0 | 0 | 13 |
| IS 402 — Database | 17 | 1 | 15 | 1 |
| IS 403 — Class programming minimums | 7 | 1 | 6 | 0 |
| Branding and logo | 10 | 0 | 9 | 1 |
| Public site | 30 | 0 | 25 | 5 |
| Inquiry form fields | 14 | 9 | 2 | 3 |
| Admin site, CRM, CMS, and consent | 23 | 0 | 22 | 1 |
| Solomon Islands design and field app | 18 | 0 | 16 | 2 |
| Field-entry data fields | 11 | 0 | 11 | 0 |
| AI-assisted features | 13 | 0 | 6 | 7 |
| Security, privacy, accessibility, email, backups, and product handoff | 25 | 0 | 10 | 15 |
| IS 404 — Infrastructure | 12 | 3 | 4 | 5 |
| IS 404 — PDF deliverable | 17 | 0 | 10 | 7 |
| Presentation | 12 | 0 | 8 | 4 |
| AI disclosure, collaboration, and peer evaluations | 6 | 1 | 4 | 1 |
| Service project (separate from the INTEX grade) | 2 | 2 | 0 | 0 |

## At-risk unchecked items

These five unchecked items (or tightly related clusters) are the ones most likely to cost the team the top place if they slip:

1. **Deploy `https://srca.life` on Beanstalk with RDS, Secrets Manager, and HTTPS** — this is the gate for the IS 404 PDF, the Wednesday vertical slice, Thursday faculty testing, and the Friday live demo.
2. **Merge PR #1 (`feature/app-scaffold` → `main`)** after a live smoke test — IS 404 requires a merged feature-to-main pull request, and `main` still has only the initial commit.
3. **Monday submission confirmation** — tonight's FigJam PNG plus the Figma and Trello links were due Mon Nov 30, 11:59 PM MT; confirm Liam submitted them on the portal.
4. **Correct the IS 404 handoff draft** — it claims Secrets Manager, encrypted MFA, a tested restore, and a merged PR, none of which were true at the snapshot. Judges will check.
5. **University project board, 30-inquiry AI accuracy test, and the 10-entry airplane-mode field test on a real Android phone** — these are official wishlist / acceptance tests that are still missing, and they are central to the Friday demo.

## Submissions and hard deadlines

16 items · 0 done · 7 partial · 9 missing

- [ ] **01.** Submit Monday's IS 401 FigJam section as a PNG (select the whole section, Export Selection > PNG), including the problem/solution matrix.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: docs/figjam/*; Mon PNG assigned to Liam — confirm the INTEX portal shows it submitted

- [ ] **02.** Submit the team's FigJam / Figma board link on the INTEX site.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: Board URL in docs/FIGJAM_BOARD_GUIDE.md; confirm portal submission (Liam)

- [ ] **03.** Submit the team's Trello board link on the INTEX site.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: docs/COMMAND_CENTER.md; confirm portal submission (Liam)

- [ ] **04.** Submit Tuesday's IS 401 FigJam section as a PNG.  
  Deadline: Tue Dec 1, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **05.** Submit Wednesday's IS 401 FigJam section as a PNG.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **06.** Submit Thursday's IS 401 FigJam section as a PNG, including the completed problem/solution matrix (all columns).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **07.** Submit the URL to the finished website (custom DNS, HTTPS).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: srca.life does not answer yet (CONTEXT_BRIEF / RUBRIC_MAP)

- [ ] **08.** Submit the IS 402 Excel normalization workbook.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/IS402_Team4-07_Normalization.xlsx — untracked in git; not yet turned in

- [ ] **09.** Turn in the ERD (fields, types, relationships, cardinality, optionality). Upload slot for ERD/SQL is unclear — ask in #intex. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/SRCA_ERD.dbml (text only, untracked); upload location (verify)

- [ ] **10.** Turn in the PostgreSQL SQL script that creates and populates the database. Upload slot is unclear — ask in #intex. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/srca_init.sql (untracked); upload location (verify)

- [ ] **11.** Submit the IS 403 zipped project code (from main; exclude node_modules and local DB data).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **12.** Submit the IS 404 infrastructure handoff PDF (all required parts listed in the IS 404 PDF section).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md exists but is a draft and overclaims

- [ ] **13.** Submit the AI disclosure statement explaining what the team used AI for and what the team did themselves.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/AI_DISCLOSURE_DRAFT.md

- [ ] **14.** Recheck the presentation room and time on the official schedule page Friday morning (faculty may change it).  
  Deadline: Fri Dec 4, morning MT. Status: **missing**. Evidence: https://intex.schuetzler.net/projects/intex-f26 — currently Fri Dec 4, 3:00–3:45 PM MT, TNRB 1216, team 4-07

- [ ] **15.** Present to the judges at the assigned slot: 20 minutes presentation and tech demo, then 5 minutes Q&A, 5 minutes deliberation in the hall, 5–10 minutes feedback.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **missing**. Evidence: Official schedule page; kickoff deck slide 21

- [ ] **16.** Each teammate submits a peer evaluation.  
  Deadline: Fri Dec 4, 11:59 PM MT. Status: **missing**. Evidence: —

## IS 401 — Process and Trello (all week)

12 items · 4 done · 8 partial · 0 missing

- [ ] **01.** Work in daily sprints for the whole week.  
  Deadline: All week (nightly / ongoing). Status: **partial**. Evidence: docs/COMMAND_CENTER.md (48 cards, burndown 35/176)

- [x] **02.** Name one Product Owner for the whole week who is also a developer.  
  Deadline: Mon Nov 30 (kickoff / getting started). Status: **done**. Evidence: Liam Tanaka — docs/FIGJAM_BOARD_GUIDE.md, CONTEXT_BRIEF.md

- [x] **03.** Name one Scrum Master for the whole week who is also a developer.  
  Deadline: Mon Nov 30 (kickoff / getting started). Status: **done**. Evidence: Spencer Warren — docs/FIGJAM_BOARD_GUIDE.md, CONTEXT_BRIEF.md

- [x] **04.** Copy the official 2026F INTEX FigJam template.  
  Deadline: Mon Nov 30 (kickoff / getting started). Status: **done**. Evidence: docs/FIGJAM_BOARD_GUIDE.md (board hft5SECR1xbEoyaEczGHqt)

- [x] **05.** Copy the official 2026F INTEX Trello template.  
  Deadline: Mon Nov 30 (kickoff / getting started). Status: **done**. Evidence: docs/figjam/05_trello_wireframes_week.md; docs/COMMAND_CENTER.md

- [ ] **06.** Read the whole FigJam board carefully. Some screenshots must be taken at a specific moment (before a sprint's work begins) and cannot be recreated later.  
  Deadline: Mon Nov 30 (kickoff / getting started). Status: **partial**. Evidence: docs/FIGJAM_BOARD_GUIDE.md transcribes the board; confirm every teammate read it

- [ ] **07.** Keep one Trello backlog that holds all the work for the whole week, in every class, not just IS 401.  
  Deadline: All week (nightly / ongoing). Status: **partial**. Evidence: docs/COMMAND_CENTER.md

- [ ] **08.** Keep one burndown chart for the whole week that covers every card on the board, in every column (Product Backlog, Sprint Backlog, In Progress, Done, or Accepted).  
  Deadline: All week (nightly / ongoing). Status: **partial**. Evidence: docs/COMMAND_CENTER.md (burndown 35/176)

- [ ] **09.** Whenever anyone is working on INTEX, they are clocked in on the Trello card for the task they are doing right now, and only that one.  
  Deadline: All week (nightly / ongoing). Status: **partial**. Evidence: docs/COMMAND_CENTER.md; habit is ongoing

- [ ] **10.** Monday: after sprint planning and before starting Monday's work, screenshot the Product and Sprint Backlog. Every card has Scrum Poker points; each Sprint Backlog card has exactly one teammate assigned.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: docs/figjam/05_trello_wireframes_week.md — cannot be recreated; confirm the screenshot is on the board

- [ ] **11.** Monday: after sprint planning and before finishing Monday's work, screenshot the burndown chart.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: docs/figjam/05_trello_wireframes_week.md — confirm the screenshot is on the board

- [ ] **12.** Fix the Team Number sticky on the FigJam board from 4-17 to 4-07 before exporting Monday's PNG. (verify)  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: docs/FIGJAM_BOARD_GUIDE.md and GAME_PLAN.md flag this; confirm it was fixed

## IS 401 — Monday FigJam content

12 items · 9 done · 3 partial · 0 missing

- [ ] **01.** Start the problem/solution matrix: for each feature the client requested, write the feature and the problem he is actually trying to solve (Monday columns 1–2). Finish columns 3–5 on Thursday.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: docs/figjam/01_problem_solution_matrix.md — Monday columns exist; Thursday columns 3–5 are still empty

- [ ] **02.** Include the problem/solution matrix in Monday's PNG export.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: Required by the official page and FigJam template; confirm the exported PNG includes it

- [x] **03.** Create two realistic personas for the most important target users. Each has a name, an AI-generated photo, and stickies for Demographics, Behaviors, Goals, Frustrations, Pain Points, and Quotes.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/02_personas.md (RUBRIC_MAP 401-3)

- [x] **04.** Write a justification of why these two are the most important personas.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/02_personas.md

- [x] **05.** For one persona, map the journey start to finish with at least 10 steps. Table columns: Task, Emotion, Pain points.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/03_journey_map_5whys.md (RUBRIC_MAP 401-3)

- [x] **06.** Capture the top four pain points (four stickies).  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/03_journey_map_5whys.md

- [x] **07.** Deep-dive the number-one pain point with 5 Whys or a MECE cause tree.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/03_journey_map_5whys.md

- [x] **08.** Attach a MoSCoW table covering all INTEX requirements plus five or more nice-to-have ideas (Must / Should / Could / Won't).  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/04_moscow_okr.md (RUBRIC_MAP 401-4)

- [x] **09.** Write an explanation of one Won't Have feature.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/04_moscow_okr.md

- [x] **10.** Each teammate hand-draws their idea of the website on pen and paper and uploads the pictures to FigJam (four drawings).  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/05_trello_wireframes_week.md (RUBRIC_MAP 401-4)

- [x] **11.** Write one meaningful Objective with two different Key Results, plus a justification of why these are the most important metrics to track.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **done**. Evidence: docs/figjam/04_moscow_okr.md

- [ ] **12.** Put the Trello link and the Product Goal on the Monday FigJam section.  
  Deadline: Mon Nov 30, 11:59 PM MT. Status: **partial**. Evidence: docs/figjam/05_trello_wireframes_week.md — confirm both are on the board export

## IS 401 — Tuesday FigJam content

6 items · 0 done · 3 partial · 3 missing

- [ ] **01.** Before starting Tuesday's work, screenshot the Sprint Tuesday backlog: sprint goal, 8+ cards sized 1–8, exactly one owner per card. This screenshot cannot be recreated later.  
  Deadline: Tue Dec 1, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **02.** Produce three distinct AI-generated UI designs, each showing three screens, plus evaluation comments for each design.  
  Deadline: Tue Dec 1, 11:59 PM MT. Status: **partial**. Evidence: docs/design/ and docs/design/mockup-bf/ exist; not confirmed on the Tuesday FigJam section (RUBRIC_MAP 401-5)

- [ ] **03.** Record the final design choice (Design 1, 2, or 3) and a short justification paragraph.  
  Deadline: Tue Dec 1, 11:59 PM MT. Status: **partial**. Evidence: docs/design/ — confirm the pick and justification are on FigJam

- [ ] **04.** Add an ERD diagram to the Tuesday FigJam section.  
  Deadline: Tue Dec 1, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/SRCA_ERD.dbml is text only; RUBRIC_MAP 401-5 / 402-4: render to an image and place on FigJam

- [ ] **05.** Add a system architecture diagram to the Tuesday FigJam section.  
  Deadline: Tue Dec 1, 11:59 PM MT. Status: **missing**. Evidence: docs/design/ — not yet on FigJam (RUBRIC_MAP 401-5)

- [ ] **06.** Add a data-flow diagram to the Tuesday FigJam section.  
  Deadline: Tue Dec 1, 11:59 PM MT. Status: **missing**. Evidence: docs/design/ — not yet on FigJam (RUBRIC_MAP 401-5)

## IS 401 — Wednesday FigJam content

13 items · 0 done · 0 partial · 13 missing

- [ ] **01.** Before starting Wednesday's work, screenshot the burndown chart. This screenshot cannot be recreated later.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **02.** Before starting Wednesday's work, screenshot the Sprint Wednesday backlog: sprint goal, 8+ cards sized 1–8, exactly one owner per card.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **03.** Fill a page-review table for the five most important pages.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: — (RUBRIC_MAP 401-6)

- [ ] **04.** For each of those five pages, include a desktop screenshot with fully functional features circled and non-functional features marked with an X.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **05.** For each of those five pages, include a mobile screenshot.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **06.** For each of those five pages, record the Lighthouse Accessibility score.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **07.** For each of those five pages, note error handling: what is caught and what is not.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **08.** For each of those five pages, write heuristic-evaluation notes (design principles broken, impact, suggested fixes).  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **09.** Show one deployed page that persists data in the database.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: srca.life is not live (RUBRIC_MAP 401-7)

- [ ] **10.** Put the live URL of that working page on the Wednesday FigJam section.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **11.** Include a screenshot of the page UI and a screenshot of the database table showing the updated field.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **12.** Record real-user testing feedback: the person's name and a justification of why they were a good source.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: — (RUBRIC_MAP 401-6)

- [ ] **13.** List five specific changes planned based on that real-user feedback.  
  Deadline: Wed Dec 2, 11:59 PM MT. Status: **missing**. Evidence: —

## IS 401 — Thursday FigJam content

13 items · 0 done · 0 partial · 13 missing

- [ ] **01.** Before starting Thursday's work, screenshot the Sprint Thursday backlog: sprint goal, 8+ cards sized 1–8, exactly one owner per card.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **02.** Finish the problem/solution matrix columns 3–5: the feature you built, whether it is the same as what the client requested, and why your selected feature is the best solution.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: docs/figjam/01_problem_solution_matrix.md (columns 1–2 only) — RUBRIC_MAP 401-2

- [ ] **03.** Include the completed matrix in Thursday's PNG export.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **04.** Fill a review table (five rows): original wireframe drawing versus the final screen.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: — (RUBRIC_MAP 401-8)

- [ ] **05.** Document scope cuts: what you originally planned in MoSCoW that did not ship, and why.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **06.** Document scope additions: what you did not originally plan in MoSCoW but ended up with, and why.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **07.** Write future plans: if you had one more INTEX week, what you would build and why.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **08.** Write a handoff note to the client on the board: what is built, what is not, and known issues.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **09.** Write a plan for making the Friday presentation stand out.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **10.** Retrospective shoutouts: everyone writes two sticky notes (eight total).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: — (RUBRIC_MAP 401-9)

- [ ] **11.** Retrospective improvements: everyone writes two sticky notes on what the team could have done better (eight total).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **12.** As a team, write an honest self-evaluation paragraph on how well the solution actually solves the customer problem. This is not shown to judges and is about accurate reflection, not persuasion.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **13.** Fill the individual table for all four teammates: name, total hours this week, top three contributions, and one blocker and how it was resolved.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

## IS 402 — Database

17 items · 1 done · 15 partial · 1 missing

- [ ] **01.** Determine, from the case, client information, and questions, which data needs to be stored.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/db/migrations/001–008 (33 tables). Still missing additional_contacts and some official inquiry fields (RUBRIC_MAP 402-1)

- [ ] **02.** Document normalization to UNF in Excel, on its own tab.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/IS402_Team4-07_Normalization.xlsx (untracked) — Spencer still needs to review each tab against the rubric (RUBRIC_MAP 402-2)

- [ ] **03.** Document the 1NF step in Excel, on its own tab.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/IS402_Team4-07_Normalization.xlsx (untracked)

- [ ] **04.** Document the 2NF step in Excel, on its own tab.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/IS402_Team4-07_Normalization.xlsx (untracked)

- [ ] **05.** Document the 3NF step in Excel, on its own tab.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/IS402_Team4-07_Normalization.xlsx (untracked)

- [x] **06.** After the structure is fully normalized, add surrogate keys (IDs) as appropriate on a separate tab. Do not put IDs on the UNF–3NF tabs. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: Same workbook, tab 'Surrogate Keys' — confirm no IDs leaked onto earlier tabs (RUBRIC_MAP 402-3)

- [ ] **07.** Build an ERD that shows all fields in each table.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/SRCA_ERD.dbml (text only)

- [ ] **08.** Show a data type for every field on the ERD.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/SRCA_ERD.dbml

- [ ] **09.** Show the relationships that exist between the tables on the ERD.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/SRCA_ERD.dbml

- [ ] **10.** Show cardinality on the ERD.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Need a rendered image with crow's-foot cardinality (RUBRIC_MAP 402-4)

- [ ] **11.** Show optionality on the ERD.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Need a rendered image with optionality (RUBRIC_MAP 402-4)

- [ ] **12.** Build a SQL script that creates the database in PostgreSQL.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/srca_init.sql (33 tables, untracked)

- [ ] **13.** The same SQL script (or a clearly paired script) populates the database.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/srca_init.sql (35 INSERTs)

- [ ] **14.** The script runs cleanly on an empty PostgreSQL database, and that run is recorded.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Not yet run on empty PG 16 with output saved (RUBRIC_MAP 402-5)

- [ ] **15.** The app reads the database using SQL where appropriate.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/routes/* — works locally; not yet proven on RDS (RUBRIC_MAP 402-6)

- [ ] **16.** The app updates the database using SQL where appropriate.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/routes/* — works locally; not yet proven on RDS

- [ ] **17.** Create least-privilege database roles and apply grants (team rubric / IS 404 overlap; official IS 402 text does not name this, but the IS 404 PDF requires a roles-and-grants list). (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/roles_grants.sql — not yet applied on RDS (RUBRIC_MAP 402-8, 404-6)

## IS 403 — Class programming minimums

7 items · 1 done · 6 partial · 0 missing

- [ ] **01.** Build a professional public landing page.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/home.ejs — exists locally; brand kit not applied and site is not live (RUBRIC_MAP 403-2)

- [ ] **02.** Build a login that controls access to staff features.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/routes/auth/index.js — works locally; TOTP hardening still open (RUBRIC_MAP 403-4)

- [ ] **03.** Logged-in users see at least one meaningful metric.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/admin/dashboard.ejs — works locally, not live

- [ ] **04.** The app uses cookies.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/routes/auth/index.js — works locally, not live

- [ ] **05.** The app calls at least one external API.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/public/js/map.js (Leaflet + OpenStreetMap) — works locally; verify CSP when live (RUBRIC_MAP 403-3)

- [ ] **06.** Comment the code so it explains your decisions.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/ is well commented (RUBRIC_MAP 403-1); zip turn-in still outstanding

- [x] **07.** Build the app in Node.js / Express. This stack is not stated on the official public page; it is a class convention in the team's rubric and week checklist. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/ (Express) — (verify) against the official class write-up if one is posted

## Branding and logo

10 items · 0 done · 9 partial · 1 missing

- [ ] **01.** Create a full logo version and a compact icon version.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/branding/brand-guide-v1/svg/ (full and icon SVGs exist); GAME_PLAN: brand kit not applied to the app, and a remake is planned

- [ ] **02.** Deliver each logo version in color, one-color black, and one-color white.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/branding/brand-guide-v1/svg/ includes color, black, and white variants

- [ ] **03.** The logo stays legible at small sizes (app icon and favicon).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/branding/brand-guide-v1/svg/srca-app-icon-*.svg — confirm 16 px favicon proof

- [ ] **04.** The logo prints cleanly in one color on low-cost local printers.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: One-color SVGs exist; a print proof is not recorded

- [ ] **05.** Define a color palette with accessible contrast.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/branding/brand-guide-v1/ — not yet applied to app CSS (RUBRIC_MAP 403-2)

- [ ] **06.** Define typography using free web fonts.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/branding/brand-guide-v1/

- [ ] **07.** Provide guidance on photo style.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/branding/brand-guide-v1/; docs/branding/SOLOMON_CULTURE_INSPIRATION.md

- [ ] **08.** The brand reflects the Solomon Islands respectfully.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/branding/SOLOMON_CULTURE_INSPIRATION.md, NAME_MEANING_RESEARCH.md

- [ ] **09.** Deliver editable source files plus SVG, PNG, and PDF exports.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: SVG kit in docs/branding/brand-guide-v1/; confirm PNG and PDF export sets and editable source

- [ ] **10.** SRCA owns all rights to the logo and brand.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: GAME_PLAN / COMMAND_CENTER CL-A05: current mark is derived from a Design.com AI logo — ownership risk; remake planned (docs/branding/LOGO_REMAKE_PLAN.md)

## Public site

30 items · 0 done · 25 partial · 5 missing

- [ ] **01.** The project has three parts: a public site, an admin site, and a mobile field app.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: All three exist locally (views/public, views/admin, app/field-app/); none are live

- [ ] **02.** Results shown on the public site come from data staff record, not from text typed into a page, and each headline result has an as-of date.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/services/stats.js — local only; faculty will test this on the live site

- [ ] **03.** Home page includes the mission.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/home.ejs — brand and live copy still open

- [ ] **04.** Home page includes the pillars of focus.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/home.ejs

- [ ] **05.** Home page includes headline results.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/home.ejs + services/stats.js

- [ ] **06.** Home page includes leading photos (video can come later).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/home.ejs

- [ ] **07.** About page includes history.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/about.ejs — GAME_PLAN: placeholder copy

- [ ] **08.** About page includes board and leadership.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/about.ejs — placeholder copy

- [ ] **09.** About page includes legal status.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/about.ejs — placeholder copy

- [ ] **10.** About page includes current partners.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/about.ejs — placeholder copy

- [ ] **11.** Our work: one page per pillar with goals, projects, photos, success stories, and results.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/pillar.ejs

- [ ] **12.** Impact map: a map of the Solomon Islands showing projects and businesses.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/map.ejs, app/public/js/map.js — local only (RUBRIC_MAP 403-3)

- [ ] **13.** Map items include photos and details of each project or business.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/public/js/map.js — confirm photo detail on live data

- [ ] **14.** The impact map is fed by approved field-app entries.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Review-gating exists locally; not live. GAME_PLAN notes a privacy decision still open for visit/food_support pins

- [ ] **15.** Our businesses: one profile per SRCA business covering what it does, people employed, start date, and progress toward self-sustaining.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/businesses.ejs

- [ ] **16.** Accountability page shows where the money goes.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/accountability.ejs — GAME_PLAN: placeholder copy

- [ ] **17.** Accountability page includes annual reports.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/accountability.ejs — placeholder copy

- [ ] **18.** Accountability page includes governance documents.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/accountability.ejs — placeholder copy

- [ ] **19.** Get involved: a donor path that ends at the inquiry form with the inquiry type already filled in.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/get-involved.ejs, involve-form.ejs — form is incomplete (see inquiry fields)

- [ ] **20.** Get involved: a university path that ends at the inquiry form with the inquiry type already filled in.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/get-involved.ejs, involve-form.ejs

- [ ] **21.** Get involved: a business path that ends at the inquiry form with the inquiry type already filled in.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/get-involved.ejs, involve-form.ejs

- [ ] **22.** University project board: publish open problems for university student teams.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Tables university_challenges and university_applications only — no public board UI (RUBRIC_MAP 403-C)

- [ ] **23.** University teams can apply on the board.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **24.** Reviewers score applications against a rubric in the admin site.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **25.** Approved teams receive funding released at milestones.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **26.** Progress reports are filed at each funding milestone.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **27.** Contact page names the contact person or people.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/contact.ejs — confirm named persons are real and current

- [ ] **28.** Contact page includes the inquiry form.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/contact.ejs + _inquiry-form.ejs

- [ ] **29.** Partners can see a list of other partners.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Official users table; About/partners content is still placeholder

- [ ] **30.** Institutional funders can review governance and submit a proposal.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Accountability + inquiry type 'funder' exist locally; governance copy is placeholder

## Inquiry form fields

14 items · 9 done · 2 partial · 3 missing

- [x] **01.** Inquiry type is a required dropdown: donor, funder, university, business, volunteer/mentor, other.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs (values include volunteer_mentor). Built locally; must also work on the live site.

- [x] **02.** Name is required text.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs (full_name)

- [x] **03.** Email is required and validated as an email.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs

- [x] **04.** Phone is optional text.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs

- [ ] **05.** Organization and role is collected, and is required if the submitter is not an individual.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Organization field exists and is optional for everyone; role is not collected or sent (GAME_PLAN)

- [ ] **06.** Country / state is a required dropdown.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Not in _inquiry-form.ejs (GAME_PLAN / RUBRIC_MAP 402-1)

- [ ] **07.** Pillars of interest is a required multi-select.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Checkboxes exist in _inquiry-form.ejs but are not marked required ('pick any')

- [ ] **08.** Type of support is a required multi-select: funding, student projects, mentoring, expertise, in-kind.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Not in _inquiry-form.ejs (GAME_PLAN)

- [x] **09.** Giving range is a dropdown shown for donors and funders only.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs (showGiving)

- [x] **10.** University and program is text, shown for universities only.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs (university_program)

- [x] **11.** Message is required long text.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs

- [ ] **12.** Newsletter opt-in is an optional checkbox.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Not in _inquiry-form.ejs (GAME_PLAN)

- [x] **13.** Consent to be contacted is a required checkbox.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs (consent_to_contact)

- [x] **14.** Source page is captured automatically as a hidden required field.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/src/views/public/_inquiry-form.ejs (source_page)

## Admin site, CRM, CMS, and consent

23 items · 0 done · 22 partial · 1 missing

- [ ] **01.** Provide a secure staff login.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/routes/auth/index.js — local only

- [ ] **02.** Require multi-factor authentication for staff. The official page says to use AI to help implement this.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: MFA exists locally; TOTP secrets are still plaintext and need encryption plus a replay guard (RUBRIC_MAP 403-4, GAME_PLAN)

- [ ] **03.** Support three roles: admin, editor, and viewer.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Auth/RBAC tests exist; RUBRIC_MAP 403-4: map roles to admin/editor/viewer in the UI

- [ ] **04.** Lite CRM: a database of partners, donors, and anyone who submits the inquiry form.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/admin/crm.ejs, crm-detail.ejs — local only (RUBRIC_MAP 403-5)

- [ ] **05.** Staff can add notes to each CRM record.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin CRM views — confirm on a live record

- [ ] **06.** Staff can add additional contacts to each CRM record.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: No additional_contacts table or UI (RUBRIC_MAP 403-5, GAME_PLAN)

- [ ] **07.** Staff can assign an owner to each record.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin CRM — local only

- [ ] **08.** Staff can move a record through statuses: New, Contacted, In conversation, Partner/Donor, Closed.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin CRM — local only

- [ ] **09.** Staff can filter CRM records by type, status, pillar, and owner.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: RUBRIC_MAP 403-5: verify filters by pillar and owner

- [ ] **10.** Admins can export the CRM to CSV; non-admins cannot.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin CRM — local only; faculty will try a viewer export

- [ ] **11.** Send an auto-reply email to the inquiry submitter.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Code may exist; SES is not set up (CONTEXT_BRIEF: no SES)

- [ ] **12.** Notify the assigned staff member by email.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: SES is not set up (CONTEXT_BRIEF)

- [ ] **13.** Protect the form with spam protection and rate limiting.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Honeypot in _inquiry-form.ejs; tests mentioned in RUBRIC_MAP 402-7 — prove on the live site

- [ ] **14.** Match repeat submitters to one contact by email (dedupe).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: tests in consent/triage/rbac suite (RUBRIC_MAP 402-7) — local only

- [ ] **15.** Flag inquiries with no staff response after five business days.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin dashboard / CRM (RUBRIC_MAP 403-5) — local only

- [ ] **16.** Support CRUD operations on all tables.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: README claims full CRUD; still missing additional_contacts and university-board records (RUBRIC_MAP 402-6, 403-5)

- [ ] **17.** Site management: staff can edit public pages, results, business profiles, and stories without a developer.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/admin/site.ejs — local only (RUBRIC_MAP 403-6)

- [ ] **18.** CMS changes are saved as drafts.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin/site.ejs — local only

- [ ] **19.** Drafts are published only by an editor or admin.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin/site.ejs — local only

- [ ] **20.** CMS changes have version history.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: RUBRIC_MAP 403-6 marks CMS done locally — confirm version history is visible in the UI

- [ ] **21.** Each story and photo records who gave consent and when.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/admin/consent.ejs and tests — local only; story-level consent path still called out in RUBRIC_MAP 403-6

- [ ] **22.** Staff can withdraw an item and it comes off the public site.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin/consent.ejs — local only

- [ ] **23.** Photos of children require a guardian's consent.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin/consent.ejs and tests — local only

## Solomon Islands design and field app

18 items · 0 done · 16 partial · 2 missing

- [ ] **01.** Research actual connectivity and conditions in Honiara and the provinces, and design around what you find.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/branding/SOLOMON_CULTURE_INSPIRATION.md and related research docs — confirm connectivity findings are written down and reflected in design

- [ ] **02.** Design for a low-cost Android phone first, then scale up to desktop.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ exists; no Lighthouse/mobile review yet (RUBRIC_MAP 401-6, 403-9)

- [ ] **03.** Any page or screen used in the Solomon Islands stays under 1 MB on first load.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Field PWA is 81 KB (RUBRIC_MAP 403-7); first-load bytes are not measured on the live site

- [ ] **04.** Images are compressed and resized automatically on upload. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Confirm the upload pipeline actually compresses and resizes

- [ ] **05.** Pages used in-country are usable on a throttled slow 3G connection: main content readable within 5 seconds.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: No slow-3G measurement recorded (RUBRIC_MAP 403-7)

- [ ] **06.** No feature used in-country depends on video or large downloads.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Field app has no video dependence in the current PWA; confirm no in-country page requires large downloads

- [ ] **07.** Ship a mobile web app, installable as a progressive web app, that lets field staff record results with no signal and sync later.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ (manifest, service worker) — local only

- [ ] **08.** Record project visits.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ — local only

- [ ] **09.** Record people served.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ — local only

- [ ] **10.** Record business metrics: employees, hours, and monthly revenue.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ — local only

- [ ] **11.** Record photos with consent.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ — local only

- [ ] **12.** Record GPS location.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ — local only

- [ ] **13.** Record a short note.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ — local only

- [ ] **14.** Work offline: entries save on the phone and sync automatically when a connection returns.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: tests/field-sync.test.js — local only

- [ ] **15.** Photos upload in the background and resume if interrupted. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Field app code — confirm resumable upload with a real interruption test

- [ ] **16.** Handle conflicts: if two people edit the same record before syncing, nothing is lost silently; staff see both versions and choose.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: tests/field-sync.test.js — local only

- [ ] **17.** Field entries land in the admin site for review. Only approved entries feed the public results, pillar pages, and impact map.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/admin/review.ejs — local only (RUBRIC_MAP 403-6)

- [ ] **18.** Acceptance test: a staff member can record 10 entries with photos in airplane mode, reconnect, and see all of them in the admin site with nothing lost or duplicated.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Needs a real Android test on the live site, plus a backup video (RUBRIC_MAP 403-7, P-3)

## Field-entry data fields

11 items · 0 done · 11 partial · 0 missing

- [ ] **01.** Project or business is a required dropdown.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ — confirm the live form matches the official draft field list

- [ ] **02.** Pillar is a required dropdown.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/

- [ ] **03.** Entry type is a required dropdown: visit, people served, business metrics, story.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/

- [ ] **04.** Date is required.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/

- [ ] **05.** Location (GPS) is required and captured automatically.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/

- [ ] **06.** Metrics (people served, employees, hours, monthly revenue) are collected as numbers, depending on entry type.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/

- [ ] **07.** Photos are an optional image upload.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/

- [ ] **08.** If there are photos or a story, consent is recorded for each person shown (checkbox and name).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/ and admin/consent.ejs

- [ ] **09.** Note is optional long text.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/

- [ ] **10.** Recorded-by is the staff user and is captured automatically.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/field-app/

- [ ] **11.** Review status is required and is one of pending, approved, or rejected.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: admin/review.ejs

## AI-assisted features

13 items · 0 done · 6 partial · 7 missing

- [ ] **01.** Inquiry triage: classify each new inquiry by type, pillar, and likely value, flag spam, and suggest an owner.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/services/ai/bedrock.js, rules triage — AI is off (RUBRIC_MAP 403-8)

- [ ] **02.** Staff can override triage suggestions, and overrides are logged so accuracy can be measured.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Triage routes/tests exist; confirm override logging is complete

- [ ] **03.** Draft a first reply to each inquiry for staff to edit and send. Nothing is sent automatically.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: No draft-reply screen yet; template fallback is planned (RUBRIC_MAP 403-8)

- [ ] **04.** Turn approved field entries and stories for a period into a draft donor update or newsletter.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: No donor-update draft screen (RUBRIC_MAP 403-8)

- [ ] **05.** Every figure in a donor-update draft links back to its source entry.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **06.** A human reviews and approves every AI output before it reaches anyone outside SRCA.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Policy is understood and auto-send is not built; the draft-reply and donor-update flows are not built yet

- [ ] **07.** No beneficiary personal information is sent to an AI service.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/services/ai/piiScrubber.js — AI is off; document and test this when a service is enabled

- [ ] **08.** No photos without consent are sent to an AI service.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Guardrail is required; confirm it is enforced in code and in the AI feature doc

- [ ] **09.** Document which AI service is used.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Need docs/ai/AI_FEATURES.md (this is separate from the team AI disclosure statement)

- [ ] **10.** Document what data the AI service receives.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **11.** Document the AI service's monthly cost.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **12.** Document how the feature behaves if the AI service is unavailable.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Rules/template fallback exists in code plans; not documented as a complete AI feature write-up

- [ ] **13.** Test accuracy on a sample of at least 30 real or realistic inquiries and report the results.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: No labeled set, eval script, or report (RUBRIC_MAP 403-8)

## Security, privacy, accessibility, email, backups, and product handoff

25 items · 0 done · 10 partial · 15 missing

- [ ] **01.** Build vs. buy: for the CRM, site management, and email, compare building, configuring an existing tool, and buying one. Recommend one and justify it on cost, maintainability, and fit.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: — (RUBRIC_MAP 403-10)

- [ ] **02.** Running costs: list every paid service and its monthly cost.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md §7 ($55–100) — needs a pricing-calculator export (RUBRIC_MAP 404-9)

- [ ] **03.** Keep the total running cost within the budget SRCA sets. The official page does not state a dollar cap. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Budget amount is not in the public brief (verify); cost draft exists

- [ ] **04.** SRCA owns all accounts and domains.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: srca.life is in the team's AWS account; transfer/ownership handoff is not done

- [ ] **05.** Security: serve the site over HTTPS.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Route 53 zone only; ACM cert and 443 listener were not in place at the RUBRIC_MAP snapshot (RUBRIC_MAP 404-4)

- [ ] **06.** Security: role-based access control.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: RBAC tests exist locally (RUBRIC_MAP 402-7, 403-4)

- [ ] **07.** Security: an audit log of who changed or exported what.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: logAudit usage and tests (RUBRIC_MAP 402-7) — local only

- [ ] **08.** Security: write a short threat model.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: — (RUBRIC_MAP 403-10)

- [ ] **09.** Backups: automated daily backups.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: RDS is not created yet; admin dashboard has only a backup note (RUBRIC_MAP 403-10, 404-5)

- [ ] **10.** Backups: one restore is tested before launch, with evidence.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: IS404 handoff draft claims a tested restore; that is not true yet (GAME_PLAN)

- [ ] **11.** Privacy: publish a privacy policy.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/src/views/public/privacy.ejs — not live

- [ ] **12.** Privacy: consent on every form.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Inquiry form has contact consent; confirm every other public and field form

- [ ] **13.** Privacy: collect only the data SRCA needs. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Intent is in the brief; confirm the schema and forms stay minimized

- [ ] **14.** Accessibility: WCAG 2.2 AA alt text.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: docs/design/ACCESSIBILITY_STANDARD.md only — no axe/Lighthouse pass (RUBRIC_MAP 403-9)

- [ ] **15.** Accessibility: WCAG 2.2 AA color contrast.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: docs/design/ACCESSIBILITY_STANDARD.md only

- [ ] **16.** Accessibility: WCAG 2.2 AA keyboard navigation.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: docs/design/ACCESSIBILITY_STANDARD.md only

- [ ] **17.** Accessibility: WCAG 2.2 AA form labels.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Inquiry and other forms have labels; no formal WCAG pass yet

- [ ] **18.** Email delivery: auto-replies and notifications are sent from SRCA's domain.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: No SES (CONTEXT_BRIEF)

- [ ] **19.** Set up SPF so SRCA mail does not land in spam.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **20.** Set up DKIM so SRCA mail does not land in spam.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **21.** Set up DMARC so SRCA mail does not land in spam.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **22.** Handoff: write an admin guide.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: — (RUBRIC_MAP 403-10)

- [ ] **23.** Handoff: write a technical README.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/README.md exists; deploy steps still mention plaintext PGPASSWORD (GAME_PLAN)

- [ ] **24.** Handoff: write a runbook for common tasks.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **25.** Before sign-off, an SRCA staff member with no developer help publishes an update, approves a field entry, and exports the CRM.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: — (official product-handoff acceptance test)

## IS 404 — Infrastructure

12 items · 3 done · 4 partial · 5 missing

- [ ] **01.** Deploy the solution to AWS Elastic Beanstalk.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Only .ebextensions/01_node.config exists — no environment yet (RUBRIC_MAP 404-3)

- [x] **02.** The team is collectively responsible for any AWS costs it incurs.  
  Deadline: All week (nightly / ongoing). Status: **done**. Evidence: Noted on the official page; not a separately graded artifact

- [ ] **03.** Follow the principle of least privilege in the AWS design and IAM/DB access.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/roles_grants.sql and handoff draft §6; not applied on RDS; instance role not yet scoped (RUBRIC_MAP 404-6)

- [x] **04.** Use a custom VPC whose CIDR does not overlap the IS 404 lab range 10.10.0.0/16 (no addresses from 10.10.0.0 through 10.10.255.255).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: CloudFormation stack srca-network, 10.20.0.0/16 — app/infra/cloudformation/srca-vpc.yaml (RUBRIC_MAP 404-1)

- [ ] **05.** Elastic Beanstalk is load-balanced across more than one Availability Zone. The environment must support multiple AZs as the app scales; minimum capacity may be set to 1.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: — (RUBRIC_MAP 404-3)

- [ ] **06.** Use a custom DNS name, not the AWS default Beanstalk URL.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Route 53 zone for srca.life exists; it is not yet aliased to a Beanstalk environment (RUBRIC_MAP 404-4)

- [ ] **07.** Implement HTTPS with HTTP-to-HTTPS redirection.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: HTTPS listener in .ebextensions/01_node.config is commented out pending an ACM ARN (GAME_PLAN)

- [ ] **08.** Provide a GitHub link showing a merged pull request from a feature branch into the main branch.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: PR #1 (feature/app-scaffold → main) is open, not merged (RUBRIC_MAP 404-7)

- [ ] **09.** Use a PostgreSQL-compatible database on RDS or Aurora.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: No RDS instance at the RUBRIC_MAP snapshot (RUBRIC_MAP 404-5)

- [ ] **10.** Configure the database username and password as Beanstalk environment properties whose actual values are stored in and retrieved from AWS Secrets Manager.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Not built. app/README.md and AWS_STATUS still mention plaintext PGPASSWORD, which would violate this (GAME_PLAN, RUBRIC_MAP 404-5)

- [ ] **11.** Justify the AWS region and Availability Zone choice in the handoff PDF. This was stated verbally in kickoff Q&A and is not written on the public page. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md §2 (ap-southeast-2) — (verify) keep this in the final PDF

- [x] **12.** Extra credit (+1): a functioning CloudFormation template so the customer could recreate the foundational VPC components (subnets, security groups, and other VPC features such as a NAT Gateway or Internet Gateway) in their own account. The database and Beanstalk-created components are not required for the point. (verify)  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **done**. Evidence: app/infra/cloudformation/srca-vpc.yaml versus the live srca-network stack — run validate-template and put the output in the PDF (RUBRIC_MAP 404-EC)

## IS 404 — PDF deliverable

17 items · 0 done · 10 partial · 7 missing

- [ ] **01.** The PDF includes the URL to the web page (the custom DNS hostname).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **02.** The PDF includes the full text of the Beanstalk Saved Configuration file. Do not paste secrets into this file or into screenshots.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **03.** The PDF includes the complete AWS CloudShell output of describe-subnets for the VPC, in table form, as specified on the official page.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Official command block on https://intex.schuetzler.net/projects/intex-f26

- [ ] **04.** The PDF includes the complete AWS CloudShell output of describe-vpcs for the VPC, in JSON, as specified on the official page.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Official command block on the same page

- [ ] **05.** The PDF includes a screenshot of the AWS Aurora & RDS database page showing a table with columns: DB identifier, status, role, engine, and Region & AZ.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: —

- [ ] **06.** The PDF includes the GitHub URL of the merged pull request from a feature branch into main.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: PR #1 is not merged

- [ ] **07.** Handoff docs: 2–4 sentences summarizing why the customer can trust the solution.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md — currently overclaims (GAME_PLAN)

- [ ] **08.** Handoff docs: a bulleted list of security features.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md — correct claims to match what is actually live

- [ ] **09.** Handoff docs: a bulleted list of reliability features.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md

- [ ] **10.** Handoff docs: a bulleted list of scalability features.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md

- [ ] **11.** Handoff docs: a labeled architecture diagram showing Availability Zones, subnets, Beanstalk components (EC2, ALB), and DB instance(s).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **missing**. Evidence: Diagram not yet created (RUBRIC_MAP 404-8)

- [ ] **12.** Handoff docs: an explanation of the flow of traffic from clients on the public internet all the way through to the back-end database.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md

- [ ] **13.** Handoff docs: instructions for the customer about checking application health and troubleshooting.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md

- [ ] **14.** Handoff docs: a bulleted list of all database roles and all grants to each role.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is402/roles_grants.sql and handoff draft — apply on RDS, then paste evidence

- [ ] **15.** Handoff docs: a monthly cost estimate as a range for running the complete solution in AWS.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md §7 ($55–100)

- [ ] **16.** Handoff docs: document the assumptions that informed the cost estimates.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md §7 — add a pricing-calculator export

- [ ] **17.** Optional: include the CloudFormation VPC template in the PDF for the extra-credit point.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: app/infra/cloudformation/srca-vpc.yaml — add validate-template output

## Presentation

12 items · 0 done · 8 partial · 4 missing

- [ ] **01.** Pitch: tell a clear story built around the client's problems, not around the team's features.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **partial**. Evidence: docs/BIG_PICTURE_DIRECTION.md and the problem/solution matrix (RUBRIC_MAP P-1) — deck not built

- [ ] **02.** Pitch: show the site working for each kind of visitor (individual donors, institutional funders, and partners).  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **missing**. Evidence: Site is not deployed (RUBRIC_MAP P-2)

- [ ] **03.** Pitch: show the site working for SRCA staff (admin and field).  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **partial**. Evidence: Flow works locally; needs a live rehearsal and a real-phone airplane demo (RUBRIC_MAP P-3)

- [ ] **04.** Pitch: where you changed the client's requirements, explain why your version serves him better.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **partial**. Evidence: docs/figjam/01_problem_solution_matrix.md — Thursday columns and deck slides still needed

- [ ] **05.** Handoff: explain the main parts of the system.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **partial**. Evidence: READMEs and handoff draft (RUBRIC_MAP P-4) — need 3 slides

- [ ] **06.** Handoff: explain how data moves through the system.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **partial**. Evidence: READMEs — data-flow diagram and slides still needed

- [ ] **07.** Handoff: explain how someone would change or extend the system.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **partial**. Evidence: READMEs (RUBRIC_MAP P-4)

- [ ] **08.** Handoff: be honest about what is finished, what is not, and any known issues.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **partial**. Evidence: Handoff draft overclaims; need a known-issues slide (RUBRIC_MAP P-5, GAME_PLAN)

- [ ] **09.** Handoff: cover what they need to keep it running, including accounts, access, and costs.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **partial**. Evidence: docs/is404/IS404_HANDOFF_DRAFT.md (RUBRIC_MAP P-5)

- [ ] **10.** Every team member can explain any part of the system, not just the parts they built.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **missing**. Evidence: Thursday-night cross-training quiz is planned, not done (RUBRIC_MAP P-6)

- [ ] **11.** Fit the presentation and tech demo into 20 minutes.  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **missing**. Evidence: No timed run-through yet (RUBRIC_MAP P-7)

- [ ] **12.** Dress in business professional attire for the presentation. This dress code is in the team's rubric and week checklist, not on the official public page. (verify)  
  Deadline: Fri Dec 4, 3:00–3:45 PM MT. Status: **missing**. Evidence: docs/INTEX_WEEK_CHECKLIST.md, docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md

## AI disclosure, collaboration, and peer evaluations

6 items · 1 done · 4 partial · 1 missing

- [x] **01.** No one outside the team does any part of the project for the team. Classmates and professionals may be asked questions and may give opinions or feedback.  
  Deadline: All week (nightly / ongoing). Status: **done**. Evidence: Official AI-and-collaboration rule — ongoing team responsibility

- [ ] **02.** The team is responsible for everything it submits: teammates know what the code does and how it works.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: Official rule; Q&A readiness is still missing (RUBRIC_MAP P-6)

- [ ] **03.** The team tests that the work behaves as expected and handles edge cases and bad input sensibly. Faculty will test the live site overnight Thursday.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: 23/23 unit tests and 43/43 smoke tests locally; hostile live pass is planned Thursday (GAME_PLAN)

- [ ] **04.** AI disclosure statement: explain what the team used AI for (tools and which parts of the work).  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/AI_DISCLOSURE_DRAFT.md (RUBRIC_MAP P-8)

- [ ] **05.** AI disclosure statement: explain what the team did themselves.  
  Deadline: Thu Dec 3, 11:59 PM MT. Status: **partial**. Evidence: docs/AI_DISCLOSURE_DRAFT.md

- [ ] **06.** Each teammate submits a peer evaluation on Friday. (Also listed under Submissions.)  
  Deadline: Fri Dec 4, 11:59 PM MT. Status: **missing**. Evidence: —

## Service project (separate from the INTEX grade)

2 items · 2 done · 0 partial · 0 missing

- [x] **01.** Submit a one-page pitch for the 'Anyone, Anywhere' small-business idea contest on the INTEX site. (verify)  
  Deadline: Mon Nov 30, 2:00 PM MT. Status: **done**. Evidence: docs/Simpli_Soap_Service_Project_Pitch_Team_4-07.pdf — confirm the portal shows it as submitted

- [x] **02.** The pitch identifies a specific target audience and problem, describes the solution, explains local fit (connectivity, cost, power, and language), shows how it could sustain itself and create jobs, and explains how SR&C could help launch it. (verify)  
  Deadline: Mon Nov 30, 2:00 PM MT. Status: **done**. Evidence: docs/Simpli_Soap_Service_Project_Pitch_Team_4-07.pdf — (verify) the submitted page matches this rubric

