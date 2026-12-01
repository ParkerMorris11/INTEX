# SR&C UI/UX Direction — Build-Tonight Spec

**Client:** Solomon Rise & Care Association (**SR&C**, `srca.life`)  
**Stack:** One Express + EJS app serving three surfaces: Public Site (`/`), Admin Portal (`/admin`), and Offline-First Field PWA (`/field`)  
**Drop-in tokens:** [`docs/neon-ui/tokens.css`](./tokens.css) · **Responsive mockups:** [`docs/neon-ui/mockups/`](./mockups/)

## TL;DR

- **One brand system, three calm surfaces:** Public (`/`) leads with dated, server-rendered proof and dignified local leadership; Admin (`/admin`) stays 100% zero-JS with crisp status badges, quick filter tabs, and uncluttered review/CRM workflows; Field (`/field`) runs on system fonts under 300 KB with 18 px outdoor typography, 56 px tap targets, and offline-normal UX.
- **Proof, consent, and plain words are UI features:** Every public stat carries an **As of** date and a **How we count** link; every field photo requires a Grade 5 read-aloud consent gate before the camera opens; every status across phone, queue, and CRM pairs an **icon + plain word** (never color alone, never jargon like *Sync*, *Finalize*, or *Pipeline stage*).
- **Highest-leverage fixes tonight:** Merge `tokens.css` to eliminate 3 failing WCAG 1.4.11 input borders (`#9AA3AE`, `#B9C0C9`, `#8A94A3` → `#6E7785`), define missing CSS classes already referenced in EJS (`.conflict-row`, `.differs`, `.span-all`, `.panel-danger`), simplify the 8-link public header into 5 links + 1 green `Get Involved` CTA button, move the review queue's Return form into a zero-JS `<details>` drawer, and add pillar icons + `−/+` steppers + read-aloud consent to `/field`.

---

## 1. Design Principles (One Set per Product)

### 1.1 Public Site (`/`) — *Evidence-First Trust & Dignified Local Voice*
1. **Local people are the heroes.** Headlines, captions, and cards center Solomon Islands staff, builders, teachers, and managers—never overseas saviors and never children as hero imagery.
2. **Every number is live, dated, and auditable.** All 4 verified impact figures (105 WASH stations serving 450+ people, 977 kids in school, 110 local staff, 65 widows/single mothers) render in server HTML with tabular numerals, an `As of` date from the latest approval, and a direct `How we count ›` anchor to `/accountability#how-we-count`. No JS count-ups starting at zero.
3. **Calm hierarchy, zero charity clutter.** Generous whitespace (`--space-6`), 1 px `--line` dividers, a single high-contrast `--green` primary CTA (`Get Involved`), and USD-only dollar ranges. No pop-ups, carousels, countdowns, or unverified seals.
4. **Honest placeholders over invented depth.** Any section SR&C has not supplied yet (financial splits, annual audits, leadership bios) displays a calm `--sun-soft` notice stating *"SR&C will add this here."*

### 1.2 Admin Portal (`/admin`) — *Calm Zero-JS Operational Clarity*
1. **Exception-first triage.** Overdue inquiries (>5 business days without a human reply) and field sync conflicts surface at the top of the dashboard and queues with clear red/amber icon+word badges so non-technical staff immediately know what to do first.
2. **Zero JavaScript, zero accidental clicks.** Every action is a standard HTML `<form method="post">` with CSRF protection. Secondary/destructive actions (Return with note, Delete inquiry, Withdraw consent) sit behind zero-JS `<details>` disclosures or explicit confirm checkboxes so tables stay calm and scannable.
3. **Consent and privacy gates are unmistakable.** Approving numeric counts is visually separated from publishing photos. Receipts, exact GPS, and private notes stay explicitly tagged as internal-only; child photos without guardian consent show a hard red block.
4. **AI ships off and never decides.** Deterministic routing rules always run ($0 cost). Optional Bedrock AI suggestions are clearly labeled `Suggested by AI`, never choose an owner, and never send emails automatically.

### 1.3 Field PWA (`/field`) — *Sunlight-Readable, Offline-Normal, Under-2-Minute Capture*
1. **Offline is normal, never an error.** Never show red `"OFFLINE"` banners or blocking modals. Use a calm neutral slate chip (`--status-neutral-bg` `#E9EEF4` / `--status-neutral-fg` `#334155`) with a cloud icon: *"Saved on phone · 2 waiting to send"*.
2. **Built for cheap Android phones in bright sun.** System fonts (`--font-system`, 0 bytes), warm low-glare `--paper` (`#FAF9F6`) background, `18px` body copy, `2px` `--border-input` (`#6E7785`, 4.30:1 on paper), `48px` minimum tap targets, and `56px` full-width primary action buttons. Total app shell stays under 300 KB.
3. **One screen, Grade 5–7 English, zero jargon.** Replace *"Sync"*, *"Finalize"*, and *"Submit"* with *"Send now"*, *"Saved on phone"*, and *"Save entry"*. Pair every entry type and status badge with a crisp inline SVG icon (2.5 px stroke).
4. **Consent before camera, saving never blocked.** The camera button stays disabled until staff read a 3-line Grade 5 consent script aloud and record adult/guardian agreement—or choose *"Receipt / Place (no people)"*. Weak GPS or lack of photo consent never blocks saving the numeric entry.

---

## 2. Unified Component System

All tokens below live in [`docs/neon-ui/tokens.css`](./tokens.css). Public and Admin load `tokens.css`; Field copies the minimal subset into `field.css` to avoid an extra HTTP request.

### 2.1 Typography, Spacing, Radius & Elevation Tokens

