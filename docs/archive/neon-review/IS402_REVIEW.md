# IS 402 (Database) Review — Team 4-07 (SR&C / SRCA)

**Reviewer:** Neon Review Sub-Agent (IS 402 Database)  
**Date:** 2026-11-30  
**Scope:** `app/src/db/migrations/*`, `app/src/db/seeds/*`, `app/src/db/README.md`, `docs/rubric/R2_is402.md`, `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md`, `docs/context/WEBSITE_BRIEF_ARCHIVE.md`, `docs/specs/*.md`, `docs/archive/grading/BUILD_REVIEW_2.md`, and live SQL usage in `app/src/`.

---

## 1. TL;DR & Estimated Score

- **The live PostgreSQL schema is strong, well-normalized, and properly wired to the Express app.** Across 8 migrations (`001`–`008`), Team 4-07 built a 27-table PostgreSQL 16 schema (plus `schema_migrations` managed by `migrate.js`) with 5 views, 5 triggers/functions, parameterized SQL (`$1, $2`) throughout `app/src/`, live DB-backed public metrics (`public_impact_stats`, `public_pillar_stats`, `public_map_pins`) gated on `review_status = 'approved'`, email deduplication, append-only `audit_logs`, consent-withdrawal auto-unpublishing, optimistic locking, and a dedicated `field_entry_conflicts` table.
- **The grade risk is almost entirely in the four missing IS 402 turn-in deliverables (worth 60% of the IS 402 rubric):** there is currently **no Excel 3NF workbook** (`402-02`, 20%), **no separate Surrogate Keys tab** (`402-03`, 10%), **no complete ERD** (`402-04`/`402-05`, 15% — also due **Tue Dec 1, 11:59 PM** for IS 401 FigJam), and **no standalone, tested create+populate `.sql` file** (`402-06`/`402-07`, 15%).
- **Secondary gaps:** 4 brief inquiry fields exist in the DB/API but are omitted from `_inquiry-form.ejs`; `additional_contacts` is missing from the schema; `review_status` uses `returned` instead of `rejected` (defensible client-fit improvement — must be justified explicitly); multi-person photo consent is supported in the schema but restricted to 1 person in the phone UI/API; least-privilege DB roles (`srca_app`, `srca_migrator`) are documented in `README.md` but not yet scripted or verified on RDS.
- **Client-data note:** The brief (`docs/context/WEBSITE_BRIEF_ARCHIVE.md:13`) states *"about 115 employees"*, while the client deck and seed (`app/src/db/seeds/02_demo_data.sql:12,91`) state **`110` local staff**. Flagged here without picking — confirm with SR&C before Thursday freeze. Also note a minor doc mismatch: `app/src/db/README.md:6` says `455` WASH people while `02_demo_data.sql:9,88` seeds `450`.

### Estimated Score Today (Team Rubric in `docs/rubric/R2_is402.md`)

| # | Criterion | Weight | Current Band | Est. Pts | Why |
|---|---|---:|---|---:|---|
| 1 | Data Discovery & Domain Entity Coverage (`402-01`, `402-11`–`402-21`) | 10 | Proficient (80%) | 8.0 | Almost all entities and draft fields modeled; missing `additional_contacts`, `donor_updates` tables, and University Board rubric/milestones. |
| 2 | Excel 3NF Normalization Workbook (`402-02`) | 20 | Missing (0%) | 0.0 | No `.xlsx` file exists in repo. |
| 3 | Separate Surrogate Keys Tab (`402-03`) | 10 | Missing (0%) | 0.0 | No `.xlsx` file exists in repo. |
| 4 | ERD Completeness & Notation (`402-04`, `402-05`) | 15 | Missing (0%) | 0.0 | Only a partial 16-table Mermaid sketch (no columns/types/optionality) in `app/src/db/README.md:114-136`. |
| 5 | PostgreSQL Create & Populate SQL Script (`402-06`, `402-07`) | 15 | Developing (50%) | 7.5 | Migrations (`001`–`008`) and seeds (`01_reference.sql`, `02_demo_data.sql`) exist and pass 22/22 tests (`BUILD_REVIEW_2.md:5`), but no single standalone `.sql` deliverable has been assembled, cleaned, and tested in `psql`. |
| 6 | Live App SQL Integration & Full CRUD (`402-08`, `402-09`) | 15 | Proficient (80%) | 12.0 | Parameterized SQL throughout `app/src/`; live views compute public numbers/map; full CRUD on inquiries/contacts/docs/CMS/users/roles/field entries. Not yet deployed to AWS for Wed vertical slice; 4 inquiry fields missing from form UI. |
| 7 | Data Integrity, Consent, Deduplication & Offline Sync (`402-12`, `402-14`, `402-16`, `402-21`) | 10 | Proficient (80%) | 8.0 | Email dedupe trigger, 5-business-day view, minor/guardian CHECK, withdrawal trigger, UUID idempotency, `field_entry_conflicts` + trigger, append-only `audit_logs`. Gaps: 1-person-per-photo phone UI, story consent dead-end, public upsert overwrites `full_name`. |
| 8 | PostgreSQL Roles, Least Privilege & Schema-Evolution Clarity (`402-10`, `402-22`) | 5 | Developing (50%) | 2.5 | Least-privilege SQL written in `app/src/db/README.md:202-215` and `MIGRATE_DATABASE_URL` supported, but no runnable `.sql` file and not yet verified on RDS. |
| | **TOTAL (Today)** | **100** | | **38.0 / 100** | **Projected score once Spencer completes Excel + ERD + standalone `.sql` + RDS roles: 92–96 / 100.** |

