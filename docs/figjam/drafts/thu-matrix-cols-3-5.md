# Thursday FigJam Draft: Problem/Solution Matrix Columns 3 to 5 (`401-72` to `401-74`)

**TL;DR:** Draft text for all 35 matrix rows, checked against `origin/main` @ `4e2b03f` on Wed Dec 2, then re-checked after merging `c3e10e0` (adds `docs/ops/COSTS.md`, `SES_SETUP.md`, `BACKUP_RESTORE.md`). 18 rows are marked Yes and 17 are marked No. Nothing counts as built unless it is on `main`; work that exists only in an open or draft PR is written as "not built". Every slot a person must fill is in square brackets and capitals. Liam owns the paste (`401-72` to `401-74`); the team reviews it.

**Col 4 differs from Monday's plan:** Monday's cells were marked "PROPOSED" in [`../01_problem_solution_matrix.md`](../01_problem_solution_matrix.md), with 7 No rows (6, 10, 14, 18, 21, 34, 35). After checking the code, 9 more rows moved from Yes to No (4, 5, 8, 11, 22, 24, 25, 30, 32). No row moved from No to Yes. Each changed cell says so.

---

## Slots to fill (search for `[` to find them)

| Slot | Row | Who | What |
|---|---|---|---|
| `[PERSON: LIAM CONFIRM]` | all | Liam | Read the whole table once against the live site before pasting. |
| `[PERSON: JAMES, REAL ANDROID RESULT]` | 21, 24 | James | Result of the 10-entry airplane-mode run on a real phone. Leave the "No" until it is done. |
| `[PERSON: SPENCER, RESTORE TEST RESULT]` | 32 | Spencer | Result and time of one tested database restore. |
| `[PERSON: SPENCER, PRICING CALCULATOR]` | 30 | Spencer | The AWS Pricing Calculator number to check the estimate. |
| `[PERSON: PARKER, SES STATUS]` and `[PERSON: PARKER, SES AND DNS STATUS]` | 14, 34 | Parker | Whether an SES sender and DNS records exist by Thursday night. |
| `[PERSON: LIAM, LIGHTHOUSE SCORES]` | 33 | Liam | Lighthouse accessibility scores for 5 pages. Never fill a score without running it. |
| `[CLIENT: SR&C TO CONFIRM]` | 1, 2, 4, 8, 11 | SR&C via Liam | Logo rights note, flag-color choice, legal status, governance documents, named contact. Do not invent these. |
| `[DECISION: PARKER AND LIAM]` | 10 | Parker and Liam | Build or defer the University Project Board. Both wordings are written below. |
| `[PERSON: NON-DEV TESTER RESULT]` | 35 | Whoever runs the test | Result of the non-developer test in [`../../ops/NON_DEV_ACCEPTANCE_TEST.md`](../../ops/NON_DEV_ACCEPTANCE_TEST.md). |

---

## How to read this table

