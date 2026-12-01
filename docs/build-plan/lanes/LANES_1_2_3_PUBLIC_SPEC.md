# Lanes 1, 2 & 3 Implementation Specification — Public Site, Brand/Adaptive Shell, Impact Map & "How We Count"

**Project:** BYU INTEX Fall 2026 — Team 4-07 · Solomon Rise & Care Association (**SR&C**, `srca.life`)  
**Target:** Claude Opus Build Agents (Lanes 1, 2, 3 running in parallel)  
**Thesis:** **"Every number has a receipt."**  
**Hard Constraints:** Strictly disjoint file ownership across Lanes 1, 2, 3 (zero overlap with each other or Lanes 4/5); **23/23 existing automated tests (`npm test`) MUST remain green**; WCAG 2.2 AA; Lite-first (`≤ 500 KB` target, `< 1 MB` hard cap, `< 5 s` on Slow 3G); zero donor-label water-tank photos on Hero; zero Barba.js SPA hijacking.

---

## 0. Disjoint File Ownership Matrix (Lanes 1–3)

No agent may touch a file outside its lane.

| Lane | Scope | Exact Owned Files (Create / Edit) |
|---|---|---|
| **Lane 1** | Foundation, Brand/Photo Assets, Tokens, Header A & Footer, Adaptive Lite/Full Shell, Auth/MFA Polish | `app/public/img/brand/*`, `app/public/favicon.*`, `app/public/favicon-*.png`, `app/public/apple-touch-icon.png`, `app/public/android-chrome-*.png`, `app/public/site.webmanifest`, `app/public/img/photos/lite/*`, `app/public/img/photos/full/*`, `app/public/css/tokens.css`, `app/public/js/core.js` *(NEW)*, `app/public/js/enhance.js` *(NEW)*, `app/src/middleware/adaptiveMode.js` *(NEW)*, `app/src/app.js`, `app/src/views/layouts/public-top.ejs`, `app/src/views/layouts/public-bottom.ejs`, `app/src/views/layouts/fieldLogin-top.ejs`, `app/src/views/layouts/fieldLogin-bottom.ejs`, `app/src/views/auth/login.ejs`, `app/src/views/auth/mfa-setup.ejs`, `app/src/views/auth/mfa-verify.ejs`, `app/src/views/auth/message.ejs` |
| **Lane 2** | Public CSS (Calmer 70/20/8/2), Stats Service (+ Receipts + Map Privacy), Public API, Public Router, Home, Our Work Hub, 3 Pillars, Impact Map | `app/public/css/public.css`, `app/public/js/map.js`, `app/src/services/stats.js`, `app/src/routes/api/public.js`, `app/src/routes/public/index.js`, `app/src/views/public/home.ejs`, `app/src/views/public/our-work.ejs` *(NEW)*, `app/src/views/public/pillar.ejs`, `app/src/views/public/map.ejs` |
| **Lane 3** | "How We Count" Trace-Back Page, Accountability, About, Businesses, Privacy, Get Involved / Contact / Inquiry Form & Backend | `app/src/routes/api/inquiries.js`, `app/src/views/public/how-we-count.ejs` *(NEW)*, `app/src/views/public/accountability.ejs`, `app/src/views/public/about.ejs`, `app/src/views/public/businesses.ejs`, `app/src/views/public/get-involved.ejs`, `app/src/views/public/involve-form.ejs`, `app/src/views/public/contact.ejs`, `app/src/views/public/_inquiry-form.ejs`, `app/src/views/public/privacy.ejs` |

---

## 1. Lane 1 — Foundation, Brand/Photo Assets, Adaptive Layer & Auth Pages

### 1.1 Asset Copies (Exact Source → Target)

1. **Brand SVGs** (`docs/branding/brand-kit-v2/assets/logo/svg/` → `app/public/img/brand/`):
   - `srca-logo-horizontal-solomon-flag.svg` → `app/public/img/brand/logo-horizontal.svg`
   - `srandc-short-horizontal-solomon-flag.svg` → `app/public/img/brand/logo-short.svg`
   - `srca-logo-horizontal-white.svg` → `app/public/img/brand/logo-horizontal-white.svg`
   - `srandc-short-horizontal-white.svg` → `app/public/img/brand/logo-short-white.svg`
   - `srca-icon-solomon-flag.svg` → `app/public/img/brand/logo-icon.svg`
2. **Favicons** (`docs/branding/brand-kit-v2/assets/favicon/*` → `app/public/`):
   - Copy `favicon.ico`, `favicon.svg`, `favicon-16.png`, `favicon-32.png`, `favicon-48.png`, `apple-touch-icon.png`, `android-chrome-192.png`, `android-chrome-512.png`, `site.webmanifest` directly into `app/public/`.
