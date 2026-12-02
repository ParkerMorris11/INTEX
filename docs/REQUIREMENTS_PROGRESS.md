# SR&C INTEX — Requirements Progress (Team 4-07)

Last updated: **Tue Dec 1, 10:15 PM MT**, against `origin/main` @ `42b6622`, plus the open pull requests named in each row. Source of truth for requirement text: [`rubric/`](rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md). What to build next: [`plans/BUILD_ORDER.md`](plans/BUILD_ORDER.md).

**How this update was done:** Every row (266 graded plus 15 branding) was re-read against `main` and the open PR list, one checker per section. Each proposed change was then re-checked by a second checker and by a script that confirmed every cited file is on `main` and every cited PR is in the state claimed. 96 rows changed: 12 changed status and 84 had stale evidence text refreshed. This builds on the 18 lines from PR #81. Nothing was run. **An open PR counts as in progress, never done.** Rows that only a person can prove (FigJam, Trello, portal uploads, live AWS, rehearsals) were left as they were unless the repo holds the evidence, so IS 401 and Presentation may be behind the truth.

## TL;DR
- **Overall: 62%** of all 266 graded requirements (123 ✅ · 85 🟡 · 49 ⬜ · 9 ⚠️). On Nov 30 it was 25%. The app, database and AWS evidence are on `main`, and srca.life is live.
- **Furthest along:** IS 404 (87%) and IS 402 (86%). **Furthest behind:** IS 401 (44%) and Presentation (48%), which are mostly human work not provable from the repo.
- **Marked at risk in the client list:** `CL-D11` (10-entry airplane-mode phone run not done), `CL-B10` (university board: build or defer by Thu noon), `CL-A05` (logo rights and source files). `CL-E04` (donor update drafts) moved to in progress: PR #70 is open. `CL-D03` (photo compression) moved from done to in progress: the rubric asks for a before/after size check and there is none yet.
- **A lot is waiting in open PRs, not on `main`.** About 30 are open: the handoff pack (#79), security docs and hostile tests (#75, #76), AI drafts and donor updates (#69 to #72), the brand kit in the app (#82), the presentation pack (#80), the field reliability stack (#41 to #45) and the admin CMS stack (#27, #55 to #59). Each one turns rows from in progress to done only when it merges, so the overall number will jump then. Re-run this check after they merge. See [`plans/DEC2_WORKSTREAMS.md`](plans/DEC2_WORKSTREAMS.md).

| Area | Progress | Items | ✅ | 🟡 | ⬜ | ⚠️ |
|---|---|---:|---:|---:|---:|---:|
| [IS 401 — Project mgmt & design](#is401) | `████████░░░░░░░░░░░░` **44%** | 90 | 34 | 12 | 38 | 6 |
| [IS 402 — Database](#is402) | `█████████████████░░░` **86%** | 22 | 16 | 6 | 0 | 0 |
| [IS 403 — Class requirements](#is403) | `██████████████░░░░░░` **71%** | 14 | 6 | 8 | 0 | 0 |
| [Client features (IS 403 wishlist)](#client) | `██████████████░░░░░░` **74%** | 66 | 35 | 28 | 0 | 3 |
| [IS 404 — Infrastructure](#is404) | `█████████████████░░░` **87%** | 31 | 23 | 8 | 0 | 0 |
| [Presentation + cross-cutting](#pres) | `█████████░░░░░░░░░░░` **48%** | 43 | 9 | 23 | 11 | 0 |
| [Branding (brand-kit checklist)](#brand) | `█████████████████░░░` **87%** | 15 | 12 | 2 | 1 | 0 |
| **Overall (266 graded)** | `████████████░░░░░░░░` **62%** | 266 | 123 | 85 | 49 | 9 |

**How each % is computed**
- Each requirement scores **✅ done = 1 · 🟡 in progress = 0.5 · ⬜ not started = 0 · ⚠️ at risk = 0**. Area % = sum ÷ number of items. Overall % = sum over all 266 graded items ÷ 266 (every item counts once, unweighted).
- ✅ only when the evidence exists (on the board, in the repo, or submitted). 🟡 = someone is working on it or a concrete design/plan artifact exists. ⚠️ = not done and close to its deadline, or blocked.
- **Branding** is a 15-item brand-kit checklist from [`BRAND_BRIEF.md`](branding/BRAND_BRIEF.md) and is *not* in the overall (its graded parts are CL-A01–A05). Brand Kit v2 on `main` now covers 12 of the 15. What is left: the kit in the app (PR #82), the printer proof, and the client's answer on flag colours.
- Bars: 20 blocks, 5% each, rounded down. These are progress counts, not grades — for grades use the self-grading scorecard in the rubric.

**Legend:** ✅ done · 🟡 in progress · ⬜ not started · ⚠️ at risk. Due times are MST (`11:59P` = 11:59 PM).

<a id="is401"></a>
## IS 401 — Project mgmt & design — 44%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| 401-01 | Copy FigJam template | ✅ | Liam | Mon 11:59P | Board hft5SECR1xbEoyaEczGHqt |
| 401-02 | Copy Trello template | ✅ | Liam | Mon 11:59P | Board xs9etxoz |
| 401-03 | One PO all week (submits PNGs) | ✅ | Liam | Mon–Thu | Liam = PO in Team Block |
| 401-04 | One SM all week | ✅ | Spencer | Mon–Thu | Spencer = SM in Team Block |
| 401-05 | Everyone is a developer | 🟡 | All | Mon–Thu | All 4 own dev cards; proven by Thu hours table |
| 401-06 | Four daily 1-day sprints | 🟡 | Spencer | Mon–Thu | Mon sprint running; Tue–Thu to come |
| 401-07 | Read board first; no missed before-work shots | 🟡 | Liam | Mon–Thu | Mon shots ✅; Tue/Wed/Thu still ahead |
| 401-08 | Overlap rule: submit ERD/arch in both classes | ⬜ | Liam | Tue/Thu | ERD → 401+402, arch → 401+404 |
| 401-09 | Single backlog across 401–404 | ✅ | Liam | All week | 48 cards, all 4 classes on one board |
| 401-10 | One week-long burndown | 🟡 | Liam | All week | Sprint "INTEX" live, 35/176 pts; Spencer raise capacity to 176 |
| 401-11 | Scrum Poker points on every card | ✅ | Spencer | All week | All 48 cards pointed 1–8 |
| 401-12 | 8+ sprint cards sized 1–8 daily | 🟡 | Liam/Spencer | Daily | Mon ✅; split big cards before Tue shot |
| 401-13 | Exactly 1 owner per sprint card | 🟡 | Spencer | Daily | Mon ✅; check persona card owner |
| 401-14 | Clock in on one card at a time | 🟡 | All | All week | Parker logged 6 h; everyone move Mon cards honestly |
| 401-15 | Team Block correct (4-07) | ✅ | Liam | Mon 11:59P | Reads 4-07 |
| 401-16 | Matrix col 1 (client features) | ✅ | Liam | Mon 11:59P | 35 rows cover wishlist |
| 401-17 | Matrix col 2 (real problem) | ✅ | Liam | Mon 11:59P | 6 rows fixed; rest cleanup this week |
| 401-18 | Persona names (2) | ✅ | Liam | Mon 11:59P | Sela + Samuel |
| 401-19 | Persona AI photos | ✅ | Liam | Mon 11:59P | Both placed |
| 401-20 | Persona demographics | ✅ | Liam | Mon 11:59P | 7th-grade edu added |
| 401-21 | Persona behaviors | ✅ | Liam | Mon 11:59P | Done |
| 401-22 | Persona goals | ✅ | Liam | Mon 11:59P | Sela goal fixed |
| 401-23 | Persona frustrations | ✅ | Liam | Mon 11:59P | Done |
| 401-24 | Persona pain points | ✅ | Liam | Mon 11:59P | Samuel fixed |
| 401-25 | Persona quotes | ✅ | Liam | Mon 11:59P | Optional 2nd quote = nice-to-have |
| 401-26 | Persona justification | ✅ | Liam | Mon 11:59P | Done |
| 401-27 | Journey map ≥10 steps | ✅ | James | Mon 11:59P | 13 steps |
| 401-28 | Journey Task/Emotion/Pain cols | ✅ | James | Mon 11:59P | Done |
| 401-29 | 4 top pain points | ✅ | James | Mon 11:59P | #4 wording fixed |
| 401-30 | 5 Whys on #1 pain | ✅ | James | Mon 11:59P | Why 5 rewritten |
| 401-31 | MoSCoW covers all requirements | ✅ | Spencer | Mon 11:59P | + data minimization, AI doc added |
| 401-32 | MoSCoW 5+ nice-to-haves | ✅ | Spencer | Mon 11:59P | Done |
| 401-33 | Won't Have justification | ✅ | Spencer | Mon 11:59P | Rewritten (Parker) |
| 401-34 | Hand-drawn wireframes (4) | ✅ | All | Mon 11:59P | Uploaded; confirm all 4 + Impact Map in PNG |
| 401-35 | OKR objective | ✅ | Parker | Mon 11:59P | Done |
| 401-36 | OKR KR1 | ✅ | Parker | Mon 11:59P | Airplane-test KR |
| 401-37 | OKR KR2 (different) | ✅ | Parker | Mon 11:59P | Live-numbers KR |
| 401-38 | OKR justification | ✅ | Parker | Mon 11:59P | Done |
| 401-39 | Trello link on FigJam | ✅ | Liam | Mon 11:59P | Clickable |
| 401-40 | Product Goal on FigJam | ✅ | Liam | Mon 11:59P | 90% wording fixed, synced to Trello |
| 401-41 | Mon backlog screenshot (before work) | ✅ | Liam | Mon 11:59P | docs/screenshots/trello_backlog_mon |
| 401-42 | Mon burndown screenshot | ✅ | Liam | Mon 11:59P | docs/screenshots/trello_burndown_mon |
| 401-43 | Mon PNG export (Section A + B) | ⚠️ | Liam | Mon 11:59P | **Not done.** Export 2x incl. Matrix, submit by 11:30 PM |
| 401-44 | Submit FigJam link on portal | ⚠️ | Liam | Mon 11:59P | Submit with PNG tonight |
| 401-45 | Submit Trello link on portal | ⚠️ | Liam | Mon 11:59P | Submit with PNG tonight |
| 401-46 | Tue sprint goal | ⬜ | Liam | Tue 11:59P | Write on day-start card |
| 401-47 | Tue backlog shot before work | ⬜ | Liam/Spencer | Tue AM | Add 4 deferred cards first |
| 401-48 | AI UI Design 1 × 3 screens + eval | ⚠️ | Liam | Tue 11:59P | UI on hold until logo picked (Tue midday) |
| 401-49 | AI UI Design 2 × 3 screens + eval | ⚠️ | James | Tue 11:59P | Same hold |
| 401-50 | AI UI Design 3 × 3 screens + eval | ⚠️ | Spencer | Tue 11:59P | Same hold |
| 401-51 | Final design choice | ⬜ | Liam | Tue 11:59P | After 3 designs |
| 401-52 | Design choice justification | ⬜ | Liam | Tue 11:59P | After 3 designs |
| 401-53 | ERD on Tue FigJam | 🟡 | Spencer | Tue 11:59P | ERD built and rendered (docs/is402/SRCA_ERD.png, merged PR 15). Spencer still has to paste it into Tue FigJam. |
| 401-54 | System architecture diagram | 🟡 | Parker | Tue 11:59P | Drawn: docs/is404/diagrams/architecture.png and architecture-overview.png on main; fuller diagram in PR #67 open. Parker/James still paste into Tue FigJam and match IS 404 PDF. |
| 401-55 | Data flow diagram | 🟡 | Parker/James | Tue 11:59P | Drawn: docs/is404/diagrams/data-flow.png (merged PR 14). Still to paste into Tue FigJam and align with ERD and architecture. |
| 401-56 | Tue PNG export | ⬜ | Liam | Tue 11:59P | Due regardless of AWS |
| 401-57 | Wed burndown shot before work | ⬜ | Liam | Wed AM | — |
| 401-58 | Wed sprint goal | ⬜ | Liam | Wed 11:59P | — |
| 401-59 | Wed backlog shot before work | ⬜ | Liam/Spencer | Wed AM | — |
| 401-60 | 5-page review: annotated desktop | ⬜ | Liam | Wed 11:59P | srca.life is live; Liam takes and circles the 5 desktop shots. Slots in docs/figjam/drafts/wed-page-review-and-user-test.md |
| 401-61 | 5-page review: mobile shots | ⬜ | James/Liam | Wed 11:59P | — |
| 401-62 | 5-page review: Lighthouse a11y | ⬜ | Liam | Wed 11:59P | — |
| 401-63 | 5-page review: errors caught/not | 🟡 | Parker/Spencer | Wed 11:59P | Caught vs not caught notes for all 5 pages drafted from route code in docs/figjam/drafts/wed-page-review-and-user-test.md (PR 12). Parker/Spencer verify on live site. |
| 401-64 | 5-page review: heuristics | ⬜ | Liam/James | Wed 11:59P | — |
| 401-65 | Working page: live URL | ⬜ | Parker/Spencer | Wed 11:59P | srca.life is live (docs/is404/evidence/prod-verify-2026-12-01-1635.md). Exact page that saves a DB row not yet chosen; draft URL is still TODO. Enter it on Wed FigJam. |
| 401-66 | Working page: UI screenshot | ⬜ | Spencer | Wed 11:59P | — |
| 401-67 | Working page: DB row screenshot | ⬜ | Spencer | Wed 11:59P | — |
| 401-68 | User test: tester name | ⬜ | James | Wed 11:59P | Book outside tester (Liam) |
| 401-69 | User test: why this tester | ⬜ | James | Wed 11:59P | — |
| 401-70 | User test: 5 planned changes | ⬜ | James | Wed 11:59P | Ship them by Thu noon |
| 401-71 | Wed PNG export | ⬜ | Liam | Wed 11:59P | — |
| 401-72 | Matrix col 3 (built feature) | ⬜ | Liam | Thu 11:59P | — |
| 401-73 | Matrix col 4 (same? Y/N) | ⬜ | Liam | Thu 11:59P | — |
| 401-74 | Matrix col 5 (why best) | ⬜ | Liam | Thu 11:59P | — |
| 401-75 | Thu sprint goal | ⬜ | Liam | Thu 11:59P | — |
| 401-76 | Thu backlog shot before work | ⬜ | Liam/Spencer | Thu AM | — |
| 401-77 | Thu review: 5 wireframes | ⬜ | Liam | Thu 11:59P | Reuse Mon photos |
| 401-78 | Thu review: 5 final screens | ⬜ | Liam | Thu 11:59P | — |
| 401-79 | Thu review: scope cuts | ⬜ | Spencer | Thu 11:59P | — |
| 401-80 | Thu review: scope additions | ⬜ | Spencer | Thu 11:59P | — |
| 401-81 | Future plans / next-week roadmap | ⬜ | Parker/Liam | Thu 11:59P | — |
| 401-82 | Client handoff note | ⬜ | Parker | Thu 11:59P | — |
| 401-83 | Plan to stand out Friday | 🟡 | Liam | Thu 11:59P | Airplane-mode demo idea in direction memo |
| 401-84 | Retro shoutouts (8) | ⬜ | All | Thu 11:59P | — |
| 401-85 | Retro improvements (8) | ⬜ | All | Thu 11:59P | — |
| 401-86 | Honest self-evaluation | ⬜ | Liam | Thu 11:59P | Private to Dr. Cutler |
| 401-87 | Hours table | ⬜ | All | Thu 11:59P | Must match Trello time logs |
| 401-88 | Top 3 contributions each | ⬜ | All | Thu 11:59P | — |
| 401-89 | Blocker + resolution each | ⬜ | All | Thu 11:59P | — |
| 401-90 | Thu PNG incl. Matrix cols 1–5 | ⬜ | Liam | Thu 11:59P | — |

<a id="is402"></a>
## IS 402 — Database — 86%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| 402-01 | Data discovery: all entities + fields | ✅ | Spencer | Thu 11:59P (draft Tue) | Entities in xlsx UNF tab and 33-table schema in srca_init.sql; merged (PR 2). Spencer review still open |
| 402-02 | 3NF Excel, one step per tab | 🟡 | Spencer | Thu 11:59P | Normalization xlsx on main (docs/is402). PR #78 open adds NORMALIZATION_REVIEW.md verifying all 5 tabs; Spencer sign-off pending |
| 402-03 | Surrogate keys on separate tab | 🟡 | Spencer | Thu 11:59P | Tab 5 verified in NORMALIZATION_REVIEW.md, which is in open PR #78 (not on main); human review pending |
| 402-04 | ERD: tables, fields, types | ✅ | Spencer | Tue + Thu 11:59P | SRCA_ERD.png/svg/html + dbml on main (PR 15); parity check 0 mismatches for 33 tables. Tue FigJam placement not provable here |
| 402-05 | ERD: relationships, cardinality, optionality | ✅ | Spencer | Tue + Thu 11:59P | ERD has Refs, nullability and one-to-one marks; parity script checks them (e1d06c1). FigJam copy still a human step |
| 402-06 | DDL script (create) | ✅ | Spencer | Thu 11:59P | srca_init.sql runs clean on empty PG16 and Neon (SQL_VERIFICATION.md). Ledger stops at 011; 012-015 not in it, 016 in open PR #87. PR #78 adds post-011 check |
| 402-07 | DML script (populate) | ✅ | Spencer | Thu 11:59P | Seeds in app/src/db/seeds/01_reference.sql and 02_demo_data.sql, also inlined in srca_init.sql; row counts logged |
| 402-08 | App reads DB via SQL (live stats) | ✅ | Spencer/Liam | Thu 11:59P | stats.js reads approved-only DB views with as-of date; used by routes/public/index.js and api/public.js; live-stats.test.js |
| 402-09 | App writes DB, full CRUD | 🟡 | Spencer/James/Parker | Wed 11:59P slice / Thu 11:59P | Implemented on main (CRM/field/CMS/users). Open PRs: #55-#58 drafts (CRUD_COVERAGE.md in #58), #78 (LIVE_CRUD_PROOF.sql). Live screenshot pending |
| 402-10 | Don't redo Excel/ERD/SQL as schema evolves | 🟡 | Spencer | Thu 11:59P | Baseline xlsx/ERD/SQL frozen at 001-011 on main. Open PRs: #78 (SCHEMA_DELTA.md, SQL_VERIFICATION §6), #87 (migration 016), #88 (HYBRID_SCHEMA_WORKLOG.md); review pending |
| 402-11 | Inquiry form fields (multi-selects normalized) | ✅ | Spencer | Thu 11:59P | inquiries, inquiry_pillars, inquiry_support_types in migration 005; form fields PRs 5 and 29; inquiry-form.test.js |
| 402-12 | Lite CRM entities (dedupe by email) | ✅ | Spencer | Thu 11:59P | contacts email UNIQUE (005), notes, owner, status; 013 contacts and note history, 015 follow-ups; CSV export; PRs 20, 25 merged |
| 402-13 | Field entry fields | ✅ | Spencer/James | Thu 11:59P | field_entries, field_entry_photos, consent_records in migrations 002/003 with GPS, review status; field-sync.test.js |
| 402-14 | Offline idempotency + conflict data | ✅ | James/Spencer | Thu 11:59P | client_submission_id UUID UNIQUE, version_number, field_entry_conflicts (008); field-sync.test.js. 10-entry airplane test not done |
| 402-15 | Pillars, projects, businesses | ✅ | Spencer/Liam | Thu 11:59P | pillars and projects_businesses tables (002) seeded and read by public pages and map pins |
| 402-16 | Stories, photos, consent (+guardian) | ✅ | Spencer/James | Thu 11:59P | media_assets and consent_records with guardian and withdrawn_at (003); withdraw route; PR 27 consent coverage still draft |
| 402-17 | Users, roles, MFA credentials | ✅ | Parker/Spencer | Thu 11:59P | users, roles, permissions, user_roles with viewer alias and TOTP columns (001, 009, 011); rbac and auth-mfa tests |
| 402-18 | CMS content + version history | ✅ | Spencer/Liam | Thu 11:59P | cms_sections, cms_revisions, accountability_documents, team_and_partners (004); draft, publish, rollback routes; cms.test.js |
| 402-19 | University board (or justify defer) | ✅ | Spencer/Liam | Thu 11:59P | university_challenges and university_applications tables in migration 005 (data covered). Board UI is plan 06, not built |
| 402-20 | AI triage/override/draft data | 🟡 | James/Spencer | Thu 11:59P | triage_rules, ai_settings, ai_call_logs, inquiry draft-reply columns (006); overrides go to audit_logs. No donor update tables yet (plan 07) |
| 402-21 | Audit log | ✅ | Parker/Spencer | Thu 11:59P | audit_logs table (001), logAudit used for CSV export and mutations; srca_app cannot update, delete or truncate it |
| 402-22 | DB roles + least-privilege grants | ✅ | Parker/Spencer | Thu 11:59P | Grants verified (8 checks), prod runs as srca_app via db:bootstrap (PR 13). Restore tested Dec 2: tonight's snapshot restored to a private copy, Available in about 3 to 4 min, all business row counts match prod as srca_app, copy deleted (`docs/is404/evidence/rds-restore-test-2026-12-02.md`) |

<a id="is403"></a>
## IS 403 — Class requirements — 71%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| 403-01 | Node.js + Express stack | ✅ | Parker | Thu 11:59P | Express 4 + Node 22 app on main (app/package.json, src/app.js); live at srca.life per docs/is404/IS404_PDF.md |
| 403-02 | Professional public landing page | 🟡 | Liam | Thu 11:59P | Home page built, live at srca.life. Header still text stand-in on main; logo SVGs and nav are in open PR #82 (not on main) |
| 403-03 | Staff login protects admin | ✅ | Parker | Thu 11:59P | requireLogin + requireAnyAdmin on all /admin routes; MFA; tests in rbac.test.js and auth-mfa.test.js |
| 403-04 | Live metric for logged-in staff | ✅ | Spencer | Thu 11:59P | Admin dashboard shows live DB counts (pending reviews, conflicts, open inquiries); views/admin/dashboard.ejs |
| 403-05 | Meaningful cookies | ✅ | Parker | Thu 11:59P | srca.sid session cookie (HttpOnly, Secure, SameSite lax, Postgres store) plus srca_mode and trusted-device cookies |
| 403-06 | External API (Map) | ✅ | Liam | Thu 11:59P | Public /map uses Leaflet 1.9.4 (cdnjs, pinned) with OpenStreetMap tiles and a text list fallback (public/js/map.js) |
| 403-07 | Full CRUD to PostgreSQL | ✅ | Spencer | Thu 11:59P | Create, read, update, delete in code: CRM inquiries, notes, accountability docs, CMS, users; tests cms, crm-contacts |
| 403-08 | Security best practices | 🟡 | Parker | Thu 11:59P | Implemented on main (Helmet, CSP script-src tightened, HSTS, CSRF, rate limits, param SQL, RBAC). Open: #75 hostile and role tests, #76 SECURITY.md; review pending |
| 403-09 | WCAG 2.2 AA | 🟡 | Liam | Thu 11:59P | Public pages clean (docs/design/ACCESSIBILITY_AUDIT.md on main). Open: #77 admin audit, #82 accessible map table, #85 reports. VoiceOver/Lighthouse and drafts #55-#58 pending |
| 403-10 | Responsive mobile + desktop | 🟡 | Liam | Thu 11:59P | Public 360px; 10/11 admin routes pass 360px check per ADMIN_A11Y_REPORT.md in open PR #77 (not on main); /admin/users overflows 360px; real-phone check pending |
| 403-11 | Offline capability (PWA) | 🟡 | James | Thu 11:59P | Built: field-app/sw.js, IndexedDB outbox, field-sync.test.js. Open PRs #41-#45 and #89 harden sync and add field docs. No 10-entry batch test or real-phone airplane run yet (08.4, 08.2) |
| 403-12 | Meaningful code comments | 🟡 | Parker | Thu 11:59P | Decision-explaining comments in app.js, middleware, routes and sw.js; no full pass across PWA sync and AI code yet |
| 403-13 | Zip source code | 🟡 | Parker | Thu 11:59P | scripts/make-submission-zip.sh is in open PR #79 (not on main); final ZIP waits for code freeze |
| 403-14 | Live URL ready for overnight probing | 🟡 | Parker | Thu 11:59P | Live at https://srca.life (EB Green, HTTPS). 404 and 500 handlers hide errors. Not submitted; hostile bad-input probing not done |

<a id="client"></a>
## Client features (IS 403 wishlist) — 74%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| CL-A01 | New logo: full + compact icon, legible small | 🟡 | Liam | Thu 11:59P | PR #82 open adds Brand Kit v2 logo SVGs (horizontal, short, flag/white) under app/public/img/brand; not on main. Hand redraw still in Figma. |
| CL-A02 | Both logos in color / black / white | 🟡 | Liam | Thu 11:59P | PR #82 open adds flag-color and white lockups; no black variant seen in its files. Not on main. |
| CL-A03 | AA palette + free web fonts | 🟡 | Liam | Thu 11:59P | Palette locked (flag colors); fonts in guide draft |
| CL-A04 | Photo style + respectful SI identity | 🟡 | Liam | Thu 11:59P | In brand guide draft |
| CL-A05 | Editable source + SVG/PNG/PDF, SR&C owns rights | ⚠️ | Liam | Thu 11:59P | Current icon from Design.com AI; redraw must replace it. PR #82 open adds SVG logos and favicons; editable source and rights note not on main. |
| CL-B01 | English, plain, icon-friendly UI | 🟡 | Liam | Thu 11:59P | Plain-English pages are built (app/src/views/public). Icon-friendly and low-literacy check not recorded yet. |
| CL-B02 | Headline numbers computed from approved entries | ✅ | Spencer | Thu 11:59P | stats.js reads approved-only DB views; live-stats.test.js; home and pillar pages show an as-of date. |
| CL-B03 | Home page | ✅ | Liam | Thu 11:59P | GET / renders public/home with live stats and CMS sections. |
| CL-B04 | About page | 🟡 | Liam | Thu 11:59P | /about live with CMS slots, but shows a placeholder notice until SR&C supplies its story. PRs #83, #55, #58 open (content structure, CMS sections, team table). |
| CL-B05 | Our Work page per pillar | ✅ | Liam | Thu 11:59P | GET /our-work/:pillar for education, water-shelter and jobs, with live stats and projects. |
| CL-B06 | Impact Map (interactive) | ✅ | Liam | Thu 11:59P | /map is live: Leaflet plus OpenStreetMap fed by /api/public/map (rounded pins). Uses Leaflet, not D3. PR #82 open adds accessible map table. |
| CL-B07 | Our Businesses profiles | ✅ | Liam | Thu 11:59P | GET /businesses lists business rows from the database (public/businesses.ejs). PR #56 open adds publication-safe profiles and detail view. |
| CL-B08 | Accountability page | ✅ | Liam | Thu 11:59P | GET /accountability shows public documents and live numbers; marked placeholder when none uploaded. PR #83 open refines honest content. |
| CL-B09 | Get Involved (3 paths) | ✅ | Liam | Thu 11:59P | /get-involved plus three pre-filled paths (donor, university, business) feeding the inquiry form. PR #84 open clarifies non-payment donor wording. |
| CL-B10 | University Project Board | ⚠️ | Liam/Spencer | Thu 11:59P | No public /university route or view on main; tables only. PR #58 open adds admin-only /admin/university. Plan 06 defaults to Phase 2. Decide build or defer before Thu. |
| CL-B11 | Contact page + named contact | ✅ | Liam | Thu 11:59P | GET /contact with the shared inquiry form and type picker. PR #83 open improves contact page content. |
| CL-B12 | Inquiry form fields | ✅ | Spencer | Thu 11:59P | Fields on main: country/state, role, support types, newsletter opt-in (PRs 5 and 29); tests inquiry-form.test.js. |
| CL-C01 | MFA for staff | ✅ | Parker | Thu 11:59P | TOTP setup and verify routes, 30-day trusted device, admin MFA reset. Tests auth-mfa.test.js, mfa-setup-race.test.js. |
| CL-C02 | 3-role RBAC (admin/editor/viewer) | ✅ | Parker | Thu 11:59P | Roles map to admin/editor/viewer (brief_alias); Viewer seeded. rbac.test.js: Viewer gets 403 on every CRM POST. |
| CL-C03 | Lite CRM in PostgreSQL | ✅ | Spencer | Thu 11:59P | CRM tables (005_crm.sql) with /admin/crm list, detail and intake views on main. |
| CL-C04 | CRM status workflow | ✅ | Spencer | Thu 11:59P | Status workflow New, Contacted, In Conversation, Partner-Donor, Closed via POST /admin/crm/:id/status. |
| CL-C05 | Notes, extra contacts, owner | ✅ | Spencer | Thu 11:59P | Notes (edit and delete), extra contacts, owner change and contact details edit on main; test crm-contacts.test.js. PR #73 open adds more contact fields and parity test. |
| CL-C06 | Filter by type/status/pillar/owner | ✅ | Spencer | Thu 11:59P | CRM list filters by type, status, pillar, owner and overdue. |
| CL-C07 | Admin-only CSV export | ✅ | Spencer/Parker | Thu 11:59P | GET /admin/crm/export.csv needs crm:view_financials, audit-logged. rbac.test.js: Viewer 403, Master Admin 200. PR #73 open adds more CSV columns. |
| CL-C08 | Auto-reply email | 🟡 | Spencer/Parker | Thu 11:59P | Receipt queued in the intake transaction (PR 23, email-outbox.test.js). Real SES send not proven; domain not set up. |
| CL-C09 | Staff notification email | 🟡 | Spencer/Parker | Thu 11:59P | Owner alert queued with the receipt (PR 23). Without SES it only logs; real send needs SES verified. |
| CL-C10 | Spam protection + rate limit | ✅ | Parker | Thu 11:59P | Honeypot drops bots; publicFormLimiter on POST /api/inquiries; CSRF check. Test triage.test.js:137. |
| CL-C11 | Dedupe submitters by email | ✅ | Spencer | Thu 11:59P | Contacts upserted by lower-cased email. triage.test.js: 30 inquiries dedupe to one contact per email. |
| CL-C12 | 5-business-day no-response flag | ✅ | Spencer | Thu 11:59P | 5-business-day Overdue badge, CRM filter and dashboard count. Auto-reply does not clear it. |
| CL-C13 | CMS for non-developers | ✅ | Spencer | Thu 11:59P | Staff Site Editor at /admin/site: draft, publish. Test cms.test.js: publishing changes the home page. PRs #55, #56, #57 open extend sections, preview, stories. |
| CL-C14 | CMS version history | ✅ | Spencer | Thu 11:59P | Revision history with rollback route; cms.test.js proves rollback restores the earlier text. PRs #55, #56, #57 open add history views for sections, businesses, stories. |
| CL-C15 | Story/photo consent tracking | ✅ | James/Spencer | Thu 11:59P | consent_records saved with field entries; /admin/consent lists them. Draft PR 27 would add full coverage checks. |
| CL-C16 | Guardian consent for children | ✅ | James/Spencer | Thu 11:59P | Child photo refused without guardian name and relationship. Test consent.test.js:140. |
| CL-C17 | Instant consent withdrawal | ✅ | Spencer | Thu 11:59P | One-click withdraw unpublishes photos in one transaction with audit row. Test consent.test.js:77. |
| CL-C18 | Field entry review queue | ✅ | Spencer | Thu 11:59P | /admin/review queue: approve, return, conflict keep-server, photo publish. Test field-sync.test.js:143. PR #57 open adds story editorial workflow. |
| CL-D01 | Mobile-first for cheap Android | 🟡 | James | Thu 11:59P | 48 px tap targets, installable PWA, field app 112,888 bytes. No 360 px or real-phone result recorded (plan 08.2). |
| CL-D02 | < 1 MB first load | 🟡 | James/Liam | Thu 11:59P | docs/field/PERF_RESULTS.md: /field 37.6 KB, / 98.7 KB, /map 181.9 KB, /contact 96.2 KB. Only 4 of 9 routes. PR #85 open adds a public performance report. |
| CL-D03 | Compress/resize images | 🟡 | James | Thu 11:59P | Phone resizes photos to 1280 px edge, 300 KB target, EXIF dropped (app/field-app/js/photos.js). Rubric needs a multi-MB before/after check: none yet. PR #43 open hardens it. |
| CL-D04 | Readable < 5 s on Slow 3G | 🟡 | James/Liam | Thu 11:59P | Public pages pass Slow 3G (4.5 s). /field first paint 6.244 s is a MISS (docs/field/PERF_RESULTS.md). PR #85 open adds report; PR #44 open adds modulepreload. Re-measure. |
| CL-D05 | No video/large downloads | ✅ | James | Thu 11:59P | No video, iframe or large media in views, public/ or field-app/ (Dec 2 workstream review). |
| CL-D06 | Installable PWA | ✅ | James | Thu 11:59P | app/field-app/manifest.webmanifest, icons and sw.js on main, HTTPS live. Real-phone install not yet shown. PR #44 open makes SW updates safer. |
| CL-D07 | Field entry capture schema | ✅ | James | Thu 11:59P | Field form and POST/PUT /api/field/entries on main with tests (field-sync.test.js). |
| CL-D08 | Offline save + auto sync | ✅ | James | Thu 11:59P | IndexedDB outbox plus sync with backoff; replay by client_submission_id makes one row (field-sync.test.js:81). PRs #41, #42, #89 open harden retry and saves. |
| CL-D09 | Resumable background photo upload | 🟡 | James | Thu 11:59P | Photos queue and retry one at a time via presign and complete routes. Not mid-file resumable; no real S3 run recorded. PRs #41 and #43 open fix retry and photo status. |
| CL-D10 | Offline conflict handling | ✅ | James | Thu 11:59P | Stale PUT gets 409, both versions saved, side-by-side picker (app/field-app/js/conflicts.js). Tests field-sync.test.js:107-200. PR #42 open adds edit protection. |
| CL-D11 | 10-entry airplane-mode test | ⚠️ | James | Thu 11:59P (Wed run) | Not run. 08.4 batch test file is uncommitted, no PR. PR #45 open adds an Android acceptance test doc only. Real-phone airplane run needed before Thu demo. |
| CL-E01 | AI inquiry triage | ✅ | James | Thu 11:59P | Rules triage saves type, pillar, value, spam, owner on every inquiry. Bedrock stays off. Spam with no links is missed. |
| CL-E02 | Triage override logging | 🟡 | James | Thu 11:59P | Overrides write TRIAGE_OVERRIDE audit rows on main. PR #71 open adds spam override, override report and tests; not merged. |
| CL-E03 | AI draft replies (never auto-sent) | 🟡 | James | Thu 11:59P | On main only a static template box in crm-detail.ejs. PR #69 open adds versioned reply drafts, manual approval and tests; not merged. |
| CL-E04 | AI donor updates linked to entries | 🟡 | James | Thu 11:59P | Nothing on main yet. PR #70 open adds donor fact sheets, donor-update route and service with approved-source snapshots; not merged. |
| CL-E05 | Human-in-the-loop gate | 🟡 | James | Thu 11:59P | Holds on main only because no AI output leaves SR&C. Approve step with who and when is in open PRs #69 and #70; not merged. |
| CL-E06 | No beneficiary PII / unconsented photos to AI | ✅ | James/Parker | Thu 11:59P | Scrubber sends categories and counts only; final gate in bedrock.js; pii-scrubber.test.js. Leak test covers 3 names. |
| CL-E07 | In-product AI docs (provider, data, cost, fallback) | 🟡 | James | Thu 11:59P | Facts are in docs/guidelines/EVALS.md and the admin AI settings page. docs/ai/AI_PRODUCT_SPEC.md is in open PR #72, not merged. |
| CL-E08 | 30-inquiry triage accuracy test | ✅ | James | Thu 11:59P | 30 labeled inquiries scored: rules get all four right on 19 of 30. Bedrock not run; the report says so. |
| CL-F01 | Build vs. buy analysis | 🟡 | Liam/Parker | Thu 11:59P | `docs/ops/BUILD_VS_BUY.md` is in open PR #79, not on main (review pending) |
| CL-F02 | Running costs + client ownership | 🟡 | Parker | Thu 11:59P | AWS cost table in docs/is404/IS404_PDF.md section 6. Still need COSTS.md with domain, SES, S3, AI and account hand-over. |
| CL-F03 | Audit log | 🟡 | Parker | Thu 11:59P | Audit rows written on main (app/src/middleware/audit.js). Governance viewer is in open draft PR #58; action filter and nav link in open draft PR #74. |
| CL-F04 | Short threat model | 🟡 | Parker | Thu 11:59P | Concise threat model is in docs/SECURITY.md in open PR #76, not on main (review pending) |
| CL-F05 | Daily backups + tested restore | ✅ | Parker | Thu 11:59P | Automated daily backups (7 days, encrypted) and a tested restore on Dec 2: snapshot restored to a private copy in about 3 to 4 min, row counts verified, cleaned up (`docs/is404/evidence/rds-restore-test-2026-12-02.md`) |
| CL-F06 | Privacy policy page | ✅ | Liam | Thu 11:59P | /privacy live (route plus privacy.ejs); PR 34 merged retention and AI wording. |
| CL-F07 | Form consent + data minimization | 🟡 | Spencer/Parker | Thu 11:59P | Consent required on every form (`inquiries.js`). `docs/ops/DATA_RETENTION_MATRIX.md` is in open PR #79, not on main (review pending) |
| CL-F08 | WCAG 2.2 AA verification | 🟡 | Liam | Thu 11:59P | Public pages pass axe (docs/design/ACCESSIBILITY_AUDIT.md). Admin report ADMIN_A11Y_REPORT.md is in open PR #77, not on main. Field app and PRs #55 to #58 pending. |
| CL-F09 | SPF / DKIM / DMARC | 🟡 | Parker | Thu 11:59P | Route 53 zone live; SES domain verified but account in sandbox (docs/is404/evidence/prod-verify-2026-12-01-1635.md). SPF, DKIM, DMARC not confirmed; steps in docs/admin/EMAIL_RUNBOOK.md. |
| CL-F10 | Handoff docs (admin guide, README, runbook) | 🟡 | Parker/Liam | Thu 11:59P | app/README.md and docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md on main. ADMIN_GUIDE.md and ADMIN_RUNBOOK.md in open draft PR #59; manifest in PR #79; stack review in PR #81. |
| CL-F11 | Non-developer acceptance test | 🟡 | Liam/Spencer | Thu 11:59P | `docs/ops/NON_DEV_ACCEPTANCE_TEST.md` script is in open PR #77, not on main; human staff run pending |
| CL-F12 | Problem-first scoping + extra mile | ✅ | All | Thu 11:59P / Fri 3P | Matrix col 2 + CRM follow-up tasks (PR `#25` merged on `main`) |

<a id="is404"></a>
## IS 404 — Infrastructure — 87%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| 404-01 | Team owns AWS charges | 🟡 | Parker | Ongoing | Budget aws-course-cost-budget ($100/mo) is only stated in IS404_PDF.md:13,174; no budget screenshot or CLI output in evidence/. Parker should capture one. |
| 404-02 | Least privilege (IAM, SGs) | 🟡 | Parker | Thu 11:59P | eb-instance-role.txt, post-deploy-hardening.txt:6 show least privilege. rds-sg-ingress.txt is stale: DbSg 5432 source changed 14:40 (prod-verify-2026-12-01-1635.md). Demo password and MFA check queued Thu. |
| 404-03 | Region justification | ✅ | Parker | Thu 11:59P | Sydney vs US justification written in IS404_PDF.md:101 (PDF not exported yet). |
| 404-04 | AZ choice + count (2+) | ✅ | Parker | Thu 11:59P | 2a and 2b justified in IS404_PDF.md:102; subnets in evidence/vpc-subnets.txt:7-10. |
| 404-05 | Custom VPC, not 10.10.0.0/16 | ✅ | Parker | Thu 11:59P | VPC 10.20.0.0/16, not default: evidence/vpc-subnets.txt:3; srca-vpc.yaml. cfn-drift.txt:4 IN_SYNC is from 12:08, stale after the 14:40 DbSg change. CloudShell paste pending (404-19). |
| 404-06 | Subnets across 2+ AZs | ✅ | Parker | Thu 11:59P | 2 public + 2 private subnets in 2a/2b, no NAT: evidence/vpc-subnets.txt:7-14. CloudShell paste pending (404-18). |
| 404-07 | App on Elastic Beanstalk in VPC | ✅ | Parker | Thu 11:59P | srca-prod Ready/Green on srca.life: evidence/eb-environment.txt:6-7; post-deploy-hardening.txt:7 (14:03 smoke, HTTP 301). |
| 404-08 | Load-balanced, 2+ AZs | ✅ | Parker | Thu 11:59P | ALB in 2a+2b, ASG min 1 max 2: lb-listeners.txt:4,15, eb-environment.txt:22. 01_node.config on main says MaxSize 1; PR #30 (align) was merged then reverted by #86, on hold for Thursday. |
| 404-09 | Custom domain | 🟡 | Parker | Thu 11:59P | Cert covers srca.life and www (lb-listeners.txt:12-13); prod-verify-2026-12-01-1635.md:27 says the hosted zone exists. No Route 53 record list in evidence/. Add a sanitized list-resource-record-sets. |
| 404-10 | HTTPS with valid cert | ✅ | Parker | Thu 11:59P | ACM cert for srca.life + www.srca.life (no wildcard) ISSUED; TLS 1.3/1.2 on ALB 443: evidence/lb-listeners.txt:8,12-13. |
| 404-11 | HTTP → HTTPS redirect | ✅ | Parker | Thu 11:59P | ALB 80 to 301 HTTPS: lb-listeners.txt:9; Express www-to-apex 301 (PR #40) live. Smoke 13/14 on Dec 1: redirect Location keeps :443 (prod-verify-2026-12-01-1635.md:18). 01_node.config:83-98. |
| 404-12 | RDS PostgreSQL connected | ✅ | Parker/Spencer | Thu 11:59P | srca-db PG 16.13 private, encrypted: evidence/rds-srca-db.txt:3-6; app connected as srca_app (eb-env-var-names.txt:26, hardening.txt:5). |
| 404-13 | DB creds in Secrets Manager | ✅ | Parker | Thu 11:59P | srca/app secret read by instance role (eb-instance-role.txt:9-14); loadSecrets.js:65-67 reads it at boot; RDS master secret in Secrets Manager. PR #4. |
| 404-14 | Beanstalk env props → secret | ✅ | Parker | Thu 11:59P | APP_SECRET_ARN only; DB_SECRET_ARN removed 13:54 (post-deploy-hardening.txt:5). eb-env-var-names.txt is the older baseline that still lists it. |
| 404-15 | Merged PR feature → main | ✅ | Parker | Thu 11:59P | PR #1 feature/app-scaffold merged to main; more IS 404 PRs merged (#18, #21, #24, #26, #31-33, #40, #47-49, #51, #54, #60, #61) per IS404_PDF.md:52. |
| 404-16 | PDF: live URL | ✅ | Parker | Thu 11:59P | Live URL srca.life linked in IS404_PDF.md:3,51. PDF itself not exported yet; recheck at export. |
| 404-17 | PDF: full saved config text | 🟡 | Parker | Thu 11:59P | Section 1.1 is still a placeholder (IS404_PDF.md:56-61). Parker runs eb config save per Appendix A.2 and pastes, masked. |
| 404-18 | PDF: describe-subnets output | 🟡 | Parker | Thu 11:59P | Section 1.2 is still a placeholder (IS404_PDF.md:63-70). Run Appendix A.1 describe-subnets in CloudShell and paste. Baseline: vpc-subnets.txt. |
| 404-19 | PDF: describe-vpcs output | 🟡 | Parker | Thu 11:59P | Section 1.2 JSON is still a placeholder (IS404_PDF.md:72-76). Run Appendix A.1 describe-vpcs in CloudShell and paste. |
| 404-20 | PDF: RDS table screenshot | 🟡 | Parker | Thu 11:59P | Section 1.3 screenshot is still a placeholder (IS404_PDF.md:84-91). Take the uncropped RDS table per Appendix A.3. Text proof: rds-srca-db.txt. |
| 404-21 | PDF: merged PR link | ✅ | Parker | Thu 11:59P | PR #1 URL in IS404_PDF.md:52; PR #1 shows MERGED in gh pr list. |
| 404-22 | PDF: trust statement | ✅ | Parker | Thu 11:59P | Trust summary written at IS404_PDF.md:97-98 (PDF not exported yet). |
| 404-23 | PDF: security list | ✅ | Parker | Thu 11:59P | Security list written at IS404_PDF.md:104-109, backed by evidence/ files. Demo password and MFA check still queued Thu. |
| 404-24 | PDF: reliability list | ✅ | Parker | Thu 11:59P | Reliability list written at IS404_PDF.md:111-115, incl. honest single-AZ tradeoff. |
| 404-25 | PDF: scalability list | ✅ | Parker | Thu 11:59P | Scalability list written at IS404_PDF.md:117-120. |
| 404-26 | PDF: labeled architecture diagram | ✅ | Parker | Thu 11:59P (Tue draft) | diagrams/architecture.png embedded at IS404_PDF.md:126 with a staleness note at :128; architecture-overview.png on main (PR #60). PR #67 open adds a fuller diagram. PRs #14, #26. |
| 404-27 | PDF: traffic flow | ✅ | Parker | Thu 11:59P | Traffic flow written at IS404_PDF.md:132-136. |
| 404-28 | PDF: health + troubleshooting | ✅ | Parker | Thu 11:59P | Health and troubleshooting at IS404_PDF.md:140-152; /health exists (app/src/app.js:115); live check in post-deploy-hardening.txt:5,7. |
| 404-29 | PDF: DB roles + grants | ✅ | Parker | Thu 11:59P | Roles and grants table at IS404_PDF.md:163-167; matches applyGrants (bootstrap.js:159-185); migrations 013-015 exist. |
| 404-30 | PDF: monthly cost range + assumptions | ✅ | Parker | Thu 11:59P | Cost table about $65-75/mo with assumptions at IS404_PDF.md:171-190. |
| 404-31 | EC: CloudFormation VPC (+1) | 🟡 | Parker | Thu 11:59P | srca-vpc.yaml deployed; cfn-drift.txt:30 IN_SYNC 13/13 is from 12:08, stale after the 14:40 DbSg change. Template text not yet in the PDF (IS404_PDF.md:199 appendix pending). |

<a id="pres"></a>
## Presentation + cross-cutting — 48%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| PRES-01 | Recheck room/time Fri AM | ⬜ | Liam | Fri AM | TNRB 1216 |
| PRES-02 | KPMG lunch | ⬜ | All | Fri 11:30A | — |
| PRES-03 | Business professional dress | ⬜ | All | Fri 3P | — |
| PRES-04 | Fit in 20 minutes | ⬜ | Spencer | Fri 3P | Two timed rehearsals |
| PRES-05 | Problem-centered story | 🟡 | Liam | Fri 3P | Story drafted in direction memo; deck outline slides 1-3 in open PR #80. Not rehearsed. |
| PRES-06 | Public site demo | 🟡 | Liam | Fri 3P | Public site live at srca.life (IS404_PDF.md:19). Click-by-click demo script in open PR #80 (DEMO_SCRIPT.md). Timed rehearsal not done. |
| PRES-07 | Admin site demo | 🟡 | Spencer/Parker | Fri 3P | Admin site built (app/src/routes/admin: CRM, follow-ups, review) and live. Demo script in open PR #80 (DEMO_SCRIPT.md). Rehearsal not done. |
| PRES-08 | Offline field demo | 🟡 | James | Fri 3P | Field PWA built (app/field-app), server sync tests, slow-3G bytes in docs/field/PERF_RESULTS.md (/field misses 5 s). No real-phone airplane run yet. |
| PRES-09 | Scope-change justification | 🟡 | Liam | Fri 3P | Scope-decisions slide 10 in deck outline, open PR #80 (docs/presentation/DECK_OUTLINE.md). Slide not built. |
| PRES-10 | Stand-out plan executed | ⬜ | All | Fri 3P | — |
| PRES-11 | Handoff: architecture | 🟡 | Parker | Fri 3P | Architecture diagram on main: docs/is404/diagrams/architecture.png (PRs 14, 26). Full diagram PR #67 and outline slide 9 in PR #80 open. Slide not built. |
| PRES-12 | Handoff: data flow | 🟡 | Parker/Spencer | Fri 3P | Data-flow diagram on main: docs/is404/diagrams/data-flow.png and traffic flow in IS404_PDF.md section 3. Slide not built yet. |
| PRES-13 | Handoff: extensibility + build vs buy | 🟡 | Parker/Liam | Fri 3P | Build-vs-buy doc in open PR #79 (docs/ops/BUILD_VS_BUY.md); Q&A answer in PR #80. Extensibility slide not built. |
| PRES-14 | Handoff: accounts + ownership | ⬜ | Parker | Fri 3P | srca.life moves to SR&C at handoff |
| PRES-15 | Handoff: monthly costs | 🟡 | Parker/James | Fri 3P | Itemized cost table with assumptions in docs/is404/IS404_PDF.md section 6 (line 148). Not yet on a slide. |
| PRES-16 | Handoff: honest finished vs not | 🟡 | Spencer | Fri 3P | Honest status slide 11 in deck outline, open PR #80. Slide not built; must be refreshed before Friday. |
| PRES-17 | Q&A: overnight-informed defense | 🟡 | All | Fri 3P | Q&A bank drafted in open PR #80 (docs/presentation/QA_BANK.md). Overnight-probe answers still to add Thu night. |
| PRES-18 | Q&A: everyone explains every layer | 🟡 | All | Fri 3P | Cross-layer Q&A bank in open PR #80 (docs/presentation/QA_BANK.md). Cross-layer drill Thu/Fri not yet held. |
| PRES-19 | Deliberation + feedback etiquette | ⬜ | All | Fri 3P | — |
| AI-01 | Keyboard rule (outsiders advise only) | 🟡 | All | Ongoing | Following; continuous |
| AI-02 | Own and test all AI output | 🟡 | All | Ongoing | Accuracy test on 30 inquiries (docs/ai/AI_ACCURACY_REPORT.md, rules 19/30). App test suite in app/tests. Bedrock not run. Friday Q&A pending. |
| AI-03 | Disclosure: tools used | 🟡 | James | Thu 11:59P | Draft tools table in docs/AI_DISCLOSURE_DRAFT.md on main is stale (says app not deployed). Updated version in open PR #80. Not submitted. |
| AI-04 | Disclosure: what AI produced | 🟡 | James | Thu 11:59P | Draft lists AI outputs per tool (AI_DISCLOSURE_DRAFT.md section 1). Refresh for newer PRs is in open PR #80. Submit Thu. |
| AI-05 | Disclosure: what we did without AI | 🟡 | James | Thu 11:59P | Draft section 2 lists work done without AI; PR #80 open refreshes it. Human-only AWS and test items still in progress. Not submitted. |
| AI-06 | Disclosure: decisions + review/testing | 🟡 | James/Liam | Thu 11:59P | Decisions and review/testing in draft sections 2-3 on main. PR #80 open refreshes test counts and adds team sign-off. Counts need Thu refresh. Not submitted. |
| AI-07 | Keep disclosure separate from product AI docs | 🟡 | James | Thu 11:59P | In-product AI is section 4 of the draft plus docs/ai/AI_ACCURACY_REPORT.md (30 inquiries). Open PR #72 adds AI_PRODUCT_SPEC.md; no monthly cost estimate yet. |
| SVC-01 | Service pitch submitted (1 page) | ✅ | Liam | Mon 2P | Simpli Soap PDF in docs/; confirm portal receipt |
| SVC-02 | Section 1: the person | ✅ | All | Mon 2P | — |
| SVC-03 | Section 2: the problem | ✅ | All | Mon 2P | — |
| SVC-04 | Section 3: the solution | ✅ | All | Mon 2P | — |
| SVC-05 | Tech works on cheap Android | ✅ | All | Mon 2P | — |
| SVC-06 | Section 4: local fit | ✅ | All | Mon 2P | — |
| SVC-07 | Section 5: sustainability + jobs | ✅ | All | Mon 2P | — |
| SVC-08 | Section 6: SR&C's role | ✅ | All | Mon 2P | — |
| XCT-01 | All on INTEX portal + #intex | 🟡 | All | Mon | Confirm all 4 signed in |
| XCT-02 | FigJam team number 4-07 | ✅ | Liam | Mon 11:59P | Fixed |
| XCT-03 | Cross-class overlap rule | ⬜ | Liam/Spencer/Parker | Tue–Thu | Same as 401-08 |
| XCT-04 | English, plain, icon-friendly | ⬜ | Liam/Spencer/James | Thu 11:59P | — |
| XCT-05 | Impact numbers from approved data | 🟡 | Liam/Spencer/James | Thu 11:59P | Test proves home numbers use approved entries only (app/tests/live-stats.test.js). Not yet checked on live srca.life. |
| XCT-06 | Submit live URL (custom DNS, HTTPS) | 🟡 | Parker/Liam | Thu 11:59P | srca.life live on HTTPS with custom DNS (IS404_PDF.md:19-22, evidence/lb-listeners.txt). Portal submission is Thu. |
| XCT-07 | All Thu turn-ins clean | ⬜ | All | Thu 11:59P | Submit by 9 PM target |
| XCT-08 | All-developer, ~40 h each | 🟡 | Spencer | Mon–Thu | On track; log on Trello |
| XCT-09 | Peer evaluations | ⬜ | All | Fri 11:59P | — |

<a id="brand"></a>
## Branding (brand-kit checklist) — 87%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| BR-01 | 3–5 concept directions | ✅ | Liam | Tue midday | Round 1: 5 directions (round1-compare.html) |
| BR-02 | Pick a direction | ✅ | Liam | Tue midday | Round 2: Water Close to Home (runner-up People Rising) |
| BR-03 | Name rule: SR&C in brand, srca.life in domain | ✅ | All | Mon | Living docs renamed |
| BR-04 | Brand story / name meaning research | ✅ | Parker | Mon | NAME_MEANING + SOLOMON_STORY + Sol review |
| BR-05 | Palette = flag colors locked | ✅ | Team | Tue | Navy/blue/green/lagoon; yellow accent only |
| BR-06 | AA contrast pairs documented | ✅ | Liam | Tue midday | Contrast matrix in brand-kit-v2/foundations/color.html on main; QA_REPORT.md (Nov 30) recomputed all 167 cells and matched. |
| BR-07 | Fonts (heading + body, free) + system fallback | ✅ | Liam | Tue midday | League Spartan, Fraunces and Montserrat (free, SIL OFL), system font in field app: brand-kit-v2/foundations/typography.html and README.md. |
| BR-08 | Photo style guide (consent-first) | ✅ | Liam | Tue midday | Consent-first photo guide: brand-kit-v2/guidelines/photo.html (no children as main image, captions, EXIF/GPS removal, size limits). |
| BR-09 | Full logo color/black/white | ✅ | Liam/Parker | Tue midday | Full logo in color, black, white on main: brand-kit-v2/assets/logo/svg (23 lockups). Not in the app until PR #82. |
| BR-10 | Compact icon color/black/white, works at 16 px | 🟡 | Liam/Parker | Tue midday | Icon in color, black, white on main (brand-kit-v2/assets/logo/svg). QA_REPORT.md: 16 px favicon softens, left unchanged. Not signed off. |
| BR-11 | Brand guide drafted | ✅ | Liam | Tue midday | Brand guide done: docs/branding/brand-kit-v2/index.html, QA-checked in QA_REPORT.md (0 broken links). |
| BR-12 | Applied previews (site header, app icon, share card) | ✅ | Liam | Tue | docs/branding/mockups (7 previews) |
| BR-13 | Exports: SVG, PNG (32/180/512), PDF, source | ✅ | Liam | Thu | SVG, PDF, PNG 512/1024/2048 and editable source in brand-kit-v2/assets; favicon 16/32/48, 180 apple-touch, 192/512 android in assets/favicon. |
| BR-14 | Phone + 1-color printer proof, staff check | ⬜ | Liam | Tue | — |
| BR-15 | Ask SR&C if flag colors fit a nonprofit | 🟡 | Liam | Tue | Question queued for Devin |

## Update rule
- Flip a status only with evidence, then re-run the counts (Area % and Overall %) and mirror the headline numbers into [`COMMAND_CENTER.md`](COMMAND_CENTER.md).
