# Click-by-Click Demo Script (`PRES-06`, `PRES-14`)

**Important:** Use a local app with throwaway data, or read-only views of the live public site. Do not change production data during rehearsal. (`TEST_DATABASE_URL` is for the test suite only.)

Routes below were checked against `main` on Dec 2.

## Segment A — Public Visitor Flows (Liam, ~3 min)
1. **Home (`/`):** Show the 3 pillars and the Nov 2026 baseline figures.
2. **Get involved (`/get-involved`, then `/get-involved/donor` and `/get-involved/university`):** Submit a synthetic inquiry on the local app. Show the conditional fields and the consent checkbox.
3. **Map & accountability (`/map`, `/businesses`, `/accountability`):** Show the Leaflet map (loaded with an integrity hash, pins generalized by about 11 km).
- **Fallback:** Pre-captured screenshots of `/`, `/get-involved/donor` and `/map`.

## Segment B — Field App Offline Loop *(reserved for the field owner)*
- **Owner:** Field owner (James) supplies the live or recorded airplane-mode walkthrough and evidence (`/field`).
- **Handoff point:** Field owner leaves a synthetic pending entry in the local queue for Segment C.

## Segment C — Admin Portal, Review, Consent & CRM (Spencer, ~5 min)
1. **MFA login (`/login`, then `/mfa/verify`):** Sign in as a synthetic admin and show the TOTP step.
2. **Review queue (`/admin/review`):** Open the pending synthetic entry, click **Approve**, refresh `/` to show the live totals change.
3. **Consent (`/admin/consent`):** Withdraw consent on a synthetic photo, then open `/api/public/media/:id` in a new tab to show `404`.
4. **Lite CRM (`/admin/crm`, then `/admin/crm/:id`):** Show contacts (`/admin/crm/:id/contacts`), follow-up tasks (`/admin/crm/:id/tasks`), the financials masking (compare a Viewer role), and **Export CSV** (`/admin/crm/export.csv`; cells starting with `=`, `+`, `-` or `@` get a `'` prefix).
5. *(If merged)* **Audit log page:** the admin stack PRs (#27, #55–#59, #74) are not on `main`. Do not demo `/admin/governance` unless they merge first.
- **Fallback:** Local app (`npm run dev`, port 3000) plus a pre-recorded clip if conference Wi-Fi drops.