| Category | Token | Exact Value | Usage |
|---|---|---|---|
| **Fonts** | `--font-head` | `"League Spartan", "Montserrat", system-ui, ...` | Weight `700`; Public & Admin headings, stat numerals, `SR&C` wordmark |
| | `--font-body` | `"Montserrat", system-ui, ...` | Weights `400`, `600`; Public & Admin body, UI labels |
| | `--font-system` | `system-ui, -apple-system, "Segoe UI", Roboto, ...` | Field PWA & `/field/login` (0 KB download) |
| **Type scale** | `--text-hero` | `clamp(2.125rem, 4.5vw, 3.125rem)` (34–50 px) | Public Home H1 (`--leading-tight: 1.15`) |
| | `--text-3xl` | `2.25rem` (36 px) | Public subpage H1 |
| | `--text-2xl` | `1.75rem` (28 px) | Section H2, Admin H1 |
| | `--text-xl` | `1.375rem` (22 px) | Card H3, Admin H2, Field H1 |
| | `--text-field` | `1.125rem` (18 px) | Field PWA body & inputs (`line-height: 1.45`) |
| | `--text-base` | `1rem` (16 px) | Public & Admin body (`--leading-body: 1.6`, max `--measure: 64ch`) |
| | `--text-sm` | `0.875rem` (14 px) | Captions, `As of` dates, badges, table metadata |
| **Spacing** | `--space-1`..`--space-6` | `4 / 8 / 16 / 24 / 40 / 64 px` (`0.25–4rem`) | Plus `--space-2-5: 12px`, `--space-7: 88px` |
| **Radius** | `--radius-sm / default / lg / pill` | `6px / 10px / 16px / 999px` | `6px` admin buttons/inputs, `10px` stat cards & field inputs, `16px` editorial cards, `999px` status badges |
| **Elevation** | `--shadow-none / sm / default / md` | Prefer `1px solid var(--line)` over shadows | `--shadow-sm` on cards, `--shadow` on hover/elevated tiles, `--shadow-md` on sticky bars only |
| **Focus** | `--focus` + `--focus-halo` | `3px solid var(--navy)` + `0 0 0 6px var(--sun)` | Mandatory on all `:focus-visible` controls; on navy surfaces use `--focus-on-dark: 3px solid var(--sun)` |
| **Targets** | `--tap-min` / `--tap-field` | `48px` / `56px` | Exceeds WCAG 2.5.8 (24 px); `8px` min gap between interactive controls |

### 2.2 Core Components

#### Buttons
- **Primary (`.btn-primary`):** `background: var(--cta-bg)` (`#1B6B33`), `color: var(--cta-text)` (`#FFFFFF`, 6.57:1), hover `var(--cta-hover)` (`#1E7B3A`), `min-height: var(--tap-min)` (`48px`), `padding: 12px 20px`, `border-radius: var(--radius)`, `font-weight: 600`. Reserved for the ONE primary action per screen/section (`Get involved`, `Approve`, `Save entry`).
- **Secondary (`.btn-secondary`):** `background: var(--white)`, `color: var(--navy)`, `border: 2px solid var(--navy)`, hover `background: var(--mist)`.
- **Danger (`.btn-danger`):** `background: var(--status-danger-solid)` (`#B3261E`, 6.54:1 w/ white), `color: var(--white)`. Used ONLY for irreversible actions (`Withdraw consent`, `Delete inquiry`), always paired with a confirm checkbox.
- **Ghost / Subtle (`.btn-ghost`):** `background: transparent`, `color: var(--text-muted)`, `border: 1px solid var(--border-input)`.
- **Field Primary (`.btn-field-big`):** Full-width (`width: 100%`), `min-height: var(--tap-field)` (`56px`), `font-size: 1.25rem` (`20px`), `font-weight: 700`, icon + label (`10px` gap).

#### Cards
- **Standard Card (`.card`):** `background: var(--surface-card)`, `border: 1px solid var(--border-subtle)`, `border-radius: var(--radius-lg)`, `padding: var(--space-4)`, `box-shadow: var(--shadow-sm)`.
- **Pillar Card (`.card-pillar`):** Adds a `4px` top accent bar using `--pillar-education` (`#0051BA`), `--pillar-water` (`#0A8FC7`), or `--pillar-jobs` (`#1B6B33`) AND a `40×40px` tinted icon badge (`--blue-soft`, `--lagoon-soft`, `--green-soft`) with Lucide SVG (`book-open`, `droplet`, `briefcase`).
- **Danger Panel (`.panel-danger`):** `background: #FFFBFB`, `border: 1px solid var(--status-danger-border)`, `border-left: 5px solid var(--status-danger-solid)`. (Fixes missing class in `crm-detail.ejs`.)

#### Stat Tiles (Shared across Public Home, Pillar Pages, Impact Map & Admin Dashboard)
- **Structure:** Top-aligned pillar icon (`20px`, `aria-hidden="true"`) + bold `--font-head` value (`--text-stat`, `font-variant-numeric: tabular-nums`, `--navy`) + concise Grade 5 label (`--ink`) + optional scope sub-line (`--slate`) + footer micro-row (`As of Nov 2026 · How we count ›`).
- **Grid rule:** Use `.stats-grid` (4 columns at `>= 960px`, 2 columns at `>= 520px`, 1 column at `390px` so long labels never wrap awkwardly) and `.stats-grid--three` (3 columns on pillar pages so there is no orphan 4th column).
- **Accent top border (`4px`):** Tile 1 `--green`, Tile 2 `--blue`, Tile 3 `--lagoon`, Tile 4 `--navy` with subtle `--sun` indicator dot (never yellow text).

#### Unified Badges & Status Vocabulary (Icon + Word Everywhere)
Every status badge uses `border-radius: var(--radius-pill)`, `padding: 3px 10px`, `font-size: var(--text-sm)`, `font-weight: 600`, `display: inline-flex; align-items: center; gap: 6px;`.

| Unified Status | Surfaces | Token Pair (Contrast) | Icon Shape (Lucide) |
|---|---|---|---|
| **Saved on phone** | Field | `--status-neutral-bg` `#E9EEF4` / `--status-neutral-fg` `#334155` (8.88:1) | `cloud` |
| **Sending… (1 of 2)** | Field | `--status-info-bg` `#E6F0FA` / `--status-info-fg` `#0B3A7E` (9.48:1) | `refresh-cw` |
| **Waiting for check** / **Pending** | Field, Admin | `--status-warn-bg` `#FEF3C7` / `--status-warn-fg` `#854D0E` (6.15:1) | `clock` |
| **Approved** / **Published** / **Active** | Field, Admin | `--status-success-bg` `#DCFCE7` / `--status-success-fg` `#166534` (6.49:1) | `check-circle` |
| **Needs help** / **Returned** / **Conflict** / **Late** | Field, Admin | `--status-danger-bg` `#FEE2E2` / `--status-danger-fg` `#991B1B` (6.80:1) | `alert-triangle` / `flag` |
| **Child: guardian OK** | Field, Admin | `--status-warn-bg` `#FEF3C7` / `--status-warn-fg` `#854D0E` (6.15:1) | `shield-check` |
| **SR&C to provide** / **Off** | Public, Admin | `--status-neutral-bg` `#E9EEF4` / `--status-neutral-fg` `#334155` (8.88:1) | `info` |

