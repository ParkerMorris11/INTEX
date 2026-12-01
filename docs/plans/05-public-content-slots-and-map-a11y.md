# Plan 05 — Public Content Completeness, Live DB Stats Verification & Accessible Impact Map Table

**One-line goal:** Ensure every public page has honest, structured content/placeholder slots (zero invented SR&C facts), upgrade the Impact Map's text fallback to a proper accessible data table, and verify live DB-backed stats and as-of dates across Home and Pillars.  
**Serves:** IS 403 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-2` (Public site & live DB-backed impact numbers, 12 pts), `403-3` (External Map API & Impact Map, 8 pts), `403-9` (WCAG 2.2 AA, 7 pts), `CL-B02`–`CL-B08`, `CL-B11`
- **Presentation:** `P-2` (`PRES-06`, `XCT-05`)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** Faculty test overnight Thursday by approving a field entry and refreshing Home/Pillars/Map (`CL-B02`), and judges will check About, Accountability, Businesses, and Contact for honesty (zero invented board members, dates, or partner claims). An accessible table twin on `/map` also protects the 8-pt Map and 7-pt WCAG 2.2 AA criteria.
- **Suggested Timing:** **Wed AM** (purely functional content/data/accessibility pass — separate from Wednesday's brand-kit visual styling).

## Current State (Verified on `feat/eb-runtime-config`)
- **Public routes (`app/src/routes/public/index.js`):** All 10 routes exist (`/`, `/our-work/:pillar`, `/map`, `/businesses`, `/accountability`, `/get-involved`, `/get-involved/:path`, `/contact`, `/about`, `/privacy`).
- **Live stats (`app/src/services/stats.js`, `home.ejs`, `pillar.ejs`):** Already query `public_impact_stats` and `public_pillar_stats` from approved `field_entries` with `<time>` as-of dates. Baseline Nov 2026 numbers verified: 105 WASH stations / 450 people, 977 children in school, 65 widows & single mothers, 110 local staff.
- **Gaps remaining:**
  1. `app/src/views/public/about.ejs`: Needs clearly structured, honest sections for **History**, **Board & Leadership**, **Legal Status**, and **Current Partners** (using `team_and_partners` table or clearly labeled `"Waiting on SR&C"` slots — never inventing people/dates/partners).
  2. `app/src/views/public/accountability.ejs`: Needs clear **Where Money Goes** summary (using only verified kickoff fact: majority of program funding goes to WASH & education, without exposing unapproved private dollar figures unless SR&C approves) alongside DB-backed `accountability_documents` (annual reports & governance docs).
  3. `app/src/views/public/contact.ejs`: Needs an explicit **Named Contact Person** slot (`TODO(Liam): confirm named SR&C contact with Devin` until confirmed).
  4. `app/src/views/public/map.ejs` & `app/public/js/map.js`: Currently renders a `<ul id="map-list">` text fallback; upgrading to a semantic `<table>` (columns: Project/Business, Pillar, Area/Province, Latest Approved Update, As-Of Date) gives screen-reader and low-bandwidth users a full accessible twin of the Leaflet/OpenStreetMap pins. Also add a clear code comment in `map.js` and a README note naming Leaflet + OpenStreetMap as the external Map API (`403-06`).
  5. **How We Count / Receipt trace-back:** Verify Home & Pillar stats clearly explain that every number is calculated live from approved field entries with as-of dates (and optionally link to a simple `/how-we-count` section on `/accountability` or `/about`).

## Files to Touch
- `app/src/views/public/about.ejs`
- `app/src/views/public/accountability.ejs`
- `app/src/views/public/contact.ejs`
- `app/src/views/public/businesses.ejs` (verify pilot profiles show what it does, people employed, start date slot, self-sustaining progress — no invented dates/revenue)
- `app/src/views/public/map.ejs` + `app/public/js/map.js` (semantic accessible `<table>` twin + external Map API comment)
- `app/tests/public-content.test.js` (new — verifies required sections, zero invented facts, live stats, and map table markup)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — Accessible Impact Map Table Twin + External Map API Documentation (`~160 lines`)**
  - **Goal:** Upgrade `/map`'s text fallback from `<ul>` to a semantic accessible `<table>` twin fed by `/api/public/map`, and document Leaflet + OpenStreetMap as the external Map API (`403-06`).
  - **Files:** `app/src/views/public/map.ejs`, `app/public/js/map.js`, `app/tests/public-content.test.js`.
  - **Tests:** `TEST_DATABASE_URL=... npm test` + `app/scripts/a11y-audit.js` on `/map`.
  - **Acceptance:** `/map` renders both interactive pins and a semantic `<table>` twin with approved-only rounded coordinates; 0 axe violations.

- **Slice 2 — Honest Content / Placeholder Slots on About, Accountability, Contact & Businesses (`~180 lines`)**
  - **Goal:** Ensure every required public rubric section (`CL-B04`, `CL-B07`, `CL-B08`, `CL-B11`) renders with verified SR&C facts or clearly labeled `"Waiting on SR&C"` slots (zero invented facts).
  - **Files:** `app/src/views/public/about.ejs`, `accountability.ejs`, `contact.ejs`, `businesses.ejs`, `app/tests/public-content.test.js`.
  - **Tests:** `TEST_DATABASE_URL=... npm test` asserting required headings, `"110"` staff consistency, and zero `"115 employees"`/`"Association"` regressions.
  - **Acceptance:** All 10 public routes return `200`, pass axe, and contain zero unsourced SR&C claims.

## Steps
1. Audit `about.ejs`, `accountability.ejs`, `businesses.ejs`, `contact.ejs`, `home.ejs`, and `pillar.ejs` against `docs/SITE_CONTENT_INVENTORY.md` and `docs/STRATEGY.md` §2.5 ("Keep it honest"):
   - Confirm `"110 local staff"` (never `"115"`).
   - Confirm `"SR&C"` in visible copy (not `"SRCA"` except in domain/code).
   - Confirm zero invented board names, founding dates, revenue numbers, or false partner claims (never claim World Vision is a current partner).
2. Add clean, clearly labeled `"Content pending from SR&C"` slots for any unconfirmed items (board roster, legal registration ID, named contact person, annual report PDFs) so every rubric section (`CL-B04`, `CL-B07`, `CL-B08`, `CL-B11`) is visibly present and honest.
3. Upgrade `app/src/views/public/map.ejs` and `app/public/js/map.js`:
   - Replace/enhance `#map-list` with a semantic `<table id="map-table">` (`<caption>`, `<thead scope="col">`, `<tbody>`) populated from the same `/api/public/map` JSON response, showing Project/Business, Pillar, Approximate Area, Summary, and As-Of Date.
   - Ensure approved-only pins with rounded coordinates (~11 km homes, ~1 km businesses) and consented photos (when published) appear in both map popups and table rows.
   - Add a concise comment at top of `app/public/js/map.js` documenting the external Map API (Leaflet 1.9.4 + OpenStreetMap tile API, `403-06`).
