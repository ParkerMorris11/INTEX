# IS 403 Independent Review — SR&C Node/Express Application

**Reviewed:** 2026-11-30 (read-only audit of `app/`, `docs/rubric/R3_is403.md`, `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md`, `docs/context/WEBSITE_BRIEF_ARCHIVE.md`, `docs/archive/grading/BUILD_REVIEW_1.md`, `docs/archive/grading/BUILD_REVIEW_2.md`, and `docs/archive/sol-plan/APP_STRUCTURE.md`).  
**Scope:** IS 403 Business Programming (14 `[Class]` items) + Client Wishlist Functional Criteria (66 `[Client]` items, Parts A–F) + "CRUD on all tables" / "go the extra mile".  
**Note:** No files in `app/` were modified, no git commands were run, and no live server or browser pass was executed during this review. Test counts (`23/23`) are cited from `app/BUILD_STATUS.md:130` and verified by reading `app/tests/*.test.js`.

---

## 1. TL;DR & Estimated Score

- **Estimated Current Score (Mon Nov 30 night): `67 / 100`** (using the 10-criterion team scorecard in `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md:53-66`).
- **Projected Score after Top 8 Actions (Thu Dec 3 freeze): `90–95 / 100`.**
- **What is genuinely strong:** The Express architecture, parameterized SQL, 8-permission RBAC, TOTP MFA + trusted-device cookies, CSRF protection, rate limiting, live DB-backed impact stats (`public_impact_stats`), consent-checked media serving (`publishable_media` + `no-store`), offline PWA outbox (`140 KB` total), 409 conflict preservation (`field_entry_conflicts`), and AI PII allowlist/off-by-default switch are unusually solid for a Monday-night build. All 4 Build Review 1 P0s and Build Review 2's Preview-as-Role read-leak P0 are closed in code with 23 automated integration tests.
- **What will cost us points or weaken the pitch right now:**
  1. **No live HTTPS deployment yet (`403-14`)** and `app/` is not yet packaged cleanly (`403-13`, `.localpg/` is inside `app/`).
  2. **Missing high-visibility UI entry points:** No **Audit Log viewer** (`/admin/audit-log`), no **"Preview as Role" button** on `/admin/roles` (even though the backend route exists), and **no admin CRUD for `projects_businesses`** (leaving "CRUD on all tables" + "edit business profiles" incomplete).
  3. **Public site looks unfinished:** Text-only `SR&C` logo (no SVG/PNGs in `app/public/img/brand/`), zero photos on Home/Pillar/Business pages, yellow "This page is a placeholder" banners on `/about` and `/accountability`, no named contact person on `/contact`, and 4 brief-required inquiry fields omitted from `_inquiry-form.ejs` even though the backend already accepts them.
  4. **Verification & handoff proof not yet captured:** No Lighthouse/axe pass, no real-phone 10-entry airplane-mode test log, no backup restore test, and no `app/docs/` bundle (Build vs. Buy, Threat Model, Product AI Spec + 30-inquiry report, Admin Guide, Runbook).
- **Strategic scope call (per brief §"Your Job"):** Explicitly keep **University Project Board (`CL-B10`)** scoped to V1 (pre-filled `/get-involved/university` inquiry path + optional lightweight read-only open-problems list) and **AI (`CL-E01`–`CL-E04`)** scoped to rules-first + Bedrock triage shipped OFF ($0/mo), **and go the extra mile** by adding a **$0 SQL-backed Donor Update Draft Generator** (`/admin/donor-updates`) that turns approved field entries into a donor/World Vision update with clickable `[Entry #ID]` source links — directly solving Corey's #1 partner-proof problem while closing `CL-E04`.
- **Fact flag (do not pick without client confirmation):** `docs/context/WEBSITE_BRIEF_ARCHIVE.md:13` says `~115 employees`; the client deck and seed data (`app/BUILD_STATUS.md:5`) say `110 local employees`. Keep flagging this gap until SR&C confirms.

### Self-Grading Breakdown (Current State)

| # | R3 Criterion | Weight | Current Band | Points | Main Blocker |
|---|---|---:|---|---:|---|
| 1 | Stack, architecture, comments, ZIP + live URL | 10 | Developing (50%) | 5.0 | No live HTTPS URL yet; `app/` untracked/unpacked |
| 2 | Public site, brand kit, live DB impact + as-of | 12 | Developing (50%) | 6.0 | No logo files, 0 public photos, placeholder banners, 4 missing inquiry fields |
| 3 | External Map API (Solomon Islands Impact Map) | 8 | Proficient (80%) | 6.4 | Works well; only 1 seeded pin has GPS so map looks sparse |
| 4 | Auth, cookies, MFA, RBAC, app security | 12 | Proficient (80%) | 9.6 | Missing `/admin/audit-log` UI, Preview button, TOTP encryption/replay, RDS CA |
| 5 | Admin metrics, full CRUD, Lite CRM | 12 | Proficient (80%) | 9.6 | No `projects_businesses` CRUD, no `additional_contacts`, SES log-only |
| 6 | CMS draft→publish, review queue, consent | 10 | Proficient (80%) | 8.0 | No story-level consent capture/publish; no CMS for business profiles |
| 7 | Offline PWA & low-bandwidth performance | 14 | Proficient (80%) | 11.2 | Real-phone 10-entry airplane test & Slow 3G / <1 MB proofs not run |
| 8 | AI features, guardrails & 30-inquiry test | 8 | Developing (50%) | 4.0 | No donor-update generator (`CL-E04`), no `AI_PRODUCT_SPEC.md` / written report |
| 9 | WCAG 2.2 AA & responsive UX | 7 | Developing (50%) | 3.5 | No Lighthouse/axe pass yet; low-contrast focus ring on login/MFA |
| 10 | Ops, privacy, email auth, build-vs-buy, handoff | 7 | Developing (50%) | 3.5 | Missing restore test, SPF/DKIM/DMARC, Build-vs.-Buy, Admin Guide, 3-task test |
| | **Total** | **100** | | **66.8** | **(~67 / 100 today → 90–95 / 100 after Top 8)** |

