# SR&C Website Mockup (`mockup-bf`)

Clickable multi-page website mockup for **Solomon Rise & Care Association (SR&C)**, built for BYU INTEX Team 4-07.

Open [`index.html`](index.html) directly in a browser, or run a local static server from the repo root (recommended so Barba.js performs zero-reload SPA page transitions):

```bash
python3 -m http.server 8080
# Then visit http://localhost:8080/docs/design/mockup-bf/index.html
```

---

## 1. Pages Included (9 HTML Pages)

All pages share one design system ([`assets/styles.css`](assets/styles.css)), lightweight core controls ([`assets/core.js`](assets/core.js)), and two-speed progressive enhancement ([`assets/enhance.js`](assets/enhance.js)), and are linked together with Barba.js transitions:

| Page | File | What's on it |
|---|---|---|
| **Home** | [`index.html`](index.html) | 1. 3-photo adult-led Ken Burns hero · 2. Big editorial statement & verbatim mission · 3. Rounded deep-navy proof panel (`977`, `105 / 450+`, `110`, plus `65` food support, all "as of Nov 2026", static server-ready values with no count-up from 0) · 4. Full-width pillar bands (Education, Clean Water & Shelter, Job Creation) · 5. Map teaser band with original contour lines & inline SVG archipelago + 3 place-first site cards · 6. "How we count" 4-step band · 7. Get Involved 3-column split (Donors, Universities, Businesses) · 8. Deep navy footer with legal line & Lite version toggle |
| **Our Work** | [`our-work.html`](our-work.html) | Overview of all three pillars, swipeable field photo gallery (CSS scroll-snap in Lite mode, upgraded to Swiper in Full mode), and Humanitarian Assistance overview |
| **Education** | [`education.html`](education.html) | Adult-led field officer hero (never children as hero), `977` children & youth in school (Nursery–Form 7), P-13 & BYU Pathway notes, cropped section photo, 4-step process, cited World Bank national context |
| **Clean Water & Shelter** | [`water.html`](water.html) | Local WASH crew hero, `105` WASH stations serving `450+` people, `65` widows & single mothers receiving food support, Before / During / After 3-frame home rebuild progression (always shown together), link to Job Creation |
| **Job Creation** | [`jobs.html`](jobs.html) | Local women's business class hero, `110` local staff, cited World Bank June 2026 annual youth job gap (`~6,900/yr`), "A job first, then a business" 4-step pathway, honest 600+ microloans lesson, Café & Farming pilots clearly separated as "Pilot (Planning)" |
| **Impact Map** | [`impact-map.html`](impact-map.html) | Interactive Leaflet + OpenStreetMap demo with 5 clearly labelled illustrative general-area pins, shape+color WCAG AA filter chips (Circle / Diamond / Square), privacy banner (no homes, EXIF GPS stripped), and synced accessible table twin |
| **Accountability** | [`accountability.html`](accountability.html) | Legal registration (`CT 134 of 2026 under the Charitable Trust Act`), "Where the money goes" USD table with `[Waiting on SR&C]` placeholders, "How we count" integrity statement & metric table, `<details>` Governance FAQ, photo consent promise, and public documents shelf |
| **About** | [`about.html`](about.html) | Adult-led Honiara office team hero, local team of 110 staff first, 5 core values from Company Profile, Founders Corey & Janis Lindley (strictly from `SRCA Founders Bio.docx`), governance/partners, and Honiara office contact |
| **Get Involved** | [`get-involved.html`](get-involved.html) | 3-audience selector tabs (Donors & Funders, Universities, Businesses & Mentors) wired to a full inquiry form matching every brief field (conditional USD giving ranges, conditional University & Program field, pillars, support types, honeypot, consent checkbox, interactive demo confirmation) |

---

## 2. Two-Speed Adaptive Architecture ("Lite" by Default)

Implemented directly from `docs/ADAPTIVE_SITE_PLAN.md`:

- **Lite by default (`data-mode="lite"`):** Every page loads real semantic HTML, static server-rendered numbers, and compressed `1200px` WebP photos (`docs/client-photos/web-1200/*.webp`) without downloading Lenis, GSAP, Barba, or Swiper.
- **Automatic upgrade (`assets/enhance.js`):** Runs after `window.load`. Checks URL (`?lite=1` / `?full=1`), saved user preference (`localStorage` + `srca_mode` cookie), `prefers-reduced-motion`, `navigator.connection` (`saveData`, `effectiveType`, `downlink`), and `navigator.deviceMemory`. Only when all checks pass does it upgrade to `data-mode="full"`, swap `data-full-src` images to `1600px` WebP, and dynamically load the motion & transition libraries.
- **Footer "Lite version" toggle:** Present on every page with a live status pill (`Lite mode (≤1 MB)` vs. `Full mode (Enhanced)`). Clicking it immediately switches modes and persists the visitor's preference.

---

## 3. Libraries Used & Licences