#### Tables
- Wrapped in `.table-wrap` (`overflow-x: auto`, `background: var(--white)`, `border: 1px solid var(--line)`, `border-radius: var(--radius)`).
- Sticky/crisp headers: `background: var(--navy)`, `color: var(--white)`, `font-size: var(--text-sm)`, `padding: 12px 16px`, `text-align: left`.
- Rows: `padding: 14px 16px`, zebra tint `#F9FAFB`, tabular numerals on count/ID columns.
- **Conflict Diff Rows (`.conflict-row` / `.compare-table tr.differs`):** `background: var(--status-danger-bg)` with a `4px solid var(--status-danger-solid)` left marker and an explicit `(different)` badge so color is never the sole indicator.

#### Forms
- Always visible `<label>` above every control (`font-weight: 600`, `--ink`). Mark *(optional)* fields rather than `*` required asterisks.
- **Never use placeholders as instructions or labels.** Put examples in a persistent `<p class="hint">` (`--slate`, `14px` public/admin, `16px` field) directly beneath the label.
- Input border: **`2px solid var(--border-input)` (`#6E7785`)** everywhere (passes WCAG 1.4.11 at 4.53:1 on white, 4.30:1 on paper). Min height `48px` (`56px` on `/field` primary inputs & `−/+` steppers).
- Inline error summary box at top of form (`role="alert"`, `tabindex="-1"`, `--status-danger-bg`, `2px solid var(--status-danger-solid)`, icon + plain-English fixes).

#### Navigation
- **Public Header:** Sticky white bar with `4px solid var(--sun)` bottom accent stripe. Left: `SR&C` wordmark slot (`SR` navy, `&` green, `C` navy + subtle emblem frame). Center/Right: **5 top links** (`Our Work`, `Impact Map`, `Businesses`, `Accountability`, `About`) + **1 green primary button** (`Get Involved`). (`Contact` lives in the Get Involved page and footer, reducing nav clutter from 8 links to 6 items.) Mobile `< 900px`: zero-JS checkbox toggle with `Menu` + hamburger icon (`48px` target).
- **Admin Sidebar:** `248px` fixed `--navy` left rail with `4px solid var(--sun)` top stripe, `SR&C` wordmark + `Staff portal`, permission-filtered links with **live numeric count pills** on `Review queue` and `Inquiries (CRM)` (showing overdue count in red if > 0), and bottom user box + `Open field app` + `Sign out`. Mobile `< 860px`: collapses cleanly into a compact top bar with a zero-JS `<details>` `Menu` toggle so the main content stays above the fold at `390px`.
- **Field Sticky Top Bar:** `--navy` bar (`4px solid var(--sun)` bottom border) with `SR&C Field` title, right-aligned `Send now` button (`48px` height), and a **persistent second status strip** directly underneath showing the calm neutral slate pill (`cloud` icon + `"Saved on phone · 2 waiting · 310 KB"`).

#### Alerts & Banners
- **Placeholder Notice (`.notice`):** `background: var(--sun-soft)`, `border-left: 5px solid var(--sun)`, `border: 1px solid #E5D48A`, `color: var(--ink)`.
- **Flash Banners (`.flash-success`, `.flash-error`, `.flash-info`):** Paired status bg/fg + leading 20 px SVG icon + `role="status"` or `role="alert"`.
- **Field Offline Strip (`.banner-offline`):** Calm `--status-neutral-bg` (`#E9EEF4`) with `--status-neutral-fg` (`#334155`), `cloud` icon, and message *"No signal right now. Keep working — entries stay safe on this phone."* Never black or red.
- **Session Expired Banner (`.banner-session`):** `--status-warn-bg` (`#FEF3C7`), `4px solid var(--status-warn-border)`, *"Your sign-in ran out. Your 2 entries are safe on this phone."* + `[Sign in again]` button.

#### Empty States
- Never show a blank table or silent `0`. Always render a calm centered or boxed empty state with an icon, a plain-English statement, and the single next action:
  - Review Queue empty: `check-circle` — *"Nothing waiting to check. All field reports are up to date."*
  - CRM Late tab empty: `check-circle` — *"No late inquiries. Every person has a reply within 5 business days."*
  - Field Entries empty: `clipboard` — *"No entries on this phone yet. Tap '+ New entry' to record your first visit."*
  - Public Accountability / Businesses missing data: `info` — *"SR&C to provide"* / *"Not yet reported."*

---

## 3. Page-by-Page Layout Specifications

