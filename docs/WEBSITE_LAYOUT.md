# SR&C Website Layout: index

_Last updated: 2026-11-30 · One page that points to every layout. Detail lives in two files: [Public site](layout/PUBLIC_SITE_LAYOUT.md) and [Staff: sign-in, admin, field](layout/ADMIN_AND_FIELD_LAYOUT.md). Both are at rev 2 (coverage and design critiques applied, see the appendix)._

## TL;DR
- **3 products, 50 sitemap rows, one look:** public site (19 page types, Liam), staff sign-in + admin portal (6 + 18 screens, Parker + Spencer) and the offline field app (6 screens, James). Every route below has its audience, permission, content status and build owner.
- **Rev 2 closes the Brief gaps and removes the generic look:** the editor can approve field entries; reject and undo are added; the AI suggests likely value and owner and drafts replies and donor updates; stories and per-person consent are added; field sending is automatic. Gone: eyebrows, pillar numbers, the 4-up stat row, extra StepLines, yellow Notice boxes and green buttons. Home goes from 9 sections to 6.
- **Build Tue Dec 1 – Wed Dec 2** in the order below. 28 client items are still `[NEEDS FROM SR&C]`. Every page renders honestly without them (placeholder or hidden).

**Content status key:** ✅ ready (real or team-owned content, nothing missing) · 🟡 works now; some sections show a placeholder or hide until SR&C sends content · ⬜ the core content is waiting on SR&C (renders an honest empty state).
**Owners:** Liam = public · Spencer = admin · James = field · Parker = auth, roles, AI, infra (SES, DNS, S3, stats views, seeds).

---

## 1. Sitemap: all 3 products

### 1.1 Public site (`srca.life`): anonymous, no login
| Route | Page | Audience | Permission | Content | Owner |
|---|---|---|---|---|---|
| `/` | Home: hero, 3 stats, mission, pillars, proof, give | US donors, partners | public | 🟡 numbers live; hero photo, stories, headline pick pending | Liam |
| `/about` | About | Funders, partners | public | 🟡 mission + story live; leaders, board, legal, partners pending | Liam |
| `/our-work` | Our Work hub (programs by pillar) | Funders comparing | public | ✅ | Liam |
| `/our-work/education` | Pillar: Education | Donors | public | 🟡 goals, provinces, stories, unit cost pending | Liam |
| `/our-work/water-shelter` | Pillar: Clean Water & Shelter | Donors | public | 🟡 same as above | Liam |
| `/our-work/jobs` | Pillar: Job Creation | Donors, businesses | public | 🟡 same as above | Liam |
| `/map` | Impact Map (Leaflet + table twin) | All | public | 🟡 works; precision sign-off pending | Liam (Parker: `stats.js` precision, API) |
| `/businesses` | Our Businesses (2 pilots) | Businesses, donors | public (not in main nav) | 🟡 facts, leads, definition pending | Liam |
| `/accountability` | Accountability (document layout) | Institutional funders | public | 🟡 counting + recent work live; reports, money, governance pending | Liam |
| `/get-involved` | Get Involved hub + Give starter | Donors, partners | public | 🟡 giving method + tax status pending | Liam |
| `/get-involved/donor` | Donor inquiry form | Donors | public (CSRF session) | 🟡 giving ranges need client OK | Liam (Parker: `/api/inquiries`, SES) |
| `/get-involved/university` | University inquiry form | Universities | public (CSRF session) | ✅ | Liam |
| `/get-involved/business` | Business inquiry form | Businesses | public (CSRF session) | ✅ | Liam |
| `/get-involved/university/projects` | University Project Board | Student teams | public | ⬜ real problems pending (DEMO hidden) | Liam |
| `/contact` (`?type=`, `?topic=concern`) | Contact + Report a concern | All | public (CSRF session) | 🟡 named contact + email pending | Liam |
| `/privacy` | Privacy & Photo Consent | All | public | 🟡 retention, privacy contact, legal review pending | Liam |
| `/thanks/:path` (4) | Thank-you pages | Form senders | public; personal line session-bound | ✅ | Liam |
| 404 / 500 | Error pages | All | public | ✅ | Liam |
| `POST /api/inquiries` | Form endpoint (auto-reply, owner email) | — | anonymous; CSRF, rate limit, honeypot | ✅ (needs DNS for SES) | Parker |

