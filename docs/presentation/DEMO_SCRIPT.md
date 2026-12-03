# Click-by-Click Demo Script (`PRES-06`, `PRES-14`)

**Important:** Use a local app with throwaway data (`npm run dev`), or read-only views of `https://srca.life`. Do not alter production data during rehearsal. (`TEST_DATABASE_URL` is for the test suite only.)

Routes below were verified against `main` and live production (`b571037`) on Dec 2 night.

## Segment A — Public Visitor Flows (Liam, ~3 min)
1. **Home (`/?full=1` on laptop, plus Lite toggle):** Show the 1440p hero video, the 3 pillars (`education`, `water-shelter`, `jobs`), and the live Nov 2026 baseline figures (`105` WASH stations / `450+` people, `977` children, `110` staff, `65` widows). Point out the Lite/Full mode switch in the footer ("same site, two speeds").
2. **Impact Map (`/map`):** Show the interactive OpenStreetMap Solomon Islands map with color- and shape-coded pillar pins (square/circle/diamond matching the legend), hover labels, and `~11 km` rounded coordinates for privacy.
3. **Get involved & Giving (`/get-involved/donor`, `/give` on local demo):** Show the donor inquiry path with conditional fields, consent checkbox, and rate-limited submission; optionally show the Stripe **test-mode** `/give` demo flow + `/admin/gifts` on local (`DONATION_DEMO_ENABLED=true` with a Stripe `sk_test_…` key) and note it ships **off by default** in production and explicitly rejects live keys.
4. **Businesses & Accountability (`/businesses`, `/accountability`):** Show published partner profiles, accountability documents, and published stories.
- **Fallback:** Pre-captured screenshots of `/`, `/map`, and `/get-involved/donor`.

## Segment B — Offline Field App Loop *(reserved for the field owner)*
- **Owner:** Field owner (James) runs the live or recorded airplane-mode walkthrough on `/field/`:
  1. Open installed PWA with **no signal** (`srca-field-v10` Service Worker).
  2. Walk the step-by-step plain-English form, take/attach a photo with consent, show draft safety if reloaded mid-entry, and save to the IndexedDB outbox.
  3. Reconnect on Wi-Fi, tap **Send now**, and hand off the pending entry to Segment C.

## Segment C — Admin Portal, Review, Consent, CRM & Governance (Spencer, ~5 min)
1. **MFA login (`/login` → `/mfa/verify`):** Sign in as a synthetic admin and show the TOTP authenticator step and redesigned grouped sidebar.
2. **Review queue (`/admin/review`):** Open the pending synthetic entry, click **Approve**, and refresh `/` to show the live headline numbers move immediately.
3. **Consent withdrawal (`/admin/consent`):** Withdraw consent on a synthetic photo, then open `/api/public/media/:id` in a new tab to prove it returns `404` immediately.
4. **Lite CRM (`/admin/crm`, `/admin/crm/:id`, `/admin/follow-ups`):** Show inquiry triage, contacts, follow-up tasks, AI reply draft (human-edited, never auto-sent), `crm:view_financials` masking (compare Viewer role via **Preview as Role**), and **Export CSV** (`/admin/crm/export.csv` with formula-injection protection).
5. **Governance & Gifts (`/admin/governance`, `/admin/gifts`):** Show the append-only audit log recording the approval, withdrawal, and CSV export, plus `/admin/gifts` for recorded Stripe test-mode gifts.
- **Fallback:** Local app (`npm run dev`) with seeded synthetic data plus a short pre-recorded backup clip if conference Wi-Fi drops.
