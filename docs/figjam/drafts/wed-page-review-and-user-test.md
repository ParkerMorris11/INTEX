# Wednesday FigJam Draft — 5-Page Review, Vertical Slice & User Test (`401-57`…`401-71`)

**TL;DR:** Paste-ready templates for FigJam Section D. Error-handling notes below are pre-filled from current route code; every screenshot, Lighthouse score, URL, tester detail, and planned change is `TODO(human)`.

---

## 1. Wednesday Pre-Work Gates (`401-57`…`401-59`)

> ⚠️ **IRREVERSIBLE BEFORE-WORK SCREENSHOTS (Trap 1):** Spencer (SM) holds all Wednesday clock-ins until Liam (PO) captures and pastes both screenshots below.

- **Burndown Chart before Wed work (`401-57`, Liam):** `TODO(human)` paste Trello burndown screenshot
- **Sprint "Wednesday" Goal (`401-58`, Liam):** `TODO(human)` *(1–2 plain sentences)*
- **Sprint "Wednesday" Backlog before Wed work (`401-59`, Liam):** `TODO(human)` paste screenshot showing **8+ cards sized 1–8**, **1 owner per card**

---

## 2. Five-Page Review Table (`401-60`…`401-64`)

Screen flow of the 5 pages: [diagrams/wed-review-pages-flow.png](diagrams/wed-review-pages-flow.png) (paste beside the table).

Liam assembles this table for the Wed PNG; column owners `TODO(human)`. Desktop shots must circle working features and X non-functional ones (`401-60`). Never fill a Lighthouse score without running Lighthouse (`401-62`). Heuristic notes below are prompts to verify on screen, not confirmed findings (`401-64`).