---

## 2. Rubric & Wishlist Item-by-Item Audit

Status legend: **PASS** (implemented & verified in code/tests) · **PARTIAL** (core works, gap remains) · **MISSING** (not built or not verified) · **DEFERRED** (intentional scope cut needing written justification).  
All `app/` paths are relative to `/Users/parkermorris/Documents/Personal/INTEX/app/`.

### Part 1 — IS 403 Class Requirements (`[Class]`)

| ID | Requirement | Status | Evidence (`file:line`) | Risk |
|---|---|---|---|---|
| **403-01** | Node.js + Express stack | **PASS** | `package.json:21-38`, `server.js:11`, `src/app.js:34` | Low |
| **403-02** | Professional public landing page | **PARTIAL** | `src/views/public/home.ejs:1-110`, `public/css/public.css:1-333`; text-only `SR&C` logo (`public-top.ejs:54`), zero photos | **High** — judges compare visual polish across 43 teams |
| **403-03** | Staff login blocking unauthenticated access | **PASS** | `src/routes/auth/index.js:346-356`, `src/middleware/permissions.js:70-82`, `src/middleware/fieldOnlyGuard.js:17-23`; tested in `tests/auth-mfa.test.js:33` & `tests/rbac.test.js:114` | Low |
| **403-04** | ≥1 meaningful live metric when logged in | **PASS** | `src/routes/admin/index.js:234-290`, `src/views/admin/dashboard.ejs:16-61` (pending, conflicts, open inquiries, overdue 5-day, drafts, approved this month, people served + as-of date) | Low |
| **403-05** | Meaningful HTTP cookies | **PASS** | `src/app.js:187-205` (`srca.sid` `HttpOnly`, `Secure` in prod, `SameSite=Lax`, PG-backed), `src/routes/auth/index.js:159-168` (`srca_td_<id>` trusted-device cookie) | Low |
| **403-06** | External API (Map API emphasized) | **PASS** | `src/views/layouts/public-top.ejs:45-46`, `public-bottom.ejs:17-19`, `public/js/map.js:147-195` (Leaflet 1.9.4 + OSM tiles + `/api/public/map`) | Low — verify Prof. Anderson's Map API tutorial provider matches Leaflet/OSM |
| **403-07** | Full CRUD persisted to PostgreSQL | **PARTIAL** | Full CRUD on CRM inquiries (`src/routes/admin/index.js:728-1198`), accountability docs (`:1463-1572`), triage rules (`:1845-1905`); **missing CRUD on `projects_businesses`** | **Medium** — client wishlist asks for "CRUD on all tables" |
| **403-08** | Web app security best practices | **PARTIAL** | Parameterized SQL (`src/config/db.js`), Helmet CSP + nonces (`src/app.js:66-101`), CSRF (`src/middleware/csrf.js`), bcrypt + DB lockout (`src/routes/auth/index.js:125-146`), RBAC + preview leak fixed (`:587-596`). Open: TOTP plaintext/replay (`:437,473`), `PGSSL_REJECT_UNAUTHORIZED=false` (`src/config/env.js:60`) | **Medium** — overnight security probing will check TOTP & TLS |
| **403-09** | ADA / WCAG 2.2 AA compliance | **PARTIAL** | Skip links, `lang="en"`, semantic landmarks, form `<label>`s, `aria-live`, AA color tokens (`public/css/tokens.css:6-15`), `:focus-visible`. **Not verified with Lighthouse/axe**; yellow focus outline on white in `fieldLogin-top.ejs:32` | **High** — Wed FigJam & Thu grading check Lighthouse scores |
| **403-10** | Responsive mobile + desktop design | **PARTIAL** | Mobile-first `public.css:313-328`, responsive `admin.css:163-169`, 360px Android `field.css:27-34`. **Not verified in browser at 360px / 1280px** | **Medium** |
| **403-11** | Offline capability (mobile PWA) | **PASS** (code) / **PARTIAL** (proof) | `field-app/sw.js:1-144`, `field-app/js/db.js:1-112`, `field-app/js/sync.js:1-355`, `field-app/manifest.webmanifest:1-18`. Real-phone airplane test not yet recorded | **Medium** |
| **403-12** | Commented code explaining decisions | **PASS** | Every route, middleware, service, view, CSS, and PWA file has thorough decision-explaining headers & inline rationale | Low |
| **403-13** | Clean IS 403 source ZIP | **MISSING** | `app/.ebignore` exists, `.env.example` exists, but `app/` is untracked in git (per `BUILD_REVIEW_2.md:79`) and contains `.localpg/` (~76–86 MB) | **High** — must exclude `.localpg/`, `node_modules/`, `.env` |
| **403-14** | Live HTTPS URL ready Thu night | **MISSING** | Not yet deployed to `https://srca.life`; ACM ARN still commented in `.ebextensions/01_node.config` (`app/BUILD_STATUS.md:92`) | **Critical (P0)** — zero live URL = major grade hit |

### Part 2 — Client Wishlist Functional Acceptance Criteria (`[Client]`, Parts A–F)