### 1.2 Staff sign-in (`/login`, `/mfa/*`)
| Route | Page | Audience | Permission | Content | Owner |
|---|---|---|---|---|---|
| `/login` | Staff sign in (islands-outline panel) | US staff, SR&C admins | anonymous | ✅ | Parker |
| `/field/login` | Field sign in (light) | Field officers | anonymous | ✅ | Parker (James: SW cache) |
| `/mfa/setup` | Set up sign-in codes + backup codes | All staff, once | password-verified | ✅ | Parker |
| `/mfa/verify` | Enter your code / backup code | All staff | password-verified | ✅ | Parker |
| (any) | Message pages 403/404/500 | Staff | per case | ✅ | Parker |
| seed only | Grader accounts (admin, editor, viewer, field) | Graders | MFA on; secrets in submission notes only | ✅ | Parker |

### 1.3 Admin portal (`/admin`): server-rendered, no JavaScript
| Route | Page | Audience | Permission | Content | Owner |
|---|---|---|---|---|---|
| `/admin` | Dashboard (ranked "Needs you" + public-numbers table) | All portal staff | any admin key | ✅ | Spencer |
| `/admin/review` | Review queue (approve, return, reject, undo, edit, delete, photos) | Reviewers, editor | `field:review_all` (delete: Master) | ✅ | Spencer |
| `/admin/crm` | Inquiries list + CSV | CRM staff, Viewer (read) | CRM read; export `crm:view_financials`; concerns Master only | ✅ | Spencer |
| `/admin/crm/:id` | Inquiry detail (auto-reply, owner email, other people, AI chips, draft reply) | CRM staff | CRM read; edit `canEditCrm` | 🟡 template sign-off contact; SES DNS | Spencer (Parker: AI, SES) |
| `/admin/site` | Site editor (draft → publish, history) | Editors | `cms:edit` / `cms:publish` | 🟡 pillar goals, hero pick | Spencer |
| `/admin/stories` | Stories (consent-gated) **NEW** | Editors | `cms:edit`; publish + `consent:manage` | ⬜ no consented stories yet | Spencer |
| `/admin/donor-updates` | Donor updates (AI or template, every figure sourced) **NEW** | Editors | `cms:edit`; approve `cms:publish` | ✅ built from live data | Parker (Spencer: screen) |
| `/admin/businesses` | Projects & businesses (draft → publish) **NEW** | Editors | `cms:edit` / `cms:publish` | 🟡 business facts pending | Spencer |
| `/admin/team` | Team & partners (draft → publish) **NEW** | Editors | `cms:edit` / `cms:publish` | ⬜ leaders, board, partners pending | Spencer |
| `/admin/documents` | Accountability docs (draft → publish) | Editors | `cms:edit` / `cms:publish` | ⬜ reports pending | Spencer |
| `/admin/university` | University board + applications + score **NEW** | Editors, CRM | `cms:edit`; apps CRM read/edit | ⬜ real problems pending | Spencer |
| `/admin/consent` | Consent records (withdraw, redact) | Consent managers | `consent:manage` | 🟡 withdrawal contact pending | Spencer |
| `/admin/users` | Users (two-Master rule) | Admins | `roles:manage` | 🟡 staff list pending | Parker |
| `/admin/roles` | Roles + Preview as role (edit/delete custom) | Admins | `roles:manage` | ✅ | Parker |
| `/admin/settings/triage` | Inquiry routing (+ fixed concern rule) | Admins | `roles:manage` | 🟡 CRM owners pending | Spencer |
| `/admin/settings/ai` | AI helper + Accuracy + call log | Master | Master only | 🟡 30-inquiry test to run (team) | Parker |
| `/admin/audit` | Audit log **NEW** | Admins | `roles:manage` | ✅ | Parker |
| `/admin/help` | Help: Admin guide **NEW** | All portal staff | any admin key | 🟡 `ADMIN_GUIDE.md` to write (team) | Spencer (Parker: route) |

### 1.4 Field app (`/field`): offline-first PWA
| Route | Page | Audience | Permission | Content | Owner |
|---|---|---|---|---|---|
| `/field/#/` | My entries (Needs you, Waiting, Sent, Approved, Not accepted) | Field officers | `field:submit_own` | ✅ | James |
| `/field/#/new` | New entry (6 types incl. Story; GPS auto) + photo consent sheet | Field officers | `field:submit_own` | 🟡 real project/school list pending | James |
| `/field/#/entry/:id` | Entry detail / fix / view-only | Field officers | own entries | ✅ | James |
| `/field/#/conflict/:id` | Conflict picker | Field officers | own entries | ✅ | James |
| `/field/#/outbox` | Outbox (auto-send progress) **NEW** | Field officers | `field:submit_own` | ✅ | James |
| `/field/#/settings` | Settings (Wi-Fi only off by default, install, storage) **NEW** | Field officers | `field:submit_own` | ✅ | James |
| `/field/manifest.webmanifest` | Install manifest **NEW** | — | public shell | 🟡 final logo icons pending | James |