| Page | Desktop Annotated (`401-60`) | Mobile (`401-61`) | Lighthouse A11y (`401-62`) | Error Handling: Caught vs. NOT Caught (`401-63`) | Heuristic Notes: Principle · User Impact · Suggested Fix (`401-64`) |
|---|---|---|---|---|---|
| `/` | `TODO(human)` | `TODO(human)` | `TODO(human)` | **Caught:** stats DB failure shows the "live numbers can't load" notice (`routes/public/index.js:212-219,258-262`, `views/public/home.ejs:53-55`); CMS DB failure is logged and built-in copy is used (`routes/public/index.js:177-201`); unsafe CMS URLs dropped (`routes/public/index.js:166-171`); async errors/bad paths go to 404/500 without stack traces (`routes/public/index.js:209`, `app.js:297-324`). **NOT caught:** Silent CMS fallback with no admin warning or retry button if DB recovers (`routes/public/index.js:258-270`). | `TODO(human) confirm`: Visibility of system status · donors may miss how fresh numbers are · verify the "as of" line sits cleanly near the tiles. |
| `/map` | `TODO(human)` | `TODO(human)` | `TODO(human)` | **Caught:** API/DB error returns 503 JSON (`routes/api/public.js:37-51`) and client shows a "could not load the places" status, plus an empty basemap only if Leaflet loaded; the text list needs a successful pin fetch (`public/js/map.js:218-222`); missing Leaflet falls back to `#map-list` (`public/js/map.js:198-216`); 5 tile failures trigger a notice (`public/js/map.js:156-160`); withdrawn photo shows "no longer available" (`public/js/map.js:127-132`, `routes/api/public.js:62-70`); `<noscript>` links to `/` (`views/public/map.ejs:20-22`). **NOT caught:** No fetch timeout/Retry button on slow 3G (`public/js/map.js:138-145`); 1–4 tile errors fail silently (`public/js/map.js:156-160`); `<noscript>` has no server-rendered pin list (`views/public/map.ejs:19-22`). | `TODO(human) confirm`: Help users recover from errors · slow tiles can look broken on mobile · confirm the plain-text list is obvious below the map. |
| `/contact` | `TODO(human)` | `TODO(human)` | `TODO(human)` | **Caught:** 5 POST/10 min rate limit (`app.js:275-278`, `middleware/rateLimit.js:44-48`), CSRF (`middleware/csrf.js:56-68,85-89`), silent honeypot (`routes/api/inquiries.js:69-72`), required + conditional field rules (`routes/api/inquiries.js:99-109`, `services/inquiryValidation.js:22-45`), inline error alerts (`views/public/_inquiry-form.ejs:20-32`), AI/email failures after the save cannot undo the saved inquiry (`routes/api/inquiries.js:134-231`). **NOT caught:** 303 error redirect clears typed inputs (`routes/api/inquiries.js:102,108`, `views/public/_inquiry-form.ejs:44-132`); 429 (rate limit) and 403 (expired CSRF token) show raw JSON instead of an inline form error, because `/api/*` always counts as an API call (`middleware/permissions.js:42-48`, `middleware/rateLimit.js:21-25`, `middleware/csrf.js:57-60`); an unexpected error after the save shows the error page even though the inquiry was saved (`routes/api/inquiries.js:236-238`); `country_state` is HTML-required but server-optional (`views/public/_inquiry-form.ejs:70`, `routes/api/inquiries.js:90-95`); giving-range select stays visible for non-donor types and bounces on submit (`views/public/_inquiry-form.ejs:117-127`, `routes/public/index.js:155,391-400`). | `TODO(human) confirm`: Error prevention · general visitors may fill giving range and lose typed text on bounce · test if clearer helper text or hiding it is needed. |
| `/field` | `TODO(human)` | `TODO(human)` | `TODO(human)` | **Caught:** Offline IndexedDB outbox (`field-app/js/db.js:53-83`), 30s timeout + exponential backoff (`field-app/js/sync.js:42-50,74-77,292-298`), idempotent `client_submission_id` (`routes/api/field.js:358-371`), 401 pauses without data loss (`field-app/js/sync.js:169,315-321`), 409 saves both copies in `field_entry_conflicts`; 423 stops a field worker (not a reviewer) from editing an approved entry, and the phone's unsynced edit is replaced by the server copy with a notice (`routes/api/field.js:476-483`, `field-app/js/sync.js:180-187`); photos of people need consent before the camera opens, while receipt and no-people site photos skip person consent by design (`field-app/js/form.js:363-426`), GPS failure never blocks save (`field-app/js/form.js:223-236`), storage quota error shown inline (`field-app/js/form.js:346-353`), JSON-only API errors (`routes/api/field.js:761-768`). **NOT caught:** Offline first launch with no cached login/projects blocks saving (`field-app/js/app.js:118-123`, `field-app/js/form.js:152-158,306-307`); silent SW register failure (`field-app/js/app.js:238-240`); Wi-Fi-only guard cannot detect cellular on browsers without `navigator.connection.type` (`field-app/js/sync.js:59-63`). | `TODO(human) confirm`: Match between system and real world · staff on small phones may confuse sync vs. review badges · check wording during mobile review. |
| `/admin/review` | `TODO(human)` | `TODO(human)` | `TODO(human)` | **Caught:** `fieldOnlyGuard` + `readOnlyGuard` + `csrf.verify` + `requirePermission('field:review_all')` (plus `requirePhotoPublisher` on photo publish/unpublish only) (`app.js:221,287`, `middleware/fieldOnlyGuard.js:17-22`, `middleware/readOnly.js:44-61`, `routes/admin/index.js:73-78,338,526-529`); blocks approve while conflict open (`routes/admin/index.js:398-401`); requires Return note + photo alt text (`routes/admin/index.js:468-472,577-581`); photo publish locks row, blocks receipts, verifies `publishable_media`, rolls back + audits `Refusal` (`routes/admin/index.js:583-619`); unparseable IDs return 404, and approving a missing ID shows an info message (`routes/admin/index.js:213-220,393-394,421-422`). **NOT caught:** Hard `LIMIT 200` entries / `LIMIT 100` photos with no pagination or overflow notice (`routes/admin/index.js:333,371`); no confirm dialog or version lock on Approve (`routes/admin/index.js:408-419`, `views/admin/review.ejs:101-106`); broken photo preview returns bare 404 (`routes/admin/index.js:568-571`). | `TODO(human) confirm`: Recognition over recall · reviewers may miss how conflict rows differ from pending rows · check visual contrast on desktop/mobile. |