| ID | Requirement | Status | Evidence (`file:line`) | Risk |
|---|---|---|---|---|
| **CL-A01** | Full + compact icon logo used in app | **MISSING** | `public/img/brand/README.md:1-26` (no SVG/PNG files yet); header renders text `SR&C` (`public-top.ejs:54`, `admin-top.ejs:48`); PWA has placeholder `field-app/icons/icon*.png` | **High** |
| **CL-A02** | 6 logo variants (full/icon × color/black/white) | **MISSING** | Not in `app/public/img/brand/` (in progress in `docs/branding/`) | **Medium** |
| **CL-A03** | AA color palette + free web fonts | **PASS** | `public/css/tokens.css:1-49`, `public-top.ejs:40` (League Spartan + Montserrat) | Low |
| **CL-A04** | Photo style guidance + cultural fit | **PARTIAL** | Palette & plain copy respectful; no photo style guide in `app/` | Low |
| **CL-A05** | Editable source + SVG/PNG/PDF + rights transfer | **MISSING** | Not packaged in `app/` yet (blocked on logo remake per `COMMAND_CENTER.md:39`) | **Medium** |
| **CL-B01** | Plain-English, icon-friendly UI (~7th-grade) | **PASS** | Plain copy across `src/views/public/*`, `src/views/admin/*`, `field-app/js/form.js` | Low |
| **CL-B02** | All public stats live from approved DB + as-of date | **PASS** | `src/services/stats.js:97-145`, `src/views/public/home.ejs:35-52`, `pillar.ejs:30-42`; tested in `tests/live-stats.test.js:41` | Low |
| **CL-B03** | Public Home (mission, 3 pillars, live stats, photos) | **PARTIAL** | `src/views/public/home.ejs:1-110` has mission, 3 pillars, live stats + as-of date, CMS hero; **zero photos** | **Medium** |
| **CL-B04** | Public About (history, board, legal, partners) | **PARTIAL** | `src/views/public/about.ejs:15-36` renders CMS `story` + `approach`, but shows yellow "This page is a placeholder" banner and lacks board/legal/partners | **Medium** — waiting on SR&C copy (`SITE_CONTENT_INVENTORY.md`) |
| **CL-B05** | Public Our Work (3 pillar pages, projects, photos, stories, results) | **PARTIAL** | `src/routes/public/index.js:245-266`, `src/views/public/pillar.ejs:1-66` show goals, live results, projects; **no photos or success stories rendered** | **Medium** |
| **CL-B06** | Public Impact Map fed by approved field entries | **PASS** | `src/routes/api/public.js:37-51`, `src/services/stats.js:154-222`, `public/js/map.js:1-223` (lazy consent-checked photos + list fallback) | Low — seed more GPS pins so map isn't nearly empty |
| **CL-B07** | Public Our Businesses (what it does, employed, start date, progress) | **PARTIAL** | `src/routes/public/index.js:283-291`, `src/views/public/businesses.ejs:1-37` show name, area, status, summary; **does not display people employed or start date** (seed intentionally omits unverified start dates) | **Medium** |
| **CL-B08** | Public Accountability (where money goes, reports, governance) | **PARTIAL** | `src/routes/public/index.js:297-324`, `accountability.ejs:1-47` list public `accountability_documents` + live methodology; shows placeholder banner & no funding breakdown yet | **Medium** |
| **CL-B09** | Public Get Involved (3 paths → pre-filled inquiry type) | **PASS** | `src/routes/public/index.js:65-84,329-354`, `get-involved.ejs:1-26`, `involve-form.ejs:1-18` (pre-fills hidden `inquiry_type`) | Low — also support `/contact?type=...` |
| **CL-B10** | University Project Board | **MISSING / DEFERRED** | No route or view exists; DB has `university_applications` table referenced in `admin/index.js:1178`. Must justify scope cut or ship V1 open-problems list | **Medium** — brief invites justified scope changes |
| **CL-B11** | Public Contact (named contact person + inquiry form) | **PARTIAL** | `src/views/public/contact.ejs:1-17` has inquiry form, **missing named contact person(s)** | **Medium** |
| **CL-B12** | Inquiry Form required & conditional fields | **PARTIAL** | Server accepts `organization_role`, `country_state`, `newsletter_opt_in`, `support_types` (`src/routes/api/inquiries.js:85-88`), **but `_inquiry-form.ejs` never renders those 4 inputs**; `pillars` not required; `organization` not conditional | **High** — grader checking form against brief table will spot missing fields |
| **CL-C01** | Staff MFA required | **PASS** | `src/routes/auth/index.js:379-492` (TOTP QR setup + verify + 30-day revocable trusted device); tested in `tests/auth-mfa.test.js:20-103` | Low (encrypt secret + block replay for hardening) |
| **CL-C02** | 3-role RBAC (`admin`, `editor`, `viewer`) enforced server-side | **PASS** | 8 permission keys (`src/middleware/permissions.js:17-26`), `fieldOnlyGuard.js`, `readOnly.js`, grant-ceiling rules (`admin/index.js:130-149`), preview read-leak fixed (`auth/index.js:587-596`); tested in `tests/rbac.test.js` | Low — add Preview button to `roles.ejs` |
| **CL-C03** | Lite CRM in PostgreSQL | **PASS** | `src/routes/admin/index.js:728-866`, `crm.ejs`, `crm-detail.ejs` | Low |
| **CL-C04** | 5 CRM statuses with audit history | **PASS** | `src/routes/admin/index.js:82,868-899` (`New`, `Contacted`, `In Conversation`, `Partner-Donor`, `Closed` + `CRM_STATUS_CHANGED` audit) | Low |
| **CL-C05** | CRM notes, **additional contacts**, staff owner | **PARTIAL** | Notes (`:901-932`), note delete (`:1118-1148`), owner (`:934-965`), contact edit (`:1075-1112`) work; **no `additional_contacts` table or UI** | **Medium** |
| **CL-C06** | Filter CRM by `type`, `status`, `pillar`, `owner` | **PASS** | `src/routes/admin/index.js:662-684`, `crm.ejs:69-107` (plus `overdue=1`) | Low |
| **CL-C07** | Admin-only CSV export | **PASS** | `src/routes/admin/index.js:752-784` (`requirePermission('crm:view_financials')`, formula-safe, UTF-8 BOM, audit-logged); tested in `tests/rbac.test.js:99-105` | Low |
| **CL-C08** | Auto-reply email to submitter | **PARTIAL** | `src/services/email.js:91-105`, `src/routes/api/inquiries.js:196-201` (SES wired, **log-only** until `SES_FROM_EMAIL` verified in AWS) | **Medium** |
| **CL-C09** | Email notification to assigned staff | **PARTIAL** | `src/services/email.js:109-121`, `src/routes/api/inquiries.js:203-209` (same SES log-only state) | **Medium** |
| **CL-C10** | Spam protection + rate limiting | **PASS** | Honeypot (`api/inquiries.js:38,65-68`), >3 links flag (`services/triageRules.js:28,69`), `publicFormLimiter` 5 req / 10 min → `429` (`middleware/rateLimit.js:37-41`); tested in `tests/triage.test.js:135` | Low |
| **CL-C11** | Deduplicate repeat submitters by email | **PASS** | `src/routes/api/inquiries.js:72,123-137` (`ON CONFLICT (email)`); tested in `tests/triage.test.js:123-133` | Low (fix `full_name` overwrite bug N4) |
| **CL-C12** | Flag unanswered inquiries >5 business days | **PASS** | `src/services/businessDays.js:14-70` (Mon–Fri, ignores `auto_reply_sent_at`), shown on Dashboard (`dashboard.ejs:34-37`) and CRM (`crm.ejs:137`) | Low |
| **CL-C13** | CMS edit public pages, results, businesses, stories (draft→publish) | **PARTIAL** | `src/routes/admin/index.js:1276-1377`, `site.ejs:1-98` work for `cms_sections` (`home.hero`, `home.impact_intro`, `about.story`, `about.approach`) + `accountability_documents`; **no UI to edit business profiles or stories** | **Medium** |
| **CL-C14** | CMS version history + restore | **PASS** | `src/routes/admin/index.js:1286-1295,1381-1419`, `site.ejs:78-93`; tested in `tests/cms.test.js:52-94` | Low |
| **CL-C15** | Story & photo consent tracking (who + when) | **PARTIAL** | Photo consent works end-to-end (`services/photos.js:121-223`, `admin/index.js:571-619`, `tests/consent.test.js`); **no story-level consent capture or publish path** (`BUILD_REVIEW_2.md:77`) | **Medium** |
| **CL-C16** | Guardian consent required for child photos | **PASS** | Enforced client-side (`field-app/js/form.js:408-417`) and server-side (`src/services/photos.js:146-148`); tested in `tests/consent.test.js:140-163` | Low |
| **CL-C17** | Instant consent withdrawal removes from public site & map | **PASS** | `src/services/consent.js:41-95`, `src/routes/api/public.js:62-70` (`no-store` + live `publishable_media` recheck); tested in `tests/consent.test.js:124-138` | Low |
| **CL-C18** | Field Entry Review Queue gates public numbers & map | **PASS** | `src/routes/admin/index.js:335-502`, `review.ejs:1-215`; tested in `tests/live-stats.test.js:41-79` | Low |
| **CL-D01** | Mobile-first for low-cost Android (WASH/school priority) | **PASS** | `field-app/css/field.css:1-141` (18px text, 48px+ tap targets, single column), `field-app/js/form.js:30-78` (WASH & school_fees first) | Low |
| **CL-D02** | Every in-country page `< 1 MB` first load | **PARTIAL** | `field-app/` is `140 KB` (`BUILD_STATUS.md:72`), `fieldLogin-top.ejs` has zero external assets; **DevTools Network proof not yet captured** | **Medium** |
| **CL-D03** | Auto-compress & resize uploaded images (+ strip EXIF) | **PASS** | `field-app/js/photos.js:15-79` (Canvas max 1280px, JPEG quality steps to ≤300 KB, strips EXIF GPS) | Low |
| **CL-D04** | Readable `< 5 s` on Slow 3G | **PARTIAL** | Architecture is tiny & gzipped (`src/app.js:104`), **DevTools Slow 3G trace not yet captured** | **Medium** |
| **CL-D05** | Zero video or large download dependency | **PASS** | Zero video tags or heavy bundles in `app/src/views/` and `app/field-app/` | Low |
| **CL-D06** | Installable PWA | **PASS** | `field-app/manifest.webmanifest`, `field-app/sw.js` (served with `Service-Worker-Allowed: /field` at `src/app.js:175`), icons present | Low (verify over HTTPS once deployed) |
| **CL-D07** | Field Entry capture schema | **PARTIAL** | `field-app/js/form.js:30-78`, `src/routes/api/field.js:57-90` cover `wash_station`, `school_fees`, `food_support`, `business_metrics`, `visit`, GPS + place fallback, photos + consent; **`story` type missing** | Low–Medium |
| **CL-D08** | Offline local save & auto reconnect sync without duplicates | **PASS** | `field-app/js/db.js`, `sync.js`, `src/routes/api/field.js:335-383` (UUID `client_submission_id` + `ON CONFLICT DO NOTHING`); tested in `tests/field-sync.test.js:81-105` | Low |
| **CL-D09** | Resumable background photo uploads | **PASS** | Per-photo `photo_uuid` idempotency, presign `mode: 'done'` skip (`api/field.js:591`), per-photo backoff retry (`field-app/js/sync.js:200-234`) | Low (test interrupted upload over real S3) |
| **CL-D10** | Offline conflict handling (never silent loss) | **PASS** | Optimistic lock `version_number` → `409` + `field_entry_conflicts` table (`api/field.js:448-482`), side-by-side UI on phone (`field-app/js/conflicts.js:54-88`) and admin (`review.ejs:115-139`); tested in `tests/field-sync.test.js:107-201` | Low |
| **CL-D11** | 10-entry airplane-mode acceptance test | **MISSING** | Automated API tests pass, **real-device 10-entry airplane-mode test with photos not yet run/recorded** | **High** — explicit client acceptance test & Friday demo centerpiece |
| **CL-E01** | AI inquiry triage | **PASS** (ships off) | Rules-first (`services/triageRules.js`) + optional Bedrock triage (`services/ai/bedrock.js:140-206`), admin switch (`admin/index.js:1910-1939`) | Low |
| **CL-E02** | AI triage override logging | **PASS** | `src/routes/admin/index.js:954-959,986-995` logs `TRIAGE_OVERRIDE` / `AI_TRIAGE_OVERRIDE` with old/new/AI values to `audit_logs` | Low — no summary accuracy widget in UI yet |
| **CL-E03** | AI draft first replies (never auto-sent) | **PARTIAL** | Editable template in `crm-detail.ejs:175-180` (`admin/index.js:791-809`), never auto-sent; **no AI-generated draft button** (intentional $0 scope cut — document clearly) | **Medium** |
| **CL-E04** | AI donor updates linked to source entries | **MISSING** | No `/admin/donor-updates` route or generator exists | **High** — easy, high-persuasion "$0 SQL + optional Bedrock" win |
| **CL-E05** | Human-in-the-loop gate on all AI outputs | **PASS** | AI never picks owner, never sends email, never publishes (`services/ai/bedrock.js:15-16`, `settings-ai.ejs:20`) | Low |
| **CL-E06** | No beneficiary PII or unconsented photos sent to AI | **PASS** | Allowlist-only `sanitizeInquiryForAI` + regex `containsPII` last gate (`services/ai/piiScrubber.js:45-65`, `bedrock.js:148-154`); photos never sent to AI | Low — add a dedicated unit test for `piiScrubber.js` |
| **CL-E07** | Product AI Documentation (provider, data, cost, fallback) | **MISSING** | Explained in UI (`settings-ai.ejs:16-23`) and code comments, **no standalone `app/docs/AI_PRODUCT_SPEC.md`** | **Medium** |
| **CL-E08** | ≥30-inquiry triage accuracy test | **PARTIAL** | Automated 30-inquiry test exists & passes (`tests/triage.test.js:48-133`), **no written quantitative report in `app/docs/`** | **Medium** |
| **CL-F01** | Build vs. Buy analysis (CRM, CMS, email) | **MISSING** | Not in `app/docs/` (not verifiable in `app/`) | **Medium** |
| **CL-F02** | Running costs (USD) & client ownership | **MISSING** | Not in `app/docs/` | **Medium** |
| **CL-F03** | Audit log of changes & exports | **PARTIAL** | `audit_logs` DB table populated across all sensitive actions (`middleware/audit.js`), **no `/admin/audit-log` viewer page** | **High** — graders expect to view audit logs in `/admin` |
| **CL-F04** | Short threat model | **MISSING** | Not in `app/docs/THREAT_MODEL.md` | **Medium** |
| **CL-F05** | Automated daily backups + tested restore | **MISSING** | Dashboard shows placeholder env var (`admin/index.js:283-284`); no RDS restore test recorded | **High** |
| **CL-F06** | Published Privacy Policy | **PASS** | `src/routes/public/index.js:383-389`, `src/views/public/privacy.ejs:1-41`, linked in footer & inquiry form | Low |
| **CL-F07** | Form consent & data minimization | **PASS** | Required consent checkbox on inquiry form (`_inquiry-form.ejs:104-107`, `api/inquiries.js:74-75,91`) and before camera in field app (`field-app/js/form.js:400-426`) | Low |
| **CL-F08** | WCAG 2.2 AA verification | **MISSING** | No Lighthouse/axe screenshots or keyboard walkthrough log yet | **High** |
| **CL-F09** | Email deliverability (SPF/DKIM/DMARC) | **MISSING** | Not yet configured on `srca.life` / SES (`services/email.js:10-11`) | **Medium** |
| **CL-F10** | Handoff docs (Admin Guide, README, Runbook) | **PARTIAL** | Strong technical `app/README.md`; **missing `ADMIN_GUIDE.md` and `RUNBOOK.md`** in `app/docs/` | **Medium** |
| **CL-F11** | Non-dev 3-task handoff test | **MISSING** | Not yet executed/logged | **Medium** |
| **CL-F12** | Problem-first scoping & "go the extra mile" | **PARTIAL** | Strong WASH/school offline workflow + privacy rounding + zero-JS admin; **missing Donor Update Generator & `projects_businesses` CRUD** | **Medium** |

