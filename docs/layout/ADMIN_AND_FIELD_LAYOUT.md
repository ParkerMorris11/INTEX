# SR&C Staff Layout: Sign-in, Admin Portal, Field App

_Last updated: 2026-11-30 (rev 2: coverage + design critiques applied) · Build blueprint for the non-public surfaces of the one Express + EJS app (`/login`, `/mfa/*`, `/admin/*`, `/field/*`). Owners: Parker (auth, roles, AI, audit, infra), Spencer (admin, CRM, CMS, data), James (field, sync, photos), Liam (brand tokens). The public site layout is a separate doc. Index: `docs/WEBSITE_LAYOUT.md`._

## TL;DR
- **30 screens in 3 parts:** sign-in (6, incl. grader accounts), admin (18, permission-gated, no JavaScript) and the field app (6 hash routes, under 300 KB, system fonts). Every screen gives its route, who can see it, its purpose, its one primary action, then a section-by-section wireframe with copy, components, data source, states and accessibility.
- **Rev 2 closes the Brief gaps:** the editor role can now approve field entries; review has **Reject**, **Undo approval** and audited edit/delete; the CRM adds extra contacts, owner emails, a required auto-reply and AI **likely value + suggested owner + draft reply**; new **Donor updates** and **Stories** screens; story and multi-person photo consent; draft → publish + history for business profiles, team, partners and documents; field app gains install, persistent storage, auto-send and update-safety rules, with Wi-Fi-only **off** by default.
- **Calmer and more consistent:** primary buttons are **navy** (green is only success and Job Creation); one shared token ramp (`--canvas`, `--rule`); no one-sided border bars, no uppercase labels, no tile grids ("Needs you" is a ranked list); staff copy says "your SR&C admin", never a team member's name. Numbers come from live SQL only; client gaps are `[NEEDS FROM SR&C: ...]` (§D2).

---

## 0. How to read this doc

### 0.1 Source tags
| Tag | Means |
|---|---|
| `[INV §n]` | `docs/SITE_CONTENT_INVENTORY.md`, section n (or "rule n", "fact sheet", "conflict n") |
| `[SPEC2 §n]` | `docs/design/research/SRC_DESIGN_SPEC_V2.md` |
| `[STUDY]` | `docs/design/research/NONPROFIT_SITE_STUDY.md` |
| `[NEON §n]` | `docs/neon-ui/UI_DIRECTION.md` (component system) |
| `[APPSTR]` | `docs/archive/sol-plan/APP_STRUCTURE.md` (routes, permissions, flows) |
| `[RBAC §n]` / `[FIELD §n]` / `[AI §n]` | James's specs in `docs/specs/` |
| `[RUBRIC]` | `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md` |
| `[APP file:line]` | Copy or behavior that already exists in `app/` (keep it) |
| `[NEW]` | A route, column, parameter or control this doc proposes. Not built yet. |
| `[NEEDS FROM SR&C: ...]` | Client-owned content. Render the visible placeholder, never a guess. |

### 0.2 Wireframe legend
```
[ Button ]  primary (navy)         [ Button ]~  secondary (navy outline)     [ Button ]!  danger (red)
[____________]  text input         [ Choose…      v]  select                 [x] / [ ]  checkbox
( ) / (•)  radio                   ▸ Summary  closed <details>               ▾ Summary  open <details>
‹Badge›  status pill (icon+word)   {{value}}  server-rendered live value     ↗  opens new tab
│  hairline column rule            ═══  4px sun stripe                        ⟋  rise-line motif
```
Desktop wireframes are drawn for a **1280px** window (sidebar 248px + main 1032px). Each section has a short **Mobile 390** note: what stacks, hides or moves.

### 0.3 Visual system for staff surfaces

The public site follows SPEC2 (Fraunces + Montserrat, rise line). Staff surfaces reuse the same brand but stay calm and operational, using the Neon tokens (`docs/neon-ui/tokens.css`) [NEON §2].

| | Sign-in pages (`/login`, `/field/login`, `/mfa/*`) | Admin (`/admin/*`) | Field app (`/field/*`) |
|---|---|---|---|
| Fonts | System stack only (0 KB) [APP fieldLogin-top.ejs] | **Montserrat** 400/600/700 for all UI and body (16px). **Fraunces 600** only for the page `h1` (32px) and stat numerals, the same two files the public site already caches. League Spartan is dropped from live text [SPEC2 §2]. | System stack only, 18px body [FIELD §1.2] |
| Page weight | < 30 KB, inline CSS, no images, no JS | No JavaScript at all (forms post) [NEON §1.2] | Whole app shell < 300 KB [NEON §1.3] |
| Canvas | `--canvas` #F4F6F8 | `--canvas` page, `--white` panels with 1px `--rule`, no shadows except the sticky top bar (`--shadow-md`) | `--paper` #FAF9F6 (low glare) |
| Brand bar | Navy header, 4px `--sun` bottom stripe | Navy sidebar, 4px `--sun` top stripe | Navy header, 4px `--sun` bottom stripe |
| Primary button | **Navy** `--navy` #0B3A7E, white text (10.9:1), full width | **Navy**, 48px tall, one per panel; hover `--navy-deep` | **Navy**, full width, **56px** tall, 20px bold |
| Green `--green` #1B6B33 | — | **Only** success status and Job Creation coding. Never a button | Same |
| Secondary | — | White, 2px navy border, navy text | Same, 56px |
| Danger | — | `--status-danger-solid` #B3261E, white text, always behind a confirm tick box | Not used (field never deletes server data) |
| Inputs | 2px `--border-input` #6E7785 (4.53:1) | Same, 48px tall, radius 6px | Same, 56px tall, radius 10px |
| Focus | `3px solid --navy` + `0 0 0 6px --sun` halo [NEON §2.1] | Same; on navy: `3px solid --sun` | Same |
| Sun yellow | Stripe + focus halo only | Stripe + focus halo only. **Never text, never a button.** [SPEC2 §3] | Stripe, focus halo, consent read-aloud box (full `--sun-soft` fill + 1px `--sun` border all round; the only `--sun-soft` use anywhere) |
| Labels | Sentence case | Sidebar group labels and section labels: Montserrat 600, 15px, sentence case, `--ink-2` (white 75% on navy). **No uppercase** | Step titles: sentence case, bold 18px ("1. What are you recording?") |
| Borders | — | **No one-sided bars** (no 3–5px left/top stripes on rows, banners, notes or tiles). Emphasis = full 1px border + tint + leading icon | Same |