---

## 2. Rubric Item-by-Item Assessment (`402-01` – `402-22`)

Statuses: **Done** · **Partial** · **Missing** · **Policy / Verify**.

| ID | Status | Evidence (`file:line`) | Risk (Points / Pitch) |
|---|---|---|---|
| `402-01` | **Partial** | Core entities, WASH stations, and school-fee receipt tracking modeled across `001`–`008` (`002_programs_field.sql:109-170`, `003_media_consent.sql:17-88`, `005_crm.sql:16-178`). Missing: `additional_contacts`, `donor_updates`/`donor_update_sources`, and University Board rubric/milestones. UNF attribute list not yet in Excel. | **Medium (Points + Pitch):** Missing `additional_contacts` is easy to spot against the brief; WASH/receipt modeling is a major pitch strength. |
| `402-02` | **Missing** | Full repo search found zero `.xlsx`/`.xls` files. Only narrative notes exist in `app/src/db/README.md:158-177`. | **Critical (20% of IS 402):** Single largest unbuilt deliverable. |
| `402-03` | **Missing** | No Excel workbook or Surrogate Keys tab exists in repo. | **Critical (10% of IS 402):** Easy to lose full credit if surrogate keys are mixed into 1NF–3NF tabs instead of a dedicated final tab. |
| `402-04` | **Missing** | Only an incomplete 16-table Mermaid sketch without columns or data types in `app/src/db/README.md:114-136`. | **Critical (7.5% of IS 402 + IS 401 Tue PNG):** Due **Tue Dec 1, 11:59 PM** on FigJam AND Thu Dec 3 for IS 402. |
| `402-05` | **Missing** | Mermaid sketch in `README.md:114-136` omits 11 tables (e.g., `trusted_devices`, `user_sessions`, `audit_logs`, `currency_rates`, `field_entry_conflicts`, `support_types`, `inquiry_support_types`, `team_and_partners`, `accountability_documents`, `email_templates`, `ai_settings`, `ai_call_logs`, `session`) and has no column-level types or verified optionality. | **Critical (7.5% of IS 402 + IS 401 Tue PNG):** Faculty zoom into ERD to check cardinality/optionality on `field_entries`, `consent_records`, and `inquiries`. |
| `402-06` | **Partial** | DDL exists across 8 migrations (`app/src/db/migrations/001_rbac.sql` – `008_conflicts_consent_map_privacy.sql`) with PKs, FKs, `NOT NULL`, `UNIQUE`, `CHECK`, triggers, indexes, and views. Not yet combined into a single standalone `.sql` file. | **High (7.5% of IS 402):** Fast to assemble from migrations, but must be tested clean on a fresh Postgres DB. |
| `402-07` | **Partial** | DML exists in `app/src/db/seeds/01_reference.sql` and `02_demo_data.sql` with realistic SR&C Nov 2026 baseline data (105 WASH / 450 people, 977 kids, 65 widows, 110 staff) and clearly labeled DEMO rows. Not yet merged into the single `.sql` submission; `team_and_partners` has 0 seed rows; legacy cleanup `UPDATE`/`DELETE` blocks (`01_reference.sql:136-159`, `02_demo_data.sql:110-144`) should be stripped from the clean IS 402 script. | **High (7.5% of IS 402):** Faculty will run the single `.sql` script on a blank DB overnight Thursday. |
| `402-08` | **Done** *(local)* | Parameterized `SELECT` queries via `pg` Pool (`app/src/config/db.js:36-38`). Public Home/Pillar/Map read `public_impact_stats`, `public_pillar_stats`, `public_map_pins`, and `publishable_media` (`app/src/services/stats.js:97-238`, `app/src/routes/api/public.js:18-100`), all filtering `WHERE review_status = 'approved'` with `as_of_date`. | **Low (Points):** Not yet verifiable on a live deployed URL (pending AWS deploy). |
| `402-09` | **Partial** | Parameterized `INSERT`/`UPDATE`/`DELETE` across `users`, `user_roles`, `roles`, `role_permissions`, `field_entries`, `field_entry_conflicts`, `media_assets`, `field_entry_photos`, `consent_records`, `contacts`, `inquiries`, `inquiry_pillars`, `inquiry_support_types`, `inquiry_notes`, `cms_sections`, `cms_revisions`, `accountability_documents`, `triage_rules`, `ai_settings`, `ai_call_logs`, `audit_logs` (`app/src/routes/admin/index.js`, `api/field.js`, `api/inquiries.js`, `auth/index.js`). Full CRUD verified in `BUILD_REVIEW_2.md:25` for CRM and `accountability_documents`. **Missing:** live deployed URL + Wed vertical slice DB screenshot (`401` cross-dep); no CRUD routes for `team_and_partners`, `projects_businesses`, `university_*`. | **Medium (Points):** Wed vertical slice DB screenshot is due **Wed Dec 2, 11:59 PM**. |
| `402-10` | **Policy** | Prof. Hilton's verbal rule (`docs/rubric/R2_is402.md:23,114-116`): do NOT redo the Excel/ERD/initial `.sql` once created. Schema changes since initial 001–007 are cleanly isolated in `008_conflicts_consent_map_privacy.sql`. | **Low:** Build Excel/ERD/SQL once from the current `001`–`008` baseline on Tuesday; log any Wed–Thu `009+` deltas in a short Q&A note. |
| `402-11` | **Partial** | All 14 brief inquiry fields have columns/tables in `005_crm.sql:16-101` (`contacts`, `inquiries`, `inquiry_pillars`, `support_types`, `inquiry_support_types`) and are accepted by `app/src/routes/api/inquiries.js:71-171`. **Gap:** `_inquiry-form.ejs:21-112` omits `organization_role`, `country_state`, `newsletter_opt_in`, and `support_types`; `01_reference.sql:173-181` omits `'expertise'` from `support_types`; `consent_to_contact` lacks a dedicated timestamp/CHECK. | **Medium (Points):** Easy for graders to compare the live form and DB against the brief's 14-field table. |
| `402-12` | **Partial** | Email dedupe via `UNIQUE` + `normalize_email()` trigger (`005_crm.sql:18,29-30`); notes (`inquiry_notes`, `:109-118`); owner (`owner_user_id`, `:58`); pipeline statuses (`:56-57`, note `'Partner-Donor'` vs brief `'Partner/Donor'`); 5-business-day overdue view (`business_days_between` + `inquiry_flags`, `:185-203`). **Gap:** No `additional_contacts` table (`BUILD_REVIEW_2.md:56,97`). | **Medium (Points):** Brief explicitly asks for *"notes and additional contacts"* per CRM record. |
| `402-13` | **Partial** | `002_programs_field.sql:109-170` + `003_media_consent.sql:49-88` cover all 11 draft fields (plus `units_count`, `receipt_amount`, `currency_code`, `location_note`). **Gaps:** `review_status` uses `'returned'` instead of `'rejected'` (`002:137`); `project_id` and `latitude`/`longitude` are nullable (good operational design — explain in pitch); phone UI/API only supports 1 person's consent per photo (`app/field-app/js/form.js:400-415`) and omits `'story'` (`api/field.js:57-90`). | **Medium (Points + Pitch):** Explaining `returned` vs `rejected` and GPS fallback wins pitch points; fixing story/multi-person consent closes grading holes. |
| `402-14` | **Done** *(schema)* | `client_submission_id UUID NOT NULL UNIQUE` (`002:111`), `photo_uuid UUID NOT NULL UNIQUE` (`003:51`), `version_number` optimistic locking (`002:144`), `field_entry_conflicts` table + auto-sync-flag trigger (`008:36-79`), `receipt_amount`/`currency_code` (`002:125-126`), `photo_kind = 'receipt'` (`003:55`). Real-device 10-entry airplane-mode test not yet run (`BUILD_REVIEW_2.md:101`). | **Low (DB) / High (Demo):** DB is ready; physical Android airplane test still required before Thu. |
| `402-15` | **Done** | `pillars` (`002:15-26`) and `projects_businesses` (`002:37-61`) store `record_kind` (`project`/`business`), description (`summary`), `start_date`, `sustainability_status`/`notes`, generalized `public_latitude`/`public_longitude`, and link to `field_entries` (which supplies `active_employees` snapshots). Seeded honestly without invented dates (`01_reference.sql:101-130`). | **Low:** Clean and faithful to SR&C facts. |
| `402-16` | **Partial** | `consent_records` (`003:66-93`) enforces `person_name`, `is_minor` + `guardian_name`/`guardian_relationship` CHECK, `permitted_uses` (narrowest default `'internal_only'` in `008:118`), `withdrawn_at` + auto-unpublish trigger (`003:101-119`), and `publishable_media` view (`008:159-180`). **Gaps:** no separate `stories` table (uses `field_entries.entry_type = 'story'`), no UI creates story-level consent (`BUILD_REVIEW_2.md:77`), and phone UI only captures 1 person per photo. | **Medium (Points + Pitch):** Photo withdrawal works end-to-end (tested); story consent is a dead-end until fixed or scoped out. |
| `402-17` | **Done** *(schema)* | `users`, `roles` (with `brief_alias` mapping to `admin`/`editor`/`viewer`/`field`), `permissions`, `role_permissions`, `user_roles`, `user_sessions`, `trusted_devices` (`001_rbac.sql:39-152`). **Security nits:** `totp_secret` stored in plain text with no replay-step column (`001:44`, `BUILD_REVIEW_2.md:34`). | **Low (DB) / Medium (Security):** Schema cleanly models RBAC + MFA. |
| `402-18` | **Done** *(schema)* | `cms_sections` with side-by-side `draft_*` / `published_*` + generated `has_unpublished_changes` (`004_cms.sql:13-53`), `cms_revisions` (`004:61-71`), `team_and_partners` (`004:77-92`), `accountability_documents` (`004:99-116`). **Gap:** `team_and_partners` has no seed rows and no admin CRUD UI yet. | **Low:** Draft→publish + rollback + accountability docs work and are tested. |
| `402-19` | **Partial** | `university_challenges` and `university_applications` exist (`005_crm.sql:143-178`) and 2 demo challenges are seeded (`02_demo_data.sql:231-246`), but **zero app routes** expose them, and `rubric_scores` / `funding_milestones` / `milestone_reports` are omitted. | **Medium (Scope):** Either add a lightweight public/admin view or explicitly justify deferring the University Board (and its milestone tables) in IS 401 & Friday's deck. |
| `402-20` | **Partial** | `triage_rules`, `ai_settings` (singleton `id = 1`, `ai_enabled = FALSE`), `ai_call_logs` (storing `payload_field_names` only, never PII), and AI columns on `inquiries` (`006_ai_and_triage.sql:18-120`), plus `AI_TRIAGE_OVERRIDE` logged in `audit_logs`. 30-inquiry triage test passes (`BUILD_REVIEW_2.md:49`). **Gap:** No `donor_updates` / `donor_update_sources` tables (deferred/off). | **Low (if justified):** Matches Team Decision D8 ("AI ships off, $0 rules always on"); document donor-update deferral clearly. |
| `402-21` | **Done** | Append-only `audit_logs` (`001_rbac.sql:163-189`) protected by `BEFORE UPDATE OR DELETE` and `BEFORE TRUNCATE` triggers; populated by app writes and CSV exports (`BUILD_REVIEW_2.md:25,83`). | **Low:** Strongest security/integrity feature in the schema. |
| `402-22` | **Partial** | Least-privilege `srca_migrator` and `srca_app` role/grant SQL written in `app/src/db/README.md:199-216`; `migrate.js:37` supports `MIGRATE_DATABASE_URL`. **Gap:** Not in a standalone `.sql` file, not yet applied/verified on AWS RDS, and no tested backup restore recorded (`BUILD_REVIEW_2.md:50,102`). | **Medium (5% of IS 402 + 10% of IS 404):** Must be applied on RDS and listed verbatim in IS 404 PDF. |