### 3.1 Public Home (`/`)
- **Goal:** In 10 seconds, a donor or NGO partner (Claire Bennett, fictional) sees local Solomon Islands leadership, 4 live verified numbers with dates, 3 pillars, and one clear path to get involved.
- **Desktop (1280 px) & Mobile (390 px) Flow:**
  1. **Header:** Wordmark slot + 5 nav links + green `Get Involved` CTA button.
  2. **Split Hero (`--navy` band with lagoon+sun 6 px bottom accent):** Left (60%): Eyebrow (`Solomon Islands · Local-Led`), H1 (*"Solomon Islanders building clean water, schooling, and steady jobs."*), Grade 6 subtitle, primary green CTA (`Get involved`) + white-outlined secondary CTA (`See our impact map`). Right (40%): Dignified adult-work **editorial photo frame** (`4:3`, subtle caption bar underneath: *"Consented adult photo slot · Local WASH crew at work — Photo: SR&C staff, shared with permission"*). Stacks vertically on 390 px.
  3. **Live Impact Strip (White band, pulled cleanly below hero):** Heading `Our work so far`, 4-column `.stats-grid` displaying the exact verified Nov 2026 counts (`977` Kids in school · `105` WASH stations / `450+ people served` · `110` Local staff · `65` Widows & single mothers helped), each with pillar icon, `As of Nov 2026`, and `How we count ›` link. Below: 1-line verification note (*"Counted live from field reports checked by SR&C staff. Pending entries are never counted."*).
  4. **Three Pillars (`--mist` band):** 3-column `.card-grid` (1-col at 390 px): **Education**, **Clean Water & Shelter**, **Job Creation** — each with colored top bar, icon badge, bold tagline, 2-sentence plain description, and `Learn about [Pillar] →`.
  5. **Impact Map Preview (White band):** 2-column split card: Left has `Where we work`, privacy note (*"Pins are placed near the community, never on a home, to keep families safe."*), and `Open the impact map` button; Right has a lightweight static SVG Solomon Islands archipelago preview with 3 colored pillar legend dots (no Leaflet loaded on Home!).
  6. **Get Involved Doors (`--mist` band):** 3-column audience cards: **Give as a donor**, **Partner as a university**, **Partner as a business** — plus a thin reassurance strip (*"A real person replies within 5 business days · All amounts in USD · View Accountability ›"*).
  7. **Footer (`--ink` band):** Mission line, 2 link groups (`Our Work / Map / Businesses / About` and `Get Involved / Accountability / Report a concern / Privacy / Staff login`), USD note, and `Solomon Rise & Care Association (SR&C) · srca.life`.

### 3.2 Pillar Page (`/our-work/:slug` — Education, Clean Water & Shelter, Job Creation)
- **Breadcrumb & Pillar Switcher (`--mist` page head):** `Home › Our Work › [Pillar]` + 3 accessible pill links (`Education`, `Clean Water & Shelter`, `Job Creation`) with `aria-current="page"` styled in solid `--navy` with white text.
- **2-Column Intro:** Left: Pillar headline + plain summary + dignified **How it works** 4-step horizontal list (`1. Listen & plan → 2. Build locally → 3. Train & hand over → 4. Check & report`). Right: Consented adult photo slot with standard caption format (`First name, role, Province — Month Year · Shared with permission`).
- **Live Pillar Results (`--mist` band):** Uses `.stats-grid--three` (3 equal columns on desktop, fixing the current empty 4th column): Pillar people/units stat, Checked field reports count, Active public projects count, plus `As of [date] · How we count ›`.
- **Public Projects & Businesses List:** 2-column card grid showing `name`, province pill, and 1-sentence summary. Never shows revenue, exact GPS, or private notes.
- **Bottom CTA Band:** Context-aware button (`Help with Clean Water & Shelter →` linking to `/get-involved/donor?pillar=water-shelter`) + link to `/map`.

### 3.3 Impact Map (`/map`)
- **Page Head (`--mist`):** Title `Where we work`, 2-sentence privacy promise (*"Locations are shown by community (~1 km for water stations and businesses, ~10 km for household visits), never by home."*), and compact live pillar filter chips (`All`, `Education`, `Water & Shelter`, `Local Jobs`) with icons.
- **Interactive Map Container (`.map-box`, `540px` desktop / `360px` mobile):**
  - **Accessible Controls (WCAG 2.5.7 Dragging):** Retain Leaflet `+/−` zoom AND add a compact 4-button directional pan pad (`↑ ↓ ← →`, `44×44px` buttons) in the top-right corner so keyboard/switch users can pan without dragging.
  - **Legend (bottom-left):** Solid white card with `1px solid var(--border-input)`, pairing distinct **marker shape + color + label** (Circle/Blue = Education, Diamond/Lagoon = Water & Shelter, Square/Green = Local Jobs) so color is never the sole cue.
  - **Popup:** Title, pillar badge, province/area, approved units/people count, reported date, and an explicit on-demand `Show photo` button (only rendered when active website consent exists; never auto-downloads images).
- **Accessible Table/List Twin (Directly below map):** Visible by default (not `sr-only`), clean responsive table showing `Place / Project`, `Pillar`, `Area`, `Summary`, and `Reported` date so screen-reader, no-JS, and slow-3G users get identical proof immediately.

### 3.4 Get Involved & Contact (`/get-involved`, `/get-involved/:path`, `/contact`)
- **Door Hub (`/get-involved`):** 3 equal cards with icons (`heart` Give as a donor, `book-open` Partner as a university, `briefcase` Partner as a business). Each card lists 2 plain bullet examples (marked placeholder where SR&C must confirm) and a `Start →` primary button pointing to `/get-involved/donor`, `/get-involved/university`, or `/get-involved/business`.
- **Reassurance Strip (Above every form):** Light `--blue-soft` bar with 3 inline facts: `✓ A real person replies within 5 business days` · `$ All amounts in USD` · `See Accountability ›`.
- **Form Layout (`max-width: 40rem`):** Single-column stack on mobile; 2-column pair for `Your name` + `Email` and `Phone (optional)` + `Organization (optional)` on desktop (`>= 640px`). Hidden `inquiry_type` on door routes (no redundant entry, WCAG 3.3.7). Pillar checkboxes wrapped in `48px`-tall clickable rows. Giving range dropdown strictly in **USD** (`Under $500 USD`, `$500–$2,500 USD`, etc.).
- **Confirmation Banner:** Replaces bare green text with a structured `--status-success-bg` alert box (`check-circle` icon): *"Thank you, [First name]. We received your message about [path]. A real person on our team will reply within 5 business days."*

### 3.5 Admin Dashboard (`/admin`)
- **Header:** `Welcome back, [First name]` + today's date + quick secondary button `View live public site ↗`.
- **Section 1 — Needs Attention Today (Actionable clickable cards, permission-gated):**
  - 4-column responsive grid (2-col tablet, 1-col mobile):
    1. **Field entries waiting** (`clock` amber badge) → `/admin/review`
    2. **Sync conflicts** (`alert-triangle` red left border when > 0) → `/admin/review#conflicts`
    3. **Late inquiries (5+ days)** (`flag` red left border + `Action needed` badge when > 0) → `/admin/crm?overdue=1`
    4. **Open inquiries / Unpublished drafts** (`mail` / `file-text`) → `/admin/crm` or `/admin/site`
