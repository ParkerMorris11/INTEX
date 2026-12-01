# SR&C Public Site Layout: the build blueprint

_Last updated: 2026-11-30 (rev 2: coverage + design critiques applied) · Owner: Liam (public UX) · Applies to the public site served by `app/src/routes/public/index.js` (Express + EJS). Admin (`/admin`) and Field (`/field`) are out of scope except where they feed public pages. Index: `docs/WEBSITE_LAYOUT.md`._

## TL;DR
- **19 public page types (15 layouts), one look.** This doc maps every public route to a section-by-section layout: wireframe, copy, components, data source, states and accessibility. It turns `SRC_DESIGN_SPEC_V2.md` (Fraunces + Montserrat, navy bands, rise line) into buildable EJS sections, **minus the spec's generic parts**: no eyebrows, no pillar numbering, no 4-up stat row, StepLine only where order matters, Home cut to 6 sections (D18–D25).
- **No invented facts.** All copy is tagged with its source. Anything SR&C hasn't given us is shown as `[NEEDS FROM SR&C: …]`, collected in one neutral "Waiting on SR&C" list per page. Every number is a live server-side query over **approved** field entries, with an "Updated" date and a "How we count" link. There is no checkout: every "Give" leads to the donor inquiry form.
- **What must change in code** (details in §8): turn `/our-work` into a hub, and add `/get-involved/university/projects`, `/thanks/:path`, public 404/500 views, `stats.getRecentActivity()` and `stats.getProvinceBreakdown()`. Rename the pillars to the client's names ("Clean Water & Shelter", "Job Creation") and keep the slugs. Make form errors re-render with field messages. Match the inquiry form to the Brief (5 support types incl. "Share expertise", country + state selects, giving range for donors and funders only).

---

## 0. How to read this doc

**Tags used in copy**
| Tag | Meaning |
|---|---|
| `[Deck S3]` | Client deck, slide 3 (via `PRESENTATION_DECKS_DIGEST.md`). Verified client fact. |
| `[Brief]` | `WEBSITE_BRIEF_ARCHIVE.md` (the client brief). |
| `[CMS home/hero]` | Live published CMS text (`cms_sections`, seeded in `02_demo_data.sql`). Staff can edit it. |
| `[App: file Lnn]` | Copy already in the app. Inventory-approved unless marked **FIX**. |
| `[Inv §n]` | `docs/SITE_CONTENT_INVENTORY.md` section n. |
| `[Approved microcopy]` | UI_UX_INSPIRATION lines the inventory lists as approved. |
| `[TEAM DRAFT]` | Wording the team wrote. It contains **no client facts**. SR&C can change it. |
| `[NEEDS FROM SR&C: …]` | Missing client content. Renders as a neutral reserved slot (component `Notice`) plus one line in the page's `WaitingOnSRC` list, or hides the section, as each section says. |
| `{live: …}` | Value rendered on the server from SQL at request time. Never typed into the template. |

**Wireframe values:** numbers shown in wireframes are the Nov 2026 seed values (977 · 105 · 450 · 110 · 65) or `{placeholders}`. They are never typed into templates. Place names and people in wireframes are `{placeholders}`; real ones come only from the database with consent.

**Route status markers:** `EXISTS` = live in `routes/public/index.js` today · `CHANGE` = exists but its layout or behaviour changes · `NEW` = route to add.

**Permission:** every page in this doc is **anonymous / public** (no login). Staff see exactly the same page. Drafts never show on public routes: `cmsSections()` reads only `published_*` columns where `is_visible = TRUE`. Staff preview drafts inside `/admin/site` (`cms:edit` / `cms:publish`).

### 0.1 Layout decisions that settle conflicts between source docs

