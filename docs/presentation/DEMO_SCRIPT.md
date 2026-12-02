# Click-by-Click Demo Script (`PRES-06`, `PRES-14`)

**Important:** Use synthetic test data on the isolated test app (`TEST_DATABASE_URL`) or verified read-only public views. Do not modify production data during rehearsal.

## Segment A — Public Visitor Flows (Liam, ~3 min)
1. **Home (`/`):** Show the 3 pillars (Education, Water & Shelter, Local Jobs) and Nov 2026 baseline figures.
2. **Donor / Partner / University (`/get-involved` → `/get-involved/donor`, `/get-involved/university`):** Submit a synthetic inquiry; show conditional fields (`giving_range` on donor/funder, `university_program` on university, `country_state` required) and explicit consent checkbox.
3. **Map & Businesses (`/map`, `/businesses`):** Show Leaflet map (SRI-pinned `cdnjs`, generalized ~11 km pins) and accountability docs (`/accountability`).
- **Fallback:** Pre-captured screenshots of `/`, `/get-involved/donor`, and `/map`.

## Segment B — Field App Offline Loop *(Reserved for Field Owner)*
- **Owner:** Field owner (James) supplies the live/recorded airplane-mode PWA walkthrough and performance evidence.
- **Handoff point:** Field owner leaves a synthetic pending entry in the test queue for Segment C.

## Segment C — Admin Portal, Review, Consent & CRM (Spencer, ~5 min)
1. **MFA Login (`/login` → `/mfa/verify`):** Sign in as synthetic Admin; show TOTP MFA gate.
2. **Review Queue (`/admin/review`):** Open the pending synthetic entry, click **Approve**, and refresh `/` to show live public totals increment.
3. **Consent Withdrawal (`/admin/consent`):** Withdraw consent on a synthetic photo; open `/api/public/media/:id` in a new tab to show immediate `404`.
4. **Lite CRM (`/admin/crm` → `/admin/crm/:id`):** Show deduplicated contact, additional contacts (`/admin/crm/:id/contacts`), follow-up tasks (`/admin/crm/:id/tasks`), `crm:view_financials` masking (switch/compare Viewer role), and **Export CSV** (`/admin/crm/export.csv` with `'` formula prefix).
5. **Governance / Audit (`/admin/governance` in PR #58):** Show append-only `audit_logs` with `action_type` filter.
- **Fallback:** Local test app (`npm run dev` on `:3000`) + pre-recorded clip if conference Wi-Fi drops.