- **Section 2 — Live Public Numbers (Same query as `/`):**
  - Heading `What visitors see on srca.life` + `As of Nov 2026` + `Only approved entries count`.
  - Mirrors the exact 4 public stat tiles (`977` Kids in school · `105` WASH stations / `450+` people · `110` Local staff · `65` Widows & single mothers) so staff verify at a glance that public totals match approved records.
- **Section 3 — System & Safety Strip:** Compact 2-column row showing **AI helper status** (`Off · $0/mo` badge + link to `/admin/settings/ai` for Master Admin) and **Backups note** (`--lagoon` left-bordered info box).

### 3.6 Admin Review Queue (`/admin/review`)
- **Header & Status Tabs:** `Review queue` + count summary (`3 waiting · 1 conflict · 2 photos private`). Filter links styled as tabs: `Waiting (3)` · `Conflicts (1)` · `Approved` · `Returned`. Collapsible zero-JS `<details class="help-banner">` explaining numeric approval vs. photo publishing.
- **Conflict Callout (Top of queue when > 0):** Highlighted card/row with red `Conflict` badge, summary of who edited offline, and a clear 3-column comparison table (`Field` · `Phone version` · `Server version (live)`) where differing rows use `.differs` (`--status-danger-bg` + `(different)` tag). Buttons: `Keep server version` or expand `Return to worker`.
- **Entry Review Cards / Clean Table:**
  - Desktop shows a crisp 6-column table (`Entry & Date` · `Pillar / Project & Note` · `Field Officer` · `Count / Receipt` · `Checks & Consent` · `Decision`).
  - **Checks column** uses icon+word pills (`✓ Consent on file`, `▲ Child: guardian OK`, `✕ No consent — photos stay private`).
  - **Decision column** shows ONE prominent green `Approve` button + a compact zero-JS `<details class="return-disclosure"><summary>Return with note…</summary>…</details>` so the return textarea never bloats every row!
  - On `390px` mobile, entries stack as clean self-contained review cards (zero cramped horizontal squeezing).
- **Section 2 — Photos on Approved Entries (`#photos`):**
  - Separate table showing `120px` thumbnail, linked entry, consent scope badge (`Website and donor reports` green / `Donor reports only` amber / `Receipt: never public` grey / `Withdrawn` red), `Public / Private` badge, and alt-text + `Publish photo` or `Make private` control.

### 3.7 Admin CRM List (`/admin/crm`)
- **Header:** `Inquiries` + subtitle (`Replies are due within 5 business days · All amounts in USD`) + right-aligned `Export CSV` button (only visible with `crm:view_financials`, with tooltip/note that exports are audit-logged).
- **Quick View Tabs (Zero-JS GET links):** `Late (n)` (red flag badge when > 0) · `Unassigned (n)` · `Mine (n)` · `All open (n)` · `Closed`.
- **Collapsible "Log an inquiry" Panel (`<details>`):** Uses fixed `.form-grid` with `.span-all { grid-column: 1 / -1; }` so the message textarea spans full width cleanly.
- **Compact Filter Bar:** Inline dropdowns (`Type`, `Status`, `Pillar`, `Owner`) + `Filter` + `Clear`.
- **Inquiries Table:** Columns: `ID & Received` · `Contact & Org` · `Type & Pillar` · `Giving (USD)` (`Hidden` badge if masked) · `Owner` · `Status & Reply Due` (`Late · 7 bus. days` red flag pill or `Due Dec 4` neutral text).

