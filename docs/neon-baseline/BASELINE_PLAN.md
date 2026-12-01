# SR&C Baseline Architecture Plan (Neon Independent Review)

**TL;DR**
- Build one thin, hardened Node.js + Express + PostgreSQL + EJS vertical spine first (auth/MFA/RBAC + 3NF schema + idempotent offline field sync + S3 presigned photos + live approved-only stats + Beanstalk deploy), and defer full CMS editing, AI drafting, and University Board until the spine passes live on HTTPS.
- Enforce strict 3NF and security at the database boundary: split multi-select arrays into junction tables, derive `pillar_id` through `projects_businesses` (no transitive dependency), store exact GPS and donor financials privately, and make `audit_logs` append-only for the `srca_app` DB role.
- Keep `/field` isolated from `/admin` in routes, assets, and CSP (< 200 KB shell, zero web fonts, user-scoped IndexedDB outbox, two-stage metadata-then-photo sync) so the 10-entry airplane-mode test is rock-solid on cheap Android phones.

---

## 1. What "Baseline" Includes vs. What Waits Until Later

The baseline is the shared foundation every feature plugs into. Nobody builds UI screens until these contracts, tables, guards, and deploy pipes exist.

### Included in Baseline (Freeze by Wed 10 AM)
- **App shell (`src/app.js`, `server.js`)**: Express 5 (or 4.x), EJS layouts split cleanly between `public`, `admin`, and `field-login`, `app.set('trust proxy', 1)`, `/health` endpoint (checks Postgres `SELECT 1`), centralized error handler, structured JSON logger.
- **Config & AWS wiring (`src/config/`)**: Fail-fast env loader supporting local `.env` and AWS Secrets Manager (cached at boot), `pg` connection pool using least-privilege `srca_app`, S3 client (`ap-southeast-2`), SES client, and Bedrock client stub (gated off).
- **Database foundation (`src/db/`)**: One merged 3NF migration set (`001`–`006`), advisory-locked `migrate.js` runner (runs on Beanstalk postdeploy using `srca_migrator`), separate manual-only `seed.js` reproducing the Nov 2026 numbers and grader logins, plus `007_roles_grants.sql` for least-privilege Postgres roles.
- **Auth, MFA, and RBAC (`src/middleware/`, `src/routes/auth/`)**: Dual entry points (`/login` and `/field/login`) posting to `POST /api/auth/login`, Postgres-backed sessions (`connect-pg-simple`), TOTP MFA (`otplib`, never SMS) with revocable 30-day trusted devices, 8 atomic permission keys, 7 system roles (James's 6 + **Viewer**), `fieldOnlyGuard`, and `auditLog()` helper.
- **Security baseline**: `helmet` with separate CSP for `/field` vs. public/admin, session-backed CSRF tokens, route-specific rate limiters, strict parameterized SQL (`$1, $2`), and escaped EJS output (`<%= %>`).
- **Core API contracts (`src/routes/api/`)**:
  - `/api/field/reference-data`, `/api/field/entries`, `/api/field/entries/:id`, `/api/field/entries/:id/photos/presign`, `/api/field/entries/:id/photos/complete`
  - `/media/:mediaId` (consent-checked photo route returning short-lived presigned S3 GET or `410 Gone` when withdrawn)
  - `/api/public/stats` and `/api/public/map` (approved entries only, with as-of dates)
  - `/api/inquiries` (case-insensitive email dedupe, honeypot + rate limit, rules-based triage, optional Bedrock behind an off-by-default flag)
- **Field PWA shell (`field-app/`)**: Static manifest, Service Worker app-shell cache, user-scoped IndexedDB outbox (`db.js`), canvas JPEG compression + EXIF strip (`photos.js`), and resumable sync loop (`sync.js`).
- **Test & deploy baseline**: `node --test` smoke/security suite, Beanstalk `.ebextensions/` (HTTPS redirect, Node config) and `.platform/hooks/postdeploy/01_migrate.sh`.

### Waits Until Later (Built on Top of Baseline, or Deferred)
| Feature | When | Reason |
|---|---|---|
| Public pillar pages, Businesses page, Impact Map UI, brand polish | Wed AM–PM | Plugs straight into `/api/public/stats` and `/api/public/map` once contracts lock. |
| Admin Review Queue UI, Conflict Resolution UI, Consent Withdrawal UI | Wed AM–PM | Needs baseline auth, schema, and `/api/field/*` first. |
| Lite CRM full CRUD UI, 5-day overdue badge, admin CSV export | Wed PM | Needs `contacts`/`inquiries` tables and `crm:view_financials` guard first. |
| Thin CMS (edit + draft/publish + revision rollback) | Wed PM – Thu AM | Baseline includes `cms_sections`/`cms_revisions` tables; UI waits until spine passes. |
| Bedrock AI switch (triage suggestions, PII scrubber, monthly cap) | Wed night – Thu AM | Ships **OFF**. Rules triage works on Day 1 with zero AWS Bedrock dependency. |
| AI-worded reply drafts & donor updates | Stretch only | $0 templates and SQL donor fact sheet cover core need; cut first if behind. |
| University Project Board rubric/milestones, real SES production send (if DNS/sandbox blocks), native apps, online payments | Phase 2 (explicit scope cut) | Documented in IS 401 Matrix if cut; DB tables exist in schema for extensibility. |

---

## 2. Build Order (Tue–Thu) with Demo-able Checkpoints

| Step | Window | Owner(s) | What Ships | Demo-able Checkpoint |
|---|---|---|---|---|
| **1. Scaffold & Local DB** | Tue 9:00 – 12:00 | Parker (app), Spencer (schema) | Express app, `/health`, `001`–`006` migrations, `seed.js`, `.env.example`, brand CSS tokens. | All 4 teammates run `npm run db:migrate && npm run db:seed && npm run dev`; `GET /health` returns `{ ok: true, db: "up" }`. |
| **2. AWS Hello-World + HTTPS** | Tue 12:00 – 23:59 | Parker (Spencer shadows) | VPC `10.20.0.0/16` (2 AZs, no NAT), private RDS, Secrets Manager, S3 bucket, Beanstalk, ACM cert, HTTP→HTTPS redirect, first PR merged to `main`. | `curl -I http://srca.life` returns `301` to `https://srca.life`; `GET https://srca.life/health` confirms live RDS read/write; `01_migrate.sh` applied `001`–`006`. |
| **3. Auth, RBAC, MFA & Security** | Wed 08:00 – 10:00 | Parker | `/login`, `/field/login`, Postgres sessions, 7 system roles + 8 permissions, `fieldOnlyGuard`, CSRF, rate limits, TOTP MFA (or MFA right after 2 PM if tight). | On live HTTPS site: `Viewer` gets `403` on `POST /admin/*` and CSV export; `Field Worker` at `/login` gets `302` to `/field` and `403` on `/admin`. |
| **4. The Spine (End-to-End)** | Wed 10:00 – 14:00 | James (field), Spencer (review + stats), Liam (home + map) | Online field entry -> `pending` in `/admin/review` -> editor approves -> Home stats + as-of date + Map pin update + `audit_logs` row written. | Submit 1 WASH entry from a phone, confirm Home still shows `105`, approve it in `/admin/review`, refresh Home and see `106` + updated `As of` date + new map pin. |
| **5. Offline Outbox, Photos & CRM** | Wed 14:00 – 22:00 | James (PWA + S3 photos), Spencer (CRM + consent), Liam (public pages) | IndexedDB outbox, canvas compress + EXIF strip, S3 presigned upload, `/media/:id` consent check + withdrawal, CRM dedupe + 5-day flag + rules triage, user test. | Withdraw consent on a live photo and watch its direct `/media/:id` URL immediately return `410 Gone`; submit 2 inquiries with same email (mixed case) and see 1 contact. |
| **6. Conflicts, AI Switch & User-Test Fixes** | Thu 08:00 – 12:00 | All (freeze at 12:00) | 409 side-by-side conflict UI, 5 user-test fixes, Bedrock AI switch (ships OFF) + PII scrubber, RDS snapshot restore test, CloudFormation VPC template. | 10-entry airplane-mode test on real Android passes (10/10, 0 dupes); 30-inquiry triage script runs and outputs rules vs. AI accuracy table. |
| **7. Hostile Pass & Submission** | Thu 15:00 – 21:00 | Whole team | Run full security/QA checklist on live `https://srca.life`, fix blockers before 18:00, rebuild `.sql` on throwaway DB, export IS 401–404 deliverables, record backup video. | Every item in §7 passes live; clean ZIP (no `node_modules`/`.env`) boots from README; RDS live with verified backup restore. |

---

## 3. Merged Database Schema (3NF) & Nov 2026 Seed Data

### 3.1 Migration Set (`src/db/migrations/`)

One unified schema replaces the duplicated SQL in the RBAC and Field specs. All monetary conversions to USD use a single documented rate table (no hardcoded FX math in SQL).

1. **`001_rbac.sql`**
   - `users(user_id PK, email UNIQUE, password_hash, full_name, totp_secret, mfa_enabled, is_active, created_at, updated_at)`
   - `roles(role_id PK, role_name UNIQUE, description, is_system_role, created_at)`
   - `permissions(permission_id PK, permission_key UNIQUE, category, label, description)`
   - `role_permissions(role_id FK, permission_id FK, PK(role_id, permission_id))`
   - `user_roles(user_id FK, role_id FK, assigned_at, PK(user_id, role_id))`
   - `trusted_devices(device_id PK, user_id FK, token_hash UNIQUE, user_agent, expires_at, revoked_at, created_at)` — supports revocable, expiring "MFA once per new phone" for all staff.
   - `user_sessions(sid PK, sess JSONB, expire TIMESTAMPTZ)` — multi-AZ `connect-pg-simple` store.
   - `audit_logs(log_id BIGSERIAL PK, actor_user_id FK NULL, action_type, target_table, target_id, metadata_json JSONB, created_at)` — append-only.
2. **`002_programs_field.sql`**
   - `provinces(province_id PK, code UNIQUE, name UNIQUE, center_lat, center_lng, display_order)` — 9 Solomon Islands provinces + Honiara (10 rows).
   - `pillars(pillar_id PK, slug UNIQUE, name, icon_key, short_description, display_order)` — 3 pillars: `education`, `basic-human-needs`, `job-creation`.
   - `currency_rates(currency_code CHAR(3) PK, rate_to_usd NUMERIC(10,6), effective_date DATE, source_note)` — e.g., `USD = 1.0`, `SBD = 0.119048` (~8.4 SBD/USD, marked as assumption to verify).
   - `projects_businesses(project_business_id PK, pillar_id FK, province_id FK, record_kind CHECK('project','business'), name, summary, start_date, sustainability_status, sustainability_notes, is_active, is_public, display_order, created_at, updated_at)`
   - `field_entries(entry_id PK, client_submission_id UUID UNIQUE, project_business_id FK, entry_type CHECK('wash_station','school_fee','food_support','business_metrics','visit','people_served','story'), entry_date DATE, gps_lat NUMERIC(9,6), gps_lng NUMERIC(9,6), location_note, people_served INT, encounter_type CHECK('service_encounter','unique_individuals'), wash_stations_built INT, students_supported INT, widows_supported INT, active_employees INT, hours_worked NUMERIC(8,2), receipt_amount NUMERIC(12,2), monthly_revenue NUMERIC(12,2), currency_code CHAR(3) FK REFERENCES currency_rates, note, recorded_by FK users, recorded_at, sync_status CHECK('synced','conflict'), review_status CHECK('pending','approved','returned','rejected'), reviewed_by FK users, reviewed_at, reviewer_note, is_public BOOLEAN, version_number INT DEFAULT 1, created_at, updated_at)`
   - `field_entry_conflicts(conflict_id PK, entry_id FK, submitted_by FK users, client_version_number INT, server_version_number INT, client_payload JSONB, server_payload JSONB, resolved_by FK users, resolved_at, resolution CHECK('kept_client','kept_server','merged'))` — preserves both versions durably so neither device nor admin ever loses an edit.
3. **`003_media_consent.sql`**
   - `media_assets(media_id PK, s3_key UNIQUE, alt_text, file_size_bytes, mime_type, uploaded_by FK users, is_public BOOLEAN DEFAULT FALSE, created_at)` — note: **no permanent `public_url` column**; private S3 bucket served only through consent-checked `/media/:mediaId`.
   - `field_entry_photos(photo_id PK, photo_uuid UUID UNIQUE, entry_id FK, media_id FK, photo_kind CHECK('general','wash_completion','school_receipt'), caption, created_at)`
   - `consent_records(consent_id PK, field_entry_id FK NULL, media_id FK NULL, person_name, is_minor BOOLEAN, guardian_confirmed BOOLEAN, guardian_name, guardian_relationship, permitted_uses, recorded_by FK users, recorded_at, withdrawn_at, withdrawn_by FK users)` with `CHECK (is_minor = FALSE OR (guardian_confirmed = TRUE AND guardian_name IS NOT NULL AND guardian_relationship IS NOT NULL))`.
4. **`004_cms.sql`**
   - `cms_sections`, `cms_revisions`, `team_and_partners`, `accountability_documents` (matching James's RBAC spec, referencing `media_assets`).
5. **`005_crm.sql`**
   - `contacts(contact_id PK, email, full_name, phone, organization_name, organization_role, country_state, newsletter_opt_in, created_at, updated_at)` + `CREATE UNIQUE INDEX uq_contacts_email_lower ON contacts (LOWER(email));`
   - `additional_contacts(additional_contact_id PK, contact_id FK, full_name, role_title, email, phone, created_at)` — covers R2 `402-12` and R3 `CL-C05`.
   - `support_types(support_type_id PK, slug UNIQUE, label)` — 5 rows (`funding`, `student_projects`, `mentoring`, `expertise`, `in_kind`).
   - `inquiries(inquiry_id PK, contact_id FK, inquiry_type CHECK(...), giving_range, university_program, message, consent_to_contact BOOLEAN CHECK(consent_to_contact = TRUE), consented_at TIMESTAMPTZ, source_page, status CHECK('New','Contacted','In Conversation','Partner/Donor','Closed'), assigned_owner_id FK users, triage_source CHECK('rules','ai'), triage_json JSONB, is_spam_suspected BOOLEAN, auto_reply_sent_at, last_human_response_at, created_at, updated_at)`
   - `inquiry_pillars(inquiry_id FK, pillar_id FK, PK)`
   - `inquiry_support_types(inquiry_id FK, support_type_id FK, PK)`
   - `inquiry_notes(note_id PK, inquiry_id FK, author_user_id FK, note_body, created_at)`
   - `triage_routing_rules(rule_id PK, inquiry_type, pillar_id FK NULL, default_owner_id FK users, priority INT)` — admin-editable rules routing.
   - `reply_templates(template_id PK, inquiry_type UNIQUE, subject, body_template, updated_by FK users, updated_at)`
   - `university_challenges`, `university_applications` (ready in schema; UI scoped to Phase 2 unless ahead).
6. **`006_ai_logs.sql`**
   - `app_settings(setting_key PK, setting_value JSONB, updated_by FK users, updated_at)` — seeded with `ai_enabled: false`, `ai_monthly_cap: 500`.
   - `ai_usage_logs(ai_log_id BIGSERIAL PK, workflow_type, reference_id, provider_model, prompt_tokens, completion_tokens, latency_ms, status, created_at)`
   - `ai_triage_overrides(override_id BIGSERIAL PK, inquiry_id FK, field_changed, suggested_source CHECK('rules','ai'), suggested_value, human_value, overridden_by FK users, created_at)`
   - `donor_updates(update_id PK, title, period_start, period_end, body_markdown, generated_by_ai BOOLEAN, status CHECK('draft','published'), created_by FK users, approved_by FK users, approved_at, created_at)` + `donor_update_sources(update_id FK, entry_id FK, PK)`.

### 3.2 3NF Reasoning (Defensible in IS 402 Grading & Q&A)
- **1NF (no repeating groups or arrays):** `inquiry_pillars`, `inquiry_support_types`, `field_entry_photos`, `consent_records`, and `additional_contacts` split every multi-select and repeating attachment out of parent rows. Unlike James's draft (`support_types TEXT[]`), we use a real junction table so IS 402 1NF checks pass cleanly.
- **2NF (no partial dependencies):** Every associative table (`role_permissions`, `user_roles`, `inquiry_pillars`, `inquiry_support_types`, `donor_update_sources`) has only composite key columns (or key-dependent timestamps like `assigned_at`). All entity tables use single-column surrogate PKs on the Surrogate Keys tab.
- **3NF (no transitive dependencies):**
  - `field_entries` does **not** store `pillar_id` or `province_id`; both derive through `project_business_id -> projects_businesses`.
  - `inquiries` does **not** repeat submitter `full_name`, `email`, or `organization_name`; those live on deduplicated `contacts`.
  - `field_entries` stores `currency_code` (FK to `currency_rates`) rather than duplicating the exchange rate on every row.
  - `projects_businesses` references `provinces(province_id)` rather than repeating free-text province names and map centroids.
- **Privacy & Integrity by Construction:** `gps_lat`, `gps_lng`, `monthly_revenue`, `giving_range`, and `consent_records` are never selected by public queries. Public map pins use `provinces.center_lat/lng` (or `ROUND(gps_lat, 2)` ~1.1 km jitter if an entry is marked public) so exact family homes are never exposed.

### 3.3 Seed Data Reproducing the Nov 2026 Baseline
All headline numbers come strictly from `WHERE review_status = 'approved'` rows in `field_entries` (see [seed_stats.sql](/Users/parkermorris/Documents/Personal/INTEX/docs/neon-baseline/sketch/seed_stats.sql)):

| Public Stat | Nov 2026 Target | How Seeded in `field_entries` (`review_status = 'approved'`, `entry_date = '2026-11-30'`) | SQL Aggregation Rule |
|---|---|---|---|
| **WASH Stations Built** | **105** | Approved `wash_station` entries across Honiara, Guadalcanal, and Malaita totaling `105` stations and `450` `people_served` (`unique_individuals`) | `SUM(wash_stations_built)` |
| **People Served by WASH** | **450+** | Same approved WASH entries (`450` individuals; UI adds `+` on baseline or shows exact live total once > 450) | `SUM(people_served)` where `entry_type = 'wash_station'` |
| **Children in School** | **977** | Approved `school_fee` baseline entries totaling `977` students (`students_supported`) | `SUM(students_supported)` |
| **Local Staff Employed** | **110** | Approved `business_metrics` snapshot entries for SR&C Honiara operations & construction crews (`active_employees` summing to `110`) | Sum of **latest approved snapshot per `project_business_id`** (`DISTINCT ON`), never summing across months |
| **Widows & Single Mothers Supported** | **65** | Approved `food_support` baseline entry with `widows_supported = 65` | `SUM(widows_supported)` |

*Client-fact honesty:* The 3 business pilots from Slide 7 (Café/Shave Ice, Farming & Gardens, HER Project in Makira) are seeded as `is_public = TRUE`, `sustainability_status = 'Pilot / Planning'` with `0` employees and no invented revenue until real field entries are approved. If the exact province split of the 105 WASH stations or 977 students is unknown, the seed places them under a clearly labeled "Honiara & Provincial Baseline (Nov 2026)" note and flags `[VERIFY province split with SR&C]`.

---

## 4. Auth, Session, MFA & RBAC Middleware Design

### 4.1 Login & Session Flow
1. **Two UI forms, one auth controller:** `/login` (desktop admin layout) and `/field/login` (ultra-light < 30 KB layout) both submit to `POST /api/auth/login`.
2. **Password verification:** `bcrypt.compare` (cost 12). Reject inactive users (`is_active = FALSE`) with generic `"Invalid email or password"`.
3. **Session fixation defense:** Call `req.session.regenerate()` immediately after password check. Store only `{ userId, mfaVerified, previewRoleId }` in PostgreSQL (`user_sessions` via `connect-pg-simple`), so sessions survive multi-AZ load balancing and restarts.
4. **MFA + Revocable Trusted Device (TOTP only, never SMS):**
   - If the user has no `totp_secret` yet (`mfa_enabled = FALSE`), redirect to `/mfa/setup` (renders QR + manual base32 secret; user verifies one 6-digit code via `otplib` to activate).
   - If `mfa_enabled = TRUE`, check cookie `srca.device`: hash its token with SHA-256 and look up `trusted_devices WHERE token_hash = $1 AND user_id = $2 AND revoked_at IS NULL AND expires_at > NOW()`.
   - Valid trusted device -> set `req.session.mfaVerified = true`. Otherwise redirect to `/mfa/verify`. Checking "Trust this device for 30 days" issues a new random 32-byte token, saves its hash in `trusted_devices`, and sets `srca.device` (`HttpOnly`, `Secure`, `SameSite=Lax`, 30 days).
   - Admins with `roles:manage` can click **Revoke Devices / Reset MFA** (sets `revoked_at = NOW()` and optionally clears `totp_secret` + writes `audit_logs`).
5. **Session lifetimes:** Desktop admin sessions expire after 12 hours; field sessions expire after 14 days (extended on activity) so Samuel isn't logged out during multi-day rural trips. If expired offline, the PWA never wipes IndexedDB—it pauses on `401` and requires the **same `user_id`** to sign back in before flushing.

### 4.2 Seven System Roles & Eight Permission Keys

| Role (`is_system_role = TRUE`) | Brief Equivalent | `field:submit_own` | `field:review_all` | `cms:edit` | `cms:publish` | `consent:manage` | `crm:view_general` | `crm:view_financials` | `roles:manage` | Allowed `/admin`? |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Master / Super Admin** | `admin` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Yes |
| **Role & User Admin** | — | | | | | | | | ✓ | Yes |
| **Website & Content Admin** | `editor` | | | ✓ | ✓ | ✓ | ✓ | | | Yes |
| **Field Publisher** | — | ✓ | ✓ | ✓ | ✓ | ✓ | | | | Yes |
| **Field Reviewer** | — | ✓ | ✓ | | | | | | | Yes |
| **Viewer** *(added)* | `viewer` | | | | | | ✓ | | | Yes (read-only) |
| **Field Worker** | `field` | ✓ | | | | | | | | **No (`302`/`403`)** |

*Why **Viewer** has only `crm:view_general` (and zero write keys):* It can enter `/admin` to view the dashboard, approved/pending field read views, and general CRM records with `giving_range` masked, while **every** `POST`/`PUT`/`PATCH`/`DELETE` route and `/admin/crm/export.csv` checks a specific write or `crm:view_financials` permission and returns `403 Forbidden`.

### 4.3 Middleware Pipeline Order
```text
request
  -> session (connect-pg-simple)
  -> attachUser        // loads active user + effective permissions[] onto req.user (supports read-only Preview-as-Role)
  -> requireAuth       // HTML: 302 /login (or /field/login for /field/*); API: 401 JSON
  -> requireMfa        // HTML: 302 /mfa/verify or /mfa/setup; API: 403 { error: 'mfa_required' }
  -> blockFieldOnlyFromAdmin // if permissions == ['field:submit_own']: HTML 302 /field, API 403
  -> requirePermission('...') // 403 if missing key (or if Preview-as-Role is active on any non-GET method)
```
- **Contract for teammates:** `req.user` is always `{ id, email, name, roles, permissions, isFieldOnly, isPreviewing }`. Permissions are reloaded from Postgres per request (fast indexed join) so role edits or deactivation take effect on the very next request without stale session caches.

---

## 5. API Contracts

All JSON endpoints use `Content-Type: application/json`, return `{ error, code, details? }` on failure, and require `X-CSRF-Token` on authenticated state-changing calls (`POST`/`PUT`/`PATCH`/`DELETE`).

### 5.1 Field App API (`/api/field/*`)

#### `GET /api/field/reference-data`
Requires `field:submit_own`. Cached into IndexedDB on login/sync.
```json
{
  "csrfToken": "a8f3...",
  "user": { "id": 14, "name": "Samuel Ini" },
  "pillars": [
    { "id": 1, "slug": "education", "name": "Education", "icon_key": "book-open" },
    { "id": 2, "slug": "basic-human-needs", "name": "Clean Water & Shelter", "icon_key": "droplet" },
    { "id": 3, "slug": "job-creation", "name": "Job Creation", "icon_key": "briefcase" }
  ],
  "provinces": [
    { "id": 1, "code": "HN", "name": "Honiara", "center_lat": -9.4333, "center_lng": 159.9500 }
  ],
  "projectsBusinesses": [
    { "id": 2, "pillar_id": 2, "province_id": 3, "record_kind": "project", "name": "Malaita WASH Stations" }
  ],
  "currencies": [
    { "code": "SBD", "rate_to_usd": 0.119048, "effective_date": "2026-11-30" },
    { "code": "USD", "rate_to_usd": 1.0, "effective_date": "2026-11-30" }
  ],
  "syncedAt": "2026-12-02T04:15:00Z"
}
```

#### `GET /api/field/entries`
Requires `field:submit_own`. Strictly filtered to `WHERE recorded_by = req.user.id` unless caller also has `field:review_all` and passes `?scope=all`.
```json
{
  "entries": [
    {
      "entry_id": 412,
      "client_submission_id": "7e1c1a90-2b8a-4e20-b6f2-9f41c0d11234",
      "project_business_id": 2,
      "entry_type": "wash_station",
      "entry_date": "2026-12-02",
      "wash_stations_built": 1,
      "people_served": 6,
      "encounter_type": "unique_individuals",
      "note": "Tank and tap installed at family home.",
      "review_status": "pending",
      "reviewer_note": null,
      "version_number": 1,
      "photos": [{ "photo_uuid": "9c21...", "media_id": 88, "photo_kind": "wash_completion" }]
    }
  ]
}
```

#### `POST /api/field/entries` (Idempotent Create)
Requires `field:submit_own`.
- **Request:**
```json
{
  "client_submission_id": "7e1c1a90-2b8a-4e20-b6f2-9f41c0d11234",
  "project_business_id": 2,
  "entry_type": "wash_station",
  "entry_date": "2026-12-02",
  "gps_lat": -9.431204,
  "gps_lng": 159.955110,
  "location_note": "West Honiara ridge",
  "wash_stations_built": 1,
  "people_served": 6,
  "encounter_type": "unique_individuals",
  "students_supported": null,
  "widows_supported": null,
  "active_employees": null,
  "hours_worked": null,
  "receipt_amount": null,
  "monthly_revenue": null,
  "currency_code": "SBD",
  "note": "Completed water tank, toilet, shower, sink.",
  "recorded_at": "2026-12-02T03:40:00Z",
  "consents": [
    {
      "person_name": "Grace Toma",
      "is_minor": false,
      "guardian_confirmed": false,
      "guardian_name": null,
      "guardian_relationship": null,
      "permitted_uses": "website_and_donor_reports"
    }
  ]
}
```
- **Response (`201 Created` on first insert, `200 OK` on duplicate `client_submission_id` by the same user):**
```json
{
  "entry_id": 412,
  "client_submission_id": "7e1c1a90-2b8a-4e20-b6f2-9f41c0d11234",
  "version_number": 1,
  "review_status": "pending",
  "deduplicated": false
}
```
- If another user somehow collides on `client_submission_id`, return `403`.

#### `PUT /api/field/entries/:id` (Optimistic-Lock Edit -> `409` on Conflict)
Requires `field:submit_own` (own entry while `review_status IN ('pending','returned')`) or `field:review_all`.
- **Request:** includes `"version_number": 1` plus updated fields (and optional `"force_resolve": "kept_client"` after user picks in conflict UI).
- **Success (`200 OK`):** returns updated entry with `version_number: 2`.
- **Conflict (`409 Conflict`):** server writes a row to `field_entry_conflicts`, sets `sync_status = 'conflict'`, and returns both versions:
```json
{
  "error": "Version conflict detected",
  "code": "VERSION_CONFLICT",
  "conflict_id": 19,
  "serverVersion": {
    "entry_id": 412,
    "version_number": 2,
    "people_served": 8,
    "note": "Updated by reviewer after phone call.",
    "updated_at": "2026-12-02T05:00:00Z"
  },
  "clientVersion": {
    "version_number": 1,
    "people_served": 6,
    "note": "Completed water tank, toilet, shower, sink."
  }
}
```

#### `POST /api/field/entries/:id/photos/presign` & `POST /api/field/entries/:id/photos/complete`
Two-stage S3 upload so photos never pass through Express RAM and can resume one-by-one.
- **Presign Request:** `{ "photo_uuid": "9c21...", "mime_type": "image/jpeg", "file_size_bytes": 164200, "photo_kind": "wash_completion" }`
  - Rejects `> 500 KB` or non-JPEG/WebP/PNG (`400`).
  - If `photo_uuid` already exists for this entry, returns `{ "alreadyUploaded": true, "media_id": 88 }` (`200`) so retries skip re-uploading!
- **Presign Response (`200`):**
```json
{
  "alreadyUploaded": false,
  "uploadUrl": "https://srca-media-ap-southeast-2.s3.ap-southeast-2.amazonaws.com/field/412/9c21.jpg?...",
  "s3Key": "field/412/9c21.jpg",
  "expiresInSeconds": 300
}
```
- **Complete Request** (called after client `PUT`s compressed EXIF-stripped bytes to `uploadUrl`):
```json
{
  "photo_uuid": "9c21...",
  "s3_key": "field/412/9c21.jpg",
  "alt_text": "Completed WASH station water tank and sink in West Honiara",
  "caption": "Finished installation",
  "photo_kind": "wash_completion",
  "file_size_bytes": 164200,
  "mime_type": "image/jpeg",
  "consents": [
    { "person_name": "Grace Toma", "is_minor": false, "guardian_confirmed": false }
  ]
}
```
- **Complete Response (`201` or `200` if idempotent replay):** `{ "photo_id": 51, "media_id": 88, "deduplicated": false }`.
  - Server runs `HeadObject` on S3 to verify the object exists and size matches before inserting `media_assets` + `field_entry_photos` + `consent_records`.

### 5.2 Public Impact APIs

#### `GET /api/public/stats`
Public, unauthenticated. Queries **only** `review_status = 'approved'`. Sets `Cache-Control: public, max-age=60`.
```json
{
  "generated_at": "2026-12-02T06:00:00Z",
  "currency": "USD",
  "metrics": {
    "wash_stations": { "value": 105, "as_of": "2026-11-30" },
    "wash_people_served": { "value": 450, "display": "450+", "as_of": "2026-11-30" },
    "children_in_school": { "value": 977, "as_of": "2026-11-30" },
    "local_staff": { "value": 110, "as_of": "2026-11-30" },
    "widows_supported": { "value": 65, "as_of": "2026-11-30" }
  },
  "overall_as_of": "2026-11-30"
}
```

#### `GET /api/public/map`
Public, unauthenticated. Returns only `projects_businesses` with `is_public = TRUE` and at least one approved entry (or active public pilot). Uses province centroids or 2-decimal rounded coordinates (~1.1 km) — **never exact beneficiary GPS**. Includes `photo_url: "/media/<id>"` **only** when `media_assets.is_public = TRUE` AND a non-withdrawn `consent_records` row exists.
```json
{
  "as_of": "2026-11-30",
  "pins": [
    {
      "id": 2,
      "record_kind": "project",
      "name": "Malaita WASH Stations",
      "pillar_slug": "basic-human-needs",
      "pillar_name": "Clean Water & Shelter",
      "province": "Malaita Province",
      "lat": -8.99,
      "lng": 160.91,
      "summary": "Household rainwater tanks, toilets, showers, and sinks.",
      "approved_entries_count": 35,
      "latest_entry_date": "2026-11-30",
      "photo_url": "/media/88",
      "photo_alt": "Completed WASH station water tank and sink"
    }
  ]
}
```

### 5.3 Public Inquiries API

#### `POST /api/inquiries`
Public, rate-limited (5 req / 15 min per IP), CSRF-protected (token rendered in `/contact` EJS form), honeypot-checked (`website_url` hidden field must be empty).
- **Request:**
```json
{
  "inquiry_type": "donor",
  "full_name": "Sela Monlux",
  "email": "Sela.Monlux@Example.org",
  "phone": "+1-801-555-0199",
  "organization_name": "",
  "organization_role": "",
  "country_state": "United States - Utah",
  "pillar_slugs": ["basic-human-needs", "education"],
  "support_type_slugs": ["funding"],
  "giving_range": "$1,000-$5,000",
  "university_program": "",
  "message": "I would like to fund a WASH station in Malaita.",
  "newsletter_opt_in": true,
  "consent_to_contact": true,
  "source_page": "/get-involved",
  "website_url": ""
}
```
- **Server behavior:**
  1. Rejects missing required/conditional fields (`400`), unchecked `consent_to_contact` (`400`), or filled honeypot (`202` silent drop or flag spam so bots don't learn).
  2. Upserts `contacts` on `LOWER(email)` (`ON CONFLICT (LOWER(email)) DO UPDATE ...`).
  3. Inserts `inquiries`, `inquiry_pillars`, and `inquiry_support_types` in one SQL transaction.
  4. Runs deterministic **rules triage** (`triageRules.js`) immediately using form fields + `triage_routing_rules` table -> sets `triage_source = 'rules'`, `assigned_owner_id`, `is_spam_suspected`.
  5. If `app_settings.ai_enabled === true` (ships `false`), asynchronously invokes Bedrock with scrubbed safe-list fields under a 3 s timeout and monthly cap; failures leave rules untouched.
  6. Triggers non-AI acknowledgment email via SES (or logs cleanly if SES is in sandbox mode), setting `auto_reply_sent_at` without touching `last_human_response_at`.
- **Response (`201 Created`):**
```json
{
  "ok": true,
  "inquiry_id": 73,
  "reference": "SRC-00073",
  "message": "Thank you. Our team has received your inquiry and will reply within 5 business days."
}
```

---

## 6. Error Handling, Logging & Security Baseline

- **Content Security Policy (CSP via `helmet`):**
  - **Public & Admin routes:** `default-src 'self'`; `script-src 'self' https://unpkg.com` (for Leaflet if CDN, or `'self'` only if Leaflet is vendored in `public/js/`); `style-src 'self' https://fonts.googleapis.com https://unpkg.com`; `font-src 'self' https://fonts.gstatic.com`; `img-src 'self' data: https://*.tile.openstreetmap.org https://*.s3.ap-southeast-2.amazonaws.com`; `object-src 'none'`; `frame-ancestors 'none'`.
  - **Field PWA (`/field`, `/field/login`):** Stricter CSP: `default-src 'self'`; `script-src 'self'`; `style-src 'self'`; `font-src 'none'` (system fonts only); `connect-src 'self' https://*.s3.ap-southeast-2.amazonaws.com` (for direct presigned PUT); `img-src 'self' blob: data:`.
- **CSRF Protection:** Synchronizer token stored in `req.session.csrfToken` (32 random bytes, verified with `crypto.timingSafeEqual`). EJS forms include `<input type="hidden" name="_csrf" value="<%= csrfToken %>">`; fetch calls send `X-CSRF-Token`. On reconnect, the field PWA refreshes its token via `GET /api/field/reference-data` before flushing the outbox.
- **Rate Limits (`express-rate-limit`):**
  - `POST /api/auth/login`: 10 / 15 min per IP.
  - `POST /api/auth/mfa`: 5 / 15 min per session/IP.
  - `POST /api/inquiries`: 5 / 15 min per IP (returns `429`).
  - `/api/field/*`: 120 / 15 min per authenticated user (high enough for 10-entry + 20-photo reconnect bursts without false 429s).
- **Cookie Flags:** `httpOnly: true`, `secure: process.env.NODE_ENV === 'production'`, `sameSite: 'lax'`, `path: '/'`, custom name `srca.sid`. Requires `app.set('trust proxy', 1)` behind the Beanstalk ALB.
- **SQL Injection & XSS Defense:** 100% parameterized `pg` queries (`$1, $2`). Zero string interpolation for values or `ORDER BY` (whitelist sort columns via a `Map`). All EJS templates use `<%= %>` auto-escaping; never `<%- %>` on user input.
- **Consent-Checked Photo Serving (`/media/:mediaId`):** S3 bucket blocks all public access (`BlockPublicAcls`, `BlockPublicPolicy`). `/media/:mediaId` queries Postgres to confirm the photo's entry is `approved`, `media_assets.is_public = TRUE`, and every linked `consent_records.withdrawn_at IS NULL`. If valid, it redirects (`302`) to a **60-second** S3 presigned GET URL with `Cache-Control: no-store, private` (and the Service Worker explicitly excludes `/media/*` from caching). Withdrawing consent kills the URL immediately.
- **Centralized Error Handling:** Async route wrapper forwards errors to one final `(err, req, res, next)` middleware. Maps Postgres invalid syntax (`22P02` — e.g., `/admin/inquiries/abc`) to `400`, unique violations (`23505`) to `409`, CSRF mismatch to `403`, and everything else to a generic `500` page/JSON with a `requestId` and **zero stack traces** in production.
- **Structured Logging:** JSON lines to `stdout` (captured by Elastic Beanstalk -> CloudWatch) containing `timestamp`, `level`, `requestId`, `method`, `path`, `status`, `durationMs`, `userId`. Explicitly redacts `password`, `totp`, `cookie`, `email`, `phone`, and `person_name`.

---

## 7. Testing Baseline

### 7.1 What to Test First (Automated `npm test` via `node --test` + `supertest`)
Run against a local test database on every PR before pushing:
1. **RBAC & Auth Matrix (highest grading ROI):**
   - Logged-out `GET /admin` -> `302 /login`; logged-out `POST /api/field/entries` -> `401`.
   - `Viewer` hitting `POST /admin/review/:id/approve`, `DELETE /admin/crm/:id`, and `GET /admin/crm/export.csv` -> `403`.
   - `Field Worker` hitting `GET /admin` -> `302 /field` (HTML) or `403` (API); `GET /api/field/entries` returns only own rows.
2. **Data Integrity & Live Stats:**
   - Creating a `pending` field entry does **not** change `GET /api/public/stats`.
   - Approving it increments the exact stat and updates `as_of`.
   - Posting the same `client_submission_id` twice returns `201` then `200` with 1 DB row.
   - Updating with stale `version_number` returns `409` with both `serverVersion` and `clientVersion` and writes `field_entry_conflicts`.
3. **Consent & Privacy:**
   - Minor consent without `guardian_confirmed = true` + `guardian_name` + `guardian_relationship` fails (`400` + DB `CHECK`).
   - Withdrawing consent makes `GET /media/:mediaId` immediately return `410 Gone` and removes the photo from `GET /api/public/map`.
4. **CRM & Security:**
   - Submitting `Sela@Test.org` and `sela@test.org` creates 1 `contacts` row and 2 `inquiries` rows.
   - Junk IDs (`' OR 1=1 --`, `notanumber`) return `400`/`404`, never `500`.
   - `piiScrubber` strips emails, phone numbers, and beneficiary names with 0 leaks.

### 7.2 How to Run the 10-Entry Airplane-Mode Test (Acceptance Gate)
Run first on Wed night (text-only optional), then final pass with photos Thu morning on a real Android phone (plus Chrome DevTools Offline + Slow 3G fallback):
1. **Cold load budget check:** Open Chrome DevTools (Network tab, *Disable cache*, throttle *Slow 3G*). Load `/field/login` and `/field`. Save screenshot confirming transfer `< 1 MB` (target `< 300 KB`) and readable controls `< 5 s`.
2. **Online prep:** Sign in as `Field Worker` (Samuel) over HTTPS -> complete TOTP MFA once -> verify reference dropdowns populate and Service Worker is `activated`.
3. **Go offline:** Enable **Airplane Mode** on the phone.
4. **Capture 10 distinct entries:** Record 10 entries across WASH stations, school-fee receipts, and business metrics, attaching compressed photos (verified `< 300 KB` each, EXIF GPS stripped) and consent (including at least 1 minor with guardian consent).
5. **Force-close durability check:** Swipe the PWA closed while still in Airplane Mode. Reopen from the home-screen icon. Verify all 10 entries and thumbnails show `Saved on phone`.
6. **Interrupted sync & reconnect:** Turn Airplane Mode off. While syncing, toggle Airplane Mode back on after 3 entries upload, then turn it off again to verify idempotency and resumable photo uploads.
7. **Verify in Admin:** Open `/admin/review` on desktop. Confirm **exact count = 10 pending entries**, all photos visible with consent details, **0 lost, 0 duplicates**. Save screenshots/video for IS 403 & Friday demo backup.

### 7.3 How to Run the 30-Inquiry Triage Test
1. **Fixture file (`tests/fixtures/triage_30_inquiries.json`):** 30 realistic hand-labeled inquiries (6 donors, 5 funders, 5 universities, 5 businesses, 4 volunteers/mentors, 2 general/other, 3 spam examples including fake email/phone text inside `message` to test PII scrubbing).
2. **Command:** `npm run test:triage` (runs `tests/evaluate_triage.js`).
   - Mode 1 (default, `$0`): runs deterministic `triageRules.js` on all 30 inquiries.
   - Mode 2 (`--with-ai`, when Bedrock is enabled on staging): runs scrubbed payloads through Bedrock with 3 s timeout and compares side-by-side against rules.
3. **Printed & saved report (`docs/TRIAGE_BENCHMARK_REPORT.md`):**
   - Accuracy `%` for `inquiry_type`, `pillar`, `likely_value`, and `suggested_owner` (rules vs. AI).
   - Spam precision & recall `%`.
   - Fallback trigger count (`unavailable` / timeout).
   - Hard assertion: **0 emails, 0 phone numbers, 0 names** found in any serialized outbound AI payload.

---

## 8. Deploy & Migrate-on-Deploy on Elastic Beanstalk

### 8.1 AWS Topology (`ap-southeast-2`, Sydney)
- **Custom VPC:** `10.20.0.0/16` (does not overlap `10.10.0.0/16`), 2 AZs (`ap-southeast-2a`, `ap-southeast-2b`).
- **Public subnets (2 AZs):** Application Load Balancer (ports 80 -> 301 redirect to 443 with ACM cert) + Elastic Beanstalk EC2 instances (min 1, max 2) with public IPs and route to IGW. **No NAT Gateway** (saves ~$32+/mo USD) while EC2 still reaches Secrets Manager, S3, SES, and Bedrock over TLS.
- **Private subnets (2 AZs):** RDS PostgreSQL (`PubliclyAccessible = false`), security group allows TCP `5432` **only** from the Beanstalk EC2 security group.
- **EC2 security group:** Allows app port (`8080`) **only** from the ALB security group; zero public SSH (`0.0.0.0/0` port 22 blocked).
- **Least-privilege IAM & Secrets:**
  - Two Secrets Manager secrets: `srca/prod/db-app` (`srca_app` user: DML only, append-only `audit_logs`) and `srca/prod/db-migrator` (`srca_migrator` user: DDL for migrations).
  - Beanstalk environment properties store secret **ARNs/names** (`DB_SECRET_ARN`, `DB_MIGRATOR_SECRET_ARN`, `S3_MEDIA_BUCKET`, `AWS_REGION=ap-southeast-2`) — **never plaintext passwords**, so the Beanstalk Saved Configuration pasted into the IS 404 PDF has zero leaked secrets.
  - EC2 instance profile grants `secretsmanager:GetSecretValue` scoped to those exact secret ARNs, `s3:PutObject`/`GetObject`/`HeadObject` on `srca-media-*/*`, `ses:SendEmail`, and `bedrock:InvokeModel` on the single chosen model ARN.

### 8.2 Safe Migrate-on-Deploy Hook
- **File:** `.platform/hooks/postdeploy/01_migrate.sh` (Amazon Linux 2023 Node.js platform).
- **How it avoids multi-AZ races and data wipes:**
  1. `src/db/migrate.js` connects using `DB_MIGRATOR_SECRET_ARN` (never `srca_app`).
  2. Acquires `SELECT pg_advisory_lock(840701)` so if 2 EC2 instances deploy simultaneously, the second waits cleanly and sees all migrations already applied.
  3. Checks `schema_migrations(filename PK, checksum, applied_at)` and runs only unapplied `.sql` files in lexical order, each inside a transaction.
  4. **Never runs `seed.js` on deploy.** Seeding is an explicit one-time manual command (`npm run db:seed`) so deploys can never overwrite demo or production data.
- **`.ebextensions/`:**
  - `01_alb_https.config`: configures ALB port 443 listener (ACM cert), port 80 -> 443 `301` redirect, health check path `/health`, and `NODE_ENV=production`.

---

## 9. Top 5 Risks & How to Cut Them Down

| # | Risk | Impact | Concrete Mitigation |
|---|---|---|---|
| **1** | **Instant consent withdrawal vs. S3 presigned URLs & browser caching** | Faculty withdraw consent during Thu overnight probing, hit the direct photo URL, and still see the photo. | Keep S3 bucket 100% private. Serve photos **only** through `/media/:mediaId` which checks `approved` + `withdrawn_at IS NULL` on every hit, sets `Cache-Control: no-store`, redirects to a **60-second** presigned GET URL, and excludes `/media/*` from the Service Worker cache. (Note: if the team picks Postgres `BYTEA` in D2 instead, the same `/media/:mediaId` route works identically—just swap S3 redirect for streaming bytes.) |
| **2** | **Offline session expiry or shared-phone user switch loses or misattributes entries** | Samuel's session expires on a 3-day trip, or another worker signs into the same phone and uploads Samuel's queued entries under the wrong name. | Tag every IndexedDB outbox record with `owner_user_id`. On `401`, pause sync without deleting records and show an inline re-login banner. When online again, sync **only** records where `record.owner_user_id === currentUser.id`; prompt to switch user if another user's unsynced entries remain. |
| **3** | **CSRF token goes stale while offline** | First sync POST after airplane mode fails with `403 Invalid CSRF token`, stalling the 10-entry demo. | Always run `GET /api/field/reference-data` (which returns a fresh `csrfToken` tied to the live session) as Step 0 of every outbox sync cycle before sending any `POST`/`PUT`. |
| **4** | **Tuesday night AWS/DNS/Secrets chain slips** | No live HTTPS app by Tue 11:59 PM blocks Wed's spine and IS 401 vertical-slice proof. | Request ACM cert and confirm `is404.net` vs. `srca.life` DNS at Tue 9:00 AM; deploy a 30-line `/health` app before building features; have Spencer shadow Tuesday's deploy so Parker isn't a single point of failure. |
| **5** | **IS 402 3NF & overnight faculty security traps** | Points lost on `TEXT[]` array columns, `entry -> project -> pillar` transitive dependency, hardcoded stats, or `500` crash on junk URLs. | Use junction tables (`inquiry_support_types`), derive pillar from `projects_businesses`, compute all stats live from approved rows, validate every `:id` param as positive integer, and run the automated RBAC/SQLi test suite before Thursday's 3 PM hostile pass. |