---

## 3. Anything a Grader Clicks and Finds Broken (or Awkward)

1. **`/admin/roles` → Trying to test "Preview as Role":** There is **no button** to start a preview (`src/views/admin/roles.ejs:1-57`). The backend (`POST /admin/preview/start`) and the "Stop preview" banner (`admin-top.ejs:71-79`) are built, but a grader clicking through the UI has no way to trigger it.
2. **Looking for the Audit Log in `/admin`:** There is **no Audit Log link or page** in `admin-top.ejs:16-26` or `src/routes/admin/index.js`. A grader who exports the CRM CSV or withdraws consent and then looks for the audit log in the UI won't find it.
3. **Looking for "Accountability documents" CRUD in `/admin`:** It is **missing from the left sidebar** (`admin-top.ejs:16-26`) and only reachable via a secondary button inside `/admin/site` (`site.ejs:13`).
4. **Trying to add/edit a Project or Local Business in `/admin`:** There is **no UI or route** for `projects_businesses` CRUD. A grader testing "CRUD on all tables" or "edit business profiles without a developer" hits a dead end.
5. **`/get-involved/donor` or `/contact` → Giving Range dropdown:** Selecting the last option displays **`"Not sure yet USD"`** (`src/views/public/_inquiry-form.ejs:87`).
6. **`/contact` → Looking for a named contact person or brief fields:** No named contact person is shown (`contact.ejs:1-17`), and the form lacks `organization_role`, `country_state`, `support_types`, and `newsletter_opt_in` (even though `api/inquiries.js:85-88` already saves them). Also `/contact?type=donor` does not pre-select the dropdown (only `/get-involved/donor` pre-fills).
7. **`/about` and `/accountability`:** Both display a prominent yellow **`"This page is a placeholder."`** banner (`about.ejs:15-17`, `accountability.ejs:14-16`), and `/accountability` has `"No reports are posted yet."` unless a doc is created.
8. **`/map`:** Only 1 seeded entry has GPS coordinates (`COMMAND_CENTER.md:107`), so the Solomon Islands map looks nearly empty until more approved pins are seeded/added.
9. **`/admin/review` → Stories:** The seeded DEMO story (`BUILD_REVIEW_2.md:77`) can never become public because no UI or phone flow creates a story-level consent (`media_id IS NULL`).
10. **Header logo on all public/admin pages:** Shows plain text `SR&C` instead of the new logo (`public-top.ejs:54`, `admin-top.ejs:48`), and there is no `<link rel="icon">` favicon on public/admin pages.