---

## 2. Build order: Tue Dec 1 – Wed Dec 2

Rule: shared pieces first (tokens, roles, data), then the screens graders touch most (the field → review → public numbers loop, then the CRM), then everything else. Each row lists what has to be done before the next one starts.

| Block | Parker (auth, AI, infra) | Liam (public) | Spencer (admin) | James (field) |
|---|---|---|---|---|
| **Tue AM** | Shared `tokens.css` (one ramp, `--canvas`, `--rule`, navy primary). Role seed: editor gets `field:review_all`. Grader accounts seed + env secrets. `stats.js` precision (WASH and family types ~10 km) + `/api/public/map` drops people counts | Delete `Eyebrow`, `PillarSwitcher`, soft tokens; add `PillarTag`, neutral `Notice`, `WaitingOnSRC`; header (4-item nav, new mega panel) + footer | Review queue: Reject, Rejected tab, Undo approval, audited Edit; navy Approve; new audit keys | Auto-send triggers (`online`, open, retry, Background Sync); Wi-Fi only **off**; "School fees" label; GPS starts on open; note hint |
| **Tue PM** | SES auto-reply + owner email (`auto_reply_status`, `owner_notified_at`); SPF/DKIM/DMARC once DNS arrives. Backup codes + two-Master rule | Home rebuilt (6 sections: hero B with labelled map, 7/5 stats, mission, pillar panels + `PillarVisual`, proof strip, give band). `getRecentActivity()` | CRM detail: auto-reply status, owner email + timeline, other people, concern masking (list, CSV, audit) | Multi-person photo consent; Story type with consent; sentence-case labels; manifest + install card |
| **Wed AM** | AI: triage chips (likely value, suggested owner), draft reply, `AI_TRIAGE_OVERRIDE` → Accuracy; donor update generator (template path first, then Bedrock). `AI_PRODUCT_SPEC.md` | Pillar template (T1–T12, goals, stories notice, one-number result, next pillar); Our Work hub tables; Map (map first); Accountability (document layout) | Dashboard ranked list + public-numbers table; sidebar (sentence case, Help link); B10.0 draft/publish for businesses, team, docs; Stories screen | `storage.persist()` + warnings; "update waits for outbox"; Not accepted group; airplane-mode test (10 entries, default settings) |
| **Wed PM (freeze + QA)** | Grader-account landing check; run the 30-inquiry test; audit log page | Inquiry form per Brief (5 support types, country/state selects, giving range donor/funder only); Contact, Privacy (cookies, AI wording), thanks (reply date), 404; Get Involved, Businesses, University board | Donor updates screen; university score + delete; consent redaction; `/admin/help` + `ADMIN_GUIDE.md` | Field QA on a low-cost Android: Slow 3G budget, install, resume photo upload |
| **All, last hour** | Run PUBLIC §9 and ADMIN §D3 checks; update `docs/COMMAND_CENTER.md` | | | |

If time runs short, cut from the bottom of each column. The rubric-critical items are Tue AM and Tue PM: role fix, review outcomes, auto-send, Home numbers, auto-reply and the CRM.

---

## 3. Detailed layouts: per-page table of contents

