# Plan 04 — Inquiry Form Conditional UX Leftovers & Privacy Policy Completeness

**One-line goal:** Close the remaining client/server edge cases on the inquiry form (`/contact` conditional fields, `country_state` server validation, CRM manual intake fields) and add data-retention and AI-boundary sections to `/privacy`.  
**Serves:** IS 403 | IS 402

## Rubric Lines Covered
- **IS 403 / Client:** `403-2` (Public site & inquiry form, 12 pts), `403-5` (Lite CRM intake, 12 pts), `403-10` (Privacy & consent, 7 pts), `CL-B12` (14 inquiry form fields + conditional rules), `CL-F06` (Privacy policy page), `CL-F07` (Form consent & data minimization)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** PR #5 and PR #9 (`010_consent_no_default.sql` + `inquiryValidation.js`) already shipped almost all of `CL-B12`, **but** overnight Thursday faculty probing will test `/contact` directly (switching `inquiry_type` to `university` or `business`) and inspect `/privacy` for retention and AI handling. Closing these small gaps prevents avoidable friction.
- **Suggested Timing:** **Tue Night / Wed AM** (small, fast PR right after PRs #2–#9 merge).

## Current State (Verified on `feat/eb-runtime-config`)
- **Already shipped in PR #5 + PR #9:**
  - `app/src/services/inquiryValidation.js`: Enforces `organization` required for `funder`/`university`/`business`, `giving_range` only for `donor`/`funder`, `university_program` only for `university`.
  - `app/src/db/migrations/010_consent_no_default.sql`: Drops default on `consent_to_contact` and enforces `CHECK (consent_to_contact IS TRUE)`.
  - `app/src/views/public/privacy.ejs`: Already covers newsletter opt-in (honest about no auto-unsubscribe link), country/state/role/inquiry fields, deletion contact (`hello@srca.life` + `/contact`), beneficiary consent, map rounding (~11 km / ~1 km), and EXIF stripping.
- **Verified leftovers:**
  1. On `/contact` (`app/src/routes/public/index.js:391-400`, `_inquiry-form.ejs:57-127`), there is no progressive-enhancement toggle: `giving_range` is shown even when `inquiry_type` defaults to `other` (causing a 400/redirect if a visitor fills it), `university_program` is never rendered on `/contact` even if the visitor picks `university`, and `organization` is not marked required when switching to institutional types.
  2. `country_state` is `required` in HTML (`_inquiry-form.ejs:70`) but not enforced server-side on `POST /api/inquiries` (`app/src/routes/api/inquiries.js:95,100`).
  3. Staff manual intake (`POST /admin/crm` in `app/src/views/admin/crm.ejs:29-75`) enforces consent attestation + `conditionalRuleError`, but omits `organization_role`, `country_state`, `university_program`, `support_types`, and `newsletter_opt_in`.
  4. `app/src/views/public/privacy.ejs` does **not** yet state **data retention** windows or **AI data boundaries** (Bedrock off by default, categories/counts only, no beneficiary PII or unconsented photos sent to AI).

## Files to Touch
- `app/src/views/public/_inquiry-form.ejs` (render `university_program` wrapper on `/contact` with `hidden` toggle; attach minimal external JS or nonce-safe script to toggle `giving_range`, `university_program`, and `organization` `required` when `inquiry_type` changes)
- `app/public/js/inquiry-form.js` (new tiny plain-JS progressive enhancement, <1 KB, CSP-safe with no inline handlers)
- `app/src/routes/api/inquiries.js` (enforce `country_state` required on public submissions unless omitted by legacy test — check `inquiry-form.test.js` & `triage.test.js` fixtures first!)
- `app/src/routes/admin/index.js` + `app/src/views/admin/crm.ejs` (add optional `organization_role`, `country_state`, `university_program`, `support_types` inputs to manual intake)
- `app/src/views/public/privacy.ejs` (add concise **How long we keep it** and **Automated helpers (AI)** sections in plain English)
- `app/tests/inquiry-rules.test.js` (add tests for `/contact` university/donor toggles & `country_state` validation)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — `/contact` Conditional Field Toggle + Server `country_state` Enforcement (`~160 lines`)**
  - **Goal:** Add CSP-safe progressive-enhancement toggle (`app/public/js/inquiry-form.js`) on `/contact` for `giving_range`, `university_program`, and `organization` required state, and enforce `country_state` server-side on `POST /api/inquiries`.
  - **Files:** `app/public/js/inquiry-form.js`, `app/src/views/public/_inquiry-form.ejs`, `app/src/routes/api/inquiries.js`, `app/tests/inquiry-rules.test.js`.
  - **Tests:** `npm run check` (verify `/contact` HTML markup, `country_state` 400/303 validation, and all existing inquiry/triage tests green).
  - **Acceptance:** Switching `inquiry_type` on `/contact` toggles conditional fields with zero CSP errors; missing `country_state` is rejected cleanly.

- **Slice 2 — Privacy Policy Retention & AI Boundaries (`~80 lines`)**
  - **Goal:** Add plain-English retention and AI-boundary sections to `/privacy`. If a retention period is unconfirmed, state that it is pending rather than inventing one.
  - **Files:** `app/src/views/public/privacy.ejs`, `app/tests/inquiry-rules.test.js`.
  - **Tests:** `npm run check` + `app/scripts/a11y-audit.js` on `/privacy` in the Neon-backed test app.
  - **Acceptance:** `/privacy` reflects confirmed policy and actual AI handling; 0 axe serious/critical issues.

- **Slice 3 — CRM Manual Intake Parity (`~100 lines`)**
  - **Goal:** Add `organization_role`, `country_state`, and `university_program` to staff manual CRM intake.
  - **Files:** `app/src/views/admin/crm.ejs`, `app/src/routes/admin/index.js`, `app/tests/inquiry-rules.test.js`.
  - **Tests:** `npm run check`; verify the three persisted fields with synthetic records on Neon.
  - **Acceptance:** Staff-created inquiries preserve the same relevant data as public-form submissions.

## Steps
1. Follow [BUILD_ORDER.md](BUILD_ORDER.md); start the slice from current `origin/main` after its prerequisites have merged and target `main`.
2. Add `app/public/js/inquiry-form.js` (~40 lines plain JS, no build step) that listens to `change` on `select[name="inquiry_type"]` and:
   - Shows/enables `giving_range` only for `donor` and `funder` (clears value when hidden so browsers don't submit stale data).
   - Shows/enables `university_program` only for `university` (clears value when hidden).
   - Toggles `required` + visual "(required)" hint on `organization` for `funder`, `university`, and `business`.
   - Runs once on `DOMContentLoaded` so `/contact` starts clean (`other` hides both `giving_range` and `university_program`).
3. Update `app/src/views/public/_inquiry-form.ejs` to include the `university_program` container on `/contact` (hidden by default unless `inquiryType === 'university'`) and load `/js/inquiry-form.js` with `defer`.
4. Check `app/tests/triage.test.js` and `app/tests/inquiry-form.test.js` for `country_state` in existing payloads; enforce non-empty `country_state` on `POST /api/inquiries` (returning clear error message + 400/303) and update any fixture that omitted it.
5. Add `organization_role`, `country_state`, and `university_program` fields to the manual CRM intake form (`app/src/views/admin/crm.ejs` + `POST /admin/crm`) so staff-entered inquiries match public-form parity.
6. Update `app/src/views/public/privacy.ejs` with two plain-English sections:
   - **How long we keep your information:** Confirm the retention and deletion policy with SR&C; document the existing deletion contact without promising an unverified period or outcome.
   - **Automated helpers (AI):** Plainly state that simple rules sort inquiries by default; optional AI triage (Amazon Bedrock) is off by default and, if enabled, receives only form categories/counts — never beneficiary personal details, child names, or unconsented photos.
7. Run axe-core on `/contact`, `/get-involved/donor`, and `/privacy` to verify zero a11y regressions.

## Tests
- Extend `app/tests/inquiry-rules.test.js`:
  - `GET /contact` HTML includes both `giving_range` and `university_program` containers and `/js/inquiry-form.js`.
  - `POST /api/inquiries` without `country_state` returns `400` / `303 ?error=country_state`.
  - `GET /privacy` includes retention and AI-boundary text.
- Run full `npm run check` on Neon test DB.

## Acceptance Criteria
- Switching `inquiry_type` on `/contact` dynamically shows/hides `giving_range` and `university_program` and updates `organization` required state without CSP errors.
- Server enforces `country_state` on public inquiry submissions; all conditional rules still pass.
- `/privacy` covers all fields collected, newsletter opt-in, deletion contact, beneficiary consent, retention, and AI boundaries in plain English.
- `npm run check` passes on Neon test DB.

## Risks & Conflicts
- **CSP:** Do not use inline `onchange=` handlers (blocked by Helmet CSP). Use external `app/public/js/inquiry-form.js`.
- **Branch coordination:** `d4/public-brand` owns `app/src/views/public/*.ejs` (excluding `_inquiry-form.ejs`). Coordinate edits to `privacy.ejs` so they don't collide with `d4/public-brand`.
- **No DB migration needed** (all columns already exist in `005_crm.sql` + `010_consent_no_default.sql`).

## Out of Scope
- Visual redesign of `/contact` or `/privacy` (handled by `d4/public-brand` on Wednesday).
- Adding `/get-involved/funder` or `/get-involved/volunteer` routes (brief specifies 3 paths: donors, universities, businesses — already built).
- Live SES email sending or AWS changes.