- **Col 3 (`401-72`):** what is on `main` today, in plain words. "Live" means it is also on srca.life: production runs `7baee16` ([`../../is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](../../is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) section 11). Later merges are on `main` but not live until Parker approves a deploy.
- **Col 4 (`401-73`):** Yes (green) if the built feature matches the client's original wishlist item. No (red) if it differs or only part exists.
- **Col 5 (`401-74`):** why this answer is the best one for SR&C's real problem (Col 2 on the Monday board).
- **Evidence** column is for the team only. Do not paste it into FigJam stickies.
- Sticky text is kept short on purpose. Trim it further if a sticky looks crowded.
- Names of real people, grader logins and passwords never go in this file.

---

## Part A: Logo and branding

| # | Col 3: Feature you built | Col 4: Same? | Col 5: Why it is the best answer | Evidence (team only) |
|---|---|---|---|---|
| 1 | Brand Kit v2: full and compact logos in color, black and white as SVG, PNG and PDF, plus editable source. The site header uses two SVG logos. `[CLIENT: SR&C TO CONFIRM]` who owns the rights. | **Yes** (files). Rights note not on `main`. | One kit works on small phone icons and on cheap local printers. One-color versions survive photocopies. | `docs/branding/brand-kit-v2/assets/MANIFEST.md`; `app/public/img/brand/`; `app/public/favicon.svg`; `docs/REQUIREMENTS_PROGRESS.md` row CL-A05 (rights open) |
| 2 | Brand guide with an accessible color palette, free web fonts, and photo and Solomon Islands style guidance. | **Yes** | Staff can keep pages consistent without a designer. Fonts cost nothing. `[CLIENT: SR&C TO CONFIRM]` the flag-color choice. | `docs/branding/README.md`; `docs/branding/brand-kit-v2/index.html`; `docs/design/ACCESSIBILITY_STANDARD.md`; Google Fonts host noted in `docs/design/PUBLIC_PERFORMANCE_REPORT.md` |

## Part B: Public site

| # | Col 3: Feature you built | Col 4: Same? | Col 5: Why it is the best answer | Evidence (team only) |
|---|---|---|---|---|
| 3 | Home page with mission, three pillars and live headline numbers with an "as of" date. Counted only from staff-approved field reports. Live. | **Yes** | A visitor can check impact in seconds. No number is typed by hand. The page moved about 78 KB on a cold Slow 3G run. | `app/src/routes/public/index.js` (`GET /`); `app/src/views/public/home.ejs`; `app/src/services/stats.js`; `app/tests/live-stats.test.js`; `docs/design/PUBLIC_PERFORMANCE_REPORT.md` |
| 4 | About page with history and approach (editable by staff). Legal status, board and leaders show a "content pending" notice. No history or names were invented. | **No** (partly built) | Funders need real facts. We show a clear gap instead of a made-up one. `[CLIENT: SR&C TO CONFIRM]` legal status, board and leaders. | `app/src/views/public/about.ejs`; team list editor `/admin/team` is on `main` via PR #100, not live yet |
| 5 | One page per pillar (Education, Water & Shelter, Local Jobs) with live approved counts and a project list. No published stories or photos on these pages yet. | **No** (partly built) | Keeps the 90% WASH and education story honest and tied to real field data. Stories wait for consent and review. | `app/src/routes/public/index.js` (`/our-work/:pillar`); `app/src/views/public/pillar.ejs`; story workflow is draft PR #57, not built |
| 6 | Interactive Impact Map (Leaflet and OpenStreetMap) fed by approved entries. Pins are rounded: about 1 km for stations and businesses, about 10 km for family visits. Text and table fallback. Live. | **No** (by design) | Funders see reach across provinces. Children's home locations stay private. | `app/public/js/map.js`; `app/src/routes/api/public.js` (`/api/public/map`); `app/tests/public-map-brand.test.js`; `docs/design/PUBLIC_PERFORMANCE_REPORT.md` |
| 7 | Our Businesses page listing business rows from the database: start date, latest approved staff count, progress notes. Shows "not yet reported" when data is missing. | **Yes** | Explains "a job first, then a business" without overpromising early pilots. Staff editing of business profiles is not built (draft PR #56). | `app/src/views/public/businesses.ejs`; `app/src/routes/public/index.js` (`/businesses`); `app/tests/public-content.test.js` |
| 8 | Accountability page: how numbers are counted, plus lists of annual reports and governance documents that staff upload at `/admin/documents`. No spending split is shown. Placeholder notice until SR&C supplies documents. | **No** (partly built) | Trust needs real documents, not invented finances. `[CLIENT: SR&C TO CONFIRM]` which documents exist. | `app/src/views/public/accountability.ejs`; `app/src/routes/admin/index.js` (`/documents`) |
| 9 | Get Involved page with three paths (donor, university, business). Each opens the same inquiry form with the type pre-filled. No online payment; the page says so. | **Yes** (changed from plan: giving ranges are in USD only; no M-Selen or bank details are shown) | One form and one inbox for lean staff. Gift instructions need legal advice first. | `app/src/routes/public/index.js` (`/get-involved/:path`); `app/tests/donor-pathway.test.js`; `docs/ops/DONATIONS_OPTIONS.md` |
| 10 | **Version A (what is on `main` today):** University path opens the pre-filled inquiry form. Staff can manage challenges and applications at `/admin/university` (on `main`, not live yet). No public open-problems page. No rubric scoring. No milestone funding. | **No** | Captures university interest now without building grant software. `[DECISION: PARKER AND LIAM]` | `app/src/routes/public/index.js` (`/get-involved/university`); `app/src/routes/admin/crudTables.js` (`/university`); plan `docs/plans/06-university-project-board.md` (slices 06.1 to 06.3 not started) |
| 10 | **Version B (only if Parker and Liam say "build" before the Thu noon gate):** rewrite Col 3 to name the public page and admin screens exactly as merged, and re-check this row against `main`. Do not paste Version B until the code is merged. | `[DECISION: PARKER AND LIAM]` | `[DECISION: PARKER AND LIAM]` | Same plan file. As of Dec 2 no slice of plan 06 is started. |
| 11 | Contact page with the shared inquiry form, a contact-consent checkbox and a link to the privacy page. The named contact person shows a "content pending" notice. | **No** (partly built) | Real replies matter more than a made-up name. `[CLIENT: SR&C TO CONFIRM]` the named contact. | `app/src/views/public/contact.ejs`; `app/src/views/public/_inquiry-form.ejs` |

## Part C: Admin site

| # | Col 3: Feature you built | Col 4: Same? | Col 5: Why it is the best answer | Evidence (team only) |
|---|---|---|---|---|
| 12 | Staff login with TOTP MFA and a 30-day trusted device. Server-checked roles: 7 system roles map to admin, editor, viewer and a field-only role. Live. | **Yes** (more roles than the three asked for) | Protects donor and child data. Viewers can look but never change. | `app/src/routes/auth/index.js`; `app/src/db/seeds/01_reference.sql`; `app/tests/auth-mfa.test.js`; `app/tests/rbac.test.js` |
| 13 | Lite CRM in PostgreSQL: 5 statuses (New to Closed), notes, extra contacts, owner, filters, follow-up tasks, create, edit and delete. Live. | **Yes** | One simple workspace for every partner lead. No per-seat fee. | `app/src/routes/admin/index.js` (`/crm`); `app/src/routes/admin/crmContacts.js`; `app/src/routes/admin/followUps.js`; `app/tests/crm-contacts.test.js`; `app/tests/follow-ups.test.js` |
| 14 | Email receipts and owner alerts are written to a durable outbox with retry. Nothing is sent yet: email stays off until an SES sender is verified. | **No** | Managed email means no mail server to run. But today no auto-reply reaches a submitter. `[PERSON: PARKER, SES STATUS]` | `app/src/services/emailOutbox.js`; `app/src/db/migrations/014_email_outbox.sql`; `docs/admin/EMAIL_RUNBOOK.md`; `docs/ops/BUILD_VS_BUY.md`; `docs/ops/SES_SETUP.md` (steps only, nothing run) |
| 15 | New inquiries not answered by a person within 5 weekdays are flagged. Shown as a CRM filter and a dashboard count. Only weekdays count; there is no holiday calendar. | **Yes** | Warm leads do not go cold. The auto-reply never counts as an answer. | `app/src/services/businessDays.js`; `app/src/routes/admin/index.js` (`overdue`); `app/tests/crm-parity.test.js` |
| 16 | Public form protection: hidden honeypot field, 5 posts per 10 minutes per visitor, CSRF token. Repeat senders merge into one contact by email. Live. | **Yes** | Blocks bots without a CAPTCHA. Keeps one record per person. | `app/src/routes/api/inquiries.js`; `app/src/middleware/rateLimit.js`; `app/tests/inquiry-form.test.js`; `app/tests/hostile.test.js` |
| 17 | CRM CSV export needs the `crm:view_financials` permission. Of the seeded roles only Master / Super Admin has it. Every export is audit-logged. Cells that start with `=`, `+`, `-` or `@` are neutralized. | **Yes** | Leaders get reports. Staff cannot leak donor lists. | `app/src/routes/admin/index.js` (`/crm/export.csv`); `app/src/db/seeds/01_reference.sql`; `app/tests/crm-parity.test.js` |
| 18 | Site editor for page sections: save draft, preview, publish, and restore an earlier version, with an audit log. No visual page builder. Story, result and business editors are not built (draft PRs #55 to #57). | **No** | Staff can safely update key text with no developer. A full CMS would cost more to keep up. | `app/src/routes/admin/index.js` (`/site`); `app/src/views/admin/site.ejs`; `app/tests/cms.test.js` |
| 19 | Consent records with signer, date and a guardian field for minors. Staff can withdraw consent, and the public photo link then returns 404. Photos of people need consent before the camera opens in the field app. The complete coverage stack (PR #27) is a draft, not built. | **Yes** (core only) | Protects children and families. One click removes a photo. | `app/src/routes/admin/index.js` (`/consent`); `app/src/services/consent.js`; `app/tests/consent.test.js`; `app/field-app/js/form.js` |
| 20 | Review queue at `/admin/review`: approve or return an entry, conflicts block approval, photos are published only after a check. Only approved entries feed public numbers and the map. Live. | **Yes** | Every public number is human-checked. This is the bridge from field to website. | `app/src/routes/admin/index.js` (`/review`); `app/tests/live-stats.test.js`; `app/tests/field-sync.test.js` |

## Part D: Mobile field app

| # | Col 3: Feature you built | Col 4: Same? | Col 5: Why it is the best answer | Evidence (team only) |
|---|---|---|---|---|
| 21 | Installable offline-first web app (PWA) at `/field`: service worker, phone-side outbox, GPS and photo capture, Wi-Fi-only sync switch, photo size shown. It is a PWA, not a native app. Not yet proven on a real phone. | **No** (PWA by design) | No app store, works on cheap Androids, protects prepaid data. `[PERSON: JAMES, REAL ANDROID RESULT]` | `app/field-app/sw.js`; `app/field-app/js/db.js`; `app/field-app/js/sync.js`; `app/tests/field-sw.test.js`; `docs/field/FIELD_STAFF_GUIDE.md` |
| 22 | Public pages moved 78 to 85 KB cold on emulated Slow 3G (local build). Field photos are shrunk on the phone to 1280 px JPEG, which also drops location data. `/field` first paint was 6.2 s, over the 5 s goal. Fix not built. No before-and-after photo size check yet. | **No** (partly met) | Slow, costly data is the main field problem. We measured it and report the miss. | `docs/design/PUBLIC_PERFORMANCE_REPORT.md`; `docs/field/PERF_RESULTS.md`; `app/field-app/js/photos.js`; build order slice 08.5 (not started) |
| 23 | Edit conflicts never overwrite silently. The server keeps both copies, locks approved entries, and the phone shows a conflict screen. Reviewers can keep the server copy. Live. | **Yes** | Two people editing offline cannot erase each other's counts. | `app/src/routes/api/field.js` (409 and 423); `app/field-app/js/conflicts.js`; `app/tests/field-sync.test.js` |
| 24 | A browser simulation synced 10 entries and 10 photos with no duplicates (one build only). Automated tests cover 10-entry retry. The real Android run has not been done. | **No** (not yet) | Judges can watch a real run. A claim without one would not hold. `[PERSON: JAMES, REAL ANDROID RESULT]` | `docs/field/ANDROID_ACCEPTANCE_TEST.md`; `app/tests/field-sync.test.js` (PR #95) |

## Part E: AI-assisted features

| # | Col 3: Feature you built | Col 4: Same? | Col 5: Why it is the best answer | Evidence (team only) |
|---|---|---|---|---|
| 25 | Inquiry triage by a free rules engine: type, pillar, spam, value. Staff can override, and overrides are logged and reported. The language model (Amazon Bedrock) ships off and was not run. 30-inquiry test: all four fields right on 19 of 30. | **No** (rules first, not a model) | Costs $0 and cannot leak data. We report the real accuracy, 63.3% on all four fields. | `app/src/services/triageRules.js`; `docs/ai/AI_ACCURACY_REPORT.md`; `docs/ai/TRIAGE_OVERRIDES.md`; `app/tests/triage.test.js` |
| 26 | Editable reply drafts per inquiry, saved as versions. Staff approve a version and copy it by hand. Nothing is sent. Built from templates; no model is called. Live. | **Yes** | Cuts typing time and keeps a person in charge of every word. | `app/src/routes/admin/draftReplies.js`; `docs/ai/REPLY_DRAFTS.md`; `app/tests/reply-draft-routes.test.js` |
| 27 | Donor fact sheet from approved field data for a date range. Every figure links to its source entries. Fixed wording, no model, no sending. The 366-day limit fix (PR #105) is on `main`, not live. | **Yes** (fact sheet, not a newsletter) | Numbers a donor reads trace back to real entries. | `app/src/routes/admin/donorUpdates.js`; `docs/ai/DONOR_UPDATES.md`; `app/tests/donor-update-routes.test.js` |
| 28 | Guardrails: AI master switch off by default, personal-data scrubber, categories and counts only sent out, every call logged, manual fallback when AI is off. Provider and cost: Bedrock, $0 while off. | **Yes** | Protects families and keeps all workflows running when AI is down. | `app/src/services/ai/piiScrubber.js`; `app/src/db/migrations/006_ai_and_triage.sql`; `docs/ai/AI_PRODUCT_SPEC.md`; `app/tests/pii-scrubber.test.js` |

## Part F: Technical, security, build vs. buy and handoff

| # | Col 3: Feature you built | Col 4: Same? | Col 5: Why it is the best answer | Evidence (team only) |
|---|---|---|---|---|
| 29 | Build-vs-buy table for CRM, CMS, email and hosting. Prices are rough estimates and were not checked against price pages. | **Yes** | Build only what ties to field data. Buy the parts that are hard to run. | `docs/ops/BUILD_VS_BUY.md` |
| 30 | Monthly AWS cost estimate of about $65 to $75 at list price, with a line-by-line table and assumptions. Today's bill is covered by AWS course credits. A billing alert exists. Not yet checked with a Pricing Calculator export. Moving the accounts to SR&C is not documented yet. | **No** (partly built) | A budget range lets SR&C plan. Ownership transfer still needs a plan. `[PERSON: SPENCER, PRICING CALCULATOR]` | `docs/is404/IS404_PDF.md` section 6; `docs/ops/BUILD_VS_BUY.md` (hosting row). The older `IS404_HANDOFF_DRAFT.md` section 7 says $55 to $100; use the PDF figure. Monthly table and ownership checklist: `docs/ops/COSTS.md` (account ownership needs confirmation). |
| 31 | HTTPS with redirects, secrets in AWS Secrets Manager, roles and MFA, audit log, privacy page, data retention table, and a security control map with a threat model. | **Yes** | Donor contacts and child photos need layered protection and proof it works. | `app/tests/canonical-redirect.test.js`; `docs/SECURITY.md`; `app/src/views/public/privacy.ejs`; `docs/ops/DATA_RETENTION_MATRIX.md`; `app/tests/hostile.test.js` |
| 32 | RDS automated backups (7 days) and deletion protection are on. A restore test has not been done. | **No** (restore test missing) | A backup is only real once it is restored. `[PERSON: SPENCER, RESTORE TEST RESULT]` | `docs/is404/IS404_HANDOFF_DRAFT.md` (backups row); `docs/is404/evidence/rds-srca-db.txt`; `docs/ops/BACKUP_RESTORE.md` (restore-test runbook written, results table blank) |
| 33 | Automated checks show 0 accessibility problems on the public pages and on 11 admin pages. `/admin/users` overflows a 360 px phone screen. Lighthouse scores are not run yet. | **No** (partly met: Lighthouse not run, `/admin/users` overflows at 360 px) | Keeps the site usable for older donors and for staff on small phones. `[PERSON: LIAM, LIGHTHOUSE SCORES]` | `docs/design/ACCESSIBILITY_AUDIT.md`; `docs/a11y/ADMIN_A11Y_REPORT.md` |
| 34 | The email runbook lists the SES, SPF, DKIM and DMARC steps and invents no DNS values. Nothing is set up on a domain yet. | **No** | Authenticated mail needs real DNS values from the domain owner. `[PERSON: PARKER, SES AND DNS STATUS]` | `docs/admin/EMAIL_RUNBOOK.md`; `docs/ops/SES_SETUP.md` (nothing run) |
| 35 | Written so far on `main`: AWS handoff draft, email runbook, field staff guide, build-vs-buy, retention table, and a non-developer test script. The admin guide and technical runbook are a draft PR (#59), not on `main`. The test has not been run by a non-developer. | **No** | Staff must run daily tasks alone. We say what is missing. `[PERSON: NON-DEV TESTER RESULT]` | `docs/ops/NON_DEV_ACCEPTANCE_TEST.md` (link only); `docs/field/FIELD_STAFF_GUIDE.md`; `docs/admin/EMAIL_RUNBOOK.md`; PR #59 |

---

## Count check (do before pasting)

- **Yes:** rows 1, 2, 3, 7, 9, 12, 13, 15, 16, 17, 19, 20, 23, 26, 27, 28, 29, 31 = 18 rows.
- **No:** rows 4, 5, 6, 8, 10, 11, 14, 18, 21, 22, 24, 25, 30, 32, 33, 34, 35 = 17 rows.
- Total 35. The TL;DR above is wrong if either number changes; fix it when you edit a cell.
- Row 10 appears twice (Version A and Version B) but counts once.

## Why the No rows are a strength

Say this in one sticky at the top of the matrix: "We marked 16 of 35 rows No on purpose. Each one says what was not built and why. Judges can check every Yes against the live site." Trim the number if it changes.

## Sources used

`docs/figjam/01_problem_solution_matrix.md` (Col 1 and 2 text), `docs/REQUIREMENTS_PROGRESS.md`, `docs/plans/BUILD_ORDER.md`, `docs/worklog/2026-12-01.md`, code and tests named in each row. Merged-PR numbers are from `gh pr list --state merged`.