### 3.8 Admin CRM Detail (`/admin/crm/:id`)
- **Header:** `← All inquiries`, `Inquiry #42 · Claire Bennett`, status badge + overdue flag + `Sorted by rules` / `Suggested by AI` badge + `Received … · Reply due by …`.
- **2-Column Layout (`2fr 1fr` desktop, 1-col `< 860px`):**
  - **Left Column (Context & Conversation):**
    1. **Message & Contact Facts Panel:** Message body in `--mist` quote box + clean 2-column `<dl class="facts">` (`Email`, `Phone`, `Organization`, `Type`, `Pillars`, `Giving range (USD)`, `Auto-reply`, `Last staff reply`).
    2. **First Reply Template Panel (MOVED UP from bottom of right rail!):** Editable reply box right below the message so staff read the inquiry and grab/edit their reply immediately, with a clear note (*"Copy into your email client — never sent automatically"*).
    3. **Notes & Reply Log Panel:** Add note textarea + bold checkbox **`I replied to this person (clears the overdue flag)`** + optional `Financial note` checkbox + chronological timeline of notes (`Replied` green badge, `Financial` amber badge).
  - **Right Column (Actions & Metadata):**
    1. **Status & Owner Panel** (combined into one tidy panel, replacing `"Pipeline stage"` with plain `"Status"`).
    2. **Sorting Panel** (Type + Routing pillar; shows `Rules matched: …` or `AI suggested: …` when enabled).
    3. **Contact Details** (collapsed inside `<details>` by default so it doesn't clutter the rail!).
    4. **Danger Zone (`.panel-danger`, Master Admin only):** Permanent delete inquiry with required confirm checkbox and audit note.

### 3.9 Field Entries List (`/field/#/`)
- **Sticky Navy Header:** `SR&C Field` wordmark + right-aligned `Send now` button (`48px`, icon + label).
- **Persistent Status Strip (Always visible below header):**
  - Offline: Calm slate (`--status-neutral-bg`) + `cloud` icon + `"Saved on phone · 2 waiting (280 KB)"`.
  - Sending: Calm info blue (`--status-info-bg`) + `refresh-cw` icon + `"Sending 1 of 2…"` with thin progress bar.
  - Caught up: Calm soft green (`--status-success-bg`) + `check-circle` icon + `"All entries sent · Last sent 2:14 PM"`.
  - Session expired: Amber (`--status-warn-bg`) + `"Sign-in ran out. Your 2 entries are safe."` + `Sign in` button.
- **Primary Action Button (Top of `<main>`):** Full-width `56px` `--green` button: `+ New entry` (`20px` bold).
- **Entries Stack (`My entries`):**
  - Single-column cards (`border: 2px solid var(--line)`, `border-radius: 12px`, `padding: 16px`, `background: var(--white)`).
  - **Card Anatomy:**
    - Row 1: Pillar icon + Bold entry type (`WASH station`, `School enrollment`, `Food support`, `Business numbers`, `Visit`) + right-aligned **single clear status pill** (`cloud` `Saved on phone` · `refresh-cw` `Sending…` · `clock` `Sent · waiting` · `check-circle` `Approved` · `alert-triangle` `Conflict — tap to fix` · `alert-triangle` `Returned — fix`).
    - Row 2: Project/Place + Date + Key number (`Honiara WASH Crew · Nov 30 · 1 station, 18 people`).
    - Row 3 (conditional): Photo count (`📷 1 of 1 photo uploaded`) OR highlighted feedback box (`Admin says: Please check the receipt photo — it is blurry.`).
- **Footer (`--paper`):** `48px`-tall `Only send on Wi-Fi (saves phone data)` checkbox, `Signed in as Samuel Talo`, and `Sign out` link (with unsynced-count guard).

### 3.10 Field New-Entry Form (`/field/#/new`)
- **Single-column vertical flow (`max-width: 640px`, `18px` body, zero placeholders as labels):**
  1. **Back link & Title:** `← My entries` (`48px` tap area) + `New entry` + calm reassurance line (*"Saves on this phone first. Works with no signal."*).
  2. **Step 1 — What are you recording?** 5 large radio tiles (`min-height: 64px`, `border: 2px solid var(--border-input)`, selected state `border-color: var(--green)` + `--green-soft` fill), each with a **24 px Lucide icon** + bold title + 1-line Grade 5 hint (`WASH station`, `School enrollment`, `Food support`, `Business numbers`, `Visit`).
  3. **Step 2 — Project & Date:** Large `56px` native `<select>` for `Project or business` (derives pillar automatically) and `<input type="date">` defaulting to today.
  4. **Step 3 — Type-Specific Counts (with `− / +` steppers!):** Numeric inputs paired with `56×56px` `−` and `+` buttons (`Stations finished`, `People using the station`) so staff don't struggle with small keyboards in sunlight. Money inputs use clear `USD` / currency label.
  5. **Step 4 — Location (Auto-GPS + Place Fallback):** Calm status pill (`✓ GPS ready (±12 m)` or `No GPS yet — type a place name below`) + `Update GPS` secondary button + `Place name` text input with persistent helper text (*"Example: White River community, near church"*).
  6. **Step 5 — Short Note (optional):** `3`-row textarea (`56px+`), helper text above.
  7. **Step 6 — Photos (Consent Gate First!):**
     - Clear navy-bordered `.consent-panel`:
       - **Question:** *"What is in this photo?"* → 3 large `48px` radio rows: `People`, `A receipt (no people)`, `A station or building (no people)`.
       - **When `People` is chosen:** Displays a highlighted **Read-Aloud Script Box** (`--sun-soft` fill, `4px solid var(--sun)` left border):
         > **Read this out loud first:**  
         > *"Anyone may see this photo. Saying no is OK. Nothing changes for you."*
       - Agreement checkbox (`48px` row, `28px` checkbox) + `Person's name` + `Under 18?` toggle revealing **Guardian block** (`Guardian agrees` checkbox + `Guardian name` + `Relationship`) + **Where may SR&C use this photo?** defaulting to the narrowest scope (`Only inside SR&C`).
       - **`Take photo`** (`56px` primary button) stays disabled with plain explanation (*"Finish consent above to open the camera"*) until valid; *"No photo is fine — your entry still counts."*
  8. **Sticky/Bottom Action Bar:** Full-width `56px` green `Save entry` button + secondary `Cancel` button.

---

## 4. Key User Flows (End-to-End)

### Flow A: Field Entry → Office Review → Live Public Stat & Impact Map

```text
[1. FIELD PHONE (/field/#/new)]  (Offline OK)
  Samuel taps "+ New entry" → picks "WASH station" (droplet icon)
  → picks project, enters 1 station / 18 people via −/+ steppers
  → auto-GPS locks (±14 m) or types place name
  → opens Photo consent gate → reads script aloud OR picks "Station (no people)"
  → takes photo (resized on-device to ≤1280px, ≤300 KB JPEG, EXIF GPS stripped)
  → taps "Save entry" → stored in IndexedDB with UUID
        │
        ▼ (Status on phone: [cloud] Saved on phone · 1 waiting · 180 KB)
[2. SYNC AT CHURCH WI-FI (/field/#/)]
  Phone detects Wi-Fi / Samuel taps "Send now"
  → Stage 1: Sends tiny JSON metadata (<5 KB) idempotently by client_submission_id
  → Stage 2: Uploads compressed photo via presigned/multipart photo_uuid
  → (If server has newer version_number → HTTP 409 Conflict → stacked "Phone vs Server"
     picker on phone; neither version is lost)
        │
        ▼ (Status on phone: [clock] Sent · waiting for check)
[3. ADMIN REVIEW QUEUE (/admin/review)]  (Zero-JS POST)
  Office reviewer sees badge "Review queue (1)" in sidebar + Dashboard To-Do card
  → Checks count, project, and consent badges
  → Clicks "Approve" (writes audit_log, sets review_status = 'approved')
     ├─ Option B: Opens "Return with note" → entry returns to Samuel's phone with note
     └─ Photo Publishing (separate gate): Field Publisher enters alt text + clicks
        "Publish photo" ONLY if consent allows website_and_donor_reports (and guardian OK if minor)
        │
        ▼ (Instant PostgreSQL recalculation; Status on phone updates to [check] Approved)
[4. LIVE PUBLIC SITE (/ & /map)]
  - Home & Pillar stat tiles immediately include the approved count + updated "As of" date
  - /map plots a rounded (~1 km) community pin; popup shows "Show photo" ONLY if published
  - Consent Withdrawal (/admin/consent): 1-click + confirm checkbox immediately hides
    photo everywhere, blocks direct image URLs (Cache-Control: no-store), and logs audit row
```

### Flow B: Public Inquiry → CRM Triage → Human Reply & SLA Clear

```text
[1. PUBLIC DOOR (/get-involved → /get-involved/business)]
  Claire Bennett (fictional NGO/business partner) sees 3 audience doors
  → taps "Partner as a business" → arrives at form with inquiry_type="business" pre-set
  → sees reassurance strip ("Real person replies in 5 business days · USD")
  → ticks "Clean Water & Shelter", selects USD range (optional), writes message, consents
  → clicks "Send message" (plain HTML POST to /api/inquiries; silent honeypot check)
        │
        ▼ (Confirmation banner repeats 5-business-day promise; fixed auto-reply sent)
[2. SERVER TRIAGE & DEDUPE]
  - Exact trimmed lowercase email dedupes into `contacts` + creates new `inquiries` row
  - Deterministic routing rules assign default owner (always runs, $0)
  - If Master Admin opted into AI Helper: scrubbed text (no name/email/phone) suggests
    type/pillar/spam badge; AI never picks owner and never sends email
  - 5-business-day overdue timer starts (auto-reply does NOT stop the clock)
        │
        ▼ (Dashboard & CRM sidebar show open count; after 5 bus. days → red "Late" flag)
[3. ADMIN CRM (/admin/crm → /admin/crm/:id)]
  Staff clicks "Late" or "All open" quick tab → opens Inquiry #42
  → Reads message + facts (giving range masked if user lacks crm:view_financials)
  → Copies/edits First Reply Template directly below message → emails Claire
  → Logs short note + ticks "I replied to this person (clears the overdue flag)"
  → Updates status from "New" → "Contacted" (audit logged; overdue flag clears)
```

---

## 5. Accessibility & Low-Bandwidth Checks (WCAG 2.2 AA)

| Check | Requirement | SR&C Implementation |
|---|---|---|
| **1.4.3 Text Contrast** | ≥ 4.5:1 normal, ≥ 3:1 large | `--ink` on white 17.8:1; `--navy` 10.9:1; `--blue` 7.3:1; `--green` 6.6:1; `--slate` 6.0:1; `--sun` **never** text on white (1.43:1) |
| **1.4.11 Non-Text Contrast** | ≥ 3:1 borders & icons | `--border-input: #6E7785` = **4.53:1** on white, **4.30:1** on paper (fixes 3 failing borders in current `app/`) |
| **1.4.1 Use of Color** | Never color alone | Every status badge, map pin legend, conflict diff row, and alert uses **icon shape + text label** |
| **2.4.7 & 2.4.11 Focus Visible** | Visible & unobstructed | `3px solid #0B3A7E` + `6px #FCD116` outer halo across ALL 3 products (including `/field`); `scroll-margin-top: 84px` so sticky headers never obscure focused fields |
| **2.5.7 Dragging Movements** | Non-drag alternative | `/map` adds `↑ ↓ ← →` pan buttons alongside `+/−` zoom; CRM uses `<select>` status dropdowns (no drag-only boards) |
| **2.5.8 Target Size** | ≥ 24×24 px | `48×48px` minimum across Public & Admin (`56px` primary buttons/steppers in Field), `8px` min spacing |
| **3.3.1 / 3.3.3 / 3.3.7 / 3.3.8** | Errors, no redundancy, auth | Plain-English inline error boxes; hidden `inquiry_type` on door forms; password paste + `autocomplete="one-time-code"` + `inputmode="numeric"` on MFA; zero CAPTCHAs |
| **Grade 5–7 Reading Level** | ≤ 15 words/sentence | Replace *Sync* → *Send*, *Pipeline stage* → *Status*, *Finalize* → *Save entry*, *Beneficiaries* → *Families/Students* |
| **Performance Budget** | `/field` < 300 KB; `/` < 500 KB | System fonts + inline SVGs in `/field` (0 external font requests); Leaflet loaded only on `/map`; photos compressed on-device to ≤ 300 KB JPEG with EXIF stripped |

---

## 6. Top 10 UI Fixes for the Current `app/` Pages (Ranked by Impact)

| Rank | File(s) | Current Problem | Concrete Fix Tonight |
|---|---|---|---|
| **1** | [`app/public/css/tokens.css`](/Users/parkermorris/Documents/Personal/INTEX/app/public/css/tokens.css), [`app/public/css/admin.css`](/Users/parkermorris/Documents/Personal/INTEX/app/public/css/admin.css), [`app/field-app/css/field.css`](/Users/parkermorris/Documents/Personal/INTEX/app/field-app/css/field.css), [`app/src/views/layouts/fieldLogin-top.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/layouts/fieldLogin-top.ejs) | **3 WCAG 1.4.11 contrast failures + missing semantic tokens:** Input borders `#9AA3AE` (2.55:1), `#B9C0C9` (1.83:1), and `#8A94A3` (2.91:1) fail 3:1; hardcoded hexes drift across files; `field.css` focus ring uses low-contrast `--lagoon` (3.64:1). | Merge [`docs/neon-ui/tokens.css`](./tokens.css) into `app/public/css/tokens.css`. Update all input borders to `2px solid var(--border-input)` (`#6E7785`, 4.53:1) and align `field.css` + `fieldLogin-top.ejs` focus rings to `3px solid #0B3A7E` + `0 0 0 6px #FCD116`. |
| **2** | [`app/public/css/admin.css`](/Users/parkermorris/Documents/Personal/INTEX/app/public/css/admin.css) (referenced by [`review.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/admin/review.ejs), [`crm.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/admin/crm.ejs), [`crm-detail.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/admin/crm-detail.ejs)) | **5 undefined CSS classes break key admin layouts:** `.conflict-row`, `.compare-table tr.differs`, `.span-all`, `.panel-danger`, and `.review-thumb` are used in EJS markup but have zero rules in `admin.css`—so conflict diffs aren't highlighted and the CRM message box is squished to 200 px! | Add rules in `admin.css`: `.span-all { grid-column: 1 / -1; }`, `.compare-table tr.differs { background: var(--status-danger-bg); font-weight: 600; }`, `.conflict-row td { background: #FFF8F6; border-left: 4px solid var(--status-danger-solid); }`, `.panel-danger { border: 1px solid var(--status-danger-border); border-left: 5px solid var(--status-danger-solid); }`, and `.review-thumb { border-radius: 6px; border: 1px solid var(--line); }`. |
| **3** | [`app/src/views/admin/review.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/admin/review.ejs), [`app/public/css/admin.css`](/Users/parkermorris/Documents/Personal/INTEX/app/public/css/admin.css) | **Cramped Review Queue table:** Every row renders a full Return label + text input + button inside column 7, creating tall, noisy rows and inviting mis-clicks next to `Approve`. | Keep `Approve` prominent and wrap `.return-form` inside a zero-JS `<details class="return-disclosure"><summary class="btn btn-ghost btn-small">Return with note</summary>…</details>`. Add `Waiting / Conflicts / Photos` jump tabs at top. |
| **4** | [`app/src/views/layouts/public-top.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/layouts/public-top.ejs), [`app/public/css/public.css`](/Users/parkermorris/Documents/Personal/INTEX/app/public/css/public.css) | **Unfocused 8-link public header:** `Get Involved` looks identical to 7 other plain links, and 8 items wrap awkwardly around 900–1024 px. | Trim top nav to 5 text links (`Our Work`, `Impact Map`, `Businesses`, `Accountability`, `About`) + style `Get Involved` as a solid `--green` `.btn-primary` CTA (`min-height: 44px`). Keep `Contact` in the footer and `/get-involved`. |
| **5** | [`app/src/views/public/home.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/public/home.ejs), [`app/public/css/public.css`](/Users/parkermorris/Documents/Personal/INTEX/app/public/css/public.css) | **Text-only hero & undated stat tiles:** Hero lacks a dignified adult-work visual slot and uses helper-centered copy (`"Helping families..."`); stat tiles lack pillar icons, `tabular-nums`, and per-tile `How we count ›` links; inline `style=""` overrides exist on lines 21 & 42. | Adopt the 2-column split hero with a captioned consented-adult photo slot, local-led headline, `font-variant-numeric: tabular-nums`, inline SVG pillar icons on `.stat`, a `How we count ›` link to `/accountability#how-we-count`, and remove inline `style=""` attributes. |
| **6** | [`app/field-app/js/form.js`](/Users/parkermorris/Documents/Personal/INTEX/app/field-app/js/form.js), [`app/field-app/css/field.css`](/Users/parkermorris/Documents/Personal/INTEX/app/field-app/css/field.css) | **Missing read-aloud consent script, icons, and number steppers:** Consent card lacks the Grade 5 read-aloud prompt; placeholders vanish on focus; numeric fields lack `−/+` tap steppers; entry-type tiles have no icons. | Add the `--sun-soft` read-aloud script box inside `buildConsentPanel()`; replace `placeholder` hints with persistent `.help` lines; add `56px` `−/+` buttons beside `people_served` & `units_count`; add inline SVG icons to `.type-tile`. |
| **7** | [`app/field-app/js/app.js`](/Users/parkermorris/Documents/Personal/INTEX/app/field-app/js/app.js), [`app/field-app/index.html`](/Users/parkermorris/Documents/Personal/INTEX/app/field-app/index.html), [`app/field-app/css/field.css`](/Users/parkermorris/Documents/Personal/INTEX/app/field-app/css/field.css) | **Jargon & harsh offline banner in Field PWA:** Uses `"Sync now"`/`"Synced"`, stacks two separate text-only badges with zero icons, and renders offline mode as a harsh pure-black (`--ink`) banner. | Switch copy to plain English (`Send now`, `Saved on phone`, `Sending…`, `Sent · waiting`, `Approved`, `Needs help`), add inline SVG status icons to every badge, and style `.banner.offline` with calm neutral slate (`#E9EEF4` bg / `#334155` text + cloud icon). |
| **8** | [`app/src/views/admin/crm.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/admin/crm.ejs), [`app/src/views/admin/crm-detail.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/admin/crm-detail.ejs) | **Buried reply workflow & missing quick views:** Staff must filter manually to see Late/Unassigned inquiries; on detail pages the First Reply Template sits at the bottom of the right column below Contact Details; uses jargon `"Pipeline stage"`. | Add zero-JS quick-view tabs (`Late`, `Unassigned`, `All open`) above the CRM filter bar. On `crm-detail.ejs`, move `First reply template` into the left column right under the message, rename `"Pipeline stage"` → `"Status"`, and collapse `Contact details` into `<details>`. |
| **9** | [`app/src/views/public/map.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/public/map.ejs), [`app/public/js/map.js`](/Users/parkermorris/Documents/Personal/INTEX/app/public/js/map.js) | **Missing map pillar filters, non-drag pan controls & shape legend:** Users cannot filter pins by pillar; keyboard/non-drag users cannot pan (WCAG 2.5.7); legend uses color-only circles despite the code comment. | Add pillar filter buttons above `#impact-map`, add a `↑ ↓ ← →` pan control group inside Leaflet, pair distinct marker shapes (circle / diamond / square) in the legend, and render `#map-list` as a visible scannable table twin with pillar badges. |
| **10** | [`app/src/views/public/pillar.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/public/pillar.ejs), [`app/src/views/layouts/admin-top.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/layouts/admin-top.ejs), [`app/src/views/public/_inquiry-form.ejs`](/Users/parkermorris/Documents/Personal/INTEX/app/src/views/public/_inquiry-form.ejs) | **Layout mismatches & missing trust cues:** `pillar.ejs` renders 3 tiles inside a 4-column `.stats-grid` (orphan empty slot); `admin-top.ejs` dumps all 9 sidebar links open on 390 px phones; `_inquiry-form.ejs` lacks the 5-day USD reassurance strip and styled alert box. | Add `.stats-grid--three` (`repeat(3, 1fr)`) for `pillar.ejs`; wrap mobile admin sidebar nav in a collapsible `<details>` below `860px` with live queue/late counts; add the `--blue-soft` 5-day USD reassurance strip and boxed icon alerts to `_inquiry-form.ejs`. |
