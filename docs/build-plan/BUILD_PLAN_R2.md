# SR&C Build Plan — Round 2 (`BUILD_PLAN_R2.md`)

**Project:** BYU INTEX Fall 2026 — Team 4-07 · Solomon Rise & Care Association (**SR&C**, `srca.life`)  
**Audience:** Claude Opus build agents (5 parallel lanes) + ChatGPT Sol (post-build review)  
**Thesis:** **"Every number has a receipt."**  
**Baseline:** Working Express/EJS/PostgreSQL app in `app/` with **23/23 automated tests passing** (`npm test`), offline field PWA (`~110 KB` raw), RBAC + TOTP MFA, live SQL views, and approved visual direction in `docs/design/mockup-bf/`.

---

## 1. TL;DR

- **Goal of Round 2:** Turn the working plain-UI scaffold in `app/` into a competition-winning, WCAG 2.2 AA, live-data-backed SR&C platform wearing the approved `mockup-bf` design (Header A clean white, Fraunces + Montserrat, calmer flag palette, Lite-first / Full-enhanced two-speed architecture) — **without breaking a single route, permission check, CSRF token, API contract, or any of the 23 passing tests.**
- **Key thesis deliverable:** Add a live **"How we count" / receipt trace-back page (`GET /how-we-count`)** plus the **`$0` Donor-Update Fact Sheet (`/admin/donor-updates`)** so clicking any headline number (`977`, `105` / `at least 450`, `110`, `65`) walks straight back to its approved `field_entries` rows (`[Entry #ID]`), dates, and approval timestamps.
- **High-ROI Admin upgrades:** Restyle `/admin/*` with brand v2 tokens (Fraunces + Montserrat, navy primary buttons, zero JS), wire the missing **"Preview as role" button** on `/admin/roles`, add a read-only **Audit Log viewer (`/admin/audit`)**, add full CRUD for **Projects & Businesses (`/admin/projects`)**, and show the 4 live `public_impact_stats` numbers on `/admin`.
- **Calmer flag palette (LOCKED):** Unlike `mockup-bf`'s full-bleed colored pillar bands, all pillar sections and interior page headers sit on **sand (`#F7F3EA`) or white (`#FFFFFF`)** with **pillar-color accents only**. The **only full navy bands** are the **Home proof panel** and the **footer** (target ratio: **~70% neutral / ~20% navy / ~8% pillar accents / ~2% yellow Donate button only**).
- **Hero photos (LOCKED):** Pan-and-zoom across **3 donor-label-free photos only**: `small-business-classes.webp`, `home-construction.webp`, and `village-jetty.webp`. **Zero water-tank photos with the Church donor label on the hero.**
- **Parallel execution:** **5 lanes with strictly disjoint file ownership** (zero overlapping files across lanes) governed by frozen Shared Contracts (§4).

---

## 2. Scope for Round 2 (Ordered by Rubric Points + Demo Impact per Hour)

Every item below preserves all locked decisions and the 23 existing tests.

| Priority | Workstream | Rubric IDs / Pitch Impact | Core Requirements |
|---|---|---|---|
| **P0-1** | **Design Tokens, Brand Assets, Header A & Adaptive Lite/Full Shell** | `403-02`, `403-09`, `403-10`, `CL-A01..A03`, `CL-D02`, `PRES-06` | Port `brand-kit-v2` SVGs + favicons + curated WebP photos into `app/public/img/`; replace `tokens.css` with unified Fraunces + Montserrat v2 tokens (League Spartan **only** inside outlined logo SVG); ship Header A clean white + calm deep-navy footer + Lite-first/Full-enhanced `adaptiveMode.js`, `core.js`, and `enhance.js` (no Barba SPA hijacking on Express routes so CSRF/Leaflet never break). |
| **P0-2** | **Public Site Core Port (Home, Our Work Hub, 3 Pillars, Impact Map) Wired to Live Data + Unsupported Copy Fixes** | `403-02`, `403-06`, `CL-B01..B06`, `CL-D04`, `PRES-06` | Port `mockup-bf` Home, Our Work hub (`/our-work`, replacing 302 redirect), 3 Pillar pages (`/our-work/education`, `/our-work/water-shelter` with Housing Repair folded in, `/our-work/jobs`), and `/map` into EJS backed by live SQL (`public_impact_stats`, `public_pillar_stats`, `public_map_pins`, `projects_businesses`, `cms_sections`). Calm down pillar bands to sand/white + accents. Fix all 7 unsupported copy defects. Wire `/map` to `/api/public/map` with distinct WCAG 1.4.1 pin shapes (circle/diamond/square), keyboard pan/zoom (WCAG 2.5.7), and a **server-rendered HTML table twin**. |
| **P0-3** | **"How We Count" / Receipt Trace-Back Page + Accountability, About, Businesses, Privacy** | `CL-B02`, `CL-B04`, `CL-B07`, `CL-B08`, `CL-F06`, `PRES-07`, `PRES-10` | Build `GET /how-we-count` (`public/how-we-count.ejs`) + link every public figure (`977`, `105`, `110`, `65`) directly to its anchor (`#metric-school`, `#metric-wash`, `#metric-staff`, `#metric-food`) and its live list of approved source entries (`Entry #ID`, date, program, general area, count, approved date — zero private notes/GPS/names). Port `mockup-bf` Accountability (with live `accountability_documents` shelf + CT 134 of 2026 + `[Waiting on SR&C]` badges), About (local team first, Humanitarian Assistance section, 5 values, Founders bio strictly from `SRCA Founders Bio.docx`, CMS `story`/`approach`), Businesses (live `projects_businesses` pilots, honest "Pilot (planning)"), and Privacy (accurate ~11 km home / ~1 km business map precision, 3-cookie table, AI-off wording). |
| **P0-4** | **Public Inquiry Forms Wired to `/api/inquiries` with ALL Brief Fields** | `CL-B09`, `CL-B11`, `CL-B12`, `CL-C08..C11`, `402-11` | Port `mockup-bf` Get Involved 3-audience selector + Contact layout into `get-involved.ejs`, `involve-form.ejs`, `contact.ejs`, and `_inquiry-form.ejs`, posting via plain HTML `POST /api/inquiries` (CSRF + honeypot `website`). Add all missing brief fields: `organization_role`, `country_state`, `support_types[]` (including new `expertise` key via migration `009`), `newsletter_opt_in`, conditional `university_program`, and USD `giving_range` **for donors/funders only** (`showGiving: false` on Business). Fix "Not sure yet USD" bug and stop anonymous POSTs from overwriting an existing non-empty `contacts.full_name`. |
| **P0-5** | **Admin Portal Restyle + 4 Missing High-Visibility Screens** | `403-04`, `403-07`, `CL-B07`, `CL-C02`, `CL-C07`, `CL-C13`, `CL-E04`, `CL-F03`, `PRES-09` | Restyle `admin.css` + `admin-top.ejs` with brand v2 tokens (Fraunces headings/KPIs + Montserrat UI, `--navy` primary buttons, zero JS). Add: (1) **Audit Log viewer** (`GET /admin/audit`, `roles:manage`), (2) **"Preview as role" buttons** on `/admin/roles` + `brief_alias` badges, (3) **Projects & Businesses full CRUD** (`/admin/projects`, `cms:edit`/`cms:publish`), and (4) **$0 Donor-Update / Accountability Fact Sheet** (`/admin/donor-updates`) linking every approved figure to `[Entry #ID]`. Also add missing sidebar links, show the 4 live `public_impact_stats` numbers on `/admin`, honor `?overdue=1` in CSV export, show new contact/support-type fields on CRM detail, and grant `field:review_all` to `Website & Content Admin` (`editor`) in migration `009`. |
| **P0-6** | **Field PWA Polish (`/field`) Under 300 KB Budget** | `403-11`, `CL-D01..D11`, `CL-C15..C16`, `PRES-08` | Upgrade `/field` UX for low-cost Android outdoors while staying strictly `< 300 KB` raw (zero web fonts): `− / +` 56px numeric steppers, plain Grade 5–7 labels (`Send now` / `Sending…` / `Sent` / `Needs help`), `School fees` & `WASH station` at top, remove `"Family name"` PII placeholder (`form.js:35`), hide raw 5-decimal GPS on form & conflict screens, add read-aloud consent script box + clearer consent-before-camera progression, IndexedDB draft autosave so battery/camera eviction never wipes an entry, project dropdown filtered by entry type, navy primary + WCAG AA focus ring, and `sync.js` `fetchMe()` retry fix. |
| **P0-7** | **Auth Page Styling (`/login`, `/field/login`, `/mfa/*`)** | `403-03`, `403-09`, `CL-C01` | Restyle `fieldLogin-top.ejs` and `auth/*.ejs` under the `< 30 KB` / system-font budget: swap green button to `--navy`, fix the **WCAG 1.4.11 failure** on `fieldLogin-top.ejs:32` (replace yellow-on-white focus outline with `3px solid #0B3A7E` + `2px white offset`), add short white brand logo SVG + 3-step visual hint on MFA setup, preserve exact test hooks in `login.ejs` and `mfa-setup.ejs`. |