---

## 3. Field-by-Field Coverage of Brief's Draft Fields

### A. Inquiry Form (`docs/context/WEBSITE_BRIEF_ARCHIVE.md:111-127` — 14 Fields)

| # | Brief Draft Field | Brief Req? | Actual Table & Column (`file:line`) | App Form / API Status | Verdict |
|---|---|---|---|---|---|
| 1 | Inquiry type (`donor`, `funder`, `university`, `business`, `volunteer/mentor`, `other`) | Yes | `inquiries.inquiry_type` (`005_crm.sql:48-49`) — uses `volunteer_mentor` | Form (`_inquiry-form.ejs:53-60`) + API (`api/inquiries.js:77,147`) | **Covered** |
| 2 | Name | Yes | `contacts.full_name` (`005_crm.sql:19`) | Form (`_inquiry-form.ejs:32`) + API (`api/inquiries.js:71,124`) | **Covered** *(bug: public upsert overwrites existing name, `inquiries.js:127`)* |
| 3 | Email | Yes | `contacts.email` (`005_crm.sql:18,27,29-30`) — `UNIQUE` + lowercase trigger | Form (`_inquiry-form.ejs:37`) + API (`api/inquiries.js:72,124`) | **Covered** |
| 4 | Phone | No | `contacts.phone` (`005_crm.sql:20`) | Form (`_inquiry-form.ejs:42`) + API (`api/inquiries.js:135`) | **Covered** |
| 5 | Organization and role | If not individual | `contacts.organization_name` (`005_crm.sql:21`), `contacts.organization_role` (`005_crm.sql:22`) | Form has `organization` (`_inquiry-form.ejs:47`) ONLY; **omits `organization_role`**. API accepts both (`api/inquiries.js:85,135-136`). | **Schema Covered / Form Partial** |
| 6 | Country / state | Yes | `contacts.country_state` (`005_crm.sql:23`, nullable `VARCHAR(100)`) | **Omitted from `_inquiry-form.ejs`**. API accepts it (`api/inquiries.js:86,136`). Not `NOT NULL` in DB. | **Schema Covered / Form Missing** |
| 7 | Pillars of interest | Yes (Multi-select) | `inquiry_pillars(inquiry_id, pillar_id)` (`005_crm.sql:81-85`) + routing `inquiries.pillar_id` (`005_crm.sql:50`) | Form checkboxes (`_inquiry-form.ejs:73-78`) + API (`api/inquiries.js:76,155-161`). Not required on form/API (0 pillars allowed). | **Covered** *(1NF/3NF clean)* |
| 8 | Type of support (`funding`, `student projects`, `mentoring`, `expertise`, `in-kind`) | Yes (Multi-select) | `support_types` + `inquiry_support_types(inquiry_id, support_type_id)` (`005_crm.sql:89-101`) | **Omitted from `_inquiry-form.ejs`**. API accepts `support_types` (`api/inquiries.js:88,164-171`). Seed (`01_reference.sql:173-181`) has 7 keys, **missing `'expertise'`**. | **Schema Covered / Form Missing & Seed Gap** |
| 9 | Giving range | Donors & funders only | `inquiries.giving_range` (`005_crm.sql:51`) | Form (`_inquiry-form.ejs:81-91`, shown when `showGiving`) + API allowlist (`api/inquiries.js:81-82`). | **Covered** *(masked without `crm:view_financials`)* |
| 10 | University and program | Universities only | `contacts.organization_name` (`005_crm.sql:21`) + `inquiries.university_program` (`005_crm.sql:52`) | Form (`_inquiry-form.ejs:46,64-69`) shows `university_program` only when `inquiryType === 'university'` on load (not dynamically on `/contact` dropdown change). API saves it (`api/inquiries.js:148`). | **Schema Covered / Form Partial** |
| 11 | Message | Yes | `inquiries.message` (`005_crm.sql:53`) | Form (`_inquiry-form.ejs:95`) + API (`api/inquiries.js:73,148`) | **Covered** |
| 12 | Newsletter opt-in | No | `contacts.newsletter_opt_in` (`005_crm.sql:24`) | **Omitted from `_inquiry-form.ejs`**. API accepts & OR-merges it (`api/inquiries.js:87,132`). | **Schema Covered / Form Missing** |
| 13 | Consent to be contacted | Yes | `inquiries.consent_to_contact` (`005_crm.sql:54`, `BOOLEAN NOT NULL DEFAULT TRUE`) | Form required checkbox (`_inquiry-form.ejs:105`) + API enforces `consent === true` (`api/inquiries.js:75,91`). **No DB `CHECK (consent_to_contact = TRUE)` or `consent_recorded_at` timestamp.** | **Covered** *(minor DB constraint gap)* |
| 14 | Source page (auto) | Yes (Hidden) | `inquiries.source_page` (`005_crm.sql:55`, `NOT NULL DEFAULT 'get-involved'`) | Form hidden input (`_inquiry-form.ejs:22`) + API (`api/inquiries.js:149`) | **Covered** |