---

## 4. Bugs & Gaps Ranked P0–P2 (with Fixes)

### P0 — Must Fix Before Thursday Freeze / Live Probing

| # | Area / File:Line | Issue | Concrete Fix |
|---|---|---|---|
| **P0-1** | Deployment & ZIP (`403-13`, `403-14`) — `app/.ebextensions/01_node.config`, `app/.localpg/` | No live HTTPS URL yet; `app/` is untracked in git (`BUILD_REVIEW_2.md:79`) and contains ~76–86 MB of `.localpg/` throwaway Postgres files. | Commit `app/` on the feature branch (`.ebignore` already excludes `.localpg/`), paste the ACM cert ARN into `.ebextensions/01_node.config`, deploy to `https://srca.life`, verify `curl -I http://srca.life` → `301 https://`, and build the IS 403 submission ZIP via `git archive` (never zip `.localpg/`, `node_modules/`, or `.env`). |
| **P0-2** | Missing Audit Log Viewer (`CL-F03`) — `src/routes/admin/index.js`, `src/views/layouts/admin-top.ejs:16-26` | `audit_logs` is written on every sensitive action, but there is no `/admin/audit-log` route or view for staff/graders to inspect who changed or exported what. | Add `GET /admin/audit-log` gated by `requirePermission('roles:manage')` (or Master Admin) showing the latest 200 rows (`created_at`, actor name, `action_type`, `target_table`, `target_id`, safe `metadata_json`, IP) with action-type filter, and add `"Audit log"` to `admin-top.ejs`. |
| **P0-3** | Missing Brief Inquiry Fields (`CL-B12`) — `src/views/public/_inquiry-form.ejs:30-108` | The backend (`src/routes/api/inquiries.js:85-88`) already saves `organization_role`, `country_state`, `newsletter_opt_in`, and `support_types`, but the form never renders inputs for them. | Add `organization_role`, `country_state` (dropdown), `support_types` (multi-select checkboxes backed by `support_types` table), and `newsletter_opt_in` (checkbox) to `_inquiry-form.ejs`; require at least one pillar or clearly mark optional; also support `?type=` pre-selection on `/contact`. |