### Unsupported Copy Defects to Eliminate in Round 2 (Mandatory Checklist)
1. `app/src/routes/public/index.js` & `app/src/services/stats.js` & `app/public/js/map.js`: Rename `"Water & Shelter"` → **`"Clean Water & Shelter"`** and `"Local Jobs"` → **`"Job Creation"`** everywhere in UI text (keep URL slugs `/our-work/water-shelter` and `/our-work/jobs`).
2. `routes/public/index.js` (Education): Delete unsourced `"We work with local schools and teachers."` Replace with sourced copy (Nursery–Form 7 school fees, uniforms/books for families without income, mentoring, authorized P-13 provider, BYU Pathway partner).
3. `routes/public/index.js` (Clean Water & Shelter): Change `"We build and fix WASH stations in villages."` → **`"Local SR&C crews build complete WASH stations (water tank, toilet, shower, and sink) at members' homes."`**
4. `routes/public/index.js` (Job Creation) & `businesses.ejs` & `home.ejs`: Delete `"helps small businesses grow, including businesses run by widows and single mothers"` and `"work they can count on"` — replace with `"A job first, then a business"` (110 local staff on crews/operations; 2 community pilots in planning: Café & Shave Ice Pilot and Farming & Gardens Pilot).
5. `stats.js` & Home/Accountability copy: Render `450` WASH people as **`"at least 450 people"`** (or **`"450+ people"`** only when `washPeople === 450`, or `"at least <%= fmt(stats.washPeople) %> people"` — consistent with `SITE_CONTENT_INVENTORY.md` rule D16, never hardcoding 450!).
6. `map.ejs`, `privacy.ejs`, `routes/api/public.js`, `stats.js`: Align all map privacy text to **`~11 km (general area) for home-based work including WASH stations, school fees, food support, and visits; ~1 km for town-level businesses`**, remove `wash_station` from `SITE_ENTRY_TYPES` in `stats.js:84`, and stop displaying `people_served` on individual map pin popups.
7. `field-app/js/form.js:35`: Remove `"Family name, anything to fix"` placeholder → **`"What was built or anything to fix. No names."`**
8. `_inquiry-form.ejs:87`: Do not append `" USD"` to `"Not sure yet"` (stop rendering `"Not sure yet USD"`).

---

## 3. Parallel Build Lanes (Strict Disjoint File Ownership)

**Hard Rule:** Each file in `app/` belongs to **exactly one lane**. No agent edits outside its lane's file list. All 5 lanes build in parallel against the Shared Contracts in §4.

---

### Lane 1 — Foundation, Tokens, Brand/Photo Assets, Adaptive Layer & Auth Pages
**Mission:** Stand up the shared CSS tokens, copy brand SVGs/favicons and curated photos into `app/public/`, build the clean-white Header A and deep-navy Footer layout partials, wire server+client Lite/Full two-speed loading, and polish all auth/MFA pages to WCAG 2.2 AA.

- **Exact Owned Files:**
  - `app/public/img/brand/*` *(copied from `docs/branding/brand-kit-v2/assets/logo/svg/`)*
  - `app/public/favicon.ico`, `app/public/favicon.svg`, `app/public/favicon-16.png`, `app/public/favicon-32.png`, `app/public/favicon-48.png`, `app/public/apple-touch-icon.png`, `app/public/android-chrome-192.png`, `app/public/android-chrome-512.png`, `app/public/site.webmanifest` *(copied from `docs/branding/brand-kit-v2/assets/favicon/`)*
  - `app/public/img/photos/lite/*` and `app/public/img/photos/full/*` *(copied per §4.5 manifest from `docs/client-photos/web-1200/` and `docs/client-photos/web/`)*
  - `app/public/css/tokens.css`
  - `app/public/js/core.js` *(NEW)*
  - `app/public/js/enhance.js` *(NEW)*
  - `app/src/middleware/adaptiveMode.js` *(NEW)*
  - `app/src/app.js` *(mount `adaptiveMode` middleware before routes; do NOT weaken Helmet/CSP/CSRF/session/rateLimit)*
  - `app/src/views/layouts/public-top.ejs`
  - `app/src/views/layouts/public-bottom.ejs`
  - `app/src/views/layouts/fieldLogin-top.ejs`
  - `app/src/views/layouts/fieldLogin-bottom.ejs`
  - `app/src/views/auth/login.ejs`
  - `app/src/views/auth/mfa-setup.ejs`
  - `app/src/views/auth/mfa-verify.ejs`
  - `app/src/views/auth/message.ejs`
- **Mockup Parts Ported:**
  - Header A clean white sticky bar (`.site-header`, full + short horizontal logo SVGs, 5 links with `Our Work` dropdown + single yellow `Donate` pill → `/get-involved/donor`, full-screen sand `.mobile-drawer` with numbered links `01`–`05`).
  - Deep navy `.site-footer` (white horizontal logo, mission line, Honiara office address/phones/email from `CLIENT_DOCS_TEXT.md`, 4 link columns including `How we count`, `Our Businesses`, `Privacy`, `Staff login`, `CT 134 of 2026` legal line, USD note, and Lite/Full mode pill + toggle button).
  - `mockup-bf/assets/core.js` (header scroll shadow, accessible mobile drawer with `inert` + focus trap + Esc, dropdown keyboard toggle, hero slide buttons + WCAG 2.2.2 Pause/Play toggle, Lite/Full toggle, conditional inquiry form visibility **without** calling `e.preventDefault()` on submit!).
  - `mockup-bf/assets/enhance.js` (post-`load` Lite→Full upgrade: `data-full-src` image swap + dynamic CDN load of Lenis `1.1.18`, GSAP `3.12.5` + ScrollTrigger, Swiper `11.1.15`; **omit Barba.js SPA interception** so Express CSRF tokens and Leaflet map loads stay 100% reliable).
- **Data Sources & Routes:**
  - `adaptiveMode.js` reads query `?lite=1`/`?full=1`, cookie `srca_mode`, header `Save-Data: on`, and `CloudFront-Viewer-Country: SB` → sets `res.locals.siteMode` (`'lite'` or `'full'`) and `res.locals.forceLite` (boolean). `/field/*` is always lite.
  - Auth views consume existing `routes/auth/index.js` locals (`title`, `entry`, `formAction`, `email`, `notice`, `error`, `csrfToken`, `qrDataUrl`, `secret`, `otpauthUrl`, `heading`, `message`, `link`, `user`). Do NOT change auth routes or handlers.
- **Acceptance Checks:**
  - `tokens.css` defines Fraunces (`--font-display`) and Montserrat (`--font-body`), zero League Spartan Google Font `<link>` anywhere in `public-top.ejs`, `fieldLogin-top.ejs`, or `tokens.css`.
  - Yellow `#FCD116` is never used as text or as a focus outline on white/sand (`fieldLogin-top.ejs` focus outline is `3px solid #0B3A7E` with `2px white offset`).
  - Mobile drawer sets `inert` on `<main>` and `<footer>` when open, traps focus, closes on `Esc`, and returns focus to `[data-menu-open]`. Works with JS disabled (CSS fallback or direct links).
  - `GET /?lite=1` sets `data-mode="lite"` and loads zero Lenis/GSAP/Swiper scripts; `GET /?full=1` allows `enhance.js` to upgrade after `load`.
  - `login.ejs` error markup stays `<div class="error" role="alert">...</div>` (plain text child — required by `tests/auth-mfa.test.js:117`).
  - `mfa-setup.ejs` outputs raw `<code><%= secret %></code>` verbatim (required by `tests/auth-mfa.test.js:41`).
  - `/login` and `/field/login` stay `< 30 KB` total transfer with zero external font or script requests.

---

### Lane 2 — Public Site Core: Home, Our Work Hub, 3 Pillars, Impact Map, Public CSS & Stats Service
**Mission:** Port the calmer `mockup-bf` visual system into `public.css`, wire Home, Our Work hub, the 3 Pillar pages, and the Impact Map to live PostgreSQL data, expose approved-entry receipt data in `stats.js`, and fix all public-route copy defects.

- **Exact Owned Files:**
  - `app/public/css/public.css`
  - `app/public/js/map.js`
  - `app/src/services/stats.js`
  - `app/src/routes/api/public.js`
  - `app/src/routes/public/index.js`
  - `app/src/views/public/home.ejs`
  - `app/src/views/public/our-work.ejs` *(NEW)*
  - `app/src/views/public/pillar.ejs`
  - `app/src/views/public/map.ejs`
