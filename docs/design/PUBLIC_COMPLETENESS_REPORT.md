# Public Completeness, Accessibility & Scope Report

**Date:** 2026-12-01  
**Branch / SHA context:** The automated checks in sections 2 and 3 were run on 2026-12-01 against a local build that combined the public slices of #82, #83 and #84 (off `main@c6eb576`). Those PRs are now merged. The matrix in section 1 was re-checked on 2026-12-02 against the views and routes on `main@7baee16`. Production still runs `6fc6643`, so none of this is deployed yet. "On main" below means merged, not live.  
**Rubric IDs:** `403-02`, `403-06`, `403-09`, `CL-A01`–`CL-A05`, `CL-B02`–`CL-B12`, `CL-F08`

---

## 1. Public Page Completeness Matrix

| Route | Status on main | What is implemented | Pending client facts / scope notes |
|---|---|---|---|
| `/` | On main | Brand Kit v2 header/footer, CMS `hero` + `impact_intro`, live DB-backed stats (`public_impact_stats`) with `<time>` as-of date, 3 pillar cards, map teaser, 3 Get Involved doors | Hero photo & client sign-off on Nov 2026 numbers |
| `/our-work/education`, `/water-shelter`, `/jobs` | On main | Honest pillar copy (removed unsourced school/village/widow-business claims), DB-backed pillar stats with an as-of date, project cards (name, area, status, summary). No stories section on main yet | Consented pillar photos & stories |
| `/map` | On main | Leaflet 1.9.4 (cdnjs SRI) + OpenStreetMap tiles (`403-06`), semantic `<table>` twin (`<caption>`, `<th scope="col">`, `tabindex="0"` region), click-to-load consented photos, blocked-CDN fallback | **JS limitation:** `/map` table requires JS (`<noscript>` points to `/` live numbers). Confirmed province/community list pending. |
| `/businesses` | On main, basic | DB-backed cards from public business rows: name, area, status, summary. Start date and staff count show "not yet reported" and there is no profile link, because the page on main does not read those fields. Empty and error states are handled | Start date, staff count, sustainability progress and `/businesses/<slug>` profile pages depend on held PR #56 and real data from SR&C |
| `/about` | On main, content pending | Distinct **History**, **Board & leadership** (`team_and_partners` public rows), **Legal status**, and **Partners** sections; no invented names/dates/World Vision claim | **Client content pending:** board roster, legal registration ID/tax status, confirmed partner list |
| `/accountability` | On main, content pending | **Where money goes** (non-invented summary), **How we count** + `<time>` as-of date, separated **Annual reports** and **Governance documents** (`accountability_documents` + `publishable_media` consent check) | **Client content pending:** official annual reports, governance docs, confirmed funding split |
| `/contact` | On main, content pending | **Named point of contact** pending slot + full inquiry form (`consent_to_contact`, conditional fields, rate limit, honeypot) | **Client content pending:** named contact person, title, email (`docs/updates/DEVIN_CONTENT_REQUEST_DRAFT.md` ready, unsent) |
| `/get-involved` and its `donor`, `university`, `business` paths | On main | All 3 paths prefill `inquiry_type` & `?pillar=`; donor path explicitly states no online payment is collected (`docs/ops/DONATIONS_OPTIONS.md`) | Giving tiers & method confirmation pending |
| `/privacy` | On main | Privacy, consent, withdrawal, AI boundary, and retention disclosures | Legal entity / privacy contact confirmation |
| University Project Board (`CL-B10`) | **Deferred / blocked** | `/get-involved/university` inquiry path preserved | No written team decision found in repo authorizing Lean V1 or Scoring/Milestones; remains deferred |

---

## 2. Accessibility Audit (Automated + Keyboard + Viewport)

**Tooling (measured 2026-12-01 on the local combined build above, not on production):** Headless `Chrome/158.0.8127.38` via `puppeteer-core` + `axe-core` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`).  
*These axe and keyboard results are from that 2026-12-01 run and have not been re-run on `main`. Re-run after the next deploy.*  
*Note: Automated axe-core checks do not constitute full WCAG 2.2 AA certification; manual screen-reader and cognitive review are still recommended.*

### 2.1 Axe-core & Layout Reflow (1280px, 360px, 200% Zoom at 640px)

Every public route below returned **0 serious/critical** violations, **0 other** violations, **0 horizontal overflow** (`scrollWidth === innerWidth`), **0 images missing `alt`**, and **1 `<h1>` per page** across all 3 viewports (`1280x900`, `360x800`, `640x450`):

- `/` (200)
- `/our-work/education` (200)
- `/our-work/water-shelter` (200)
- `/our-work/jobs` (200)
- `/map` (200)
- `/businesses` (200)
- `/about` (200)
- `/accountability` (200)
- `/contact` (200)
- `/get-involved` (200)
- `/get-involved/donor` (200)
- `/get-involved/university` (200)
- `/get-involved/business` (200)
- `/privacy` (200)
- `/does-not-exist-404` (404)

### 2.2 Keyboard Navigation & Mobile Menu (360px)

- **Tab order & visible focus:** Tested `/`, `/map`, `/contact`, `/about`, and `/get-involved/donor` (up to 35 Tab stops each). First Tab stop on every page is `"Skip to main content"`. **0 focus stops** lacked a visible focus outline or box-shadow.
- **360px Mobile Menu (`#mobile-panel`):** Clicking `.nav-toggle` opens `#mobile-panel`, moves focus inside the panel, and marks `#main` `inert`. Pressing `Escape` closes `#mobile-panel`, removes `inert`, and returns focus to `.nav-toggle`.

---

## 3. External Map API & Blocked-CDN Verification (`403-06`, B2)

- **External requests on `/map` (2026-12-01 local build):** Captured real browser requests to `cdnjs.cloudflare.com` (Leaflet 1.9.4 CSS/JS with SRI) and `a/b/c.tile.openstreetmap.org` (OpenStreetMap raster tiles), alongside `/api/public/map`.
- **Blocked-CDN fallback test:** With all non-localhost requests aborted (`cdnjs` and `tile.openstreetmap.org` blocked), `#impact-map` hid cleanly, `#map-table-body` still rendered the API-fed row (`1` row), and `#map-status` announced: `"The map could not load, so the table below lists every place."`