### 3.1 [Public site layout](layout/PUBLIC_SITE_LAYOUT.md)
- Foundations: [Decisions D1–D25](layout/PUBLIC_SITE_LAYOUT.md#01-layout-decisions-that-settle-conflicts-between-source-docs) · [Tokens](layout/PUBLIC_SITE_LAYOUT.md#1-global-design-tokens-summary) · [Components](layout/PUBLIC_SITE_LAYOUT.md#2-shared-components-used-by-name-below) · [Global states](layout/PUBLIC_SITE_LAYOUT.md#21-global-states-apply-to-every-page-unless-a-section-overrides) · [Header](layout/PUBLIC_SITE_LAYOUT.md#3-global-header) · [Footer](layout/PUBLIC_SITE_LAYOUT.md#4-global-footer) · [Yellow budget](layout/PUBLIC_SITE_LAYOUT.md#44-header--page-rule-the-yellow-budget-one-sun-button-per-viewport)

| Page | Sections |
|---|---|
| [5.1 Home](layout/PUBLIC_SITE_LAYOUT.md#51-home) | S1 Hero · S2 Stat band (7/5) · S3 Mission · S4 Pillar panels · S5 Story (hidden until consented) · S6 Proof strip · S7 Give band |
| [5.2 About](layout/PUBLIC_SITE_LAYOUT.md#52-about) | S1 Head · S3 Mission + pillars · S4 Our story · S5 Approach · S6 Team · S7 Board + legal · S8 Partners · S9 Country facts · S10 Waiting on SR&C · S11 Give band |
| [5.3 Our Work hub](layout/PUBLIC_SITE_LAYOUT.md#53-our-work-hub) | S1 Head · S3 Programs by pillar (centrepiece) · S4 Give band |
| [5.4 Pillar template](layout/PUBLIC_SITE_LAYOUT.md#54-pillar-page-template-education--clean-water--shelter--job-creation) | T1 Hero · T2 Why it matters · T2b Goals · T3 How it works · T4 Result · T5 Programs · T6 By province · T7 Stories · T8 Gift costs · T9 FAQ · T10 Waiting on SR&C · T11 Next pillar · T12 Give band · content for Education, Clean Water & Shelter, Job Creation |
| [5.5 Impact Map](layout/PUBLIC_SITE_LAYOUT.md#55-impact-map) | S1 Map workspace (map first) · S2 Table twin · S3 Notes |
| [5.6 Our Businesses](layout/PUBLIC_SITE_LAYOUT.md#56-our-businesses) | S1 Head · S2 Pilot spreads · S3 How a pilot grows · S4 CTA |
| [5.7 Accountability](layout/PUBLIC_SITE_LAYOUT.md#57-accountability) | S1 Head + proof line + contents · S3 Money · S4 Who checks · S5 How we count · S6 Recent work · S7 Photo promise · S8 Reports · S9 Governance · S10 Report a concern · S11 USD · S12 Waiting on SR&C |
| [5.8 Get Involved hub](layout/PUBLIC_SITE_LAYOUT.md#58-get-involved-hub) | S1 Hero + Give starter · S2 Choose how · S4 Gift costs (hidden) · S5 FAQ · S6 Waiting on SR&C |
| [5.9 Inquiry paths + form spec](layout/PUBLIC_SITE_LAYOUT.md#59-get-involved-paths-donor--university--business-one-template) | Per-path table · 5.9.1 field spec (Brief fields) · validation · auto-reply + owner email |
| [5.10 University Project Board](layout/PUBLIC_SITE_LAYOUT.md#510-university-project-board-public-list) | S1 Head · S2 Challenges · S3 How it works · S4 CTA |
| [5.11 Contact](layout/PUBLIC_SITE_LAYOUT.md#511-contact) | Form + aside · prefill rules |
| [5.12 Privacy](layout/PUBLIC_SITE_LAYOUT.md#512-privacy--photo-consent) | 10 anchors incl. `#maps`, `#cookies` (3 cookies), `#ai` (shared wording) |
| [5.13 Thanks](layout/PUBLIC_SITE_LAYOUT.md#513-thank-you-pages) · [5.14 404](layout/PUBLIC_SITE_LAYOUT.md#514-404-page-not-found) · [5.15 500](layout/PUBLIC_SITE_LAYOUT.md#515-500-something-went-wrong) | Left-aligned confirmation with reply date · outline 404 · minimal 500 |
| Build | [§6 Route + data map](layout/PUBLIC_SITE_LAYOUT.md#6-route-permission-and-data-map-public) · [§7 CMS keys](layout/PUBLIC_SITE_LAYOUT.md#7-cms-key-registry-cms_sections-page_slug--section_key) · [§8 Build checklist](layout/PUBLIC_SITE_LAYOUT.md#8-build-changes-this-layout-needs-checklist) · [§9 QA](layout/PUBLIC_SITE_LAYOUT.md#9-qa-checklist-per-page-run-before-freeze) · [§10 Client asks](layout/PUBLIC_SITE_LAYOUT.md#10-what-src-needs-to-send-to-finish-these-layouts-cross-ref-inv-client-asks) |

### 3.2 [Staff layout: sign-in, admin, field](layout/ADMIN_AND_FIELD_LAYOUT.md)
- Foundations: [Visual system](layout/ADMIN_AND_FIELD_LAYOUT.md#03-visual-system-for-staff-surfaces) · [Status words](layout/ADMIN_AND_FIELD_LAYOUT.md#04-one-status-vocabulary-icon--word-never-color-alone-neon-22-inv-16-rule-18) · [Standard states](layout/ADMIN_AND_FIELD_LAYOUT.md#05-standard-states-apply-to-every-section-unless-the-section-says-otherwise) · [Permission matrix](layout/ADMIN_AND_FIELD_LAYOUT.md#06-permission-matrix-who-sees-what) · [A11y rules](layout/ADMIN_AND_FIELD_LAYOUT.md#07-global-interaction-and-accessibility-rules-wcag-22-aa)

| Part | Screens |
|---|---|
| Sign-in | [A1 Staff sign in](layout/ADMIN_AND_FIELD_LAYOUT.md#a1-staff-sign-in) · [A2 Field sign in](layout/ADMIN_AND_FIELD_LAYOUT.md#a2-field-sign-in) · [A3 MFA setup + backup codes](layout/ADMIN_AND_FIELD_LAYOUT.md#a3-set-up-sign-in-codes-mfa-enrollment) · [A4 MFA verify](layout/ADMIN_AND_FIELD_LAYOUT.md#a4-enter-your-code-mfa-verify) · [A5 Message pages](layout/ADMIN_AND_FIELD_LAYOUT.md#a5-message-pages-403-404-500-signed-out-expired) · [A6 Grader accounts](layout/ADMIN_AND_FIELD_LAYOUT.md#a6-grader-and-demo-accounts-new-403-14-cl-c01) |
| Admin | [B0 Shell](layout/ADMIN_AND_FIELD_LAYOUT.md#b0-shell-sidebar-top-bar-preview-as-role-banner-flash) · [B1 Dashboard](layout/ADMIN_AND_FIELD_LAYOUT.md#b1-dashboard) · [B2 Review queue](layout/ADMIN_AND_FIELD_LAYOUT.md#b2-field-review-queue) · [B3 Inquiries](layout/ADMIN_AND_FIELD_LAYOUT.md#b3-inquiries-crm-list) · [B4 Inquiry detail](layout/ADMIN_AND_FIELD_LAYOUT.md#b4-inquiry-detail) · [B5 Site editor](layout/ADMIN_AND_FIELD_LAYOUT.md#b5-site-editor-cms-draft--publish-version-history) · [B6 Consent](layout/ADMIN_AND_FIELD_LAYOUT.md#b6-consent-records) · [B7 Users](layout/ADMIN_AND_FIELD_LAYOUT.md#b7-users) · [B8 Roles](layout/ADMIN_AND_FIELD_LAYOUT.md#b8-roles--preview-as-role) · [B9 Documents](layout/ADMIN_AND_FIELD_LAYOUT.md#b9-accountability-documents) · [B10 Businesses + Team (incl. B10.0 draft/publish)](layout/ADMIN_AND_FIELD_LAYOUT.md#b10-projects--businesses--team--partners-new) · [B11 University](layout/ADMIN_AND_FIELD_LAYOUT.md#b11-university-board-challenges--applications-new) · [B12 AI helper + routing](layout/ADMIN_AND_FIELD_LAYOUT.md#b12-ai-helper-ships-off--inquiry-routing) · [B13 Audit log](layout/ADMIN_AND_FIELD_LAYOUT.md#b13-audit-log-new) · [B14 Donor updates](layout/ADMIN_AND_FIELD_LAYOUT.md#b14-donor-updates-new-cl-e04-402-20) · [B15 Stories](layout/ADMIN_AND_FIELD_LAYOUT.md#b15-stories-new-cl-c13-cl-c15-cl-d07-cl-b05) |
| Field | [C0 Shell, install, auto-send, storage](layout/ADMIN_AND_FIELD_LAYOUT.md#c0-shell-budget-and-the-status-strip) · [C1 Sign-in](layout/ADMIN_AND_FIELD_LAYOUT.md#c1-sign-in-field-side) · [C2 My entries](layout/ADMIN_AND_FIELD_LAYOUT.md#c2-my-entries-home-list) · [C3 New entry + type mapping](layout/ADMIN_AND_FIELD_LAYOUT.md#c3-new-entry-one-scroll-six-steps) · [C4 Photo + consent](layout/ADMIN_AND_FIELD_LAYOUT.md#c4-photo--consent-consent-before-camera) · [C5 Outbox](layout/ADMIN_AND_FIELD_LAYOUT.md#c5-outbox-new) · [C6 Conflict](layout/ADMIN_AND_FIELD_LAYOUT.md#c6-conflict-picker) · [C7 Entry detail](layout/ADMIN_AND_FIELD_LAYOUT.md#c7-entry-detail-edit-and-needs-help-fix) · [C8 Settings](layout/ADMIN_AND_FIELD_LAYOUT.md#c8-settings-new) |
| Build | [D1 Route map](layout/ADMIN_AND_FIELD_LAYOUT.md#d1-route-map-built-vs-new) · [D2 Client asks](layout/ADMIN_AND_FIELD_LAYOUT.md#d2-everything-we-need-from-src-for-these-screens) · [D3 Acceptance checks](layout/ADMIN_AND_FIELD_LAYOUT.md#d3-acceptance-checks-these-layouts-must-pass) · [D4 Conflicts settled](layout/ADMIN_AND_FIELD_LAYOUT.md#d4-conflicts-settled-in-this-doc) |

---

## 4. Open `[NEEDS FROM SR&C]` list (deduplicated across both files)

| # | What we need | Where it shows | Inv ask |
|---|---|---|---|
| 1 | Sign-off on public numbers and labels (977 / 105 + at least 450 / 110 / 65; "children and youth in school") | Home S2, pillar T4, dashboard table | 1 |
| 2 | Named contact (name, title, consented photo) + public email; reply-template sign-off | Contact aside, footer, CRM reply template | 2 |
| 3 | 5–10 consented photos of adult staff at work | Hero A, pillar panels, mission inline photos | 3 |
| 4 | 1–2 consented stories (adult staff) with storyteller consent records | Home S5, pillar T7, Stories (B15) | 3 / new |
| 5 | Legal status: registered name, country, number, date; any US tax-exempt status | About S7, footer, Privacy `#questions` | 4 |
| 6 | Final logo files (full + icon, colour + white) and OK on palette + fonts | Header, favicon, field app icons (manifest) | 5 |
| 7 | Church approval: who we serve, how families are found, Education step 1, "spiritual" mentoring, faith values line | About S3/S5, Education T3/T5/FAQ | 6 |
| 8 | Provinces and communities; sign-off on map precision (WASH stations at ~10 km / province) | Map, pillar T6, Privacy `#maps` | 7 |
| 9 | Local leaders (names, roles, photos) and how visible founders should be | About S6, Team & partners | 8 |
| 10 | Board names, roles, short bios | About S7, Accountability S9 | 8 |
| 11 | Which partners we may name (Orchard Charities, BYU Pathway) and logo use | About S8, Accountability S3, Education partner line | 9 |
| 12 | Funding split (%), financial year, source; annual report; financial statements or audit | Accountability S3, S8 | 10 |
| 13 | Governance: bylaws, conflict-of-interest policy, safeguarding policy; who receives concerns | Accountability S9, S10; routing | 11 |
| 14 | Business details: start dates, sites, leads (with consent), staff counts, "self-sustaining" definition | Businesses, Projects & businesses | 12 |
| 15 | Founding story (2025 founding vs. "Solomon Bridge") | About S4 | 13 |
| 16 | Real university open problems, eligibility, funding notes, partnerships contact | University board (public + admin) | 14 |
| 17 | Confirmed giving ranges (USD) | Give starter, donor form, CRM log form | 15 |
| 18 | Whether SR&C sends a newsletter (keeps or drops the opt-in) | Inquiry form field 14 | 16 |
| 19 | In-country withdrawal contact or phone for families | Accountability S7, Consent page | 17 |
| 20 | Staff list and roles, CRM owners, a **second Master** account holder | Users, routing rules, A3 lost-phone rule | 18 |
| 21 | Project and school list for the field dropdown; optional Pijin review of field labels | Field step 2, Projects & businesses | 18 |
| 22 | How donors give today, whether monthly giving is possible, tax-deductibility, real USD unit costs | Get Involved, pillar T8, Accountability `#unit-costs` | 11 |
| 23 | **Goals for each pillar** | Pillar T2b | new |
| 24 | **Hero headline pick** ("In school. Safe water. Steady work." vs. "Rising together…") | Home S1 | conflict 12 |
| 25 | **DNS access** on srca.life for SPF, DKIM, DMARC (required auto-reply) | CRM auto-reply, owner emails, thanks page | new |
| 26 | Holidays that don't count as business days | Late flag, thanks-page reply date | new |
| 27 | Privacy: contact, how long messages and field reports are kept, who may consent for a child, how long consent lasts, legal review + effective date | Privacy | 13 |
| 28 | OK to publish: the microloan lesson, the Orchard Charities funding line, the Jobs staff split | Job Creation panel/lesson box, Accountability S3, Jobs FAQ | 6 / 9 |

**Team-owned (not client):** run the 30-inquiry AI accuracy test; write `docs/AI_PRODUCT_SPEC.md` (Parker) and `docs/ADMIN_GUIDE.md` (Spencer); put grader secrets in the submission notes; source one national school-access figure and one water/sanitation figure (with year); verify cookie names and durations; record the last backup restore test; **amend `SRC_DESIGN_SPEC_V2.md`** to drop eyebrows, pillar numbering and the centred mission (PUBLIC D18–D20).

---

## Appendix: Critique fixes applied

Both critiques were applied by editing the two layout files directly. "PUB" = `layout/PUBLIC_SITE_LAYOUT.md`, "ADM" = `layout/ADMIN_AND_FIELD_LAYOUT.md`.

### A. Coverage critique (38 items)
| # | Fix | Where |
|---|---|---|
| 1 | Editor (Website & Content Admin) gets `field:review_all`; matrix, grid and D3 updated | ADM §0.6, B8, D3.2 |
| 2 | Reject (reason, `rejected`, audited), Rejected tab, Undo approval, audited admin edit | ADM B2.1, B2.2; C2, C7 "Not accepted" |
| 3 | "Other people at this organization" panel + `CRM_CONTACT_ADDED` | ADM B4 |
| 4 | Owner emailed on create and on Change owner, timeline entry, audit keys | ADM B4, B12.2, B13; PUB §5.9.1 |
| 5 | Auto-reply required; "sent / failed: reason" on the inquiry; thanks line only if sent | PUB D12, §5.13; ADM B4 |
| 6 | AI chips for likely value and suggested owner (suggest, not assign) | ADM B4, B12.1 |
| 7 | "Draft a reply with AI" (POST, editable, never sent), approval logged, template fallback | ADM B4 |
| 8 | Donor update generator with `[Entry #id]` source check, approve, export, template fallback | ADM B14 |
| 9 | Accuracy panel (suggestions vs. overrides, 30 days) + 30-inquiry test link | ADM B12.1 |
| 10 | Story type on the phone with consent + office Stories manager (draft, publish, history); Home S5 and T7 use it | ADM C3.2, B15; PUB §5.1 S5, T7 |
| 11 | Consent for each person shown ("+ Add another person"; camera waits for every yes) | ADM C4, B6 |
| 12 | Draft → publish + version history for businesses, team, partners, documents | ADM B10.0, B9, B10 |
| 13 | Brief's 5 support types incl. "Share expertise"; legacy keys mapped to Funding | PUB §5.9, §5.9.1 |
| 14 | Country select + US state select | PUB §5.9.1 field 7 |
| 15 | Giving range only for donors and funders | PUB §5.9, §5.9.1, §5.11; ADM B3.3 |
| 16 | Pillar "Our goals" section + `{page}/goals` CMS key | PUB T2b, §7; ADM B5.4 |
| 17 | Pillar stories section shows a Notice; hidden only on Home | PUB T7, D15 |
| 18 | Auto-send rules: `online`, app open, retry timer, Background Sync; photos resume | ADM C0.4, C5 |
| 19 | Wi-Fi only **off** by default, with the reason | ADM C8, C5, D4 |
| 20 | `navigator.storage.persist()` + warning strip; "can't save on this phone" state | ADM C0.2, C0.5 |
| 21 | "Update ready" waits until the outbox is empty | ADM C0.2, C0.5 |
| 22 | Manifest spec + "Install on this phone" card with manual steps | ADM C0.3, C8 |
| 23 | Grader accounts (admin, editor, viewer, field), TOTP only in submission notes, landing check | ADM A6, D3 2b |
| 24 | Audited delete for applications and custom roles; edit/delete for entries; why consent is withdraw-only | ADM B2.2, B8, B11, B6 |
| 25 | WASH stations treated as home-based (~10 km / province); precision text reworded | PUB D6, §5.5, `#maps`; ADM B10.1 |
| 26 | No people counts on school-fee, food, visit or WASH pins or table rows | PUB §5.5 S1, S2 |
| 27 | One AI wording (scrubbed message text yes; family data never) on privacy and admin | PUB `#ai`; ADM B4, B12.1 |
| 28 | Privacy lists all 3 cookies with purpose and duration | PUB `#cookies` |
| 29 | Dashboard uses the public labels | ADM B1.3, D4 |
| 30 | "School fees" everywhere | ADM B2.2, C2, C3; PUB §5.7 S6 |
| 31 | Mapping of 6 field types to the Brief's 4 kinds | ADM C3.2 |
| 32 | GPS starts when the form opens; button becomes "Try again" | ADM C3.1 |
| 33 | Note hint "What was done, anything to fix. No names." | ADM C3.1 |
| 34 | "tell your SR&C admin"; Help: Admin guide link (WCAG 3.2.6) | ADM §0.5, A5, B1.3, B5.4, B0.2 |
| 35 | Concern inquiries Master-only; masked in CSV and audit | ADM B3, B4, §0.6; PUB §5.7 S10 |
| 36 | Audit types for entry created/synced, consent recorded, owner changed, managed rows, applications, section hide/move, and more | ADM B13 |
| 37 | WCAG: hero zoom removed (2.2.2); `aria-hidden` only on decorative SVG (4.1.2); 20-hour idle sessions + kept values (2.2.1) | PUB D17, S1; ADM A1.1, §0.5 |
| 38 | Content: Church step hidden; 61% figure dropped; "office" → "team"; school sentence adds "for families with no income"; team-name field; 4-criterion score; backup codes + two Masters | PUB §5.4.1, S2; ADM B11, A3, A4, B7 |

### B. Design critique (36 items)
| # | Fix | Where |
|---|---|---|
| 1 | All eyebrows deleted; `PillarTag` in the meta line | PUB D18, §1.1, §2, every page; ADM A1.1 |
| 2 | No "Pillar 01/02/03" | PUB D19, §5.4.x |
| 3 | Mission left-aligned, italic phrase, Home + About only; footer row 1 = AsOf + "See how we count" | PUB D20, S3, §4 |
| 4 | Asymmetric 7/5 stat band (977 / 105 + 110), footnotes, one AsOf; 65 moved; flag removed | PUB D7, S2, §8 |
| 5 | Home cut to 6 sections; "job first" folded into the Jobs panel; live proof strip | PUB §5.1 |
| 6 | One large, labelled map in the hero; chips moved there; teaser cut; pillar-specific visuals | PUB S1, S4, §2 `PillarVisual` |
| 7 | Pillar media bleeds to the edge, 640px | PUB S4, `EditorialRow` |
| 8 | Stat band on white under Hero B; navy ≈ 25% | PUB S2, D24 |
| 9 | One sun "Give" → donor + "See the proof" link; new headline candidate; no eyebrow | PUB S1, §7 |
| 10 | Mobile: outline drawn behind the headline | PUB S1 |
| 11 | StepLine only on Pillar T3 and Jobs; others become sentences | PUB D21, §5.6–§5.10 |
| 12 | Icons only where they do a job | PUB D22, §3.3, §5.2, §5.8 |
| 13 | Full stat band on Home only; one sentence on Map; hub stats dropped | PUB D23, §5.3, §5.5 |
| 14 | Neutral dashed `Notice`, page-level `WaitingOnSRC`, `--mist` `:target` row | PUB §2, D15, §5.7 S5 |
| 15 | Pillar result = one number; entry count in AsOf | PUB T4 |
| 16 | Breadcrumb only; `NextPillar` spread replaces switcher | PUB T1, T11 |
| 17 | Poverty figure dropped | PUB §5.4.1 |
| 18 | Hub = programs tables grouped by pillar with top rules + Fraunces sentences | PUB §5.3 S3 |
| 19 | Businesses out of main nav; pilots as question-led spreads; no empty facts or track | PUB D4, §3, §5.6 |
| 20 | Mega panel: one sentence + one link per pillar, one map row | PUB §3.3 |
| 21 | Give band copy, coarse chips, plain links, one micro line, one "5 business days", Lucide only | PUB S7, §2, §5.8, §5.9 |
| 22 | Specific action labels ("Start a gift →" …) | PUB §5.8 S2 |
| 23 | Map first; h1, privacy line and counts in the left panel | PUB §5.5 |
| 24 | Accountability uses the Privacy document layout + live proof line | PUB §5.7 |
| 25 | Left-aligned thanks with real reply date; outline 404 | PUB §5.13, §5.14 |
| 26 | Headline test; generic h1/h2s rewritten | PUB D25, §5.1–§5.8 |
| 27 | Primary is navy on admin and field; selected tiles navy + canvas | ADM §0.2, §0.3, B2, C2–C8 |
| 28 | One `tokens.css`, `--canvas`, `--rule` | ADM §0.3; PUB §1.2 |
| 29 | "Needs you" = one ranked list | ADM B1.2 |
| 30 | Public numbers = compact table | ADM B1.3 |
| 31 | No one-sided borders (sidebar, banner, conflict, office note, consent box) | ADM §0.3, B0, B2.3, C2, C4, C6 |
| 32 | Shelf preview = one line per category | ADM B9 |
| 33 | Sign-in panel = islands outline + one line | ADM A1.1 |
| 34 | Field labels sentence-case bold 18px, step numbers kept | ADM C2, C3, C4, C8 |
| 35 | No uppercase labels anywhere | PUB §1.1, §4; ADM §0.3, B0.2 |
| 36 | `--blue-soft`, `--green-soft` deleted; `--sun-soft` only in the field consent box | PUB D24, §1.2; ADM §0.3 |

**Not done here (follow-ups):** `SRC_DESIGN_SPEC_V2.md` was not edited. Amend its §2 eyebrow token, §7 rows 4–5 and §6/§4 stat guidance to match PUB D18–D20 (Liam). `AI_PRODUCT_SPEC.md`, `ADMIN_GUIDE.md` and `AI_ACCURACY_TEST.md` are referenced but not written yet.