Every library is loaded from a pinned CDN version (cdnjs.cloudflare.com or cdn.jsdelivr.net) — zero code, CSS, HTML, icons, or assets were copied from Blue Forest or any proprietary site:

| Library | Pinned Version | CDN | Licence | Role |
|---|---|---|---|---|
| **Barba.js** (`@barba/core`) | `2.10.3` | jsDelivr | MIT | Navy curtain wipe page transitions (Full mode over HTTP, with graceful local fallback on `file://`) |
| **GSAP + ScrollTrigger** | `3.12.5` | cdnjs | Standard GSAP License (free) | Curtain transition timeline, subtle below-the-fold reveals, and image scroll parallax (Full mode only) |
| **Lenis** | `1.1.18` | jsDelivr | MIT | Smooth wheel scrolling synchronized with ScrollTrigger (Full mode only) |
| **Swiper** | `11.1.15` | jsDelivr | MIT | Swipeable field photo gallery on `our-work.html` (degrades to native CSS scroll-snap in Lite mode) |
| **Leaflet** + OpenStreetMap | `1.9.4` | cdnjs | BSD-2-Clause (Leaflet) / ODbL (OSM tiles) | Interactive Solomon Islands map demo on `impact-map.html` |
| **Google Fonts** (Fraunces + Montserrat) | CSS2 API | Google Fonts | SIL Open Font License 1.1 | Brand display & body typography with `display=swap` and system fallbacks |

---

## 4. What Was Inspired by Blue Forest vs. Original

### Inspired by Blue Forest's layout & rhythm (100% original code)
- Warm sand editorial canvas (`#F7F3EA`) paired with generous whitespace and hairline `1px` vertical/horizontal dividers.
- Large light-weight serif display typography (`Fraunces 300`) for statements and giant metrics.
- The rounded deep-navy proof panel with three huge numerals separated by `1px` vertical rules.
- Full-width deep-color bands alternating text and photography down the homepage.
- Subtle dot-prefix section eyebrows (`• Who we are`, `• Our impact to date`) inside page sections.
- Smooth scroll + Barba page transitions in Full mode.

### Original to SR&C (and deliberate departures from Blue Forest)
- **Header (explicitly NOT Blue Forest):** Clean white sticky header with full-color SR&C logo on the left, plain animated-underline links on the right (no white dots before nav tabs, no dark donate strip on top, no floating transparent nav over hero photography), one high-contrast yellow `Donate` pill (`#FCD116` with `#0B3A7E` text), and a full-screen sand mobile drawer with numbered links.
- **No count-up from 0:** Every metric is rendered directly in HTML (`977`, `105`, `110`, `65`) with explicit `"as of Nov 2026"` labels and source provenance so headless browsers, slow connections, and screen readers never see `0`.
- **Two-speed Lite/Full architecture:** Built specifically for Solomon Islands prepaid bandwidth constraints (`≤1 MB` Lite default + footer toggle).
- **Funder-trust & map patterns:** Frontier-inspired Governance FAQ (`<details>`), audience-split Get Involved pathways, honest `[Waiting on SR&C]` placeholders, and an original topographic-contour navy map teaser + Leaflet/OSM map with an accessible table twin.
- **Dignity & consent discipline:** Adult-led heroes on every page (never children as hero), HTML-only `<!-- consent pending -->` comments on identifiable-person photos, Before/During/After home repair triptych shown strictly together, and EXIF/privacy commitments throughout.

---

## 5. Screenshots Verified (`_shots/`)

Every page was rendered at both `1280px` desktop and `390px` mobile with headless Chrome (verified `0px` horizontal overflow across all 9 pages on both viewports) and inspected visually. Saved captures live in `_shots/`.

---

## 6. Known Gaps & Items Waiting on SR&C

- **Photo consent records:** All photos containing identifiable adults or students carry `<!-- consent pending -->` HTML comments and require per-person (or guardian/school) release confirmation in SR&C's consent system before public launch.
- **Donor branding clearance:** Several rainwater tank photos show an LDS Church donor label on the tank; confirm with SR&C whether to credit or crop.
- **Missing facts marked `[Waiting on SR&C]`:**
  - Program vs. operations financial split, annual budget, audited statements, and USD unit costs (1 WASH station, 1 school year).
  - Board & committee roster, named local leaders, named public inquiry contact, and safeguarding officer.
  - Exact US/Australian tax-deductibility & donation transfer instructions.
  - Province/community breakdown for live Impact Map pins (currently 5 clearly labelled illustrative demo pins).
  - Homes repaired count, Humanitarian Assistance photos, and Café / Farming pilot start dates, sites, and staff counts.
- **Static mockup limitations:** Inquiry form submission displays an interactive client-side confirmation (`#SRC-00073`) without sending an email or writing to a database. Barba.js requires HTTP (`python3 -m http.server`) for zero-reload SPA transitions; opening directly over `file://` uses a clean navy curtain fade before standard navigation.
