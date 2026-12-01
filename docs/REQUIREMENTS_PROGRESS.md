# SR&C INTEX — Requirements Progress (Team 4-07)

Last updated: **Mon Nov 30, evening** (app scaffold being built right now). Source of truth for requirement text: [`rubric/`](rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md). Day-to-day tracker: [`COMMAND_CENTER.md`](COMMAND_CENTER.md) · build boxes: [`BUILD_COMMAND_CENTER.md`](BUILD_COMMAND_CENTER.md).

## TL;DR
- **Overall: 25%** of all 266 graded requirements (43 ✅ · 46 🟡 · 170 ⬜ · 7 ⚠️). Monday IS 401 work is basically done; the app itself is **not built yet** (scaffold started tonight).
- **Tonight's #1 risk:** Monday PNG + FigJam/Trello links not submitted yet (401-43 to 401-45) — Liam, by **11:30 PM**. Trello burndown **35 / 176** pts.
- **Next gate:** Tue 11:59 PM hello-world on **https://srca.life** writing to RDS. AWS step 0–1 (account security + srca.life → Route 53) in progress.

| Area | Progress | Items | ✅ | 🟡 | ⬜ | ⚠️ |
|---|---|---:|---:|---:|---:|---:|
| [IS 401 — Project mgmt & design](#is401) | `████████░░░░░░░░░░░░` **43%** | 90 | 34 | 9 | 41 | 6 |
| [IS 402 — Database](#is402) | `███░░░░░░░░░░░░░░░░░` **16%** | 22 | 0 | 7 | 15 | 0 |
| [IS 403 — Class requirements](#is403) | `█░░░░░░░░░░░░░░░░░░░` **7%** | 14 | 0 | 2 | 12 | 0 |
| [Client features (IS 403 wishlist)](#client) | `██░░░░░░░░░░░░░░░░░░` **13%** | 66 | 0 | 17 | 48 | 1 |
| [IS 404 — Infrastructure](#is404) | `█░░░░░░░░░░░░░░░░░░░` **10%** | 31 | 0 | 6 | 25 | 0 |
| [Presentation + cross-cutting](#pres) | `█████░░░░░░░░░░░░░░░` **27%** | 43 | 9 | 5 | 29 | 0 |
| [Branding (brand-kit checklist)](#brand) | `█████████████░░░░░░░` **67%** | 15 | 7 | 6 | 2 | 0 |
| **Overall (266 graded)** | `████░░░░░░░░░░░░░░░░` **25%** | 266 | 43 | 46 | 170 | 7 |

**How each % is computed**
- Each requirement scores **✅ done = 1 · 🟡 in progress = 0.5 · ⬜ not started = 0 · ⚠️ at risk = 0**. Area % = sum ÷ number of items. Overall % = sum over all 266 graded items ÷ 266 (every item counts once, unweighted).
- ✅ only when the evidence exists (on the board, in the repo, or submitted). 🟡 = someone is working on it or a concrete design/plan artifact exists. ⚠️ = not done and close to its deadline, or blocked.
- **Branding** is a 15-item brand-kit checklist from [`BRAND_BRIEF.md`](branding/BRAND_BRIEF.md) and is *not* in the overall (its graded parts are CL-A01–A05). The branding studio's own weighted estimate is **~78%**; this strict count is lower because the logo redraw and exports aren't finished.
- Bars: 20 blocks, 5% each, rounded down. These are progress counts, not grades — for grades use the self-grading scorecard in the rubric.

**Legend:** ✅ done · 🟡 in progress · ⬜ not started · ⚠️ at risk. Due times are MST (`11:59P` = 11:59 PM).

<a id="is401"></a>
## IS 401 — Project mgmt & design — 43%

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
| 401-53 | ERD on Tue FigJam | ⬜ | Spencer | Tue 11:59P | Schema session Tue 9 AM |
| 401-54 | System architecture diagram | 🟡 | Parker | Tue 11:59P | Spencer AWS plan + decisions ready to draw |
| 401-55 | Data flow diagram | ⬜ | Parker/James | Tue 11:59P | Offline-sync design exists; not drawn |
| 401-56 | Tue PNG export | ⬜ | Liam | Tue 11:59P | Due regardless of AWS |
| 401-57 | Wed burndown shot before work | ⬜ | Liam | Wed AM | — |
| 401-58 | Wed sprint goal | ⬜ | Liam | Wed 11:59P | — |
| 401-59 | Wed backlog shot before work | ⬜ | Liam/Spencer | Wed AM | — |
| 401-60 | 5-page review: annotated desktop | ⬜ | Liam | Wed 11:59P | Needs deployed pages |
| 401-61 | 5-page review: mobile shots | ⬜ | James/Liam | Wed 11:59P | — |
| 401-62 | 5-page review: Lighthouse a11y | ⬜ | Liam | Wed 11:59P | — |
| 401-63 | 5-page review: errors caught/not | ⬜ | Parker/Spencer | Wed 11:59P | — |
| 401-64 | 5-page review: heuristics | ⬜ | Liam/James | Wed 11:59P | — |
| 401-65 | Working page: live URL | ⬜ | Parker/Spencer | Wed 11:59P | Needs hello-world on srca.life Tue night |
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
## IS 402 — Database — 16%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| 402-01 | Data discovery: all entities + fields | 🟡 | Spencer | Thu 11:59P (draft Tue) | James's 3 specs + repo plan list tables; merge Tue |
| 402-02 | 3NF Excel, one step per tab | ⬜ | Spencer | Thu 11:59P | Tue after schema session |
| 402-03 | Surrogate keys on separate tab | ⬜ | Spencer | Thu 11:59P | Own tab only |
| 402-04 | ERD: tables, fields, types | ⬜ | Spencer | Tue + Thu 11:59P | Also on Tue FigJam |
| 402-05 | ERD: relationships, cardinality, optionality | ⬜ | Spencer | Tue + Thu 11:59P | — |
| 402-06 | DDL script (create) | ⬜ | Spencer | Thu 11:59P | `schema.sql` target Tue noon |
| 402-07 | DML script (populate) | ⬜ | Spencer | Thu 11:59P | Seeds folder planned |
| 402-08 | App reads DB via SQL (live stats) | ⬜ | Spencer/Liam | Thu 11:59P | services/stats.js planned |
| 402-09 | App writes DB, full CRUD | ⬜ | Spencer/James/Parker | Wed 11:59P slice / Thu 11:59P | — |
| 402-10 | Don't redo Excel/ERD/SQL as schema evolves | 🟡 | Spencer | Thu 11:59P | Rule adopted: build once Tue |
| 402-11 | Inquiry form fields (multi-selects normalized) | ⬜ | Spencer | Thu 11:59P | — |
| 402-12 | Lite CRM entities (dedupe by email) | ⬜ | Spencer | Thu 11:59P | 005_crm migration planned |
| 402-13 | Field entry fields | 🟡 | Spencer/James | Thu 11:59P | Drafted in Field PWA spec |
| 402-14 | Offline idempotency + conflict data | 🟡 | James/Spencer | Thu 11:59P | UUID + version/409 design done |
| 402-15 | Pillars, projects, businesses | ⬜ | Spencer/Liam | Thu 11:59P | — |
| 402-16 | Stories, photos, consent (+guardian) | 🟡 | Spencer/James | Thu 11:59P | 003_media_consent planned; S3 decided |
| 402-17 | Users, roles, MFA credentials | 🟡 | Parker/Spencer | Thu 11:59P | RBAC spec drafted; add Viewer role |
| 402-18 | CMS content + version history | ⬜ | Spencer/Liam | Thu 11:59P | First to cut if behind |
| 402-19 | University board (or justify defer) | ⬜ | Spencer/Liam | Thu 11:59P | — |
| 402-20 | AI triage/override/draft data | 🟡 | James/Spencer | Thu 11:59P | AI guardrails spec drafted |
| 402-21 | Audit log | ⬜ | Parker/Spencer | Thu 11:59P | middleware/audit.js planned |
| 402-22 | DB roles + least-privilege grants | ⬜ | Parker/Spencer | Thu 11:59P | Card deferred to Tue planning |

<a id="is403"></a>
## IS 403 — Class requirements — 7%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| 403-01 | Node.js + Express stack | 🟡 | Parker | Thu 11:59P | Decided; repo scaffold in progress (feature/app-scaffold) |
| 403-02 | Professional public landing page | ⬜ | Liam | Thu 11:59P | UI on hold until logo |
| 403-03 | Staff login protects admin | ⬜ | Parker | Thu 11:59P | Gate Wed 10 AM |
| 403-04 | Live metric for logged-in staff | ⬜ | Spencer | Thu 11:59P | — |
| 403-05 | Meaningful cookies | ⬜ | Parker | Thu 11:59P | Postgres-backed sessions |
| 403-06 | External API (Map) | ⬜ | Liam | Thu 11:59P | D3 map library decided Tue 9 |
| 403-07 | Full CRUD to PostgreSQL | ⬜ | Spencer | Thu 11:59P | — |
| 403-08 | Security best practices | ⬜ | Parker | Thu 11:59P | Helmet, param SQL, CSRF, rate limit planned |
| 403-09 | WCAG 2.2 AA | ⬜ | Liam | Thu 11:59P | — |
| 403-10 | Responsive mobile + desktop | ⬜ | Liam | Thu 11:59P | — |
| 403-11 | Offline capability (PWA) | 🟡 | James | Thu 11:59P | Design done (Dexie outbox); build starts Tue |
| 403-12 | Meaningful code comments | ⬜ | Parker | Thu 11:59P | — |
| 403-13 | Zip source code | ⬜ | Parker | Thu 11:59P | — |
| 403-14 | Live URL ready for overnight probing | ⬜ | Parker | Thu 11:59P | — |

<a id="client"></a>
## Client features (IS 403 wishlist) — 13%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| CL-A01 | New logo: full + compact icon, legible small | 🟡 | Liam | Thu 11:59P | Being redrawn by hand in Figma |
| CL-A02 | Both logos in color / black / white | 🟡 | Liam | Thu 11:59P | Lockups follow the redraw |
| CL-A03 | AA palette + free web fonts | 🟡 | Liam | Thu 11:59P | Palette locked (flag colors); fonts in guide draft |
| CL-A04 | Photo style + respectful SI identity | 🟡 | Liam | Thu 11:59P | In brand guide draft |
| CL-A05 | Editable source + SVG/PNG/PDF, SR&C owns rights | ⚠️ | Liam | Thu 11:59P | Current icon from Design.com AI; redraw must replace it |
| CL-B01 | English, plain, icon-friendly UI | ⬜ | Liam | Thu 11:59P | Decided; not built |
| CL-B02 | Headline numbers computed from approved entries | ⬜ | Spencer | Thu 11:59P | Faculty will add an entry + refresh |
| CL-B03 | Home page | ⬜ | Liam | Thu 11:59P | — |
| CL-B04 | About page | ⬜ | Liam | Thu 11:59P | Placeholder card deferred to Tue |
| CL-B05 | Our Work page per pillar | ⬜ | Liam | Thu 11:59P | — |
| CL-B06 | Impact Map (interactive) | ⬜ | Liam | Thu 11:59P | D3 pending |
| CL-B07 | Our Businesses profiles | ⬜ | Liam | Thu 11:59P | — |
| CL-B08 | Accountability page | ⬜ | Liam | Thu 11:59P | — |
| CL-B09 | Get Involved (3 paths) | ⬜ | Liam | Thu 11:59P | — |
| CL-B10 | University Project Board | ⬜ | Liam/Spencer | Thu 11:59P | Likely scope cut; justify |
| CL-B11 | Contact page + named contact | ⬜ | Liam | Thu 11:59P | — |
| CL-B12 | Inquiry form fields | ⬜ | Spencer | Thu 11:59P | — |
| CL-C01 | MFA for staff | 🟡 | Parker | Thu 11:59P | Decided: TOTP, once per new device, revocable trust |
| CL-C02 | 3-role RBAC (admin/editor/viewer) | 🟡 | Parker | Thu 11:59P | RBAC spec drafted; map 6 roles → 3, add Viewer |
| CL-C03 | Lite CRM in PostgreSQL | ⬜ | Spencer | Thu 11:59P | — |
| CL-C04 | CRM status workflow | ⬜ | Spencer | Thu 11:59P | — |
| CL-C05 | Notes, extra contacts, owner | ⬜ | Spencer | Thu 11:59P | — |
| CL-C06 | Filter by type/status/pillar/owner | ⬜ | Spencer | Thu 11:59P | — |
| CL-C07 | Admin-only CSV export | ⬜ | Spencer/Parker | Thu 11:59P | — |
| CL-C08 | Auto-reply email | ⬜ | Spencer/Parker | Thu 11:59P | SES on srca.life planned |
| CL-C09 | Staff notification email | ⬜ | Spencer/Parker | Thu 11:59P | — |
| CL-C10 | Spam protection + rate limit | ⬜ | Parker | Thu 11:59P | — |
| CL-C11 | Dedupe submitters by email | ⬜ | Spencer | Thu 11:59P | — |
| CL-C12 | 5-business-day no-response flag | ⬜ | Spencer | Thu 11:59P | Moved to Must |
| CL-C13 | CMS for non-developers | ⬜ | Spencer | Thu 11:59P | First to cut if behind |
| CL-C14 | CMS version history | ⬜ | Spencer | Thu 11:59P | — |
| CL-C15 | Story/photo consent tracking | ⬜ | James/Spencer | Thu 11:59P | — |
| CL-C16 | Guardian consent for children | ⬜ | James/Spencer | Thu 11:59P | — |
| CL-C17 | Instant consent withdrawal | ⬜ | Spencer | Thu 11:59P | services/consent.js planned |
| CL-C18 | Field entry review queue | ⬜ | Spencer | Thu 11:59P | Spine gate Wed 2 PM |
| CL-D01 | Mobile-first for cheap Android | ⬜ | James | Thu 11:59P | — |
| CL-D02 | < 1 MB first load | ⬜ | James/Liam | Thu 11:59P | Target < 300 KB field app |
| CL-D03 | Compress/resize images | 🟡 | James | Thu 11:59P | Decided: 150–300 KB on phone, strip EXIF |
| CL-D04 | Readable < 5 s on Slow 3G | ⬜ | James/Liam | Thu 11:59P | — |
| CL-D05 | No video/large downloads | ⬜ | James | Thu 11:59P | — |
| CL-D06 | Installable PWA | ⬜ | James | Thu 11:59P | — |
| CL-D07 | Field entry capture schema | 🟡 | James | Thu 11:59P | Field PWA spec drafted |
| CL-D08 | Offline save + auto sync | 🟡 | James | Thu 11:59P | Outbox + UUID idempotency designed |
| CL-D09 | Resumable background photo upload | ⬜ | James | Thu 11:59P | S3 presigned decided |
| CL-D10 | Offline conflict handling | 🟡 | James | Thu 11:59P | Version + 409 + side-by-side picker designed |
| CL-D11 | 10-entry airplane-mode test | ⬜ | James | Thu 11:59P (Wed run) | Demo centerpiece |
| CL-E01 | AI inquiry triage | 🟡 | James | Thu 11:59P | Spec + rules-first; Bedrock switch ships off |
| CL-E02 | Triage override logging | 🟡 | James | Thu 11:59P | In AI spec |
| CL-E03 | AI draft replies (never auto-sent) | ⬜ | James | Thu 11:59P | May defer (decide Wed night) |
| CL-E04 | AI donor updates linked to entries | ⬜ | James | Thu 11:59P | May defer; $0 fact sheet fallback |
| CL-E05 | Human-in-the-loop gate | 🟡 | James | Thu 11:59P | In AI spec |
| CL-E06 | No beneficiary PII / unconsented photos to AI | 🟡 | James/Parker | Thu 11:59P | PII scrubber in spec |
| CL-E07 | In-product AI docs (provider, data, cost, fallback) | ⬜ | James | Thu 11:59P | — |
| CL-E08 | 30-inquiry triage accuracy test | ⬜ | James | Thu 11:59P | — |
| CL-F01 | Build vs. buy analysis | ⬜ | Liam/Parker | Thu 11:59P | — |
| CL-F02 | Running costs + client ownership | 🟡 | Parker | Thu 11:59P | AWS est. $55–100/mo (no NAT) |
| CL-F03 | Audit log | ⬜ | Parker | Thu 11:59P | Test with approve + CSV export |
| CL-F04 | Short threat model | ⬜ | Parker | Thu 11:59P | — |
| CL-F05 | Daily backups + tested restore | ⬜ | Parker | Thu 11:59P | RDS 7-day backups planned |
| CL-F06 | Privacy policy page | ⬜ | Liam | Thu 11:59P | — |
| CL-F07 | Form consent + data minimization | ⬜ | Spencer/Parker | Thu 11:59P | In MoSCoW Must |
| CL-F08 | WCAG 2.2 AA verification | ⬜ | Liam | Thu 11:59P | — |
| CL-F09 | SPF / DKIM / DMARC | 🟡 | Parker | Thu 11:59P | srca.life → Route 53 in progress; SES next |
| CL-F10 | Handoff docs (admin guide, README, runbook) | ⬜ | Parker/Liam | Thu 11:59P | — |
| CL-F11 | Non-developer acceptance test | ⬜ | Liam/Spencer | Thu 11:59P | — |
| CL-F12 | Problem-first scoping + extra mile | 🟡 | All | Thu 11:59P / Fri 3P | Matrix col 2 + direction memo |

<a id="is404"></a>
## IS 404 — Infrastructure — 10%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| 404-01 | Team owns AWS charges | 🟡 | Parker | Ongoing | Step 0: $50 budget alert started |
| 404-02 | Least privilege (IAM, SGs) | 🟡 | Parker | Thu 11:59P | Step 0: root MFA + IAM users in progress |
| 404-03 | Region justification | 🟡 | Parker | Thu 11:59P | Sydney chosen (closest to Honiara); write in PDF |
| 404-04 | AZ choice + count (2+) | ⬜ | Parker | Thu 11:59P | — |
| 404-05 | Custom VPC, not 10.10.0.0/16 | ⬜ | Parker | Thu 11:59P | CIDR 10.20.0.0/16 picked (step 2) |
| 404-06 | Subnets across 2+ AZs | ⬜ | Parker | Thu 11:59P | No NAT; DB in private subnets |
| 404-07 | App on Elastic Beanstalk in VPC | ⬜ | Parker | Thu 11:59P | Step 6 |
| 404-08 | Load-balanced, 2+ AZs | ⬜ | Parker | Thu 11:59P | Min 1, max 2 |
| 404-09 | Custom domain | 🟡 | Parker | Thu 11:59P | srca.life owned; NS → Route 53 in progress |
| 404-10 | HTTPS with valid cert | ⬜ | Parker | Thu 11:59P | ACM srca.life + *.srca.life (step 7) |
| 404-11 | HTTP → HTTPS redirect | ⬜ | Parker | Thu 11:59P | — |
| 404-12 | RDS PostgreSQL connected | ⬜ | Parker/Spencer | Thu 11:59P | db.t4g.micro (step 4) |
| 404-13 | DB creds in Secrets Manager | ⬜ | Parker | Thu 11:59P | — |
| 404-14 | Beanstalk env props → secret | ⬜ | Parker | Thu 11:59P | — |
| 404-15 | Merged PR feature → main | 🟡 | Parker | Thu 11:59P | feature/app-scaffold branch open |
| 404-16 | PDF: live URL | ⬜ | Parker | Thu 11:59P | — |
| 404-17 | PDF: full saved config text | ⬜ | Parker | Thu 11:59P | No secrets in it |
| 404-18 | PDF: describe-subnets output | ⬜ | Parker | Thu 11:59P | — |
| 404-19 | PDF: describe-vpcs output | ⬜ | Parker | Thu 11:59P | — |
| 404-20 | PDF: RDS table screenshot | ⬜ | Parker | Thu 11:59P | Uncropped: id, status, role, engine, Region, AZ |
| 404-21 | PDF: merged PR link | ⬜ | Parker | Thu 11:59P | — |
| 404-22 | PDF: trust statement | ⬜ | Parker | Thu 11:59P | — |
| 404-23 | PDF: security list | ⬜ | Parker | Thu 11:59P | — |
| 404-24 | PDF: reliability list | ⬜ | Parker | Thu 11:59P | — |
| 404-25 | PDF: scalability list | ⬜ | Parker | Thu 11:59P | — |
| 404-26 | PDF: labeled architecture diagram | ⬜ | Parker | Thu 11:59P (Tue draft) | Same diagram as 401-54 |
| 404-27 | PDF: traffic flow | ⬜ | Parker | Thu 11:59P | — |
| 404-28 | PDF: health + troubleshooting | ⬜ | Parker | Thu 11:59P | — |
| 404-29 | PDF: DB roles + grants | ⬜ | Parker | Thu 11:59P | With Spencer |
| 404-30 | PDF: monthly cost range + assumptions | 🟡 | Parker | Thu 11:59P | Spencer's $55–100/mo range |
| 404-31 | EC: CloudFormation VPC (+1) | ⬜ | Parker | Thu 11:59P | srca-vpc.yaml, stack srca-network |

<a id="pres"></a>
## Presentation + cross-cutting — 27%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| PRES-01 | Recheck room/time Fri AM | ⬜ | Liam | Fri AM | TNRB 1216 |
| PRES-02 | KPMG lunch | ⬜ | All | Fri 11:30A | — |
| PRES-03 | Business professional dress | ⬜ | All | Fri 3P | — |
| PRES-04 | Fit in 20 minutes | ⬜ | Spencer | Fri 3P | Two timed rehearsals |
| PRES-05 | Problem-centered story | 🟡 | Liam | Fri 3P | Story drafted in direction memo |
| PRES-06 | Public site demo | ⬜ | Liam | Fri 3P | — |
| PRES-07 | Admin site demo | ⬜ | Spencer/Parker | Fri 3P | — |
| PRES-08 | Offline field demo | ⬜ | James | Fri 3P | Airplane → approve → map |
| PRES-09 | Scope-change justification | ⬜ | Liam | Fri 3P | — |
| PRES-10 | Stand-out plan executed | ⬜ | All | Fri 3P | — |
| PRES-11 | Handoff: architecture | ⬜ | Parker | Fri 3P | — |
| PRES-12 | Handoff: data flow | ⬜ | Parker/Spencer | Fri 3P | — |
| PRES-13 | Handoff: extensibility + build vs buy | ⬜ | Parker/Liam | Fri 3P | — |
| PRES-14 | Handoff: accounts + ownership | ⬜ | Parker | Fri 3P | srca.life moves to SR&C at handoff |
| PRES-15 | Handoff: monthly costs | ⬜ | Parker/James | Fri 3P | — |
| PRES-16 | Handoff: honest finished vs not | ⬜ | Spencer | Fri 3P | — |
| PRES-17 | Q&A: overnight-informed defense | ⬜ | All | Fri 3P | — |
| PRES-18 | Q&A: everyone explains every layer | ⬜ | All | Fri 3P | Cross-layer drill Thu/Fri |
| PRES-19 | Deliberation + feedback etiquette | ⬜ | All | Fri 3P | — |
| AI-01 | Keyboard rule (outsiders advise only) | 🟡 | All | Ongoing | Following; continuous |
| AI-02 | Own and test all AI output | 🟡 | All | Ongoing | Sol/Neon reviews on every big output |
| AI-03 | Disclosure: tools used | ⬜ | James | Thu 11:59P | Owner TBD (default Liam) |
| AI-04 | Disclosure: what AI produced | ⬜ | James | Thu 11:59P | — |
| AI-05 | Disclosure: what we did without AI | ⬜ | James | Thu 11:59P | — |
| AI-06 | Disclosure: decisions + review/testing | ⬜ | James/Liam | Thu 11:59P | — |
| AI-07 | Keep disclosure separate from product AI docs | ⬜ | James | Thu 11:59P | — |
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
| XCT-05 | Impact numbers from approved data | ⬜ | Liam/Spencer/James | Thu 11:59P | — |
| XCT-06 | Submit live URL (custom DNS, HTTPS) | ⬜ | Parker/Liam | Thu 11:59P | — |
| XCT-07 | All Thu turn-ins clean | ⬜ | All | Thu 11:59P | Submit by 9 PM target |
| XCT-08 | All-developer, ~40 h each | 🟡 | Spencer | Mon–Thu | On track; log on Trello |
| XCT-09 | Peer evaluations | ⬜ | All | Fri 11:59P | — |

<a id="brand"></a>
## Branding (brand-kit checklist) — 67%

| ID | Requirement | Status | Owner | Due | Evidence / next step |
|---|---|:---:|---|---|---|
| BR-01 | 3–5 concept directions | ✅ | Liam | Tue midday | Round 1: 5 directions (round1-compare.html) |
| BR-02 | Pick a direction | ✅ | Liam | Tue midday | Round 2: Water Close to Home (runner-up People Rising) |
| BR-03 | Name rule: SR&C in brand, srca.life in domain | ✅ | All | Mon | Living docs renamed |
| BR-04 | Brand story / name meaning research | ✅ | Parker | Mon | NAME_MEANING + SOLOMON_STORY + Sol review |
| BR-05 | Palette = flag colors locked | ✅ | Team | Tue | Navy/blue/green/lagoon; yellow accent only |
| BR-06 | AA contrast pairs documented | 🟡 | Liam | Tue midday | Check in guide draft |
| BR-07 | Fonts (heading + body, free) + system fallback | 🟡 | Liam | Tue midday | In guide draft |
| BR-08 | Photo style guide (consent-first) | 🟡 | Liam | Tue midday | In guide draft |
| BR-09 | Full logo color/black/white | 🟡 | Liam/Parker | Tue midday | Hand redraw in Figma (LOGO_REMAKE_PLAN) |
| BR-10 | Compact icon color/black/white, works at 16 px | 🟡 | Liam/Parker | Tue midday | Follows redraw |
| BR-11 | Brand guide drafted | ✅ | Liam | Tue midday | Draft done |
| BR-12 | Applied previews (site header, app icon, share card) | ✅ | Liam | Tue | docs/branding/mockups (7 previews) |
| BR-13 | Exports: SVG, PNG (32/180/512), PDF, source | ⬜ | Liam | Thu | After redraw |
| BR-14 | Phone + 1-color printer proof, staff check | ⬜ | Liam | Tue | — |
| BR-15 | Ask SR&C if flag colors fit a nonprofit | 🟡 | Liam | Tue | Question queued for Devin |

## Update rule
- Flip a status only with evidence, then re-run the counts (Area % and Overall %) and mirror the headline numbers into [`COMMAND_CENTER.md`](COMMAND_CENTER.md).