### P1 — High-Impact Functional, Security & UX Bugs

| # | Area / File:Line | Issue | Concrete Fix |
|---|---|---|---|
| **P1-1** | Missing "Preview as Role" UI button — `src/views/admin/roles.ejs:23-30` | `POST /admin/preview/start` is built and secured (`src/routes/auth/index.js:560-604`), but `/admin/roles` has no button to trigger it. | In `admin/index.js:1782`, mark each role `canPreview = isAdminUser({ permissions: r.permission_keys }) && r.permission_keys.every((k) => hasPermission(req.user, k))`; in `roles.ejs`, render a `"Preview"` form posting `role_id` + `_csrf` to `/admin/preview/start` for those rows. |
| **P1-2** | No Admin CRUD for `projects_businesses` (`403-07`, `CL-B07`, `CL-C13`) — `src/routes/admin/index.js` | Staff cannot create, edit, or deactivate projects or local businesses from `/admin`. | Add `GET/POST /admin/projects` (create, edit, toggle `is_public`/`is_active`, delete if no field entries) gated by `cms:edit` / `cms:publish`, plus sidebar link. Surface `people employed` (from approved `business_metrics`) on `/businesses`. |
| **P1-3** | TOTP secret stored in plaintext + code reuse (`403-08`, Review 1 #13) — `src/routes/auth/index.js:437,473` | `users.totp_secret` is stored unencrypted in Postgres, and `totp.check` allows the same 6-digit code to be replayed within the 90-second (`window: 1`) window. | Encrypt `totp_secret` with AES-256-GCM using a key derived from `SESSION_SECRET` (or `TOTP_ENCRYPTION_KEY`) before DB write, and add a `last_totp_step BIGINT` column (migration `009`) rejecting any `step <= last_totp_step`. |
| **P1-4** | RDS TLS verification off by default (`403-08`, Review 1 #15) — `src/config/env.js:60`, `src/config/db.js:19-21` | `PGSSL_REJECT_UNAUTHORIZED` defaults to `false`, leaving RDS TLS vulnerable to MITM. | Bundle AWS's `ap-southeast-2-bundle.pem` in `app/certs/`, pass `ca` to `config.ssl` in `db.js`, and default `PGSSL_REJECT_UNAUTHORIZED` to `isProduction`. |
| **P1-5** | No story-level consent or capture (`CL-C15`, Review 2 N6) — `src/routes/api/field.js:57-90`, `admin/index.js:408-411` | Stories cannot be created in the field app and cannot be consented/published in admin (the seeded DEMO story stays private forever). | Either add an admin `"Record story consent"` form on `/admin/review` (inserting `consent_records` with `media_id = NULL`) + render published stories on `pillar.ejs`, OR remove stories from the demo and document the deferral. |
| **P1-6** | Missing Donor Updates from Field Data (`CL-E04`) — `src/routes/admin/index.js` | No `/admin/donor-updates` feature exists to turn approved field entries into a draft donor update with `[Entry #ID]` source links. | Add `GET /admin/donor-updates` (date range + pillar filter) querying approved `field_entries` and rendering a clean, editable Markdown/text donor update where every figure links to `/admin/review` or entry detail (`[Entry #ID]`), $0 SQL-based with optional Bedrock polish when AI is on. |
| **P1-7** | Public Contact & Brand Assets (`CL-A01`, `CL-B11`) — `src/views/public/contact.ejs`, `src/views/layouts/public-top.ejs:54` | `/contact` has no named contact person; header shows text `SR&C` and no favicon; `/about` and `/accountability` still show `"This page is a placeholder."` banners. | Add named SR&C contact block (confirmed from client docs/Devin) to `contact.ejs`, wire final SVG/PNG logos + favicon into `public/img/brand/` and layouts, and replace placeholder notices with honest, verified SR&C copy. |

### P2 — Correctness, Hardening & Polish

| # | Area / File:Line | Issue | Concrete Fix |
|---|---|---|---|
| **P2-1** | Public form overwrites CRM contact name (Review 2 N4) — `src/routes/api/inquiries.js:127` | `ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name` lets any anonymous form post rename an existing donor in the CRM. | Change to `full_name = COALESCE(NULLIF(contacts.full_name, ''), EXCLUDED.full_name)` so existing names aren't overwritten. |
| **P2-2** | Owner / triage rule owner not checked for CRM permission (Review 2 N3) — `src/routes/admin/index.js:942,1879` | Triage rules accept any `owner_user_id` (even inactive or field-only); `/crm/:id/owner` only checks `is_active = TRUE`. | Validate against `crmOwners()` (active + `crm:view_general` or `crm:view_financials`) in both routes. |
| **P2-3** | Non-atomic conflict check on approve (Review 2 N2) — `src/routes/admin/index.js:395-416` | A stale phone PUT arriving between `hasOpenConflict(id)` and `UPDATE field_entries` could approve an entry with an open conflict. | Add `AND NOT EXISTS (SELECT 1 FROM field_entry_conflicts c WHERE c.entry_id = fe.id AND c.resolved_at IS NULL)` to the `UPDATE ... WHERE` clause. |
| **P2-4** | `accountability_documents.external_url` not sanitized on read — `src/routes/public/index.js:313` | Unlike CMS CTAs (`:159`), `d.external_url` is not passed through `safeCtaUrl` before rendering in `accountability.ejs:34`. | Wrap with `safeCtaUrl(d.external_url)` so a non-`https://` DB value can never render `javascript:`. |
| **P2-5** | Query-string CSRF fallback left enabled (Review 2 N9) — `src/middleware/csrf.js:40` | Still reads `req.query._csrf` even though photo uploads moved to `X-CSRF-Token` header. | Remove `(req.query && req.query._csrf)` from `sentToken()`. |
| **P2-6** | Low-contrast yellow focus ring on login/MFA (`403-09`) — `src/views/layouts/fieldLogin-top.ejs:32` | `input:focus { outline: 3px solid var(--sun); }` has ~1.4:1 contrast on white (fails WCAG 2.2 AA 3:1 non-text contrast), and buttons/links lack `:focus-visible`. | Match `tokens.css:31-32`: `:focus-visible { outline: 3px solid var(--navy); outline-offset: 2px; box-shadow: 0 0 0 6px var(--sun); }`. |
| **P2-7** | `"Not sure yet USD"` dropdown bug + unstyled `.hint` — `src/views/public/_inquiry-form.ejs:87`, `accountability.ejs:36` | Appends `" USD"` to `"Not sure yet"`; `<span class="hint">` on `/accountability` has no CSS rule outside `.field`. | Render `<%= g === 'Not sure yet' ? g : g + ' USD' %>`; add `.hint { color: var(--slate); font-size: 0.9rem; }` in `public.css`. |
| **P2-8** | Documents link hidden from Admin sidebar — `src/views/layouts/admin-top.ejs:16-26` | `/admin/documents` is only linked from inside `/admin/site`. | Add `{ href: '/admin/documents', label: 'Documents', show: can('cms:edit') || can('cms:publish') }` to `navItems`. |
| **P2-9** | Household pins (`visit`, `food_support`, `school_fees`) still appear on public map (Review 1 #9) — `src/routes/admin/index.js:408-411` | Rounded to ~11 km (`008:128-147`), which is much safer, but team still needs to confirm whether household-level entries should appear on `/map` at all. | Confirm decision; if only public sites should appear, set `is_public = fe.entry_type IN ('wash_station', 'business_metrics')` on approve. |

---

## 5. Views & CSS Audit: Paused UI Build Status

**Key finding:** **No files in `app/` were left half-restyled or broken by the ~10:45 PM paused premium UI build.**  
File timestamps confirm the paused workflow stopped before writing into `app/`:
- `app/public/css/tokens.css` (`18:08`), `public.css` (`18:15`), `admin.css` (`20:29`, fix round 1)
- `app/src/views/public/*` (`18:12–18:40`), `layouts/*` (`18:13–18:40`), `auth/*` (`18:13–18:39`)
- `app/src/views/admin/*` (`18:14–18:22` and `20:28–20:29`, fix round 1)
- `app/field-app/css/field.css` (`18:xx`)

All stylesheets and templates are currently **internally consistent** (same `tokens.css` palette, League Spartan + Montserrat fonts, clean EJS escaping, zero broken class names).

**What DOES need visual/CSS repair before Thursday (whether or not the premium UI redesign resumes):**
1. **Brand assets missing across all 4 surfaces:** `public-top.ejs:54`, `admin-top.ejs:48`, `fieldLogin-top.ejs:48`, and `field-app/index.html:23` use text `SR&C` instead of the logo; `app/public/img/brand/` has only `README.md`; no `<link rel="icon">` on public/admin pages.
2. **Inline `style=""` attributes forcing `'unsafe-inline'` in CSP (`src/app.js:81`):**
   - `src/views/public/home.ejs:21` (`style="color:#FFFFFF"`), `:42` (`style="color:#5A6472"`)
   - `src/views/public/get-involved.ejs:16` (`style="font-size:1.25rem"`), `:22` (`style="margin-top:1.5rem"`)
   - `public/js/map.js:185-188` (`div.style.cssText = ...` for legend)
   Move these into `public.css` classes so CSP can be tightened.
3. **Focus-ring contrast bug in `src/views/layouts/fieldLogin-top.ejs:32`:** Yellow `outline: 3px solid var(--sun)` on white fails WCAG AA non-text contrast; replace with `--navy` outline + `--sun` halo.
4. **Placeholder notices & zero imagery on public pages:** `about.ejs:15-17` and `accountability.ejs:14-16` still render yellow `"This page is a placeholder."` boxes, and `home.ejs`, `pillar.ejs`, `businesses.ejs`, and `about.ejs` have **zero photos** (needs compressed, consented/approved photography or authentic SR&C visuals to compete with 43 teams).
5. **Minor CSS/copy polish:** `accountability.ejs:36` uses `.hint` outside `.field` (unstyled); `_inquiry-form.ejs:87` prints `"Not sure yet USD"`; `admin-top.ejs` omits `Documents` and `Audit log`.

---

## 6. Top 8 Actions (Ranked by Grading Points + Pitch Persuasion per Hour)

1. **Deploy `app/` to `https://srca.life` (HTTPS + RDS + Secrets) & commit `app/` cleanly (`403-13`, `403-14`, `P0-1`).**  
   Unblocks overnight Thursday faculty probing, live PWA HTTPS installability, and clean `git archive` ZIP packaging (excluding `.localpg/` and `node_modules/`).
2. **Add `/admin/audit-log` viewer + `"Preview as Role"` button on `/admin/roles` + `"Documents"` sidebar link (`CL-F03`, `CL-C02`, `P0-2`, `P1-1`, `P2-8`).**  
   ~1 hour total; eliminates the 3 biggest "grader clicks around `/admin` and thinks it's missing" traps.
3. **Complete `_inquiry-form.ejs` with the 4 already-supported fields + named contact on `/contact` + fix `"Not sure yet USD"` (`CL-B11`, `CL-B12`, `P0-3`, `P2-7`).**  
   ~45 min; backend (`api/inquiries.js`) already persists `organization_role`, `country_state`, `support_types`, and `newsletter_opt_in` — wiring the form closes `CL-B12` cleanly.
4. **Build `/admin/donor-updates` ($0 SQL-backed Donor/Partner Update Generator with `[Entry #ID]` links) (`CL-E04`, `CL-F12`).**  
   ~1.5 hours; directly answers Corey's World Vision / partner-proof problem, closes `CL-E04`, and is a standout "go the extra mile" demo moment.
5. **Add `/admin/projects` CRUD for `projects_businesses` + surface live employee counts on `/businesses` (`403-07`, `CL-B07`, `CL-C13`, `P1-2`).**  
   ~1.5 hours; makes "CRUD on all tables" and "edit business profiles without a developer" genuinely true, and seeds additional GPS pins so `/map` looks alive.
6. **Wire final SR&C logo kit (6 variants + favicon), add real/approved photos, and replace placeholder banners on `/about` & `/accountability` (`403-02`, `CL-A01`–`A05`, `CL-B03`–`B08`).**  
   Closes visual-polish gap against 43 competing teams and removes the `"This page is a placeholder."` banners.
7. **Run & record the 3 mandatory live acceptance tests: (a) 10-entry airplane-mode PWA test on a real Android phone, (b) Lighthouse/axe WCAG 2.2 AA + Slow 3G `< 1 MB / < 5 s` pass (after fixing `fieldLogin-top.ejs:32`), and (c) RDS backup restore test (`403-09`, `403-10`, `CL-D02`, `CL-D04`, `CL-D11`, `CL-F05`, `CL-F08`).**  
   Converts Partial/Missing evidence rows into verified green checkmarks and gives concrete proof for Friday's deck.
8. **Harden remaining security items + bundle `app/docs/` handoff package (`403-08`, `CL-E07`, `CL-E08`, `CL-F01`–`F11`, `P1-3`, `P1-4`, `P2-1`–`P2-5`).**  
   Encrypt TOTP secrets + block replay, enable RDS CA verification, fix contact-name overwrite (`P2-1`) and owner validation (`P2-2`), and package `AI_PRODUCT_SPEC.md`, 30-inquiry accuracy report, `THREAT_MODEL.md`, `BUILD_VS_BUY.md`, `ADMIN_GUIDE.md`, `RUNBOOK.md`, and the 3-task non-dev handoff log inside `app/docs/`.