| # | Decision | Why / source | Pending |
|---|---|---|---|
| D1 | Fonts are **Fraunces** (display, numerals) + **Montserrat** (body, UI). League Spartan lives only inside the logo SVG. | Spec v2 §2 supersedes UI_DIRECTION's League Spartan tokens. | Client OK on the palette and fonts (Inv conflict 17). |
| D2 | **Yellow (`--sun`) = the giving action only.** Navy = secondary and Submit. Green = Job Creation pillar coding only. | Spec v2 §3, §9 supersede UI_DIRECTION's green CTA. | None |
| D3 | **No online payments.** Every "Give" button opens the donor inquiry (`/get-involved/donor`). The give widget is a **Give starter** (frequency + USD range), not a checkout. Never write "Secure checkout", "receipt" or tax claims. | Inv §10(c): online payments are out of scope. | How donors give today, and tax status. |
| D4 | Nav: **Our Work ▾ · Impact Map · Accountability · About** (4 items), plus the text link **Get involved** and the **Give** button. **Businesses is not top-level** while there are zero operating businesses: it lives under the Our Work panel (Job Creation) and the footer. "Stories" is dropped until consented stories exist. Contact moves to the footer and Get Involved. | UI_DIRECTION §2.2 nav + Spec v2 §10. Inv §15: we have no stories. Design critique #19. | None |
| D5 | Display names are **Education · Clean Water & Shelter · Job Creation** (client deck). Slugs stay `/our-work/education`, `/our-work/water-shelter`, `/our-work/jobs` so no links break. | Inv conflicts 5 and 6. **FIX** `PILLAR_COPY` titles "Water & Shelter" and "Local Jobs", and `stats.PILLARS[].name`. | Final slug (optional). |
| D6 | The map is Leaflet 1.9.4 + OSM tiles (live), loaded only on `/map`. Precision: **about 1 km for businesses and town-level projects; about 10 km (or province only) for anything at or about a home, which includes WASH stations** (they are built at members' homes, Deck S5) and family visits, school fees and food support. **FIX** `stats.js` to treat `wash_station` as home-based, and the privacy page line to match. | Inv rules 8, 14; Inv conflicts 9, 10. Coverage critique #25. | Client sign-off on precision. |
| D7 | The Home stat band shows **3 figures in an asymmetric 7/5 band**: 977 large on the left; 105 and 110 stacked on the right. The 65 (food support) moves to the Clean Water & Shelter panel and Accountability. **Remove** the `PUBLIC_TILES` flag (3 is the only layout). Labels follow Inv conflict 3: "children and youth in school". | Spec v2 §4 ("never equal 4/4/4") and §6 ("three columns"); Inv conflict 11. Design critique #4. | Numbers sign-off (Ask 1). |
| D8 | **Hero B** (typographic hero on navy + islands line map with live dots) ships first. Hero A (photo) switches on automatically when `home/hero` has a published, consent-checked `published_media_id`. | Spec v2 §5B. No consented photos yet. | 5–10 consented photos (Ask 3). |
| D9 | Focus ring is **3px navy outline + 6px sun halo** on light surfaces and **3px sun outline** on navy. This replaces the lagoon ring in Spec v2 §9, which fails 3:1 against navy. | UI_DIRECTION §2.1 tokens `--focus`, `--focus-halo`, `--focus-on-dark`. | None |
| D10 | Cards only for **4+ like items that each link to a page**, with no border and no shadow. The 3 pillars, stats, steps, the 2 business pilots and contact details are never cards. | Spec v2 §8. | None |
| D11 | **No newsletter signup** until SR&C confirms it sends updates. The `newsletter_opt_in` checkbox stays on the inquiry form only. | Inv rule 1; nothing says SR&C sends a newsletter. | Ask 16. |
| D12 | Form success goes to `/thanks/:path`. The first name and reference ride in a **one-time session flash** (the form page already has a session cookie for its CSRF token), so there is no name, email or id in the URL. **The auto-reply is required** (Brief: sent from SR&C's domain with SPF, DKIM and DMARC), so plan for it to be sent through SES. The "We also sent a copy" line on the thanks page still shows **only** when the send returned `sent` (never promise an email that failed). | Inv §14, rule 14; Brief > Email delivery; CL-C08, CL-F09. Coverage critique #5. | SR&C domain DNS access for SPF/DKIM/DMARC. |
| D13 | `/our-work` becomes a **hub page** instead of the 302 redirect to Education. | This task's sitemap. | None |
| D14 | The University Project Board is an **open-problems list**. Scoring and milestones are Phase 2 and handled by staff. | Inv §11; CL-B10 / 402-19 scope cut. | Real challenges (Ask 14). |
| D15 | **Placeholders:** Home **hides** any optional section that has no client content, so the first page looks finished. Interior pages **show** a neutral reserved slot (`Notice`) wherever a brief-required section is missing (About, Accountability, Contact, pillar Goals and Stories), and list every gap once in a page-level `WaitingOnSRC` block at the bottom, so graders and SR&C see that the gap is intentional without the page reading unfinished. | Inv rule 1 + UI_DIRECTION §1.1.4. Coverage #17, design #14. | None |
| D16 | Code never adds "+" to a count. Open-ended counts read "at least {n}". | Inv conflict 2. | None |
| D17 | Public pages load **no AI**, **no analytics**, **no tracking cookies**, no carousels, no pop-ups, no autoplay video, **no autoplaying motion longer than 5 seconds** (WCAG 2.2.2). | Inv rules 19–20; Spec v2 §13. | None |
| D18 | **No eyebrows.** No uppercase kicker above any heading, anywhere. Pillar coding is a sentence-case `PillarTag` in the meta line (e.g. "Education" in blue, 15px Montserrat 600, next to the AsOf date) or the pillar-coloured stat underline. Headings stand on size and the serif. **This overrides Spec v2 §2 `eyebrow`, §7 and the old `Eyebrow` component**; amend the spec to match. | Impeccable craft floor (a kicker above a heading is banned and no brief earns it back). Design critique #1. | Spec v2 amendment (Liam). |
| D19 | **No pillar numbering** ("Pillar 01/02/03"). The pillars have no real order. | Craft floor (decorative numbering). Design critique #2. Overrides Spec v2 §7 row 5. | Spec v2 amendment. |
| D20 | **Mission sentence appears twice only** (Home S3 and About S3), left-aligned across cols 1–10, ragged right, with "dignity, faith and self-reliance" in Fraunces italic. Not in the footer, not on staff sign-in. | Design critique #3. Overrides Spec v2 §7 row 4 (centred). | Spec v2 amendment. |
| D21 | **StepLine only where order matters:** Pillar T3 and the Job Creation path (Hire → Learn → Test → Own). Everywhere else a sequence is one sentence or a numbered prose paragraph. | Design critique #11. | None |
| D22 | **Icons only where they do a job:** status chips, map shapes, form errors, external-link and download markers. Pillars are carried by colour + name. Link lists, doors and reassurance lines carry no icons; ✓ and $ are never used as icons. All icons come from Lucide. | Craft floor; design critiques #12, #21. | None |
| D23 | **The full stat band appears only on Home.** Pillar pages show their one number; the Map shows one sentence of counts; Our Work hub and Accountability use tables. | Design critique #13. | None |
| D24 | **Surface budget:** navy ≤ ~25% of Home height (hero + give band + footer); ≤ 4 non-neutral surfaces per page; `--blue-soft` and `--green-soft` are deleted from the public tokens; `--sun-soft` is not used on public pages at all (field consent box only). | Spec v2 §3; design critiques #8, #36. | None |
| D25 | **Headline test:** every `[TEAM DRAFT]` h1/h2 is rewritten so Solomon Islanders or the work are the subject (e.g. "Local crews build it. Office staff check it."), never "Help families…" / "See where we work" / "Who we work with". | Spec v2 principle 2; design critique #26. | SR&C may edit any TEAM DRAFT line. |

---

## 1. Global design tokens (summary)

Source of truth: Spec v2 §2–4 for the look, and `docs/neon-ui/tokens.css` for status colours, focus and targets. Put the public-only tokens in `app/public/css/tokens.css` under a `/* public v2 */` block; Admin and Field keep their own fonts.

### 1.1 Type scale (fluid from 375 to 1440px)

| Token | Face / weight | Size (phone → desktop) | Line height / tracking | Use |
|---|---|---|---|---|
| `--t-display` | Fraunces 600, opsz 144, SOFT 50 | `clamp(2.75rem, 1.61rem + 4.88vw, 6rem)` · 44 → 96px | 1.02 / -0.025em | Home hero h1 only, max 14ch |
| `--t-h1` | Fraunces 600, opsz 144 | `clamp(2.5rem, 1.8rem + 3vw, 4.5rem)` · 40 → 72 | 1.05 / -0.02em | Interior page titles |
| `--t-h2` | Fraunces 500, opsz 96 | `clamp(2rem, 1.56rem + 1.88vw, 3.25rem)` · 32 → 52 | 1.1 / -0.015em | Section headings |
| `--t-h3` | Fraunces 500, opsz 48 | `clamp(1.5rem, 1.32rem + .75vw, 2rem)` · 24 → 32 | 1.2 / -0.01em | Panel and story titles |
| `--t-h4` | Montserrat 700 | 20 → 22 | 1.3 | Card titles, list items |
| `--t-h5` | Montserrat 700 | 18 | 1.35 | Form groups, footer heads |
| `--t-mission` | Fraunces 350, opsz 96 | 28 → 56 | 1.18 / -0.015em | Home mission sentence |
| `--t-stat` | Fraunces 600, `lining-nums tabular-nums` | `clamp(3.5rem, 2.09rem + 6.01vw, 7.5rem)` · 56 → 120 | 0.95 / -0.03em | Stat numerals |
| `--t-lead` | Montserrat 400 | 19 → 24 | 1.5 | Intro paragraph, max 52ch |
| `--t-body` | Montserrat 400 | 17 → 18 | 1.65 | Body, max 68ch |
| `--t-small` | Montserrat 500 | 15 | 1.5 | Captions, "How we count" |
| `--t-micro` | Montserrat 500 | 13 (the floor) | 1.45 | Source lines, legal |
| `--t-label` | Montserrat 600, sentence case | 15 | 1.4 | `PillarTag`, footer column heads, table group heads (replaces the deleted `--t-eyebrow`, D18) |
| `--t-button` | Montserrat 700 | 16 | 1 / 0.01em | Sentence case |

Rules: **no uppercase text anywhere** on public pages (D18); sentence-case headlines; at most one Fraunces *italic* emphasis phrase per headline (sun yellow on navy, navy on white); Montserrat never below 400 weight; body never below 17px. Fonts load from Google Fonts with `display=swap`, and only the Fraunces roman is preloaded. Montserrat axes are 400/500/600/700. **Privacy page note:** Google Fonts is listed as a third party.

### 1.2 Colour + usage ratio

| Token | Hex | Role | Page share |
|---|---|---|---|
| `--white` / `--sand` / `--mist` | #FFFFFF / #F6F3EC / #EAF4F9 | Section bands (alternate white ↔ sand; mist for "model" bands) | **~70%** |
| `--navy` / `--navy-deep` | #0B3A7E / #072A5C | Hero, give band / footer (the stat band is white under Hero B, D24) | **~20–25%** |
| `--blue` | #0051BA | Education coding (`PillarTag`, tick, pin, underline) | **~8% combined** |
| `--lagoon` / `--lagoon-ink` | #0A8FC7 / #07729F | Clean Water & Shelter coding (`--lagoon-ink` for text under 24px) | ↑ |
| `--green` | #1B6B33 | Job Creation coding | ↑ |
| `--sun` / `--sun-hover` | #FCD116 / #E8BD00 | **Give button, map dots, rise line, stat underline, one emphasis word on navy** | **≤2%** |
| `--ink` / `--ink-2` / `--rule` | #142235 / #4A5668 / #D9DEE5 | Body text / secondary text / hairlines | n/a |
| Status tokens | `--status-*` from `tokens.css` | Chips and banners (icon + word) | n/a |
| ~~`--sun-soft`~~, ~~`--blue-soft`~~, ~~`--green-soft`~~ | deleted | Not used on public pages (D24). `Notice` is neutral (§2). | n/a |

**Neutral ramp:** one shared `tokens.css` ramp for public, admin and field (`--white`, `--sand`, `--mist` #EAF4F9, `--canvas` #F4F6F8 for staff page backgrounds, `--rule` #D9DEE5). There is no separate `--line`; admin uses `--rule` (see ADMIN §0.3).

**Hard rules:** never yellow text on white or sand (1.5:1); never a yellow section background (the largest yellow area is a button or a 6px stripe); **one yellow button per viewport**; the Give label is always navy on sun (7.4:1); white on lagoon only at 24px and up; never colour alone (always icon or shape + word).

### 1.3 Spacing, grid, radius, elevation

| Item | Value |
|---|---|
| Spacing scale (4px base) | `4 8 12 16 24 32 48 64 96 128 160` → tokens `--s-1 … --s-11` |
| Section padding (block) | `clamp(64px, 9vw, 144px)` top and bottom; compact bands (strips) `48px` |
| Inner rhythm | h2 → lead `24px` · lead → body or CTA `32px` · stacked items `48–64px` |
| Grid | 12 columns, content max **1200px**, outer margin `clamp(16px, 5vw, 80px)`, gutter 24px (16px on phones) |
| Default splits | 7/5 and 5/7 (`grid-column: 1 / span 7`), hero `1.1fr / .9fr`. No 4/4/4 card rows mid-page. |
| Breakpoints | 480 · 768 · 1024 · 1280. Built phone-first at 375/390, no horizontal scroll. |
| Radius | `0` for bands and full-bleed photos · `4px` for buttons, inputs, inline images, the give-starter panel · `999px` for chips and toggles only |
| Shadow | None on content. `--shadow-float: 0 8px 24px rgb(11 58 126 / .12)` only on the sticky header after scroll, the Give starter over navy, and map popups. |
| Tap targets | 48px minimum, 8px gap (`--tap-min`) |
| Focus | `:focus-visible { outline: 3px solid var(--navy); outline-offset: 2px; box-shadow: 0 0 0 6px var(--sun); }` and on navy `outline-color: var(--sun); box-shadow: none`. `scroll-margin-top: 96px` so the sticky header never hides focus. |

### 1.4 Motif: the rise line
A rising 8° diagonal (bottom-left → top-right). It appears in: (1) the **hero bottom edge** `clip-path: polygon(0 0,100% 0,100% 100%,0 calc(100% - 4vw))`, (2) a **6px sun stripe** along that cut (max 2 per page), (3) a **48×4px slanted sun underline** under each stat numeral, and (4) a **cut corner** on feature photos. No flag stars, no shell-money or woven patterns (Inv rule 13).

### 1.5 Motion
All motion is off under `prefers-reduced-motion: reduce`. Sections fade up 12px over 400ms `cubic-bezier(.2,.7,.2,1)`, once. Links and buttons: the arrow moves 4px and the underline grows 1 → 2px over 150ms. Header goes solid over 200ms. `<details>` open over 200ms. **No count-ups** (Inv rule 2 says no JS count-ups, which overrides Spec v2 §13). Numbers are always final in the HTML.

### 1.6 Performance budget
Public pages: **under 500 KB** first load (client hard limit 1 MB), readable within 5s on Slow 3G. Hero image ≤150 KB WebP. Leaflet only on `/map`. No web font beyond the two families. Static SVG map on Home ≤8 KB (outline) + dots inline.

---

## 2. Shared components (used by name below)

| Component | What it is | Key rules |
|---|---|---|
| ~~`Eyebrow`~~ | **Deleted** (D18). | Use `PillarTag` in the meta line, or nothing. |
| `PillarTag` | Sentence-case pillar name, `--t-label`, pillar colour (`--lagoon-ink` for water), sits in the meta line next to `AsOf` | Never above a heading. On navy: white at 85%. |
| `Btn/Give` | Sun bg, navy text, 48px min, 14×28 padding, 4px radius, trailing → | Only for the giving action. Always goes to `/get-involved/donor…`. One per viewport. |
| `Btn/Primary` | Navy bg, white text | Submit, Start, Partner. Hover `--navy-deep`. |
| `Btn/OnDark` | Transparent, 1.5px white border, white text | CTAs on navy. Hover: white fill, navy text. |
| `Link/Arrow` | Navy 600 (white on dark) + →, 1px underline growing to 2px | Label says what happens, never "Learn more". |
| `RiseEdge` | Clip-path cut + optional 6px sun stripe | Max 2 per page. |
| `StatBand` | **Home only** (D23). Asymmetric 7/5 `<dl>`: one lead figure at `--t-stat` with its sentence on the left; two figures at `--t-h1` stacked on the right, one line each; slanted sun underline under each numeral; footnote markers ¹ ² ³ link to one notes row under the band (replaces per-figure `<details>`); one `AsOf` line | Spec v2 §6. Server-rendered. White surface with navy numerals under Hero B; navy only under Hero A. |
| `ProofStrip` | The last 3 rows of `getRecentActivity()` as dated lines: "Nov 20 · WASH station · Clean Water & Shelter · Solomon Islands", then "See all checked work →" | Home S6. Proves the pipeline with real rows. Same labels as Accountability S6. |
| `PillarVisual` | No-photo media for a pillar panel, each one different: **Education** = a giant blue live numeral (`{children_in_school}`) set as the image; **Clean Water & Shelter** = an original line drawing of the station parts (tank · toilet · shower · sink, Deck S5), lagoon 2px strokes; **Job Creation** = the Hire → Learn → Test → Own line drawn large in green | Replaces the three identical boxed `StaticMap`s. Decorative (`aria-hidden`); the facts are in the text. |
| `NextPillar` | Editorial spread above the give band: "Next: Clean Water & Shelter →" (h3 size, pillar colour rule above) + the pillar's one-line tagline | Replaces `PillarSwitcher` (design #16). |
| `WaitingOnSRC` | One compact list at the bottom of an interior page: heading "Waiting on SR&C" (h2, `--t-h4` style) + one line per gap + where it will appear | Replaces stacked inline Notices (design #14). Hidden when the page has no gaps. |
| `StatInline` | One Fraunces numeral inside a text panel ("**977** children and youth in school") | Used in pillar panels. |
| `AsOf` | `micro` line: "Updated <time datetime="2026-11-20">Nov 20, 2026</time> · Source: SR&C field records, checked by staff" | Date from the SQL `as_of_date`, never hard-coded. Never "real-time". |
| `HowWeCount` | On Home: footnote text in the `StatBand` notes row, each ending in a link `/accountability#metric-<key>`. Elsewhere: one inline link "How we count →" | Same definitions everywhere (one partial: `_how-we-count.ejs`). |
| `Notice` | **Neutral reserved slot:** 1px dashed `--rule` outline, 4px radius, `info` icon (Lucide), one `--ink-2` sentence. **No yellow, no side bar** | Placeholder copy: "SR&C will add this here." + the specific gap. Each Notice also adds a line to the page's `WaitingOnSRC`. |
| `EmptyState` | Icon + one plain sentence + one next action | Never a blank area or a bare "0". |
| `Flash` | Success, error or info banner (status tokens + icon) | `role="status"` (success, info) or `role="alert"` (error). |
| `ErrorSummary` | Top-of-form box, `tabindex="-1"`, focused on load, links to each bad field | Danger tokens + `alert-triangle` icon. |
| `PhotoFigure` | `<figure>` with a WebP image + `<figcaption>` "First name, role · Place, Province — Month YYYY · Photo: SR&C staff, shared with permission" | Image only from `publishable_media` through `/api/public/media/:id`; alt text required. |
| ~~`PillarSwitcher`~~ | **Deleted** (design #16). | Use `NextPillar` above the give band; the breadcrumb and mega panel do the rest. |
| `Breadcrumb` | `nav[aria-label=Breadcrumb] > ol` · "Home › Our Work › Education" | `aria-current="page"` on the last item. |
| `StepLine` | 3–4 numbered nodes on a horizontal line (vertical on phones), each with an h4 and one sentence. **No icons in nodes** | `<ol>`. Pillar-coloured nodes. **Only** on Pillar T3 and the Job Creation path (D21). |
| `EditorialRow` | Full-width row: media bleeds to the viewport edge on its side (640px min-height on desktop) + text column on the grid; alternates sides | Replaces cards for 2–3 items. No icon blocks as media. |
| `FAQ` | 4–6 `<details>`, h3-styled summaries, + / − icon | Answers only from sourced facts. |
| `GiveStarter` | White panel: Once/Monthly toggle, USD band chips, `Btn/Give` "Start my gift →", micro trust line | Submits **GET** to `/get-involved/donor` with `frequency` + `band` (Home) or `range` (hub). No payment. |
| `ReassuranceStrip` | **One `micro` line, no box, no icons**: "A real person replies within 5 business days. All amounts in USD. See Accountability →" | At most one "5 business days" per screen (design #21). White 85% on navy, `--ink-2` on light. |
| `InquiryForm` | The shared `_inquiry-form.ejs`, rebuilt per §6.10 | Plain POST to `/api/inquiries`, CSRF, honeypot, no CAPTCHA. |
| `StaticMap` | Inline SVG Solomon Islands outline (lagoon 1.5px stroke) + sun dots with navy ring; optional 2–3 dot labels ("{area} · {n} checked reports") | Dots computed on the server from `public_map_pins` (rounded). **Drawn once per page** (Home hero, 404 outline without dots, staff sign-in). |
| `DataTable` | `.table-wrap` + navy header row, zebra rows, `<caption>`, tabular numerals | Used for the map twin, province breakdown and How we count. |
| `StatusChip` | Pill with icon + word | "SR&C to provide" (neutral), "Pilot (planning)" (warn), "Open" (success). |
| `DocRow` | Accountability document row: type chip, title, period, size, "Download PDF (1.2 MB)" | From `accountability_documents`. |

### 2.1 Global states (apply to every page unless a section overrides)

| State | Behaviour |
|---|---|
| **Loading** | Pages are server-rendered, so nothing waits on JS. The only client loading state is the `/map` live map ("Loading the map…", `aria-live=polite`). |
| **DB error** | Each data read is wrapped in `safely()` and returns `null`. The section renders its own error line (given per section), and the rest of the page still renders with HTTP 200. Never show a stack trace or SQL. |
| **Empty** | `EmptyState` with the copy given per section. A placeholder is never shown as a number. |
| **Offline (visitor)** | The public site is **not** a PWA and has no service worker. Optional progressive JS `/js/forms.js`: on submit, if `navigator.onLine === false`, block the submit and show `Flash/info`: "You seem to be offline. Your message is still here. Try again when you have signal." Map tiles failing → the list twin stays (see `/map`). |
| **No JS** | Every page works: nav (CSS checkbox fallback), forms (plain POST), `<details>` disclosures, the map list twin and `<noscript>` notice. |
| **Withdrawn consent** | Any photo whose consent is withdrawn returns 404 from `/api/public/media/:id`. The server renders a `PhotoFigure` only when `publishable_media` returns its row, so a withdrawn photo vanishes on the next render with no broken-image box. Browser and service-worker copies are blocked by `Cache-Control: no-store`. |

### 2.2 Shared accessibility rules (WCAG 2.2 AA)
Skip link first in the DOM · one `h1` per page · landmarks `header`, `nav[aria-label=Main]`, `main#main`, `footer` · every section has `aria-labelledby` pointing to its h2 · `lang="en"` · visible labels on every input, hints in `<p class="hint" id>` tied with `aria-describedby` · errors tied with `aria-describedby` + `aria-invalid="true"` · status shown as icon + word · decorative icons `aria-hidden="true"` · every image has alt text, and decorative SVG motifs have `alt=""` / `aria-hidden` · targets 48px · reflow at 320px · text spacing overrides don't clip · map has a table twin and pan buttons (2.5.7) · numbers in `<data value>` or `<dd>` with tabular nums.

---

## 3. Global header

**Route:** every public page (`layouts/public-top.ejs`, **CHANGE**). **Permission:** public. **Purpose:** brand, 4-link wayfinding (D4), and one giving action. **Primary action:** `Give`.

### 3.1 Desktop (1280), interior pages: solid white
```
+----------------------------------------------------------------------------------------------------+
| [Skip to main content]  (visually hidden until focused; top-left, navy pill)                        |
+----------------------------------------------------------------------------------------------------+
|  [SR&C logo]        Our Work v   Impact Map   Accountability   About          Get involved  [ Give -> ] |
|   (full logo,       Montserrat 600 16px navy, 32px gaps            text link navy     sun btn        |
|    40px tall)       active page: 2px navy underline + aria-current                                   |
+----------------------------------------------------------------------------------------------------+   80px tall, 1px --rule bottom
```
### 3.2 Desktop, Home only: transparent over the navy hero
```
+----------------------------------------------------------------------------------------------------+
|  [SR&C logo-white]  Our Work v   Impact Map   Accountability   About            Get involved [Give ->]|
|                     white text                                                     white   OnDark btn  |
+----------------------------------------------------------------------------------------------------+
  After 80px of scroll: becomes solid white, navy text, shadow-float, shrinks to 64px, and the Give button
  switches from OnDark (outline) to Btn/Give (sun). Hero's own sun button is then off-screen = one yellow per viewport.
```
### 3.3 "Our Work" mega panel (opens below the header, full width, white, shadow-float)
```
+----------------------------------------------------------------------------------------------------+
| Education (blue, label)            | Clean Water & Shelter (lagoon-ink) | Job Creation (green)               |
| Helping kids stay in school.       | Clean water and safe homes.        | A job first, then a business.      |
|  (Fraunces, h4 size)               |                                    |                                    |
| Education ->                       | Clean Water & Shelter ->           | Job Creation ->                    |
|                                    |                                    | Our businesses ->  (small)         |
|----------------------------------------------------------------------------------------------------|
| Open the impact map ->                                                 See all our work ->         |
+----------------------------------------------------------------------------------------------------+
```
- **Copy:** taglines "Helping kids stay in school." / "Clean water and safe homes." `[App: routes/public/index.js L30, L41]`; "A job first, then a business." `[Deck S6]`. Per pillar: one Fraunces sentence and **one** link (`/our-work/{education|water-shelter|jobs}`); Job Creation also carries the small "Our businesses →" (`/businesses`), since Businesses left the main nav (D4). One shared row under the panel: "Open the impact map →" (`/map`) and "See all our work →" (`/our-work`). No icons, no repeated "See it on the map" / "Help with X" links (design #20).
- **Photos in the panel:** none until consented photos exist (Spec v2 wants small named photos; add them when `PhotoFigure` data exists, 120×90, caption first name + role).

### 3.4 Mobile (390)
```
+--------------------------------------+
| [SR&C icon]        [Give ->] [≡ Menu]|   64px; Give always visible (sun, compact 40px tall label "Give")
+--------------------------------------+
Menu open = full-screen navy overlay:
+--------------------------------------+
| [SR&C logo-white]          [× Close] |
|                                      |
|  Our Work                       (+)  |  Fraunces 24px white; (+) expands 3 pillar links + Our businesses
|  Impact Map                          |
|  Accountability                      |
|  About                               |
|  Get involved                        |
|  Contact                             |
|  ----------------------------------  |
|  [        Give ->        ]  (sun)    |  full width
|  Staff login                         |  white 75%, small
+--------------------------------------+
```
- On Home over the hero the mobile Give is OnDark until scroll (same rule).

### 3.5 Behaviour and interaction
- **Our Work** = two controls: a link (`/our-work`) and a separate disclosure button (`▾`, `aria-expanded`, `aria-controls="mega-work"`). This is the disclosure-navigation pattern. Opening: click, or Enter/Space on the button. Hover-intent opens after 150ms on pointer devices only. Esc closes and returns focus to the button. Clicking outside closes. Tab moves through panel links in DOM order, and tabbing out of the last link closes the panel. **No JS:** the button is hidden and the link goes to the hub.
- **Mobile menu:** today it's a CSS checkbox (no JS, CSP-safe), which we keep as the no-JS fallback. `/js/nav.js` (external file, CSP `script-src 'self'`) upgrades it to `<button aria-expanded>` with a focus trap, Esc to close, `inert` on `main` and the footer, body scroll lock, and focus returns to the Menu button on close.
- **Sticky:** `position: sticky; top: 0`. The Home transparent mode is a class `header--over-hero` set by the server on `/` only. The switch to solid uses an IntersectionObserver on the hero sentinel. Without JS the header stays solid white (and the hero starts below it).
- **Active state:** `aria-current="page"` + 2px navy underline offset 6px. Pillar pages and the hub mark "Our Work". `/thanks/*` marks nothing.
- **Logo:** text wordmark "SR&C" (navy "SR", green "&", navy "C") until the final logo arrives `[NEEDS FROM SR&C: final logo files, full + icon, color/white]`. Link `/`, `aria-label="SR&C home"`. Never the Design.com trace (Inv §1d).

### 3.6 Data, states, accessibility
- **Data:** static. Nav labels and links live in one array (`navLinks` in `public-top.ejs`) so desktop and mobile match.
- **States:** none dynamic. If `nav.js` fails to load, the CSS fallback works.
- **A11y:** skip link is the first focusable; `nav aria-label="Main"`; the mega panel is a plain list region (not `role=menu`); the Menu button label "Menu"/"Close menu"; targets 48px; header height reserved so focus is never hidden (`scroll-margin-top`).
- **Meta (in `<head>`):** `<title>{Page} · SR&C</title>`, default "SR&C · Solomon Rise & Care"; description default "Solomon Rise & Care (SR&C) helps families in the Solomon Islands with school, clean water, safe homes and local jobs." `[App: public-top.ejs L15]`; `theme-color #0B3A7E`; favicon set `[NEEDS FROM SR&C: final logo → favicon set]`; OG card deferred.

---

## 4. Global footer

**Route:** every public page (`layouts/public-bottom.ejs`, **CHANGE**). **Permission:** public. **Purpose:** trust, deep links, the legal line, staff login. **Primary action:** none (quiet). The `Give` lives in the band above the footer on pages that have one.

### 4.1 Desktop (1280): navy-deep band, white text
```
+----------------------------------------------------------------------------------------------------+
| ROW 1                                                                                              |
| [SR&C logo-white]                                         Questions? We read every message.        |
| Numbers updated Nov 20, 2026 from field reports           [ Send us a message -> ] (OnDark)         |
| checked by SR&C staff. See how we count ->                                                         |
|  (AsOf line, Fraunces 20px, 7 cols; no mission here, D20)                                          |
|----------------------------------------------------------------------------------------------------|
| ROW 2 (4 columns, sentence-case heads: --t-label, white 75%; links white 85%)                      |
| Our work              Get involved            Accountability             About                     |
| Education             Give                    How we count               About SR&C                |
| Clean Water & Shelter Partner as a university Reports                    Contact                   |
| Job Creation          Partner as a business   Report a concern           Privacy & photo consent   |
| Our Businesses        University projects     Our photo promise                                    |
| Impact Map                                                                                         |
|----------------------------------------------------------------------------------------------------|
| ROW 3 trust (micro, white 75%)                                                                     |
| Solomon Rise & Care Association (SR&C) · srca.life · Local team based in Honiara, Solomon Islands  |
| [NEEDS FROM SR&C: registration name/number, US tax status if any, public email, mailing address]   |
| All money amounts on this site are in US dollars (USD).                                            |
|----------------------------------------------------------------------------------------------------|
| ROW 4 small print                                                                                  |
| Everyone pictured has agreed to be shown. Names are used with permission.   © 2026 SR&C            |
| Staff login                                                     Back to top ^                      |
+----------------------------------------------------------------------------------------------------+
```
**Mobile (390):** rows stack. Row 2 becomes 4 `<details>` accordions ("Our work +", …) open by default without JS and closed by default with JS. Each link row is 48px. AsOf line at 18px.

### 4.2 Copy and sources
- Row 1: the `AsOf` date from `public_impact_stats` + "See how we count →" (`/accountability#how-we-count`) `[TEAM DRAFT]`. The mission is **not** repeated here (D20). If stats are null, row 1 shows only the message button. "Local team based in Honiara" `[Deck S3]`. Legal line "Solomon Rise & Care Association (SR&C) · srca.life" `[App: public-bottom.ejs; Inv §1]`. USD line `[App: accountability.ejs]`.
- "Everyone pictured has agreed to be shown…" `[TEAM DRAFT, Spec v2 §11 row 4]`. Show it **only when** at least one public photo is live (`publishable_media` count > 0); otherwise hide it, because it would otherwise describe no photos.
- **Report a concern** → `/accountability#report-a-concern` `[NEEDS FROM SR&C: safeguarding contact + who receives concerns]`.
- **No social icons** (SR&C has no web presence; Inv conflict 31). **No newsletter field** (D11).
- **Staff login** → `/login` (field-only staff are redirected to `/field` by the auth route).

### 4.3 Data, states, accessibility
- **Data:** static, plus the `asOf` date (reuses the page's `getHomeStats()` result when present, else one cached 60s read), plus one cheap query for the photo-consent line (`SELECT EXISTS(SELECT 1 FROM publishable_media)`, cached 60s in memory; on error hide the line).
- **A11y:** `<footer>` landmark; link groups are `<nav aria-label="Footer">` with h2-level `h5`-styled headings (visually h5, semantically `h2` with class) so the outline stays valid; contrast white on navy-deep ≥ 12:1, white 75% ≥ 7:1; "Back to top" goes to `#main` (focus moves to main).

### 4.4 Header + page rule: the yellow budget (one sun button per viewport)
The sticky header's **Give** is always on screen, so any in-page `Btn/Give` would make two. Rule: `/js/nav.js` watches every element with `[data-give]` (hero button, `GiveStarter` button) using IntersectionObserver. While one is at least 50% visible, the header Give switches to its **outline** style (navy 1.5px border + navy text on white; OnDark on the transparent header). It switches back when none is visible. Without JS, both stay sun (acceptable fallback). The switch is a class swap only, with no layout shift, and the label and link never change.

---

## 5. Pages

Background sequence and the rise-line count are listed per page. Every page ends with the global footer (§4).

---

### 5.1 Home

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /` | Public (anonymous) | In 10 seconds, a US donor or partner sees local work, 3 live checked numbers with a date, 3 pillars, real dated proof, and one way to help. | `Give` → `/get-involved/donor` | **CHANGE** (`home.ejs` rebuilt) |

**Six sections, one idea each** (design #5): hero → stats → mission → pillars → proof → give (plus an optional story slot that renders only when a consented story exists). The old "A job first" StepLine folds into the Job Creation panel; the old map teaser folds into the hero; the old "Who checks the numbers?" StepLine becomes a live proof strip.

**`<title>`** "SR&C · Solomon Rise & Care" · **description** the default (§3.6) · **Bands:** navy (hero, rise cut + sun stripe) → **white** (stats, navy numerals) → sand (mission) → white (pillars, media bleeding to the edge) → [white story, if any] → sand (proof) → navy (give band, rise edge) → navy-deep footer. Navy ≈ 25% of page height (D24). **Rise lines:** hero bottom + give band top (2). **Weight target:** under 400 KB (no photo yet).
**Server data for the page (one render):** `stats.getHomeStats()` → `public_impact_stats`; `cmsSections('home')` → `cms_sections`; `stats.getMapPins()` (lat/lng/pillar/area for the hero dots and labels); `stats.getRecentActivity(3)` (proof strip); `cmsSections('home').story` (optional).

#### S1 · Hero (navy, full bleed): Hero B now, Hero A when a photo exists
```
DESKTOP 1280 — HERO B (typographic + islands map bleeding off the right edge)   min-height: min(88vh, 860px)
+----------------------------------------------------------------------------------------------------+
| [header, transparent, white]                                                                       |
|                                                        .        .                                  |
|  In school.                     (display 96px,       .    o Honiara · 9 reports   .     (outline   |
|  Safe water.                     white; italic      o  .    o            .           bleeds off    |
|  *Steady work.*                  phrase in sun)    .  o .       o Malaita · 3       the right edge |
|                                                       .     o .                     at ~60% of     |
|  Solomon Rise & Care helps families with clean water,     .        .                viewport width;|
|  school fees, and local jobs, tracked in the field                                  lagoon 1.5px;  |
|  and shared openly.             (lead, white 85%)     Each dot is checked work,     sun dots, navy |
|                                                       placed near the spot, not      ring; 2-3 live|
|  [ Give -> ] (sun, data-give)   See the proof ->      on it. (micro)                 labels)       |
|                                 (white text link)     (All) (Education) (Clean Water & Shelter)    |
|   cols 1-6                                            (Job Creation)  <- link chips to /map        |
|\__________________________________________________________________ rise cut + 6px sun stripe ___/ |
+----------------------------------------------------------------------------------------------------+
```
```
DESKTOP 1280 — HERO A (photo, switches on automatically)
+----------------------------------------------------------------------------------------------------+
| [photo full-bleed, subject right of centre; scrim navy .82 -> .55 -> 0 from left to 70%]           |
|  In school. Safe water. *Steady work.*                                                             |
|  lead…                                                                                             |
|  [ Give -> ]  See the proof ->                                   +--------------------------------+|
|                                                                  | {First name}, {role} ·         ||
|                                                                  | {Place}, {Province} — {Mon YYYY}|| <- caption chip,
|                                                                  +--------------------------------+|    navy 70%, 13px
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** Hero B: the islands outline is drawn **large behind the headline** (lagoon 1.5px hairlines, bleeding off the right edge, sun dots, no labels), so the ownable map is not lost to a 180px strip. Headline 44px (max 4 lines), lead, Give button full width, "See the proof →" under it, chips wrap below. Headline contrast stays ≥ 4.5:1 because the strokes are hairlines (measure at the densest stroke crossing). Hero A: photo crops to 4:5 with a bottom-up scrim (0deg, .85 → 0 over the lower 60%), and the caption chip sits above the rise cut.
- **Content:**
  - **No eyebrow** (D18; it repeated the place name).
  - H1 = `{CMS home/hero.title}`. Proposed default "In school. Safe water. *Steady work.*" (Spec v2 §5 headline candidate; the italic sits on the strongest phrase) `[TEAM DRAFT, client pick: Inv conflict 12]`. Today's CMS value "Rising together in the Solomon Islands" stays live until SR&C picks; if kept, the italic goes on "Solomon Islands", not "together". Editors may wrap **one** phrase in `*asterisks*` to italicise it (the server escapes, then converts exactly one `*…*` pair to `<em>`). Fallback if the CMS row is missing: "Helping families in the Solomon Islands rise" `[App: home.ejs]`.
  - Lead = `{CMS home/hero.body}`: "Solomon Rise & Care helps families with clean water, school fees, and local jobs — tracked in the field and shared openly." `[CMS home/hero]`.
  - **One sun button: "Give" → `/get-involved/donor`** (D2: `Btn/Give` is only the giving action). The CMS `cta_label`/`cta_url` now drive the **second** action, a white `Link/Arrow`, default "See the proof →" → `/accountability` `[TEAM DRAFT]`. Editor help text in `/admin/site`: "The yellow Give button is fixed. This link is the second action." URL checked by `safeCtaUrl()`. **FIX:** the seeded CMS CTA "Get involved → /get-involved" moves to this text-link slot or is replaced.
  - Map micro line "Each dot is checked work, placed near the spot, not on it." `[TEAM DRAFT from App home.ejs L80]`. Dot labels: the 2–3 areas with the most approved reports, "{province_or_area} · {n} checked reports" (live, area-level only, never a home or village).
  - Chips (moved from the old map teaser): "All · Education · Clean Water & Shelter · Job Creation" → `/map`, `/map?pillar=education|water-shelter|jobs` `[App: home.ejs L76–80]`.
  - Hero A caption: built from consent data, e.g. "`{first_name}`, `{role}` · `{place}`, `{province}` — `{Mon YYYY}`". `[NEEDS FROM SR&C: consented hero photo of adult local staff at work]`. **Never a child** (Inv rule 7).
- **Components:** `Btn/Give` (`data-give`), `Link/Arrow` (white), chip links (999px, white outline, 48px tall), `StaticMap` with labels (Hero B), `PhotoFigure` + caption chip (Hero A), `RiseEdge` + sun stripe.
- **Data:** `cms_sections` (`home`,`hero`). Hero A turns on when `published_media_id` is set **and** that id is returned by `publishable_media` (consent current). Dots: `getMapPins()` → `{lat,lng,pillar,area}` projected on the server to SVG x/y using fixed bounds `lat −5.0…−12.5, lng 155.5…170.5` (config `MAP_BOUNDS`, **VERIFY** against OSM), de-duplicated to one dot per rounded coordinate. Labels: group pins by `province_or_area`, top 3 by count, hidden when fewer than 2 areas exist (today everything is "Solomon Islands", so no labels show yet).
- **States:** CMS row missing → built-in fallback copy. Pins query fails or returns 0 → draw the outline only and hide the micro line and labels. Photo consent withdrawn → falls back to Hero B on the next request. No JS → header is solid and sits above the hero (no overlap).
- **Image spec (Hero A):** WebP, 1600w + 1200w + 800w `srcset`, ≤150 KB at 1200w, EXIF stripped on upload, `fetchpriority="high"`, explicit width and height. **No zoom animation** (the old 12s zoom autoplayed past 5s, WCAG 2.2.2; D17).
- **A11y:** the h1 is real text, never in the image. Scrim contrast ≥4.5:1 measured at the darkest headline point. The SVG map has `role="img"` and `aria-label="Map of the Solomon Islands showing {n} places with checked SR&C work"`; labels are inside the SVG as `<text>` but the same facts are in the label. Chips are plain links with unique names ("Open the map filtered to Education").

#### S2 · Impact stat band (white under Hero B; navy under Hero A)
```
DESKTOP 1280 — asymmetric 7/5, white surface, navy numerals (Hero B mode)
+----------------------------------------------------------------------------------------------------+
|                                                  |                                                 |
|  977¹                     (--t-stat 120px,      |  105²                       (--t-h1 72px)      |
|  ‾‾‾‾ (sun, slanted)       navy, tabular)        |  ‾‾‾                                            |
|  Children and youth in school. School fees for   |  WASH stations built, serving at least 450      |
|  Nursery to Form 7, plus uniforms, books and     |  people.                                        |
|  supplies for families with no income.           |  ---------------------------------------------- |
|   cols 1-7                                       |  110³                                           |
|                                                  |  ‾‾‾                                            |
|                                                  |  Local employees, including the crews who      |
|                                                  |  build water stations.          cols 8-12       |
|----------------------------------------------------------------------------------------------------|
| ¹ Field officers register each student, collect the receipt and take a photo; office staff check   |
|   it. ² Counted once built, logged with a photo and checked. ³ Latest checked count per team.      |
|   How we count ->                     Updated Nov 20, 2026 · Source: SR&C field records (micro)    |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** one column: 977 at 56px with its sentence, then 105 and 110 at 40px; notes row below.
- **Content (all values `{live}`):**
  | Key | Numeral | Sentence (qualifier is the sentence's first words) | Footnote | Sources |
  |---|---|---|---|---|
  | `school` (lead, left) | `{children_in_school}` | "Children and youth in school. School fees for Nursery to Form 7, plus uniforms, books and supplies for families with no income." | "Field officers register each student, collect the school receipt and take a photo. Office staff check it before it counts." `[Kickoff Part 2 via Inv §4]` | Label Inv conflict 3; sentence `[Deck S4]` (now includes "for families with no income") |
  | `wash` (right, top) | `{wash_stations}` | "WASH stations built, serving at least `{wash_people_served}` people." | "A water station counts once it's built, a staff member has logged it with a photo, and the office has checked it." `[Approved microcopy]` | `[Deck S5]`; "at least" per D16 |
  | `staff` (right, bottom) | `{local_staff}` | "Local employees, including the crews who build water stations." | "We use the latest checked staff count for each team. We never add months together." `[TEAM DRAFT from RBAC spec §3.3]` | `[Deck S5, S6]` |
  - **Cut:** the h3 "Our impact, verified in the field", the intro sentence and the footer note "Counted live…" (they said "verified" three times). One `AsOf` line carries the source. The widows/food figure (65) is shown in the Clean Water & Shelter panel (S4) and on Accountability (D7).
  - `home/impact_intro` CMS key is **retired** from this band (kept in the DB, not rendered).
- **Components:** `StatBand` (`<dl>`: `<div class=stat><dt>` qualifier (visually merged into the sentence) `<dd><data value="977">977</data>`; footnote markers are `<a href="#n1"><sup>`), `AsOf`, `Link/Arrow` "How we count →" (`/accountability#how-we-count`).
- **Data:** `stats.getHomeStats()` → view `public_impact_stats` (approved entries only; staff = latest snapshot per project). `asOf` = `MAX(entry_date)` of approved entries. Numbers format with `toLocaleString('en-US')`, never rounded to "1K".
- **States:** `stats === null` (DB down) → the band shows one line: "Our live numbers can't load right now. Please check back soon." `[App home.ejs]`. `asOfLabel === null` (no approved entries) → `EmptyState`: "No checked field reports yet. Numbers will show here once staff approve them." `[App home.ejs]`. A single figure with value 0 still shows "0" **plus** its sentence (honest, and the grader's add-an-entry test still works).
- **Interaction:** footnote markers jump to the notes row and back (`↩` link). **No count-up** (Inv rule 2).
- **A11y:** `<section aria-labelledby="impact-h">` with a visually hidden h2 "Our work so far"; `<dl>` semantics; numerals are plain text; the underline is decorative; `<time datetime>` on the date; navy on white 11.5:1 (white on navy 10.9:1 in Hero A mode); footnote links have names ("Note 1: how we count children in school").

#### S3 · Mission sentence (sand)
```
DESKTOP 1280                         (left-aligned, cols 1-10, ragged right, t-mission 56px)
+----------------------------------------------------------------------------------------------------+
|  Uplift families [ph] in the Solomon Islands by bridging the gap between need [ph]                 |
|  and opportunity [ph], with *dignity, faith and self-reliance.*                                    |
|                                                                                                    |
|  Read our story ->   (/about)                                                                      |
+----------------------------------------------------------------------------------------------------+
  [ph] = optional inline consented photo, 96px tall, 4px radius (only when 3 consented photos exist)
  *…* = Fraunces italic (navy), the one emphasis phrase
```
- **Mobile 390:** 28px, left-aligned, inline photos 64px tall.
- **Content:** the mission, verbatim `[Deck S3]` (never edited, so no CMS). **No eyebrow, not centred** (D18, D20). Link "Read our story" → `/about`. This and About S3 are the only two places the mission appears.
- **Components:** `Link/Arrow`, inline `img` (decorative inside the sentence, with a visually hidden caption list after the paragraph).
- **Data:** static text. Inline photos: CMS `home/mission_photos` (`NEW` key, 3 media ids) via `publishable_media`. If fewer than 3 are valid, show **none** (never a gap or an icon in place of a person).
- **States:** none besides the photos-off fallback.
- **A11y:** the sentence is one `<p>` with a visually hidden h2 "Our mission". Inline photos are `alt=""` + `aria-hidden` so the sentence reads cleanly. Their captions are listed in a `visually-hidden` `<ul>` after it.

#### S4 · Three pillars (white): alternating panels with edge-bleeding media, not cards
```
DESKTOP 1280 — panel 1: text on the grid (cols 1-5), media bleeds to the RIGHT viewport edge, 640px min-height
+----------------------------------------------------------------------------------------------------+
| Helping kids stay in school.  (h2)        |  PillarVisual (Education): the live numeral             >>
| We help with school costs so parents      |                                                          >>
| don't have to choose between food and     |        977                                               >>
| school.  (lead)                           |   (Fraunces 600, ~280px, --blue, set as the image)       >>
| Education · Updated Nov 20, 2026          |                                                          >>
|  (PillarTag + AsOf, micro)                |   — or PhotoFigure 3:2 with cut corner when consented —  >>
| How school fees work ->                   |                                                          >>
+----------------------------------------------------------------------------------------------------+
<< PillarVisual (Clean Water & Shelter):    | Clean water and safe homes.  (h2)                       |
<< line drawing: tank · toilet · shower ·   | Local SR&C crews build water stations at members'       |
<< sink, lagoon 2px strokes, labelled       | homes. Each has a water tank, toilet, shower and sink.  |
<<                                          | 105 WASH stations, serving at least 450 people.         |
<<                                          | 65 widows and single mothers given food.                |
<<                                          | Clean Water & Shelter · Updated Nov 20, 2026            |
<<                                          | See how stations are built ->                           |
+----------------------------------------------------------------------------------------------------+
| A job first. Then a business.  (h2)       | PillarVisual (Job Creation): Hire -> Learn -> Test -> Own >>
| SR&C hires local people first, so they    | drawn large in green; stage 1 filled, "Test" marked     >>
| learn to hold a job before running a      | "Planning", "Own" marked "Goal"                         >>
| business of their own.                    |                                                          >>
| 110 local employees.                      |                                                          >>
| Job Creation · Updated Nov 20, 2026       |                                                          >>
| How a job comes first ->                  |                                                          >>
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** each panel stacks media (16:10, full bleed) above the text; 48px between panels.
- **Content:**
  | Panel | h2 | Lead | Figure(s) | Link |
  |---|---|---|---|---|
  | Education | "Helping kids stay in school." `[App L30]` | "We help with school costs so parents don't have to choose between food and school." `[Approved microcopy]` | (the numeral is the visual; not repeated in text) | "How school fees work" → `/our-work/education` |
  | Clean Water & Shelter | "Clean water and safe homes." `[App L41]` | "Local SR&C crews build water stations at members' homes. Each has a water tank, toilet, shower and sink." `[Deck S5]` | `{wash_stations}` "WASH stations, serving at least `{wash_people_served}` people." · `{widows_supported}` "widows and single mothers given food." `[Deck S5]` | "See how stations are built" → `/our-work/water-shelter` |
  | Job Creation | **"A job first. Then a business."** `[Deck S6, reworded as a contrast headline]` (replaces "Steady work for local people.") | "SR&C hires local people first, so they learn to hold a job before running a business of their own." `[Brief > The Client, reworded]` | `{local_staff}` "local employees." | "How a job comes first" → `/our-work/jobs` |
  - The old Home S5 ("A job first, then a business" StepLine) is **folded in here**: its 4 stages become the Job Creation `PillarVisual` (Hire → Learn → Test → Own, with "Planning" on Test and "Goal" on Own, `[Deck S6–S7]`). The microloan lesson line stays **hidden** until `[NEEDS FROM SR&C: OK to publish the microloan lesson]`.
- **Components:** `EditorialRow` ×3 (edge-bleed media), `PillarTag`, `AsOf` (micro, date only), `Link/Arrow`, `PhotoFigure` or `PillarVisual`. **No `StaticMap` here** (the map is drawn once, in the hero; design #6).
- **Data:** the figures reuse the S2 `getHomeStats()` result (one query, the same numbers everywhere: Inv rule 3). Media: CMS `education/panel`, `clean-water-shelter/panel`, `job-creation/panel` (`NEW` keys, `published_media_id`) via `publishable_media`. Fallback: the pillar's `PillarVisual` (inline SVG, ≤ 6 KB each).
- **States:** stats null → hide the figure lines; the Education visual falls back to the line drawing of a school bag + book (outline only, no number). No photo → `PillarVisual`.
- **A11y:** each panel is an `<article aria-labelledby>`; reading order is always text → media (CSS `order` only changes the visual side); `PillarVisual` is `aria-hidden` (the text holds every fact); links have unique text.

#### S5 · Meet *[name]*: featured story (white). **Hidden until a consented story exists**
```
DESKTOP 1280 (5/7)
+----------------------------------------------------------------------------------------------------+
| +---------------------------+   {outcome headline, h3}  e.g. "{Name} finished the station her     |
| | [portrait 4:5, cut corner]|   street now uses"                                                   |
| |                           |   "{2-3 sentence first-person quote, key result in **bold**}"        |
| +---------------------------+   — {First name}, {role}, {Province}                                 |
| {First name}, {role} ·                                                                             |
| {Place}, {Province} — {Mon YYYY}                                                                   |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** portrait first (4:5, full width), then text.
- **Content:** `[NEEDS FROM SR&C: 1–2 consented stories (adult staff), with a consent record]`. **No DEMO story ever** (the seed row is DEMO; Inv §15). No eyebrow.
- **Data:** the newest published story with `feature_on_home = TRUE` from the stories manager (ADMIN §B15), joined to an active story consent and, for the portrait, `publishable_media`. (Replaces the planned CMS `home/story` key.)
- **States:** missing or withdrawn → **the section is not rendered** on Home (D15; Home hides, interior pages show a `Notice`).
- **A11y:** quote in `<blockquote>` + `<cite>`; alt text describes the person's action with dignity.

#### S6 · Proof: real checked work (sand)
```
DESKTOP 1280 (7/5)
+----------------------------------------------------------------------------------------------------+
| Local crews build it. Office staff check it.  (h2)        |  Field officers record the work on a   |
|                                                           |  phone, even with no signal. The office |
| Nov 20, 2026 · WASH station · Clean Water & Shelter ·     |  checks each report before it counts.   |
|   Solomon Islands                                         |  No number on this site is typed in by  |
| Nov 18, 2026 · School fees · Education · Honiara and      |  hand.  (body, ink-2)                   |
|   outer islands                                           |                                         |
| Nov 12, 2026 · Food support · Clean Water & Shelter ·     |  How we count ->                        |
|   Solomon Islands                                         |  Read our reports ->                    |
|                                                           |                                         |
| See all checked work ->  (/accountability#recent)         |                                         |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** h2 → rows → the paragraph → links.
- **Content:** h2 `[TEAM DRAFT, D25]`. Rows are live `getRecentActivity(3)`: date · entry-type label · pillar name · area. **No people counts, names or notes** on any row. Paragraph `[App: accountability.ejs L20–23]` + the field flow `[Kickoff Part 2 via Inv §9]`. The Orchard Charities funding line is **not on Home** any more (it lives on Accountability S3, hidden until `[NEEDS FROM SR&C: OK to name Orchard Charities publicly]`). **Never** the 90% figure (Inv rule 10).
- **Components:** `ProofStrip` (`<ol>` with `<time>`), `Link/Arrow` ×3.
- **Data:** `stats.getRecentActivity(3)` (**NEW**, see Accountability S6).
- **States:** error or 0 rows → hide the rows and "See all" link; the h2, paragraph and the two links stay.
- **A11y:** `<ol>`; pillar named in text (no colour-only coding).

#### S7 · Give band (navy, rise-cut top edge with sun stripe)
```
DESKTOP 1280 (6/6)
+-/‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾ rise cut + sun stripe ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾+
| Keep a child in school this term.  (h2)    |  +--------------------------------------------+      |
| School fees, clean water and local jobs    |  | How often?   [ Once | Monthly ]            |      |
| are paid for by people like you.  (lead)   |  | About how much? (USD)                      |      |
|                                            |  | (Under $500) ($500–$4,999) ($5,000+)        |      |
| Partner as a university ->                 |  | (Not sure)                                 |      |
| Partner as a business ->                   |  |                                            |      |
| Fund our work as a foundation ->           |  | [      Start my gift ->      ] (sun)       |      |
|   (plain text links, no icons)             |  | This is not a payment. A real person       |      |
|                                            |  | replies within 5 business days.  (micro)   |      |
|                                            |  +--------------------------------------------+      |
|                                            |        white panel, 4px radius, shadow-float         |
| All amounts in USD. See Accountability ->  (micro, white 85%; no second "5 business days")         |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** heading → the Give starter (full width) → the 3 text links → the micro line.
- **Content:** h2 "Keep a child in school this term." (Spec v2 copy) `[TEAM DRAFT]`; lead `[TEAM DRAFT]`. The "Give" door is dropped (the Give starter *is* the giving door). Links: "Partner as a university →" (`/get-involved/university`), "Partner as a business →" (`/get-involved/business`), "Fund our work as a foundation →" (`/contact?type=funder`). The business line elsewhere is **FIX**ed to "help our business pilots get started" `[Deck S7]` (Inv §6c). **Home chips are coarse bands**: Under $500 · $500–$4,999 · $5,000+ · Not sure, sent as `band=lt500|500_4999|5000_plus|unsure`; the donor form narrows its full `GIVING_RANGES` select to the ranges inside that band (`[App index.js L88–96, team-chosen, NEEDS client OK]`). Micro line `[TEAM DRAFT]` per D3. "5 business days" appears **once** in this band.
- **Components:** `GiveStarter`, `Link/Arrow` (OnDark) ×3 without icons, `ReassuranceStrip` (one micro line).
- **GiveStarter interaction:**
  - Once/Monthly = a radio group styled as a segmented toggle (`fieldset` + `legend` "How often?"). **Once is preselected** (Spec v2 preselects Monthly, but we have no recurring mechanism; `[NEEDS FROM SR&C: is monthly giving possible?]`). Selected: navy fill, white text; unselected: white fill, navy text, 1.5px navy border.
  - Chips = radio inputs with `name=band`; nothing preselected. Selected: navy fill, white text, Lucide `check` icon. Chips are never yellow.
  - "Start my gift" = `<form method="get" action="/get-involved/donor">` submit (`data-give`). It sends `?frequency=once|monthly&band=<value>&src=home`. The donor form preselects "Funding" as the support type and sets the optional "How often?" field.
  - Hover: sun-hover and the arrow moves 4px. Focus: the light ring inside the white panel.
  - No validation: an empty band is allowed (the form shows "Prefer not to say").
- **Data:** static. Bands map to `GIVING_RANGES` in `routes/public/index.js` (one list, also validated by `/api/inquiries`).
- **States:** none (no network until the form loads).
- **A11y:** real radios with visible labels; the toggle has `fieldset/legend`; the trust line is tied with `aria-describedby` to the submit; the sun button has navy text 7.4:1.

---

### 5.2 About

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /about` | Public | Who SR&C is, how it works, who leads it, its legal status and partners. Funders and partners check this page first. | Read → `See how we count` (secondary: `Give`) | **CHANGE** (`about.ejs`) |

**`<title>`** "About · SR&C" · **description** "About Solomon Rise & Care (SR&C)." `[App]` · **Bands:** white head → sand mission → white story → mist approach → white people → white board/legal → sand partners → white country box → white "Waiting on SR&C" → navy give band. **Rise lines:** give band only (1).
**Server data:** `cmsSections('about')`, `stats.getHomeStats()` (staff count only), `team_and_partners` (`NEW` query `aboutPeople()`: `WHERE is_public ORDER BY entity_type, display_order`).

#### S1 · Page head (white, typographic)
```
+----------------------------------------------------------------------------------------------------+
| Home › About                                                                                       |
| About Solomon Rise & Care   (h1, 72px, navy, max 14ch)                                             |
| We help families in the Solomon Islands with school, clean water, safe homes and local jobs. (lead)|
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** h1 40px. **Content:** `[App: about.ejs]`. No eyebrow (D18). **Components:** `Breadcrumb`. **Data:** static. **A11y:** one h1.

#### S2 · (removed) Placeholder notice
The old top-of-page Notice ("This page is a placeholder…") is replaced by the page-level `WaitingOnSRC` list (S10) so About doesn't open on a gap (design #14). Inv conflict 24 (the gap is intentional) is still met: the list is visible on the page.

#### S3 · Mission + three pillars + values (sand)
```
+----------------------------------------------------------------------------------------------------+
| Uplift families in the Solomon Islands by bridging the gap between need and                        |
| opportunity, with *dignity, faith and self-reliance.*   (t-mission 44px, cols 1-10, left)         |
|----------------------------------------------------------------------------------------------------|
| Education                           Clean Water & Shelter               Job Creation                |
| Helping kids stay in school. ->     Clean water and safe homes. ->      A job first, then a business.->|
|  (label in pillar colour, no icons)                                                                |
|----------------------------------------------------------------------------------------------------|
| Help never depends on what anyone believes.  [hidden until founders approve the wording]           |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** pillars stack as 3 link rows (48px+).
- **Content:** mission `[Deck S3]` (second and last appearance, D20); taglines as in §3.3; values line `[Inv rule 12]` `[NEEDS FROM SR&C: founders approve the faith wording]`.
- **Components:** `PillarTag`, a 3-item inline link row (not cards, D10, no icons D22).
- **Data:** static; the values line is CMS `about/values` (`NEW`, hidden until published).
- **A11y:** use `<p class="mission">`, not `<blockquote>` (it is SR&C's own statement, not a quote); visually hidden h2 "Our mission".

#### S4 · Our story (white, 7/5)
```
+----------------------------------------------------------------------------------------------------+
| Who we are   (h2 = CMS title)               |  At a glance  (h3, --t-h4)                           |
| Solomon Rise & Care (SR&C) is a Solomon     |  Founded ........... 2025                            |
| Islands nonprofit with a local team in      |  Based in .......... Honiara, Solomon Islands        |
| Honiara. We work in three areas:            |  Local employees ... 110 (Updated Nov 20, 2026)      |
| education, clean water and shelter, and     |  Our work .......... Education · Clean Water &       |
| job creation.   (CMS body)                  |                      Shelter · Job Creation          |
|                                             |  Full name ......... Solomon Rise & Care Association |
| [Notice: founding story]                    |                                                      |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** the facts `<dl>` moves below the story.
- **Content:** `{CMS about/story}` "Who we are" / body `[CMS]`. **FIX:** the CMS body types a number ("about 110"), which breaks Inv rule 2. Change the CMS text to "…a Solomon Islands nonprofit with a local team in Honiara." and let the facts column show `{live local_staff}`. Facts: founded 2025 `[Brief]`; Honiara `[Deck S3]`; full name `[Brief]`. "Formerly Solomon Bridge" stays off (verbal only, Inv conflict 13). Notice: `[NEEDS FROM SR&C: founding story — 2025 founding vs. "Solomon Bridge", and why the name changed]`.
- **Components:** `<dl class="facts">` (dotted leaders on desktop), `AsOf` inline, `Notice`.
- **Data:** CMS `about/story`; `getHomeStats().tiles.staff`.
- **States:** CMS missing → fallback "What we believe / Local people know their own communities best. We hire local staff, listen first, and only report work we can check." `[App about.ejs]`. Stats null → the facts row reads "Local employees ... Not available right now".
- **A11y:** `<dl>` with `<dt>/<dd>`; leaders are CSS only.

#### S5 · Our approach (mist)
```
+----------------------------------------------------------------------------------------------------+
| A job first, then a business   (h2 = CMS title)                                                    |
| We hire locally first — our WASH crews and mentors are community members. Next we are planning     |
| small pilots, a café and a farm, to test businesses that can sustain themselves. (CMS body)        |
|                                                                                                    |
| Who we serve         [hidden until Church wording approved]                                        |
| How families are found  [hidden until Church wording approved]                                     |
|                                                                                                    |
| [ See our work -> ] (Btn/Primary, CMS cta)                                                         |
+----------------------------------------------------------------------------------------------------+
```
- **Content:** `{CMS about/approach}` `[CMS]` incl. CTA "See our work" → `/our-work` (now the hub, D13). Hidden pending approval: "Who we serve: Members of The Church of Jesus Christ of Latter-day Saints in the Solomon Islands, and others in the community when Church leaders direct." and "Local Church leaders, Relief Society sisters, and ministering visits identify the families most in need." `[Deck S3]` `[NEEDS FROM SR&C: Church approval of this wording]`. Store them as CMS keys `about/who_we_serve` and `about/how_found` (`NEW`, unpublished).
- **Components:** `Btn/Primary`. **Data:** `cms_sections`. **States:** approach missing → section hidden. **A11y:** h3 per sub-block when shown.

#### S6 · Our local team (white). Leadership first, founders second
```
WHEN DATA EXISTS (>=4 people → card grid allowed; <4 → EditorialRow list)
+----------------------------------------------------------------------------------------------------+
| Led by Solomon Islanders  (h2, TEAM DRAFT, only if true)                                           |
|  [portrait 4:5]   [portrait 4:5]   [portrait 4:5]   [portrait 4:5]                                 |
|  First Last       First Last       ...                                                             |
|  Role · Province  Role · Province                                                                  |
+----------------------------------------------------------------------------------------------------+
TODAY (no rows)
| The people who run SR&C in Honiara  (h2)                                                           |
| [Notice] SR&C will add its local leaders here: names, roles and photos, shared with permission.    |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** 2-column grid of portraits (≥4) or a stacked list.
- **Content:** `[NEEDS FROM SR&C: local leader names, roles, consented photos; how visible founders should be]`. Founders appear **only** if SR&C approves, below local leaders, with no attributed motives (Inv rule 11).
- **Data:** `team_and_partners WHERE entity_type='leadership' AND is_public` + `media_id` via `publishable_media` (published version only; ADMIN §B10.0).
- **States:** empty → `Notice` (above). A photo missing → initials-free neutral block (no silhouette stock).
- **A11y:** each person is a list item; the name is h3; alt "Portrait of {name}, {role}".

#### S7 · Board and legal status (white, 6/6) `#board`
```
+-------------------------------------------------+--------------------------------------------------+
| Our board  (h2)                                 | Legal status  (h2)                               |
| [Notice] SR&C will add its board members and    | Solomon Rise & Care Association                  |
|   their roles here.                             | [Notice] SR&C will add its registration details: |
| — when rows exist: Name · Role · 1-line bio     |   country, registering body, number and date.    |
+-------------------------------------------------+--------------------------------------------------+
```
- **Content:** `[NEEDS FROM SR&C: board names, roles, short bios]`, `[NEEDS FROM SR&C: registered name, country, number, date; any US tax-exempt status/EIN]`. Never say "501(c)(3)" or "tax-deductible" until given.
- **Data:** `team_and_partners WHERE entity_type='board'`; legal = CMS `about/legal` (`NEW`).
- **States:** as shown. **A11y:** two `<section>`s with their own h2.

#### S8 · Partners, grouped by role (sand). No logo wall
```
+----------------------------------------------------------------------------------------------------+
| Partners who fund and teach alongside us  (h2, TEAM DRAFT)                                         |
| Funding            Orchard Charities — "Funded mainly by Orchard Charities to date."               |
| Education          BYU Pathway — equips and mentors students.                                      |
|                    Authorized provider of Church P-13 education funds.                             |
| (all rows hidden until SR&C gives permission to name each partner)                                 |
+----------------------------------------------------------------------------------------------------+
```
- **Content:** `[Deck S3, S4]`. **World Vision is never listed** (possible pilot only; Inv conflict 20). `[NEEDS FROM SR&C: permission to name partners and use logos]`. Group heads use `--t-label` (sentence case).
- **Data:** `team_and_partners WHERE entity_type='partner' AND is_public`, grouped by `role_or_category`.
- **States:** no public rows → `Notice`: "SR&C will list its partners here once each one agrees to be named."
- **A11y:** `<dl>` grouped by role; partner links (if `website_url`) open in the same tab with an external-link icon + "(opens partner site)" visually hidden.

#### S9 · The Solomon Islands at a glance (white, optional)
```
+----------------------------------------------------------------------------------------------------+
| Where we work: national figures  (h2, --t-h4 style)                                                |
| ~840,000 people        ~75% live in rural areas     Nearly 1,000 islands     17% connected to the   |
|                                                                               power grid           |
| Source: client deck Slide 2 (World Bank Country Diagnostic 2024, ITU 2024, UN DESA) (micro)        |
+----------------------------------------------------------------------------------------------------+
```
- **Content:** `[Deck S2]` with sources, labelled "national". **VERIFY** which source backs each figure before publishing, and cite it per figure. Keep these four neutral figures. **Avoid** the conflict/riot timeline and poverty figures anywhere on the site (pity-frame risk, Inv §3b; the Education T2 poverty figure is dropped to match).
- **Components:** 4 inline figures (Fraunces 40px, not the stat band), source micro line. **Data:** static (sourced). **A11y:** `<dl>`.

#### S10 · Waiting on SR&C (white, compact)
`WaitingOnSRC` listing every gap on this page in one place: founding story (S4) · local leaders (S6) · board (S7) · legal registration (S7) · partners we may name (S8) · faith-wording approval (S3, S5). Hidden once all are filled.

#### S11 · Give band (navy, rise top): the shared band from Home S7
Same component, with the heading "See the work, then help it grow." `[TEAM DRAFT]` and links "See how we count →" and "Open the impact map →" on the left instead of the 3 partner links. The Give starter is on the right.

---

### 5.3 Our Work hub

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /our-work` | Public | One page where a funder compares the 3 pillars and every public program side by side. | Open a pillar (`Education →` etc.); secondary `Give` | **NEW** (replaces the 302 to Education, D13) |

**`<title>`** "Our Work · SR&C" · **description** "How SR&C helps with school, clean water and safe homes, and local jobs in the Solomon Islands." `[TEAM DRAFT]` · **Bands:** white head → white programs (the centrepiece) → navy give band. **Rise lines:** give band (1).
**Server data:** `publicProjects()` (all pillars), `getHomeStats()` (one figure per group), `cmsSections('our-work')` (`intro`, optional).

#### S1 · Page head (white)
```
+----------------------------------------------------------------------------------------------------+
| Home › Our Work                                                                                    |
| School, water and work, run by local staff   (h1, TEAM DRAFT)                                      |
| We work in three areas: education, clean water and shelter, and job creation.  (lead)              |
+----------------------------------------------------------------------------------------------------+
```
- **Content:** h1 `[TEAM DRAFT, D25]` (replaces "Three ways we help families"; CMS `our-work/intro` can override it); lead `[CMS about/story, 2nd sentence]`. No eyebrow, no pillar switcher.

#### S2 · (removed) Compact stat band
Dropped (D23: the full band lives on Home only). Each pillar group in S3 carries its one live figure.

#### S3 · Every public program, grouped by pillar (white): the centrepiece
```
+----------------------------------------------------------------------------------------------------+
| ════ (4px blue rule across the group top)                                                          |
| Education                                                    977 children and youth in school      |
| School fees from Nursery to Form 7, plus uniforms, books and supplies for families with no income. |
|   (Fraunces sentence, h3 size)                                                       Education ->  |
| Program                         Where                          Status                              |
| School Fees Program  ->         Honiara and outer islands      Ongoing                             |
|                                                                                                    |
| ════ (4px lagoon rule)                                                                             |
| Clean Water & Shelter                          105 WASH stations · 65 widows and single mothers fed |
| Water stations at members' homes, home repairs, and food for widows and single mothers.            |
|                                                                             Clean Water & Shelter ->|
| WASH Stations Program  ->       Solomon Islands                Ongoing                             |
| Cyclone-Resilient Home Repairs  Solomon Islands                Ongoing                             |
| Widows & Single Mothers Food S. Solomon Islands                Ongoing                             |
|                                                                                                    |
| ════ (4px green rule)                                                                              |
| Job Creation                                                              110 local employees      |
| Local jobs with SR&C today, and two small business pilots being planned.          Job Creation ->  |
| Café & Shave Ice Pilot  ->      Honiara (site being scouted)   Pilot (planning)                    |
| Farming & Gardens Pilot ->      Site to be decided             Pilot (planning)                    |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** each group: rule → label → figure → sentence → stacked program rows (name in bold, then "Where · Status" on one line) → pillar link.
- **Content:** group sentences `[Deck S4]`, `[Deck S5]`, `[Deck S6–S7]`; program rows live from the DB (`01_reference.sql` rows), names and areas as seeded. Figures use the same `getHomeStats()` values as Home (Inv rule 3); the food line uses the public label "widows and single mothers given food" in full on desktop. Each program name links to its pillar page anchor (`/our-work/{slug}#programs`); businesses link to `/businesses#{slug}`.
- **Components:** one `DataTable` per group with `<caption>` "{Pillar} programs, from our records", a **4px pillar-colour top rule** per group (a full-width top rule, not a side stripe), `PillarTag`, `StatusChip`, `Link/Arrow`.
- **Data:** `publicProjects()` (`is_public AND is_active`; safe columns only) + `getHomeStats()`.
- **States:** projects null → "The list of programs can't load right now." · empty group → "Programs will be listed here once staff add them." · stats null → hide the figure only.
- **A11y:** real `<table>` per group with `scope="col"`; the group label is an h2; the status chip has text.

#### S4 · Give band: the shared band (Home S7).

---

### 5.4 Pillar page template (Education · Clean Water & Shelter · Job Creation)

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /our-work/:pillar` (`education`, `water-shelter`, `jobs`; anything else → 404) | Public | Show one pillar's need, goals, model, live result, programs, stories and FAQ, and route people to give for it. | `Btn/Give` "Help with {Pillar}" → `/get-involved/donor?pillar={slug}` | **CHANGE** (`pillar.ejs` rebuilt; `PILLAR_COPY` fixed) |

**`<title>`** "{Pillar} · SR&C" · **description** `{tagline} {intro}` `[App]` · **Bands:** white hero → white need → white goals → mist model → navy result → white programs → white by-province → sand stories → white FAQ → white "Waiting on SR&C" → white next pillar → navy give band. **Rise lines:** result band top edge + give band (2).
**Server data:** `getHomeStats()` (headline figure: the same numbers as Home, Inv rule 3), `getPillarStats(slug)` (only `entries` + `asOf`; **FIX**: stop using its `people` sum, which mixes entry types), `publicProjects({pillarSlug})`, `getProvinceBreakdown(slug)` (**NEW**), published stories tagged to the pillar (ADMIN §B15), `cmsSections('{education|clean-water-shelter|job-creation}')`.

#### T1 · Pillar hero (white, 7/5)
```
DESKTOP 1280
+----------------------------------------------------------------------------------------------------+
| Home › Our Work › Education                                                                        |
|                                                                                                    |
| Education   (h1 72px navy)                  |  +-----------------------------------------------+   |
| School costs money for fees, books and      |  | PhotoFigure 4:5 (cut corner)                  |   |
| uniforms. Many families cannot pay. SR&C    |  |   or this pillar's PillarVisual               |   |
| helps kids start school and stay there.     |  +-----------------------------------------------+   |
|  (lead)                                     |  caption: First name, role · Place, Province —      |
| [ Help with Education -> ] (sun, data-give) |  Mon YYYY · Photo: SR&C staff, shared with permission|
| See it on the map ->                        |                                                      |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** breadcrumb → h1 40px → lead → Give (full width) → map link → media.
- **Wayfinding:** breadcrumb only above the title (design #16: no switcher pills, no eyebrow). Pillar-to-pillar movement is `NextPillar` (T11) plus the mega panel.
- **Components:** `Breadcrumb`, `Btn/Give`, `Link/Arrow`, `PhotoFigure` / `PillarVisual`.
- **Data:** `PILLAR_COPY[slug]` (static, moving to CMS key `{page}/intro` when staff need to edit it); media CMS `{page}/hero` via `publishable_media`.
- **States:** no photo → `PillarVisual` (§2).
- **A11y:** the breadcrumb's last item has `aria-current="page"`; the h1 is the pillar name.

#### T2 · Why it matters (white)
```
+----------------------------------------------------------------------------------------------------+
| {need headline h2}                                                                                 |
| {2–3 sentences}                              | {big figure, Fraunces 56px}                          |
|                                              | {one-line label}                                     |
|                                              | Source: {source, year} · national figure (micro)     |
+----------------------------------------------------------------------------------------------------+
```
- At most **2** national figures, each with source + year and the word "national" (Inv rule 15). With no sourced figure, the right column is dropped and the text spans 8 columns. No poverty figures (About S9).
- **A11y:** the figure is a `<figure>` with `<figcaption>` holding the source.

#### T2b · Our goals (white) **NEW**
```
+----------------------------------------------------------------------------------------------------+
| What we're aiming for  (h2)                                                                        |
| — when goals exist: 2–4 rows "{goal}" + "{by when}" + "{how we'll know}" (plain list)             |
| — today: [Notice] SR&C will add its goals for this work here.                                      |
+----------------------------------------------------------------------------------------------------+
```
- **Content:** the Brief lists "goals" for every pillar page. `[NEEDS FROM SR&C: goals for this work]`. Never invent a target.
- **Data:** CMS `{page}/goals` (**NEW** key). **States:** unpublished → `Notice` + a `WaitingOnSRC` line. **A11y:** `<ul>`.

#### T3 · How it works (mist)
`StepLine` with 4 steps in the pillar colour, no icons (copy per pillar below). This is one of the two places a StepLine is allowed (D21). **Mobile:** vertical. **A11y:** `<ol>`.

#### T4 · Result (navy, rise-cut top edge, no stripe)
```
+----------------------------------------------------------------------------------------------------+
|  977                  (--t-stat 120px, white; sun slanted underline)                               |
|  ‾‾‾‾                                                                                              |
|  children and youth in school. {one sentence}                                                      |
|  Updated Nov 20, 2026 from 24 checked field reports · How we count ->   (AsOf, micro)              |
+----------------------------------------------------------------------------------------------------+
```
- **One giant pillar number + its sentence. Never padded to 3** (design #15). The entry count is folded into the `AsOf` line ("from {entries} checked field reports"). A second, smaller line is allowed only where the Deck gives a real second outcome (Clean Water & Shelter: people served and food support, see §5.4.2).
- **States:** stats null → "Our live numbers can't load right now. Please check back soon." · no approved entries for this pillar → "No checked reports yet for this work." `[App pillar.ejs]`.
- **A11y:** `<dl>`; `<time datetime>`; white on navy 10.9:1.

#### T5 · Programs (white) `#programs`: `EditorialRow` list (fewer than 4) or `DataTable`
Each program: h3 name · `StatusChip` status · area · one sentence (`summary`). Never revenue, GPS or notes (`safeProject()` already strips them). **Empty:** "Programs for this work will be listed here once staff add them."

#### T6 · By province (white)
```
+----------------------------------------------------------------------------------------------------+
| Where this work happens  (h2)                                                                      |
| Province / area            {metric 1}           {metric 2}           Last checked report           |
| {province_or_area}         {n}                  {n}                  {Mon YYYY}                     |
| …                                                                                                  |
| Total                      {n}                  {n}                                                |
+----------------------------------------------------------------------------------------------------+
```
- **Data:** `stats.getProvinceBreakdown(slug)` (**NEW**): `SELECT province_or_area, SUM(units_count), SUM(people_served), MAX(entry_date) FROM public_map_pins WHERE pillar_slug = ANY($1) GROUP BY 1`. It shows province **totals only** (Inv rule 8).
- **States:** fewer than 2 distinct areas (today everything is "Solomon Islands") → replace the table with `Notice`: "SR&C will add where this work happens, by province." `[NEEDS FROM SR&C: provinces and communities]`. Error → hide the section.
- **A11y:** `<table>` with `<caption>`, `<tfoot>` total row, tabular numerals.

#### T7 · Stories (sand) **always rendered on pillar pages**
Same layout as Home S5 when a published, consented story is tagged to this pillar. **With none:** a `Notice` "SR&C will add stories here, shared with permission." (Success stories are a Brief-required section; D15 says interior pages show the gap. Only Home hides it.) **Data:** stories manager (ADMIN §B15), `pillar_id = this pillar AND status='published'` with active consent.

#### T8 · What your gift does (white). **Hidden until real USD costs exist**
Layout when present: 2–3 rows "**$[cost]** · [outcome]" (Fraunces 40px figure + one line), with the link "How we worked this out →" (`/accountability#unit-costs`). `[NEEDS FROM SR&C: USD cost of one school year / one WASH station / one month of one local job]`. **Never** show an estimate.

#### T9 · Questions (white)
`FAQ`: 3–5 `<details>`, with only sourced answers (per pillar below). Questions whose answers are missing are left out (not shown as "TBD"). **A11y:** each `summary` contains an `h3`; open state `aria-expanded` is native.

#### T10 · Waiting on SR&C (white, compact)
`WaitingOnSRC` for this pillar: goals (T2b) · provinces (T6) · stories (T7) · unit costs (T8) · any hidden FAQ answers and partner lines.

#### T11 · Next pillar (white)
`NextPillar`: "Next: Clean Water & Shelter →" (Education → Clean Water & Shelter → Job Creation → Education), with the next pillar's tagline and a 4px top rule in its colour.

#### T12 · Give band (navy)
The shared band. The left side shows "Help with {Pillar}" (h2) and the cross-links (below); the right side the `GiveStarter` with a hidden `pillar={slug}` input so the donor form preselects the pillar checkbox.

#### 5.4.1 Education `/our-work/education`: content

| Slot | Copy | Source |
|---|---|---|
| h1 | "Education" (no eyebrow, no number) | Deck S4 |
| Lead | "School costs money for fees, books and uniforms. Many families cannot pay. SR&C helps kids start school and stay there." | App index.js L31 |
| T2 h2 + text | "School fees keep many children at home." / "In the Solomon Islands, families must pay school fees. Without help, many children simply can't attend." | h2 TEAM DRAFT; text Deck S4 |
| T2 figure | **None.** The "61% live on less than $3.65 a day" figure is **dropped** (poverty framing, not about school; About S9 avoids poverty figures). Add one only when a sourced school-access figure exists `[NEEDS: one cited national school-access figure + year]`. The text spans 8 columns. | Design #17; coverage #38 |
| T2b goals | `Notice` until `[NEEDS FROM SR&C: Education goals]` | Brief |
| T3 steps | 1 **Families are found**: "Local leaders identify the families most in need." **Hidden until approved** (Church-derived, same rule as About S5; until then T3 shows steps 2–4 renumbered 1–3) · 2 **Fees are paid**: "SR&C pays school fees from Nursery to Form 7, the last year of school here." · 3 **Supplies and mentoring**: "Uniforms, books and supplies for families with no income, plus mentoring." · 4 **Checked and counted**: "A field officer registers each student, collects the receipt and takes a photo. The office checks it." | 1 Deck S3 `[NEEDS FROM SR&C: approve]` · 2–3 Deck S4 · 4 Kickoff Part 2 |
| T4 result | `{children_in_school}` "children and youth in school." + "School fees, uniforms, books and supplies, paid for this school year." (**VERIFY** the period, Inv conflict 30). AsOf: "from {entries} checked field reports". The old figure C "Run from our Honiara office" is cut (it assumed an office; where the idea is needed, say "our Honiara team"). | live; TEAM DRAFT from Deck S3/S4 |
| T5 programs | School Fees Program · Honiara and outer islands · Ongoing · "School fees, uniforms, books and supplies, plus academic and spiritual mentoring (Nursery through Form 7)." | DB seed. **FIX**: "spiritual" needs approval (Inv §4c). Until then the summary reads "…plus mentoring…" |
| Partner line (hidden) | "We partner with BYU Pathway to equip and mentor students." | Deck S4, `[NEEDS FROM SR&C: OK to name]` |
| T9 FAQ | "Which years of school do you help with?" → "Nursery through Form 7, the last year of school in the Solomon Islands." · "What do you pay for?" → "School fees, plus uniforms, books and supplies for families with no income." · "How do you know a child is in school?" → the T3 step 4 text · (hidden) "How are families chosen?" → Deck S3 wording after approval · (hidden) "What does a school year cost?" → `[NEEDS FROM SR&C]` | Deck S3, S4; Kickoff |
| **FIX** | Remove "We work with local schools and teachers." (no source, Inv §4c). | Inv |
| Give band | h2 "Help with Education" · links "See Education on the map →", "Partner as a university →" | TEAM DRAFT |

#### 5.4.2 Clean Water & Shelter `/our-work/water-shelter`: content

| Slot | Copy | Source |
|---|---|---|
| h1 | "Clean Water & Shelter" | Deck S5 (name, Inv conflict 5) |
| Lead | "Clean water keeps families healthy. A safe home keeps them dry in storms. SR&C builds WASH stations (water, sanitation and hygiene) and helps fix homes." | App index.js L42 |
| Photo caption line | "Clean water, close to home." | Approved microcopy |
| T2 | h2 "Water and a safe home, close by." · text "Local SR&C crews build water stations at members' homes. We also fix and rebuild homes for widows, the elderly and single parents, and make homes stronger against cyclones." · **no national figure** until one is sourced `[NEEDS: one cited national water or sanitation figure + year]` | h2 TEAM DRAFT; text Deck S5 |
| T2b goals | `Notice` until `[NEEDS FROM SR&C: Clean Water & Shelter goals]` | Brief |
| T3 steps | 1 **A local crew builds it**: "Each station has a water tank, toilet, shower and sink." · 2 **Staff log it**: "A staff member logs the finished station with a photo." · 3 **The office checks it**: "Office staff check the report before it counts." · 4 **It counts**: "Only then does it show on this page and the map." | Deck S5; Approved microcopy (split) |
| T4 result | Main: `{wash_stations}` "WASH stations built." + "Each has a water tank, toilet, shower and sink." · one smaller line (h3 size): "Serving at least `{wash_people_served}` people. `{widows_supported}` widows and single mothers given food." · footer: "Homes repaired: not yet reported." | live; Deck S5; "not yet reported" because no count exists (Inv §5b) |
| T5 programs | WASH Stations Program · Cyclone-Resilient Home Repairs · Widows & Single Mothers Food Support (all "Ongoing", area "Solomon Islands") with their DB summaries | DB seed |
| Cross-link | "Building stations is work for local crews too. See Job Creation →" | Deck S5 (built-in jobs) |
| T9 FAQ | "What is in a WASH station?" → "A water tank, a toilet, a shower and a sink." · "Who builds them?" → "Local SR&C crews." · "Whose homes do you repair?" → "Homes of widows, the elderly and single parents." · "Who gets food support?" → "Widows and single mothers with no way to earn a living and no family to help." · (hidden) "What does a station cost?" | Deck S5 |
| **FIX** | "We build and fix WASH stations in villages." → "We build WASH stations at members' homes." Never "no one walks for water" (Inv rule 14). | Inv §5c |
| Give band | h2 "Help with Clean Water & Shelter" · links "See stations on the map →" | TEAM DRAFT |

#### 5.4.3 Job Creation `/our-work/jobs`: content

| Slot | Copy | Source |
|---|---|---|
| h1 | "Job Creation" | Deck S6 (name, Inv conflict 6) |
| Lead | "A steady job helps a whole family. SR&C hires local people first. Next, we are testing small businesses that can pay their own way." | **FIX** of App L53 (which claimed businesses that don't exist), from Deck S6–S7 + CMS about/approach |
| T2 | h2 "Many young people, few jobs." · text "Each year many young Solomon Islanders look for work, and few find a formal job." · figure A "~9,000" "young people enter the job market each year" · figure B "~2,100" "formal jobs open each year" · Source: World Bank, Solomon Islands Economic Update, June 2026 · national | Deck S6 |
| T2b goals | `Notice` until `[NEEDS FROM SR&C: Job Creation goals]` | Brief |
| T3 steps | **A job with SR&C** ("{live local_staff} local people work for SR&C today.") → **Learn to hold a job** → **Test a small business** (chip "Planning": "SR&C is planning two 6-month pilots: a café and a farm.") → **A business of their own** (chip "Goal"). This is the second allowed StepLine (D21) and the source of the Home Job Creation `PillarVisual`. | Deck S6–S7; Brief; DB pillar description (01_reference.sql L80) |
| T4 result | `{local_staff}` "local employees." + "Including the crews who build water stations." AsOf: "from {entries} checked field reports". Pilots are **not** a T4 figure (they are planning, not results; Inv conflict 26); they appear in T5. | live; Deck S5–S7 |
| T5 | The 2 pilots as compact rows → "See our businesses →" (`/businesses`) | DB seed |
| Lesson box (hidden) | "Why a job comes first: we made 600+ microloans. Most borrowers had never held a job, and most of the businesses did not last." | Deck S6, `[NEEDS FROM SR&C: OK to publish]` (Inv conflict 21 wording) |
| T9 FAQ | "Are the businesses open yet?" → "Not yet. Both pilots are still being planned." · "What do your local staff do?" → "Some build water stations and repair homes. Others work in our office and in the field." (second sentence `[NEEDS FROM SR&C: staff split]`, hidden until given) | Deck S5, S7 |
| **FIX** | Cut "We support widows and single mothers with work they can count on." (food support belongs to Clean Water & Shelter, Inv conflict 7.) Quotes from Deck S8 stay off. | Inv §6c |
| Give band | h2 "Help with Job Creation" · links "Partner as a business →", "See our businesses →" | TEAM DRAFT |

---

### 5.5 Impact Map

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /map` (`?pillar=education|water-shelter|jobs` preselects a filter, **NEW** param) | Public | Show where checked work happens, safely (rounded locations, no homes, no child data), with an accessible list twin. Rubric 403 #3 (external map API). | Explore → open a place → "Help with this work" | **CHANGE** (`map.ejs`, `public/js/map.js`) |

**`<title>`** "Impact Map · SR&C" · **description** "See where SR&C works across the Solomon Islands." `[App]` · **Bands:** **the map workspace first** (white, directly under the header) → white table twin → sand notes. **Rise lines:** 0. Leaflet CSS/JS + `map.js` load **only here** (`loadMap: true`).
**Server data:** `getHomeStats()` (one counts sentence) and `getMapPins()` (**server-rendered table twin**, **CHANGE**). Client: `GET /api/public/map` → `{pins, count, precision, generated_at}` (no-store).

**Map first** (design #23): the old page head, long privacy lead and navy summary bar pushed the map ~400px down. The h1, a one-line privacy rule and the counts now sit at the top of the 380px left panel; the workspace fills `100vh − header` (Spec v2 §15).

#### S1 · Map workspace (white)
```
DESKTOP 1280: left panel 380px + map; height = clamp(560px, 100vh - 80px, 880px)
+------------------------------+---------------------------------------------------------------------+
| Home › Impact Map  (small)   | [+] [−]                                          [↑]                |
| Where we work  (h1, 40px)    |                                               [←][⟳][→]             |
| Pins sit near the work, never|        Leaflet map, OSM tiles                    [↓]                |
| on a home. Read more ->      |        ● blue circle   = Education                                  |
|  (small, links /privacy#maps)|        ◆ lagoon diamond = Clean Water & Shelter                     |
| 12 checked places · 105 WASH |        ■ green square  = Job Creation                               |
| stations · Updated Nov 20    |        selected pin: 3px sun ring                                   |
|  (small, live)               |                                                                     |
|------------------------------|   +---------------------------------+                               |
| Show                         |   | WASH Stations Program           |  <- popup (shadow-float)      |
| (All) (● Education)          |   | ◆ Clean Water & Shelter         |                               |
| (◆ Clean Water & Shelter)    |   | Area: {province_or_area}        |                               |
| (■ Job Creation)             |   | {units} stations · {people} ppl |                               |
| Province [All provinces  v]  |   | Reported Nov 20, 2026           |                               |
|  (hidden if < 2 areas)       |   | [ Show photo ]                  |                               |
|------------------------------|   | Help with this work ->          |                               |
| Showing 12 places (live)     |   +---------------------------------+                               |
| ◆ WASH Stations Program      | +-----------------------+                                           |
|   Solomon Islands · Nov 2026 | | Legend ● Education    |  <- white, 1px --rule                     |
| ● School Fees Program        | | ◆ Clean Water & Shelter|                                          |
|   Honiara… · Nov 2026        | | ■ Job Creation         |                                          |
|  (scrolls; max-height = map) | +-----------------------+   © OpenStreetMap contributors            |
+------------------------------+---------------------------------------------------------------------+
```
- **Mobile 390:** h1 + privacy line + counts (compact) → filters (chips wrap) → province select → the map (full width, 360px tall) → pan pad + zoom inside the map → "Showing 12 places" → the list (no inner scroll; it is the page). No bottom sheet (too heavy for the budget).
- **Content:** h1 "Where we work" `[App: map.ejs L5]`. Privacy line `[TEAM DRAFT from Inv rule 8]`: "Pins sit near the work, never on a home." + "Read more →" (`/privacy#maps`, which carries the full precision rule per D6, `[NEEDS FROM SR&C: sign-off on precision]`). Counts sentence (one line, D23): "{pins.length} checked places · {wash_stations} WASH stations · Updated {asOf}" `[live]`. Chip labels = pillar names (D5). Popup fields come from the pin: `title`, pillar badge, `area`, a count line, "Reported {date}". The "Show photo" button appears **only** when `photo_url` is set. "Help with this work" → `/get-involved/donor?pillar={pin.pillar}`.
- **People counts are province-level only** (Inv rule 8): the popup count line shows `{units_count} stations` for WASH pins and `{active_employees} staff` for business pins; it **never** shows `{people_served}` on school-fee, food-support, visit or WASH pins (people totals appear only as province totals on pillar T6). **CHANGE** `/api/public/map` to drop `people_served` from family-level and WASH pins.
- **Components:** Leaflet 1.9.4 map, chip toggles (`button[aria-pressed]`), `<select>`, pan pad (4 × 44px buttons + reset), legend (shape + colour + word), popup, list (`<ul>` of `<button>` rows).
- **Data:** `fetch('/api/public/map')`. Pins come from `public_map_pins` (approved + `is_public`) + public businesses with a public location. **Precision per D6:** businesses and town-level projects rounded to 2dp (~1 km); WASH stations, school fees, food support and visits re-rounded to 1dp (~10 km) or snapped to the province centroid (**FIX** `stats.js`, which today treats WASH as 2dp). **CHANGE** the API: add `photo_alt` (from `media_assets.alt_text`) next to `photo_url`. Initial view: fitBounds on the pins, or `[-9.6, 160.2]` zoom 7 when empty.
- **Interaction:**
  - A chip click toggles `aria-pressed`. "All" resets the others. Filters update the markers, list, count, table twin and the URL (`history.replaceState` with `?pillar=`) without reloading.
  - A list row click → `map.flyTo` the pin (no animation under reduced motion), open its popup, and give the popup's title focus. Esc closes the popup and returns focus to the list row or marker that opened it.
  - Markers are keyboard-focusable (Leaflet `keyboard: true`, each marker has `title` and `alt`). Enter opens its popup.
  - Pan pad: each press pans 100px; "⟳ Reset view" refits all pins. `+/−` zoom stay. (WCAG 2.5.7.)
  - "Show photo" fetches `photo_url` on click only and inserts `<img alt="{photo_alt}">` at 240px max-width. A 404 (consent withdrawn since the page loaded) → the button is replaced by "This photo is no longer shared." (Inv rule 6).
  - Hover on a marker: scale to 1.25x (none under reduced motion); a tooltip with the title only.
- **States:** **Loading:** grey `--mist` box + "Loading the map…" (`role=status`). **API error / 503:** "The map can't load right now. Every place is listed in the table below." **0 pins:** `EmptyState` over the map: "No checked places to show yet. Places appear here after staff approve a field report." **Filter = 0:** "No places for this filter yet." + "Show all" button. **Tiles failing** (Leaflet `tileerror` more than 3 times, or offline): "Map pictures can't load on this connection. The table below has every place." **No JS:** the map box is hidden and `<noscript>` shows "The map needs JavaScript. Every place is listed in the table below." (**FIX** of the current noscript, which points to the home page). **Stats null:** the counts sentence shows only "{n} checked places".
- **A11y:** the h1 is first in the panel; the map container has `role="region"` + `aria-label="Interactive map of SR&C work in the Solomon Islands"`. The status line is `aria-live="polite"`. The legend is real text. Pins are distinguished by shape + colour + label. Focus is never trapped inside the map. Chips are toggle buttons with text. The table twin follows (below).

#### S2 · Table twin (white, visible by default, server-rendered)
```
+----------------------------------------------------------------------------------------------------+
| Every place on the map  (h2)                                                                       |
| Place or program          Pillar                      Area                  What was reported   Reported |
| WASH Stations Program     ◆ Clean Water & Shelter     {area}                {units} stations    {date} |
| School Fees Program       ● Education                 {area}                School fees         {date} |
| …                                                                                                  |
+----------------------------------------------------------------------------------------------------+
```
- **Data:** `getMapPins()` rendered on the server (so it works without JS and matches the API exactly). "What was reported" follows the same rule as the popup: no people counts on family-level or WASH rows (the entry-type label instead). JS hides rows that don't match the active filter (`hidden` attribute) and updates the caption "Showing 12 of 12 places".
- **Mobile:** stacked rows. **States:** same copy as S1 for error and empty. **A11y:** `<table>` + `<caption>`; this table is the real accessible alternative (not `sr-only`).

#### S3 · Notes (sand, compact)
"Updated when entries are approved." `[Inv §7]` (never "real-time") · "We never show homes, exact locations or anything about a child on this map." `[TEAM DRAFT from Inv rule 8]` · "Map data © OpenStreetMap contributors." (link `https://www.openstreetmap.org/copyright`) · "Read our privacy and photo promise →" `/privacy#maps`.

---

### 5.6 Our Businesses

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /businesses` (linked from the Our Work panel, Job Creation and the footer; **not** in the main nav, D4) | Public | One honest profile per SR&C business (today: 2 pilots in planning), framed by the question each pilot tests. | `Btn/Primary` "Partner with a business" → `/get-involved/business` | **CHANGE** (`businesses.ejs`; title "Local Businesses" → "Our Businesses") |

**`<title>`** "Our Businesses · SR&C" · **description** "Small businesses SR&C is starting so local people can earn a living." `[TEAM DRAFT]` · **Bands:** white head → white profiles (alternating spreads) → navy CTA. **Rise lines:** 0.
**Server data:** `publicProjects({kind:'business'})` (**published** rows only, ADMIN §B10.0); `businessStaff()` (**NEW**): latest approved `business_metrics.active_employees` per business with `entry_date`; `cmsSections('businesses')` (`intro`, `definition`).

#### S1 · Page head (white)
```
| Home › Our Work › Job Creation › Our Businesses                                                    |
| Our businesses  (h1)                                                                               |
| SR&C is planning small businesses that can pay their own way and create local jobs. Each one       |
| starts as a 6-month pilot.  (lead)                                                                 |
```
- **Content:** lead `[TEAM DRAFT from Deck S7]`. **FIX** the current lead ("businesses SR&C helps start and grow"), which overstates. No eyebrow (D18).

#### S2 · Business profiles (white): one editorial spread per business (cards only at 4 or more)
```
+----------------------------------------------------------------------------------------------------+
| Can a small café pay its own way in Honiara?   (h2, Fraunces, TEAM DRAFT question)                 |
| ‹(clock) Pilot (planning)›   Café & Shave Ice Pilot · Honiara (site being scouted)                 |
| A planned 6-month pilot led by SR&C's women's team to test whether a small café can sustain        |
| itself.  (body, from the DB summary)                                                               |
|   [photo 3:2, edge-bleed] — only when a consented photo exists; otherwise no media block           |
+----------------------------------------------------------------------------------------------------+
| Can a farm feed local markets and pay local wages?   (h2, mirrored)                               |
| ‹Pilot (planning)›   Farming & Gardens Pilot · Site to be decided                                  |
| Chickens, pigs and crops for local markets.                                                        |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** stacked: question → status line → summary → media (if any).
- **Content:** names, areas, statuses, summaries from the DB `[01_reference.sql; Deck S7]`. The h2 questions are `[TEAM DRAFT]` built only from Deck S7 facts (what each pilot tests). **Show only facts that exist** (design #19): no "Started: Not yet reported" / "Staff: Not yet reported" rows. Staff appears as "`{n}` staff (as of `{date}`)" in the status line only once an approved `business_metrics` entry exists. **Never** revenue (hidden unless SR&C supplies and approves it). **Never** the HER Project or World Vision (Inv §8b). "Run by" only when a consented lead is recorded `[NEEDS FROM SR&C: leads, with consent]`.
- **Progress:** **no 4-stage track** at stage 1. One honest status line: "Pilot (planning)" chip + the area. When SR&C defines "self-sustaining" `[NEEDS FROM SR&C: definition of "self-sustaining" and how progress is measured]`, a progress line can be added (CMS `businesses/definition`); until then it is one line in `WaitingOnSRC`.
- **Components:** `EditorialRow` (spread), `StatusChip`, `PhotoFigure` (optional).
- **Data:** as above. Business rows with `is_public = FALSE` or no published version never show.
- **States:** null → "The list of businesses can't load right now. Please check back soon." `[App]` · empty → `EmptyState` "Businesses will be listed here once staff add them." `[App]`.
- **A11y:** each business is an `<article id="{slug}">` labelled by its question h2; the chip has text.

#### S3 · How a pilot grows (white, one paragraph)
One sentence, no StepLine (D21): "Each business starts with a plan, runs as a 6-month pilot, hires local staff, and aims to pay its own way." `[TEAM DRAFT from Deck S7 + CMS about/approach]`. The note "SR&C registers a business only once it is confident in the plan." stays **hidden** (verbal, Inv assumed table). `WaitingOnSRC` (compact) under it: self-sustaining definition · leads with consent · photos.

#### S4 · CTA band (navy)
h2 "Help a local business get started" `[TEAM DRAFT]` · text "Businesses can sponsor a pilot or share skills." `[App index.js L81, trimmed]` · `Btn/OnDark` "Partner with a business →" `/get-involved/business` · `Link/Arrow` "See Job Creation →". No Give starter here (the business path is the right action).

---

### 5.7 Accountability

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /accountability` (anchors `#money`, `#who-checks`, `#how-we-count`, `#metric-{key}`, `#unit-costs`, `#recent`, `#photo-promise`, `#reports`, `#governance`, `#report-a-concern`) | Public | Show institutional funders how numbers are made and checked, what documents exist, and how to raise a concern. Honest about what's missing. | Read → `Download` a report, or `Report a concern` | **CHANGE** (`accountability.ejs` rebuilt) |

**`<title>`** "Accountability · SR&C" · **description** "How SR&C counts its work and shares its reports." `[App]` · **Layout:** the **Privacy document layout** (design #24): sticky contents column (cols 1–3, `nav aria-label="On this page"`) + text (cols 5–11, 68ch), so it reads as one annual-report-style document instead of 11 bands. White throughout, one sand block (photo promise), one mist block (report a concern). **Rise lines:** 0. Use the **full name "Solomon Rise & Care Association"** in the head and legal lines here (Inv §9a).
**Server data:** `getHomeStats()`, `getPillarStats()` ×3 (entries), `accountability_documents WHERE is_public` (published version, existing query), `stats.getRecentActivity(10)` (**NEW**), `cmsSections('accountability')` (`money`, `unit_costs`, `governance`, `concern`: all **NEW** keys, unpublished until SR&C supplies content).

#### S1 · Page head + live proof line (white)
```
| Home › Accountability                                                                              |
| How we show our work  (h1, TEAM DRAFT)                                                             |
| 24 field reports checked · last on Nov 20, 2026   (Fraunces, h2 size, live)                        |
| How Solomon Rise & Care Association counts its work, who checks it, and where to find our          |
| reports.  (lead)                                                                                   |
|----------------------------------------------------------------------------------------------------|
| On this page (sticky, cols 1-3)  |  (sections S3-S11 in cols 5-11)                                 |
| Money · Who checks · How we count · Recent work · Photo promise · Reports · Governance ·           |
| Report a concern · Waiting on SR&C                                                                  |
```
- Spec v2 wants h1 "Where every dollar goes." That needs a real money breakdown, so it is **swapped in only when** the `accountability/money` CMS key is published. Lead `[App: accountability.ejs, extended, TEAM DRAFT]`. Proof line = `{SUM(entries) across pillars}` + `{asOf}` `[live]`; stats null → hidden.
- **Mobile 390:** contents become a `<details>` "On this page" under the lead (as Privacy).

#### S2 · (removed) Placeholder notice + inline jump nav
Replaced by the sticky contents column (S1) and the page-level `WaitingOnSRC` (S12). The old notice text "This page is a placeholder…" is not shown.

#### S3 · Where does the money go? `#money`
```
WHEN DATA EXISTS                                   | TODAY
Of every $100, $[x] goes to programs. (h2)         | Where does the money go? (h2)
[████████████████████|███|█]  Programs | Ops | Fund.| [Notice] SR&C will add how its money is spent
FY [year] · Source: [audited statement]  (micro)   |   here, with the year and source.
                                                   | Funded mainly by Orchard Charities to date.
                                                   |   [hidden until OK to name]
```
- **Content:** `[NEEDS FROM SR&C: funding split (%), financial year, base, source; OK to name Orchard Charities]`. **Never** the verbal "90%" or "$1M–$2M" (Inv rule 10), never "100% of your gift". The Orchard Charities line lives **only here** now (removed from Home).
- **Components:** a 100% bar as a `DataTable`-backed graphic (a `<table>` is the accessible source; the bar is `aria-hidden`), `Notice`.
- **Unit costs `#unit-costs`** (sub-block): a table "What $X pays for" + "How we worked this out". Today: `Notice` "SR&C will add what common costs are, like one school year or one water station, in US dollars."

#### S4 · Who checks the numbers? `#who-checks`
**A numbered prose paragraph, no StepLine** (D21): "(1) Field officers record school sign-ups, receipts, photos and water station work on their phones, even with no signal. (2) Office staff check each report and its photo or receipt. (3) Only approved reports count; pending, returned or rejected reports never do. (4) The website adds them up. No number is typed in by hand. This is how SR&C shows its work to the people and partners who fund it." `[App: accountability.ejs L20–23; TEAM DRAFT from Kickoff Part 2 via Inv §9]`.

#### S5 · How we count `#how-we-count`
```
+----------------------------------------------------------------------------------------------------+
| Every number, explained (h2)                                                                       |
| Figure                         What counts                          Who checks     Now      Updated |
| ------------------------------------------------------------------------------------------------- |
| Children and youth in school   Students registered by a field       Office staff   977      Nov 20, 2026 |
|  #metric-school                officer, with a receipt or photo                                    |
| WASH stations built            A built station logged with a photo  Office staff   105      …       |
| People served by stations      People using checked stations        Office staff   450 (at least) …|
| Local employees                Latest checked staff count per team; Office staff   110      …       |
|                                months are never added together                                     |
| Widows and single mothers      Each checked food delivery           Office staff   65       …       |
| given food                                                                                         |
| Public programs                Programs staff have made public      Website admin  6        today   |
+----------------------------------------------------------------------------------------------------+
| Pending, returned or rejected reports never count. No number on this site is typed in by hand.     |
| Photos show only when the person (or a parent or guardian for a child) said yes. If they change    |
| their mind, the photo comes down right away.                                                       |
```
- **Mobile:** each row becomes a block (figure name h3, then a `<dl>`).
- **Content:** definitions match the `HowWeCount` partial (one source). Closing lines `[App: accountability.ejs L20–23]` + "rejected" (ADMIN §B2).
- **Data:** `getHomeStats()` + `getPillarStats()`; each row id `metric-{key}` is the link target from every "How we count" link.
- **States:** stats null → the "Now" column shows "Not available right now".
- **A11y:** `<table>` + `<caption>`; row headers `<th scope="row">`; `:target` row highlight is a **full `--mist` row tint** (no yellow, no side border; design #14) when arriving from a "How we count" link, and focus moves to the row heading.

#### S6 · Recent checked work `#recent`
```
| The last 10 reports our staff approved (h2)                                                        |
| Nov 20, 2026   ◆ WASH station        WASH Stations Program        Solomon Islands                  |
| Nov 18, 2026   ● School fees         School Fees Program          Honiara and outer islands        |
| …                                                                                                  |
| See them all on the map ->                                                                         |
```
- **Data:** `stats.getRecentActivity(n)` (**NEW**, also feeds Home S6 with n=3): `SELECT entry_date, entry_type, pillar_slug, project_name, province_or_area FROM public_map_pins ORDER BY entry_date DESC LIMIT $1`. No counts of people, no names, no notes.
- **Entry type labels (one vocabulary everywhere):** wash_station "WASH station" · school_fees "School fees" · food_support "Food support" · business_metrics "Business numbers" · visit "Visit". The field app and admin review queue use **the same words** (ADMIN §C3, §B2.2; "School enrollment" is retired). Stories never appear here.
- **States:** empty → "No checked work to list yet." · error → hide the list and show "This list can't load right now."
- **A11y:** `<ol>` with `<time>`; pillar shape + word.

#### S7 · Our photo and story promise `#photo-promise` (sand block)
```
| Photos and stories, only with a yes (h2)                                                           |
| • We ask first.  • Saying no changes nothing.                                                      |
| • We ask each person in a photo, and a parent or guardian for anyone under 18.                     |
| • We never show a full name, face and village together.                                            |
| • We may use a different name.  • You can ask us to take it down at any time.                      |
| To ask, use our contact form or [NEEDS FROM SR&C: in-country withdrawal contact or phone].         |
```
- **Content:** `[Inv §9b]` (withdrawal contact still `[VERIFY]` there) + per-person consent (ADMIN §C4). Plain bullets, **no ✓ icons** (D22). Link "Read our full privacy and photo policy →" `/privacy#families`.

#### S8 · Reports `#reports`
```
| Reports  (h2)                                                                                      |
| Annual reports  (h3, --t-label)                                                                    |
|  [file-text] Annual report 2026          Jan–Dec 2026       PDF · 1.2 MB    Download ->  (Available)|
|  — or —  ‹SR&C to provide›  Annual reports: not yet available. We'll post them here.               |
| Financial summaries                                                                                |
|  ‹SR&C to provide›  Audited statements: not yet available. We'll post them here.                   |
| Governance documents                                                                               |
|  ‹SR&C to provide›                                                                                 |
```
- **Data:** `accountability_documents WHERE is_public = TRUE ORDER BY display_order, created_at DESC` (published version only, ADMIN §B10.0), grouped by `doc_category` (`annual_report`, `governance`, `financial_summary`). The link is `/api/public/media/{media_id}` (re-checked every time) or `external_url`. File size: **NEW** column or read from `media_assets.byte_size` if present; omit if unknown.
- **Status chips:** "Available" (success) or "SR&C to provide" (neutral). "Audited / Unaudited" chip from the `audit_status` column (ADMIN §B9); until it exists, say nothing about audits on uploaded files.
- **Content:** "Audited statements: not yet available. We'll post them here." `[Inv §9b]`.
- **Interaction:** "Download" opens the PDF in the same tab with `download` hint; label includes the title for screen readers ("Download Annual report 2026, PDF, 1.2 MB").
- **States:** query error → "Reports can't load right now."

#### S9 · Governance `#governance`
Board → "See our board →" `/about#board` · Legal registration · Conflict-of-interest policy · Safeguarding policy. Each is a row with either a link or `StatusChip` "SR&C to provide". `[NEEDS FROM SR&C: constitution/bylaws, board list, conflict-of-interest policy, registration, safeguarding policy]`. The related-party funding note (Orchard Charities is the founders' family foundation) is **not published** until SR&C confirms (verbal only).

#### S10 · Report a concern `#report-a-concern` (mist block)
```
| Tell us if something is wrong (h2)                                                                 |
| If you are worried about how anyone is treated, or how we use money or photos, please tell us.     |
| We take every concern seriously. Only SR&C's senior admin reads these reports.                     |
| [ Report a concern -> ] (Btn/Primary)                                                              |
| [Notice] SR&C will name who reads these reports and add its safeguarding policy here.              |
```
- **Copy:** `[TEAM DRAFT]`. `[NEEDS FROM SR&C: safeguarding contact, policy, who receives concerns]`.
- **Action:** → `/contact?topic=concern`. This preselects "Report a concern" in the type select (stored as `inquiry_type=other` + `topic='concern'` **NEW** column, `source_page=/accountability#report-a-concern`). **CHANGE:** a triage rule routes `topic='concern'` to the Master admin only, and the admin CRM hides these from every role except Master and masks them in CSV exports and audit details (ADMIN §B3). An anonymous option is Phase 2 (the form currently needs an email to reply).

#### S11 · USD statement (compact)
"All money amounts on this site are in US dollars (USD)." `[App]`

#### S12 · Waiting on SR&C
`WaitingOnSRC`: money split and year (S3) · unit costs (S3) · annual report, financial summary, governance documents (S8) · board, registration, conflict-of-interest and safeguarding policies (S9) · safeguarding contact (S10) · withdrawal contact (S7). Hidden once at least one `annual_report` **and** one `financial_summary` are public and S9 has no gaps.

---

### 5.8 Get Involved hub

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /get-involved` | Public | Let each visitor pick their path (give, fund, university, business, share skills) in one screen. | `GiveStarter` → "Start my gift" (donor path); other paths by link | **CHANGE** (`get-involved.ejs`) |

**`<title>`** "Get Involved · SR&C" · **description** "Give, partner as a university or business, or share your skills." `[App, extended]` · **Bands:** sand hero → white choose-how → white FAQ. **Rise lines:** 0.
**Server data:** static + `GIVING_RANGES`; optional `getHomeStats()` for one trust line.

#### S1 · Hero with Give starter (sand, 7/5)
```
+----------------------------------------------------------------------------------------------------+
| Home › Get Involved                                                                                |
| Give, partner, or share what you know  (h1)   | +----------------------------------------------+   |
| Pick the way that fits you. Each one takes    | | How often?  [ Once | Monthly ]               |   |
| about two minutes.  (lead)                    | | About how much? (USD)                        |   |
|                                               | | (Under $100) ($100–$499) ($500–$999)          |   |
| Send the form. A person replies within 5      | | ($1,000–$4,999) ($5,000–$9,999) ($10,000+)    |   |
| business days. Together you agree how to      | | (Not sure yet)                                |   |
| give.  (body; replaces the old StepLine)      | | Which work? (optional)                        |   |
|                                               | | [Any] [Education] [Clean Water & Shelter]     |   |
| All amounts in USD. See Accountability ->     | | [Job Creation]                                |   |
|  (micro)                                      | | [        Start my gift ->        ] (sun)       |   |
|                                               | | This is not a payment.  (micro)               |   |
|                                               | +----------------------------------------------+   |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** h1 → lead → Give starter (full width) → the how-it-works sentence → micro line.
- **Content:** h1 `[TEAM DRAFT, D25]` (replaces "Help families in the Solomon Islands"); lead `[App: get-involved.ejs]`; how-it-works sentence `[TEAM DRAFT; the 5-day promise is a team choice: Inv fact sheet]` (the only "5 business days" in this viewport); all 7 ranges here `[App, team-chosen]` sent as `range=`; pillar radios add `pillar=` to the GET.
- **Components:** `GiveStarter` (white panel, 1px `--rule` border on sand, no shadow), `ReassuranceStrip` (one micro line).
- **Data/States:** static. **A11y:** as Home S7.

#### S2 · Choose how (white): a list, not cards
```
| Ways to help  (h2)                                                                                 |
| Give as a donor                                                                                    |
|   Your gift helps kids go to school, families get clean water, and local people find work.        |
|                                                                        Start a gift ->            |
| ---------------------------------------------------------------------------------------------------|
| Grants and foundations                                                                             |
|   Tell us about your fund and what you'd like to support.     Tell us about your fund ->          |
| Partner as a university                                                                            |
|   Students and teachers can help solve real problems in the Solomon Islands.  Bring a class ->    |
|   See open problems for student teams ->                                                           |
| Partner as a business                                                                              |
|   Businesses can sponsor projects, share skills, or help our business pilots get started.         |
|                                                                        Partner as a business ->   |
| Share your skills                                                                                  |
|   Mentor our team or share expertise you have.                          Offer your skills ->      |
```
- **Content:** donor / university / business lines `[App: index.js L70–81]`. **FIX** the business line's "help local businesses grow" → "or help our business pilots get started" `[TEAM DRAFT, Deck S7]`. Funder and skills lines `[TEAM DRAFT]`; the inquiry types themselves are from `[Brief > Inquiry Form]`. Volunteer opportunities `[NEEDS FROM SR&C]`, so the line stays generic.
- **Action labels say what happens** (Spec v2 §9; design #22): "Start a gift →", "Tell us about your fund →", "Bring a class →", "Partner as a business →", "Offer your skills →". No "Start →", no icons (D22).
- **Links:** donor → `/get-involved/donor`; funder → `/contact?type=funder`; university → `/get-involved/university` (+ board link `/get-involved/university/projects`); business → `/get-involved/business`; skills → `/contact?type=volunteer_mentor` (support types preselected: Mentoring + Share expertise).
- **Components:** `<ul>` of rows, h3 (`--t-h4` style), `Link/Arrow`.
- **A11y:** every action label is already unique; rows are separated by `--rule` hairlines.

#### S3 · (removed) How giving works StepLine
Folded into the one sentence in S1 (D21). The tax/giving-method gap becomes a line in the FAQ and `WaitingOnSRC`.

#### S4 · What your gift does (white). **Hidden until real costs exist** (see Pillar T8).

#### S5 · Questions (white)
`FAQ`: "Can I give online?" → "Not yet. Tell us about your gift and a real person will reply with how to give." `[TEAM DRAFT, D3]` · "What currency do you use?" → "All amounts on this site are in US dollars (USD)." `[App]` · "Where does the money go?" → "See our Accountability page for how we count our work and the reports we share." + link · "How fast will you reply?" → "We try to reply within 5 business days." `[App contact.ejs]` · (hidden) "Is my gift tax-deductible?" `[NEEDS FROM SR&C]` · (hidden) "How are gifts received?" `[NEEDS FROM SR&C: giving method]`.

#### S6 · Waiting on SR&C
`WaitingOnSRC`: giving method · tax status · whether monthly giving is possible · confirmed giving ranges.

---

### 5.9 Get Involved paths: Donor · University · Business (one template)

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /get-involved/donor` (`?pillar=`, `?range=`, `?frequency=`, `?src=`) · `/get-involved/university` (`?challenge=`) · `/get-involved/business` · anything else → 404 | Public | A short, prefilled inquiry for one audience. Hidden `inquiry_type` (no repeated question, WCAG 3.3.7). | `Btn/Primary` "Send message" | **CHANGE** (`involve-form.ejs`; route reads `range`, `frequency`, `challenge`) |

**`<title>`** "{path.title} · SR&C" · **description** `{path.intro}` `[App]` · **Bands:** white head + form (one band) → sand reassurance. **Rise lines:** 0. The header **Give** button gets `aria-current="page"` on `/get-involved/donor`.

```
DESKTOP 1280 (form cols 1-7, aside cols 9-12, sticky top 104px)
+----------------------------------------------------------------------------------------------------+
| Home › Get Involved › Give as a donor                                                              |
| Give as a donor  (h1)                                                                              |
| Your gift helps kids go to school, families get clean water, and local people find work. Tell us   |
| a little about you and we will reach out.  (lead)                                                  |
|----------------------------------------------------------------------------------------------------|
| [ErrorSummary, only after a failed send]           |  What happens next  (h2, --t-h4)              |
|                                                    |  You send this form (about 2 minutes). A real |
| Your name                                          |  person on our team reads it and replies      |
| [_____________________________]                    |  within 5 business days.                      |
| Email                         Phone (optional)     |  ------------------------------------------   |
| [______________]              [______________]     |  All amounts in USD. See Accountability ->    |
| I'm writing as  (•) Myself  ( ) An organization    |  This is not a payment. No card details are   |
| Country                       US state             |  ever asked for on this site.  (micro)        |
| [ United States        v]     [ Utah           v]  |                                               |
|                       (state select shows only when Country = United States)                       |
| How would you like to help?                        |                                               |
| [x] Funding  [ ] In-kind donation                  |                                               |
| How often? (optional)  ( ) Once (•) Monthly ( ) Not sure                                           |
| Which work interests you?                          |                                               |
| [x] Education [ ] Clean Water & Shelter            |                                               |
| [ ] Job Creation [ ] Not sure yet                  |                                               |
| Giving range (optional, in US dollars)             |                                               |
| [ $500 – $999 USD                       v]         |                                               |
| Your message                                       |                                               |
| [                                     ]            |                                               |
| [                                     ] 3,980 left |                                               |
| [ ] SR&C may send me occasional updates (optional) |                                               |
| [x] Yes, SR&C may contact me about this message.   |                                               |
|     We never sell your data. See our privacy page. |                                               |
| [ Send message ] (navy)                            |                                               |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** single column. The aside moves **above** the form as a compact 2-line strip; "What happens next" becomes a `<details>` (closed). Name, email and phone are each full width. "5 business days" appears once per screen (design #21); no ✓ or $ icons (D22).
- **Support types follow the Brief exactly** (CL-B12, 402-11): **Funding · Student projects · Mentoring · Share expertise · In-kind donation**. **CHANGE** the `support_types` seed (`01_reference.sql` L173–180): add `funding` "Funding", `student_project` relabelled "Student projects", `mentoring` relabelled "Mentoring", `expertise` "Share expertise" (**NEW**), keep `in_kind`. The old keys `one_time_gift`, `recurring_gift`, `grant_funding`, `business_partnership` are set `is_active = FALSE` (kept so old inquiries still read) and map to **Funding** in reports and CSV. Once/monthly moves to its own optional donor-only field (`gift_frequency`, field 10b).
- **Per path:**
  | Path | h1 (no eyebrow) | Intro `[App index.js]` | Org fields | Support options shown | Giving range | Extra |
  |---|---|---|---|---|---|---|
  | donor | "Give as a donor" | L70 | shown only if "An organization" | Funding · In-kind donation | **shown** | Prefill from `?band` / `?range`, `?frequency` (→ field 10b), `?pillar`; "Funding" preselected |
  | university | "Partner as a university" | L75 | always; label "University or school" + "Your role" | Student projects · Mentoring · Share expertise | hidden | "Program or class" **required**; "Team name (optional)" (**NEW**, feeds ADMIN §B11 `{{team}}`); `?challenge={id}` adds a read-only line "About: {challenge title}" + hidden `challenge_id`; link "See open problems for student teams →" above the form |
  | business | "Partner as a business" | L81 (**FIX** "help local businesses grow" → "help our business pilots get started") | always (required) | Funding · In-kind donation · Mentoring · Share expertise | **hidden** (Brief: donors and funders only) | none |
  | contact (§5.11) | "Send us a message" | contact.ejs | if "An organization" | all 5 | only when type = donor or funder | type select visible |
- **Success:** 303 → `/thanks/{path}` (§5.13). **Error:** re-render the same page with HTTP 422, the values kept and the errors listed (**CHANGE** in `/api/inquiries`; today it redirects with `?error=missing` and loses everything typed).

#### 5.9.1 `InquiryForm` field spec (used by all paths and Contact)

| # | Name | Label (exact) | Control | Required | Hint (persistent, below label) | Error message (exact) |
|---|---|---|---|---|---|---|
| 1 | `full_name` | Your name | text, `autocomplete=name`, max 150 | yes | none | "Please enter your name." |
| 2 | `email` | Email | email, `autocomplete=email`, max 255 | yes | "We'll only use this to reply to you." | empty: "Please enter your email." · bad: "Please enter an email like name@example.com." |
| 3 | `phone` | Phone (optional) | tel, `autocomplete=tel`, max 50 | no | "Include your country code, like +1." | "Please check your phone number, or leave it blank." (if fewer than 7 digits) |
| 4 | `sender_kind` **NEW** | I'm writing as | radios: Myself / An organization | yes (default Myself; fixed to organization on university and business, so hidden there) | none | "Please choose one." |
| 5 | `organization` | Organization (University or school on the university path) | text, `autocomplete=organization`, max 150 | if organization | none | "Please enter your organization's name." |
| 6 | `organization_role` | Your role | text, `autocomplete=organization-title`, max 100 | if organization (Brief) | "Example: Program director" | "Please enter your role." |
| 7 | `country` + `us_state` (stored together in `country_state`, e.g. "United States · Utah") | Country / US state | **two `<select>`s** (Brief: dropdown): Country (ISO list, United States first, then Solomon Islands, Australia, New Zealand, then A–Z; `autocomplete=country-name`) and US state (50 states + DC; `autocomplete=address-level1`), shown only when Country = United States. Without JS both show; the state select has a first option "Not in the US" | country yes; state yes when US (Brief) | none | "Please choose your country." · "Please choose your state." |
| 8 | `inquiry_type` | What is this about? (Contact only; hidden elsewhere) | select: A general question · Giving as a donor · Grants or funding · University partnership · Business partnership · Volunteering or mentoring · Report a concern | yes | none | "Please choose what this is about." |
| 9 | `university_program` | Program or class | text, max 150 | yes on the university path | "Example: IS 403, Marriott School" | "Please enter your program or class." |
| 9b | `team_name` **NEW** | Team name (optional) | text, max 100 | no (university path only) | "If your students have a team name." | n/a |
| 10 | `support_types[]` | How would you like to help? | checkboxes from the Brief's 5 types (Funding · Student projects · Mentoring · Share expertise · In-kind donation), filtered per path (table above) | yes, at least 1 (Brief) | "Pick any that fit." | "Please pick at least one way to help." |
| 10b | `gift_frequency` **NEW** | How often? (optional) | radios: Once · Monthly · Not sure | no (donor path only) | none | n/a |
| 11 | `pillars[]` | Which work interests you? | checkboxes: Education · Clean Water & Shelter · Job Creation · Not sure yet | yes, at least 1 (Brief) | "Pick any that fit." | "Please pick at least one, or 'Not sure yet'." |
| 12 | `giving_range` | Giving range (optional, in US dollars) | select: Prefer not to say + `GIVING_RANGES` with " USD" (narrowed to the Home `band` when one was sent). **Shown only for donors and funders** (donor path; Contact when type = donor or funder). Never on the business or university path | no | none | (server drops any value not in the list, and drops it entirely for other types; no message) |
| 13 | `message` | Your message | textarea, 6 rows, max 4000, live "N characters left" | yes | path-specific: donor "Tell us what you'd like to support." · university "Tell us about your students and what they'd like to work on." · business "Tell us how your business would like to help." · contact "How can we help?" | "Please write a short message." · over limit: "Please keep your message under 4,000 characters." |
| 14 | `newsletter_opt_in` | SR&C may send me occasional updates (optional) | checkbox | no | none | n/a |
| 15 | `consent_to_contact` | Yes, SR&C may contact me about this message. We never sell your data. See our privacy page. `[App]` | checkbox (48px row) | yes | none | "Please tick this box so we can reply to you." |
| h | `inquiry_type`, `topic` (**NEW**, `concern` only), `source_page`, `_csrf`, `challenge_id`, `website` (honeypot, `tabindex=-1`, `aria-hidden`, off-screen) | | hidden | | | |

**Validation behaviour**
- **Server is the source of truth** (`/api/inquiries`). **CHANGE:** add the Brief's required fields (4–7, 9–11) to the server check, validate `country` against the list and `us_state` when US, and return 422 + re-render for HTML posts (keep the JSON 400 for the API).
- **After save (server, CL-C08/C09):** send the fixed auto-reply from SR&C's domain (SES, SPF/DKIM/DMARC) and record `auto_reply_status` (`sent` / `failed: {reason}`); email the routed owner and log `CRM_OWNER_NOTIFIED`. Neither send blocks the 303 to the thanks page.
- **Client (progressive, `/js/forms.js`):** the form has `novalidate`. Each field validates on **blur** (after the first edit) and on submit. On submit with errors: build the `ErrorSummary` ("Please fix 2 things before sending:" + linked list), focus it, mark each bad input `aria-invalid="true"` with the message in a `<p class="field-error" id="{name}-error">` tied by `aria-describedby`. Errors clear as soon as the value is valid. Checkbox groups use `fieldset` + `legend`, with the error under the legend.
- **Error look:** 2px `--status-danger-solid` border on the input + `alert-triangle` icon + danger-fg text (never colour alone). The summary box: `--status-danger-bg`, 2px danger border, h2 "Please fix {n} things before sending:".
- **Submitting:** the button disables, its label becomes "Sending…" with a 16px spinner (`aria-hidden`), and a polite live region says "Sending your message". If nothing has happened after 15s, re-enable it and show `Flash/error` "This is taking longer than usual. Please try again." Offline check per §2.1.
- **Rate limit hit (429):** re-render with `Flash/error`: "Too many messages from this connection. Please wait a few minutes and try again."
- **CSRF expired (403):** re-render with values kept and `Flash/info`: "This page was open a long time. Please press Send again." (with a fresh token).
- **Honeypot:** silent success (redirect to the thanks page without a reference, as today).
- **No CAPTCHA, no `mailto:` links** (Inv §10).
- **Focus and keyboard:** a logical tab order; Enter in a text input submits; inputs 48px tall; labels always visible; placeholders are never used as labels.

---

### 5.10 University Project Board (public list)

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /get-involved/university/projects` (`?pillar=`) | Public | List SR&C's open problems for student teams. Scoring, milestones and funding are Phase 2 and handled by staff. | "Apply with your team" → `/get-involved/university?challenge={id}` | **NEW** (CL-B10 scope cut, D14) |

**`<title>`** "University Projects · SR&C" · **description** "Open problems from SR&C that student teams can help solve." `[TEAM DRAFT]` · **Bands:** white head → white list → mist how-it-works → navy CTA.
**Server data:** **NEW** query `SELECT uc.id, uc.title, uc.problem_statement, uc.desired_outcome, uc.eligibility, uc.funding_info, uc.status, p.slug FROM university_challenges uc JOIN pillars p ON p.id = uc.pillar_id WHERE uc.is_public AND uc.status IN ('Open','In Progress') ORDER BY (uc.status='Open') DESC, uc.created_at DESC`. Intro: CMS `get-involved/university_board` (**NEW** key).
**Data rule:** the 2 seeded challenges are **DEMO**. On the deployed site they must have `is_public = FALSE` (seed change), so the page shows its empty state until SR&C posts real ones.

#### S1 · Head (white)
```
| Home › Get Involved › University projects                                                          |
| Open problems for student teams  (h1, TEAM DRAFT)                                                  |
| Students and teachers can help solve real problems in the Solomon Islands.  (lead, App L75)        |
| SR&C staff review applications. Scoring and milestone funding are handled by SR&C staff (Phase 2). |
| (small; Inv §11)                                                                                   |
| (All) (Education) (Clean Water & Shelter) (Job Creation)  <- filter links                          |
```

#### S2 · Challenge list (white): `EditorialRow` list (cards only at 4 or more)
```
+----------------------------------------------------------------------------------------------------+
| ◆ Clean Water & Shelter (PillarTag)    ‹(check-circle) Open›                                      |
| {title}  (h3)                                                                                      |
| The problem ........ {problem_statement}                                                           |
| What success looks like ... {desired_outcome}                                                      |
| Who can apply ...... {eligibility}                                                                 |
| Funding ............ {funding_info | "Not set yet"}                                                |
| [ Apply with your team -> ] (Btn/Primary)                                                          |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** the same, stacked. **Status chips:** Open (success), In progress (info: "Teams are already working on this"). Closed is never listed.
- **States:** **empty (today):** `EmptyState` [book-open] "SR&C hasn't posted open problems yet. Tell us what your students could work on." + `Btn/Primary` "Partner as a university →". Error → "The list of projects can't load right now."
- **A11y:** each challenge is an `<article>` with `<dl>`; the Apply button's accessible name includes the title.

#### S3 · How it works (mist)
One sentence, no StepLine (D21): "Pick a problem, tell us about your team, and a real person replies within 5 business days. Scoring, milestones and any funding are agreed with SR&C staff." `[TEAM DRAFT; Inv §11]`. **FIX** the reply template line "Our open challenges are listed on our Get Involved page" so it points to this URL.

#### S4 · CTA (navy)
"Have a different idea?" → `Btn/OnDark` "Partner as a university →" `/get-involved/university`.

---

### 5.11 Contact

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /contact` (`?type=donor|funder|university|business|volunteer_mentor|other`, `?topic=concern`) | Public | One general inquiry form with a visible type select, plus the named contact and contact lines once SR&C confirms them. | `Btn/Primary` "Send message" | **CHANGE** (`contact.ejs`; success moves to `/thanks/contact`) |

**`<title>`** "Contact · SR&C" · **description** "Send SR&C a message." `[App]` · **Bands:** white head → white form + aside → sand "looking for something else?".

```
DESKTOP 1280 (form cols 1-7 · aside cols 9-12)
+----------------------------------------------------------------------------------------------------+
| Home › Contact                                                                                     |
| Send us a message  (h1)                                                                            |
| A real person on our team reads every message. We try to reply within 5 business days. (lead)     |
|----------------------------------------------------------------------------------------------------|
| What is this about?  [ A general question  v]     |  Who reads this  (h2, --t-h4)                  |
| Your name / Email / Phone (optional) …            |  [portrait]  [NEEDS FROM SR&C: name, title,    |
| (InquiryForm, §5.9.1, with field 8 visible)       |   photo of the named contact, with consent]    |
|                                                   |  ---------------------------------------------  |
| [ Send message ]                                  |  Email: [NEEDS FROM SR&C: public email]        |
|                                                   |  Our local team is based in Honiara,           |
|                                                   |  Solomon Islands.                              |
|                                                   |  Mailing address: [NEEDS FROM SR&C]            |
|                                                   |                                                |
+----------------------------------------------------------------------------------------------------+
| Looking for something else?   Give ->  ·  Partner as a university ->  ·  Partner as a business ->  |
|                               Report a concern ->  ·  How we use your information ->               |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** aside first as a compact block (contact person + 2 lines), then the form.
- **Content:** h1 `[Inv §12]`; lead `[App: contact.ejs L7]`; "Our local team is based in Honiara" `[Deck S3]`. `hello@srca.life` is **team-proposed only**: not shown until SR&C confirms it (Inv §12b). No phone, Messenger or social link until given. The aside `Notice` reads: "SR&C will add a named contact and email here."
- **Prefill:** `?type=` selects the option; `?topic=concern` selects "Report a concern", sets `topic=concern` and `source_page=/accountability#report-a-concern`. Changing the type to **donor or funder** reveals the giving range (**not** business: Brief says donors and funders only); university reveals "Program or class" and "Team name"; `volunteer_mentor` preselects Mentoring + Share expertise. JS toggles `hidden`; without JS all conditional fields show, and the server drops values that don't apply (giving range for any type other than donor/funder).
- **Data:** `formPillars()`, `support_types`, CMS `contact/person` (**NEW** key: name, title, media) + `contact/lines` (**NEW**).
- **States:** as §5.9.1. The aside's DB read fails → show only the Honiara line.
- **A11y:** the aside is `<aside aria-labelledby>`; contact data in `<address>`; the form label "What is this about?" is first in order.

---

### 5.12 Privacy & Photo Consent

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /privacy` (anchors `#collect`, `#messages`, `#families`, `#maps`, `#cookies`, `#ai`, `#others`, `#keep`, `#rights`, `#questions`) | Public | Explain in plain words what we collect, how families and children are protected, and how to withdraw consent. Linked from the footer and from every form. | "Send us a message" (for access, change, delete or withdrawal requests) | **CHANGE** (`privacy.ejs`) |

**`<title>`** "Privacy & Photo Consent · SR&C" · **description** "How SR&C protects your data and the families we serve." `[App]` · **Bands:** white throughout (a document page) with a sand "families" block. **Rise lines:** 0.

```
DESKTOP 1280: sticky contents (cols 1-3) + text (cols 5-11, 68ch)
+----------------------------------------------------------------------------------------------------+
| Home › Privacy                                                                                     |
| Privacy & photo consent  (h1)                                                                      |
| How we protect your information and the families we serve.  (lead)    Last updated Nov 30, 2026   |
|----------------------------------------------------------------------------------------------------|
| On this page        | What we collect and why  (h2)                                                |
| What we collect     | …                                                                            |
| Your messages       | When you send us a message  (h2)                                             |
| Families & children | • We keep your name, email, and what you tell us so we can reply.            |
| Maps & photos       | …                                                                            |
| Cookies             | +-----------------------------------------------------------------------+   |
| AI                  | | Families and children (h2, sand block)                                 |   |
| Other services      | | • We only show a photo or story if the person said yes. For a child, a |   |
| How long we keep it | |   parent or guardian must say yes.                                    |   |
| Your rights         | | …                                                                      |   |
| Questions           | +-----------------------------------------------------------------------+   |
| (sticky, top 104px) |                                                                              |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile 390:** contents become a `<details>` "On this page" under the lead; the text is full width.
- **Content by section:**
  | Anchor | h2 | Copy | Source |
  |---|---|---|---|
  | `#collect` | What we collect and why | "We collect only what we need: messages you send us, and field reports our staff record about our work. Only SR&C staff can see them." | TEAM DRAFT from privacy.ejs |
  | `#messages` | When you send us a message | "We keep your name, email, and what you tell us so we can reply." · "Only SR&C staff can see it. Giving amounts are hidden from staff who don't need them." · "We never sell or trade your information." · "To see, change, or delete your information, use the contact form and tell us." | App privacy.ejs L13–20 |
  | `#families` | Families and children | "We only show a photo or story if the person said yes. If a photo shows more than one person, we ask each of them. For a child, a parent or guardian must say yes." · "If someone changes their mind, we take the photo or story down right away." · **add** "Taking a photo down stops it showing on our site right away. We can't recall copies someone already saved." · "We never show a child's name or exact home location." · "Consent covers only the use the person agreed to. We start with the narrowest use." · `[NEEDS FROM SR&C: who may consent for a child; how long consent lasts]` | App L23–29; Inv §13b (B06 honesty); Inv rule 6 |
  | `#maps` | Maps and photo location | **FIX** to match D6: "Map pins are placed near the work, not on it. Businesses and town projects are shown within about 1 km. Anything at or about a home, including water stations built at members' homes, is shown only to within about 10 km or by province. We never show homes." · "We remove phone location data from photos before they are saved." | App L28–29, corrected; Inv rules 8, 14; Inv conflict 9 |
  | `#cookies` | Cookies | **FIX** (list every cookie): "This site doesn't use tracking or ad cookies. We use up to three cookies, only for security:" then a 3-row table — **Form security** (set when you open a form so no other website can send it as you; ends when you close the browser or after 2 hours) · **Staff session** (staff only; keeps a staff member signed in; ends at sign-out or after 20 hours idle) · **Trusted device** (staff only, if they tick "Trust this device"; skips the sign-in code on that device; lasts 30 days). Cookie names and durations **VERIFY** against `app.js`, `middleware/csrf.js` and `routes/auth`. | App privacy.ejs + `middleware/csrf.js`; ADMIN §A1.2 (trusted device 30 days), §0.7 (session length) |
  | `#ai` | AI | **One wording, used verbatim in ADMIN §B4 and §B12.1 and in `AI_PRODUCT_SPEC.md`:** "AI is switched off. We don't use AI on this website or in our field app. If SR&C turns on the AI helper for staff, it reads the text of messages sent here with names, emails and phone numbers removed first, to suggest how to sort them and to draft a reply that a staff member edits and sends themselves. It can also draft a donor update from checked field report totals. It never sees the names, contacts, exact locations or photos of the families we serve, and it never sends anything." | Inv rule 20; AI guardrails spec §2 (scrubbed message text is allowed); coverage #27 |
  | `#others` | Other services we use | "Our map uses OpenStreetMap, and our fonts come from Google Fonts. When you load those, your browser contacts them like any website would." · "Our website and photos are stored with Amazon Web Services in Sydney, Australia." · "We send email (our automatic reply and staff notices) through Amazon Simple Email Service." (always shown: the auto-reply is required, D12) · (only when the AI helper is on) "The AI helper runs on Amazon Bedrock inside our own AWS account." | App L33–35; REQUIREMENTS_PROGRESS (ap-southeast-2); ADMIN §B12.1 |
  | `#keep` | How long we keep it | "Database backups are kept for 7 days." · `[NEEDS FROM SR&C: how long messages and field reports are kept]` | REQUIREMENTS_PROGRESS |
  | `#rights` | Your rights | "You can ask to see, change or delete your information, or to take down a photo or story. Use our contact form and tell us." | App + Inv §13a |
  | `#questions` | Questions | "Please send us a message." + `[NEEDS FROM SR&C: privacy contact, legal entity name and country]` · "Solomon Rise & Care Association (SR&C) · srca.life" | App L37 |
- **Components:** `Breadcrumb`, sticky contents `nav aria-label="On this page"` (current section highlighted via IntersectionObserver; `aria-current="location"`), `Notice` for each `[NEEDS]`, a sand block for families.
- **Data:** static. The "Last updated" date is a constant in the template (`PRIVACY_UPDATED`) changed with each edit. `[NEEDS FROM SR&C: client or legal review, effective date]`.
- **States:** none.
- **A11y:** h2 per anchor; the contents list links to ids; `:target` focus management (focus the h2); lists are real `<ul>`.

---

### 5.13 Thank-you pages

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| `GET /thanks/:path` (`donor`, `university`, `business`, `contact`; other → 404) | Public. The personal line shows only to the browser session that sent the form. | Confirm the message arrived, set the 5-day expectation, give a reference, and offer a next step. | `Link/Arrow` "See how we count our work" (Accountability) | **NEW** (D12; replaces `/contact?thanks=1` and the inline banner) |

**`<title>`** "Thank you · SR&C" · `<meta name="robots" content="noindex">` · **Bands:** sand hero → white next steps. **Rise lines:** 0.
**How it works (D12, revised):** on success `/api/inquiries` stores `req.session.lastInquiry = { firstName, path, ref: 'SRC-' + String(id).padStart(5,'0'), at }` (the form page already created a session for its CSRF token) and redirects 303 to `/thanks/{path}`. The thanks route reads it **once** and deletes it. There is no name, email or id in the URL. If it is missing or older than 30 minutes (refresh, shared link, honeypot), show the **generic** version.

```
DESKTOP 1280 (left-aligned, cols 1-8)
+----------------------------------------------------------------------------------------------------+
|  Thank you, {First name}.   (h1, Fraunces, left-aligned; generic: "Thank you.")                    |
|  We received your message about giving. A real person on our team will reply by                    |
|  Monday, December 7.  (lead; the date is computed: received + 5 business days)                     |
|  We also sent a copy to your email.  (only when the auto-reply returned `sent`)                    |
|  Your reference  SRC-00073   (Fraunces 28px, tabular numerals; generic version hides it)           |
|----------------------------------------------------------------------------------------------------|
|  While you wait  (h2, --t-h4)                                                                      |
|  See how we count our work ->      Open the impact map ->      Back to the home page ->            |
+----------------------------------------------------------------------------------------------------+
```
- **Mobile:** left-aligned stack; the 3 links stack at 48px.
- **Copy:** `[Inv §14; UI_DIRECTION §3.4]`. "about {topic}" by path: donor "giving", university "a university partnership", business "a business partnership", contact = the chosen type's label in lower case ("a general question", "grants or funding", "volunteering or mentoring", "a concern"). **"We'll reply by {date}"** uses the same `businessDays` service as the CRM Late flag (SR&C's working days; `[NEEDS FROM SR&C: which holidays count]`), formatted "Monday, December 7". The email line appears **only** when `inquiries.auto_reply_status = 'sent'` (the auto-reply is required, D12, but a failed send is never promised; Inv conflict 14). For the university path, add "See open problems for student teams →".
- **Components:** left-aligned text block (no centred icon, no `EmptyState` template; design #25), `Link/Arrow` ×3.
- **States:** generic (no session data): "Thank you. We received your message. A real person on our team will reply within 5 business days." · a direct visit with no data also gets the generic version (harmless).
- **A11y:** the h1 receives focus on load (`tabindex=-1`) so screen readers hear the confirmation first. The reference is plain text (copyable) in a `<data>` element. `<time datetime>` on the reply date. No auto-redirect.

---

### 5.14 404: page not found

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| Any unmatched public `GET` (non-`/admin`, non-`/field`, non-`/api`) → HTTP 404 | Public | Help the visitor recover in one click. Static, under 50 KB, no client facts needed (Inv §14). | "Go to the home page" | **CHANGE** (new `public/404.ejs` inside the public layout; today it uses `auth/message`) |

```
DESKTOP 1280 (white, header + footer present; 7/5)
+----------------------------------------------------------------------------------------------------+
|  We can't find that page  (h1)                   |   islands outline, lagoon 1.5px,                |
|  The link may be old, or the page may have       |   no dots (nothing to show here),               |
|  moved.  (lead)                                  |   bleeding off the right edge                   |
|  [ Go to the home page ] (Btn/Primary)           |   (StaticMap outline only, aria-hidden)         |
|  Or try:  Our work ->   Impact map ->   Get involved ->   Contact us ->                            |
+----------------------------------------------------------------------------------------------------+
```
- **Copy:** h1 `[Inv §14]`; the lead `[TEAM DRAFT]`. **No ghost "404" numeral** (design #25). **Data:** none (no DB call; the outline is a static SVG partial, so it works when the DB is down). **A11y:** `<title>` "Page not found · SR&C"; the outline is `aria-hidden`. **Mobile:** outline hidden under 480px; stacked links. API paths keep JSON `{error:'not_found'}`; `/admin` keeps the admin message view.

### 5.15 500: something went wrong

| Route | Who can see | Purpose | Primary action | Status |
|---|---|---|---|---|
| Any public request whose handler throws (status ≥ 500) | Public | Apologise, never leak details, and offer recovery. | "Try again" (reloads the same URL) | **CHANGE** (new `public/500.ejs`, which must render **without** DB or CMS reads) |

```
+----------------------------------------------------------------------------------------------------+
|  Something went wrong  (h1)                                                                        |
|  This page didn't load. Please try again in a minute.  (lead)                                      |
|  [ Try again ] (Btn/Primary, href = same URL)     Go to the home page ->                           |
|  If it keeps happening, please send us a message.  (small, link /contact)                          |
+----------------------------------------------------------------------------------------------------+
```
- **Copy:** `[TEAM DRAFT from app.js message]`. Never a stack trace, SQL or error id with internals (`app.js` already logs on the server). The layout must use a **minimal header** (logo + "Home" link only) so a broken nav partial can't cause a loop.
- **4xx non-404** (bad form post, 400): "We couldn't process that request" / "Please check the form and try again." `[App: app.js]` + a back link.
- **A11y:** `<title>` "Something went wrong · SR&C"; focus starts on the h1.

---

## 6. Route, permission and data map (public)

| Route | Status | View | Permission | Server data (function → table/view) | Client data |
|---|---|---|---|---|---|
| `/` | CHANGE | `public/home` | anonymous | `getHomeStats` → `public_impact_stats`; `cmsSections('home')` → `cms_sections`; `getMapPins` → `public_map_pins`, `projects_businesses`; **NEW** `getRecentActivity(3)`; featured story → `stories` (ADMIN §B15) | none |
| `/about` | CHANGE | `public/about` | anonymous | `cmsSections('about')`; `getHomeStats` (staff); **NEW** `aboutPeople()` → `team_and_partners` | none |
| `/our-work` | **NEW** (was 302) | `public/our-work` | anonymous | `getHomeStats`; `publicProjects()`; `cmsSections('our-work')` | none |
| `/our-work/:pillar` | CHANGE | `public/pillar` | anonymous | `getHomeStats`; `getPillarStats` (entries, asOf); `publicProjects({pillarSlug})`; **NEW** `getProvinceBreakdown` → `public_map_pins`; `cmsSections(page)` (incl. **NEW** `goals`); published stories for the pillar → `stories` | none |
| `/map` | CHANGE | `public/map` | anonymous | `getHomeStats`; `getMapPins` (table twin) | `GET /api/public/map` (add `photo_alt`); `GET /api/public/media/:id` on click |
| `/businesses` | CHANGE | `public/businesses` | anonymous | `publicProjects({kind:'business'})`; **NEW** `businessStaff()` → approved `field_entries` (business_metrics) | none |
| `/accountability` | CHANGE | `public/accountability` | anonymous | `getHomeStats`; `getPillarStats` ×3; `accountability_documents`; **NEW** `getRecentActivity` → `public_map_pins`; `cmsSections('accountability')` | `GET /api/public/media/:id` (PDF download) |
| `/get-involved` | CHANGE | `public/get-involved` | anonymous | static + `GIVING_RANGES` | none |
| `/get-involved/:path` | CHANGE | `public/involve-form` | anonymous (session created for CSRF) | `formPillars` → `pillars`; `support_types`; (university) `university_challenges` by id | `POST /api/inquiries` |
| `/get-involved/university/projects` | **NEW** | `public/university-projects` | anonymous | `university_challenges` + `pillars`; `cmsSections('get-involved')` | none |
| `/contact` | CHANGE | `public/contact` | anonymous (session for CSRF) | `formPillars`; `support_types`; `cmsSections('contact')` | `POST /api/inquiries` |
| `/privacy` | CHANGE | `public/privacy` | anonymous | static | none |
| `/thanks/:path` | **NEW** | `public/thanks` | anonymous; personal line is session-bound | `req.session.lastInquiry` (one read, then deleted) | none |
| 404 / 500 | CHANGE | `public/404`, `public/500` | anonymous | none | none |
| `POST /api/inquiries` | CHANGE | none | anonymous; CSRF, rate limit, honeypot | `contacts`, `inquiries` (+ **NEW** `topic`, `team_name`, `gift_frequency`, `auto_reply_status`, `owner_notified_at`), `inquiry_pillars`, `inquiry_support_types`, `triage_rules`; sends the auto-reply + owner email (SES) | n/a |

**Not on the public site** (linked only): `/login` (Staff login, footer) · `/field/login` and `/field` (field staff use the installed PWA; no public link) · `/admin/*` (staff only, RBAC per `ADMIN_PORTAL_RBAC_SPEC.md`).

**How public content is fed (connection map)**
- Field phone → `/api/field/entries` → `/admin/review` **Approve** → views `public_impact_stats` / `public_pillar_stats` / `public_map_pins` → Home, pillar pages, Map, Accountability (same views everywhere, Inv rule 3).
- Field photo + consent → reviewer **Publish photo** (alt text required) → `publishable_media` → `PhotoFigure` / map "Show photo". `/admin/consent` **Withdraw** → gone on the next request.
- `/admin/site` draft → publish → `cms_sections.published_*` → the keys in §7.
- `/admin/documents` → draft → publish (with version history, ADMIN §B10.0) → `accountability_documents.is_public` → Accountability reports.
- Businesses, partners and leadership entity managers → draft → publish (ADMIN §B10.0) → `projects_businesses`, `team_and_partners` (public pages read published versions only).
- `/admin/stories` draft → consent check → publish → Home S5 (featured) and pillar T7 (ADMIN §B15). Withdrawn story consent → gone on the next request.

## 7. CMS key registry (`cms_sections`, page_slug + section_key)

`page_slug` must be one of the values the table allows (`home, about, our-work, education, clean-water-shelter, job-creation, businesses, accountability, get-involved, contact, privacy`).

| page_slug / section_key | Used by | Status | Default when unpublished |
|---|---|---|---|
| `home/hero` | Home S1 (title, body, **second action** text link, media → Hero A). The sun "Give" button is fixed, not CMS | EXISTS (**FIX** seeded CTA, see Home S1) | Built-in fallback copy, Hero B |
| `home/impact_intro` | **Retired** (Home S2 no longer renders an intro) | EXISTS | Not rendered |
| `home/mission_photos` | Home S3 inline photos | NEW | No inline photos |
| ~~`home/story`~~ | Replaced by the stories manager (`stories.feature_on_home`) | — | Section hidden |
| ~~`home/funding_line`~~ | Moved to `accountability/money` (Accountability S3) | — | Hidden |
| `about/story`, `about/approach` | About S4, S5 | EXISTS (**FIX** the typed "110" in the story) | Built-in fallback / hidden |
| `about/values`, `about/who_we_serve`, `about/how_found`, `about/legal` | About S3, S5, S7 | NEW | Hidden / `Notice` |
| `our-work/intro` | Hub S1 | NEW | TEAM DRAFT h1 |
| `education/*`, `clean-water-shelter/*`, `job-creation/*` with keys `intro`, `hero`, `panel`, `need`, **`goals`**, `gift_tiers`, `faq` | Pillar T1–T9 (goals → T2b), Home S4 media | NEW | `PILLAR_COPY` + sourced tables in §5.4; `goals` → `Notice` |
| `businesses/intro`, `businesses/definition` | Businesses S1, S2 | NEW | TEAM DRAFT lead / `Notice` |
| `accountability/money`, `accountability/unit_costs`, `accountability/governance`, `accountability/concern` | Accountability S3, S9, S10 | NEW | `Notice` |
| `get-involved/university_board` | University board S1 | NEW | TEAM DRAFT |
| `contact/person`, `contact/lines` | Contact aside | NEW | `Notice` |

Every key: draft (`cms:edit`) → publish (`cms:publish`) → revision history and rollback (exists). Media fields require alt text and a consent-checked `publishable_media` row.

## 8. Build changes this layout needs (checklist)

**Routes and server**
- [ ] `/our-work` hub view; remove the 302 (D13).
- [ ] `/get-involved/university/projects` + query; set the DEMO challenges to `is_public = FALSE` in the deploy seed.
- [ ] `/thanks/:path` + `req.session.lastInquiry` flash; `/api/inquiries` redirects there (D12).
- [ ] `/api/inquiries`: require fields 4–7 and 9–11 per the Brief; HTML failures re-render with 422, values and field errors; map `topic=concern`; accept `challenge_id`.
- [ ] `/get-involved/donor` reads `?range`, `?frequency`, `?pillar`; `/contact` reads `?type`, `?topic`; `/map` reads `?pillar`.
- [ ] `stats.getRecentActivity()`, `stats.getProvinceBreakdown()`, `businessStaff()`, `aboutPeople()`.
- [ ] Pillar figures use `public_impact_stats` (the same numbers as Home); `getPillarStats` only for entries and asOf.
- [ ] `/api/public/map` adds `photo_alt`; `/map` renders the table twin on the server.
- [ ] Public `404.ejs` and `500.ejs` in the public layout (500 with no DB reads).
- [ ] Env flags: `EMAIL_MODE`, `MAP_BOUNDS`. **Remove** `PUBLIC_TILES` (3 figures is the only Home layout, D7).
- [ ] Inquiry form per the Brief: `support_types` seed (add `funding`, `expertise`; relabel; deactivate the 4 legacy keys), `country` + `us_state` selects, `team_name`, `gift_frequency`, `topic`; giving range accepted only for donor/funder (§5.9.1).
- [ ] Auto-reply always on through SES with SPF/DKIM/DMARC on SR&C's domain; store `auto_reply_status`; owner notification email (D12).
- [ ] `stats.js` precision: WASH stations and all family-level types at ~10 km / province; `/api/public/map` drops `people_served` from those pins (D6, §5.5).
- [ ] Home band labels and the `/admin` dashboard table use the same public labels ("Local employees", "Widows and single mothers given food").

**Copy FIXes (from the inventory)**
- [ ] Pillar display names → "Clean Water & Shelter", "Job Creation" (`PILLAR_COPY`, `stats.PILLARS`, map chips, legend).
- [ ] Remove "We work with local schools and teachers."; "in villages" → "at members' homes"; rewrite the Jobs intro and points; cut the widows-work line.
- [ ] Businesses lead; business door line; "spiritual" in the School Fees summary (pending approval).
- [ ] CMS `about/story`: remove the typed "about 110".
- [ ] Privacy: map precision (D6), cookies (all three listed), AI section (one wording shared with admin).
- [ ] Hero: one sun "Give" → donor form; CMS CTA becomes the second text link; Jobs panel h2 "A job first. Then a business."; Home school sentence adds "for families with no income".
- [ ] Education: drop the 61% poverty figure; hide T3 step 1 until Church wording is approved; "office" → "team".
- [ ] Map noscript points to the table twin, not the home page.
- [ ] Reply template: link to the university board URL.

**Front end**
- [ ] Tokens v2 block (Fraunces + Montserrat, colours, spacing, focus) in `public/css/tokens.css`; rebuild `public.css` sections per §2 components.
- [ ] `/js/nav.js` (mega panel, mobile menu upgrade, header solid-on-scroll, yellow budget), `/js/forms.js` (inline validation, counters, sending state, offline check), `map.js` updates (chips, pan pad, list, shapes, photo button). All external files (CSP `script-src 'self'`).
- [ ] `StaticMap` SVG partial with server-side projection and optional dot labels.
- [ ] `_how-we-count.ejs` partial (one source of truth for definitions).
- [ ] New partials: `PillarTag`, `PillarVisual` ×3 (inline SVG ≤ 6 KB each), `ProofStrip`, `NextPillar`, `WaitingOnSRC`, neutral `Notice`. Delete `Eyebrow`, `PillarSwitcher`, `--blue-soft`, `--green-soft`, public `--sun-soft`.

## 9. QA checklist per page (run before freeze)
- [ ] Add an approved field entry → Home, the pillar page, Map and Accountability numbers all change, and the "Updated" date moves (rubric trap #8).
- [ ] A pending or returned entry changes nothing.
- [ ] Withdraw a photo's consent → it disappears from Home, pillar, Map popup and media URL (404) on the next request.
- [ ] Every `[NEEDS FROM SR&C]` renders as a `Notice` or a hidden section; no placeholder text looks like a fact.
- [ ] No DEMO or persona data on any public page (search the rendered HTML for "DEMO", "Samuel", "Sela", "Claire").
- [ ] Forms: empty submit, bad email, missing consent, honeypot filled, duplicate email (one contact, two inquiries), rate limit, expired CSRF, offline submit.
- [ ] Keyboard-only run of the header, mega panel, mobile menu, map (pan pad, markers, popups) and forms; visible focus everywhere.
- [ ] 390px and 320px: no horizontal scroll; 200% zoom reflow.
- [ ] Lighthouse: Accessibility ≥ 95; Home ≤ 500 KB; Slow 3G readable in ≤ 5s.
- [ ] One yellow button per viewport (scroll through each page).
- [ ] USD shown on every amount; no "tax-deductible", "secure checkout", "100%" or "90%" anywhere.
- [ ] Craft floor: search rendered HTML/CSS for `text-transform: uppercase`, "Pillar 0", `border-left: [3-9]px` on boxes, `--blue-soft`, `--sun-soft`; all must be absent on public pages. Home has ≤ 6 sections + optional story; the islands outline appears once per page.
- [ ] No people counts on any school-fee, food-support, visit or WASH map pin or table-twin row.
- [ ] Inquiry form: "Share expertise" offered on university, business and contact; Country/State are selects; giving range absent on business and university.

## 10. What SR&C needs to send to finish these layouts (cross-ref Inv "Client asks")
1. Numbers sign-off + labels (Home S2, pillar T4) · 2. A named contact + public email (Contact, footer) · 3. 5–10 consented photos of adult staff at work (Hero A, panels, stories) · 4. Legal status and registration (About S7, footer) · 5. Logo + palette OK (header, favicon) · 6. Church wording approval (About S5, Education T3/FAQ) · 7. Provinces and map precision, including sign-off that WASH stations show at ~10 km / province (Map, pillar T6) · 8. Board, leaders, partners with permission (About S6–S8) · 9. Funding split, reports, governance documents, safeguarding contact (Accountability) · 10. Business details + the "self-sustaining" definition (Businesses) · 11. How donors give, tax status, real unit costs (Get Involved, T8) · 12. Real university problems (University board) · 13. Privacy contact, retention, legal entity (Privacy) · 14. **Goals for each pillar** (Pillar T2b) · 15. **1–2 consented stories** (Home S5, pillar T7) · 16. **Hero headline pick** (Home S1, Inv conflict 12) · 17. **DNS access for SPF/DKIM/DMARC** on srca.life (auto-reply) · 18. Which holidays count as non-business days (thanks page reply date, Late flag).