4. Verify live DB-backed stats end-to-end: confirm approving a new WASH or education entry updates `/`, `/our-work/:pillar`, and `/api/public/map` immediately, and returning/rejecting it removes it.
5. Run `app/scripts/a11y-audit.js` against all public pages to confirm 0 serious/critical axe findings.

## Tests
- `app/tests/public-content.test.js`:
  - All 10 public routes return `200`.
  - `/about` contains History, Leadership/Board, Legal Status, and Partners headings.
  - `/accountability` contains Where Money Goes and Governance/Reports headings.
  - `/contact` contains Named Contact section and inquiry form.
  - `/map` contains `<table` accessible twin markup and `/api/public/map` returns only approved entries with rounded coordinates (<= 2 decimals).
  - No public view contains `"115 employees"` or `"Association"` in visible copy.
- Run `TEST_DATABASE_URL=... npm test` on Neon test DB + `app/scripts/a11y-audit.js` locally.

## Acceptance Criteria
- Every required public page (`CL-B03`–`CL-B08`, `CL-B11`) renders all rubric-required sections with 100% factual honesty.
- `/map` renders both the interactive Leaflet/OpenStreetMap map and an accessible `<table>` twin fed by `/api/public/map`.
- Zero axe serious/critical violations on public pages; `npm test` passes on Neon.

## Risks & Conflicts
- **Branch conflict with `d4/public-brand`:** `d4/public-brand` actively edits `app/src/views/public/*.ejs` and `app/public/css/`. Either coordinate directly with the D4 owner or land this PR after/merged cleanly with D4's template structure so visual styling isn't overwritten.
- **Human dependency:** Liam must send the drafted content-request email to Devin (board names, legal status, named contact, photo consent). Until Devin replies, honest placeholder slots stay in place.

## Out of Scope
- Brand-kit CSS tokens, logo/favicon swaps, font changes, or visual redesign (Wednesday work on `d4/public-brand`).
- Donor video hero or adaptive bandwidth layer (explicitly deferred to Phase 2).
- AWS/deploy changes.