### B. Field Entries (`docs/context/WEBSITE_BRIEF_ARCHIVE.md:129-142` — 11 Fields)

| # | Brief Draft Field | Brief Req? | Actual Table & Column (`file:line`) | App / Schema Notes | Verdict |
|---|---|---|---|---|---|
| 1 | Project or business | Yes | `field_entries.project_id` → `projects_businesses(id)` (`002_programs_field.sql:113,148-149`) | Nullable in DB (allows general entries); API derives `pillar_id` from chosen project (`api/field.js:25-27`). | **Covered** *(nullable by design — document)* |
| 2 | Pillar | Yes | `field_entries.pillar_id` → `pillars(id)` (`002_programs_field.sql:112,148-149`) | Composite FK `(project_id, pillar_id)` → `projects_businesses(id, pillar_id)` prevents update anomalies (`002:57,148-149`). | **Covered** *(explain composite FK for 3NF Q&A)* |
| 3 | Entry type (`visit`, `people served`, `business metrics`, `story`) | Yes | `field_entries.entry_type` (`002_programs_field.sql:114-116`) — adds `wash_station`, `school_fees`, `food_support` | Great alignment with Corey's WASH/education priority. **Gap:** `api/field.js:57-90` omits `'story'` and `'people_served'`. | **Covered (Schema) / Partial (App)** |
| 4 | Date | Yes | `field_entries.entry_date` (`002_programs_field.sql:117`) | Drives `MAX(entry_date) AS as_of_date` in `public_impact_stats` (`002:203`) and `public_pillar_stats` (`002:214`). | **Covered** |
| 5 | Location (GPS) | Yes (auto) | `field_entries.latitude`, `field_entries.longitude`, `location_note` (`002_programs_field.sql:128-130,151`) | Pair CHECK enforced (`:151`). Nullable with `location_note` fallback for tree canopy/indoors — **defensible client-context change**; rounded in `public_map_pins` (`008:138-141`). | **Covered** *(smart privacy + offline fallback)* |
| 6 | Metrics (`people served`, `employees`, `hours`, `monthly revenue`) | Depends on type | `people_served`, `encounter_type`, `active_employees`, `hours_worked`, `monthly_revenue` + `units_count`, `receipt_amount`, `currency_code` (`002_programs_field.sql:119-126,161-169`) | Conditional presence enforced by `field_entries_type_numbers` CHECK (`002:161-169`). `monthly_revenue` kept private; `receipt_amount` + `currency_rates` supports SBD→USD conversion. | **Covered** *(exceeds brief)* |
| 7 | Photos | No | `media_assets` (`003_media_consent.sql:17-39`) + `field_entry_photos` (`003:49-59`) | Normalized 1:M via `field_entry_photos`, supports S3 or DB byte storage, `photo_uuid` idempotency, `photo_kind` (`site`/`receipt`/`person`), WCAG `alt_text` CHECK for public media (`003:38`). | **Covered** *(1NF/3NF clean)* |
| 8 | Consent recorded for each person shown | If photos or story | `consent_records` (`003_media_consent.sql:66-93`; default narrowed in `008:118`; view updated in `008:159-180`) | Schema supports 1:M per-person consent per photo/entry, guardian fields for minors, and auto-unpublish trigger on withdrawal (`003:101-119`). **App gaps:** phone captures only 1 person per photo (`field-app/js/form.js:400-415`) and nothing creates story-only consent (`BUILD_REVIEW_2.md:77`). | **Schema Covered / App Partial** |
| 9 | Note | No | `field_entries.notes` (`002_programs_field.sql:131`) | Nullable `TEXT`, kept private. | **Covered** |
| 10 | Recorded by | Yes (auto) | `field_entries.recorded_by` → `users(id)` (`002_programs_field.sql:133`) | `NOT NULL`, `ON DELETE RESTRICT`, paired with `recorded_at` (`:134`). | **Covered** |
| 11 | Review status (`pending`, `approved`, `rejected`) | Yes | `field_entries.review_status` (`002_programs_field.sql:137`) — CHECK allows `'pending'`, `'approved'`, **`'returned'`** | **Naming/behavior change vs brief:** uses `'returned'` (with mandatory `reviewer_note`, `:156-157`) instead of `'rejected'` so field staff can fix and resubmit. Justify explicitly or add `'rejected'`. | **Changed vs Brief** *(justify or add `'rejected'`)* |