**One token file (design #28):** public, admin and field share `app/public/css/tokens.css` with a single neutral ramp: `--white`, `--paper`, `--canvas` (#F4F6F8, staff page background; was admin `--mist`), `--mist` (#EAF4F9, public only), `--rule` (#D9DEE5; replaces admin `--line`), `--border-input`, `--ink`, `--ink-2`. The same name never means two colours. Selected states use a navy border + `--canvas` fill.

**Primary is navy everywhere (design #27):** this matches the public site (PUBLIC D2: navy = Submit) and stops the Approve button colliding with the green Job Creation pillar dot in the review queue.

**Conflict resolved here:** SPEC2 §9 says the focus ring is 3px lagoon. Staff surfaces keep the Neon navy + sun halo because it was contrast-checked on white, canvas and paper. The public site uses the same (PUBLIC D9).

### 0.4 One status vocabulary (icon + word, never color alone) [NEON §2.2, INV §16, rule 18]

| Meaning | Field app word | Admin word | Badge tokens (bg / fg) | Lucide icon |
|---|---|---|---|---|
| Stored on the phone, not sent | **Saved on phone** | — | neutral #E9EEF4 / #334155 | `cloud` |
| Sending now | **Sending…** (`Sending 1 of 3`) | — | info #E6F0FA / #0B3A7E | `refresh-cw` |
| On server, review pending | **Sent, waiting for check** | **Waiting** | warn #FEF3C7 / #854D0E | `clock` |
| Approved | **Approved** | **Approved** | success #DCFCE7 / #166534 | `check-circle` |
| Returned / conflict / photo error | **Needs help** + reason line | **Returned** / **Conflict** | danger #FEE2E2 / #991B1B | `alert-triangle` |
| Rejected (will not count, not to be resent) | **Not accepted** + reason line | **Rejected** | neutral #E9EEF4 / #334155 | `x-circle` |
| Inquiry 5+ business days with no human reply | — | **Late** | danger | `flag` |
| Website copy | — | **Draft** (warn) · **Live** (success) · **Never published** (neutral) · **Hidden** (neutral) | as listed | `file-text` / `globe` / `eye-off` |
| Photo visibility | — | **Public** (success) · **Private** (neutral) | | `globe` / `lock` |
| Consent | — | **Active** (success) · **Withdrawn** (danger) · **Child: guardian OK** (warn) | | `shield-check` |
| Auto-reply / owner email | — | **Auto-reply sent** (success) · **Auto-reply failed** (danger) · **Owner emailed** (neutral) | | `mail` |
| Story | — | **Draft** (warn) · **Live** (success) · **Consent withdrawn** (danger) | | `book-open` |
| Masked money | — | **Hidden** (neutral) + sr-only "needs donor access" | | `lock` |
| AI | — | **Off** (neutral) · **Ready** (success) · **Unavailable, using rules** (warn) · **Monthly limit reached** (danger) [APP settings-ai.ejs] | | `cpu` |
| Placeholder | — | **SR&C to provide** (neutral) | | `info` |

Badge spec: pill radius 999px, `padding: 3px 10px`, 14px/600, `inline-flex`, 14px icon with `aria-hidden="true"`; the word is the accessible name.

Jargon ban for every staff screen: say **Send** (not Sync), **Status** (not Pipeline stage), **Save entry** (not Submit/Finalize), **families / students / workers** (not beneficiaries) [INV rule 5, NEON §5]. Today's field app still says "Sync now", "Synced" and "Syncing" [APP field-app/js/app.js]; this doc replaces them.

### 0.5 Standard states (apply to every section unless the section says otherwise)

| State | Admin (server-rendered, no JS) | Field app (offline-first JS) |
|---|---|---|
| **Loading** | No spinners. The server renders the full page. A query that fails renders that block with `–` values and an inline note: "We couldn't load this part. Refresh the page. If it keeps happening, tell your SR&C admin." [APP dashboard.ejs `show()`, reworded: SR&C staff won't know team names after handoff] | Reads IndexedDB first, so lists draw in < 100 ms. Network work shows only in the status strip. |
| **Empty** | Icon + one plain sentence + the single next action [NEON §2.2 Empty States]. Never a blank table or a bare `0`. | Same rule. |
| **Error (validation)** | Re-render the form with values kept. Error summary box at top (`role="alert"`, `tabindex="-1"`, receives focus), each item links to its field; the field gets `aria-invalid="true"` + `aria-describedby` to an inline message. | Same pattern, rendered by `form.js`; focus moves to the summary. |
| **Error (server)** | Flash banner `.flash-error` with what happened + what to do. HTTP status matches (400/403/404/409/429). | The entry stays on the phone; reason shows on its card. |
| **Offline** | N/A (US desktop). If the DB is down, `/health` fails and the message page says "The staff portal can't reach its database right now. Your work is safe. Try again in a few minutes." | Normal, not an error: calm slate strip (§C0). |
| **No permission** | Hidden from the sidebar **and** 403 from the server [APPSTR flow 5]. 403 page: "Your role can't open this page. Ask an SR&C admin if you need it." + link to Dashboard. | Field-only users never see admin links. |
| **Preview (read-only)** | Every write button renders `disabled` with `aria-describedby="preview-note"`; server blocks writes anyway [APP middleware/readOnly.js]. | N/A |
| **Success** | Redirect (303) back to the page with a `.flash-success` banner (`role="status"`) naming exactly what changed. Copy listed per action below. | Status pill changes + a 4 s toast in the status strip. |
| **Session ran out** (WCAG 2.2.1) | Staff sessions last **20 hours idle** (rolling) so a working day never times out. If a POST arrives after expiry, the server stores the posted form values (CMS drafts, notes, reply text) in a short-lived signed stash, sends the person through sign-in + MFA, then re-renders the same form with their values and the note "You were signed out. Your text is still here; press Save again." | Covered in C1 (entries never wiped). |

### 0.6 Permission matrix (who sees what)

Permission keys and seeded roles: [RBAC §2], `app/src/db/seeds/01_reference.sql` L14-69. "Edit" in CRM = `canEditCrm()` (financials, or general + any other admin key) [APP routes/admin/index.js:649].

| Screen (route) | Gate | Master | Role & User Admin | Website & Content Admin (**editor**) | Field Publisher | Field Reviewer | Field Worker | Viewer |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Dashboard `/admin` | any admin key | ✓ | ✓ | ✓ | ✓ | ✓ | 302 → `/field` | ✓ |
| Review queue `/admin/review` (approve, return, reject, undo approval) | `field:review_all` | ✓ | – | **✓** | ✓ | ✓ | – | – |
| Edit or delete a field entry (audited) | edit: `field:review_all`; delete: Master | ✓ | – | edit | edit | edit | – | – |
| Publish photo (on review) | review **and** (`consent:manage` or `cms:publish`) | ✓ | – | **✓** | ✓ | view only | – | – |
| Inquiries `/admin/crm`, `/:id` | `crm:view_general` or `crm:view_financials` | ✓ edit | – | ✓ edit | – | – | – | ✓ read |
| Report-a-concern inquiries (`topic='concern'`) | Master only | ✓ | – | – | – | – | – | – |
| See giving range, CSV export, delete inquiry | `crm:view_financials` | ✓ | – | – | – | – | – | – |
| Site editor `/admin/site` | `cms:edit` or `cms:publish` | ✓ | – | ✓ | ✓ | – | – | – |
| Stories `/admin/stories` `[NEW]` | draft `cms:edit`; publish `cms:publish` **and** `consent:manage` | ✓ | – | ✓ | ✓ | – | – | – |
| Donor updates `/admin/donor-updates` `[NEW]` | draft `cms:edit`; approve + export `cms:publish` | ✓ | – | ✓ | ✓ | – | – | – |
| Projects & businesses `[NEW]`, Team & partners `[NEW]`, Accountability docs | `cms:edit` (drafts) / `cms:publish` (publish, restore, delete) | ✓ | – | ✓ | ✓ | – | – | – |
| University board `[NEW]` | challenges: `cms:edit`; applications: CRM read/edit; delete application: `canEditCrm` | ✓ | – | ✓ | challenges only | – | – | applications read |
| Consent `/admin/consent` | `consent:manage` | ✓ | – | ✓ | ✓ | – | – | – |
| Users, Roles (incl. delete custom role), Inquiry routing | `roles:manage` | ✓ | ✓ | – | – | – | – | – |
| Audit log `[NEW]` | `roles:manage` (money fields masked without `crm:view_financials`; concern inquiries masked for non-Master) | ✓ | ✓ | – | – | – | – | – |
| AI helper `/admin/settings/ai` (incl. Accuracy) | Master only | ✓ | – | – | – | – | – | – |
| Help: Admin guide `/admin/help` `[NEW]` | any admin key | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Field app `/field` | `field:submit_own` | ✓ | – | – | ✓ | ✓ | ✓ | – |

The brief's three roles map as **admin = Master, editor = Website & Content Admin, viewer = Viewer** (`brief_alias` column) [APP 001_rbac.sql L74]. **Fix (CL-C02, CL-C18):** the Brief's editor must approve field entries, so the seed grants `field:review_all` to Website & Content Admin (`01_reference.sql` role grants). The editor therefore holds review + publish + consent and can run the whole "approve a field entry, publish the photo" flow. The B8 grid and D3 check 2 reflect this.

### 0.7 Global interaction and accessibility rules (WCAG 2.2 AA)
- Skip link "Skip to main content" first in the tab order on every page [APP admin-top.ejs].
- Targets ≥ 48×48px admin, ≥ 56px primary field controls, 8px gap minimum [NEON §2.1].
- Every input has a visible `<label>` above it; hints sit in a persistent `<p class="hint">` under the label, never in `placeholder` [NEON §2.2 Forms]. Optional fields say "(optional)"; required fields carry no asterisk.
- Tables: `<caption>` (visually hidden), `scope="col"`/`scope="row"`, numbers right-aligned with `tabular-nums`, wrapped in `.table-wrap` (`overflow-x:auto`, focusable with `tabindex="0"` and `aria-label` when it scrolls).
- Destructive actions: a confirm tick box that is `required`, then a red button. No `window.confirm()` in admin (no JS) [APP crm-detail.ejs].
- Flash banners: success/info use `role="status"`; errors use `role="alert"`. Each starts with a 20px icon.
- Hover: buttons darken one step (`--navy-deep`) over 150ms; table rows tint `--canvas` on hover only when the whole row is a link; links underline 1px → 2px. Nothing relies on hover to reveal content.
- `scroll-margin-top: 84px` on focus targets so the sticky top bar never covers a focused field [NEON §5].
- Dates: admin shows `Nov 30, 2026, 2:14 PM` in the viewer's local time with the full ISO timestamp in a `<time datetime>`; field shows `Nov 30` and `2:14 PM`.
- Money: "$" and "USD" once per block; SBD receipts show the SBD amount plus "≈ $X USD at the team rate (~8.4 SBD = 1 USD, VERIFY)" [INV rule 9].

---

## A. Sign-in, MFA and field sign-in

All five screens render from `app/src/views/auth/*.ejs` inside `layouts/fieldLogin-top.ejs`: inline CSS, system fonts, no images, no scripts, under 30 KB, so they load fast on Solomon Islands mobile data [FIELD §1.2, APP fieldLogin-top.ejs]. One handler serves both forms [APPSTR §2 auth].

### A1. Staff sign in
- **Route:** `GET/POST /login` [APP routes/auth/index.js:346]
- **Who:** anonymous. After sign-in: any admin key → `/admin`; `field:submit_own` only → 302 to `/field` without loading admin assets [RBAC §1.1].
- **Purpose:** let US staff and SR&C admins into the portal on a desktop.
- **Primary action:** `Sign in`.

#### A1.1 Page frame (header + split body)
```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ SR&C  Solomon Rise & Care                                              (navy bar, 56px)       │
╞══════════════════════════════════════════════════════════════════════════════════════════════╡
│                                                                                              │
│  ┌─ brand panel (navy, 5 cols) ────────────────┐   ┌─ form card (white, 400px) ───────────┐  │
│  │        .      .                              │   │ Staff sign in                         │  │
│  │     .    o      .     (islands outline,      │   │ For SR&C staff and volunteers.        │  │
│  │   o  .    o   .        lagoon 1.5px, live    │   │                                       │  │
│  │   .  o .      o        sun dots: the same    │   │ Email                                 │  │
│  │      .    o .          StaticMap partial as  │   │ [_________________________________]   │  │
│  │         .              the public hero)      │   │ Password                              │  │
│  │                                              │   │ [_________________________________]   │  │
│  │ Every dot is work your team checked.         │   │                                       │  │
│  │  (Fraunces 24px, white)                      │   │ [          Sign in            ]       │  │
│  └──────────────────────────────────────────────┘   │                                       │  │
│                                                      │ Field staff on a phone?               │  │
│                                                      │ Use the light sign in                 │  │
│                                                      │ Forgot your password or lost your     │  │
│                                                      │ phone? Ask an SR&C admin to reset it. │  │
│                                                      └───────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Mobile 390:** brand panel hidden (`display:none` under 960px); the form card is full width with a 16px gutter. Same as `/field/login`.
- **Content:**
  - Header: `SR&C` + `Solomon Rise & Care` [APP fieldLogin-top.ejs; INV rule 4].
  - **No eyebrow and no mission quote** (design #1, #33: the mission appears only on public Home and About). The panel shows the islands outline with live dots and one line: "Every dot is work your team checked." `[TEAM DRAFT]`. It is ownable and costs no images.
  - Card: H1 "Staff sign in", lead "For SR&C staff and volunteers.", labels "Email", "Password", button "Sign in", links "Field staff on a phone? Use the light sign in" and "Forgot your password or lost your phone? Ask an SR&C admin to reset it." [APP login.ejs]. No named admin contact until SR&C supplies one: `[NEEDS FROM SR&C: staff list and roles (ask 18)]`.
- **Components:** brand panel (navy `--surface-inverse`, inline `StaticMap` SVG ≤ 8 KB, dots from `public_map_pins` with a 60s in-memory cache; this page stays under the 30 KB budget), `.card`, labeled inputs, `.btn-primary` (navy) full width.
- **Data:** GET reads only the cached public pin coordinates (never private data). POST `/login` → `users`, `trusted_devices`, `session`, `user_sessions`. If the pin read fails, draw the outline only.
- **States:**
  - *Signed out notice* (`?signedout=1`): success notice "You’re signed out." [APP auth/index.js:313].
  - *Wrong email or password*: error box "That email and password don’t match. Please try again." (generic on purpose, so it never reveals which part was wrong) [APP :241]. Email value kept; password cleared; focus on the error box.
  - *Locked*: HTTP 429, "Too many wrong tries. This account is locked for {{LOCKOUT_MINUTES}} minutes. An admin can unlock it sooner." [APP :148].
  - *Expired form token*: "This page was out of date. Please sign in again." [APP :331].
  - *Deactivated account*: same generic error (no account enumeration).
  - *Empty fields* (server-side, `novalidate`): "Type your email." / "Type your password." in the summary, linked to each field `[NEW copy]`.
- **Accessibility:** `autocomplete="username"` and `"current-password"`, `inputmode="email"`, `autocapitalize="none"`; password paste allowed (WCAG 3.3.8); **only the decorative SVG is `aria-hidden="true"`** (fixes the old rule that hid the whole panel, including real text, WCAG 4.1.2); the line "Every dot is work your team checked." is normal text; no CAPTCHA (rate limit instead) [NEON §5].

#### A1.2 After sign-in routing (no screen)
1. Password OK → MFA not set up → `/mfa/setup`.
2. Password OK → MFA set up, device not trusted → `/mfa/verify`.
3. Trusted device (cookie valid ≤ 30 days) → straight in [APP auth/index.js:29].
4. Field-only user at `/login` → `/field`. Admin at `/field/login` → `/field` with a small text link "Open the staff portal" [FIELD §1.1].

### A2. Field sign in
- **Route:** `GET/POST /field/login` (same view, `entry='field'`) [APP login.ejs]
- **Who:** anonymous; lands on `/field`.
- **Purpose:** the light sign-in for field staff on low-cost Android phones. Must happen once online so the app can tag entries with a real user and download the project list [APP field-app/js/app.js `showForm`].
- **Primary action:** `Sign in`.

```
┌──────────────────────────────────────┐
│ SR&C  Solomon Rise & Care            │  navy 56px, sun stripe
╞══════════════════════════════════════╡
│ ┌──────────────────────────────────┐ │
│ │ Field sign in                    │ │
│ │ Sign in while you have signal.   │ │
│ │ You can keep saving entries      │ │
│ │ offline afterwards.              │ │
│ │                                  │ │
│ │ Email                            │ │
│ │ [______________________________] │ │
│ │ Password                         │ │
│ │ [______________________________] │ │
│ │ [ ] Show password                │ │  [NEW]
│ │ [          Sign in           ]   │ │  56px
│ │                                  │ │
│ │ On a desktop? Staff sign in      │ │
│ │ Forgot your password or lost     │ │
│ │ your phone? Ask an SR&C admin    │ │
│ │ to reset it.                     │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```
- **Desktop 1280:** same card, centered, max-width 400px (no brand panel; this page is for phones).
- **Content:** copy from [APP login.ejs]. "Show password" checkbox `[NEW]` helps on small keyboards in sun; it is a native checkbox wired by 3 lines of inline JS **only if** CSP allows; otherwise omit (no JS is the rule on this page).
- **Components:** `.card`, 56px inputs and button (field sizes), system font 18px.
- **Data:** POST → same auth stores. On success the field app later calls `GET /api/field/me` and `GET /api/field/reference-data` and caches them [APPSTR field table].
- **States:** same errors as A1. *No signal*: the browser's own offline page appears; the service worker should serve a cached copy of this page with a slate notice "No signal right now. You need signal to sign in the first time. Entries you already saved are safe." `[NEW]` (sw.js caches `/field/login` per [FIELD §2.1]).
- **Accessibility:** as A1; text 18px; focus halo visible in bright sun (navy + sun).

### A3. Set up sign-in codes (MFA enrollment)
- **Route:** `GET/POST /mfa/setup` [APP :379, :407]
- **Who:** a person with a correct password and no MFA yet (first sign-in, or after an admin reset). Required for **all** staff, once per phone (team decision: one-time MFA for all staff).
- **Purpose:** add SR&C to an authenticator app (TOTP). Codes work with no phone signal; never SMS [RBAC §1.1, FIELD §2.2].
- **Primary action:** `Finish setup`.

```
┌──────────────────────────────────────────────────────────────┐
│ Set up sign-in codes                                          │
│ One time per phone. Install an authenticator app (Google      │
│ Authenticator, Microsoft Authenticator or 2FAS), then scan    │
│ this code.                                                    │
│                                                               │
│ ① Install the app   ② Scan this code   ③ Type the 6 digits    │  [NEW step row]
│                                                               │
│                 ┌──────────────┐                              │
│                 │  ▓▓ QR ▓▓▓▓  │  200×200, inline data: URL   │
│                 └──────────────┘                              │
│ ▸ Can’t scan? Enter the key by hand                           │
│     Key: ABCD EFGH IJKL …   (grouped in 4s [NEW])             │
│     On this phone you can also open the authenticator app     │
│     directly.                                                 │
│                                                               │
│ 6-digit code from the app                                     │
│ [  _ _ _ _ _ _  ]   (24px, letter-spaced, centered)           │
│ [x] Trust this device for 30 days                             │
│ [            Finish setup             ]                       │
└──────────────────────────────────────────────────────────────┘
```
- **Mobile 390:** identical (the page is already single column). On a phone, the "open the authenticator app directly" link (`otpauth://`) is the main path, because a phone can't scan its own screen [APP mfa-setup.ejs].
- **Content:** all copy from [APP mfa-setup.ejs]. Step row is new and visual only (`<ol>` with 3 items).
- **Components:** `.card`, `<img class="qr">` with alt "QR code to add SR&C to your authenticator app", `<details>`, `.code` input, `.check` checkbox, primary button.
- **Data:** POST verifies TOTP, sets `users.mfa_enabled`, optional `trusted_devices` row (token hash only), audit `MFA_ENROLLED`.
- **Backup codes `[NEW]` (lost-phone lockout fix):** after "Finish setup", a second step shows **8 one-time backup codes** (10 characters, grouped "ABCD-EFGH-JK"), stored hashed (`mfa_backup_codes`), with the copy "Save these somewhere safe, not on this phone. Each code works once if you lose your phone." + `[ I saved my codes ]` (required tick + button). Audit `MFA_BACKUP_CODES_CREATED`. Users can make a new set from the user menu (old set stops working).
- **Two Masters rule `[NEW]`:** the deploy checklist and Users screen (B7) require **at least two active Master accounts**; with only one, Users shows a warn banner "Only one Master account exists. If that phone is lost, nobody can reset sign-in codes. Add a second Master." The server refuses to deactivate or demote the last Master.
- **States:** *Wrong code*: "That code didn’t match. Check the app shows SR&C and try the newest code." [APP :431]. *Too many tries*: back to sign-in with the lockout message [APP :414]. *Pending login expired* (tab left open): redirect to `/login` with "This page was out of date. Please sign in again."
- **Accessibility:** `inputmode="numeric"`, `autocomplete="one-time-code"`, `pattern="[0-9]*"`, `maxlength="7"` (allows "123 456") [APP]. The secret key is also readable as text, so screen-reader users don't need the QR. Uncheck "Trust this device" on shared phones: hint under it `[NEW]`: "Untick this on a shared phone."

### A4. Enter your code (MFA verify)
- **Route:** `GET/POST /mfa/verify` [APP :452, :458]
- **Who:** password-verified user on a new or untrusted device.
- **Purpose:** second factor.
- **Primary action:** `Verify`.

```
┌──────────────────────────────────────────────┐
│ Enter your code                               │
│ Open your authenticator app and type the      │
│ 6-digit SR&C code.                            │
│ 6-digit code                                  │
│ [  _ _ _ _ _ _  ]                             │
│ [x] Trust this device for 30 days             │
│     Untick this on a shared phone.   [NEW]    │
│ [               Verify               ]        │
│ ▸ Lost your phone? Use a backup code  [NEW]   │
│ New or lost phone? Ask an SR&C admin to       │
│ reset your sign-in codes.                     │
└──────────────────────────────────────────────┘
```
- **Content:** [APP mfa-verify.ejs]. Error: "That code didn’t match. Codes change every 30 seconds — try the newest one." [APP :481]. Backup disclosure `[NEW]`: label "Backup code", hint "One of the codes you saved at setup. Each works once." Success signs in, marks the code used, audit `MFA_BACKUP_CODE_USED`, and shows "You used a backup code. {{n}} left. Set up your new phone from the user menu."
- **Data / states / a11y:** as A3. Success → `/admin` or `/field` (by permission), audit `LOGIN_SUCCESS`; failure audit `MFA_FAILED`.

### A5. Message pages (403, 404, 500, signed out, expired)
- **Route:** any; rendered by `auth/message.ejs` in the light layout [APP message.ejs].
- **Purpose:** explain and give one way forward.

```
┌──────────────────────────────────────────────┐
│ {{heading}}                                   │
│ {{message}}                                   │
│ {{link.text}} →                               │
│ [ Stop previewing {{role}} ]  (only in preview)│
└──────────────────────────────────────────────┘
```
| Case | Heading | Message | Link |
|---|---|---|---|
| 403 in admin | "You can't open this page" | "Your role can't open this page. Ask an SR&C admin if you need it." | "Back to Dashboard" → `/admin` |
| 403 while previewing | "This role can't do that" | "You're previewing {{role}}. That role can't open this page." | Stop-preview button [APP message.ejs] |
| Field-only at `/admin` | (302 to `/field`, no page) | | |
| 404 | "We can't find that page" | "It may have moved, or the link has a typo." | "Back to Dashboard" |
| 500 | "Something went wrong" | "Your work was not lost. Try again in a minute. If it keeps happening, tell your SR&C admin." | Back link |
- Copy is team-written (no client facts). Status codes match the case. No stack traces ever. **No team member names in staff copy** (after handoff SR&C won't know them; design/coverage #34).

### A6. Grader and demo accounts `[NEW]` (403-14, CL-C01)
- **Why:** MFA is on for all staff, and graders review overnight without the team. They need working accounts for each Brief role that land on the right screen.
- **Accounts (seeded only by `seeds/03_graders.sql`, never in the public demo seed):** `grader.admin@…` (Master), `grader.editor@…` (Website & Content Admin), `grader.viewer@…` (Viewer), plus `grader.field@…` (Field Worker) for the field app. Emails use a team-controlled domain `[TEAM: pick]`.
- **Secrets:** each account's password **and TOTP secret** (base32, plus the `otpauth://` URI) are given **only in the submission notes** to the graders. They are never committed to the repo, never in `.env.example`, and the seed reads them from env vars (`GRADER_*_PASSWORD`, `GRADER_*_TOTP`) at deploy time. MFA stays on; graders add the secret to any authenticator app.
- **Landing check (part of D3):** each account signs in on a fresh browser → admin lands on `/admin` with every sidebar group; editor sees Review queue, Site editor, Stories, Donor updates, CRM (no money); viewer sees CRM read-only with "Hidden" giving ranges; field lands on `/field`.
- **After grading:** a runbook line deactivates all `grader.*` accounts (Users → Deactivate) before handoff to SR&C; audit `USER_DEACTIVATED`.

---

## B. Admin portal (`/admin`)

Server guard on the whole router: `requireLogin → requireAnyAdmin → fieldOnlyGuard`, then CSRF on every POST, then `requirePermission()` per area [APP routes/admin/index.js:70-75]. The sidebar only mirrors these rules. No JavaScript anywhere in admin; every action is a `<form method="post">` [NEON §1.2].

### B0. Shell: sidebar, top bar, Preview-as-role banner, flash
- **Files:** `layouts/admin-top.ejs`, `layouts/admin-bottom.ejs`, `public/css/admin.css`.
- **Who:** every admin page.
- **Purpose:** find the right work fast, always know which role you're acting as.

#### B0.1 Desktop layout
```
┌─ sidebar 248px (navy) ─┬─ main (fluid, content max 1280) ───────────────────────────────────────┐
│═══════════════════════ │ ┌ PREVIEW BANNER (only while previewing; sticky top:0) ──────────────┐ │
│ SR&C                   │ │ (eye) Previewing as Viewer. This is what that role sees. Nothing can be │ │
│ Staff portal           │ │   changed while previewing.                  [ Stop preview ]~      │ │
│                        │ └ full 1px --status-warn border all round + warn tint ──────────────┘ │
│ Overview               │ ┌ TOP BAR 64px (white, sticky, 1px rule, shadow-md after scroll) ────┐ │
│ ▣ Dashboard            │ │ Inquiries › #42                     View live site ↗   {{first_name}} ▾    │ │
│                        │ └────────────────────────────────────────────────────────────────────┘ │
│ Field                  │ ┌ FLASH (role=status) ───────────────────────────────────────────────┐ │
│ ▣ Review queue   ‹3›   │ │ (check-circle) Entry #118 approved. Public totals now include it. │ │
│                        │ └────────────────────────────────────────────────────────────────────┘ │
│ People                 │                                                                        │
│ ▣ Inquiries  ‹2 late›  │   <page content: h1 (Fraunces 32px) + lead + sections>                 │
│ ▣ University board     │                                                                        │
│                        │                                                                        │
│ Website                │                                                                        │
│ ▣ Site editor    ‹1›   │                                                                        │
│ ▣ Stories              │                                                                        │
│ ▣ Donor updates        │                                                                        │
│ ▣ Projects & businesses│                                                                        │
│ ▣ Team & partners      │                                                                        │
│ ▣ Accountability docs  │                                                                        │
│                        │                                                                        │
│ Privacy                │                                                                        │
│ ▣ Consent              │                                                                        │
│                        │                                                                        │
│ Admin                  │                                                                        │
│ ▣ Users                │                                                                        │
│ ▣ Roles                │                                                                        │
│ ▣ Inquiry routing      │                                                                        │
│ ▣ Audit log            │                                                                        │
│ ▣ AI helper   ‹Off›    │                                                                        │
│ ────────────────────── │                                                                        │
│ ? Help: Admin guide    │                                                                        │
│ ↗ Open field app       │                                                                        │
└────────────────────────┴────────────────────────────────────────────────────────────────────────┘
```
(Words in parentheses such as `(eye)`, `(clock)` or `(flag)` stand for inline Lucide SVG icons; no emoji in the build.)

#### B0.2 Sidebar
- **Content:** wordmark `SR&C` + `Staff portal` [APP admin-top.ejs]. Group labels in **sentence case**, Montserrat 600 15px, white at 75% (design #35; no uppercase, no letter-spacing): Overview, Field, People, Website, Privacy, Admin. A group is hidden when it has no visible links.
- **Links and gates** (labels are final copy):

| Label | Href | Show when | Count pill |
|---|---|---|---|
| Dashboard | `/admin` | always | – |
| Review queue | `/admin/review` | `field:review_all` | pending + open conflicts; danger style if any conflict |
| Inquiries | `/admin/crm` | CRM read | "{{n}} late" danger pill if late > 0, else open count neutral |
| University board | `/admin/university` `[NEW]` | `cms:edit` or CRM read | new applications |
| Site editor | `/admin/site` | `cms:edit` or `cms:publish` | unpublished drafts |
| Stories | `/admin/stories` `[NEW]` | `cms:edit` or `cms:publish` | drafts waiting to publish |
| Donor updates | `/admin/donor-updates` `[NEW]` | `cms:edit` or `cms:publish` | drafts waiting for approval |
| Projects & businesses | `/admin/businesses` `[NEW]` | `cms:edit` or `cms:publish` | unpublished drafts |
| Team & partners | `/admin/team` `[NEW]` | `cms:edit` or `cms:publish` | unpublished drafts |
| Accountability docs | `/admin/documents` | `cms:edit` or `cms:publish` | unpublished drafts |
| Consent | `/admin/consent` | `consent:manage` | – |
| Users | `/admin/users` | `roles:manage` | – |
| Roles | `/admin/roles` | `roles:manage` | – |
| Inquiry routing | `/admin/settings/triage` | `roles:manage` | – |
| Audit log | `/admin/audit` `[NEW]` | `roles:manage` | – |
| AI helper | `/admin/settings/ai` | Master | "Off" / "On" neutral pill |
| Help: Admin guide | `/admin/help` `[NEW]` | any admin key | – |
| Open field app ↗ | `/field` | `field:submit_own` | – |

- **Help: Admin guide `[NEW]`:** a static, server-rendered page built from `docs/ADMIN_GUIDE.md` (the handoff admin guide: publish an update, approve a field entry, export the CRM, withdraw consent, add a user, reset a lost phone). Same link sits in the same place on every page (WCAG 3.2.6 Consistent Help). Owner: Spencer writes the guide; Parker wires the route.
- **Components:** 48px link rows, 20px Lucide icon + label. **Active row:** full `rgba(255,255,255,.12)` fill + **bold** label + `aria-current="page"` (no left bar; design #31). Pills: white on `--status-danger-solid` for late/conflicts (6.54:1), `--navy-deep` on white otherwise.
- **Data:** counts come from one middleware query per request `[NEW res.locals.navCounts]`: `COUNT(*) FROM field_entries WHERE review_status='pending'`, `COUNT(*) FROM field_entry_conflicts WHERE resolved_at IS NULL`, `COUNT(*) FROM inquiry_flags WHERE is_overdue` (excluding concern inquiries for non-Master), `COUNT(*) FROM cms_sections WHERE has unpublished draft`, plus draft counts for stories, donor updates and managed rows. Each count is only computed if the user can see that link. If a count fails, the pill is omitted (never "0" by mistake).
- **Mobile 390 (< 860px):** the sidebar becomes a 56px navy top strip: wordmark left, a `<details>` "Menu" summary right (48px, `menu` icon + word). Opening it shows the same grouped list full-width over the page. Late and conflict pills also show on the closed Menu summary ("Menu · 2 late") so urgency is visible without opening [NEON §2.2 Navigation, §6 fix 10].
- **A11y:** `<aside aria-label="Admin sections">` > `<nav>` > grouped `<ul>` each with a visually hidden `<h2>` group name; pills include sr-only text ("3 waiting", "2 late").

#### B0.3 Top bar
- **Content (left):** breadcrumb `<nav aria-label="Breadcrumb">` from the route: e.g. "Inquiries › #42", "Site editor › Home". On top-level pages it shows only the section name.
- **Content (right):** "View live site ↗" (`/`, `target="_blank" rel="noopener"`, sr-only "opens in a new tab"); user menu `<details>`: summary = first name + initial; panel = full name, roles as chips, "Open field app" (if allowed), `Sign out` button (POST `/logout` with CSRF) [APP admin-top.ejs userbox]. The bottom-of-sidebar userbox moves here.
- **Mobile 390:** breadcrumb hides, page `h1` carries context; user menu becomes an icon button with sr-only "Account".

#### B0.4 Preview-as-role banner
- **When:** `user.previewing` is true (set by POST `/admin/preview/start` from Roles) [APP middleware/auth.js:58-90].
- **Placement:** first child of `<main>`, `position: sticky; top: 0;` above the top bar, full main width. `--status-warn-bg` tint, **full 1px `--status-warn-border` all round** (no side bar, design #31), ink text, leading `eye` icon. It never scrolls away.
- **Copy:** "Previewing as **{{previewRoleName}}**. This is what that role sees. Nothing can be changed while previewing." [APP admin-top.ejs] + button `Stop preview` (secondary, POST `/admin/preview/stop`).
- **Behavior:** the sidebar and every page render with only the previewed role's permissions. Write buttons render `disabled` with `aria-describedby="preview-note"`; `#preview-note` (sr-only) says "Turned off while previewing." Money masking applies exactly as for that role, so admins can check what a Viewer sees [RBAC §4.1]. Audit: `PREVIEW_ROLE_STARTED` / `PREVIEW_ROLE_STOPPED`.
- **A11y:** `role="status"` on first render only (not re-announced on every page); the Stop button is the second tab stop after the skip link.

#### B0.5 Flash and help banners
- Flash: full-width under the top bar, dismisses on next navigation (no JS needed) [APP admin-top.ejs].
- Help banner: `<details class="help-banner">` with `info` icon, 2 sentences, closed by default except on Site editor first visit [RBAC §4.4].

---

### B1. Dashboard
- **Route:** `GET /admin` [APP routes/admin/index.js:234, view `admin/dashboard.ejs`]
- **Who:** any portal staff; each block is gated by its permission (the route only queries what you may see).
- **Purpose:** in 10 seconds, see what needs you today and confirm the public numbers match approved field work.
- **Primary action:** the top "Needs you" row (open the most urgent queue).

#### B1.1 Page head
```
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│ Welcome back, {{first_name}}                                          [ View live site ↗ ]~ │
│ Monday, November 30, 2026 · Here is what needs attention today.                             │
└────────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Content:** "Welcome back, {{first name}}" + "Here is what needs attention today." [APP dashboard.ejs]; date from server in the viewer's timezone.
- **Mobile 390:** button drops below the lead, full width.

#### B1.2 Needs you (exception-first): one ranked list
```
Needs you  (h2)
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│ (alert-triangle) 1 field entry has two versions to settle            Settle conflicts →    │
│ (flag) 2 inquiries are late, the oldest by 7 business days           Reply now →            │
│ (clock) 3 field entries are waiting for review, the oldest from Nov 28   Review entries →   │
│ (file-text) 2 website drafts are saved but not published             Review drafts →        │
│ (mail) 9 inquiries are open                                          Open inquiries →       │
└────────────────────────────────────────────────────────────────────────────────────────────┘
  rows sorted by urgency: conflicts → late → waiting → drafts (site, stories, donor updates) → open;
  rows with 0 are left out; numbers are inline in bold, not giant numerals
```
- **Why a list:** the old 5 equal tiles (one orphan wrapping alone, 40px numerals, side stripes) were the hero-metric template, an equal grid and a side-stripe at once (design #29). One ranked sentence per item reads faster and names the oldest item.
- **Content:** sentences `[NEW copy, Grade 6]` from [APP dashboard.ejs] labels. Links: `/admin/review?tab=conflicts`, `/admin/crm?overdue=1`, `/admin/review`, `/admin/site?filter=drafts` `[NEW param]` (or `/admin/stories`, `/admin/donor-updates` when those hold the drafts), `/admin/crm?open=1` `[NEW param]`.
- **Components:** a `<ul>` of 56px rows, 1px `--rule` between rows, leading 20px icon + bold count + sentence + `Link/Arrow` right. Conflict and Late rows use danger icon colour + the word in the sentence (never colour alone). No side borders, no tiles.
- **Data:** `field_entries` (pending, oldest `entry_date`), `field_entry_conflicts` (unresolved), `inquiry_flags` (overdue, max business days; concern inquiries counted only for Master), `inquiries` (status <> 'Closed'), `cms_sections` / `stories` / `donor_updates` (drafts).
- **States:** *All zero*: the list collapses to one line "(check-circle) All clear. New field reports and inquiries will show up here." *Query failed*: that row reads "(alert-triangle) We couldn't load {{area}}. Refresh the page." [APP `show()`]. *No permission for any row* (e.g. Role & User Admin): section hidden; page shows B1.4 + a link list to Users/Roles.
- **Mobile 390:** same list; the link drops under the sentence.
- **A11y:** `<section aria-labelledby>`; each row's link has a full name ("Reply now: 2 late inquiries"); icons are decorative.

#### B1.3 What visitors see on srca.life (live public numbers): compact table
```
What visitors see on srca.life  (h2)                      As of {{as_of_date}} · Only approved entries count
┌──────────────────────────────────────┬──────────────┬─────────────────────┬────────────────────────┐
│ Metric (public label)                │ Public now   │ Approved this month │ Last change            │
├──────────────────────────────────────┼──────────────┼─────────────────────┼────────────────────────┤
│ Children and youth in school         │ {{n}}        │ +{{n}}              │ Nov 28 · Entry #119    │
│ WASH stations built                  │ {{n}}        │ +{{n}}              │ Nov 30 · Entry #118    │
│   people served (at least)           │ {{n}}        │ +{{n}}              │                        │
│ Local employees                      │ {{n}}        │ latest snapshot     │ Nov 20 · Entry #101    │
│ Widows and single mothers given food │ {{n}}        │ +{{n}}              │ Nov 12 · Entry #097    │
└──────────────────────────────────────┴──────────────┴─────────────────────┴────────────────────────┘
{{approved_this_month}} entries approved this month · Last approval {{last_approved_at}}
Open the public home page ↗    How we count ↗
```
- **Why a table:** a full navy public band inside an operate screen was decoration (design #30). The table still proves rubric trap 8 (approve one entry → the Public now and Last change cells move) with operational precision.
- **Content:** labels are **exactly the public labels** (PUBLIC §5.1 S2, Accountability S5; coverage #29): "Children and youth in school", "WASH stations built", "Local employees", "Widows and single mothers given food" [INV conflicts 1, 3]. Seed check: with the Nov 2026 seed the view should return 977 / 105 (450 people) / 110 / 65 [INV §2, fact sheet]; these values are **never typed**: if a row shows them while no approved entries exist, the build is wrong [RUBRIC trap 8]. The public Home shows 3 of these (977, 105, 110); the food figure shows on the Clean Water & Shelter panel and Accountability (PUBLIC D7).
- **Components:** `.data-table` (`tabular-nums`, right-aligned numbers), `<time>`, "Entry #id" links to `/admin/review?tab=approved#e{{id}}`.
- **Data:** `SELECT * FROM public_impact_stats` (same view as `/`) [APP 002_programs_field.sql:186; INV rule 3] + `field_entries` approved this month grouped by type + the newest approved entry per metric. `as_of_date` = newest approved entry date.
- **States:** *No approved entries*: "No approved entries yet. Numbers appear here after the first approval." (no zeros). *View error*: "We couldn't load the live numbers. The public site may show the same problem. Tell your SR&C admin."
- **Mobile 390:** table → one card per metric (label h3, then a `<dl>`).
- **A11y:** `<caption>` "Public numbers and recent changes"; `scope="col"`/`scope="row"`.

#### B1.4 System and safety
```
┌─ AI helper ─────────────────────────────┐  ┌─ Backups ──────────────────────────────────────┐
│ ‹Off› $0 a month. Inquiries are sorted   │  │ RDS automated backups are on (7-day retention).│
│ by the free routing rules.               │  │ Last restore test: {{LAST_BACKUP_NOTE}}        │
│ AI helper settings → (Master only)       │  │                                                │
└──────────────────────────────────────────┘  └────────────────────────────────────────────────┘
```
- **Content:** AI copy from [APP settings-ai.ejs] ("Ships off. $0 when off."). Backup text from `LAST_BACKUP_NOTE` env or the default "RDS automated daily backups are on (7-day retention). Record the last restore test in LAST_BACKUP_NOTE." [APP routes/admin/index.js:283]. Do not claim a restore test that wasn't run [APPSTR §4].
- **Data:** `ai_settings`, env. **Mobile:** stacks.

---

### B2. Field review queue
- **Route:** `GET /admin/review` + POSTs `/review/:id/approve`, `/review/:id/return`, `/review/:id/conflicts/keep-server`, `/review/photos/:mediaId/publish|unpublish`, GET `/review/photos/:mediaId/file` [APP routes/admin/index.js:335-621]; **`[NEW]`** POST `/review/:id/reject`, `/review/:id/unapprove`, GET+POST `/review/:id/edit`, POST `/review/:id/delete` (Master).
- **Who:** `field:review_all` (Master, **Website & Content Admin (editor)**, Field Publisher, Field Reviewer; §0.6). Photo publish also needs `consent:manage` or `cms:publish`. Delete: Master only.
- **Purpose:** check each field report before it counts. Approving numbers and publishing photos are **two separate decisions** [NEON §1.2.3].
- **Primary action:** `Approve` on each entry.

#### B2.1 Page head + tabs
```
Review queue
{{waiting}} waiting · {{conflicts}} with two versions · {{photos_private}} photos private
┌──────────────┬───────────────┬────────────┬────────────┬──────────────┬────────────┐
│ Waiting (3)  │ Conflicts (1) │ Photos (2) │ Returned   │ Approved     │ Rejected   │   ← GET links, aria-current
└──────────────┴───────────────┴────────────┴────────────┴──────────────┴────────────┘
▸ How review works
```
- **Content:** H1 "Review queue". Tabs `[NEW query ?tab=waiting|conflicts|photos|returned|approved|rejected]`; default `waiting` (conflicts listed first inside it, as today). Help text [APP review.ejs]: "Approving an entry adds its numbers to the public site right away. Photos stay private until someone with publish access publishes them in the Photos table below, and only if the person's consent allows website use (a guardian is required for children). Exact GPS and notes always stay private."
- **Components:** tab bar = `<nav aria-label="Review views">` of links (48px, 3px navy underline on current).
- **Mobile 390:** tabs scroll horizontally inside their own strip (`overflow-x:auto`, fade edge); page itself never scrolls sideways.

#### B2.2 Entry table (Waiting)
```
┌───────────────┬────────────────────────┬────────────┬──────────────────┬─────────────────────┬────────────────────┐
│ Entry         │ Pillar · project       │ Recorded by│ Numbers          │ Photos & consent    │ Decision           │
├───────────────┼────────────────────────┼────────────┼──────────────────┼─────────────────────┼────────────────────┤
│ #118          │ ◆ Clean Water & Shelter│ {{name}}   │ 1 station        │ 2 photos            │ [ Approve ] (navy) │
│ WASH station  │ WASH Stations Program  │ Nov 30     │ 6 people         │ ‹✓ Consent on file› │ ▸ Return with note │
│ Nov 28, 2026  │ "Tank gutter loose…"   │            │                  │ ‹Child: guardian OK›│ ▸ Reject           │
│               │                        │            │                  │                     │ Edit entry         │
├───────────────┼────────────────────────┼────────────┼──────────────────┼─────────────────────┼────────────────────┤
│ #119          │ ● Education            │ {{name}}   │ 12 children      │ 1 photo · receipt   │ [ Approve ]        │
│ School fees   │ School Fees Program    │            │ SBD 4,800        │ ‹Receipt: never     │ ▸ Return with note │
│ Nov 29, 2026  │                        │            │ ≈ $571 USD*      │  public›            │ ▸ Reject · Edit    │
├───────────────┼────────────────────────┼────────────┼──────────────────┼─────────────────────┼────────────────────┤
│ #121 ‹Conflict│ … (see B2.3, row is followed by the side-by-side panel)                       │ [ Keep server ]~   │
└───────────────┴────────────────────────┴────────────┴──────────────────┴─────────────────────┴────────────────────┘
* at the team rate ~8.4 SBD = 1 USD (VERIFY). Receipt amounts stay internal.
```
(Values in this wireframe are layout examples, not data.)
- **Content:**
  - Columns per [NEON §3.6]. **Entry type labels are one vocabulary across field, admin and public** (coverage #30): WASH station, **School fees** (replaces "School enrollment"), Food support, Business numbers, Visit, Story [APP form.js TYPES, renamed]. PUBLIC Accountability S6 uses the same words.
  - Pillar marker uses pillar shape + colour **and** the pillar name (Education ● blue, Clean Water & Shelter ◆ lagoon, Job Creation ■ green) [SPEC2 §3]. The Approve button is **navy**, so it never reads as the green Job Creation marker (design #27).
  - Consent pills [APP review.ejs]: "Consent on file ({{n}} people)", "Child: guardian consent", "No consent: photos of people stay private", "Receipt: never public", "No people in photo".
  - Business entries show "{{n}} staff" and, if `monthly_revenue` exists, "Revenue: private" (the amount appears only for `crm:view_financials`) [RBAC §3.3].
- **Return with note** (`<details class="return-disclosure">`): means **"fix it and resend"**. Label "Note for the field worker", hint "Say what to fix in one or two short sentences. They see this on their phone.", textarea (maxlength 1000, required), button `Return to worker`~ [NEON §6 fix 3].
- **Reject `[NEW]`** (`<details>`, CL-C18, 402-13): means **"this will never count"** (duplicate, test entry, not SR&C work). Label "Why is this not accepted?", select (Duplicate of another entry · Not SR&C work · Test or mistake · Other) + note (required for Other, max 500), required tick "I understand this entry will not count and can't be resent", red `Reject entry`!. Stores `review_status='rejected'`, `rejected_reason`, `reviewed_by`, `reviewed_at`; audit `FIELD_ENTRY_REJECTED`. Success "Entry #{{id}} rejected. It will not count on the public site." The phone shows **Not accepted** + the reason (C2).
- **Edit entry `[NEW]`** (pending or returned entries only; `/review/:id/edit`): the same fields as the field form (type-specific numbers, project, date, place name, note), **never** GPS or photos. Requires a "Why are you changing this?" note. Saves a before/after snapshot in `field_entry_revisions` and audit `FIELD_ENTRY_ADMIN_EDITED`; the phone receives the server version at next send (if the worker also edited offline, the normal conflict flow runs). Success "Entry #{{id}} updated. The field worker will see your change."
- **Components:** `.data-table`, pillar marker, badges, primary `Approve` (**navy**), disclosures, red reject button.
- **Data:** `field_entries` JOIN `pillars`, `projects_businesses`, `users`, photo and consent counts from `field_entry_photos`/`consent_records`, open conflicts from `field_entry_conflicts`. Oldest first, conflicts on top [APP review.ejs].
- **Interactions + messages:**
  - Approve → 303 + success "Entry #{{id}} approved. Public totals now include it. Its photos stay private until someone publishes them below." [APP :421]. The field phone shows **Approved** at next send. Audit `FIELD_ENTRY_APPROVED`.
  - Approve on an entry with an open conflict → error "Entry #{{id}} has a sync conflict. Keep the server version (or ask the worker to resend theirs) before approving." [APP :396]. So the Approve button is not rendered on conflict rows.
  - Already approved (double click / second tab) → info "Entry #{{id}} was already approved or doesn't exist." [APP :418].
  - Return without a note → error "Please write a short note so the field worker knows what to fix." [APP :467]; success "Entry #{{id}} returned to the field worker with your note." [APP :497].
- **Approved tab:** read-only list, newest first, 50 per page. Each row has `▸ Undo approval` `[NEW]`: reason (required) + tick "I understand this takes its numbers back out of the public totals" + `Undo approval`~. Sets `review_status='pending'` (back to Waiting), unpublishes the entry's photos, audit `FIELD_APPROVAL_UNDONE`. Success "Entry #{{id}} is back in Waiting. Public totals no longer include it." Master also sees `▸ Delete entry` (required tick "I understand this can't be undone" + red button; deletes the entry and its private photos, keeps an audit row with no personal data; audit `FIELD_ENTRY_DELETED`).
- **Rejected tab `[NEW]`:** read-only list with reason, who and when; Master can `Delete entry` (same panel) or `Move back to Waiting` (audit `FIELD_ENTRY_REOPENED`).
- **States:** *Empty*: `check-circle` + "Nothing waiting to check. All field reports are up to date." [NEON §2.2]. *Preview*: buttons disabled.
- **Mobile 390:** each row becomes a card: header (Entry #, type, status badge), body lines (pillar · project, numbers, consent pills), footer (Approve full width, then Return, Reject, Edit) [NEON §3.6].
- **A11y:** row header = Entry cell (`<th scope="row">`); Approve button has `aria-label="Approve entry #118"`; disclosure summaries read "Return entry #118 with a note" and "Reject entry #118".

#### B2.3 Conflict: side-by-side
```
┌─ (!) Two versions of entry #121 ────────────────────────────────────────────────────── (open) ─┐
│ The phone ({{worker}}, Nov 29) tried to save an edit made on an older copy. The server kept   │
│ its version. Differences are marked.                                                          │
│ ┌────────────────────┬──────────────────────────┬──────────────────────────────┐              │
│ │ Field              │ Phone version            │ Server version (live)        │              │
│ ├────────────────────┼──────────────────────────┼──────────────────────────────┤              │
│ │ Entry date         │ Nov 28, 2026             │ Nov 28, 2026                 │              │
│ │ People served  ‹different› │ 8               │ 6                            │  danger tint │
│ │ Project            │ WASH Stations Program    │ WASH Stations Program        │              │
│ │ Note  ‹different›  │ "Gutter fixed"           │ "Tank gutter loose"          │  danger tint │
│ │ GPS                │ same                     │ same                         │              │
│ └────────────────────┴──────────────────────────┴──────────────────────────────┘              │
│ Which is right?                                                                               │
│ [ Keep server version ]~   ▸ The phone is right: return to worker                             │
│ The phone copy is kept in history either way.                                                 │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Content:** copy from [APP review.ejs]. Field labels are human ("People served", not `people_served`) `[NEW label map]`. GPS shows only "same"/"different"; exact coordinates never appear on review screens [APP review.ejs].
- **Actions:** `Keep server version` → POST keep-server; success "Kept the server version of entry #{{id}}. The phone copy is saved in history." `[NEW copy]`, audit `FIELD_CONFLICT_RESOLVED`. "The phone is right" disclosure = the Return form prefilled with "Please resend your version with Keep mine." [APP review.ejs comment].
- **Components:** `.conflict-row` (full 1px `--status-danger-border` box + danger tint + leading `alert-triangle` icon; no left marker, design #31), `.compare-table tr.differs` (row tint) with a visible "(different)" badge, not just color [NEON §2.2 Tables; §6 fix 2].
- **Data:** `field_entry_conflicts.phone_payload` / `server_payload` (newest open conflict; "({{n}} open conflicts, newest shown)").
- **Mobile 390:** the 3-column table becomes stacked pairs per differing field ("Phone: 8 / Server: 6"); same fields collapse into "▸ 4 things are the same".
- **A11y:** "(different)" text is visible and in the row header; table has a caption "Phone version and server version of entry #121".

#### B2.4 Photos on approved entries (publish gate)
```
Photos on approved entries  (h2)                                                       (#photos)
┌──────────────┬──────────────┬───────────────────────────────┬───────────┬───────────────────────────────────┐
│ Photo        │ Entry        │ Consent                       │ Public?   │ Action                            │
├──────────────┼──────────────┼───────────────────────────────┼───────────┼───────────────────────────────────┤
│ [thumb 120]  │ #118 WASH    │ ‹Website and donor reports›   │ ‹Private› │ Describe the photo (alt text)     │
│ #54 · person │ Nov 28       │ ‹Child: guardian consent›     │           │ [____________________________]    │
│              │              │                               │           │ [ Publish photo ]                 │
├──────────────┼──────────────┼───────────────────────────────┼───────────┼───────────────────────────────────┤
│ [thumb]      │ #119 School  │ ‹Receipt: never public›       │ ‹Private› │ Receipts stay private.            │
├──────────────┼──────────────┼───────────────────────────────┼───────────┼───────────────────────────────────┤
│ [thumb]      │ #110 Visit   │ ‹Donor reports only›          │ ‹Private› │ Stays private: consent does not   │
│              │              │                               │           │ allow website use.                │
├──────────────┼──────────────┼───────────────────────────────┼───────────┼───────────────────────────────────┤
│ [thumb]      │ #097 WASH    │ ‹No people in photo›          │ ‹Public›  │ [ Make private ]~                 │
└──────────────┴──────────────┴───────────────────────────────┴───────────┴───────────────────────────────────┘
```
- **Content:** labels and rules from [APP review.ejs]. Alt-text hint `[NEW]`: "Say who is doing what, and where. Example: 'A WASH crew member fits a water tank gutter.' Don't add a full name and village together." [INV rule 7]. Publishing a photo of people also needs a caption in the approved format before it can appear with a name: "First name, role, Province — Month Year · Photo: SR&C staff, shared with permission" [INV rule 7] (caption field `[NEW]`, optional; if blank the public site shows no name).
- **Gate (server, shown in UI):** publish only when (a) entry approved, (b) not a receipt, (c) no people **or** active consent with `website_and_donor_reports`, (d) guardian recorded if a child, (e) alt text not empty, (f) user has review + (consent or publish) [APPSTR flow 2]. Never show a child photo as a hero on the public site [INV rule 7]; that is enforced on the CMS image picker (B5.5).
- **Messages:** missing alt "Please describe the photo (alt text) before publishing it." [APP :576]; success "Photo #{{id}} is now public. Withdrawing consent takes it down again." [APP :608]; unpublish "Photo #{{id}} is private again." [APP :633]. Audit `PHOTO_PUBLISHED`, `PHOTO_UNPUBLISHED`, `PHOTO_PUBLISH_REFUSED`.
- **Data:** `media_assets`, `field_entry_photos`, `consent_records`, `publishable_media` view. Thumbnails stream from `/admin/review/photos/:id/file` (private, `Cache-Control: no-store`).
- **States:** *No permission to publish*: note "You can see these photos, but publishing needs consent or publish access (for example the Field Publisher role)." [APP review.ejs]. *Empty*: "No photos on approved entries yet."
- **Mobile 390:** cards with a 96px thumb left, badges right, alt form full width below.
- **A11y:** thumbnails use stored alt text or "Photo {{id}} from entry {{entry}}"; the alt input label is visible; Publish is disabled (not hidden) when the gate fails, with the reason as visible text.

---

### B3. Inquiries (CRM list)
- **Route:** `GET /admin/crm` (filters as GET params), `POST /admin/crm` (log an inquiry), `GET /admin/crm/export.csv` [APP :728, :1015, :752]
- **Who:** CRM read. Create/edit = `canEditCrm`. Giving range + export = `crm:view_financials`. **Report-a-concern inquiries (`topic='concern'`) = Master only** (safeguarding; coverage #35).
- **Purpose:** answer every person within 5 business days.
- **Primary action:** open the oldest **Late** inquiry.
- **Concern privacy rule `[NEW]`:** the list query adds `AND (topic IS DISTINCT FROM 'concern' OR :isMaster)` for every role, so Viewer, editor and others never see them (not in lists, counts, quick tabs, "Other inquiries from this contact" or the dashboard). For Master they show a neutral ‹Concern› pill. In **CSV exports** a concern row's message, name, email and phone are replaced with "Hidden (concern report)" even for Master (the export file travels). In the **audit log** details for concern inquiries are masked for non-Master viewers. Routing sends them to the Master only (PUBLIC §5.7 S10).

#### B3.1 Page head
```
Inquiries                                                                       [ Export CSV ]~
{{n}} shown · Replies are due within 5 business days · All amounts in USD        Every export is logged.
```
- **Content:** [APP crm.ejs], [NEON §3.7]. Export button + micro note shown only with `crm:view_financials`.
- **Export interaction:** downloads the **current filtered view** as `srca-inquiries-{{YYYY-MM-DD}}.csv`. Columns: id, received_at (ISO), status, type, pillars, support types (legacy keys exported as "Funding"), owner, contact name, email, organization, country/state, giving_range_usd, auto_reply_status, last_human_response_at, overdue. Concern rows masked (above). Cells starting with `= + - @` are prefixed with `'` (CSV injection guard). Audit `CRM_EXPORT_CSV` with the filter, not the rows. No confirm step (read-only action) but the note sets expectations.

#### B3.2 Quick tabs
```
┌────────────┬────────────────┬───────────┬────────────────┬──────────┐
│ (flag) Late (2) │ Unassigned (1) │ Mine (4)  │ All open (9)   │ Closed   │
└────────────┴────────────────┴───────────┴────────────────┴──────────┘
```
- Links: `?overdue=1`, `?owner=unassigned`, `?owner={{me}}`, `?open=1` `[NEW]`, `?status=Closed` [NEON §3.7]. Late count pill is danger when > 0.

#### B3.3 Log an inquiry (collapsed)
```
▸ Log an inquiry  (someone phoned, emailed or met the team)
  ┌───────────────────────────────┬───────────────────────────────┐
  │ Full name [________________]  │ Email [______________________]│
  │ Phone (optional) [_________]  │ Organization (optional) [____]│
  │ Type [ Donor            v]    │ Pillar [ None / general   v]  │
  │ How they got in touch [ v ]   │ Giving range (USD) [ v ]  *fin│
  │ What they asked about                                         │
  │ [____________________________________________________________]│  .span-all
  │ [ Save inquiry ]                                              │
  └───────────────────────────────────────────────────────────────┘
```
- **Content:** [APP crm.ejs]. Types: Donor, Funder, University, Business, Volunteer / mentor, Other [INV fact sheet]. Giving ranges (team-chosen, not client-confirmed): Under $100 · $100–$499 · $500–$999 · $1,000–$4,999 · $5,000–$9,999 · $10,000+ · Not sure yet [INV §10] `[NEEDS FROM SR&C: confirm giving tiers (ask 15)]`.
- **Validation:** "A name, a valid email and a short summary of what they asked are required." [APP :1028]. Success "Inquiry #{{id}} logged. The reply clock starts now. {{owner}} was emailed." [APP :1065 + owner notice]. Same email as an existing contact = linked, not duplicated (dedupe on trimmed lowercase email) [APPSTR flow 3]. Giving range shows only when Type = Donor or Funder (PUBLIC §5.9.1). Staff-logged inquiries get **no** auto-reply (the person didn't write in); the owner email still goes.

#### B3.4 Filter bar
```
Type [All types v]  Status [All statuses v]  Pillar [All pillars v]  Owner [Anyone v]  [x] Late only  [ Filter ]~  Clear
```
- Plain GET form so filtered views can be bookmarked [APP crm.ejs]. "Overdue only" renamed "Late only" (same param).

#### B3.5 Inquiry table
```
┌───────────────┬─────────────────────────┬─────────────────────┬───────────────┬──────────────┬─────────────────────────┐
│ ID · received │ Contact · organization  │ Type · pillar       │ Giving (USD)  │ Owner        │ Status · reply due      │
├───────────────┼─────────────────────────┼─────────────────────┼───────────────┼──────────────┼─────────────────────────┤
│ #42           │ {{contact_name}}        │ Business            │ $1,000–$4,999 │ {{owner}}    │ ‹New› ‹(flag) Late · 7 bus.  │
│ Nov 19, 2026  │ {{org or email}}        │ Clean Water & Shelt.│               │              │ days›                   │
├───────────────┼─────────────────────────┼─────────────────────┼───────────────┼──────────────┼─────────────────────────┤
│ #43           │ …                       │ University          │ ‹(lock) Hidden›    │ Unassigned   │ ‹New› Due Dec 4         │
└───────────────┴─────────────────────────┴─────────────────────┴───────────────┴──────────────┴─────────────────────────┘
```
- **Content:** columns per [NEON §3.7]. Status labels: New, Contacted, In conversation, Partner/Donor, Closed [INV fact sheet; DB stores `Partner-Donor`, `In Conversation`]. Late pill "Late · {{n}} business days" when New + no human reply + ≥ 5 business days [RBAC §3.5]. Otherwise "Due {{date}}" from `businessDays` service. "Possible spam" neutral pill when flagged [APP crm.ejs].
- **Masking:** without `crm:view_financials` the server strips `giving_range`; the cell shows `‹Hidden›` with a lock icon and sr-only "needs donor access" [RBAC §2.3].
- **Data:** `inquiries` + `contacts` + `inquiry_pillars` + `pillars` + `users` + `inquiry_flags`. Sort: Late first, then oldest received.
- **States:** *Empty, filters on*: "No inquiries match these filters." + "Clear filters" link [APP]. *Empty Late tab*: `check-circle` "No late inquiries. Every person has a reply within 5 business days." [NEON §2.2]. *No inquiries at all*: "No inquiries yet. Messages from the Contact and Get Involved forms land here."
- **Mobile 390:** each row → card: line 1 "#42 · {{name}}", line 2 type · pillar, line 3 status pills, line 4 "Owner: …"; the whole card is the link.
- **A11y:** the ID cell holds the only link (`aria-label="Inquiry 42 from {{name}}"`); masked cells are announced.

---

### B4. Inquiry detail
- **Route:** `GET /admin/crm/:id`; POST `/status`, `/owner`, `/triage`, `/note`, `/notes/:noteId/delete`, `/contact`, `/delete` [APP :811-1157]; **`[NEW]`** POST `/people` (add), `/people/:id/delete`, `/ai/draft` (make a draft reply), `/ai/draft/used`, `/ai/accept` (accept AI suggestions), `/auto-reply/resend`.
- **Who:** CRM read sees everything except money; edit actions need `canEditCrm`; delete needs `crm:view_financials`. Concern inquiries: Master only (B3).
- **Purpose:** read, reply from your own email, log it, move the status.
- **Primary action:** `Save note` with "I replied to this person" ticked.

#### B4.1 Header
```
← All inquiries
Inquiry #42 · {{contact_name}}
‹New›  ‹(flag) Late · 7 business days›  ‹Sorted by rules›    Received Nov 19, 2026, 9:12 AM · Reply due by Nov 26, 2026
```
- "Sorted by rules" / "Suggested by AI" / "Sorted by staff" [APP crm-detail.ejs].

#### B4.2 Two columns (2fr / 1fr)
```
┌─ LEFT (context + conversation) ─────────────────────────────────┐ ┌─ RIGHT (actions) ───────────────┐
│ Message  (h2)                                                    │ │ Status  (h2)                     │
│ ┌──────────────────────────────────────────────────────────────┐ │ │ New → Contacted → In conversation│
│ │ "{{message}}"  (canvas quote box, 68ch)                      │ │ │ → Partner/Donor → Closed         │
│ └──────────────────────────────────────────────────────────────┘ │ │  ●───────○─────────○──────○───○   │
│ Email        {{email}} (mailto)        Type      Business        │ │ Status [ Contacted      v]       │
│ Phone        {{phone}}                 Pillars   Clean Water …   │ │ [ Update status ]~               │
│ Organization {{org}}                   Giving    $1,000–$4,999   │ │──────────────────────────────────│
│ Country      United States · Utah      Support   Funding, Share  │ │ Owner  (h2)                      │
│                                                  expertise       │ │ Assigned to [ {{owner}}   v]     │
│ Auto-reply   ‹Auto-reply sent› Nov 19, 9:12 AM (doesn't count    │ │ [ Change owner ]~                │
│              as a reply)  — or — ‹Auto-reply failed› {{reason}}  │ │ Owner emailed Nov 19, 9:12 AM    │
│              [ Send auto-reply again ]~                          │ │──────────────────────────────────│
│ Last staff reply  –                                              │ │ Sorting  (h2)                    │
│                                                                  │ │ ▸ How AI helps here (if on)      │
│ First reply  (h2)                                                │ │ Type [Business v] ‹Suggested by AI›│
│ [ Draft a reply with AI ]~   (only when AI is on)                │ │ Routing pillar [ … v] ‹Suggested›│
│ Copy into your own email. It is never sent from this app.        │ │ Likely value: ‹High› ‹Suggested› │
│ [ textarea 10 rows: {{AI draft or fixed template}}            ]  │ │ Suggested owner: {{name}}        │
│ ‹AI draft — check every line› (only for AI drafts)               │ │  ‹Suggested by AI› (not assigned)│
│ [ I used this draft ]~  (logs approved_by / approved_at)         │ │ [ Accept suggestions ]~          │
│                                                                  │ │ [ Save sorting ]~                │
│ Notes  (h2)                                                      │ │──────────────────────────────────│
│ Add a note                                                       │ │ ▸ Contact details (edit)         │
│ [ textarea ]                                                     │ │──────────────────────────────────│
│ [x] I replied to this person (clears the late flag)              │ │ Other people at this             │
│ [ ] Financial note (hidden from staff without donor access)      │ │ organization  (h2)  [NEW]        │
│ [ Save note ]                                                    │ │ {{name}} · {{role}} · {{email}}  │
│                                                                  │ │   Remove                         │
│ ┌ timeline ───────────────────────────────────────────────────┐  │ │ ▸ Add a person                   │
│ │ ‹Owner emailed› to {{owner}} · Nov 19, 9:12 AM               │  │ │──────────────────────────────────│
│ │ ‹Replied› Sent intro email.  {{author}} · Nov 27, 10:02 AM   │  │ │ Other inquiries from this contact│
│ │ ‹Status› New → Contacted     {{author}} · Nov 27, 10:03 AM   │  │ │ #31 · Donor · Closed · Aug 2     │
│ │ ‹AI draft used› {{author}} · Nov 27, 10:01 AM                │  │ │──────────────────────────────────│
│ │ ▸ Delete note                                                │  │ │ ┌ panel-danger ────────────────┐ │
│ └──────────────────────────────────────────────────────────────┘  │ │ │ Delete this inquiry  (fin.)  │ │
└──────────────────────────────────────────────────────────────────┘ └──────────────────────────────────┘
```
- **Content and order:** the reply box moves up under the message, "Pipeline stage" becomes "Status", contact details collapse into `<details>`, and status + owner sit at the top of the right rail [NEON §3.8, §6 fix 8]. Section labels are sentence-case h2s (no uppercase). Facts list fields from [APP crm-detail.ejs] plus Country and Support. The status stepper is a visual `<ol>` (current step filled navy, past steps checked, future hollow), with the real control being the `<select>` (no drag) [NEON §5 2.5.7].
- **Auto-reply (required, CL-C08, CL-F09) `[NEW]`:** the public form always sends the fixed auto-reply from SR&C's domain through SES (SPF, DKIM, DMARC set on srca.life; `[NEEDS FROM SR&C: DNS access]`). The facts row shows **"Auto-reply sent {{time}}"** or **"Auto-reply failed: {{reason}}"** (e.g. "address bounced", "email service not reachable") from `inquiries.auto_reply_status` + `auto_reply_at`. On failure, `Send auto-reply again`~ (audited `CRM_AUTO_REPLY_SENT` / `_FAILED`). The auto-reply never clears Late.
- **Owner email (CL-C09) `[NEW]`:** on create (public form, staff log, or triage) and on every **Change owner**, the server emails the new owner: subject "New inquiry #{{id}} for you: {{type}}", body = type, pillar, received time, reply-due date and a link to this page (**no** message text, giving range or contact details in the email). The timeline logs "Owner emailed {{name}} · {{time}}" (or "Owner email failed: {{reason}}"). Audit `CRM_OWNER_CHANGED` (who → who) and `CRM_OWNER_NOTIFIED`. Success flash "Owner updated. {{name}} was emailed."
- **First reply box:** default content is the fixed template from `email_templates` by inquiry type, with `[First name]` filled in on the server. Known fix: the university template points to "Our open challenges are listed on our Get Involved page"; change it to the board URL (PUBLIC §5.10). SR&C sign-off line = `[NEEDS FROM SR&C: named contact and email (ask 2)]`.
- **Draft a reply with AI (CL-E03, CL-E05) `[NEW]`:** a POST button (no JS) shown only when the AI helper is on. The server sends the **scrubbed** message text (names, emails and phone numbers replaced, AI §2.2) + type + pillar, gets a draft, re-hydrates `[First name]` on the server, and re-renders the page with the draft in the textarea, a ‹AI draft — check every line› badge, and the hint "Edit before you use it. Nothing is sent from this app." **Nothing is ever sent from the app** (staff copy it into their own email). `I used this draft`~ stores `ai_draft_status='approved'`, `approved_by`, `approved_at` and the final edited text, audit `AI_DRAFT_APPROVED` (this is the human-approval record the Brief requires). If AI is off, slow or down: the textarea keeps the fixed template and a neutral line "AI is unavailable, so this is the standard template." (CL-E05 fallback).
- **"I replied" rule:** only a note with "I replied" sets `last_human_response_at` and clears Late. The auto-reply and "I used this draft" never clear it [RBAC §3.5]. Hint under the status select `[NEW]`: "Changing the status does not count as a reply. Tick 'I replied' when you write to them." (fixes the risk in [APPSTR flow 3]).
- **Other people at this organization (CL-C05, 402-12) `[NEW]`:** a list of extra contacts linked to the inquiry's organization (`contact_people` rows: name, email, role; `organization_id` from the main contact). `▸ Add a person` = name (required), email (required, valid, deduped against `contacts`), role (optional) + `Add person`~. `Remove` = small POST with confirm tick. Audit `CRM_CONTACT_ADDED` / `CRM_CONTACT_REMOVED`. Messages: "{{name}} added." · "Someone with that email is already on this inquiry." · "{{name}} removed." Empty: "No one else yet."
- **Messages:** [APP] "Note saved." · "The note was empty." · "Status set to {{status}}." · "Please pick one of the five statuses." · "Owner updated. {{name}} was emailed." · "That staff member is not active." · "Sorting updated." · "Contact details saved." / "Nothing changed." · "Another contact already uses that email. Open that contact instead." · "Tick \"Confirm\" to delete the note." · "Note deleted."
- **Delete panel** (`.panel-danger`: full 1px danger border + tint, `crm:view_financials` only): copy from [APP crm-detail.ejs] ("Use this when someone asks SR&C to remove their details, or for spam…"); reason field "(optional, no personal details)"; required tick "I understand this can't be undone"; red `Delete inquiry`. Success "Inquiry #{{id}} deleted." then redirect to the list. Audit keeps no name or message.
- **Masking:** without financials: Giving shows "Hidden (needs financial access)", financial notes are not rendered at all, the financial-note checkbox is absent, and "Likely value" shows "Hidden" [APP].
- **AI suggestions (CL-E01; only when Master turned AI on):** above Sorting, a collapsible `ⓘ How AI helps here` with the **same wording as the public privacy page `#ai`**: "The AI helper reads this message with names, emails and phone numbers removed, and suggests a type, pillar, likely value and owner, and flags possible spam. A person confirms every suggestion. It never assigns the owner and never sends anything." Suggestions render as `‹Suggested by AI›` chips next to each control: **Type**, **Pillar**, **Spam**, **Likely value** (High / Medium / Low / Unclear, from type + support types + giving range tier; masked without financials), and **Suggested owner** (a name from the triage rules' owners). "Suggest" is not "assign": the rules still set the owner; `Accept suggestions`~ applies the AI values to the form for a person to save. Every difference between the stored AI suggestion and the saved value writes `AI_TRIAGE_OVERRIDE` `{field, ai_value, human_value, user, time}` (feeds Accuracy, B12.1). When AI is off, nothing AI-related appears.
- **Data:** `inquiries` (+ `auto_reply_status`, `auto_reply_at`, `owner_notified_at`, `ai_draft_reply`, `ai_draft_status`, `ai_draft_approved_by`, `ai_draft_approved_at` `[NEW]`), `contacts`, `contact_people` `[NEW]`, `inquiry_pillars`, `inquiry_support_types`, `inquiry_notes`, `users`, `email_templates`, `inquiry_flags`, `ai_triage_json` (+ `likely_value`, `suggested_owner_id`).
- **States:** *Read-only role* (Viewer): right rail replaced by note "Your role can view inquiries but not change them." [APP]. *No notes*: "No notes yet." *404*: message page "We can't find that inquiry. It may have been deleted." *Concern inquiry opened by non-Master*: 404 (never reveal it exists).
- **Mobile 390:** single column in this order: header → message + facts → reply box → status → owner → notes form → timeline → sorting → contact details → other people → other inquiries → delete.
- **A11y:** the reply textarea has a visible label "First reply"; each `<form>` has its own heading; the timeline is an `<ol>` with `<time>`; delete tick + button are in one `<fieldset>` with legend "Delete this inquiry"; AI chips include the words "Suggested by AI".

---

### B5. Site editor (CMS: draft → publish, version history)
- **Route:** `GET /admin/site` (`?page=home` `[NEW param]`), `POST /admin/site/:id/draft` (`cms:edit`), `POST /admin/site/:id/publish` and `/rollback/:revisionId` (`cms:publish`) [APP :1276-1414]; preview `GET /admin/site/:id/preview` `[NEW]`; reorder `POST /admin/site/:id/move` `[NEW]`.
- **Who:** `cms:edit` or `cms:publish`. Editors save drafts; publishers make them live.
- **Purpose:** let non-technical staff change page text safely. A structured section editor, not a page builder [RBAC §3.2].
- **Primary action:** `Save draft` (editor) / `Publish` (publisher).

#### B5.1 Layout: page list + section editor
```
Site editor                                                              [ Accountability documents ]~
▾ Drafts and publishing
  Saving a draft never changes the live website. Someone with publish access checks the draft and
  clicks Publish; every published version is kept so it can be restored.
┌─ PAGES (240px) ─────────┬─ HOME · 2 sections ─────────────────────────────────────────────────────┐
│ ● Home        ‹1 draft› │ ┌ Hero ─────────────────────────── ‹Draft not published› ‹Live› ──────┐ │
│   About                 │ │ Live since Nov 20, 2026 ({{publisher}}) · last edited Nov 30 by …   │ │
│   Education             │ │ ┌ DRAFT (your edits) ───────────────┐ ┌ LIVE NOW (what visitors see)┐│ │
│   Clean Water & Shelter │ │ │ Title                             │ │ Rising together in the      ││ │
│   Job Creation          │ │ │ [Rising together in the Solomo…]  │ │ Solomon Islands             ││ │
│   Businesses            │ │ │ Body text                         │ │ Solomon Rise & Care helps   ││ │
│   Accountability        │ │ │ [textarea 5 rows…]   212/600      │ │ families with clean water,  ││ │
│   Get Involved          │ │ │ Button label (optional)           │ │ school fees, and local jobs ││ │
│   Contact               │ │ │ [Get involved          ]          │ │ — tracked in the field and  ││ │
│   Privacy               │ │ │ Button link (starts with / or     │ │ shared openly.              ││ │
│                         │ │ │ https://) [/get-involved ]        │ │ Button: Get involved →      ││ │
│ ─────────────────────── │ │ │ Image ▸ Choose a consented photo  │ │ /get-involved               ││ │
│ Not in the editor yet:  │ │ │ [ Save draft ]~  Preview draft ↗  │ │ [ Publish saved draft ]     ││ │
│ pages still use fixed   │ │ └───────────────────────────────────┘ └─────────────────────────────┘│ │
│ text (see B5.4)         │ │ ▸ Version history (4)        Move ↑  Move ↓        [ ] Hide section  │ │
│                         │ └────────────────────────────────────────────────────────────────────┘ │
│                         │ ┌ Impact intro ──────────────────────────────── ‹Live› ──────────────┐ │
│                         │ │ …                                                                   │ │
└─────────────────────────┴────────────────────────────────────────────────────────────────────────┘
```
- **Content:** help text and labels from [APP site.ejs]. Live examples shown are the real published seed copy: hero "Rising together in the Solomon Islands" / "Solomon Rise & Care helps families with clean water, school fees, and local jobs — tracked in the field and shared openly." / CTA "Get involved"; impact intro "Our impact, verified in the field" / "Every number on this page comes from field reports our staff have reviewed and approved."; About story and approach [INV §2, §3]. Final hero headline is a client pick [INV conflict 12].
- **Section names:** human names instead of keys: `hero` → "Hero", `impact_intro` → "Impact intro", `story` → "Our story", `approach` → "Our approach" `[NEW label map]`.
- **Page list:** `page_slug` values allowed by the DB: home, about, our-work, education, clean-water-shelter, job-creation, businesses, accountability, get-involved, contact, privacy [APP 004_cms.sql:15]. Pages with a draft show a warn pill.
- **Components:** 2-pane split (240px list + fluid editor), section panel with header badges, side-by-side Draft vs Live boxes (`.live-box`), character counters as static text "max 600" (no JS, `maxlength` enforces), `<details>` history.
- **Mobile 390:** page list becomes a `<select>` "Page" + Go button at the top; Draft and Live stack (Live first, collapsed in `<details>` "See what's live now").

#### B5.2 Draft, preview and publish interactions
- **Save draft** (`cms:edit`): validates title and body not empty ("The {{field}} can't be empty."), CTA URL starts with `/` or `https://` ("Button links must start with / or https://") [APP :1311-1318]. Success "Draft saved for {{page}} / {{section}}. It is not live until someone publishes it." [APP :1339]. Audit `CMS_DRAFT_SAVED`.
- **Preview draft ↗** `[NEW]`: opens the public page template with this section's draft text, inside a top banner "Draft preview. Visitors can't see this." `noindex`, staff session required, `Cache-Control: no-store`.
- **Publish saved draft** (`cms:publish`, only when the draft differs): success "{{page}} / {{section}} is now live." [APP :1372]; nothing to publish → info "There are no draft changes to publish." Audit `CMS_PUBLISHED`. The public route reads only published columns [APPSTR flow 4].
- **Editor without publish:** sees a muted line instead of the button: "Someone with publish access will check and publish this."
- **Publisher without edit:** inputs render `readonly` [APP site.ejs].
- **Readability check `[NEW, server-side, advisory]`:** under the body, a neutral note if any sentence > 20 words or banned words appear (beneficiaries, the poor, victims, villagers, Sync, Submit, Pipeline) [INV rule 5]: "Tip: 1 sentence is over 20 words. Short sentences are easier to read." Never blocks saving.
- **Number guard `[NEW]`:** saving a body that contains a digit run ≥ 3 next to words like "children", "stations", "staff", "families" shows a warn note: "Numbers on the site should come from the live counts, not typed text. Check this with the team." [INV rule 2]. Advisory only.

#### B5.3 Version history and rollback
```
▾ Version history (4)
  ● Published Nov 30, 2026, 2:10 PM by {{name}}                     (current)
  ○ Published Nov 20, 2026, 9:00 AM by {{name}}       [ Restore this version ]~
  ○ Restored  Nov 18, 2026, 4:44 PM by {{name}}       [ Restore this version ]~
  ▸ Show what changed (title / body / button)                         [NEW]
```
- **Content:** [APP site.ejs]. "Show what changed" `[NEW]` renders the revision's snapshot text next to the current live text (no diff library; two `<blockquote>`s).
- **Messages:** "Restored an earlier version of {{page}} / {{section}}." / "That version is incomplete and can't be restored." [APP :1394-1414]. Audit `CMS_ROLLBACK`.
- **Data:** `cms_sections` (draft_* and published_* columns), `cms_revisions` (`publish`, `rollback`, `draft_save`, `ai_draft`), `users`.

#### B5.4 Pages still hard-coded (empty state for the page list footer)
- Copy for staff: "These pages still use fixed text in the code: Education, Clean Water & Shelter, Job Creation, Businesses, Accountability, Get Involved, Contact. Ask your SR&C admin to request editable sections." [INV §16; no team names in staff copy].
- Pillar goals key `[NEW seeds]`: `education/goals`, `clean-water-shelter/goals`, `job-creation/goals` (unpublished; the public pillar page shows a Notice until published, PUBLIC §5.4 T2b).
- Hero button note: on `home/hero` the "Button label / link" fields drive the **second** action (white text link). The yellow Give button is fixed in code and always goes to the donor form (PUBLIC §5.1 S1). Help text: "The yellow Give button is fixed. This link is the second action."
- Proposed section keys `[NEW seeds]` so the list is not empty: `education/intro`, `clean-water-shelter/intro`, `job-creation/intro`, `businesses/lead`, `accountability/intro`, `get-involved/intro`, `contact/lead`, `privacy/contact`. Seed each with the current hard-coded text (e.g. contact lead "A real person on our team reads every message. We try to reply within 5 business days." [INV §12]) so nothing new is invented.

#### B5.5 Image picker (consent-first) `[NEW]`
- `<details>` "Choose a consented photo" lists only rows from `publishable_media` (approved, public-eligible, consent active for website, alt text present). Each option: 96px thumb, alt text, consent badge, and "Child in photo" warn badge when `is_minor`.
- Rules shown above the grid: "Only photos with website consent appear here. Pick photos of adults at work for the top of a page. Never use a photo of a child as the main image." [INV rule 7, SPEC2 §12].
- Hero/`hero`-keyed sections reject any media with `is_minor` consent (server error "Pick a photo of an adult for the top of the page.").
- Empty state: "No photos are ready for the website yet. Photos appear here after a reviewer publishes them." The public hero then falls back to the typographic hero (SPEC2 §5B).
- Withdrawal removes the photo from every section at once (the section keeps `draft_media_id` but the public read joins `publishable_media`, so it disappears) [INV rule 6].

#### B5.6 States + a11y
- *Empty DB*: "No page sections exist yet. They are created by the database seed." [APP]. *Hidden section*: neutral "Hidden" badge; tick "Hide section" `[NEW, cms:publish]` toggles `is_visible`; audit `CMS_SECTION_HIDDEN` / `CMS_SECTION_SHOWN`.
- Move ↑/↓ `[NEW]` swaps `display_order` (two small POST forms; disabled at the ends) [RBAC §3.2]; audit `CMS_SECTION_MOVED`.
- Every input has a visible label; Draft and Live boxes have headings ("Draft (your edits)", "Live now (what visitors see)") so screen-reader users can compare.

---

### B6. Consent records
- **Route:** `GET /admin/consent` (filters `?status=active|withdrawn&child=1&q=` `[NEW]`), `POST /admin/consent/:id/withdraw` [APP :1203, :1212]
- **Who:** `consent:manage` (Master, Website & Content Admin, Field Publisher).
- **Purpose:** see who agreed to what, and take a photo down the moment someone changes their mind.
- **Primary action:** `Withdraw consent`.

```
Consent records
Withdrawing consent removes every linked photo and story from the public site and map right away.
We can't erase copies someone already downloaded.

┌ Someone asked to be removed? ─────────────────────────────────────────────────────────────────┐
│ Find their record below and withdraw it. Withdrawal contact for families:                     │
│ [NEEDS FROM SR&C: named in-country withdrawal contact or phone (ask 17)]                      │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
Status [Active v]  [x] Children only   Name [__________]  [ Filter ]~
┌────────────────┬──────────────────────┬────────────────────────┬──────────────────┬──────────────┬───────────┬───────────────────────────┐
│ Person         │ Guardian             │ Allowed uses           │ Linked to        │ Recorded     │ Status    │ Action                    │
├────────────────┼──────────────────────┼────────────────────────┼──────────────────┼──────────────┼───────────┼───────────────────────────┤
│ {{name}}       │ –                    │ SR&C website and donor │ Entry #118       │ Nov 28, 2026 │ ‹Active›  │ ▸ Withdraw…               │
│                │                      │ reports                │ 2 photos (1 pub.)│ {{recorder}} │           │                           │
│ {{name}} ‹Child│ {{g_name}} (Parent)  │ Only inside SR&C       │ Entry #120 · 1   │ Nov 29, 2026 │ ‹Active›  │ ▸ Withdraw…               │
│ {{name}}       │ –                    │ SR&C reports to donors │ Entry #097       │ Oct 2, 2026  │ ‹Withdrawn│ –                         │
│                │                      │                        │                  │              │  Nov 3›   │                           │
└────────────────┴──────────────────────┴────────────────────────┴──────────────────┴──────────────┴───────────┴───────────────────────────┘
  ▾ Withdraw…  (expanded row)
    This takes down 2 photos (1 is public now): [thumb] [thumb]
    [x] Confirm   [ Withdraw consent ]!
```
- **Content:** head copy [APP consent.ejs]. "Allowed uses" use the field app's words: "Only inside SR&C (staff records)", "SR&C reports to donors and partners (not the website)", "SR&C website and donor reports" [APP form.js USES]. Withdrawal is honest about downloaded copies [INV §13].
- **Interaction:** the withdraw `<details>` shows what will come down (thumb list from private preview route), then the required Confirm tick and red button [NEON §1.2]. Success "Consent withdrawn. {{n}} photo(s) removed from the public site." / "Consent was already withdrawn." [APP :1218]. Effects: `withdrawn_at = NOW()`, media unpublished, public media endpoint refuses the bytes (`no-store`), map popups lose "Show photo", audit `CONSENT_WITHDRAWN` [APPSTR flow 2].
- **Components:** filter form, `.data-table`, badges, danger button.
- **Data:** `consent_records` JOIN `users`, photo counts from `field_entry_photos`/`media_assets`.
- **States:** *Empty*: "No consent records yet. They are created when field staff record consent before taking a photo." *Filter empty*: "No records match." *Preview*: Withdraw disabled.
- **Privacy:** person and guardian names appear only here and in review; never sent to AI [AI §2.1]. Page is `noindex` like all admin.
- **Story consent `[NEW]`:** story consents (from the phone's Story entry or the office, B15) appear in the same table with "Linked to: Story #{{id}}" and the use "SR&C website and donor reports" (stories have no narrower public use). Withdrawing takes the story off Home and pillar pages on the next request.
- **Multi-person photos:** one consent row **per person shown** (C4); a photo is publishable only while **every** linked consent is active. Withdrawing any one takes the photo down.
- **Why consent records are withdraw-only (no edit, no delete; CRUD note, 403-07):** a consent record is the evidence of what a person agreed to and when. Editing it would rewrite that evidence, and deleting it would erase the proof that a published photo was allowed. So the "delete" a person can ask for is **withdrawal** (it removes every linked photo and story from public use at once), and a wrong record is fixed by withdrawing it and recording a new one. Audit `CONSENT_RECORDED` (on sync) and `CONSENT_WITHDRAWN`. If a person asks for their data to be erased entirely, the Master can **redact** the name fields (`[redacted]`), keeping the date, uses and withdrawal; audit `CONSENT_REDACTED`.
- **Mobile 390:** cards; Withdraw disclosure full width at the bottom of each card.
- **A11y:** "Child" is a word badge; the Confirm checkbox label includes the person: "Confirm withdrawing consent for {{name}}".

---

### B7. Users
- **Route:** `GET/POST /admin/users`; POST `/users/:id/roles`, `/active`, `/reset-mfa`, `/sign-out` [APP :1577-1775]
- **Who:** `roles:manage` (grant ceiling: you can only give roles whose permissions you hold; non-Masters can't touch Master accounts; nobody edits their own roles) [APP users.ejs].
- **Purpose:** add staff, give roles, recover lost phones, remove access without deleting history.
- **Primary action:** `Create user`.

```
Users                                                                         [ + Add a staff member ]
                                                                               (anchor to form below)
Status [Active v]  Role [Any v]  [ Filter ]~
┌──────────────────────────┬──────────────────────────────────┬──────────┬───────────────┬────────────┬─────────────────────┐
│ Name                     │ Roles                            │ MFA      │ Last sign-in  │ Status     │ Actions             │
├──────────────────────────┼──────────────────────────────────┼──────────┼───────────────┼────────────┼─────────────────────┤
│ {{full_name}}            │ ‹Field Worker›                   │ Set up   │ Nov 30, 2026  │ ‹Active›   │ ▸ Manage            │
│ {{email}}                │ ▸ Change roles                   │          │               │            │                     │
├──────────────────────────┼──────────────────────────────────┼──────────┼───────────────┼────────────┼─────────────────────┤
│ {{you}} (you)            │ ‹Master / Super Admin›           │ Set up   │ today         │ ‹Active›   │ –                   │
│                          │ You can't change your own roles. │          │               │            │                     │
└──────────────────────────┴──────────────────────────────────┴──────────┴───────────────┴────────────┴─────────────────────┘
  ▾ Manage (expanded)
    [ Deactivate ]~     Keeps their past work attributed to them.
    [ Reset MFA ]~      For a lost or new phone. They set up codes again at next sign-in.
    [ Sign out everywhere ]~
Add a staff member  (h2)
┌──────────────────────────────┬────────────────────────────────────────┐
│ Full name [______________]   │ Email [___________________________]    │
│ Temporary password (12+      │ Role (only roles you may give out)     │
│ characters) [__________]     │ [ Field Worker                    v]   │
│ Share it privately. They set up sign-in codes at first sign-in.       │
│ [ Create user ]                                                       │
└───────────────────────────────────────────────────────────────────────┘
```
- **Content:** labels and rules from [APP users.ejs]. "Manage" disclosure `[NEW]` calms the row (three buttons → one summary). Role chips show the role name; hovering is not needed, the Roles page explains them.
- **Messages:** [APP] "Name, a valid email, a role, and a temporary password of at least 12 characters are required." · "User #{{id}} created. Share the temporary password privately; they set up MFA at first sign-in." · "A user with that email already exists." · "Role assigned." / "Role removed." · "You can't deactivate your own account." · "User deactivated. Their past work stays attributed to them." · "MFA reset and {{n}} live session(s) signed out. They set up their authenticator app again at next sign-in." · "{{n}} live session(s) signed out. They will need their authenticator code on every device."
- **Data:** `users`, `user_roles`, `roles`, `trusted_devices`, `session`/`user_sessions`; audit for every action.
- **States:** *Only you*: "You're the only staff account. Add people below." *Only one Master* `[NEW]`: warn banner (full border, no side bar) "Only one Master account exists. If that phone is lost, nobody can reset sign-in codes. Add a second Master." (A3). The server refuses to deactivate or demote the last Master ("SR&C needs at least one Master account."). *Staff list pending*: info notice "[NEEDS FROM SR&C: staff list and roles for admin accounts (ask 18)]". Never seed real staff with default passwords on the public deployment [APPSTR §5]. Grader accounts (A6) show a neutral ‹Grader› badge and are deactivated before handoff.
- **Mobile 390:** cards; Add form first collapsed in `<details>`.
- **A11y:** role select per row labelled "Role for {{name}}" [APP]; the password field `autocomplete="new-password"`, `minlength="12"`.

---

### B8. Roles + Preview as role
- **Route:** `GET/POST /admin/roles`; `POST /admin/preview/start` (role_id), `POST /admin/preview/stop` [APP :1776, auth :560-596]
- **Who:** `roles:manage`.
- **Purpose:** see exactly what each role can do, build custom roles, and check a role's view before giving it to someone [RBAC §2.3, §4.1].
- **Primary action:** `Preview as this role`.

```
Roles
▸ How roles work
  A role is a named set of permissions, and a person can hold more than one role. Changes apply on the
  person's next page load, because permissions are checked on the server every time.

┌───────────────────────────────┬──────────────────────────────────────────────────┬────────┬────────────────────────┐
│ Role                          │ Can do                                           │ People │                        │
├───────────────────────────────┼──────────────────────────────────────────────────┼────────┼────────────────────────┤
│ Master / Super Admin ‹System› │ Everything                                       │ {{n}}  │ [ Preview as role ]~   │
│ Website & Content Admin       │ ✓ Review and approve field entries ✓ Edit website│ {{n}}  │ [ Preview as role ]~   │
│ ‹System› · brief role: editor │ ✓ Publish website ✓ Consent                      │        │                        │
│                               │ ✓ See inquiries (no money)                       │        │                        │
│ Viewer ‹System› · viewer      │ ✓ See inquiries (no money) · read only           │ {{n}}  │ [ Preview as role ]~   │
│ Field Worker ‹System› · field │ ✓ Send own field entries · no staff portal       │ {{n}}  │ (opens field app only) │
└───────────────────────────────┴──────────────────────────────────────────────────┴────────┴────────────────────────┘

Permission grid (read-only)                     rows = 8 permissions, columns = roles, cells = ✓ / –
┌─────────────────────────────────────┬────────┬───────┬─────────┬───────────┬──────────┬────────┬────────┐
│                                     │ Master │ Users │ Website │ Field Pub.│ Field Rev│ Field W│ Viewer │
│ Send own field entries              │   ✓    │   –   │    –    │     ✓     │    ✓     │   ✓    │   –    │
│ Review and approve field entries    │   ✓    │   –   │    ✓    │     ✓     │    ✓     │   –    │   –    │
│ Edit website drafts                 │   ✓    │   –   │    ✓    │     ✓     │    –     │   –    │   –    │
│ Publish website                     │   ✓    │   –   │    ✓    │     ✓     │    –     │   –    │   –    │
│ Manage consent and withdrawals      │   ✓    │   –   │    ✓    │     ✓     │    –     │   –    │   –    │
│ See inquiries (money hidden)        │   ✓    │   –   │    ✓    │     –     │    –     │   –    │   ✓    │
│ See giving ranges, export CSV       │   ✓    │   –   │    –    │     –     │    –     │   –    │   –    │
│ Manage users and roles              │   ✓    │   ✓   │    –    │     –     │    –     │   –    │   –    │
└─────────────────────────────────────┴────────┴───────┴─────────┴───────────┴──────────┴────────┴────────┘

Create a custom role  (h2)
Role name [____________]   Description [______________________________]
Permissions
 [ ] Submit & Edit Own Field Entries    field:submit_own     Submit new field records and edit own unapproved …
 [ ] Review & Approve All Field Entries field:review_all     …   (8 rows; keys you don't hold are disabled + "You don't hold this")
[ Create role ]
```
- **Content:** permission labels and descriptions from the DB seed [APP 01_reference.sql L14-22]; "Can do" plain-English summaries `[NEW]`; grid values from the seed grants (§0.6). Brief alias shown so graders can map admin/editor/viewer [RUBRIC IS 403 #4].
- **Preview as role:** button posts `role_id`; success redirects to `/admin` with the banner (B0.4). Field Worker shows "(opens field app only)" because the admin portal refuses that role; preview of Field Worker is not offered. Refusal (e.g. role above your ceiling) → error "You can only preview roles you could give out." + audit `PREVIEW_ROLE_REFUSED`.
- **Create role messages:** "A role needs a name and at least one permission." · "Role \"{{name}}\" created." · "A role with that name already exists." [APP :1812-1835]. Ceiling note for non-Masters: "You can only include permissions you hold yourself (plus "submit own field entries"). Only a Master Admin can create a role with all 8 permissions." [APP roles.ejs].
- **Data:** `roles`, `role_permissions`, `permissions`, `user_roles` counts.
- **States:** custom roles get "Custom" neutral badge; system roles are read-only (clone `[NEW]` link "Copy to a new role" prefills the form via `?clone=id`).
- **Edit and delete custom roles `[NEW]` (CRUD, 403-07):** each custom role row has `Edit` (name, description, permissions; same ceiling rules; audit `ROLE_UPDATED`) and `▸ Delete role` (required tick "I understand this can't be undone" + red `Delete role`!). Delete is refused while people hold the role ("{{n}} people still have this role. Remove it from them first."). Success "Role \"{{name}}\" deleted." Audit `ROLE_DELETED`. System roles can't be edited or deleted.
- **Mobile 390:** role table → cards; permission grid scrolls inside `.table-wrap` with a sticky first column.
- **A11y:** grid uses `<th scope="row">` for permission names, cells are "Yes"/"No" in sr-only text next to the ✓/– glyph.

---

### B9. Accountability documents
- **Route:** `GET/POST /admin/documents` (`?edit=id`), POST `/documents/:id`, `/documents/:id/delete` [APP :1463-1567]
- **Who:** `cms:edit` or `cms:publish`; showing on the site or deleting a live document needs `cms:publish`.
- **Purpose:** keep the public Accountability "documents shelf" honest: real files only, with periods and audit status [INV §9].
- **Primary action:** `Add document`.

```
← Site editor
Accountability documents
These are listed on the public Accountability page when they are set to show on the website.

Shelf preview: what /accountability shows  (h2)                                          [NEW]
  Annual reports ........ ‹SR&C to provide›  Nothing posted yet.
  Governance documents .. ‹SR&C to provide›  Nothing posted yet.
  Financial summaries ... ‹SR&C to provide›  Audited statements: not yet available. We'll post them here.
  (one line per category, mirroring the public DocRow; design #32)

Add a document  (h2)
Kind of document [Annual report v]     Title [___________________________]
Reporting period [__________]  hint: Example: Jan–Dec 2026
Link to the file (https://) [______________________]   or  Upload PDF [NEW: S3/media_assets]
Audit status [Unaudited v]  (Audited / Unaudited)  [NEW column]
Order on the page [1]
Short summary (optional) [______________________________________]
[ Save as draft ]   (editors)      [ Publish ]   (publishers only)
```
- **Content:** head copy [APP documents.ejs]. Shelf placeholder copy "Audited statements: not yet available. We'll post them here." [INV §9]. Chips: Audited / Unaudited / SR&C to provide [INV §9]. Real documents: `[NEEDS FROM SR&C: annual report, financial statements or audit, bylaws, board list, conflict-of-interest policy (asks 10-11)]`.
- **Change:** the reporting-period example moves from `placeholder` to a hint [NEON §2.2 Forms].
- **Table:** Document (linked title + summary) · Kind · Period · Audit status `[NEW]` · On the website? (‹Shown›/‹Hidden›) · Added (date + who) · Actions (Edit, ▸ Delete with Confirm) [APP].
- **Messages:** [APP] "\"{{title}}\" saved." · "Tick \"Confirm\" to delete the document." · "\"{{title}}\" deleted." + validation (`https://` only).
- **Data:** `accountability_documents` (+ `audit_status` `[NEW]`), `users`, optional `media_assets` (PDF).
- **Draft → publish + history (CL-C14, coverage #12):** documents follow the managed-rows rule in B10.0: edits to a live document are saved as a draft and go live only when a publisher clicks Publish; every published version is kept with `Restore`.
- **States:** *No documents*: shelf preview shows three "SR&C to provide" lines (above) and the table shows "No documents yet." *Editor without publish*: "Someone with publish access decides when a document shows on the website." [APP].
- **Mobile 390:** shelf preview stacks; form single column.
- **A11y:** external links get `rel="noopener noreferrer"` and sr-only "(PDF, opens file)".

---

### B10. Projects & businesses + Team & partners `[NEW]`
Two pages, one pattern: a list + an edit form, the same create/edit/delete flow as Documents. Both feed public pages and the field app dropdown, so changes must be careful.

#### B10.0 Draft → publish + version history for managed rows `[NEW]` (CL-C13, CL-C14; coverage #12)
The Brief requires business profiles (and by extension team, partner and document rows shown publicly) to be **saved as drafts, published by an editor or admin, with version history**. Today these screens would write straight onto the live site. Rule for `projects_businesses`, `team_and_partners` and `accountability_documents`:
- **Storage:** each table gains `draft_json` (pending edits), `published_at`, `published_by`; a shared `entity_revisions` table (`entity_type`, `entity_id`, `snapshot_json`, `action` publish/restore, `created_by`, `created_at`) keeps every published version. Public queries read only the published columns (same pattern as `cms_sections`).
- **Editing a live row** (`cms:edit`) saves to `draft_json` and shows ‹Draft not published› next to ‹Live›; the edit form has `Save draft`~ and, for `cms:publish`, `Publish`. New rows start as drafts (‹Never published›).
- **History:** `▸ Version history ({{n}})` under each row's form, same layout as B5.3, with `Restore this version`~ (`cms:publish`; restoring creates a new published version; audit `ENTITY_RESTORED`).
- **Delete:** draft-only rows can be deleted by `cms:edit`; live rows need `cms:publish` + the confirm tick; the last published snapshot stays in `entity_revisions`.
- **Field app dropdown** (`projects_businesses.is_active`) is operational, not public copy, so the "Show in the field app list" toggle saves immediately (audited) without the draft step.
- **Audit:** `BUSINESS_CREATED / _UPDATED / _PUBLISHED / _DELETED`, `TEAM_CREATED / _UPDATED / _PUBLISHED / _DELETED`, `DOCUMENT_CREATED / _UPDATED / _PUBLISHED / _DELETED`, `ENTITY_RESTORED`.

#### B10.1 Projects & businesses
- **Route:** `GET/POST /admin/businesses`, `POST /admin/businesses/:id`, `/:id/delete`, `/:id/move` `[NEW]`
- **Who:** `cms:edit` (create, edit, hidden rows); `cms:publish` (Show on website, delete public rows).
- **Purpose:** manage the rows in `projects_businesses`: the public Businesses page profiles, the pillar project lists, the map's generalized locations, and the field app's "Project or business" dropdown.
- **Primary action:** `Save`.

```
Projects & businesses                                                         [ + Add a project or business ]
Filter: Kind [All v]  Pillar [All v]  Shown [All v]
┌────────────────────────────────┬─────────────────────┬─────────────────────┬──────────────┬───────────┬───────────┬────────────┐
│ Name                           │ Pillar · kind       │ Area                │ Status       │ Field app │ Website   │            │
├────────────────────────────────┼─────────────────────┼─────────────────────┼──────────────┼───────────┼───────────┼────────────┤
│ WASH Stations Program          │ Clean Water & Shelt.│ Solomon Islands     │ Ongoing      │ ‹In list› │ ‹Shown›   │ Edit ↑ ↓   │
│ School Fees Program            │ Education · project │ Honiara and outer   │ Ongoing      │ ‹In list› │ ‹Shown›   │ Edit ↑ ↓   │
│                                │                     │ islands             │              │           │           │            │
│ Café & Shave Ice Pilot         │ Job Creation · bus. │ Not yet reported    │ Pilot        │ ‹In list› │ ‹Shown›   │ Edit ↑ ↓   │
│                                │                     │                     │ (planning)   │           │           │            │
│ Farming & Gardens Pilot        │ Job Creation · bus. │ Site to be decided  │ Pilot        │ ‹In list› │ ‹Shown›   │ Edit ↑ ↓   │
│                                │                     │                     │ (planning)   │           │           │            │
└────────────────────────────────┴─────────────────────┴─────────────────────┴──────────────┴───────────┴───────────┴────────────┘
```
- **Content (seed rows, real names):** WASH Stations Program; Cyclone-Resilient Home Repairs; Widows & Single Mothers Food Support (all Clean Water & Shelter, Ongoing, "Solomon Islands"); School Fees Program (Education, "Honiara and outer islands"); Café & Shave Ice Pilot and Farming & Gardens Pilot (Job Creation, "Pilot (planning)") [INV §4, §5, §8]. Do **not** add the HER Project (possible only, needs permission) or the old invented seed years / SBD revenues [INV §8].
- **Edit form:**
```
Kind (•) Project  ( ) Business          Pillar [Job Creation v]
Name [__________________]               Web address name (slug) [cafe-shave-ice-pilot]  hint: lowercase, dashes
Area shown to the public [_____________]  hint: A town or province, never a home or village name.
One-line summary [____________________________________________]  max 200
Started (optional) [date]                Status [Pilot (planning) v]  (Pilot (planning) / Pilot / Growing / Self-sustaining / Ongoing)
Progress toward self-sustaining (optional) [_______________]
  hint: SR&C defines this. [NEEDS FROM SR&C: definition of "self-sustaining" (ask 12)]
Run by (optional) [________]  Only fill this in with the person's recorded consent. [NEW consent link]
Map point (optional)  Latitude [____]  Longitude [____]
  hint (businesses and town projects): Use the town or community center, rounded to 2 decimals (about 1 km). Never a home.
  hint (WASH, home repair, food support, school fees): Leave blank or use the province center. This work happens
        at members' homes, so the map shows it only to about 10 km or by province.
[x] Show in the field app list (active)          (saves right away, audited)
[ ] Show on the website   (publishers only)
[ Save draft ]~   [ Publish ] (publishers)   Cancel
▸ Version history (3)
```
- **Read-only facts panel (business rows):** "Staff as of {{date}}: {{active_employees}}" from the latest approved Business numbers entry, or "Not yet reported" [RBAC §3.3 aggregation rule; INV §8]. Revenue is never shown here or publicly unless SR&C supplies it for publication [INV §8]; finance users see "Revenue: reported privately in field entries".
- **Validation:** name and summary required; slug unique ("Another row already uses that web address name."); lat/lng both or neither, in range, auto-rounded with a note "Rounded to protect privacy." (2 decimals for businesses and town projects; **1 decimal** for home-based programs: WASH, home repairs, food support, school fees, per PUBLIC D6); turning off "Show in the field app list" when entries still point at it is allowed (old entries keep it).
- **Data:** `projects_businesses` (+ `run_by_consent_id` `[NEW optional]`), latest approved `field_entries` for staff counts.
- **States:** *Empty*: "No projects yet. Add one so field staff can pick it." *Missing facts*: public card shows "Not yet reported" for empty fields [INV §8]: `[NEEDS FROM SR&C: start dates, sites, leads with consent, staff counts (ask 12)]`.
- **A11y / mobile:** same table→card and form rules as B9. Move ↑/↓ buttons labelled "Move {{name}} up".

#### B10.2 Team & partners
- **Route:** `GET/POST /admin/team`, `POST /admin/team/:id`, `/:id/delete`, `/:id/move` `[NEW]`
- **Who / primary action:** as B10.1.
- **Purpose:** manage `team_and_partners` rows (leadership, board, partner) for the About page [RBAC §3.2].

```
Team & partners
Tabs: Leadership (0) · Board (0) · Partners (0)
┌ Empty state ───────────────────────────────────────────────────────────────────────────────────────┐
│ (i) No board members yet. The About page shows "SR&C will add its board members and their roles   │
│     here." and lists the board under "Waiting on SR&C".                                           │
│     [NEEDS FROM SR&C: board names, roles, short bios, headshots (ask 8)]                            │
│     [ + Add a person ]                                                                              │
└────────────────────────────────────────────────────────────────────────────────────────────────────┘
Form: Type (•) Leadership ( ) Board ( ) Partner · Name · Role or category · Short bio (max 400) ·
      Website (https://, partners) · Photo ▸ Choose a consented photo · Order · [ ] Show on the website
      [ Save draft ]~  [ Publish ] (publishers)  · ▸ Version history   (B10.0)
```
- **Rules printed above the form (from INV):** "Local leaders come first. Founders stay behind the scenes." [INV rule 11] · "Only name a partner after SR&C says we may. No logo wall." [INV §3] · "World Vision is a possible pilot partner, not a current partner." [INV §3] · Partners named in sources but pending permission: Orchard Charities (main funder), BYU Pathway [INV §3] `[NEEDS FROM SR&C: which partners we may name (ask 9)]`.
- **Data:** `team_and_partners` (`entity_type`, `name`, `role_or_category`, `bio_or_description`, `website_url`, `media_id`, `display_order`, `is_public`).
- **Validation:** name required; website must start with `http(s)://` [APP 004_cms.sql:83]; photo must come from consented media (B5.5).
- **About page notice stays** until board, legal and partner rows exist [INV conflict 24].

---

### B11. University board (challenges + applications) `[NEW]`
- **Route:** `GET /admin/university`, `POST /admin/university/challenges`, `/challenges/:id`, `/challenges/:id/delete`, `POST /admin/university/applications/:id/status` `[NEW]`
- **Who:** challenges: `cms:edit` (save hidden), `cms:publish` (show on site). Applications (they hold contact details): CRM read to view, `canEditCrm` to change status.
- **Purpose:** post open problems for student teams and track applications. V1 scope is an open-problems list; scoring and milestone funding are Phase 2, handled offline [INV §11, APPSTR §4 "Defer"].
- **Primary action:** `Save challenge`.

```
University board
Phase 1: an open-problems list. Scoring and milestone funding are handled by SR&C staff (Phase 2).

Tabs:  Challenges (2) · Applications (0)

Challenges  (h2)
┌──────────────────────────────────────────────────┬───────────────┬───────────┬──────────┬───────────────┐
│ Title                                            │ Pillar        │ Status    │ Website  │               │
├──────────────────────────────────────────────────┼───────────────┼───────────┼──────────┼───────────────┤
│ ‹DEMO› Low-cost water quality checks for WASH    │ Clean Water … │ Open      │ ‹Hidden› │ Edit          │
│ stations                                         │               │           │          │               │
│ ‹DEMO› Offline bookkeeping for the café pilot    │ Job Creation  │ Open      │ ‹Hidden› │ Edit          │
└──────────────────────────────────────────────────┴───────────────┴───────────┴──────────┴───────────────┘
[NEEDS FROM SR&C: real open problems, eligibility, funding notes, a university partnerships contact (ask 14)]

Form: Pillar · Title · Problem (what is hard today) · Outcome we want · Who can apply (eligibility) ·
      Funding note (optional, USD) · Status (Open / In Progress / Closed) · [ ] Show on the website
[ Save challenge ]

Applications  (h2)
┌──────┬──────────────────────┬──────────────────┬──────────────┬───────────┬──────────────┬──────────────────────────┐
│ #    │ Team · university    │ Challenge        │ Received     │ Score     │ Status       │ Change status            │
│ 7    │ {{team}} · {{univ}}  │ Water checks     │ Nov 30, 2026 │ 14 / 20   │ ‹Applied›    │ [Under Review v] [Save]~ │
│      │                      │                  │              │ ▸ Score   │              │ ▸ Delete application     │
└──────┴──────────────────────┴──────────────────┴──────────────┴───────────┴──────────────┴──────────────────────────┘
▸ Score (expanded): Fit with the problem [1–5] · Team skills [1–5] · Can work with SR&C staff remotely [1–5] ·
  Plan is realistic in one semester [1–5] · Note (optional) · [ Save score ]~
```
- **Content:** the two seeded challenges are **DEMO** and must never show publicly as SR&C asks [INV §11]: render a ‹DEMO› neutral badge and block "Show on the website" for them (server refuses: "Demo challenges can't go on the website.") `[NEW is_demo flag or seed marker]`. Application statuses: Applied, Under Review, Approved, Completed, Declined [APP 005_crm.sql:169]. Funding transfers happen offline [RBAC §3.5]; say so under the funding field.
- **`{{team}}` source (coverage #38):** the public university form now has an optional "Team name" field (PUBLIC §5.9.1 field 9b) stored on the inquiry and copied to `university_applications.team_name`. Blank → the column shows the program/class instead.
- **Minimal rubric score `[NEW]` (CL-B10, cheap close):** 4 criteria rated 1–5 (Fit with the problem · Team skills · Can work with SR&C staff remotely · Plan is realistic in one semester), total out of 20, stored in `university_application_scores` (`criterion`, `score`, `scored_by`, `scored_at`). Criteria are `[TEAM DRAFT]`; SR&C can rename them. Milestone funding stays Phase 2 and offline; the Phase 2 justification is written in the Problem/Solution Matrix (column 5) and the pitch. Audit `APPLICATION_SCORED`.
- **Delete application `[NEW]` (CRUD):** `▸ Delete application` (`canEditCrm`; required tick + red button). Removes the application row only; the linked inquiry stays in Inquiries. Audit `APPLICATION_DELETED`. Status changes audit `APPLICATION_STATUS_CHANGED`. Challenge create/edit/delete audit `CHALLENGE_CREATED / _UPDATED / _DELETED`.
- **Data:** `university_challenges`, `university_applications` JOIN `contacts`, linked `inquiry_id` (university inquiries from the public form). "Open inquiry #{{id}}" link per application.
- **States:** *No applications*: "No applications yet. University inquiries arrive in Inquiries first." *No permission for applications*: tab hidden.
- **Mobile 390:** tabs + cards. **A11y:** status select labelled "Status for application 7".

---

### B12. AI helper (ships off) + Inquiry routing
#### B12.1 AI helper
- **Route:** `GET/POST /admin/settings/ai` [APP :1904, :1913]
- **Who:** Master only.
- **Purpose:** show that SR&C runs at $0 with rules, let the Master turn on an optional Bedrock helper with clear limits, and **measure how often staff override it**.
- **Primary action:** `Turn AI helper on` (only after the confirm tick).

```
AI helper                                                                                ‹Off›
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ Ships off. $0 when off.                                                                      │
│ SR&C never needs AI. Every inquiry is sorted by the free routing rules whether this is on    │
│ or off. When on, the helper does three things through Amazon Bedrock ({{model_id}} in        │
│ {{aws_region}}) in our own AWS account, so there is no outside API key:                      │
│  1. Suggests a type, pillar, likely value and owner for each inquiry, and flags spam.        │
│  2. Drafts a first reply for staff to edit and send from their own email.                    │
│  3. Drafts a donor update from approved field entries and stories.                           │
│  • What it reads: the message text with names, emails and phone numbers removed; approved,   │
│    consented field totals by area. Never the families' names, contacts, exact locations or   │
│    photos.                                                                                   │
│  • A person confirms every suggestion and approves every draft. It never assigns an owner,   │
│    and never sends or publishes anything.                                                    │
│  • If it is slow or down, the rules and fixed templates take over and the status shows       │
│    "Unavailable, using rules".                                                               │
│  • It gives up after {{timeout}} seconds and stops at {{limit}} calls a month ("Monthly      │
│    limit reached"). Expected cost when on: well under $1 USD a month.                        │
│ Calls this month: {{used}} of {{limit}}.                                                     │
│                                                                                              │
│ [ ] I understand the helper only suggests, and staff make every decision.     [NEW]          │
│ [ Turn AI helper on ]                                                                        │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
Not on the public site or the field app  (h2)
AI is never used on srca.life or in the field app. No family's details or photos are ever sent. [INV rule 20]

Accuracy (last 30 days)  (h2)                                                             [NEW]
┌────────────────────┬──────────────┬────────────────┬──────────────┬────────────────────────┐
│ Field              │ Suggestions  │ Kept by staff  │ Overridden   │ Agreement              │
├────────────────────┼──────────────┼────────────────┼──────────────┼────────────────────────┤
│ Type               │ {{n}}        │ {{n}}          │ {{n}}        │ {{pct}}%               │
│ Pillar             │ …            │ …              │ …            │ …                      │
│ Spam flag          │ …            │ …              │ …            │ …                      │
│ Likely value       │ …            │ …              │ …            │ …                      │
│ Suggested owner    │ …            │ …              │ …            │ …                      │
│ Draft replies used │ {{n}} drafts │ {{n}} used     │ –            │ {{pct}}% used          │
└────────────────────┴──────────────┴────────────────┴──────────────┴────────────────────────┘
30-inquiry test: {{result summary}} · Open the full report ↗ (docs/AI_ACCURACY_TEST.md)
  [NEEDS FROM TEAM until run: run the 30+ sample inquiries and record type, pillar, value, spam and owner accuracy]

Recent AI calls (last 20)  (h2)                                                           [NEW]
┌────────────────────┬────────────────┬─────────────┬──────────┐
│ When               │ Task           │ Result      │ Time     │
│ Nov 30, 2:14 PM    │ Inquiry triage │ ‹Success›   │ 812 ms   │
└────────────────────┴────────────────┴─────────────┴──────────┘
Empty: "No AI calls. The helper is off."
```
- **Content:** body copy adapted from [APP settings-ai.ejs]; defaults from `ai_settings` (monthly limit 500, triage timeout 3,000 ms) [APP 006_ai_and_triage.sql:84-85]. Badge states: Off / Ready / Unavailable, using rules / Monthly limit reached. Never show prompts, payloads or inquiry text in the call log.
- **One privacy wording (coverage #27):** the "What it reads" line, the B4 "How AI helps here" note, PUBLIC `/privacy#ai` and `docs/AI_PRODUCT_SPEC.md` (Parker; provider, data sent, USD cost, fallback, how to retire it) use the **same** statement: scrubbed message text yes; family data never. This replaces the old line that said it "never sees … messages", which contradicted the privacy page and the guardrails spec (AI §2.1 allows scrubbed message text).
- **Accuracy (CL-E02, CL-E08):** computed from `ai_triage_json` (stored suggestions) vs. the saved values, using the `AI_TRIAGE_OVERRIDE` rows (B4). Agreement = kept ÷ suggestions. Draft usage from `ai_draft_status`. Shows "Not enough data yet (fewer than 10 suggestions)." below 10. The 30-inquiry test report links here (rubric IS 403 #8).
- **Messages:** on "AI helper is on. Rules still pick every owner." / off "AI helper is off. No AI calls will be made." `[NEW copy]`; missing tick "Tick the box to confirm before turning the helper on." Audit `AI_ENABLED` / `AI_DISABLED`.
- **Data:** `ai_settings`, `ai_call_logs` (workflow, status, latency only), `ai_triage_json`, `audit_logs` (`AI_TRIAGE_OVERRIDE`), `inquiries.ai_draft_status`.
- **Conflict noted:** [AI §1] names Gemini/GPT; the built app uses Bedrock with no outside key. This page and the handoff doc follow the build.

#### B12.2 Inquiry routing (existing, short)
- **Route:** `GET/POST /admin/settings/triage` [APP :1839-1900]; **who:** `roles:manage`; **purpose:** the free rules that pick each new inquiry's owner; **primary action:** `Save rule`.
- Layout as today [APP triage.ejs]: rules table (Type · Pillar · Owner · Fit · Priority · Remove) above an "Add or replace a rule" form. Lead: "New inquiries go to the owner of the most specific matching rule. Lower priority numbers win ties." Empty row: "No rules yet. Inquiries will arrive unassigned." Messages: "Routing rule saved. New inquiries use it right away." · "Rule removed." · "Pick an owner for the rule."
- Add a **"Test a rule" helper** `[NEW]`: Type + Pillar selects → "This inquiry would go to {{owner}} (rule #{{id}})." Server-side GET, no JS.
- **Owner email (CL-C09):** every rule's owner gets the "New inquiry for you" email when a new inquiry routes to them (B4). A built-in rule routes `topic='concern'` to the Master only and can't be removed (it shows a ‹Fixed› badge).

---

### B13. Audit log `[NEW]`
- **Route:** `GET /admin/audit?actor=&action=&area=&from=&to=&before=` `[NEW]`; optional `GET /admin/audit/export.csv` (Master only).
- **Who:** `roles:manage`. Money-related details (giving range, financial note text) are masked unless the viewer has `crm:view_financials`. IP addresses shown to Master only.
- **Purpose:** answer "who changed this, and when?" for consent, publishing, roles and CRM. The table is append-only in the database [APP 001_rbac.sql audit trigger].
- **Primary action:** `Filter`.

```
Audit log
Every important action is recorded here. Records can't be edited or deleted.
Who [Anyone v]  What [Any action v]  Area [Any v]  From [date] To [date]  [ Filter ]~  Clear
┌──────────────────────┬────────────────┬───────────────────────────────────┬────────────────────────┬────────────────┐
│ When                 │ Who            │ What happened                     │ On                     │ Details        │
├──────────────────────┼────────────────┼───────────────────────────────────┼────────────────────────┼────────────────┤
│ Nov 30, 2026 2:14 PM │ {{name}}       │ ‹Consent› Consent withdrawn       │ Consent record #12     │ ▸ 2 photos     │
│ Nov 30, 2026 2:10 PM │ {{name}}       │ ‹Website› Published               │ home / hero            │ ▸ View         │
│ Nov 30, 2026 1:58 PM │ {{name}}       │ ‹Field› Entry approved            │ Entry #118             │ ▸ View         │
│ Nov 30, 2026 1:02 PM │ System         │ ‹Sign-in› Sign-in failed          │ {{email masked}}       │ ▸ View         │
└──────────────────────┴────────────────┴───────────────────────────────────┴────────────────────────┴────────────────┘
                                                                               [ Older entries → ]
```
- **Human labels** for `action_type` (map; unknown types show the raw key):

| Area | action_type → label |
|---|---|
| Sign-in | LOGIN_SUCCESS "Signed in" · LOGIN_FAILED "Sign-in failed" · MFA_ENROLLED "Set up sign-in codes" · MFA_FAILED "Wrong code" · MFA_RESET "Sign-in codes reset" · **MFA_BACKUP_CODES_CREATED "Backup codes made"** · **MFA_BACKUP_CODE_USED "Backup code used"** · ACCOUNT_LOCKED "Account locked" · ACCOUNT_UNLOCKED "Account unlocked" · SESSIONS_ENDED "Signed out everywhere" · TRUSTED_DEVICES_REVOKED "Trusted devices removed" |
| Field | **FIELD_ENTRY_CREATED "Entry received from a phone"** · **FIELD_ENTRY_SYNCED "Entry update received"** · FIELD_ENTRY_APPROVED "Entry approved" · **FIELD_APPROVAL_UNDONE "Approval undone"** · FIELD_ENTRY_RETURNED "Entry returned" · **FIELD_ENTRY_REJECTED "Entry rejected"** · **FIELD_ENTRY_REOPENED "Entry moved back to Waiting"** · FIELD_ENTRY_EDITED "Entry edited" · **FIELD_ENTRY_ADMIN_EDITED "Entry edited by office"** · **FIELD_ENTRY_DELETED "Entry deleted"** · FIELD_ENTRY_SYNC_CONFLICT "Two versions saved" · FIELD_CONFLICT_RESOLVED "Conflict settled" |
| Photos & consent | PHOTO_PUBLISHED "Photo made public" · PHOTO_UNPUBLISHED "Photo made private" · PHOTO_PUBLISH_REFUSED "Photo publish blocked" · **CONSENT_RECORDED "Consent recorded"** · CONSENT_WITHDRAWN "Consent withdrawn" · **CONSENT_REDACTED "Consent names removed"** |
| Website | CMS_DRAFT_SAVED "Draft saved" · CMS_PUBLISHED "Published" · CMS_ROLLBACK "Older version restored" · **CMS_SECTION_HIDDEN / _SHOWN "Section hidden / shown"** · **CMS_SECTION_MOVED "Section moved"** · DOCUMENT_CREATED / _UPDATED / **_PUBLISHED** / _DELETED "Document added / changed / published / deleted" · **BUSINESS_CREATED / _UPDATED / _PUBLISHED / _DELETED "Project or business added / changed / published / deleted"** · **TEAM_CREATED / _UPDATED / _PUBLISHED / _DELETED "Person or partner added / changed / published / deleted"** · **ENTITY_RESTORED "Older version restored"** · **STORY_DRAFT_SAVED / STORY_PUBLISHED / STORY_UNPUBLISHED / STORY_DELETED "Story draft saved / published / taken down / deleted"** · **DONOR_UPDATE_GENERATED / _APPROVED / _EXPORTED "Donor update drafted / approved / exported"** |
| University | **CHALLENGE_CREATED / _UPDATED / _DELETED "Challenge added / changed / deleted"** · **APPLICATION_STATUS_CHANGED "Application status changed"** · **APPLICATION_SCORED "Application scored"** · **APPLICATION_DELETED "Application deleted"** |
| Inquiries | CRM_INQUIRY_CREATED "Inquiry logged" · CRM_STATUS_CHANGED "Status changed" · **CRM_OWNER_CHANGED "Owner changed"** · **CRM_OWNER_NOTIFIED "Owner emailed"** · **CRM_AUTO_REPLY_SENT / _FAILED "Auto-reply sent / failed"** · CRM_NOTE_ADDED "Note added" · CRM_NOTE_DELETED "Note deleted" · CRM_CONTACT_UPDATED "Contact edited" · **CRM_CONTACT_ADDED / _REMOVED "Person added / removed"** · CRM_INQUIRY_DELETED "Inquiry deleted" · CRM_EXPORT_CSV "Inquiries exported" · AI_TRIAGE_OVERRIDE / TRIAGE_OVERRIDE "Sorting changed by staff" · **AI_DRAFT_APPROVED "AI draft reply used"** |
| People & roles | USER_CREATED "User added" · USER_DEACTIVATED / _REACTIVATED "User turned off / on" · ROLE_ASSIGNED / ROLE_REMOVED "Role given / removed" · ROLE_CREATED "Role created" · **ROLE_UPDATED / ROLE_DELETED "Role changed / deleted"** · PREVIEW_ROLE_STARTED / _STOPPED / _REFUSED "Preview started / stopped / blocked" · ADMIN_ACTION_REFUSED "Action blocked" |
| Settings | AI_ENABLED / AI_DISABLED "AI helper on / off" · TRIAGE_RULE_SAVED / _DELETED "Routing rule saved / removed" |

**Bold** keys are `[NEW]` in rev 2 (coverage #36, 402-21, CL-F03): every create, edit, delete, publish, status change and export in this doc writes one of these. FIELD_ENTRY_CREATED / _SYNCED are written by `/api/field/entries` with the user, `client_submission_id` and counts only (no GPS, no notes). Concern-inquiry details are masked for non-Master viewers.
(Action keys are the ones the code writes today [APP grep of routes/services/middleware].)
- **Details disclosure:** renders `metadata_json` as a definition list (before → after). Never shows passwords, secrets, TOTP keys or tokens (they are never written). Masked keys for non-finance viewers: `giving_range`, financial note bodies → "Hidden (needs financial access)".
- **Data:** `audit_logs` JOIN `users`; keyset pagination on `id` (50 per page, "Older entries →" uses `before={{last_id}}`); indexes `idx_audit_logs_created_at`, `_actor`, `_target` exist [APP 001_rbac.sql].
- **States:** *Empty filter*: "No records match these filters." *Too wide*: date range > 1 year → "Pick a range of one year or less."
- **Mobile 390:** each record → 3-line card (when · who; what; on). **A11y:** `<time datetime>`; area badges carry words.

---

### B14. Donor updates `[NEW]` (CL-E04, 402-20)
- **Route:** `GET /admin/donor-updates` (list), `GET/POST /admin/donor-updates/new` (choose period), `POST /admin/donor-updates/:id/generate`, `POST /:id/draft` (save edits), `POST /:id/approve`, `GET /:id/export.md` and `/:id/export.html` `[NEW]`.
- **Who:** draft and generate: `cms:edit`; approve and export: `cms:publish` (Master, editor, Field Publisher).
- **Purpose:** turn approved field entries and published stories for a period into a donor update draft where **every figure links to its source entry**, then have a person approve it before it reaches anyone outside SR&C.
- **Primary action:** `Generate draft`.

```
Donor updates                                                               [ + New donor update ]
┌────────────┬──────────────────────┬──────────────┬──────────────┬──────────────────────────┐
│ Period     │ Title                │ Status       │ By           │                          │
│ Nov 2026   │ November update      │ ‹Draft›      │ {{name}}     │ Open                     │
│ Oct 2026   │ October update       │ ‹Approved›   │ {{name}}     │ Open · Export ↓          │
└────────────┴──────────────────────┴──────────────┴──────────────┴──────────────────────────┘

New donor update  (step 1)
From [2026-11-01]  To [2026-11-30]   Pillar [All v]
Uses: 14 approved entries · 1 published story in this period   (live count before generating)
▸ How AI helps here (only when AI is on): "AI Assist: summarises only approved, consented field
  totals and published stories from these dates into an editable draft with source links. Names,
  contacts, exact locations and photos are never sent."
[ Generate draft ]

Draft  (step 2)                                            ‹Draft›  ‹Made with AI› or ‹From template›
┌───────────────────────────────────────────────────────────────────────────────────────────────┐
│ Title [November update________________________]                                               │
│ Body (Markdown) [textarea 20 rows]                                                            │
│   "This month local crews finished 4 WASH stations [Entry #118] [Entry #121] [Entry #124]     │
│    [Entry #126], serving at least 26 people [Entry #118] …"                                   │
│ Sources (h3): #118 WASH station · Nov 28 · Clean Water & Shelter ↗  · #119 School fees … ↗    │
│ Check: every number has a source ‹✓ 12 of 12 figures linked›  or ‹(!) 2 figures have no source›│
└───────────────────────────────────────────────────────────────────────────────────────────────┘
[ Save draft ]~        [ Approve ] (publishers; blocked while any figure lacks a source)
After approval: [ Export for email (HTML) ↓ ]~  [ Export Markdown ↓ ]~
```
- **Generation:** the server gathers approved entries in the period (+ optional pillar) and published, consented stories; builds a JSON array with `entry_id`, type, pillar, area, counts (no names, GPS, notes, receipts, photos; AI §2.1). **AI on:** Bedrock returns a draft that must tag every figure `[Entry #id]` (AI §1.2). **AI off, slow or down:** the same draft is built from a fixed template ("This period, SR&C staff checked {n} field reports. {wash_stations} WASH stations … [Entry #id]…") so the feature works at $0.
- **Source check `[NEW]` (server):** every number in the body must sit next to at least one `[Entry #id]` that exists in the period's approved set; tags render as links to `/admin/review?tab=approved#e{id}`. Untagged or unknown-tag figures are listed and block Approve ("2 figures have no source. Add [Entry #id] or remove the number.").
- **Approve:** stores `approved_by`, `approved_at`, the final text; audit `DONOR_UPDATE_APPROVED`. Nothing is emailed from the app; Export gives a file staff send from their own email tool. Exports are audited `DONOR_UPDATE_EXPORTED`.
- **Data:** `donor_updates` (`period_start`, `period_end`, `pillar_id`, `body_md`, `source_entry_ids`, `made_with` ai/template, `status`, `approved_by`, `approved_at`) `[NEW]`; `field_entries` (approved), `stories` (published).
- **States:** *No approved entries in the period*: "No approved field reports between these dates. Pick a wider range." *AI unavailable*: neutral line "AI is unavailable, so this draft uses the standard template." *Editor without publish*: "Someone with publish access approves this."
- **Mobile 390:** single column; sources list under the body.
- **A11y:** labelled textarea; the source check is a `role="status"` line with icon + words; links to entries have names ("Entry 118, WASH station, November 28").

### B15. Stories `[NEW]` (CL-C13, CL-C15, CL-D07, CL-B05)
- **Route:** `GET /admin/stories`, `GET/POST /admin/stories/new`, `/admin/stories/:id` (edit), POST `/:id/draft`, `/:id/publish`, `/:id/unpublish`, `/:id/rollback/:revId`, `/:id/delete`.
- **Who:** write drafts `cms:edit`; publish/unpublish/restore needs `cms:publish` **and** `consent:manage` (Master, editor, Field Publisher).
- **Purpose:** the office turns a field Story entry (C3.2) or an interview into a short, consented story for Home S5 and pillar T7, with draft → publish and version history (Brief: site management covers "stories").
- **Primary action:** `Save draft` / `Publish`.

```
Stories                                                                       [ + New story ]
┌────────────────────────────────────┬──────────────┬───────────────┬────────────┬───────────┐
│ Title                              │ Pillar       │ Consent       │ Status     │           │
│ {{title}}                          │ Clean Water… │ ‹Active›      │ ‹Draft›    │ Edit      │
│ From field entry #130              │              │ adult, Nov 28 │            │           │
└────────────────────────────────────┴──────────────┴───────────────┴────────────┴───────────┘
Empty: "No stories yet. Field staff can record one on the phone (type: Story), or add one here."

Edit story
Pillar [Clean Water & Shelter v]   From field entry [#130 v] (optional)
Headline (outcome, max 90) [__________________________]
Story (first person where possible, max 1,200) [textarea]
Name shown [First name only v]  (First name only / A different name / No name)
Role shown [______]  Province shown [______]   (never a village or home)
Photo ▸ Choose a consented photo (B5.5)
Consent  (h3)
  Storyteller: {{name}} · ‹Active› · agreed Nov 28, 2026 · recorded by {{recorder}} · uses: website and donor reports
  Under 18? No  — or — ‹Child: guardian OK› {{guardian}} ({{relationship}})
  [ Link a different consent record v ]     ▸ Record consent given in the office
[ ] Feature on the home page
[ Save draft ]~   [ Publish ] (needs active consent)   ▸ Version history (2)   ▸ Delete story
```
- **Consent model (CL-C15):** every story links to a `consent_records` row (`consent_type='story'`, who agreed, when, who recorded it, allowed uses, `is_minor`, guardian name + relationship, `withdrawn_at`). **Publish is refused** unless consent is active and allows website use ("This story needs an active yes for the website before it can go live."). Withdrawal (B6) unpublishes the story on the next request and shows ‹Consent withdrawn›. Stories about children need guardian consent and may never be featured on Home (INV rule 7).
- **Writing rules shown above the form:** "Use the person's own words where you can. Show them working, not needing. First name, role and province only. Never a full name with a village." [INV rules 7, 11, 14; SPEC2 §11].
- **History:** same as B5.3 (`story_revisions`; Restore; audit `STORY_PUBLISHED`, `ENTITY_RESTORED`).
- **Data:** `stories` `[NEW]` (`pillar_id`, `field_entry_id`, `headline`, `body`, `display_name_mode`, `role_shown`, `province_shown`, `media_id`, `consent_id`, `feature_on_home`, draft/published columns), `story_revisions`, `consent_records`, `publishable_media`. Replaces the planned CMS `home/story` and `{pillar}/story` keys (PUBLIC §7).
- **States:** *No consent linked*: Publish disabled with the reason as visible text. *Preview*: all writes disabled. *Delete*: draft-only stories by `cms:edit`; published stories need unpublish first.
- **Mobile 390:** single column; consent block before the buttons.
- **A11y:** labelled fields; the consent block is a `<section>` with heading; disabled Publish has `aria-describedby` to its reason.

---

## C. Field app (`/field`, offline-first PWA)

Built for SR&C field officers on low-cost Android phones, outdoors, often with no signal [FIELD §1-2; INV assumed table: phones/charging for design only]. One HTML shell (`app/field-app/index.html`), hash routes, IndexedDB outbox, service worker. Target: one entry in under 2 minutes [APP form.js header].

### C0. Shell, budget and the status strip
- **Routes:** `/field` → `/field/` (shell), hash screens `#/`, `#/new`, `#/entry/:localId`, `#/conflict/:localId`, `#/outbox` `[NEW]`, `#/settings` `[NEW]` [APP field-app/js/app.js:179].
- **Who:** anyone with `field:submit_own` (Field Worker, Field Reviewer, Field Publisher, Master). The shell is public; data is not [APPSTR field table].

#### C0.1 Budget (hard limits)
| Item | Budget | Notes |
|---|---|---|
| Whole app shell (HTML + CSS + JS + icons + manifest), cold load | **< 300 KB** (team target); client rule < 1 MB and readable in < 5 s on Slow 3G [INV rule 19, FIELD §1.2] | No frameworks, no web fonts, no images except app icons |
| Inline SVG icon sprite | < 10 KB | Lucide paths, 2.5px stroke [NEON §1.3] |
| One entry (JSON) | < 5 KB | Sent before photos [FIELD §4.2] |
| One photo after shrinking | ≤ 1280px long edge, JPEG ~0.7, target 150-300 KB | Canvas re-encode also drops EXIF, including GPS [FIELD §3.3, INV rule 8] |
| Photos per entry | 4 max | [APP form.js MAX_PHOTOS] |

#### C0.2 Header + status strip (every screen)
```
┌──────────────────────────────────────┐
│ SR&C Field            (gear)  [↑ Send now] │  navy 56px, sun 4px bottom stripe; Send now 48px
╞══════════════════════════════════════╡
│ (cloud) Saved on phone · 2 waiting · 310 KB  › │  status strip 48px, tap → #/outbox
└──────────────────────────────────────┘
```
Status strip variants (one at a time, priority top to bottom; `role="status"`, `aria-live="polite"`):

| Condition | Strip (icon · words) | Colors | Tap |
|---|---|---|---|
| App can't save on this phone `[NEW]` | `alert-triangle` "This phone can't save entries in the app. Don't record here; use another phone." (IndexedDB unavailable, e.g. private mode) | danger bg, full 1px danger border | none |
| Sign-in ran out and items wait | `alert` "Your sign-in ran out. Your {{n}} entries are safe on this phone." + `[ Sign in again ]` | warn bg, full 1px warn border | `/field/login` [NEON §2.2] |
| Offline | `cloud` "No signal right now. Keep working — entries stay safe on this phone." | neutral slate (never red/black) | `#/outbox` [INV §16] |
| Wi-Fi only and on mobile data | `wifi-off` "Waiting for Wi-Fi to send {{n}} entries. Tap Send now to use data." | neutral | `#/outbox` |
| Sending | `refresh-cw` "Sending {{i}} of {{n}}…" + 4px progress bar | info | `#/outbox` |
| Items waiting (online) | `cloud` "Saved on phone · {{n}} waiting · {{size}}" | neutral | `#/outbox` |
| Some failed, retrying | `clock` "{{n}} waiting — will try again in {{m}} min." | warn | `#/outbox` |
| Storage may be cleared `[NEW]` | `alert` "This phone may clear saved entries if it gets full. Send often." (shown when `navigator.storage.persist()` was refused and items wait) | warn | `#/settings` |
| Update ready `[NEW]` | `download` "Update ready: it installs after your entries are sent." (new service worker waiting while the outbox has items) | info | `#/outbox` |
| Caught up | `check-circle` "All entries sent · Last sent {{time}}" | success | `#/outbox` |

- **Header:** title `SR&C Field` [APP index.html]; gear icon button (48px, `aria-label="Settings"`) → `#/settings`; `Send now` replaces "Sync now" [INV rule 5]. While sending: disabled, label "Sending…". Offline: stays enabled; tapping shows strip message "No signal right now. We'll send when you have signal." (never an error modal) [NEON §1.3].
- **Footer:** removed from the shell. The Wi-Fi toggle, signed-in name and Sign out move to Settings (C6) so the list stays clean.
- **Components:** sticky header (`z-index` 500), status strip, `.btn-field-big` (navy).
- **A11y:** strip updates are polite; Send now has `aria-describedby` pointing at the strip; focus ring navy + sun halo, visible in sun; body 18px; contrast `--ink` on `--paper` > 15:1.

#### C0.3 Install: manifest and "Install on this phone" `[NEW]` (CL-D06, CL-A01)
- **Manifest** (`/field/manifest.webmanifest`): `name` "SR&C Field", `short_name` "SR&C Field", `start_url` `/field/`, `scope` `/field/`, `display` `standalone`, `orientation` `portrait`, `theme_color` `#0B3A7E`, `background_color` `#FAF9F6`, icons 192×192 and 512×512 PNG plus a 512 **maskable** icon, all from the brand kit `[NEEDS FROM SR&C: final logo files]` (until then the "SR&C" wordmark on navy). Linked only from the field shell, never from the public site.
- **Install card** on first run (after first sign-in) and in Settings: "Install on this phone. Open SR&C Field from your home screen, even with no signal." `[ Install ]` uses the browser's `beforeinstallprompt` when available. **No prompt** (iPhone, some Android browsers): the card shows manual steps instead: "In Chrome: tap ⋮ then 'Add to Home screen'." / "On iPhone: tap Share then 'Add to Home Screen'." `Not now` hides it for 7 days. Installed (`display-mode: standalone`) → card hidden.

#### C0.4 Sending rules: automatic when signal returns `[NEW]` (CL-D08, CL-D09)
Sending starts **without a tap** on any of: (1) the browser `online` event; (2) app open / return to foreground (`visibilitychange`); (3) a retry timer with backoff (30 s → 2 → 5 → 15 min, max 15) while items wait; (4) **Background Sync** (`sync` event, tag `send-outbox`) where the phone supports it, so sending can finish after the app is closed. `Send now` is a manual shortcut, never required. Order: entry JSON first (small), then photos one at a time in the background; each photo upload is chunked/multipart and **resumes from the last finished part** (or restarts only that photo) after a drop; finished photos are never re-sent (dedupe by `photo_uuid`) [FIELD §4.2]. The Wi-Fi-only setting (C8) is the only thing that pauses automatic sending, and it is **off by default**.

#### C0.5 Never lose an entry `[NEW]` (CL-D08, CL-D11 "nothing lost")
- **Persistent storage:** at first sign-in the app calls `navigator.storage.persist()`. Granted → nothing shown. Refused → the "Storage may be cleared" strip shows whenever items wait, and Settings shows "Saved entries may be cleared if this phone gets full."
- **No IndexedDB** (private mode, blocked storage): the "App can't save on this phone" strip shows and `+ New entry` is disabled with that reason. Never accept an entry the app can't keep.
- **Updates never strand entries:** a new service worker installs but **does not activate** (`skipWaiting` is not called) while the outbox has items; the "Update ready" strip shows; it activates on the next open after the outbox is empty. The IndexedDB schema only ever migrates forward without dropping stores.
- **Storage low:** before saving a photo, check `navigator.storage.estimate()`; under 20 MB free → C4 "This phone is almost full" state.

### C1. Sign-in (field side)
Covered in A2 (`/field/login`) and A3/A4 (MFA). Field-specific behavior:
- First sign-in **must be online**: on success the app stores `me` and reference data (projects, pillars) in IndexedDB `meta` [APP app.js `start()`]. If the shell opens with no `me`, the main area shows: "Sign in once while you have signal. After that, the app works offline." + `[ Sign in ]` [APP app.js `showForm`].
- Offline re-open with a saved user: the app works fully; entries are tagged with the stored user id.
- **Session expiry while offline:** never wipe IndexedDB, never reload. On the first `401` after reconnecting, pause sending and show the warn strip (C0.2). After sign-in, sending resumes on its own [FIELD §2.2].
- **Shared phone:** entries saved by another user show "Saved by {{name}} — they must sign in to send it." and are view-only [APP app.js].

### C2. My entries (home list)
- **Route:** `/field/#/`
- **Purpose:** see every entry on this phone and what happened to it.
- **Primary action:** `+ New entry`.

```
┌──────────────────────────────────────┐
│ header + status strip (C0)           │
├──────────────────────────────────────┤
│ [        +  New entry        ]       │  navy, 56px, full width
│                                      │
│ Needs you (1)                        │  bold 18px, sentence case; only if > 0
│ ┌──────────────────────────────────┐ │
│ │ (droplet) WASH station           │ │
│ │                   ‹Needs help›   │ │
│ │ WASH Stations Program · Nov 28   │ │
│ │ 1 station · 6 people             │ │
│ │ ┌ Office says: (full border) ──┐  │ │
│ │ │ Please check the receipt     │  │ │
│ │ │ photo — it is blurry.        │  │ │
│ │ └──────────────────────────────┘  │ │
│ │ Fix and send again ›             │ │
│ └──────────────────────────────────┘ │
│                                      │
│ Waiting to send (2)                  │
│ ┌──────────────────────────────────┐ │
│ │ (book) School fees               │ │
│ │               ‹Saved on phone›   │ │
│ │ School Fees Program · Nov 30     │ │
│ │ 12 children · 1 of 1 photo ready │ │
│ └──────────────────────────────────┘ │
│                                      │
│ Sent (3)                             │
│ ┌ … ‹Sent, waiting for check› ─────┐ │
│ Approved · last 30 days (8)  ▸       │  collapsed <details>
│ Not accepted (1)  ▸                  │  collapsed <details>; only if > 0
└──────────────────────────────────────┘
```
- **Content:** status words exactly: "Saved on phone · Sending… · Sent, waiting for check · Approved · Needs help" [INV §16], plus **"Not accepted"** for rejected entries (B2.2) with the line "Office says: {{rejected_reason}}. You don't need to send it again." (view-only). Needs help reason line (pick one): "Office says: {{reviewer_note}}" (returned) · "Two versions — tap to choose" (conflict) · "A photo was rejected — open the entry." · "Connection too slow — will retry." · "This entry was approved before your edit arrived, so the edit was not applied." [APP sync.js]. Photo line: "Photos: {{sent}} of {{total}} sent" (replaces "uploaded").
- **Card anatomy:** row 1 = pillar icon (24px, pillar color) + entry type (bold) + ONE status pill right-aligned; row 2 = project · date; row 3 = key numbers; row 4 (conditional) = office note box (`--status-danger-bg` tint, **full 1px danger border**, leading `message-square` icon; no side bar, design #31) or photo line [NEON §3.9]. Whole card is a link: conflict → `#/conflict/:id`, others → `#/entry/:id`.
- **Groups (new):** Needs you → Waiting to send → Sent → Approved (last 30 days, collapsed) → Not accepted (collapsed). Inside each, newest first. Group headings are sentence-case bold 18px (design #34: uppercase is harder to read in sun for second-language readers).
- **Data:** IndexedDB `entries` + `photos` stores [APP db.js]; review status pulled from `GET /api/field/entries?mine=1` on each send [APPSTR].
- **States:** *Empty*: `clipboard` icon + "No entries on this phone yet. Tap '+ New entry' to record your first visit." [NEON §2.2]. *No reference data*: list still works; New entry shows the project warning (C3). *Live refresh*: the list re-renders when sending finishes, but not while a form is open [APP app.js].
- **A11y:** each group is an `<h2>` + `<ul>`; card link name = "WASH station, WASH Stations Program, November 28, Needs help"; pill colors always paired with icon + word.

### C3. New entry (one scroll, six steps)
- **Route:** `/field/#/new` (edit: `#/entry/:localId`)
- **Purpose:** record one piece of field work, offline, in under 2 minutes.
- **Primary action:** `Save entry` (sticky bottom bar).

#### C3.1 Step layout (common to every type)
```
┌──────────────────────────────────────┐
│ ← My entries                         │  48px back link
│ New entry                            │  h1 22px bold
│ Saves on this phone first. Works     │
│ with no signal.                      │
│ ┌ (!) Please fix 2 things ─────────┐ │  error summary (only after a failed save)
│ │ • Pick what you are recording    │ │
│ │ • Type how many people use it    │ │
│ └──────────────────────────────────┘ │
│ 1. What are you recording?           │  bold 18px, sentence case
│ ┌──────────────────────────────────┐ │
│ │ (•) (droplet) WASH station        │ │  radio tile, min 64px
│ │     Water tank, toilet, shower    │ │
│ │     and sink finished             │ │
│ ├──────────────────────────────────┤ │
│ │ ( ) (book) School fees            │ │
│ │     Children registered, school   │ │
│ │     fee receipt                   │ │
│ ├──────────────────────────────────┤ │
│ │ ( ) (package) Food support        │ │
│ │     Widows and single mothers     │ │
│ │     given food                    │ │
│ ├──────────────────────────────────┤ │
│ │ ( ) (briefcase) Business numbers  │ │
│ │     Workers, hours, money earned  │ │
│ ├──────────────────────────────────┤ │
│ │ ( ) (house) Visit                 │ │
│ │     Household or project          │ │
│ │     check-in, home repair         │ │
│ ├──────────────────────────────────┤ │
│ │ ( ) (message-square) Story        │ │
│ │     A person's own words about    │ │
│ │     the work (needs their yes)    │ │
│ └──────────────────────────────────┘ │
│ 2. Project and date                  │
│ Project or business                  │
│ [ Choose…                        v ] │  56px
│ Showing WASH projects. Show all ›    │
│ Date                                 │
│ [ 2026-11-30                       ] │
│ 3. Numbers  (changes with the type)  │
│ … see C3.2                           │
│ 4. Location                          │
│ ‹(refresh-cw) Getting location…›     │  starts by itself when the form opens
│ → ‹✓ GPS saved (±12 m)›              │
│ [ Try again ]~  (only after a fail)  │
│ Place name (if no GPS)               │
│ [______________________________]     │
│ Example: White River community,      │
│ near church                          │
│ GPS stays private. The website only  │
│ shows the area.                      │
│ 5. Short note (optional)             │
│ What was done, anything to fix.      │
│ No names.                            │
│ [ textarea 3 rows                  ] │
│ Only SR&C staff see this note.       │
│ 6. Photos (optional)                 │
│ No photo is fine — your entry still  │
│ counts.                              │
│ [ + Add a photo ]~                   │  → C4
├──────────────────────────────────────┤
│ [          Save entry           ]    │  sticky bar: navy 56px
│ Cancel                               │
└──────────────────────────────────────┘
```
- **Content:** type labels and hints from [APP form.js TYPES]; reassurance line and step titles from [NEON §3.10]; place example from [NEON §3.10]; GPS messages from [APP form.js]: "Getting location… (stand outside if you can)" · "Could not get GPS. Type a place name below — that is fine." · "This phone has no GPS. Type a place name below." **GPS is captured automatically** (CL-D07: the Brief says "captured automatically"): `getCurrentPosition` starts as soon as the form opens (high accuracy, 20 s timeout, cached position ≤ 2 min accepted); the old "Get GPS location" button becomes `Try again`~ shown only after a failure. **Note hint** (coverage #33; INV rule 8): "What was done, anything to fix. No names." for every type (replaces "Family name, …", which invited personal details); it moves out of `placeholder` into a hint line [NEON §6 fix 6].
- **Project list:** from cached reference data. Filtered to the type's pillar by default (WASH station / Food support / Visit → Clean Water & Shelter; School fees → Education; Business numbers → Job Creation; Story → all) with "Show all ›" to clear the filter `[NEW]`. Choosing a project sets the pillar; there is no separate pillar question [FIELD §3.2]. No list cached: option reads "No projects saved — connect once to load them" [APP form.js]. Real list: `[NEEDS FROM SR&C: the project/school list for field dropdowns (ask 18)]`; until then the seed rows in B10.1.
- **Date:** defaults to today; may be earlier (offline backdating); not later than today.
- **Components:** radio tiles (2px `--border-input`, selected = 2px `--navy` border + `--canvas` fill + check icon; design #27), native `<select>` and `<input type="date">` at 56px, `−/+` steppers (C3.2), GPS status pill, sticky action bar.
- **Validation (on Save; messages in the summary and inline, Grade 5):**
  - No type: "Pick what you are recording."
  - No project: "Pick the project or business."
  - Future date: "The date can't be after today."
  - Required count empty: "Type how many {{thing}}. Use 0 if none."
  - Negative or not a whole number: "Use a whole number, 0 or more."
  - Missing location is **never** an error [FIELD §3.2].
  - Photo consent incomplete: that photo is not attached; the entry still saves (C4).
- **Save:** writes to IndexedDB with a UUID (`client_submission_id`), then returns to the list and tries to send [APP app.js `onSave`]. Toast in strip: "Saved on phone." The status becomes **Saved on phone**, then **Sending…**, then **Sent, waiting for check**.
- **Cancel:** if anything was typed, an inline panel (not `confirm()`): "Leave without saving? What you typed will be lost." `[ Keep editing ]` (primary) / `Leave` (link) `[NEW]`.
- **Mobile is the base design.** Desktop/tablet: same column, max-width 640px, centered.
- **A11y:** each step is a `<fieldset>` with a `<legend>` ("1. What are you recording?"); radio tiles are real radios inside labels; the summary gets focus after a failed save; GPS status is `aria-live="polite"`.

#### C3.2 Step 3 "Numbers" per entry type
Exact labels from [APP form.js TYPES]. Steppers: `[ − ]  [  6  ]  [ + ]` with 56×56px buttons, `inputmode="numeric"`, min 0 [NEON §3.10].

| Type (icon, pillar) | Fields (label → rule) | What it counts on the public site |
|---|---|---|
| **WASH station** (`droplet`, Clean Water & Shelter) | "How many stations finished?" → whole number, required · "People using the station(s)" → whole number, required | WASH stations; people served by WASH [APP public_impact_stats] |
| **School fees** (`book-open`, Education) | "Children enrolled (fees paid)" → required · "Fee amount on the receipt" → money, optional · "Receipt currency" → SBD (Solomon $) default / USD · tip: "Add a photo of the receipt in step 6 (pick 'A receipt')." | Children and youth in school |
| **Food support** (`package`, Clean Water & Shelter) | "Widows / single mothers helped" → required | Widows and single mothers receiving food support [INV conflict 7] |
| **Business numbers** (`briefcase`, Job Creation) | "Workers right now" → required · "Hours worked this month" → number, optional · "Money earned this month" → money, optional + "Currency" SBD/USD · "Customers served (optional)" · lock hint under money: "Only SR&C office staff see this. It is never on the website." | Local staff = latest approved snapshot per business, never summed across months [RBAC §3.3] |
| **Visit** (`house`, Clean Water & Shelter) | "People helped (optional)" | Not a headline number; shows as a checked field report |
| **Story** `[NEW]` (`message-square`, project's pillar) | Consent step first (C4 "People" flow for the storyteller, use fixed to "SR&C website and donor reports" or "Only inside SR&C") · "Who is telling it? (first name and role)" · "Their words" textarea, max 1,500, hint "Write what they said, in their words. No family names or village." · optional photo (C4) | Never a number. Lands in review as a story draft; the office finishes and publishes it in Stories (B15) |

- Money inputs show the currency next to the number (`SBD` default for receipts) and no USD math on the phone; the office sees the USD estimate [INV rule 9].
- **Story** is now offered on the phone (the Brief has field staff "upload photos and stories"; CL-D07). Consent is captured **before** the words, the same way as for photos; the office writes the public version in B15 and only publishes with an active consent.

**Mapping: field app types → the Brief's 4 record kinds (CL-D07, 402-13)**
| Field app type | DB `entry_type` | Brief kind | Feeds |
|---|---|---|---|
| WASH station | `wash_station` | **People served** (+ units) | WASH stations; people served |
| School fees | `school_fees` | **People served** | Children and youth in school |
| Food support | `food_support` | **People served** | Widows and single mothers given food |
| Visit | `visit` | **Visit** | Checked field report only |
| Business numbers | `business_metrics` | **Business metrics** (employees, hours, monthly revenue) | Local employees (latest snapshot) |
| Story | `story` | **Story** | Stories (B15) after consent + publish |

### C4. Photo + consent (consent before camera)
- **Route:** inside `#/new` / `#/entry/:id` as a sheet opened by "+ Add a photo" (one photo at a time, up to 4).
- **Purpose:** never take a photo of a person without their yes, and record where it may be used. Narrowest use is the default [INV rule 6; APP form.js header].
- **Primary action:** `Take photo` (disabled until consent is complete).

```
┌──────────────────────────────────────┐
│ Add a photo  (h2)              Close │
│ What is in this photo?               │
│ ( ) People                           │  48px rows
│ ( ) A receipt (no people)            │
│ ( ) A station or building (no people)│
│                                      │
│ ── when "People" is picked ───────── │
│ ┌ Read this out loud first: ───────┐ │  full --sun-soft fill + 1px --sun border
│ │ "Anyone may see this photo.      │ │  all round (no side bar)
│ │  Saying no is OK. Nothing changes│ │
│ │  for you."                       │ │
│ └──────────────────────────────────┘ │
│ Person 1                    (h3)     │
│ [x] They said yes                    │  28px box, 48px row
│ Person's name                        │
│ [______________________________]     │
│ Only SR&C staff see this name.       │
│ Is this person under 18?             │
│ ( ) No   ( ) Yes                     │
│ ── if Yes ────────────────────────── │
│ [ ] Parent or guardian says yes      │
│ Guardian name [________________]     │
│ Relationship to the child            │
│ [ Choose…                        v ] │  Parent / Legal guardian / Grandparent / Other relative
│ [ + Add another person ]~            │  one block per person shown
│ ──────────────────────────────────── │
│ Where may SR&C use this photo?       │
│ (•) Only inside SR&C (staff records) │  default
│ ( ) SR&C reports to donors and       │
│     partners (not the website)       │
│ ( ) SR&C website and donor reports   │
│ Ask before picking the website.      │
│                                      │
│ [ (camera) Take photo ]   (disabled) │  56px
│ Every person in the photo needs a    │
│ yes before the camera opens.         │
│ [ Choose from phone gallery ]~       │
└──────────────────────────────────────┘
After the photo:
┌──────────────────────────────────────┐
│ Shrinking photo…  → [thumb] 184 KB   │
│ Location data removed from photo.    │
│ {{name}} (+1 more) · Only inside SR&C│
│ ‹Saved on phone›         Remove      │
└──────────────────────────────────────┘
```
- **Content:** read-aloud script verbatim [INV §16]. Options and use labels from [APP form.js]. Guardian relationships from [APP form.js:376]. "No photo is fine — your entry still counts." [NEON §3.10]. Photo direction hint at the top of the sheet `[NEW, from INV rule 7 / SPEC2 §12]`: "Take photos of adults at work, at eye level. If a child is in the photo, you need a parent or guardian's yes."
- **Rules (enforced in `form.js` and again on the server):**
  - Receipt / station: no consent questions; the camera opens right away. Receipts are never public [APP review.ejs].
  - People: **one consent block per person shown** (CL-C15, CL-D07: consent "for each person shown"). `+ Add another person` adds a block (yes, name, under-18 question, guardian details). The camera stays disabled until **every** block has "They said yes" + name, and for anyone under 18 also guardian yes + guardian name + relationship [RBAC §3.4 `chk_minor_guardian`]. Removing a person's block is allowed before the photo is taken. One `consent_records` row per person, all linked to the photo; the "Where may SR&C use this photo?" answer applies to everyone (narrowest default).
  - Anyone says no: "That's OK. Don't take a photo with them in it. Take it without them, or save the entry without a photo."
  - Only one person and they said no: the sheet shows "That's OK. Don't take the photo. Save the entry without it." and a `Close` button (no photo stored).
  - Consent is stored with the photo and sent with it (`consent_records`); the office can withdraw it later (B6).
- **Data:** IndexedDB `photos` store (blob + consent + `photo_uuid`); uploaded after the entry via presign/complete or multipart [APPSTR field API]. Each photo shows its own status: Saved on phone / Sending… / Sent / Problem: {{reason}} [APP form.js].
- **States:** *Camera blocked by the phone*: "The camera is turned off for this app. Use 'Choose from phone gallery' instead." *Storage full*: "This phone is almost full. Send your entries, then try again." *4 photos*: "+ Add a photo" disabled with "4 photos is the most for one entry."
- **A11y:** the sheet is a region with a heading, focus moves to its heading on open and back to "+ Add a photo" on close; each person block is a `<fieldset>` with legend "Person {{n}}"; after "+ Add another person", focus moves to the new block's first field; the disabled Take photo button is `aria-disabled="true"` with the reason linked by `aria-describedby`; the script box is a `<blockquote>`.

### C5. Outbox `[NEW]`
- **Route:** `/field/#/outbox` (tap the status strip).
- **Purpose:** see exactly what is waiting, how big it is, and why something hasn't gone.
- **Primary action:** `Send now`.

```
┌──────────────────────────────────────┐
│ ← My entries                         │
│ Waiting to send                      │
│ 2 entries · 3 photos · 640 KB        │
│ [          ↑ Send now           ]    │  56px; disabled while sending
│ Only send on Wi-Fi: Off · Change ›   │
│                                      │
│ 1. School fees · Nov 30              │
│    Entry 3 KB · ‹Saved on phone›     │
│    Photo 1 of 1 · 184 KB · waiting   │
│ 2. WASH station · Nov 30             │
│    Entry 2 KB · ‹Sent›               │
│    Photo 1 of 2 · sent               │
│    Photo 2 of 2 · 210 KB ·           │
│    ‹Needs help› Connection too slow  │
│    — will retry.                     │
│                                      │
│ Last sent: 2:14 PM                   │
│ Sending order: entries first (small),│
│ then photos.                         │
└──────────────────────────────────────┘
```
- **Content:** retry and error strings from [APP sync.js]: "Connection too slow — will retry." · "Could not reach the server — will retry." · "Some items are still waiting — will retry." · "A photo was rejected — open the entry." Wi-Fi wait: "Wi-Fi only is on — waiting for Wi-Fi (or tap Send now)." [APP sync.js:272, reworded from "Sync"].
- **Behavior:** sending is **automatic** (C0.4: `online`, app open, retry timer, Background Sync); this screen only shows progress and offers `Send now`. Two-stage send (entry JSON first, then each photo by `photo_uuid`, resuming from the last finished part); retried requests never duplicate (server dedupes by UUID) [FIELD §4.2]. Sent photos stay marked sent if the connection drops [FIELD §4.2].
- **Data:** IndexedDB `entries`, `photos`, `meta.lastSentAt`; `sync.pendingSummary()` [APP sync.js].
- **States:** *Nothing waiting*: `check-circle` "Everything is sent." + "Last sent {{time}}".
- **A11y:** ordered list; sizes include units in words for screen readers ("184 kilobytes").

### C6. Conflict picker
- **Route:** `/field/#/conflict/:localId` [APP conflicts.js]
- **Purpose:** this phone edited an entry offline while someone else changed it on the server. Nothing is lost; the worker picks [FIELD §4.3].
- **Primary action:** `Keep mine`.

```
┌──────────────────────────────────────┐
│ ← My entries                         │
│ Two versions — choose one            │
│ Someone else changed this entry      │
│ while you were offline. Nothing has  │
│ been lost. Pick the version to keep. │
│                                      │
│ Different (2)  (bold 18px)           │
│ ┌ People served  (different) ──────┐ │  danger tint + full 1px danger border
│ │ Your phone:  8                    │ │
│ │ Server:      6                    │ │
│ └──────────────────────────────────┘ │
│ ┌ Note  (different) ───────────────┐ │
│ │ Your phone:  Gutter fixed         │ │
│ │ Server:      Tank gutter loose    │ │
│ └──────────────────────────────────┘ │
│ ▸ 4 things are the same              │
│                                      │
│ [          Keep mine            ]    │  navy 56px
│ [      Use server version       ]~   │  56px
│ Decide later                         │  link
└──────────────────────────────────────┘
```
- **Content:** heading, lead and buttons from [APP conflicts.js] ("Two versions — choose one", "Someone else changed this entry while you were offline. Nothing has been lost. Pick the version to keep.", "Keep mine", "Use server version", "Decide later"). Row labels are human (Type, Project, Date, People served, Location, Note, plus type fields by their form label) [APP conflicts.js `rows()`]. Location compares as "same / different" only on this screen `[NEW]` (today's code prints coordinates; keep exact GPS off shared screens).
- **Approved on server:** lead becomes "An admin has already approved the server version." [APP]; `Keep mine` is replaced by text "This entry is approved. To change it, ask the office." and only `Use server version` remains `[NEW]` (the server would refuse with 423 anyway [APP conflicts.js comment]).
- **Result:** Keep mine → re-sends on top of the server version, `resolution='kept_phone'`; Use server → replaces the phone copy, `resolution='kept_server'`; the admin queue's conflict row closes [APP conflicts.js]. Toast: "Done. Sending your choice."
- **Layout change:** stacked pairs instead of today's 3-column grid, so 390px never squeezes [NEON §3.9; FIELD §4.3 "stacked comparison card"].
- **A11y:** each differing field is a group with heading "People served (different)"; buttons are 56px with 8px gaps; "Decide later" returns to the list with the card still showing Needs help.

### C7. Entry detail, edit and "Needs help" fix
- **Route:** `/field/#/entry/:localId`
- **Purpose:** view or fix an entry.
- **Primary action:** `Save entry` (editable) / none (approved).
- **Rules:** editable while Saved on phone, Sent (pending) or Returned; **approved and not-accepted entries are locked** ("Entry (view only)") [APP app.js `readOnly`]; other users' entries on a shared phone are view-only.
- **Returned entry layout:** the office note shows at the very top in a danger-tinted box "Office says: {{reviewer_note}}" with the hint "Fix it below, then tap Save entry. It goes back to the office." Then the C3 form, prefilled.
- **Not accepted layout `[NEW]`:** read-only summary with a neutral box at the top "Not accepted: {{rejected_reason}}. It won't count and you don't need to send it again. Ask the office if you think this is wrong." No Save button.
- **Approved layout:** read-only summary (`<dl>`): type, project, date, numbers, location ("Location saved" / place name), note, photos with their status, and a success line "Approved on {{date}}. It now counts on srca.life." `[NEW]`.
- **States:** missing entry id → back to list.

### C8. Settings `[NEW]`
- **Route:** `/field/#/settings`
- **Purpose:** the few things a worker may change, plus safe sign-out.
- **Primary action:** none (toggles save on change).

```
┌──────────────────────────────────────┐
│ ← My entries                         │
│ Settings                             │
│ Sending  (bold 18px)                 │
│ [ ] Only send on Wi-Fi (saves phone  │  48px row; OFF by default
│     data)                            │
│     Off: entries and photos send on  │
│     mobile data too. Photos use the  │
│     most data.                       │
│ Install  (bold 18px)                 │
│ [ Install on this phone ]~           │  hidden once installed (C0.3)
│ Project list  (bold 18px)            │
│ Updated Nov 30, 2:10 PM              │
│ [ Update project list ]~             │  needs signal
│ This phone  (bold 18px)              │
│ Waiting: 2 entries · 3 photos ·      │
│ 640 KB                               │
│ Storage: ‹Kept safe› or ‹May be      │
│ cleared if the phone gets full›      │
│ App version {{version}}              │
│ You  (bold 18px)                     │
│ Signed in as {{full_name}}           │
│ [ Sign out ]~                        │
│ Lost your phone or need new codes?   │
│ Ask an SR&C admin to reset them.     │
└──────────────────────────────────────┘
Sign-out guard (inline panel, replaces window.confirm):
┌──────────────────────────────────────┐
│ (alert) 2 entries and 3 photos are   │
│ not sent yet.                        │
│ They stay on this phone and send     │
│ when you sign in again.              │
│ [      Stay signed in           ]    │  navy 56px
│ [      Sign out anyway          ]~   │
└──────────────────────────────────────┘
```
- **Wi-Fi only is OFF by default (coverage #19; CL-D08, CL-D11):** mobile data is the usual connection outside Honiara, so a default of "on" would leave entries unsent for days and can fail the reconnect step of the airplane-mode test. Workers who pay for their own data can turn it on; when on, the strip says "Waiting for Wi-Fi to send {{n}} entries. Tap Send now to use data." **CHANGE** `sync.getWifiOnly()` default to `false`.
- **Content:** Wi-Fi label from [APP index.html] with "sync" → "send". Guard text adapts [APP app.js sign-out] to plain words; the old copy said "may delay your records", which is true; keep "They stay on this phone" because the app never clears IndexedDB on sign-out [APP app.js comment].
- **Data:** `sync.getWifiOnly/setWifiOnly`, `meta.reference` timestamp, `GET /api/field/reference-data` (online only), `POST /logout` (JSON, same-origin) [APP].
- **States:** *Offline* → "Update project list" disabled with "Needs signal." *Update failed* → "Couldn't update. The old list still works."
- **A11y:** the toggle is a real checkbox; sign-out guard panel receives focus and is `role="alertdialog"` with a labelled heading.

---

## D. Build notes

### D1. Route map: built vs. new
| Screen | Route | View/file | Status |
|---|---|---|---|
| Staff / field sign in | `/login`, `/field/login` | `auth/login.ejs` | Built; add islands-outline brand panel (A1.1), copy tweaks |
| MFA setup / verify | `/mfa/setup`, `/mfa/verify` | `auth/mfa-*.ejs` | Built; add step row, shared-phone hint, **backup codes** `[NEW]` |
| Grader accounts | seed only | `seeds/03_graders.sql` | `[NEW]` (A6; secrets only in submission notes) |
| Message pages | any | `auth/message.ejs` | Built; add copy table (A5) |
| Shell | all `/admin` | `layouts/admin-top.ejs` | Built; add groups, top bar, sticky preview banner, nav counts |
| Dashboard | `/admin` | `admin/dashboard.ejs` | Built; add ranked "Needs you" list (B1.2), public-numbers table (B1.3) |
| Review queue | `/admin/review` | `admin/review.ejs` | Built; add tabs (incl. Rejected), Return, **Reject**, **Undo approval**, **Edit**, **Delete** `[NEW]`, CSS fixes (`.conflict-row`, `.differs`, `.review-thumb`) [NEON §6 fix 2-3] |
| CRM list / detail / export | `/admin/crm…` | `admin/crm*.ejs` | Built; add quick tabs, `?open=1`, reorder detail, rename Status, `.span-all`, `.panel-danger`; **other people, owner email, auto-reply status, AI chips + draft reply, concern masking** `[NEW]` |
| Site editor | `/admin/site` | `admin/site.ejs` | Built; add page pane, preview `[NEW]`, move, image picker `[NEW]` |
| Accountability docs | `/admin/documents` | `admin/documents.ejs` | Built; add shelf preview, `audit_status` `[NEW]` |
| Consent | `/admin/consent` | `admin/consent.ejs` | Built; add filters, withdraw disclosure with photo list |
| Users / Roles | `/admin/users`, `/admin/roles` | `admin/users.ejs`, `roles.ejs` | Built; add Manage disclosure, Preview buttons, permission grid |
| Inquiry routing | `/admin/settings/triage` | `admin/triage.ejs` | Built; add "Test a rule" |
| AI helper | `/admin/settings/ai` | `admin/settings-ai.ejs` | Built; add confirm tick, call log, accuracy block |
| Projects & businesses | `/admin/businesses` | new `admin/businesses.ejs` | `[NEW]` (draft → publish + history, B10.0) |
| Team & partners | `/admin/team` | new `admin/team.ejs` | `[NEW]` (B10.0) |
| University board | `/admin/university` | new `admin/university.ejs` | `[NEW]` (Phase 2-lite + 4-criterion score) |
| Audit log | `/admin/audit` | new `admin/audit.ejs` | `[NEW]` |
| Donor updates | `/admin/donor-updates` | new `admin/donor-updates*.ejs` | `[NEW]` (B14) |
| Stories | `/admin/stories` | new `admin/stories*.ejs` | `[NEW]` (B15) |
| Help: Admin guide | `/admin/help` | new `admin/help.ejs` (renders `docs/ADMIN_GUIDE.md`) | `[NEW]` |
| Field list / form / conflict | `/field/#/`, `#/new`, `#/entry/:id`, `#/conflict/:id` | `field-app/js/app.js`, `form.js`, `conflicts.js` | Built; rename statuses, groups, steppers, read-aloud box, stacked conflict |
| Field outbox / settings | `#/outbox`, `#/settings` | `field-app/js/app.js` | `[NEW]` |
| Field install + safety | manifest, `sw.js` | `field-app/manifest.webmanifest`, `sw.js`, `sync.js` | `[NEW]` manifest spec, install card, auto-send triggers, `storage.persist()`, update-waits-for-outbox (C0.3–C0.5); Wi-Fi-only default off |

Build order (Tue–Wed, by grading return; full schedule in `docs/WEBSITE_LAYOUT.md`): (1) role seed fix (editor gets review) + grader accounts; (2) field app copy, status words, auto-send, Wi-Fi default, install, multi-person consent (demo centerpiece [RUBRIC trap 13]); (3) review queue Reject / Undo / Edit + audit keys; (4) CRM auto-reply, owner email, other people, concern masking; (5) shell + dashboard list + table; (6) AI chips, draft reply, donor updates, accuracy (behind the AI switch, template fallback first); (7) Stories + B10.0 draft/publish for managed rows; (8) site editor preview, audit log page.

### D2. Everything we need from SR&C for these screens
| Placeholder | Screen | Inventory ask |
|---|---|---|
| Staff list, roles, who owns CRM inquiries | Users, routing rules, sign-in help line | Ask 18 |
| Named contact + email for reply templates and sign-off | CRM detail template | Ask 2 |
| Confirmed giving tiers (USD) | CRM log form, masking tests | Ask 15 |
| Project / school list for the field dropdown | Field step 2, Projects & businesses | Ask 18 |
| Business facts: start dates, sites, leads (with consent), staff, "self-sustaining" definition | Projects & businesses | Ask 12 |
| Board, leadership, partner permissions | Team & partners | Asks 8, 9 |
| Annual report, financials, governance documents | Accountability docs | Asks 10, 11 |
| Withdrawal contact (in-country) | Consent page callout | Ask 17 |
| Real university open problems + contact | University board | Ask 14 |
| Sign-off on public numbers and labels (977 / 105 + 450+ / 110 / 65, "children and youth") | Dashboard public-numbers table | Ask 1 |
| Optional Pijin review of field labels | Field app | Ask 18 |
| DNS access for SPF / DKIM / DMARC on srca.life | CRM auto-reply + owner emails (B4) | New |
| Consented stories + storyteller consent | Stories (B15), field Story type | Ask 3 / new |
| Final logo files for app icons (192, 512, maskable) | Field manifest (C0.3) | Ask 5 |
| Second Master account holder | Users (B7), A3 lost-phone rule | Ask 18 |
| Holidays that don't count as business days | Late flag, thanks-page reply date | New |

Team-owned (not client): 30-inquiry AI accuracy test (B12.1), last restore test note (B1.4), audit label map review, `docs/AI_PRODUCT_SPEC.md`, `docs/ADMIN_GUIDE.md`, grader account secrets in the submission notes (A6).

### D3. Acceptance checks these layouts must pass
1. **Live numbers:** approve one field entry, refresh `/admin` and `/`: both bands change by the same amount and the As-of date updates [RUBRIC trap 8].
2. **Roles:** Viewer sees Inquiries read-only with "Hidden" giving ranges and no concern inquiries; **the editor (Website & Content Admin) can approve a field entry and publish its photo**; Preview-as-Viewer from Roles shows the same, banner stays on every page, all buttons disabled; Field Worker at `/admin` lands in `/field` [RBAC §7].
2b. **Grader accounts:** `grader.admin`, `grader.editor`, `grader.viewer`, `grader.field` each sign in with MFA on a fresh browser and land on the right screen with the right sidebar (A6).
3. **Consent:** publish a consented photo, withdraw consent, confirm the photo is gone from the map popup and its direct URL [APPSTR flow 2]. A child photo without guardian data can't be published or picked for a hero.
4. **CRM flag:** a New inquiry with no "I replied" note turns Late after 5 business days (weekends skipped); changing status alone is not treated as a reply in training copy [APPSTR flow 3].
5. **CMS:** draft invisible on the public page → publish visible → restore older version visible [APPSTR flow 4].
6. **Field:** with **default settings** (Wi-Fi only off), 10 entries in airplane mode with photos (one with two people consented), force-close, reopen, turn mobile data on: all send **without tapping Send now**, once, no duplicates; interrupted photo resumes; conflict picker appears for a two-device edit; expired session keeps entries; a new app version waits ("Update ready") until the outbox is empty [FIELD §6].
8. **Review outcomes:** reject an entry → phone shows Not accepted; undo an approval → public totals drop back; every action appears in the audit log with its label.
9. **CRM:** a public inquiry shows "Auto-reply sent", the owner receives the email and the timeline logs it; change owner → new owner emailed; add a second person at the organization.
10. **AI (on):** chips show type, pillar, spam, likely value, suggested owner; overriding one appears in Accuracy; "Draft a reply" fills the box and "I used this draft" logs approver and time; donor update approval is blocked until every figure has an `[Entry #id]`. **AI off:** the same screens work with rules and templates.
7. **Budget + a11y:** `/field` and `/field/login` cold load under the budget on Slow 3G; keyboard-only run through sign-in → MFA → approve → publish photo → withdraw; every status reads as icon + word; focus never hidden behind the sticky bars [NEON §5].

### D4. Conflicts settled in this doc
| Topic | Sources disagree | This doc uses |
|---|---|---|
| Short name | SRCA (specs) vs SR&C (team rule) | **SR&C** in all UI text [INV rule 4] |
| Pillar 2 name | "Basic Human Needs" (specs) vs "Clean Water & Shelter" (deck) | **Clean Water & Shelter** [INV conflict 5] |
| Staff count | ~115 (brief, RBAC spec) vs 110 (deck) | Live value only; label "Local employees" (public label) [INV conflict 1] |
| Admin fonts | League Spartan + Montserrat (Neon) vs Fraunces + Montserrat (SPEC2) | Montserrat UI + Fraunces for h1/numerals; League Spartan only in the logo |
| Admin palette | Teal/gold (RBAC spec §5) vs navy/green (Neon, app) | **Navy/green Neon tokens** [INV conflict 17] |
| Field status words | Synced / Sync now (app) vs inventory words | **Inventory words** + "Send now" |
| AI provider | Gemini/GPT (AI spec) vs Bedrock (app) | **Bedrock, ships off** |
| Focus ring | Lagoon (SPEC2) vs navy + sun halo (Neon) | Navy + sun halo on staff surfaces; public TBD by Liam |
| University board | Full board (CL-B10) vs open-problems list | Open-problems admin + 4-criterion score; milestone funding Phase 2 [INV conflict 15] |
| Primary button colour | Green (Neon `--cta-bg`) vs navy (public D2) | **Navy** everywhere; green = success + Job Creation only (design #27) |
| Entry type label | "School enrollment" (field app) vs "School fees" (public) | **School fees** everywhere (coverage #30) |
| Public labels on dashboard | "Local staff", "Widows and single mothers fed" vs public "Local employees", "…given food" | **Public labels** (coverage #29) |
| What the AI reads | "never sees … messages" (admin) vs "reads message text with names removed" (privacy, AI §2.1) | **Scrubbed message text yes; family data never**, one wording (coverage #27) |
| Editor and field review | Editor role had no review (§0.6) vs Brief editor approves entries | **Editor gets `field:review_all`** (coverage #1) |
| Wi-Fi-only default | On (app) vs mobile-data reality + airplane test | **Off** (coverage #19) |
| Map precision for WASH | ~1 km (stats.js) vs stations built at members' homes | **~10 km / province** until SR&C signs off (PUBLIC D6) |