3. **Curated Donor-Label-Free Photos** (`docs/client-photos/web-1200/` → `app/public/img/photos/lite/`, and `docs/client-photos/web/` → `app/public/img/photos/full/`):
   - `small-business-classes.webp` → `small-business-classes.webp` *(Hero #1, Job Creation)*
   - `home-construction.webp` → `home-construction.webp` *(Hero #2, Water & Shelter "During" triptych)*
   - `att-uijvnuxlef1zl5r02hquhisaymgtzj9rlzjy2uyjnfm.webp` → `village-jetty.webp` *(Hero #3, Accountability / Our Work)*
   - `field-officers.webp` → `field-officers.webp` *(Education hero/feature, About)*
   - `education-2.webp` → `education-2.webp` *(Education section ONLY, `.crop-omit-right`; NEVER Hero)*
   - `att-dqdi3pe-p8w6gxqpfwomdewxqvswqioadd2itks-wrw.webp` → `wash-station-use.webp` *(Clean Water & Shelter feature)*
   - `home-repair-before.webp` → `home-repair-before.webp` *(Triptych ONLY)*
   - `home-repair-after.webp` → `home-repair-after.webp` *(Triptych, Accountability)*
   - `new-bathroom.webp` → `new-bathroom.webp` *(Water & Shelter detail, Our Work gallery)*
   - `img-8953.webp` → `local-crew.webp` *(Job Creation feature, Home Jobs band)*
   - `office-team.webp` → `office-team.webp` *(About hero/team)*
   - `img-8968.webp` → `block-laying.webp` *(Get Involved header, Our Work gallery)*
   - **HARD EXCLUSION:** Do **NOT** copy `water-tank-1/2/3`, `img-8950`, `img-8955`, `img-8956`, `corey-janis-1`, `eac954c5…`, or any photo carrying the Church donor label.

### 1.2 `app/public/css/tokens.css` (Full Token Contract)

Replace existing v0 tokens with the unified v2 tokens. **Never** load League Spartan as a web font.

```css
:root {
  /* Typography (Fraunces display + Montserrat UI/body; League Spartan ONLY inside outlined logo SVGs) */
  --font-display: 'Fraunces', Georgia, 'Times New Roman', serif;
  --font-body: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --font-head: var(--font-display);

  /* Brand & Flag Palette — WCAG 2.2 AA verified pairs */
  --navy: #0B3A7E;        /* 10.9:1 on white — headings, proof panel, primary buttons */
  --navy-deep: #072654;   /* 14.4:1 on white — footer, navy button hover */
  --blue: #0051BA;        /* 7.3:1 on white — Education accent, inline links */
  --lagoon: #0A8FC7;      /* 3.6:1 on white — Water graphics / 24px+ / borders ONLY (NEVER small text) */
  --lagoon-text: #07729F; /* 5.4:1 on white — Water small text & labels */
  --lagoon-ink: var(--lagoon-text);
  --green: #1B6B33;       /* 6.6:1 on white — Job Creation accent, success text */
  --green-deep: #145327;
  --sun: #FCD116;         /* 7.4:1 with --navy text — Donate pill fill & dark-bg focus ONLY */
  --sun-hover: #E8BD00;
  --yellow: var(--sun);
  --yellow-hover: var(--sun-hover);

  /* Calm Neutrals (~70% of every public page) */
  --white: #FFFFFF;
  --sand: #F7F3EA;
  --sand-deep: #ECE5D5;
  --mist: #EAF4F9;        /* pale lagoon map-teaser / callout band */
  --canvas: #F4F6F8;      /* admin canvas */
  --ink: #16202A;         /* 16.5:1 on white, 14.9:1 on sand */
  --slate: #56636F;       /* 6.2:1 on white, 5.6:1 on sand */
  --rule: #E3DED2;
  --rule-light: rgba(22, 32, 42, 0.14);
  --rule-dark: rgba(255, 255, 255, 0.22);
  --line: var(--rule);
  --border-input: #6E7785;/* 4.53:1 on white — WCAG 1.4.11 input borders */

  /* Semantic Status (always paired with icon + text) */
  --success: #1B6B33; --success-surface: #ECFCEE;
  --warning: #8A5300; --warning-surface: #FFF6D6;
  --error: #B3261E;   --error-surface: #FDEDEB;
  --info: #07729F;    --info-surface: #EEF9FF;

  /* WCAG 2.2 AA Focus */
  --focus-light: 3px solid #0B3A7E;
  --focus-dark: 3px solid #FCD116;
  --focus: var(--focus-light);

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

  /* Spacing */
  --space-4: 0.25rem; --space-8: 0.5rem; --space-12: 0.75rem;
  --space-16: 1rem; --space-24: 1.5rem; --space-32: 2rem;
  --space-40: 2.5rem; --space-48: 3rem; --space-64: 4rem;
  --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 1rem;
  --space-5: 2.5rem; --space-6: 4rem;
}
```

**Global Focus Rule in `tokens.css`:**
- `:focus-visible { outline: var(--focus-light); outline-offset: 2px; }`
- On dark navy bands (`.proof-panel :focus-visible, .site-footer :focus-visible, .hero-stage :focus-visible { outline: var(--focus-dark); outline-offset: 2px; }`)
- `scroll-margin-top: calc(var(--header-h) + 16px);` on `[id]` and `:focus-visible` targets (WCAG 2.4.11 Focus Not Obscured).
- **Color Ratio Lock:** ~70% neutral (`--sand`/`--white`), ~20% navy (`.proof-panel`, `.site-footer`, hero scrim only), ~8% pillar accents (rules/dots/numerals/markers only), ~2% yellow (`.btn-donate` only).

### 1.3 `app/src/middleware/adaptiveMode.js` *(NEW)* & `app/src/app.js`

- **Cookie parser helper:** Parse `req.headers.cookie` manually (zero new npm dependency) for `srca_mode=lite|full`.
- **Decision order (exact):**
  1. `req.path.startsWith('/field')` → `siteMode = 'lite'`, `forceLite = true`.
  2. Query `?lite=1` → set cookie `srca_mode=lite` (`Path=/; Max-Age=2592000; SameSite=Lax`, `Secure` in production), `siteMode = 'lite'`, `forceLite = true`.
  3. Query `?full=1` → set cookie `srca_mode=full` (`Path=/; Max-Age=2592000; SameSite=Lax`, `Secure` in production), `siteMode = 'full'`, `forceLite = false`.
  4. Cookie `srca_mode === 'lite'` → `siteMode = 'lite'`, `forceLite = true`.
  5. Cookie `srca_mode === 'full'` → `siteMode = 'full'`, `forceLite = false`.
  6. Header `Save-Data: on` (case-insensitive) OR `CloudFront-Viewer-Country: SB` → `siteMode = 'lite'`, `forceLite = true`.
  7. Default → `siteMode = 'lite'` on initial HTML paint, `forceLite = false` (allows `enhance.js` to upgrade after `window.load` if browser network/motion checks pass).
- Set `res.locals.siteMode` and `res.locals.forceLite`.
- **In `app/src/app.js`:**
  - Require `const adaptiveMode = require('./middleware/adaptiveMode');` and mount `app.use(adaptiveMode);` right next to `res.locals.currentPath` (around line 225, before routes).
  - Update `res.locals.brand.fullName` to `'Solomon Rise & Care Association'`.
  - Do **NOT** weaken Helmet, CSP, CSRF, session, `readOnlyGuard`, or `rateLimit`. (`scriptSrc` already permits `'self'`, `cdnjs.cloudflare.com`, `unpkg.com`, `cdn.jsdelivr.net`.)

### 1.4 `app/src/views/layouts/public-top.ejs` & `public-bottom.ejs`

- **`<html lang="en" data-mode="<%= locals.siteMode || 'lite' %>" data-force-lite="<%= locals.forceLite ? '1' : '0' %>">`**
- **`<head>`:**
  - Favicons (`/favicon.ico`, `/favicon.svg`, `/favicon-32.png`, `/apple-touch-icon.png`, `/site.webmanifest`).
  - Google Fonts `<link>`: `https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,400..600&family=Montserrat:wght@400;500;600;700&display=swap` (skip if `req.get('save-data') === 'on'` — or pass `locals.saveData` from `adaptiveMode.js` so Data-Saver visitors skip web fonts completely!).
  - `/css/tokens.css`, then `/css/public.css`.
  - If `locals.loadMap`: Leaflet 1.9.4 CSS from `cdnjs` with existing SRI hash.
- **Header A — Clean White Sticky Bar (`.site-header`):**
  - Left: `<a class="site-logo" href="/" aria-label="Solomon Rise & Care home">` with desktop `<img src="/img/brand/logo-horizontal.svg" alt="Solomon Rise & Care" class="logo-desktop" width="210" height="40">` and mobile `<img src="/img/brand/logo-short.svg" alt="SR&C" class="logo-mobile" width="112" height="36">`.
  - Center `<nav class="primary-nav" aria-label="Main">` (5 items max):
    1. `Our Work` dropdown button (`aria-expanded="false"`, `aria-controls="nav-work-menu"`, links to `/our-work` overview + `/our-work/education`, `/our-work/water-shelter`, `/our-work/jobs`, `/businesses`).
    2. `Impact Map` (`/map`)
    3. `Accountability` (`/accountability`)
    4. `About` (`/about`)
    5. `Get Involved` (`/get-involved`)
  - Right: Single yellow Donate pill `<a class="btn-donate" href="/get-involved/donor">Donate</a>` + mobile `<button type="button" class="menu-toggle" data-menu-open aria-expanded="false" aria-controls="mobile-drawer">Menu</button>`.
  - **Mobile Drawer (`#mobile-drawer.mobile-drawer`, `hidden`):** Full-screen `--sand` drawer with numbered links `01`–`05` (`01 Our Work`, `02 Impact Map`, `03 Accountability`, `04 About`, `05 Get Involved`) + sub-links + `Donate` pill + `Close` button (`[data-menu-close]`).
- **Footer (`.site-footer`, `--navy-deep` `#072654`):**
  - Brand column: `/img/brand/logo-horizontal-white.svg`, mission line (`"Helping communities in the Solomon Islands grow in self-reliance."`), Honiara office (`Unit F, ACE Compound, Kukum Highway, PO Box 739, Honiara · +677 715 0132 / +677 756 6868 · solomonriseandcare@gmail.com`).
  - 4 link columns:
    - **Our Work:** Overview (`/our-work`), Education (`/our-work/education`), Clean Water & Shelter (`/our-work/water-shelter`), Job Creation (`/our-work/jobs`), Our Businesses (`/businesses`).
    - **Proof & Trust:** How we count (`/how-we-count`), Accountability (`/accountability`), Impact Map (`/map`), Privacy (`/privacy`).
    - **Get Involved:** Give as a donor (`/get-involved/donor`), Universities (`/get-involved/university`), Businesses (`/get-involved/business`), Contact (`/contact`).
    - **Staff & Speed:** Staff login (`/login`), Field sign in (`/field/login`), plus **Adaptive Mode Pill & Toggle** (`data-mode-label` + `<a class="lite-toggle-btn" data-mode-toggle href="?<%= locals.forceLite ? 'full=1' : 'lite=1' %>">Switch to <%= locals.forceLite ? 'Full' : 'Lite' %> mode</a>` — works even without JS!).
  - Legal strip: `Solomon Rise & Care Association (SR&C) · Registered Charitable Trust CT 134 of 2026 · srca.life · All dollar figures are in US dollars (USD).`
- **Scripts in `public-bottom.ejs` (all `defer`, zero inline scripts):**
  - `<script src="/js/core.js" defer></script>`
  - `<script src="/js/enhance.js" defer></script>`
  - If `locals.loadMap`: Leaflet 1.9.4 JS (with existing SRI hash) + `<script src="/js/map.js" defer></script>`.

### 1.5 `app/public/js/core.js` *(NEW)* & `app/public/js/enhance.js` *(NEW)*

- **`core.js` (~4 KB raw, zero dependencies):**
  1. Sticky header shadow on scroll (`scrollY > 12`).
  2. Accessible `Our Work` dropdown toggle (click, `Esc`, click-outside, `aria-expanded`).
  3. Accessible Mobile Drawer: opens on `[data-menu-open]`, sets `inert` on `<main>` and `<footer>`, moves focus to `[data-menu-close]`, traps `Tab`/`Shift+Tab`, closes on `Esc` or `[data-menu-close]`, restores focus to `[data-menu-open]`.
  4. Hero 3-photo Ken Burns controller: 3 slide buttons (`[data-hero-slide]`), automatic 7s rotation ONLY when `!prefersReducedMotion`, and **WCAG 2.2.2 Pause/Play button** (`[data-hero-pause]`, `aria-pressed`).
  5. Inquiry form conditional field visibility (`[data-inquiry-form]`): when `select[name="inquiry_type"]` changes (on `/contact` or `/get-involved`), toggle `[data-only-university]` (`university`) and `[data-only-giving]` (`donor` or `funder` ONLY). **CRITICAL:** NEVER call `e.preventDefault()` on form submit; forms submit natively to `POST /api/inquiries`.
  6. Lite/Full toggle sync: updates `data-mode-label` text when upgraded.
- **`enhance.js` (~3 KB raw, strictly post-`window.load`):**
  1. Immediately return (stay Lite) if `document.documentElement.dataset.forceLite === '1'`, `navigator.connection?.saveData`, `effectiveType` in `['slow-2g', '2g', '3g']`, `downlink < 2`, `navigator.deviceMemory <= 2`, or `matchMedia('(prefers-reduced-motion: reduce)').matches`.
  2. On `window.addEventListener('load', ...)`:
     - Set `document.documentElement.dataset.mode = 'full'`.
     - Swap `<img data-full-src="...">` to full-res WebP.
     - Dynamically load Lenis `1.1.18` + GSAP `3.12.5` + ScrollTrigger from `cdn.jsdelivr.net` (or `cdnjs`) for subtle below-fold reveals (only on elements with `[data-reveal]`, never hiding content if JS fails).
     - If `[data-work-swiper]` exists, optionally load Swiper `11.1.15` (cuttable first per cut list; CSS scroll-snap works natively).
     - **NEVER load Barba.js.**

### 1.6 Auth & MFA Views (`fieldLogin-top.ejs`, `fieldLogin-bottom.ejs`, `auth/*.ejs`)

- **Budget:** `< 30 KB` total transfer, 0 web fonts, 0 JS.
- **`fieldLogin-top.ejs`:**
  - Swap `button` background from `var(--green)` → `var(--navy)` (`#0B3A7E`), hover `#072654`.
  - **WCAG 1.4.11 Fix (line 32):** Replace `input:focus { outline: 3px solid var(--sun); }` with `:focus-visible { outline: 3px solid #0B3A7E; outline-offset: 2px; border-color: #0051BA; }` and input border `#6E7785` (4.53:1).
  - Header bar: render `<img src="/img/brand/logo-short-white.svg" alt="SR&C" height="28">` next to `<span>Solomon Rise &amp; Care</span>` (falls back gracefully if SVG blocked).
- **Test-Protected Hooks (MUST preserve verbatim):**
  - `login.ejs`: `<div class="error" role="alert"><%= error %></div>` (direct plain text child — required by `tests/auth-mfa.test.js:117`).
  - `mfa-setup.ejs`: `<code><%= secret %></code>` verbatim (required by `tests/auth-mfa.test.js:41`). Add a concise 3-step visual hint list (1. Open authenticator app → 2. Scan QR or enter key → 3. Enter 6-digit code).
  - `mfa-verify.ejs` & `message.ejs`: keep exact structure and preview-stop form.

---

## 2. Lane 2 — Public CSS, Stats Service, Public API, Public Router, Home, Our Work Hub, 3 Pillars & Impact Map

### 2.1 `app/src/services/stats.js` — Exact Fixes & New `getApprovedReceipts()`

1. **Fix Pillar Names (lines 42–51):**
   - `PILLARS['water-shelter'].name = 'Clean Water & Shelter'` (was `'Water & Shelter'`).
   - `PILLARS.jobs.name = 'Job Creation'` (was `'Local Jobs'`).
2. **Fix Map Privacy Precision (`SITE_ENTRY_TYPES`, line 84):**
   - Change `const SITE_ENTRY_TYPES = new Set(['wash_station', 'business_metrics']);`
   - To: **`const SITE_ENTRY_TYPES = new Set(['business_metrics']);`**
   - Reason: WASH stations are built at members' homes (Deck S5 + Migration 008). Only `business_metrics` keeps 2 decimals (~1 km); `wash_station` and all other home/family entries round to 1 decimal (~11 km).
3. **Fix Home WASH Detail Copy (`getHomeStats()`, line 107):**
   - Change ``detail: `serving ${toInt(s.wash_people_served).toLocaleString('en-US')} people` ``
   - To: ``detail: `serving at least ${toInt(s.wash_people_served).toLocaleString('en-US')} people` `` (live DB value, never hardcoded `450`).
   - Keep `tiles` keys (`wash`, `school`, `staff`, `widows`) and return object keys 100% backward compatible.
4. **Fix `getMapPins()` Privacy (lines 182–219):**
   - Do **NOT** include `people_served` on individual entry pins (`people_served: null` or omit for `kind === 'entry'`) so individual household sizes never leak on map popups.
   - Also fetch `pm.alt_text AS photo_alt` in the `publishable_media` subquery and return `photo_alt: r.photo_alt || null`.
   - Default `business` fallback `pillar_name` to `'Job Creation'`.
5. **NEW Export: `getApprovedReceipts(limit = 50)` — Exact SQL Query & Return Shape:**
   - Queries **approved** `field_entries` ONLY, returning **public-safe columns ONLY** (NEVER `notes`, `latitude`, `longitude`, `location_note`, `monthly_revenue`, `receipt_amount`, `reviewer_note`, or user names/emails):

```sql
SELECT fe.id,
       fe.entry_type,
       fe.entry_date,
       fe.approved_at,
       fe.units_count,
       fe.people_served,
       fe.active_employees,
       p.slug  AS pillar_slug,
       p.name  AS pillar_name,
       pb.name AS project_name,
       pb.province_or_area AS area
  FROM field_entries fe
  JOIN pillars p ON p.id = fe.pillar_id
  LEFT JOIN projects_businesses pb ON pb.id = fe.project_id
 WHERE fe.review_status = 'approved'
 ORDER BY fe.entry_date DESC, fe.approved_at DESC, fe.id DESC
 LIMIT $1
```

   - Map each row in JS:
     - `metric_key`:
       - `'school_fees'` → `'school'`
       - `'wash_station'` → `'wash'`
       - `'business_metrics'` → `'staff'`
       - `'food_support'` → `'food'`
       - else → `'other'`
     - `entry_date`: `isoDate(r.entry_date)` + `entry_date_label: formatAsOf(r.entry_date)`
     - `approved_at`: `isoDate(r.approved_at)` + `approved_at_label: formatAsOf(r.approved_at)`
     - `pillar`: `pub ? pub.slug : r.pillar_slug`, `pillar_name`: `pub ? pub.name : r.pillar_name`
     - `area`: `r.area || 'Solomon Islands'`
   - Return `{ receipts, receiptsByMetric: { school, wash, staff, food } }` (where `receiptsByMetric[k]` filters `receipts` by `metric_key === k`).
   - Export `getApprovedReceipts` in `module.exports`.

### 2.2 `app/src/routes/api/public.js`

- Keep `GET /api/public/stats` response JSON 100% unchanged (`tiles`, `wash_people_served`, `active_projects`, `as_of`, `as_of_label`, `source`).
- Update `GET /api/public/map` `precision` string (line 44) to:
  `'Locations are rounded to protect families: about 11 km (general area) for home-based work including WASH stations, school fees, food support, and visits; about 1 km for town-level businesses.'`

### 2.3 `app/src/routes/public/index.js` — Exact Routes, Copy Fixes & Locals Contract

- **Preserve Exports:** `module.exports = router; module.exports.PILLAR_COPY = PILLAR_COPY; module.exports.GIVING_RANGES = GIVING_RANGES;` (`tests/triage.test.js` imports `GIVING_RANGES`).
- **4 Mandatory Factual Copy Fixes in `PILLAR_COPY` & `INVOLVE_PATHS`:**
  1. **Pillar names:** `'water-shelter'.title = 'Clean Water & Shelter'`; `'jobs'.title = 'Job Creation'`.
  2. **Education (`PILLAR_COPY.education`):** Remove `"We work with local schools and teachers."` Replace `intro` & `points` with sourced copy:
     - `tagline`: `'Keeping children and youth in school from Nursery through Form 7.'`
     - `intro`: `'School fees, uniforms, and books keep many families from enrolling their children. SR&C pays school fees, provides supplies for families without income, offers mentoring, and partners as an authorized P-13 provider with BYU Pathway.'`
     - `points`: `['Pays school fees from Nursery through Form 7 and provides uniforms and books for families without income.', 'Supports youth mentoring and post-secondary access as an authorized P-13 provider and BYU Pathway partner.', 'Local staff log receipts on the ground and Honiara office staff check every report before it counts.']`
  3. **Clean Water & Shelter (`PILLAR_COPY['water-shelter']`):** Remove `"We build and fix WASH stations in villages."` Replace with:
     - `tagline`: `'Complete WASH stations at members’ homes and safer housing repair.'`
     - `intro`: `'Local SR&C crews build complete WASH stations (water tank, toilet, shower, and sink) at members’ homes, repair storm-damaged housing, and coordinate emergency food support for widows and single mothers.'`
     - `points`: `['Local SR&C crews build complete WASH stations (water tank, toilet, shower, and sink) at members’ homes.', 'Local repair crews rebuild and strengthen unsafe homes so families stay dry and safe.', 'Every completed station and visit is logged by field staff and verified before appearing on this site.']`
  4. **Job Creation (`PILLAR_COPY.jobs`) & Business Path (`INVOLVE_PATHS.business`):** Remove `"helps small businesses grow, including businesses run by widows and single mothers"` and `"work they can count on"`. Replace with:
     - `jobs.tagline`: `'A job first, then a business.'`
     - `jobs.intro`: `'Most youth in the Solomon Islands face a steep shortage of formal jobs. SR&C hires and trains local staff on construction and operations crews first, and is planning community business pilots to create lasting local work.'`
     - `jobs.points`: `['Hires and trains local staff across WASH construction, home repair, and Honiara operations.', 'Follows a "job first, then a business" model learned from 600+ earlier microloans.', 'Two community business pilots (Café & Shave Ice Pilot and Farming & Gardens Pilot) are currently in planning.']`
     - `INVOLVE_PATHS.business`: set **`showGiving: false`** (Brief restricts `giving_range` to donors & funders ONLY!) and `intro`: `'Businesses can sponsor projects, share technical or operational expertise, or mentor our planned community business pilots.'`
- **Add `formSupportTypes()` helper** (called inside `formLocals()`):
  ```sql
  SELECT support_key, label FROM support_types ORDER BY display_order, id
  ```
  With static fallback array (`one_time_gift`, `recurring_gift`, `grant_funding`, `business_partnership`, `student_project`, `mentoring`, `in_kind`, `expertise`) if DB is unavailable. Attach `supportTypes` to `formLocals()`.
- **Route Signatures & Exact Locals Passed to Views:**
  - `GET /` → `public/home`: `{ title: null, active: 'home', stats: homeStats, cms, pillarCopy: PILLAR_COPY }`
  - `GET /our-work` *(REPLACE 302 redirect!)* → `public/our-work`: `{ title: 'Our Work', description, active: 'work', loadSwiper: true, stats: homeStats, pillarCopy: PILLAR_COPY, projects }`
  - `GET /our-work/:pillar` → `public/pillar`: `{ title: copy.title, description, active: 'work', slug, copy, allPillars: PILLAR_COPY, stats: pillarStats, homeStats, projectCount: projects.length, projects }` *(pass `homeStats` so the pillar headline number matches Home 100%!)*
  - `GET /map` → `public/map`: `{ title: 'Impact Map', description, active: 'map', loadMap: true, pins: await safely(() => stats.getMapPins(), []), stats: homeStats, initialPillar: stats.PILLARS[req.query.pillar] ? req.query.pillar : 'all' }` *(passes `pins` for the server-rendered HTML table twin!)*
  - `GET /how-we-count` *(NEW)* → `public/how-we-count`:
    ```js
    router.get('/how-we-count', wrap(async (req, res) => {
      const [homeStats, receiptData] = await Promise.all([
        safely(() => stats.getHomeStats(), null),
        safely(() => stats.getApprovedReceipts(100), { receipts: [], receiptsByMetric: { school: [], wash: [], staff: [], food: [] } }),
      ]);
      res.render('public/how-we-count', {
        title: 'How we count',
        description: 'Every public SR&C number traces directly to approved field entries.',
        active: 'accountability',
        stats: homeStats,
        receipts: receiptData.receipts,
        receiptsByMetric: receiptData.receiptsByMetric,
      });
    }));
    ```
  - `GET /accountability` → `public/accountability`: `{ title: 'Accountability', description, active: 'accountability', docs, stats: homeStats, receipts: receiptData.receipts.slice(0, 10) }`
  - `GET /about` → `public/about`: `{ title: 'About', description, active: 'about', cms, stats: homeStats }`
  - `GET /businesses` → `public/businesses`: `{ title: 'Our Businesses', description: 'Community business pilots currently in planning with SR&C.', active: 'businesses', businesses }`
  - `GET /get-involved` → `public/get-involved`: `await formLocals(req.query, { title: 'Get Involved', description, active: 'involved', paths: INVOLVE_PATHS, inquiryType: 'donor', showGiving: true, showTypeSelect: true, sourcePage: '/get-involved' })`
  - `GET /get-involved/:path` → `public/involve-form`: `await formLocals(req.query, { title: path.title, description: path.intro, active: 'involved', path, pathKey: req.params.path, inquiryType: path.inquiryType, showGiving: path.showGiving, preselectPillar, sourcePage: '/get-involved/' + req.params.path })`
  - `GET /contact` → `public/contact`: `await formLocals(req.query, { title: 'Contact', description, active: 'contact', inquiryType: 'other', showGiving: true, showTypeSelect: true, sourcePage: '/contact' })`
  - `GET /privacy` → `public/privacy`: `{ title: 'Privacy', description, active: '' }`

### 2.4 `app/public/css/public.css` (Calmer 70/20/8/2 Flag Palette)

Refactor `mockup-bf/assets/styles.css` to consume `tokens.css` variables and enforce the calmer ratio:
- **Neutral bands (`~70%`):** `.band--sand { background: var(--sand); }`, `.band--white { background: var(--white); }`, `.band--mist { background: var(--mist); }`.
- **Pillar sections (`.pillar-section`):** Alternate `--white` and `--sand` backgrounds with **accent-only pillar colors** (`border-top: 4px solid var(--pillar-accent)` + colored dot/numeral):
  - `.pillar-section--edu { --pillar-accent: var(--blue); }`
  - `.pillar-section--water { --pillar-accent: var(--lagoon-text); }` *(never `--lagoon` for text!)*
  - `.pillar-section--jobs { --pillar-accent: var(--green); }`
  - **NO full-bleed blue, teal, or green section backgrounds.**
- **Page heroes (`.page-hero`):** `--sand` background, navy Fraunces `<h1>`, `4px` accent rule, crisp framed photo.
- **Full Navy bands (`~20%` ONLY):** `.proof-panel` (rounded `--navy` card on Home), `.site-footer` (`--navy-deep`), and `.hero-stage` photo scrim.
- **Yellow (`~2%` ONLY):** `.btn-donate { background: var(--sun); color: var(--navy); }` (hover `--sun-hover`).
- **Receipt highlight (`:target`):** `.receipt-row:target, .metric-receipt-block:target { background: var(--mist); outline: 2px solid var(--navy); }`
- **Honest placeholder badges (replacing yellow `.notice`):** `.tbd-badge` (neutral slate pill) and `.placeholder-notice` (`1px dashed var(--border-input)` on `--sand`, never yellow left border).
- **Photo utility:** `.crop-omit-right { object-fit: cover; object-position: left center; }` (for `education-2.webp`).
- **Responsive / Reflow:** `0px` horizontal overflow at `320px` and `390px`; `@media (prefers-reduced-motion: reduce)` disables Ken Burns keyframes and transitions.

### 2.5 Public Core Views (`home.ejs`, `our-work.ejs`, `pillar.ejs`, `map.ejs`) & `map.js`

- **`home.ejs` (7 sections):**
  1. **Hero (`.hero-stage`):** 3-slide Ken Burns using ONLY `/img/photos/lite/small-business-classes.webp` (`fetchpriority="high"`), `home-construction.webp` (`loading="lazy"`), `village-jetty.webp` (`loading="lazy"`), each with `data-full-src="/img/photos/full/..."`. 3 slide buttons + Pause/Play button (WCAG 2.2.2). **TEST-PROTECTED:** `<h1><%= hero.title %></h1>` and `<p><%= hero.body_text %></p>` MUST read `cms.hero` (fallback `'Rising Together, Caring Forever.'`). Primary CTA `<a class="btn-donate" href="/get-involved/donor">Donate</a>` + secondary `<a href="/how-we-count">See how we count &rarr;</a>`.
  2. **Editorial Mission Statement (`.band--sand`):** Verbatim mission line, left-aligned.
  3. **Rounded Deep-Navy Proof Panel (`.proof-panel`):** Live `stats.tiles` formatted with `toLocaleString('en-US')` (**TEST-PROTECTED** for `live-stats.test.js`):
     - Children in school (`#metric-school`), WASH stations + `at least <%= fmt(stats.washPeople) %> people` (`#metric-wash`), Local staff (`#metric-staff`), footer strip Widows & single mothers food support (`#metric-food`).
     - Every numeral links directly to `/how-we-count#metric-school`, `#metric-wash`, `#metric-staff`, `#metric-food`.
     - Live `<time datetime="<%= stats.asOf %>"><%= stats.asOfLabel %></time>` + `"Every number has a receipt →"` link to `/how-we-count`.
  4. **3 Calm Alternating Pillar Sections (`.band--white` / `.band--sand`):** Education (`field-officers.webp`), Clean Water & Shelter (`wash-station-use.webp`), Job Creation (`local-crew.webp`) with live numerals from `stats.tiles` and descriptive links (`Explore Education →`, etc.).
  5. **Calm Map Teaser (`.band--mist`):** Inline SVG Solomon Islands archipelago outline + shape legend (Circle/Diamond/Square) + `"Open the Impact Map"` CTA (`/map`).
  6. **"How we count" 4-Step Band (`.band--white`):** `1. Phone offline → 2. Honiara check → 3. Approved only → 4. Live site` + CTA to `/how-we-count`.
  7. **Get Involved 3-Column Split (`.band--sand`):** Donors (`/get-involved/donor`), Universities (`/get-involved/university`), Businesses (`/get-involved/business`).
- **`our-work.ejs` *(NEW)*:** Calm `--sand` page hero, 3 pillar summary cards with live counts from `homeStats`, horizontal CSS scroll-snap photo gallery (`[data-work-swiper]`), DB-backed active programs list grouped by pillar, and a brief Humanitarian Assistance note linking to `/about#humanitarian`.
- **`pillar.ejs`:** Data-driven by `slug` (`education`, `water-shelter`, `jobs`):
  - Calm `.page-hero` with breadcrumb (`Home / Our Work / <%= copy.title %>`), pillar accent bar, and pillar-specific hero photo (`field-officers.webp` for Education, `wash-station-use.webp` for Water & Shelter, `local-crew.webp` for Jobs).
  - Live headline stat pulled from `homeStats` (matching Home 100%!) linking to `/how-we-count#metric-*`, plus `stats.entries` checked reports.
  - Tailored editorial blocks:
    - **Education:** Nursery–Form 7 fees/books/uniforms, authorized P-13 provider & BYU Pathway, 4-step receipt flow, cropped `education-2.webp` (`.crop-omit-right`, `<!-- consent pending: school/guardian -->`).
    - **Clean Water & Shelter:** Complete home WASH stations, **Housing Repair 3-frame triptych** (`home-repair-before.webp` / `home-construction.webp` / `home-repair-after.webp` ALWAYS rendered together as one `<figure>`), `65` widows/single mothers food support cross-link.
    - **Job Creation:** `110` local staff (live), World Bank youth jobs gap (`~6,900/yr` entering labor market vs formal jobs), 4-step `"A job first, then a business"` model, 600+ microloan lesson, link to `/businesses`.
  - Live DB `projects` list + CTA `/get-involved/donor?pillar=<%= slug %>`.
- **`map.ejs` & `app/public/js/map.js`:**
  - Copy: `"Each pin is an approved field report or public business. To protect families, home-based work (including WASH stations, school fees, food support, and visits) is rounded to about 11 km (general area); town-level businesses are rounded to about 1 km."`
  - **Filter chips** (`All`, `Education`, `Clean Water & Shelter`, `Job Creation`) + **Keyboard Pan/Zoom controls** (`North`, `South`, `East`, `West`, `Zoom in`, `Zoom out`, `Reset view` — satisfies **WCAG 2.5.7 Dragging**).
  - **Distinct WCAG 1.4.1 Pin Shapes (`map.js`):** Use `L.divIcon` inline SVG markers (never color-only circles):
    - Education: **Circle** (`#0051BA`)
    - Clean Water & Shelter: **Diamond** (`#0A8FC7` fill, `#07729F` stroke)
    - Job Creation / Business: **Square** (`#1B6B33`)
    - Matching legend showing both shape SVG and label (`Clean Water & Shelter`, `Job Creation`).
  - **Popup privacy:** NEVER render `people_served` on individual pin popups. Show title, pillar, general area, date, `"Help with this work →"` link, and lazy `"Show photo"` button (uses `photo_alt` when present, `min-height: 44px`).
  - **Server-rendered HTML `<table>` twin (in `map.ejs`):** Render all `pins` into a real `<table class="data-table" id="map-table">` on the server (columns: Place/Program, Pillar, General Area, Reported Date, Entry # link to `/how-we-count#entry-<id>`) so the page is 100% readable with zero JS or failed tiles. `map.js` filters both map markers and table rows when filter chips are clicked.

---

## 3. Lane 3 — "How We Count", Accountability, About, Businesses, Privacy & Inquiry Forms

### 3.1 `app/src/views/public/how-we-count.ejs` *(NEW — Thesis Centerpiece)*

- **Route:** `GET /how-we-count` (served by Lane 2's `routes/public/index.js`).
- **Expected Locals:** `{ title, description, active, stats, receipts, receiptsByMetric }` where `receiptsByMetric` has keys `school`, `wash`, `staff`, `food`.
- **Sections:**
  1. **Calm `.page-hero` (`--sand`):** `<h1>How we count</h1>`, lead: `"Every public number on SR&C's website comes directly from approved field reports — never typed by hand."` + live `As of <time datetime="<%= stats.asOf %>"><%= stats.asOfLabel %></time>` pill.
  2. **4-Step Verification Strip (`.band--white`):** `1. Field phone (offline) → 2. Honiara office review → 3. Approved entries only → 4. Live website & map`.
  3. **4 Metric Trace-Back Blocks (`.band--sand` / `.band--white` alternating):**
     - `#metric-school` — **Children in school** (live `school` tile value, rule: `SUM(people_served)` of approved `school_fees` entries) + receipt table of `receiptsByMetric.school`.
     - `#metric-wash` — **WASH stations built** (live `wash` tile value + `at least <%= fmt(stats.washPeople) %> people`, rule: `SUM(units_count)` and `SUM(people_served)` of approved `wash_station` entries) + receipt table of `receiptsByMetric.wash`.
     - `#metric-staff` — **Local staff with jobs** (live `staff` tile value, rule: sum of latest approved `business_metrics.active_employees` per project, never summed across months) + receipt table of `receiptsByMetric.staff`.
     - `#metric-food` — **Widows & single mothers supported** (live `widows` tile value, rule: `SUM(people_served)` of approved `food_support` entries) + receipt table of `receiptsByMetric.food`.
  4. **Receipt Table Columns (for each metric block):**
     - Row `<tr id="entry-<%= r.id %>" class="receipt-row">` (enables deep-linking from `/admin/donor-updates` and `/map` with `:target` highlight!)
     - Columns: **Receipt ID** (`Entry #<%= r.id %>`), **Field Date** (`r.entry_date_label`), **Program** (`r.project_name || r.pillar_name`), **General Area** (`r.area`), **Count Added** (`r.units_count` / `r.people_served` / `r.active_employees` per metric), **Approved** (`r.approved_at_label`).
  5. **Privacy & Audit Notice (`.placeholder-notice`):** *"To protect families, exact GPS coordinates, private notes, receipt amounts, and personal names stay inside SR&C's secure staff portal. Staff and auditors can inspect any entry's full record by Entry #ID."*

### 3.2 Accountability, About, Businesses & Privacy Views

- **`accountability.ejs`:**
  - Replace yellow `.notice` with calm neutral `.placeholder-notice` + `.tbd-badge` (`[Waiting on SR&C]`).
  - Lead with **what IS live**: live `As of` proof line, `"How we count"` summary table with deep links to `/how-we-count#metric-school`, `#metric-wash`, `#metric-staff`, `#metric-food`, and recent 10 approved entries ledger (`receipts`).
  - Legal registration: **Solomon Rise & Care Association — Charitable Trust CT 134 of 2026** under the Solomon Islands Charitable Trust Act.
  - `"Where the money goes"` USD breakdown table with honest `[Waiting on SR&C]` badges; Governance `<details>` FAQ; Photo Consent Promise; Live `accountability_documents` shelf (renders `docs` links when present, or honest 3-card `[Waiting on SR&C]` empty state).
- **`about.ejs`:**
  - Remove yellow `.notice` and old pillar names (`"Water & Shelter"`, `"Local Jobs"`).
  - Calm header with `office-team.webp` (`<!-- consent pending -->`), live CMS `cms.story` & `cms.approach` blocks, **Local Team First** showing live `stats.tiles` staff count (noting 110 local staff per Nov 2026 program baseline; brief notes ~115).
  - **Humanitarian Assistance (`#humanitarian`):** Emergencies, widows, elders, people with disabilities, coordinated with local Church leadership.
  - **5 Core Values** (from `Company Profile (1).pdf`), **Founders (Corey & Janis Lindley)** strictly sourced from `SRCA Founders Bio.docx`, Honiara office contact (`Unit F, ACE Compound, Kukum Highway, PO Box 739`, `+677 715 0132` / `+677 756 6868`, `solomonriseandcare@gmail.com`), and neutral `[Waiting on SR&C]` slots for board roster and local leader names.
- **`businesses.ejs`:**
  - Fix heading hierarchy (`h1` → `h2` → `h3`, eliminating the `h1 → h3` WCAG 1.3.1 skip).
  - Honest lead: `"Community business pilots currently in planning under SR&C's 'a job first, then a business' model."`
  - Calm editorial rows for live `businesses` (`Pilot (planning)` badge, general area, summary; zero invented years or revenues) + CTA to `/get-involved/business`.
- **`privacy.ejs`:**
  - Clean document layout with anchor IDs (`#messages`, `#families`, `#maps`, `#cookies`, `#ai`, `#third-parties`, `#questions`).
  - **Exact `#maps` copy (aligned with `stats.js` & `map.ejs`):** `"To protect families, home-based work — including WASH stations, school fees, food support, and family visits — is rounded to 1 decimal place (about 11 km, showing only the general area). Town-level businesses are rounded to 2 decimal places (about 1 km). Individual pins never show personal names or household sizes."`
  - **3-Cookie Table (`#cookies`):** `srca.sid` (staff login & CSRF session), `srca_td_<id>` (optional 30-day trusted-device MFA cookie for staff), `srca_mode` (optional Lite/Full speed preference). Zero tracking or ad cookies.
  - **`#ai`:** AI features ship **off by default**; zero beneficiary names, photos, or personal notes are ever sent to AI models.
  - **Withdrawal honesty & Hosting:** Withdrawing photo consent immediately returns `404` on `srca.life`, though copies already saved externally cannot be recalled; hosted in AWS Sydney (`ap-southeast-2`).

### 3.3 Public Inquiry Forms (`get-involved.ejs`, `involve-form.ejs`, `contact.ejs`, `_inquiry-form.ejs`) & `app/src/routes/api/inquiries.js`

- **4 Missing Brief Fields + Fixes to Wire into `_inquiry-form.ejs`:**
  1. **`organization_role`** — `<input type="text" id="organization_role" name="organization_role" maxlength="100" autocomplete="organization-title">` (label: `Role or title (optional)`).
  2. **`country_state`** — `<input type="text" id="country_state" name="country_state" maxlength="100" autocomplete="country-name" required>` (label: `Country and state / province`, placeholder hint via `aria-describedby`, e.g. `"e.g. Utah, USA or Honiara, Solomon Islands"`).
  3. **`support_types`** — `<fieldset class="field">` with checkboxes `name="support_types"` iterating `supportTypes` (`value="<%= st.support_key %>"`, label `<%= st.label %>`, including `'expertise'` = `"Technical or business expertise"`).
  4. **`newsletter_opt_in`** — `<label class="check"><input type="checkbox" name="newsletter_opt_in" value="on"> <span>Send me occasional SR&amp;C updates by email (optional).</span></label>`
  5. **Conditional `university_program`:** Render on `inquiryType === 'university'` OR inside `[data-only-university]` when `showTypeSelect` is true.
  6. **Fix `giving_range` (lines 81–91):**
     - Render ONLY when `showGiving` is true (never on `/get-involved/business` or `/get-involved/university`), wrapped in `[data-only-giving]` when `showTypeSelect` is true.
     - **Fix `"Not sure yet USD"` bug:** `<option value="<%= g %>"><%= g === 'Not sure yet' ? g : g + ' USD' %></option>`.
  7. **Accessibility:** Visible `<label>` for every input, `required` marked in words, `role="status"` / `role="alert"` banners, `min-height: 48px` controls, honeypot `website` kept hidden (`aria-hidden="true"`, `tabindex="-1"`), `_csrf` hidden input preserved, submit button `"Send my message"`.
- **`get-involved.ejs`, `involve-form.ejs`, `contact.ejs`:**
  - `get-involved.ejs`: 3-audience selector cards (Donors & Funders → `/get-involved/donor`, Universities → `/get-involved/university`, Businesses & Mentors → `/get-involved/business`) + inline `_inquiry-form.ejs` + sticky reassurance sidebar (Honiara office, 5-business-day target, USD note).
  - `involve-form.ejs` & `contact.ejs`: 2-column form + sticky reassurance sidebar.
- **`app/src/routes/api/inquiries.js` — 4 Exact Backend Fixes (preserving 100% of `tests/triage.test.js`):**
  1. **Restrict `giving_range` server-side (line 82):** Only accept `givingRange` when `inquiryType === 'donor' || inquiryType === 'funder'` (otherwise `null`).
  2. **Stop overwriting existing non-empty `contacts.full_name` (line 127):**
     Change `SET full_name = EXCLUDED.full_name,`
     To: **`SET full_name = COALESCE(NULLIF(contacts.full_name, ''), EXCLUDED.full_name),`**
  3. **Stamp `auto_reply_sent_at` ONLY when actually sent (lines 199–200):**
     ```js
     if (reply && reply.sent === true) {
       await db.query('UPDATE inquiries SET auto_reply_sent_at = NOW() WHERE id = $1', [inquiryId]).catch(() => {});
     }
     ```
  4. **Preserve source page on HTML thank-you redirect (lines 67 & 214):**
     Change `res.redirect(303, '/contact?thanks=1')` → **`res.redirect(303, backTo(req, 'thanks=1'))`** (still defaults to `/contact?thanks=1` when `source_page` is absent, and returns `201 { ok: true }` for JSON requests).

---

## 4. Verification Plan — New Automated Tests & Smoke Checks (Post-Lanes 1–3)

Opus MUST run the full existing suite first (`DATABASE_URL=... npm test` → **23/23 passing**), then add a new test file `app/tests/public-r2.test.js` (using `node:test` + `app/tests/helpers`) and run the smoke & quality gates below.

### 4.1 New Automated Tests (`app/tests/public-r2.test.js`)
1. **`GET /our-work` returns `200` (not `302`)** and lists all 3 pillars with corrected names (`Clean Water & Shelter`, `Job Creation`).
2. **`GET /how-we-count` returns `200` + live receipt trace-back:**
   - Contains `#metric-school`, `#metric-wash`, `#metric-staff`, `#metric-food`, and `Entry #` rows for baseline approved entries.
   - Submitting a new `wash_station` entry (pending) does **NOT** appear on `/how-we-count`; approving it immediately makes `Entry #<id>` appear under `#metric-wash` with zero private notes/GPS leaked; returning it removes it again.
3. **Map privacy & table twin (`GET /map` + `GET /api/public/map`):**
   - `GET /map` returns `200` with a server-rendered `<table` containing approved pins, `~11 km` / `11 km` copy, and zero `people_served` text on individual rows.
   - `GET /api/public/map` rounds `wash_station` coordinates to **1 decimal place** (not 2) and returns `people_served: null` on entry pins.
4. **Factual copy & Hero donor-label regression guard (`GET /`, `/our-work/education`, `/our-work/water-shelter`, `/our-work/jobs`, `/businesses`, `/privacy`):**
   - Assert **zero** occurrences of `"local schools and teachers"`, `"WASH stations in villages"`, `"businesses run by widows"`, `"Not sure yet USD"`, `"water-tank-"`, or `"img-8955"`.
   - Assert `GET /` Hero uses `small-business-classes.webp`, `home-construction.webp`, `village-jetty.webp`, and `at least` before WASH people count.
5. **Inquiry form new fields + dedupe + giving-range guard (`GET /get-involved/business`, `GET /get-involved/donor`, `POST /api/inquiries`):**
   - `GET /get-involved/business` does **not** render `name="giving_range"`; `GET /get-involved/donor` does, and renders `"Not sure yet"` without `"USD"`.
   - `POST /api/inquiries` with `organization_role`, `country_state`, `support_types: ['one_time_gift', 'expertise']`, `newsletter_opt_in: 'on'` persists all 4 fields to `contacts` + `inquiry_support_types`.
   - A second `POST /api/inquiries` with the same email and a different `full_name` does **NOT** overwrite the existing non-empty `contacts.full_name`.
   - A `POST /api/inquiries` with `inquiry_type: 'business'` and a crafted `giving_range` stores `giving_range = NULL`.
6. **Adaptive mode middleware (`GET /?lite=1`, `GET /?full=1`, `Save-Data: on`, `CloudFront-Viewer-Country: SB`):**
   - `GET /?lite=1`, `Save-Data: on`, and `CloudFront-Viewer-Country: SB` all render `data-force-lite="1"` and `data-mode="lite"`.
   - `GET /?full=1` renders `data-force-lite="0"`.

### 4.2 Live Smoke, Accessibility & Weight Checks (`PORT=3099`)
- **Database migrations + seed:** `npm run migrate && npm run seed` succeeds cleanly on both a fresh DB and an already-seeded DB (with Lane 4's `009_r2_updates.sql` adding `'expertise'`).
- **23/23 existing + 6 new tests:** `DATABASE_URL=... npm test` passes **29/29**.
- **Headless Chrome checks (`1280×800`, `390×844`, `320×568`):**
  - `0px` horizontal overflow (`scrollWidth <= innerWidth`) on `/`, `/our-work`, `/our-work/education`, `/our-work/water-shelter`, `/our-work/jobs`, `/map`, `/how-we-count`, `/accountability`, `/about`, `/businesses`, `/get-involved`, `/get-involved/donor`, `/contact`, `/privacy`, `/login`, `/field/login`.
  - **axe-core:** `0` critical or serious violations across `/`, `/our-work/water-shelter`, `/map`, `/how-we-count`, `/get-involved/donor`, `/login`.
  - **Lighthouse:** Accessibility `≥ 95`, Lite Performance `≥ 85`.
  - **Transfer weight:** Public Lite pages `≤ 500 KB` (`< 1 MB` hard cap); `/login` and `/field/login` `< 30 KB` with 0 external fonts/JS.
  - **Keyboard & Reduced Motion:** Tab through Header A dropdown, Mobile drawer (`inert` + `Esc` + focus return), `/map` pan/zoom buttons & filter chips; verify `prefers-reduced-motion: reduce` pauses Hero Ken Burns and keeps `enhance.js` in Lite mode.