---

## 4. Schema & SQL Problems (with `file:line`)

1. **Missing `additional_contacts` table (Medium — Rubric `402-12` / Brief §Admin Site > Lite CRM):** `app/src/db/migrations/005_crm.sql:16-28` stores one `contacts` row per email, with no child table for additional contacts on a partner/donor organization (`docs/context/WEBSITE_BRIEF_ARCHIVE.md:59`). Adding `contact_additional_people` (or normalizing `organizations` → `contacts`) closes this cleanly in migration `009`.
2. **`review_status` uses `'returned'` instead of `'rejected'` (Medium — Rubric `402-13`):** `app/src/db/migrations/002_programs_field.sql:137` restricts `review_status` to `('pending', 'approved', 'returned')`, whereas `docs/context/WEBSITE_BRIEF_ARCHIVE.md:142` specifies `pending, approved, rejected`. Operationally, `'returned'` is better for Solomon Islands field staff who need to fix a typo rather than lose an entry. **Action:** either keep `'returned'` and explicitly justify the change as a problem-first improvement in the presentation/handoff, OR add `'rejected'` to the CHECK constraint in `009` for hard-discarding invalid entries.
3. **`field_entries.pillar_id` transitive dependency (Low in runtime, High in IS 402 Q&A):** `app/src/db/migrations/002_programs_field.sql:112-113,148-149` stores both `project_id` and `pillar_id`. The composite FK `(project_id, pillar_id) → projects_businesses(id, pillar_id)` prevents update anomalies, which is a great engineering choice, **but** Prof. Hilton will spot `entry → project → pillar` in 3NF grading. In the Excel 3NF tab, either drop `pillar_id` from `field_entries` (pure 3NF) or annotate the controlled exception + composite FK explicitly.
4. **Redundant `inquiries.pillar_id` vs `inquiry_pillars` with no consistency constraint (Low):** `app/src/db/migrations/005_crm.sql:50,81-85`. `inquiries.pillar_id` is the primary routing pillar, while `inquiry_pillars` stores all ticked pillars, with nothing enforcing that `inquiries.pillar_id` appears in `inquiry_pillars`. Document as `primary_pillar_id` (routing) in the ERD/workbook.
5. **Four brief inquiry fields missing from form UI + missing `'expertise'` support type (Medium — Rubric `402-11`):** `005_crm.sql:22-24,89-101` and `app/src/routes/api/inquiries.js:85-88` support `organization_role`, `country_state`, `newsletter_opt_in`, and `support_types`, but `app/src/views/public/_inquiry-form.ejs:21-112` renders none of them, and `app/src/db/seeds/01_reference.sql:173-181` omits `'expertise'` from `support_types`. Also `inquiries.consent_to_contact` (`005_crm.sql:54`) defaults to `TRUE` without a `CHECK (consent_to_contact = TRUE)` or `consent_recorded_at` column.
6. **Multi-person photo consent & story consent gaps between schema and app (Medium — Rubric `402-16`):** `consent_records` (`003_media_consent.sql:66-88`) and `publishable_media` (`008_conflicts_consent_map_privacy.sql:159-180`) properly support multiple people per photo and story-level consent, **but** `app/field-app/js/form.js:400-415` and `app/src/services/photos.js:121-154` only accept one person per photo, and `app/src/routes/api/field.js:57-90` omits `'story'` so no story can ever get consent or go public (`BUILD_REVIEW_2.md:77`).
7. **Unwired / unseeded tables (`university_challenges`, `university_applications`, `team_and_partners`) (Medium):** `005_crm.sql:143-178` creates the university board tables and `02_demo_data.sql:231-246` seeds 2 challenges, but no app route reads or writes them (and brief rubric/milestone tables are omitted). `team_and_partners` (`004_cms.sql:77-92`) has zero seed rows and no admin CRUD routes.
8. **Standalone `.sql` script hygiene & minor schema nits (Low–Medium):**
   - `01_reference.sql:136-159` and `02_demo_data.sql:110-144` include legacy-database cleanup `UPDATE`/`DELETE` statements that look messy in a graded IS 402 script.
   - `008_conflicts_consent_map_privacy.sql:37` uses `BIGSERIAL` while `001`–`007` use `GENERATED BY DEFAULT AS IDENTITY`.
   - `002_programs_field.sql:48-49` lacks a `CHECK ((public_latitude IS NULL) = (public_longitude IS NULL))` pair constraint on `projects_businesses`.
   - `005_crm.sql:97-101` lacks an index on `inquiry_support_types(support_type_id)`.
   - `001_rbac.sql:44` stores `totp_secret` in plain text without a `totp_last_used_step` column for replay blocking (`BUILD_REVIEW_2.md:34`).
   - `app/src/db/README.md:6` says `455` WASH people (seed has `450`), and `README.md:225` says next migration is `008` (already exists; next is `009`).
   - Least-privilege role SQL (`app/src/db/README.md:202-215`) is not yet in a runnable `.sql` file or applied to RDS.