- **Mockup Parts Ported:**
  - `mockup-bf/assets/styles.css` → `app/public/css/public.css`, refactored to consume `tokens.css` variables AND **calmed per Locked Decisions**:
    - `.pillar-band` uses `--sand` or `--white` backgrounds (alternating) with **pillar-color accents only** (4px top/left accent rule or pillar dot + pillar-colored stat numeral/link — `--blue` for Education, `--lagoon-text` `#07729F` / `--lagoon` for Water & Shelter, `--green` for Job Creation). **NO full-bleed blue/teal/green section backgrounds.**
    - `.page-hero` uses calm `--sand` or `--white` background with navy Fraunces `<h1>`, pillar-color accent bar, and crisp framed photo (NOT a heavy dark navy block).
    - `.map-teaser` on Home uses `--mist` (`#EAF4F9`) or `--sand` with subtle navy contours + inline SVG archipelago (NOT a dark navy band).
    - `.proof-panel` on Home and `.site-footer` are the **only full navy bands**.
  - `mockup-bf/index.html` → `home.ejs`:
    - **Hero**: 3-photo Ken Burns pan-and-zoom using ONLY **`small-business-classes.webp`**, **`home-construction.webp`**, and **`village-jetty.webp`** (NO water-tank donor-label photos!). Slide 1 loads eager (`fetchpriority="high"`), slides 2 & 3 use `loading="lazy"`. Includes 3 slide buttons + Pause/Play button (WCAG 2.2.2). **CRITICAL:** `<h1>` and lead paragraph MUST render live CMS `<%= hero.title %>` and `<%= hero.body_text %>` (preserving `tests/cms.test.js`!), with fallback `"Rising Together, Caring Forever."` when CMS is absent.
    - **Editorial statement & verbatim mission** (sand band).
    - **Rounded deep-navy Proof Panel**: live `977` / `105` (serving at least `450` people) / `110` + footer strip `65` widows & single mothers, all from `stats.getHomeStats()`, with live `<time datetime="<%= stats.asOf %>"><%= stats.asOfLabel %></time>` and clickable links to `/how-we-count#metric-school`, `#metric-wash`, `#metric-staff`, `#metric-food`!
    - **3 calm alternating Pillar sections** (white/sand + pillar accents, live pillar numerals from `getHomeStats()`, clean photos per §4.5).
    - **Calm Map Teaser band** (inline SVG archipelago + shape legend + link to `/map`).
    - **"How we count" 4-step band** + link to `/how-we-count`.
    - **Get Involved 3-column split** (Donors → `/get-involved/donor`, Universities → `/get-involved/university`, Businesses → `/get-involved/business`).
  - `mockup-bf/our-work.html` → `our-work.ejs` (3-pillar overview cards with live counts + CSS scroll-snap gallery upgraded to Swiper in Full mode + brief Humanitarian Assistance note linking to `/about`).
  - `mockup-bf/education.html`, `water.html`, `jobs.html` → unified `pillar.ejs` (data-driven by `slug` so all 3 pillars render their tailored editorial sections: Education's P-13/BYU Pathway/4-step receipt flow/World Bank context + `field-officers.webp` hero + cropped `education-2.webp` section photo; Clean Water & Shelter's WASH + **Housing Repair** Before/During/After 3-frame triptych always shown together + `65` food support + `wash-station-use.webp`; Job Creation's `110` staff + World Bank `~6,900/yr` gap + 4-step "A job first, then a business" + 600+ microloan lesson + live DB pilots list linking to `/businesses`).
  - `mockup-bf/impact-map.html` → `map.ejs` + `map.js`: Leaflet + OSM wired to **live `/api/public/map`** (NO hardcoded demo pins!), WCAG 1.4.1 distinct marker shapes (Circle = Education `#0051BA`, Diamond = Clean Water & Shelter `#0A8FC7`, Square = Job Creation `#1B6B33`) + filter chips + keyboard pan/zoom buttons (WCAG 2.5.7) + lazy `"Show photo"` consent-checked button + **server-rendered HTML `<table>` twin** (populated on the server from `stats.getMapPins()` so it renders with zero JS and updates when filters are clicked).
- **Data Sources & Routes (`routes/public/index.js`, `services/stats.js`, `routes/api/public.js`):**
  - Keep `module.exports.PILLAR_COPY` and `module.exports.GIVING_RANGES` exported identically from `routes/public/index.js` (`triage.test.js` imports `GIVING_RANGES`!).
  - Change `GET /our-work` from 302 redirect to render `public/our-work` with `homeStats` + `projects`.
  - Add `GET /how-we-count` rendering `public/how-we-count` (Lane 3's view) with `stats.getHomeStats()` + `stats.getApprovedReceipts()` (grouped by metric key `school`, `wash`, `staff`, `food`, plus flat recent list).
  - Update `GET /accountability`, `GET /about`, `GET /businesses`, `GET /get-involved`, `GET /get-involved/:path`, `GET /contact` to pass the exact locals defined in §4.2 so Lane 3's views have live data (`homeStats`, `receipts`, `docs`, `cms`, `businesses`, `supportTypes` queried from `support_types`, `givingRanges`, `pillars`, `showGiving: false` on business path).
  - Add `stats.getApprovedReceipts(limit = 50)` in `stats.js`: queries approved `field_entries` joined to `pillars` and `projects_businesses`, returning ONLY public-safe columns (`id`, `entry_type`, `entry_date`, `approved_at`, `units_count`, `people_served`, `active_employees`, `pillar_slug`, `pillar_name`, `project_name`, `province_or_area` — NEVER `notes`, `latitude`, `longitude`, `monthly_revenue`, `receipt_amount`, or user names/emails).
  - Keep `/api/public/stats` response JSON shape 100% backward compatible (`tiles`, `wash_people_served`, `active_projects`, `as_of`, `as_of_label`, `source`).
- **Acceptance Checks:**
  - `tests/cms.test.js` passes (publishing `home.hero` updates `GET /` immediately; rollback restores it).
  - `tests/live-stats.test.js` passes (approving a WASH entry moves `/api/public/stats` and `GET /` live; returning subtracts it).
  - Home hero contains ONLY `small-business-classes.webp`, `home-construction.webp`, and `village-jetty.webp` (zero `water-tank-*` or `img-895*` on hero).
  - Pillar bands on Home and interior heroes use sand/white backgrounds with pillar-color accents (only Proof Panel and Footer are full navy).
  - `/map` renders its accessible table twin in initial HTML (even with JS disabled), shows distinct circle/diamond/square pins, has keyboard pan buttons, and never prints `people_served` on individual pin popups.
  - Zero occurrences of `"local schools and teachers"`, `"WASH stations in villages"`, or `"businesses run by widows"` in `routes/public/` or `views/public/`.

---

### Lane 3 — "How We Count" Receipt Trace-Back, Accountability, About, Businesses, Privacy & Inquiry Forms
**Mission:** Build the centerpiece **"How we count" receipt trace-back page**, port Accountability, About, Businesses, Privacy, and Get Involved/Contact from `mockup-bf` into live EJS views, and wire ALL brief inquiry fields cleanly to `POST /api/inquiries`.

- **Exact Owned Files:**
  - `app/src/routes/api/inquiries.js`
  - `app/src/views/public/how-we-count.ejs` *(NEW)*
  - `app/src/views/public/accountability.ejs`
  - `app/src/views/public/about.ejs`
  - `app/src/views/public/businesses.ejs`
  - `app/src/views/public/get-involved.ejs`
  - `app/src/views/public/involve-form.ejs`
  - `app/src/views/public/contact.ejs`
  - `app/src/views/public/_inquiry-form.ejs`
  - `app/src/views/public/privacy.ejs`
- **Mockup Parts Ported:**
  - **`how-we-count.ejs` (NEW — Thesis Centerpiece):**
    - Explains the 4-step pipeline (Phone offline → Honiara office review → Approved only → Live site) + live summary cards for all 4 public figures (`#metric-school`, `#metric-wash`, `#metric-staff`, `#metric-food`), each showing its exact live total, `asOfLabel`, counting rule, and **the live table of approved `field_entries` rows (`Entry #ID`) that sum to that number** (date, program, general area, count added, approved date).
    - Includes a clear privacy notice: *"To protect families, exact GPS, private notes, receipts, and personal names stay inside SR&C's secure staff portal. Staff and auditors can inspect each entry's receipt by Entry #ID."*
    - Target rows highlight via `:target` CSS when clicked from Home or `/admin/donor-updates`.
  - **`mockup-bf/accountability.html` → `accountability.ejs`:**
    - Legal registration (`CT 134 of 2026 under the Charitable Trust Act`), "Where the money goes" USD table with honest `[Waiting on SR&C]` badges, live "How we count" summary table with deep links to `/how-we-count#metric-*`, Governance `<details>` FAQ, photo consent promise, and live **`accountability_documents` shelf** (renders DB rows when present, honest `[Waiting on SR&C]` 3-card empty state when empty).
  - **`mockup-bf/about.html` → `about.ejs`:**
    - Adult-led `office-team.webp` header, live CMS `about/story` & `about/approach`, local team of `stats.tiles` staff count first (live from DB, flagging 110 Nov 2026 baseline), **Humanitarian Assistance** subsection (per Locked Decision: mentioned on About alongside emergencies, widows, elders, disabilities, Church leadership coordination), 5 Core Values from `Company Profile (1).pdf`, Founders **Corey & Janis Lindley** strictly from `SRCA Founders Bio.docx`, Honiara office contact (`Unit F, ACE Compound, Kukum Highway, PO Box 739`, `+677 715 0132` / `+677 756 6868`, `solomonriseandcare@gmail.com`), and `[Waiting on SR&C]` badges for board roster & local leader names.
  - **`businesses.ejs`:** Calm editorial profile rows for live `projects_businesses` (`record_kind = 'business'`), honest `Pilot (planning)` badges, zero invented years/revenues, valid heading hierarchy (`h1` → `h2` → `h3`), CTA → `/get-involved/business`.
  - **`mockup-bf/get-involved.html` → `get-involved.ejs`, `involve-form.ejs`, `contact.ejs`, `_inquiry-form.ejs`:**
    - 3-audience selector cards/tabs (Donors & Funders, Universities, Businesses & Mentors) linking to `/get-involved/donor`, `/get-involved/university`, `/get-involved/business` (and inline form on `/get-involved` and `/contact`).
    - Shared `_inquiry-form.ejs` posts via standard HTML `POST /api/inquiries` with `<input type="hidden" name="_csrf" value="<%= csrfToken %>">` and `<input name="website">` honeypot. Includes **ALL brief fields** using the exact backend names in §4.4 (`full_name`, `email`, `phone`, `country_state`, `organization`, `organization_role`, `inquiry_type`, conditional `university_program`, conditional `giving_range` for `donor`/`funder` ONLY with clean labels without `"Not sure yet USD"`, `pillars[]` using DB slugs, `support_types[]` using DB `support_key`s, `message`, `newsletter_opt_in`, `consent_to_contact`).
    - Sticky reassurance sidebar with Honiara office details + 5-business-day expectation + USD note.
  - **`privacy.ejs`:** Clean document layout with anchors (`#messages`, `#families`, `#maps`, `#cookies`, `#ai`, `#third-parties`, `#questions`), accurate map precision (`~11 km` home-based incl. WASH; `~1 km` business), 3-cookie table (`srca.sid`, `srca_td_<id>`, `srca_mode`), explicit AI-off + no-beneficiary-PII wording, withdrawal limitation honesty, and Sydney (`ap-southeast-2`) hosting note.
- **Backend Updates (`routes/api/inquiries.js`):**
  - Keep all existing JSON/form contracts, rate limits, honeypot, and `tests/triage.test.js` behavior intact!
  - Fix `ON CONFLICT (email) DO UPDATE` so existing non-empty `contacts.full_name` is NOT overwritten by anonymous posts: `full_name = COALESCE(NULLIF(contacts.full_name, ''), EXCLUDED.full_name)`.
  - Redirect HTML form posts back to `backTo(req, 'thanks=1')` (so `/get-involved/donor` shows the thank-you confirmation right on the path page instead of losing context on `/contact?thanks=1`, while `/contact` still redirects to `/contact?thanks=1`). Wait — check `BUILD_STATUS.md:57` & `tests/triage.test.js`: `triage.test.js` uses `postJson`, and smoke checks 303 redirect to thanks! Redirecting `backTo(req, 'thanks=1')` returns 303 and shows the thank-you banner right on the submitted page (with `/contact` as default when `source_page` is absent).
  - Stamp `auto_reply_sent_at` ONLY when `reply && reply.sent === true` (so CRM does not claim an email was sent when SES is in log-only/error mode).
- **Acceptance Checks:**
  - `tests/triage.test.js` passes 3/3 (30 inquiries all owned + deduped, honeypot 200 with 0 saved, missing consent/email 400).
  - Submitting `/get-involved/donor` with `organization_role`, `country_state`, `support_types[]`, and `newsletter_opt_in` saves every field to `contacts` and `inquiry_support_types` in Postgres.
  - `/get-involved/business` does NOT render `giving_range`; `/get-involved/donor` does, and `"Not sure yet"` does NOT read `"Not sure yet USD"`.
  - `/how-we-count` lists every approved baseline entry (`105`, `977`, `110`, `65`) and immediately shows a newly approved field entry by `#ID` on refresh.
  - Zero yellow left-border `.notice` banners on `/about` or `/accountability` (replaced by neutral dashed `[Waiting on SR&C]` / `.placeholder-notice`).

---

### Lane 4 — Admin Portal Restyle + Audit Log, Preview-as-Role UI, Projects CRUD & $0 Donor-Update Fact Sheet
**Mission:** Bring `/admin/*` into the Fraunces + Montserrat + Navy brand system (zero JS, strict server-side RBAC), wire the 4 high-visibility missing screens, and close key admin usability gaps.

- **Exact Owned Files:**
  - `app/src/db/migrations/009_r2_updates.sql` *(NEW — idempotent migration)*
  - `app/public/css/admin.css`
  - `app/src/views/layouts/admin-top.ejs`
  - `app/src/views/layouts/admin-bottom.ejs`
  - `app/src/routes/admin/index.js`
  - `app/src/views/admin/dashboard.ejs`
  - `app/src/views/admin/review.ejs`
  - `app/src/views/admin/crm.ejs`
  - `app/src/views/admin/crm-detail.ejs`
  - `app/src/views/admin/site.ejs`
  - `app/src/views/admin/documents.ejs`
  - `app/src/views/admin/consent.ejs`
  - `app/src/views/admin/users.ejs`
  - `app/src/views/admin/roles.ejs`
  - `app/src/views/admin/triage.ejs`
  - `app/src/views/admin/settings-ai.ejs`
  - `app/src/views/admin/message.ejs`
  - `app/src/views/admin/audit.ejs` *(NEW)*
  - `app/src/views/admin/projects.ejs` *(NEW)*
  - `app/src/views/admin/donor-updates.ejs` *(NEW)*
- **What Lane 4 Builds:**
  1. **Migration `009_r2_updates.sql` (idempotent):**
     - `INSERT INTO support_types (support_key, label, display_order) VALUES ('expertise', 'Technical or business expertise', 8) ON CONFLICT (support_key) DO NOTHING;`
     - Grant `field:review_all` to `Website & Content Admin` (`brief_alias = 'editor'`) via `INSERT INTO role_permissions ... ON CONFLICT DO NOTHING` so the brief's `editor` can approve field entries and publish photos.
  2. **Brand Restyle (`admin.css`, `admin-top.ejs`):**
     - Load Fraunces (headings/KPIs) + Montserrat (body/UI) from Google Fonts (remove League Spartan).
     - Sidebar: short white SVG logo `/img/brand/logo-short-white.svg`, clean grouped nav with **Accountability docs** (`/admin/documents`), **Projects & businesses** (`/admin/projects`), **Donor updates** (`/admin/donor-updates`), **Audit log** (`/admin/audit`), and **View live site ↗** (`/`).
     - Buttons: `.btn-primary` switches from `--green` to `--navy` (`#0B3A7E`), hover `--navy-deep`; focus rings use WCAG AA `3px solid #0B3A7E` + `2px white offset` (and yellow on dark sidebar); calm `--canvas` (`#F4F6F8`) page background with crisp white panels and `1px solid var(--rule)`.
     - `@media print` stylesheet so `/admin/donor-updates` prints cleanly as a 1-page partner/Church fact sheet (hides sidebar, buttons, filters).
  3. **Audit Log Viewer (`GET /admin/audit` + `audit.ejs`):**
     - Gated by `requirePermission('roles:manage')`.
     - Filters: `action_type` dropdown (distinct action types), `actor` dropdown, `table` filter, `from`/`to` date range. Limit 200 newest-first.
     - Displays timestamp, actor name, action badge, target table & ID, sanitized metadata summary (masks financial keys if viewer lacks `crm:view_financials`), and IP address. Read-only (notes Postgres append-only trigger).
  4. **Preview-as-Role Button (`roles.ejs` + `GET /admin/roles`):**
     - Compute `previewableIds` on the server: roles that have admin access (`isAdminUser`) AND whose permission keys are a subset of the signed-in admin's real permissions (matching `routes/auth/index.js:583-596`).
     - Render a plain `<form method="post" action="/admin/preview/start">` with `_csrf` and `role_id` + **"Preview as role"** button on each previewable row, plus `brief_alias` badge (`admin` / `editor` / `viewer` / `field`) and plain-English permission labels alongside keys.
  5. **Projects & Businesses Full CRUD (`/admin/projects` + `projects.ejs`):**
     - Gated by `requirePermission('cms:edit', 'cms:publish')` (creating/editing drafts requires `cms:edit`; toggling `is_public` or deleting a public record requires `cms:publish`).
     - Routes: `GET /admin/projects`, `POST /admin/projects` (Create), `POST /admin/projects/:id` (Update), `POST /admin/projects/:id/delete` (Delete with `confirm === 'on'` checkbox; refuses gracefully with flash error if `field_entries` reference it via `ON DELETE RESTRICT` and suggests setting `is_active = FALSE` instead).
     - Fields: `pillar_id`, `record_kind` (`project`/`business`), `slug` (auto-slugified/validated `^[a-z0-9-]+$`), `name`, `province_or_area`, `summary`, `sustainability_status`, `is_active`, `is_public` (`cms:publish` only), `display_order`. Every CUD writes an audit row (`PROJECT_CREATED`, `PROJECT_UPDATED`, `PROJECT_DELETED`). Changes appear live on `/our-work/*` and `/businesses`.
  6. **$0 Donor-Update / Accountability Fact Sheet (`GET /admin/donor-updates` + `donor-updates.ejs`):**
     - Gated by `requirePermission('cms:edit', 'cms:publish', 'field:review_all')`.
     - Filters: `from` date, `to` date, `pillar` (`all` or pillar slug).
     - Queries **only approved `field_entries`** in the range + `currency_rates` (converting SBD receipts to USD with the stated dated rate note) + `public_impact_stats`.
     - Renders: (a) clean badge **`$0 · Live SQL (No AI required)`**, (b) headline totals for the selected period with `as of` date, (c) **source-linked ledger table** where every figure links to `[Entry #ID]` (`/how-we-count#entry-<%= e.id %>`), (d) copy-ready plain-text donor/partner update textarea pre-populated with exact sourced numbers and `[Entry #ID]` citations, and (e) "Print / Save as PDF" tip (no JS required; uses browser Print + `@media print`).
  7. **High-ROI Admin Polish (inside `routes/admin/index.js` + existing views):**
     - `GET /admin` (`dashboard.ejs`): query `public_impact_stats` and display all 4 live public metrics (Children in school, WASH stations + at least N people, Local staff, Widows food support) with `asOf` date alongside existing cards.
     - `GET /admin/crm/export.csv`: apply `?overdue=1` filter before generating CSV so export matches the filtered CRM view.
     - `GET /admin/crm/:id` (`crm-detail.ejs`): also load `c.organization_role`, `c.country_state`, `c.newsletter_opt_in`, and `inquiry_support_types` labels and show them in the Facts `<dl>`. Replace `"Pipeline stage"` label with `"Status"`.
     - **CRITICAL TEST PRESERVATION:**
       - Keep exact text `Hidden (needs financial access)` in `crm-detail.ejs` (`tests/rbac.test.js:69`).
       - Keep exact markup `badge-red">Conflict</span>` and `/admin/review/<%= e.id %>/conflicts/keep-server` in `review.ejs` (`tests/field-sync.test.js:152-153`).
       - Do NOT add a server-side `confirm === 'on'` requirement to `POST /admin/consent/:id/withdraw` (`tests/consent.test.js:125` posts without `confirm`). Put client-side confirm UX in `consent.ejs` only, or keep the one-click button clearly labeled.
- **Acceptance Checks:**
  - `tests/rbac.test.js`, `tests/cms.test.js`, `tests/consent.test.js`, `tests/field-sync.test.js`, `tests/live-stats.test.js` ALL pass (23/23).
  - Zero `<script>` tags in any `/admin/*` view.
  - Master Admin sees and uses `/admin/audit`, Preview-as-Role buttons on `/admin/roles`, `/admin/projects` CRUD, and `/admin/donor-updates`.
  - Viewer gets 403 on `/admin/audit`, `/admin/projects`, `/admin/donor-updates`, and every POST.
  - `editor` (`Website & Content Admin`) can now open `/admin/review` and approve an entry after `npm run migrate`.

---

### Lane 5 — Field PWA Polish (`/field`) Under 300 KB Budget
**Mission:** Polish the offline-first field app for Samuel Talo (~7th-grade English, low-cost Android outdoors, intermittent signal) with 56px numeric steppers, plain help text, read-aloud consent flow, and draft autosave — while staying strictly **under 300 KB raw** with zero web fonts.

- **Exact Owned Files:**
  - `app/field-app/index.html`
  - `app/field-app/css/field.css`
  - `app/field-app/js/app.js`
  - `app/field-app/js/form.js`
  - `app/field-app/js/conflicts.js`
  - `app/field-app/js/db.js`
  - `app/field-app/js/sync.js`
  - `app/field-app/js/photos.js`
  - `app/field-app/sw.js`
  - `app/field-app/manifest.webmanifest`
  - `app/field-app/icons/*` *(update from `brand-kit-v2/assets/favicon/android-chrome-192.png`, `android-chrome-512.png`, and `favicon.svg` — verify total `field-app/` stays `< 300 KB`!)*
  - *(Exclusively owned if needed for additive `story` support, untouched by all other lanes: `app/src/routes/api/field.js`, `app/src/services/photos.js` — keep all existing endpoints/status codes 100% compatible with `field-sync.test.js` and `consent.test.js`.)*
- **What Lane 5 Builds:**
  1. **56px `− / +` Numeric Steppers (`form.js`, `field.css`):** Wrap integer count inputs (`people_served`, `units_count`, `active_employees`) in a large touch stepper (`[ − ] [ value ] [ + ]`, 56px min-height, 48px+ wide buttons, still keyboard-editable via `inputmode="numeric"`).
  2. **Plain-English Copy & Priority Order (`index.html`, `app.js`, `form.js`):**
     - Reorder `TYPES` so **`school_fees`** (`School fees`) and **`wash_station`** (`WASH station`) are the top 2 tiles (Corey's 90% core).
     - Replace sync jargon: `"Sync now"` → `"Send now"`, `"Syncing…"` → `"Sending…"`, `"Synced"` → `"Sent"`, `"Needs review"` → `"Needs help"`.
     - Fix `syncBadge(e)`: `sync_state === 'error'` shows red **`Needs help`** badge (instead of falling through to gray `"Saved on phone"`).
     - Group `My entries` list into clear sections when present: **Needs help** (returned/conflict/error), **Waiting to send**, **Sent (waiting for check)**, **Approved**.
     - **Privacy fixes:** Replace `form.js:35` `"Family name, anything to fix"` with **`"What was built or anything to fix. No names."`**; hide raw 5-decimal GPS coordinates on `form.js:220` (`"Location saved (±12 m)"`) and `conflicts.js:27` (`"Different location"` / `"Same location"`).
     - Add plain 1-line help text beneath each step (`1. What are you recording?`, `2. Which project?`, `3. Date & counts`, `4. Location`, `5. Short note`, `6. Photos & permission`).
     - Filter project dropdown to match the chosen entry type's pillar (with a `"Show all projects"` option so nothing is trapped).
  3. **Consent Flow Polish (`form.js`, `field.css`):**
     - Add a high-contrast read-aloud box (`--sun-soft` `#FFF6D6` background + `1px solid #B07A00` full border — the ONLY `--sun-soft` use in the app): **Read aloud before taking a photo:** *"Anyone may see this photo if you pick Website. Saying no is OK. Nothing changes for you."*
     - Keep strict consent-before-camera lock (`Take photo` / `Choose saved photo` disabled until consent is valid), narrowest default (`internal_only`), and full minor/guardian gate (`guardian_agrees` + `guardian_name` + `guardian_relationship`).
  4. **Reliability & Brand Polish (`db.js`, `sync.js`, `sw.js`, `field.css`):**
     - **Draft autosave** to IndexedDB (`meta` store `'draft_new'`) on `input`/`change` for new entries so a dead battery or camera-tab eviction restores the in-progress fields when returning to `#/new` (cleared on Save/Cancel).
     - Fix transient `fetchMe()` retry bug in `sync.js` so a reconnect hiccup schedules a retry instead of stalling.
     - Disable `"Keep mine"` in `conflicts.js` if `server_copy.review_status === 'approved'` (explain it is already approved and only `"Use server version"` applies).
     - Visual alignment in `field.css`: primary buttons use `--navy` (`#0B3A7E`), focus ring uses `3px solid #0B3A7E` + `2px white offset` (yellow on navy header), 4px `--sun` bottom border on `.top`, 18px system font.
     - Bump `CACHE_VERSION = 'srca-field-v3'` in `sw.js` and do NOT break offline shell precaching or `FIELD_CSP` (strict `font-src 'none'`, `style-src 'self'`, `script-src 'self'`).
- **Acceptance Checks:**
  - Total `app/field-app/` file size is **strictly `< 300 KB` uncompressed** (check via `find app/field-app -type f -exec stat -f%z {} + | awk '{s+=$1} END {print s}'`; target `≤ 190 KB` raw).
  - Zero CSP console errors under `FIELD_CSP` (no inline `<script>`, no inline `style=""` attributes, no external URLs).
  - `tests/field-sync.test.js` (5/5) and `tests/consent.test.js` (2/2) pass.
  - Steppers increment/decrement cleanly and cannot go below `0`; draft autosave survives a page reload on `#/new`; consent camera lock enforces adult/minor rules and defaults to `internal_only`.

---

## 4. Shared Contracts (Frozen Before Agents Start)

All 5 lanes MUST obey these exact contracts so independent outputs compose cleanly with zero glue fixes.

### 4.1 Token CSS File (`app/public/css/tokens.css`, owned by Lane 1)
Every public and admin page loads `/css/tokens.css` FIRST, then `/css/public.css` or `/css/admin.css`. (Field app copies its own tiny subset into `field.css` and NEVER loads `tokens.css`.)

**Typography (LOCKED):**
- Google Fonts `<link>` in `public-top.ejs` and `admin-top.ejs`:
  `https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,400..600&family=Montserrat:wght@400;500;600;700&display=swap`
- **NEVER load League Spartan from Google Fonts.** League Spartan lives ONLY as outlined vector paths inside the logo SVGs.
- Exact CSS variables exported by `tokens.css`:
  ```css
  :root {
    /* Typography */
    --font-display: 'Fraunces', Georgia, 'Times New Roman', serif;
    --font-body: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --font-head: var(--font-display); /* legacy alias */

    /* Brand & Flag Palette (WCAG 2.2 AA checked) */
    --navy: #0B3A7E;        /* 10.9:1 on white — headings, proof panel, primary buttons */
    --navy-deep: #072654;   /* 14.4:1 on white — footer, navy hover */
    --blue: #0051BA;        /* 7.3:1 on white — Education accent, links */
    --lagoon: #0A8FC7;      /* 3.6:1 — Water graphics / 24px+ only (NEVER small text) */
    --lagoon-text: #07729F; /* 5.4:1 on white — Water small text / labels */
    --lagoon-ink: var(--lagoon-text);
    --green: #1B6B33;       /* 6.6:1 on white — Job Creation accent, success text */
    --green-deep: #145327;
    --sun: #FCD116;         /* Donate button fill (with --navy text = 7.4:1) & dark focus only */
    --sun-hover: #E8BD00;
    --yellow: var(--sun);   /* mockup-bf alias */
    --yellow-hover: var(--sun-hover);

    /* Calm Neutrals (~70% of every public page) */
    --white: #FFFFFF;
    --sand: #F7F3EA;
    --sand-deep: #ECE5D5;
    --mist: #EAF4F9;        /* pale lagoon info/map band */
    --canvas: #F4F6F8;      /* admin page canvas */
    --ink: #16202A;         /* 16.5:1 on white, 14.9:1 on sand */
    --slate: #56636F;       /* 6.2:1 on white, 5.6:1 on sand */
    --rule: #E3DED2;        /* decorative hairlines */
    --rule-light: rgba(22, 32, 42, 0.14);
    --rule-dark: rgba(255, 255, 255, 0.22);
    --line: var(--rule);    /* legacy alias */
    --border-input: #6E7785;/* 4.53:1 on white — input borders (passes WCAG 1.4.11 & 4.5:1) */

    /* Status (always paired with text/icon) */
    --success: #1B6B33;     --success-surface: #ECFCEE;
    --warning: #8A5300;     --warning-surface: #FFF6D6;
    --error: #B3261E;       --error-surface: #FDEDEB;
    --info: #07729F;        --info-surface: #EEF9FF;

    /* WCAG 2.2 AA Focus */
    --focus-light: 3px solid #0B3A7E;
    --focus-dark: 3px solid #FCD116;
    --focus: var(--focus-light); /* legacy alias */

    /* Layout & Rhythm */
    --container-max: 1240px;
    --gutter: clamp(1.25rem, 4vw, 3rem);
    --section-pad: clamp(3.5rem, 7vw, 6.5rem);
    --header-h: 76px;
    --tap-min: 48px;
    --radius-sm: 6px;
    --radius-md: 12px;
    --radius-lg: 18px;
    --radius-pill: 999px;
    --radius: var(--radius-sm);
    --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
    --dur-fast: 200ms;
    --dur-med: 380ms;
    /* Spacing (explicit pixel names — avoids v1/v2 --space-4 clash) */
    --space-4: 0.25rem; --space-8: 0.5rem; --space-12: 0.75rem;
    --space-16: 1rem; --space-24: 1.5rem; --space-32: 2rem;
    --space-40: 2.5rem; --space-48: 3rem; --space-64: 4rem;
    /* Legacy v1 spacing aliases kept for zero-breakage */
    --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 1rem;
    --space-5: 2.5rem; --space-6: 4rem;
  }
  ```
- **Calmer Color Ratio Rule (enforced by Lanes 1, 2, 3):**
  - **~70% Neutral:** `--sand` (`#F7F3EA`) and `--white` (`#FFFFFF`) alternate across sections.
  - **~20% Navy:** ONLY `.proof-panel` on Home, `.site-footer`, and the photographic hero scrim.
  - **~8% Pillar Accents:** Education (`--blue`), Clean Water & Shelter (`--lagoon` / `--lagoon-text`), Job Creation (`--green`) used ONLY for dots, eyebrow markers, `4px` accent stripes/rules, stat numeral accents, and map markers — NEVER full-width dark colored pillar bands.
  - **~2% Yellow:** ONLY `.btn-donate` (`#FCD116` fill, `#0B3A7E` text). Never yellow text on light, never yellow focus rings on light.

### 4.2 Layout Partial Names & Locals Contract
Keep the **exact existing partial filenames** so every view include works identically:
- Public: `../layouts/public-top` and `../layouts/public-bottom`
  - Supported locals passed via `res.render`:
    - `title` (string | null), `description` (string), `active` (`'home' | 'work' | 'map' | 'accountability' | 'about' | 'involved' | 'businesses' | 'contact' | ''`), `loadMap` (boolean), `loadSwiper` (boolean, true on `/our-work`).
  - Automatic middleware locals (`res.locals`): `siteMode` (`'lite' | 'full'`), `forceLite` (boolean), `csrfToken`, `currentPath`, `brand`, `cspNonce`.
- Admin: `../layouts/admin-top` and `../layouts/admin-bottom`
  - Locals: `title`, `user`, `can(key)`, `isMaster`, `canEditCrm`, `currentPath`, `flash`, `csrfToken`.
- Auth: `../layouts/fieldLogin-top` and `../layouts/fieldLogin-bottom`
  - Locals: `title`, `entry` (`'desktop' | 'field'`), `csrfToken`, `error`, `notice`.

**Route → View Locals Contract (Lane 2 `routes/public/index.js` → Lane 3 `views/public/*.ejs`):**
- `GET /how-we-count` → `public/how-we-count`: `{ title: 'How we count', description, active: 'accountability', stats: homeStats, receipts, receiptsByMetric }`
  - `receipts`: array of `{ id, entry_type, entry_date, approved_at, units_count, people_served, active_employees, pillar_slug, pillar_name, project_name, area, metric_key }` (`metric_key` ∈ `'school' | 'wash' | 'staff' | 'food' | 'other'`).
  - `receiptsByMetric`: `{ school: [...], wash: [...], staff: [...], food: [...] }`.
- `GET /accountability` → `public/accountability`: `{ title, description, active: 'accountability', docs, stats: homeStats, receipts }`
- `GET /about` → `public/about`: `{ title, description, active: 'about', cms, stats: homeStats }`
- `GET /businesses` → `public/businesses`: `{ title: 'Our Businesses', description, active: 'businesses', businesses }`
- `GET /get-involved` → `public/get-involved`: `formLocals(req.query, { title, description, active: 'involved', paths: INVOLVE_PATHS, inquiryType: 'donor', showGiving: true, showTypeSelect: true, sourcePage: '/get-involved' })`
- `GET /get-involved/:path` → `public/involve-form`: `formLocals(req.query, { title, description, active: 'involved', path, pathKey, inquiryType, showGiving, preselectPillar, sourcePage })`
- `GET /contact` → `public/contact`: `formLocals(req.query, { title, description, active: 'contact', inquiryType: 'other', showGiving: true, showTypeSelect: true, sourcePage: '/contact' })`
- `formLocals()` ALWAYS includes: `{ givingRanges, pillars, supportTypes, inquiryType, showGiving, showTypeSelect, preselectPillar, sent, formError }` where `supportTypes` = `[{ support_key, label }]` from `support_types ORDER BY display_order` (with static fallback array if DB is down).

### 4.3 Class Naming & Test-Protected Selectors/Strings
- **Public classes:** Follow `mockup-bf/assets/styles.css` naming (`.site-header`, `.primary-nav`, `.btn-donate`, `.mobile-drawer`, `.hero-stage`, `.statement-section`, `.proof-panel`, `.pillar-section`, `.pillar-section--edu|--water|--jobs`, `.map-teaser`, `.page-hero`, `.band--sand`, `.band--white`, `.editorial-card`, `.tbd-badge`, `.placeholder-notice`, `.data-table`, `.table-wrap`, `.faq-item`, `.site-footer`, `.lite-toggle-btn`).
- **Admin classes:** Keep `.admin-shell`, `.admin-sidebar`, `.admin-main`, `.panel`, `.data-table`, `.table-wrap`, `.stat-card`, `.flash`, `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.badge`, `.badge-green`, `.badge-amber`, `.badge-red`, `.badge-blue`, `.badge-grey`.
- **TEST-PROTECTED STRINGS & HOOKS (DO NOT BREAK — verified in `app/tests/*.test.js`):**
  1. `home.ejs` MUST render `<%= hero.title %>` and `<%= hero.body_text %>` from `cms.hero` (`tests/cms.test.js:66,84-85`) and live `stats.tiles` values formatted with `toLocaleString('en-US')` (`tests/live-stats.test.js:72`).
  2. `crm-detail.ejs` MUST render `'Hidden (needs financial access)'` when `i.giving_masked` is true (`tests/rbac.test.js:69`).
  3. `review.ejs` MUST retain `badge-red">Conflict</span>` and `/admin/review/<%= e.id %>/conflicts/keep-server` (`tests/field-sync.test.js:152-153`).
  4. `login.ejs` MUST retain `<div class="error" role="alert"><%= error %></div>` with direct plain text child (`tests/auth-mfa.test.js:117`).
  5. `mfa-setup.ejs` MUST include verbatim `<code><%= secret %></code>` (`tests/auth-mfa.test.js:41`).
  6. `routes/public/index.js` MUST export `GIVING_RANGES` with the exact 7 strings (`tests/triage.test.js:25,69`).
  7. `POST /admin/consent/:id/withdraw` MUST continue to succeed without a `confirm` body parameter (`tests/consent.test.js:125`).

### 4.4 Public Inquiry Form Field Contract (`_inquiry-form.ejs` ↔ `POST /api/inquiries`)
Every form posts standard `application/x-www-form-urlencoded` to `/api/inquiries` (never blocked by `core.js`!).

| Field | HTML `name` | Required? | Backend Target (`inquiries.js`) |
|---|---|---|---|
| CSRF token | `_csrf` | Always (hidden) | `csrf.verifyApi` |
| Source page | `source_page` | Always (hidden) | `inquiries.source_page` + redirect |
| Honeypot | `website` | Hidden, empty | Dropped silently if non-empty |
| Inquiry type | `inquiry_type` | Always | `donor`, `funder`, `university`, `business`, `volunteer_mentor`, `other` |
| Full name | `full_name` | Yes | `contacts.full_name` (no overwrite on existing non-empty) |
| Email | `email` | Yes | `contacts.email` (deduped lower-case) |
| Phone | `phone` | Optional | `contacts.phone` |
| Country / State | `country_state` | Yes (UI) | `contacts.country_state` |
| Organization | `organization` | Conditional (non-donor/volunteer) | `contacts.organization_name` |
| Role / Title | `organization_role` | Conditional (with org) | `contacts.organization_role` |
| University & Program | `university_program` | Conditional (`university`) | `inquiries.university_program` |
| Giving range (USD) | `giving_range` | Conditional (`donor`/`funder` ONLY) | Exact `GIVING_RANGES` string (`inquiries.giving_range`) |
| Areas of interest | `pillars` | Multi-checkbox | DB slugs (`education`, `clean-water-shelter`, `job-creation`) → `inquiry_pillars` |
| Support types | `support_types` | Multi-checkbox | DB `support_key`s (`one_time_gift`, `recurring_gift`, `grant_funding`, `business_partnership`, `student_project`, `mentoring`, `in_kind`, `expertise`) → `inquiry_support_types` |
| Message | `message` | Yes | `inquiries.message` |
| Newsletter opt-in | `newsletter_opt_in` | Optional (`value="on"`) | `contacts.newsletter_opt_in` |
| Contact consent | `consent_to_contact` | Yes (`value="on"`) | `inquiries.consent_to_contact` |

### 4.5 Brand & Photo Asset Copy Manifest (Executed by Lane 1)
All photos are copied into `app/public/img/photos/lite/` (from `docs/client-photos/web-1200/`) and `app/public/img/photos/full/` (from `docs/client-photos/web/`). Every `<img src="/img/photos/lite/..." data-full-src="/img/photos/full/...">` serves Lite first and upgrades only in Full mode. Photos with identifiable people carry HTML comment `<!-- consent pending -->` per `PHOTO_CATALOG.md`.

**Brand SVGs (`docs/branding/brand-kit-v2/assets/logo/svg/` → `app/public/img/brand/`):**
| Source File | Target Path in `app/public/` | Used In |
|---|---|---|
| `srca-logo-horizontal-solomon-flag.svg` | `img/brand/logo-horizontal.svg` | Public Header A (desktop) |
| `srandc-short-horizontal-solomon-flag.svg` | `img/brand/logo-short.svg` | Public Header A (mobile) & mobile drawer |
| `srca-logo-horizontal-white.svg` | `img/brand/logo-horizontal-white.svg` | Public Footer (navy) |
| `srandc-short-horizontal-white.svg` | `img/brand/logo-short-white.svg` | Admin sidebar & Auth header bar |
| `srca-icon-solomon-flag.svg` | `img/brand/logo-icon.svg` | General mark |
| `assets/favicon/*` | `app/public/` (root) | Favicons & manifest |

**Curated Photos (EXIF-stripped WebP; ZERO donor-label water tanks on Hero):**
| Source Slug (`web-1200` + `web`) | Target Filename | Lite Size | Allowed Slots | Consent / Label Note |
|---|---|---:|---|---|
| `small-business-classes.webp` | `small-business-classes.webp` | 75 KB | **Hero #1**, Job Creation | Adults only; no donor label; `<!-- consent pending -->` |
| `home-construction.webp` | `home-construction.webp` | 132 KB | **Hero #2**, Water & Shelter ("During" triptych) | No identifiable faces; no donor label |
| `att-uijvnuxlef1zl5r02hquhisaymgtzj9rlzjy2uyjnfm.webp` | `village-jetty.webp` | 121 KB | **Hero #3**, Accountability / Our Work | No people; no donor label |
| `field-officers.webp` | `field-officers.webp` | 57 KB | Education hero/feature, About | 2 adult staff; no children as hero; `<!-- consent pending -->` |
| `education-2.webp` | `education-2.webp` | 112 KB | Education section image ONLY (`.crop-omit-right`) | Children visible — NEVER hero; `<!-- consent pending: school/guardian -->` |
| `att-dqdi3pe-p8w6gxqpfwomdewxqvswqioadd2itks-wrw.webp` | `wash-station-use.webp` | 157 KB | Clean Water & Shelter feature | 1 adult woman, no donor label; `<!-- consent pending -->` |
| `home-repair-before.webp` | `home-repair-before.webp` | 100 KB | Water & Shelter triptych ONLY (never solo) | No people |
| `home-repair-after.webp` | `home-repair-after.webp` | 62 KB | Water & Shelter triptych, Accountability | No people |
| `new-bathroom.webp` | `new-bathroom.webp` | 66 KB | Water & Shelter detail / Our Work gallery | No people |
| `img-8953.webp` | `local-crew.webp` | 129 KB | Job Creation feature, Home Jobs band | Adult hi-vis crew; no donor label; `<!-- consent pending -->` |
| `office-team.webp` | `office-team.webp` | 116 KB | About hero/team | ~17 adult staff; `<!-- consent pending -->` |
| `img-8968.webp` | `block-laying.webp` | 190 KB | Get Involved header, Our Work gallery | Adult crew + volunteer; `<!-- consent pending -->` |

*(Explicitly excluded from Hero and omitted from copy: `water-tank-1`, `water-tank-2`, `water-tank-3`, `img-8950`, `img-8955`, `img-8956`, `corey-janis-1`, `eac954c5…` — all carry the Church donor label on the tank; also excluded: all 9 ⛔ photos from `PHOTO_CATALOG.md`.)*

---

## 5. Verification Plan

Run in order after all 5 lanes land (using the throwaway local Postgres 16 flow in `app/BUILD_STATUS.md:96-126`):

### 5.1 Automated Test Suite (`npm test`)
1. Run `npm run migrate && npm run seed` on both a **fresh DB** and a **previously seeded DB** (verifying `009_r2_updates.sql` applies cleanly and idempotently).
2. Run `DATABASE_URL=... npm test`: **23/23 existing tests MUST pass**, plus add quick assertions (or smoke checks) for:
   - `GET /how-we-count` (200, contains baseline counts and `Entry #`), `GET /our-work` (200, no longer 302).
   - `GET /admin/audit` (200 Master, 403 Viewer/Field), `GET /admin/projects` (200 Editor/Master, 403 Viewer), `GET /admin/donor-updates` (200 Editor/Master, 403 Viewer).
   - `editor` (`Website & Content Admin`) can `GET /admin/review` (200) and approve a pending entry.

### 5.2 Four End-to-End Smoke Flows (Live Local Server `PORT=3099`)
1. **Field → Review → Public Number & Receipt Trace-Back ("Every number has a receipt"):**
   - Sign in as `field@srca.life` at `/field/login` → open `/field/` → submit a `wash_station` entry (`units_count: 2`, `people_served: 9`) using the new steppers → confirm `/` and `/api/public/stats` stay at `105` / `450`.
   - Sign in as `editor@srca.life` (or `reviewer@srca.life`) → open `/admin/review` → approve the entry → refresh `/`, `/our-work/water-shelter`, `/how-we-count#metric-wash`, `/admin`, and `/admin/donor-updates`: all 5 pages immediately show `107` stations / `459` people and list the new `[Entry #ID]`.
2. **Inquiry → CRM (All Brief Fields + Dedupe + Masking):**
   - Submit `/get-involved/donor` with `organization`, `organization_role`, `country_state`, `giving_range: "$1,000 - $4,999"`, `pillars`, `support_types: ["one_time_gift", "expertise"]`, `newsletter_opt_in: "on"`, `consent_to_contact: "on"`.
   - Confirm 303 thank-you redirect; sign in as `admin@srca.life` → open `/admin/crm` → verify owner assigned by rules, all fields visible in `/admin/crm/:id`, and `GET /admin/crm/export.csv?overdue=1` exports only overdue rows + writes `CRM_EXPORT_CSV` visible in `/admin/audit`.
   - Click **"Preview as role"** → Viewer on `/admin/roles` → open `/admin/crm/:id` → confirm giving range shows `Hidden (needs financial access)` and POSTs return 403 → click **Stop preview**.
3. **CMS Publish + Rollback & Projects CRUD:**
   - Sign in as `editor@srca.life` → edit `home/hero` draft on `/admin/site` → verify `/` unchanged → click **Publish** → verify `/` updated → click **Restore** on previous revision → verify `/` restored.
   - Create a project on `/admin/projects`, toggle public (with `cms:publish`), confirm it appears on `/our-work/<pillar>`, then delete it with the confirm checkbox and verify `PROJECT_DELETED` in `/admin/audit`.
4. **Consent Withdrawal → Instant 404:**
   - Upload a person photo with `website_and_donor_reports` consent on an approved entry → publish with alt text from `/admin/review` → verify `GET /api/public/media/:id` returns `200` with `Cache-Control: no-store`.
   - Withdraw consent on `/admin/consent` → verify `GET /api/public/media/:id` immediately returns `404` and `CONSENT_WITHDRAWN` appears in `/admin/audit`.

### 5.3 Visual, Accessibility & Performance Verification
- **Headless Chrome Screenshots (`1280×800` desktop + `390×844` mobile, saved to `docs/archive/grading/shots-r2/`):**
  - Capture all key routes: `/`, `/our-work`, `/our-work/education`, `/our-work/water-shelter`, `/our-work/jobs`, `/map`, `/how-we-count`, `/accountability`, `/about`, `/get-involved`, `/login`, `/admin`, `/admin/review`, `/admin/crm`, `/admin/roles`, `/admin/audit`, `/admin/projects`, `/admin/donor-updates`, `/field/`.
  - Assert **`0px` horizontal overflow** (`document.documentElement.scrollWidth <= window.innerWidth`) at `390px` AND `320px` on every page.
- **WCAG 2.2 AA (`axe-core` + Chrome Lighthouse + Manual Checks):**
  - Run `axe-core` on `/`, `/our-work/water-shelter`, `/map`, `/get-involved/donor`, `/how-we-count`, `/login`, `/admin/crm`, `/admin/review`, `/field/`: **0 critical or serious violations**.
  - Chrome Lighthouse Accessibility: **≥ 95** on all tested pages; Performance (Lite mode) **≥ 85**.
  - Keyboard-only tab pass on Header A dropdown, Mobile drawer (`inert` + Esc), `_inquiry-form.ejs`, `/map` pan/filter controls, and `/field/` steppers + consent panel.
  - Toggle `prefers-reduced-motion: reduce`: verify hero Ken Burns stops, slide timer pauses, and `enhance.js` stays in Lite mode.
- **Page-Weight & Speed Budgets:**
  - **Public pages (Lite mode, first load):** **≤ 500 KB** target (**< 1 MB hard limit**), readable in **< 5 s** on Chrome DevTools Slow 3G.
  - **Public pages (Full mode):** initial paint stays Lite; Lenis/GSAP/Swiper + 1600px images load strictly **after `window.load`** and only when network/motion checks pass.
  - **Auth pages (`/login`, `/field/login`, `/mfa/*`):** **< 30 KB**, 0 web fonts, 0 JS.
  - **Field PWA (`app/field-app/`):** **< 300 KB total uncompressed** across all files on disk (verify exact byte sum + gzipped transfer), 0 web fonts, 0 CSP errors.

---

## 6. Risks and Cut List

### Key Risks & Mitigations
1. **Barba.js SPA hijacking breaking Express CSRF/Leaflet/headers:** `mockup-bf` used Barba on static HTML. On Express, swapping `<main>` breaks fresh CSRF tokens, per-page `<head>` Leaflet CSS, and CSP nonces. **Mitigation (baked into Lane 1):** Do NOT load Barba.js in `enhance.js`. Keep Lenis smooth scroll + GSAP below-fold reveals + Swiper gallery + 1600px image swap in Full mode over normal fast server navigation.
2. **Breaking one of the 23 passing tests via CSS/markup refactors:** `tests/field-sync.test.js:153` asserts `'badge-red">Conflict</span>'`, `tests/auth-mfa.test.js:117` regex-matches `<div class="error"[^>]*>([^<]*)<`, `tests/rbac.test.js:69` asserts `'Hidden (needs financial access)'`, `tests/cms.test.js` asserts `cms.hero` on `/`, and `tests/consent.test.js:125` POSTs withdraw without `confirm`. **Mitigation:** All 7 exact hooks are locked in §4.3 and verified immediately via `npm test`.
3. **Donor-label water-tank photo sneaking onto Home hero:** `mockup-bf/index.html` currently uses `water-tank-3` and `img-8955` on the hero. **Mitigation:** Lane 1 does not even copy `water-tank-*` or `img-8955` into `app/public/img/photos/` (§4.5), making accidental hero inclusion impossible.
4. **Heavy `mockup-bf` full-bleed color bands violating calmer color budget:** Copying `mockup-bf/assets/styles.css` verbatim would leave 3 dark saturated pillar bands + dark navy map teaser + dark navy page heroes. **Mitigation:** Lane 2 explicitly overrides `.pillar-band`, `.page-hero`, and `.map-teaser` to sand/white/mist with pillar-color accents so only Proof Panel + Footer are full navy.
5. **Field PWA exceeding 300 KB after swapping icons:** `brand-kit-v2` icons are larger (~87 KB vs 34 KB). **Mitigation:** Measure exact byte count of `app/field-app/` after icon copy; keep total strictly `< 220 KB` (or optimize PNGs / keep lightweight SVG mark if needed).
6. **Admin zero-JS rule violated on new screens:** Adding client-side date pickers or JS print handlers on `/admin/donor-updates` would break the no-JS guarantee. **Mitigation:** All admin filters use standard `<form method="get">`, all writes use `<form method="post">` with `_csrf`, and printing uses `@media print` CSS.

### Ordered Cut List (If Time Runs Short — Cut Bottom-Up)
1. **Cut first:** Swiper JS upgrade on `/our-work` (native CSS scroll-snap already works cleanly in both Lite and Full modes).
2. **Cut second:** Lenis smooth scroll / GSAP parallax in `enhance.js` (keep `data-full-src` 1600px photo upgrade + Lite/Full toggle + `adaptiveMode.js` server detection).
3. **Cut third:** Field app project-dropdown auto-filtering by pillar and grouped `My entries` headers (keep steppers, plain labels, `"Needs help"` badge fix, PII placeholder removal, read-aloud consent box, and draft autosave).
4. **Cut fourth:** Plain-text copy textarea on `/admin/donor-updates` (keep the live SQL table with clickable `[Entry #ID]` links and `@media print` layout).
5. **Never cut:** Live data on `/` and `/how-we-count`, Header A + calmer Fraunces/Montserrat tokens + donor-label-free Hero, all brief inquiry fields posting to `/api/inquiries`, `/admin/audit`, Preview-as-Role button on `/admin/roles`, `/admin/projects` CRUD, field app steppers + consent polish under 300 KB, WCAG 2.2 AA focus/contrast fixes, and **23/23 passing tests**.