---

## 3. Working Vertical Slice (`401-65`…`401-67`, owner `TODO(human)`: James / Spencer / Parker)

URL to working page: TODO(human) *(Deployed AWS/custom URL only — never `localhost`.)*
- **UI Screenshot (`401-66`):** `TODO(human)` paste screenshot showing submitted/updated data on the live page
- **DB Table Screenshot (`401-67`):** `TODO(human)` paste read-only table query showing the same persisted row/field
- **DB Capture Rule:** `401-67` needs the row saved by the **deployed** page. Planned host: `srca.life` (exact page URL `TODO(human)`). Parker or Spencer takes a sanitized, read-only `SELECT` of that one row (no personal data on screen). No app tests or writes run against RDS. A Neon test-DB capture can only be **supplemental**, labeled **"Neon test DB, not the live site"**, and never replaces the deployed-row shot. Once slice `01.2` lands, its `LIVE_CRUD_PROOF.sql` can help shape the query.

---

## 4. Outside User-Test Script & Changes 1–5 (`401-68`…`401-70`, owner `TODO(human)`)

- **Tester ID (Git only):** `Tester A` — **real name goes in FigJam only (`401-68`), never commit real tester names to Git.**
- **Justification prompt (`401-69`):** `TODO(human)` *(Explain in 2–3 sentences how Tester A reflects one of our SR&C personas in `docs/figjam/02_personas.md` — a local Field Officer on Android/slow data or an Institutional NGO/Donor vetting SR&C on desktop.)*

- **Test setup (before the session):** approved test environment `TODO(human)` and test field account `TODO(human)` (Parker). Use made-up data only: no real beneficiary names, photos, or emails. A contact test creates a CRM record and may send email, and a field entry syncs when the phone reconnects, so tag test records and clean them up after.

### Timed Tasks (3–4 tasks, no coaching)
1. **Home & trust check (`/`):** Find SR&C's live impact numbers and tell us how recent they are.
2. **Impact Map (`/map`):** Find where SR&C works in the Solomon Islands and open one pin's details.
3. **Contact inquiry (`/contact`):** Send a test inquiry as a donor or partner and confirm it succeeded.
4. **Field offline entry (`/field`, if a phone is available):** Sign in, switch on airplane mode, save one entry, and check its status badge.

### Observation Log
| Task | Time | Success (Y/N/Partial) | Direct Quote / Friction Observed |
|---|---|---|---|
| 1. Home & trust (`/`) | `TODO(human)` | `TODO(human)` | `TODO(human)` |
| 2. Impact Map (`/map`) | `TODO(human)` | `TODO(human)` | `TODO(human)` |
| 3. Contact (`/contact`) | `TODO(human)` | `TODO(human)` | `TODO(human)` |
| 4. Field offline (`/field`) | `TODO(human)` | `TODO(human)` | `TODO(human)` |

### Changes 1–5 Tracker (`401-70`, All)
> **Scope rule:** Do not add unapproved scope from user testing. Any change that requires code becomes a separate approved slice before anyone builds it.

| # | Planned Change | From Which Observation | Status (`shipped` / `deferred`) |
|---|---|---|---|
| 1 | `TODO(human)` | `TODO(human)` | `TODO(human)` |
| 2 | `TODO(human)` | `TODO(human)` | `TODO(human)` |
| 3 | `TODO(human)` | `TODO(human)` | `TODO(human)` |
| 4 | `TODO(human)` | `TODO(human)` | `TODO(human)` |
| 5 | `TODO(human)` | `TODO(human)` | `TODO(human)` |