---

## 5. Concrete Plan for Spencer: Workbook, ERD & Standalone `.sql` Script

Remember Prof. Hilton's verbal rule (`402-10`): **build these once cleanly from the current `001`–`008` schema on Tuesday; do NOT redo them if `009+` adds small tweaks Wed–Thu** (just keep a 5-line schema-delta note for Friday Q&A).

### Deliverable 1: Excel 3NF Normalization Workbook (`IS402_Team4-07_Normalization.xlsx`)
- **Tool:** Microsoft Excel (or Google Sheets exported to `.xlsx` and verified in Excel so tab layout and borders don't break).
- **Exact Tab Order (5 tabs — matches Prof. Hilton's class flow & `402-02` / `402-03`):**
  1. **`UNF` (Unnormalized Form):** List SR&C's raw operational forms/screens as flat attribute groups with repeating groups clearly highlighted in brackets/color:
     - *Inquiry Form* (all 14 brief fields, with `{Pillars of Interest}`, `{Support Types}` repeating)
     - *Field Entry Form* (all 11 brief fields + WASH/receipt fields, with `{Photos}`, `{Consents: Person, Minor?, Guardian}` repeating)
     - *CRM / Staff / CMS / University Board* raw attributes (contacts, notes, roles, `{Permissions}`, pages, `{Revisions}`, challenges, `{Applications}`).
  2. **`1NF` (First Normal Form — Atomic Values, No Repeating Groups):**
     - Split repeating groups into separate tables using **natural composite keys** (NO surrogate `_id` columns yet!):
       - `inquiries` → `inquiry_pillars`, `inquiry_support_types`
       - `field_entries` → `field_entry_photos`, `consent_records`
       - `users` / `roles` → `user_roles`, `role_permissions`
       - `cms_sections` → `cms_revisions`, `field_entries` → `field_entry_conflicts`, `university_challenges` → `university_applications`
     - Annotate every split in a `1NF Notes` column.
  3. **`2NF` (Second Normal Form — No Partial Dependencies):**
     - Verify every composite-key junction table (`user_roles`, `role_permissions`, `inquiry_pillars`, `inquiry_support_types`) holds only attributes dependent on the **whole** composite key (e.g., `assigned_at`, `assigned_by` on `user_roles`).
     - Move any attribute depending on only part of a composite key (e.g., `pillar_name`, `support_label`, `permission_description`, `role_description`) into its own parent table (`pillars`, `support_types`, `permissions`, `roles`).
  4. **`3NF` (Third Normal Form — No Transitive Dependencies):**
     - Pull out transitive dependencies using natural keys:
       - `inquiry → email → (full_name, phone, organization_name, organization_role, country_state, newsletter_opt_in)` ⇒ separate **`contacts`** table.
       - `field_entry → project_slug → (pillar_slug, record_kind, province_or_area, summary, sustainability_status)` ⇒ separate **`projects_businesses`** table (and note the controlled composite-FK exception if `pillar` is kept for general entries).
       - `field_entry → currency_code → (usd_per_unit, as_of_date)` ⇒ separate **`currency_rates`** table.
       - `field_entry_photo → s3_key → (alt_text, mime_type, file_size_bytes, is_public)` ⇒ separate **`media_assets`** table.
       - `inquiries` → `triage_rules`, `email_templates`, `inquiry_notes`; plus `audit_logs`, `user_sessions`, `trusted_devices`, `ai_settings`, `ai_call_logs`, `team_and_partners`, `accountability_documents`.
     - Add a short `3NF Verification` callout on the tab explaining why zero transitive dependencies remain.
  5. **`Surrogate Keys` (Dedicated Final Tab — `402-03`):**
     - Copy the 3NF tables and **now** add `id` (`INTEGER GENERATED BY DEFAULT AS IDENTITY` / `BIGINT` for `audit_logs` & `ai_call_logs`) as `PK` to every entity table, keeping natural keys (`email`, `slug`, `permission_key`, `client_submission_id`, `photo_uuid`, `template_key`) marked `UQ`.
     - Replace every natural-key FK in child/junction tables with `<table_singular>_id` (`FK`), matching `001`–`008` 1-to-1.
     - Color-code `PK` (gold/blue), `FK` (green), and `UQ` (gray) and include a legend.

### Deliverable 2: Entity-Relationship Diagram (ERD) — Due Tue Dec 1 (IS 401 FigJam) & Thu Dec 3 (IS 402)
- **Recommended Tool:** **dbdiagram.io** (write DBML directly from `001`–`008`, auto-renders crisp Crow's Foot notation with types, PK/FK/UQ, and exports high-res PNG/PDF) **OR Lucidchart** (import PostgreSQL DDL via *ERD Import → PostgreSQL* directly from `srca_init.sql`, then arrange into 5 clean color-coded domains).
- **Layout (5 visual clusters so it's readable when zoomed in):**
  1. *Auth, RBAC & Audit (001, 007):* `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_sessions`, `trusted_devices`, `audit_logs`, `session`
  2. *Programs, Field & Conflicts (002, 008):* `pillars`, `projects_businesses`, `currency_rates`, `field_entries`, `field_entry_conflicts`
  3. *Media & Consent (003):* `media_assets`, `field_entry_photos`, `consent_records`
  4. *Website CMS (004):* `cms_sections`, `cms_revisions`, `team_and_partners`, `accountability_documents`
  5. *Lite CRM, Triage, AI & University Board (005, 006):* `contacts`, `inquiries`, `inquiry_pillars`, `support_types`, `inquiry_support_types`, `inquiry_notes`, `email_templates`, `triage_rules`, `ai_settings`, `ai_call_logs`, `university_challenges`, `university_applications`
- **Checklist before exporting PNG/PDF:**
  - Every table has all columns + exact PostgreSQL data types (`INTEGER`, `BIGINT`, `VARCHAR(n)`, `TEXT`, `NUMERIC(p,s)`, `BOOLEAN`, `DATE`, `TIMESTAMPTZ`, `UUID`, `JSONB`).
  - Every FK line shows Crow's Foot **cardinality** (`1:1`, `1:M`) and **optionality** (`o|` optional vs `||` mandatory — e.g., `field_entries.project_id` is `0..1`, `inquiries.contact_id` is `1..1`, `consent_records.media_id` and `field_entry_id` are both `0..1`).
  - Export **high-res PNG (2x)** for Tuesday's IS 401 FigJam board AND **PDF + PNG** for IS 402 submission.

### Deliverable 3: Single PostgreSQL Create + Populate Script (`srca_init.sql`)
- **Tool:** `psql` (PostgreSQL 16) + text editor.
- **How to generate cleanly from migrations + seeds (15 minutes):**
  1. Concatenate `001`–`008` + `01_reference.sql` + `02_demo_data.sql` into `srca_init.sql` (as noted in `app/src/db/README.md:40-43`), wrapped in a clear header comment listing PostgreSQL 16 dialect and contents.
  2. **Clean up 3 small things in `srca_init.sql` only** (without editing already-applied migration files):
     - Remove the legacy-DB cleanup `UPDATE`/`DELETE` blocks from `01_reference.sql:136-159` and `02_demo_data.sql:110-144` so the seed reads cleanly.
     - Keep `CREATE OR REPLACE VIEW` definitions in `008` (or fold `008`'s view/default updates cleanly into the final view definitions) so Prof. Hilton doesn't see duplicate `CREATE VIEW` blocks.
     - Add a commented-out section at the bottom with the least-privilege `CREATE ROLE` / `GRANT` / `REVOKE` statements from `app/src/db/README.md:202-215` (so the script runs cleanly on any grader's local DB without needing superuser role creation, while still proving least-privilege design).
  3. **Verify on a fresh throwaway DB:**
     ```bash
     dropdb --if-exists srca_is402_check && createdb srca_is402_check
     psql -v ON_ERROR_STOP=1 -d srca_is402_check -f srca_init.sql
     psql -d srca_is402_check -c "SELECT * FROM public_impact_stats; SELECT * FROM inquiry_flags;"
     dropdb srca_is402_check
     ```
  4. Verify zero warnings/errors, confirm `public_impact_stats` returns `105 / 450 / 977 / 65 / 110`, and also include `srca_init.sql` inside the IS 403 code zip.

---

## 6. Top 8 Actions (Ranked by Points + Persuasion per Hour)

1. **Build the 5-tab Excel 3NF workbook (`UNF` → `1NF` → `2NF` → `3NF` → `Surrogate Keys`) — *Spencer, Tue***  
   *Impact:* **+30 pts** (`402-02` + `402-03`). Highest ROI task in IS 402; keep surrogate keys strictly off tabs 1–4.
2. **Generate and export the full Crow's Foot ERD (all 27 tables, PostgreSQL types, cardinality, optionality) — *Spencer, Tue before 11:59 PM***  
   *Impact:* **+15 pts** (`402-04` + `402-05`) **+ IS 401 Tuesday FigJam PNG**. Use dbdiagram.io or Lucidchart DDL import from `001`–`008` so it takes ~1 hour instead of drawing by hand.
3. **Assemble, clean, and `psql`-test the single `srca_init.sql` create+populate script — *Spencer, Tue/Wed***  
   *Impact:* **+7.5 pts** (`402-06` + `402-07`). Strip legacy seed-cleanup `UPDATE`/`DELETE` blocks and verify `psql -v ON_ERROR_STOP=1` on a fresh Postgres 16 database.
4. **Confirm IS 402 portal upload slots in `#intex` Slack — *Spencer/Parker, Tue morning***  
   *Impact:* Prevents a silent 0 on ERD or `.sql` (`R2_is402.md:111-113`). Verify whether ERD and `srca_init.sql` upload to separate portal slots, get embedded/zipped, or go in IS 403 zip too.
5. **Apply least-privilege DB roles (`srca_migrator`, `srca_app`) on RDS + save runnable `roles_grants.sql` + run 1 documented backup restore — *Spencer/Parker, Tue/Wed***  
   *Impact:* **+2.5 pts IS 402 (`402-22`) + IS 404 roles/grants & backup criteria.** Copy the exact verified grants into the IS 404 PDF.
6. **Wire the 4 missing brief inquiry fields into `_inquiry-form.ejs` + add `'expertise'` to `support_types` (and fix `full_name` overwrite) — *Liam/James, Wed***  
   *Impact:* Closes `402-11` / `CL-B12` end-to-end (schema and API already support `organization_role`, `country_state`, `newsletter_opt_in`, and `support_types`!).
7. **Add migration `009` for `additional_contacts` (and decide on `'rejected'` vs `'returned'` + `team_and_partners` seed) — *Spencer, Wed***  
   *Impact:* Closes `402-12` (`additional_contacts`) and `402-18` (seeded leadership/partners). If keeping `'returned'` instead of `'rejected'` and deferring University Board milestones, document both scope/design improvements explicitly in IS 401 & Friday's deck.
8. **Deploy the app to AWS Beanstalk + RDS and capture the Wednesday vertical-slice DB persistence screenshot — *Spencer/Parker, Tue/Wed***  
   *Impact:* Unlocks full credit on `402-08`/`402-09` (live URL) and IS 401 Wednesday vertical slice, and lets the team run the 10-entry airplane-mode test against real RDS before Thursday noon freeze.
