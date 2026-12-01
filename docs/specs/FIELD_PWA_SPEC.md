# SRCA Field Staff PWA & Low-Bandwidth Portal Specification

- **Client:** Solomon Rise & Care Association (SRCA) — Solomon Islands Operations
- **Scope:** Lightweight In-Country Sign-In (`/field/login`) & Offline-First Field Staff Progressive Web App (`/field`)
- **Target Hardware & Network:** Low-cost Android phones (Chrome/Android WebView), intermittent/absent cellular data outside Honiara, high prepaid data costs
- **Hard Performance Ceilings:** Every screen/page used in the Solomon Islands **must stay strictly < 1 MB** on first load and render readable main content **within 5 seconds on throttled slow 3G**

---

## 1. Dual Entry-Point & Low-Bandwidth Architecture

### 1.1 Separate Low-Bandwidth Sign-In (`/field/login`) vs. US Desktop Portal (`/login`)
- **Architectural Decision:** Maintain two completely isolated front-end entry points backed by the same PostgreSQL authentication database:
  1. `/field/login` -> `/field`: Ultra-lightweight, zero-bloat bundle tailored for Solomon Islands field workers and local low-bandwidth users.
  2. `/login` -> `/admin` & US Public Site: Full desktop experience for US admins, donors, and institutions (which may exceed 1 MB).
- **Cross-Routing Safety:** If a field worker accidentally logs in via `/login`, redirect them (`HTTP 302`) to `/field` without loading admin assets. If a US admin logs in via `/field/login`, route them to `/field` (with an optional lightweight text link to `/admin`).
- **Reasoning:** Isolating the `/field` route tree guarantees that heavy admin JavaScript frameworks, rich-text editors, charting libraries, and hero images are never downloaded over expensive Solomon Islands mobile data.

### 1.2 Strict < 1 MB & 5-Second Slow-3G Budget Rules
- **Bundle & Asset Ceiling:** Total transferred bytes on cold first load for `/field/login` and `/field` must remain **< 1 MB** (target **< 250 KB** for HTML/CSS/JS combined, leaving headroom for cached reference data).
- **Zero Heavy Dependencies:**
  - Use vanilla HTML/CSS/JS or a tiny reactive runtime (e.g., Preact/Alpine/server-rendered HTML + Service Worker). Do **not** bundle heavy UI kits, icon font packs, or video players.
  - Use system fonts (`system-ui, -apple-system, Roboto, sans-serif`)—zero custom web font downloads in `/field`.
  - Inline critical CSS and a small SVG icon sprite (< 10 KB) directly into the HTML shell.
- **No Video or Large Downloads:** No feature accessible to in-country users may depend on video, interactive map tiles on load, or large PDF downloads.

---

## 2. Offline-First Progressive Web App (PWA) Architecture

### 2.1 Installability & App Shell Caching
- **PWA Manifest & Service Worker:** Provide `manifest.json` (with SRCA compact icon, `display: "standalone"`, `start_url: "/field"`) so staff can tap **"Add to Home Screen"** on Android.
- **Cache-First App Shell:** On initial online sign-in, the Service Worker caches `/field`, `/field/login`, CSS/JS assets, and active dropdown reference data (`projects`, `businesses`, `pillars`) into Cache Storage and `IndexedDB`.
- **Honest Platform Boundaries:** Because Android browsers restrict background execution when an app is force-closed, pair automatic `online` event listeners and Background Sync API (where supported) with an explicit **"Sync Now"** button and automatic sync-on-app-open.

### 2.2 Authentication & Offline Session Handling
- **Offline-Compatible MFA:** Use TOTP authenticator app codes (or trusted device tokens)—never SMS OTPs, which fail without cellular reception outside Honiara.
- **Preserve Unsynced Work on Session Expiry:** If a field worker's `HttpOnly` session cookie expires while they are offline with unsynced entries:
  - **Never wipe `IndexedDB` or force a destructive page reload while offline.**
  - When connectivity returns and an API sync request receives `HTTP 401 Unauthorized`, pause uploads, show an inline banner (*"Session expired — sign in to sync your saved entries"*), and automatically resume uploading queued records once re-authenticated.
- **Shared-Device Sign-Out Guard:** Phones are often shared among field teams. Before executing **Sign Out**, check `IndexedDB` for unsynced records; if any exist, display a prominent warning (*"You have X unsynced entries on this phone. Logging out without syncing may delay or lose your records."*) requiring explicit confirmation.

---

## 3. Data Capture & Dynamic Field Forms (`/field/new`)

### 3.1 Single-Column Outdoor-Readable Mobile UI
- **Ergonomics:** Single-column layout, **18px** minimum body font size, high contrast (`#1E293B` text on `#FAF9F6` warm off-white surface; `#0F4C5C` deep teal headers), and **>= 48px** touch targets on all buttons, checkboxes, and inputs for outdoor sunlight usability.
- **Auto-Captured Metadata:** Automatically attach `recorded_by` (authenticated `user_id`), `recorded_at` (device ISO timestamp), and `client_submission_id` (client-generated UUIDv4 for server-side deduplication).

### 3.2 Dynamic Form Fields by Entry Type
Show only the inputs relevant to the selected **Entry Type** so forms stay fast and uncluttered:
1. **Common Fields (All Entries):**
   - **Project or Business** (Dropdown populated from cached `projects_businesses`; automatically derives `pillar` to prevent conflicting inputs).
   - **Entry Type** (`visit`, `people_served`, `business_metrics`, `story`).
   - **Date** (Defaults to today; editable for backdated offline entries).
   - **Location (GPS + Fallback):** Attempt `navigator.geolocation.getCurrentPosition()`. If denied, timed out, or unavailable indoors/under tree canopy, allow selecting the **Project Site** or typing a **Manual Location Note** so saving is never blocked.
   - **Short Note** (Optional/Required text area depending on entry type).
2. **Conditional Metric Fields:**
   - *People Served:* `people_served` (integer) + `encounter_type` (`service_encounter` vs. `unique_individuals` to prevent double-counting).
   - *Business Metrics:* `active_employees` (integer snapshot), `hours_worked` (numeric), `monthly_revenue` (numeric + currency).
   - *Project Visit / Story:* Detailed narrative note + photo attachment.

### 3.3 Client-Side Photo Compression & Consent Capture
- **On-Device Compression (Before Saving):** Use an HTML5 `<canvas>` worker on the Android phone to resize uploaded/camera photos to max **1280px** on the longest edge and compress to **JPEG ~70–75% quality** (targeting **150–300 KB** per photo) *before* writing to `IndexedDB`.
  - **Reasoning:** Prevents 8–12 MB Android camera files from exhausting browser storage quotas or burning through prepaid mobile data during upload.
- **Mandatory Consent Gate for Photos & Stories:** Whenever a photo is attached or `Entry Type = story`, require inline consent fields before saving:
  - `consent_given` (Checkbox — required)
  - `person_name` (Full name of person photographed/quoted — required)
  - `is_minor` (Checkbox: *"Does this photo or story include anyone under 18?"*)
  - If `is_minor = true`, require `guardian_name` and `guardian_relationship` (e.g., Parent, Legal Guardian).
  - *Note:* If consent cannot be obtained, staff can still save numeric metrics (people served, employee counts) without attaching the photo.

---

## 4. Sync Queue, Resumable Uploads & Conflict Resolution

### 4.1 Explicit Entry & Photo Status Badges
Every saved entry in the worker's **"My Entries"** list (`/field`) displays clear, plain-language status badges separating local sync state from admin review state:
- **Local Sync States:**
  - `Saved on phone` (Stored in `IndexedDB` while offline)
  - `Waiting to sync` (Online detected, queued)
  - `Syncing` (Shows entry metadata status + separate photo upload progress, e.g., *"Uploading photo 1 of 2"*)
  - `Synced` (Confirmed received by server; displays note: *"Awaiting admin review"*)
  - `Needs attention` (Upload error, storage warning, or sync conflict)
- **Admin Review States (Pulled on Sync):**
  - `pending` -> *Pending review* (Editable by submitter while pending)
  - `approved` -> *Approved* (Locked from field edits; eligible for public totals)
  - `returned` -> *Returned for correction* (Displays admin reviewer's feedback note and unlocks the entry so the field worker can edit and resubmit)

### 4.2 Idempotent Sync & Interrupted Photo Recovery
- **Duplicate Prevention:** Every entry carries a client-generated `client_submission_id` (UUID). The server (`POST /api/field/entries`) enforces a `UNIQUE` constraint on `client_submission_id`—retrying a timed-out request returns the existing record (`HTTP 200`) rather than creating duplicates.
- **Two-Stage Entry + Photo Upload:**
  1. Sync lightweight JSON entry metadata first (`< 5 KB`) so core metrics reach the server immediately even on flaky 2G/3G.
  2. Upload compressed photos individually (`POST /api/field/entries/:id/photos` with `photo_uuid` idempotency key). If connection drops mid-batch, completed photos stay marked `uploaded` in `IndexedDB` and only remaining photos retry when signal returns.

### 4.3 Side-by-Side Conflict Resolution
- **Optimistic Locking (`version_number`):** Each record tracks an integer `version_number`.
- **Conflict Detection:** If two staff members edit the same record offline (or an admin edits a record while a field worker edits it offline) and submit conflicting `version_number` values, the server responds with `HTTP 409 Conflict` and returns the server version.
- **User Resolution UI:** Never overwrite data silently. Flag the entry as `Needs attention (Conflict)` and render a simple stacked comparison card on the phone showing **"Your Phone Version"** vs. **"Server Version"** (highlighting differing fields), letting the worker tap **"Keep Mine"**, **"Use Server Version"**, or edit values before resubmitting.

---

## 5. Executable PostgreSQL 3NF Schema & Seed Script

Paste the SQL below directly into PostgreSQL (RDS/Aurora) to create the shared authentication, reference, field entry, media, and consent tables required by `/field/login` and `/field` (uses `IF NOT EXISTS` and `ON CONFLICT DO NOTHING` so it runs safely alongside the Admin schema):

```sql
-- ============================================================================
-- SRCA FIELD APP & SHARED AUTH 3NF POSTGRESQL SCHEMA & SEED DATA
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. AUTHENTICATION, RBAC & MULTI-AZ SESSIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    totp_secret VARCHAR(128) NULL,
    mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    is_system_role BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permissions (
    permission_id SERIAL PRIMARY KEY,
    permission_key VARCHAR(64) UNIQUE NOT NULL,
    category VARCHAR(50) NOT NULL,
    label VARCHAR(100) NOT NULL,
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id INT NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
    permission_id INT NOT NULL REFERENCES permissions(permission_id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS user_roles (
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    role_id INT NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS user_sessions (
    sid VARCHAR(255) PRIMARY KEY,
    sess JSONB NOT NULL,
    expire TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expire ON user_sessions(expire);

-- ----------------------------------------------------------------------------
-- 2. REFERENCE DATA (CACHED OFFLINE IN INDEXEDDB)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pillars (
    pillar_id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL, -- 'education', 'basic-human-needs', 'job-creation'
    name VARCHAR(100) NOT NULL,
    icon_key VARCHAR(50) NOT NULL,
    short_description TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS projects_businesses (
    project_business_id SERIAL PRIMARY KEY,
    pillar_id INT NOT NULL REFERENCES pillars(pillar_id) ON DELETE RESTRICT,
    record_kind VARCHAR(20) NOT NULL CHECK (record_kind IN ('project', 'business')),
    name VARCHAR(150) NOT NULL,
    province_or_area VARCHAR(120) NOT NULL,
    summary TEXT NOT NULL,
    start_date DATE NULL,
    sustainability_status VARCHAR(80) NULL,
    sustainability_notes TEXT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. FIELD ENTRIES, PHOTOS & CONSENT RECORDS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS field_entries (
    entry_id SERIAL PRIMARY KEY,
    client_submission_id UUID UNIQUE NOT NULL, -- Client UUIDv4 for idempotent sync
    project_business_id INT NOT NULL REFERENCES projects_businesses(project_business_id) ON DELETE RESTRICT,
    entry_type VARCHAR(32) NOT NULL CHECK (entry_type IN ('visit', 'people_served', 'business_metrics', 'story')),
    entry_date DATE NOT NULL,
    gps_lat DECIMAL(9,6) NULL,
    gps_lng DECIMAL(9,6) NULL,
    location_note TEXT NULL,
    people_served INT NULL CHECK (people_served >= 0),
    encounter_type VARCHAR(30) NULL CHECK (encounter_type IN ('service_encounter', 'unique_individuals')),
    active_employees INT NULL CHECK (active_employees >= 0),
    hours_worked DECIMAL(8,2) NULL CHECK (hours_worked >= 0),
    monthly_revenue DECIMAL(12,2) NULL CHECK (monthly_revenue >= 0),
    currency_code CHAR(3) NOT NULL DEFAULT 'SBD',
    note TEXT NULL,
    recorded_by INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    recorded_at TIMESTAMPTZ NOT NULL,
    sync_status VARCHAR(20) NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('synced', 'conflict')),
    review_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'returned')),
    reviewed_by INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ NULL,
    reviewer_note TEXT NULL,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    version_number INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_field_entries_review_status ON field_entries(review_status);
CREATE INDEX IF NOT EXISTS idx_field_entries_recorded_by ON field_entries(recorded_by);

CREATE TABLE IF NOT EXISTS media_assets (
    media_id SERIAL PRIMARY KEY,
    s3_key TEXT UNIQUE NOT NULL,
    public_url TEXT NULL,
    alt_text TEXT NOT NULL,
    file_size_bytes INT NOT NULL,
    mime_type VARCHAR(60) NOT NULL,
    uploaded_by INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS field_entry_photos (
    photo_id SERIAL PRIMARY KEY,
    photo_uuid UUID UNIQUE NOT NULL, -- Idempotency key for resumable photo uploads
    entry_id INT NOT NULL REFERENCES field_entries(entry_id) ON DELETE CASCADE,
    media_id INT NOT NULL REFERENCES media_assets(media_id) ON DELETE RESTRICT,
    caption TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consent_records (
    consent_id SERIAL PRIMARY KEY,
    field_entry_id INT NULL REFERENCES field_entries(entry_id) ON DELETE SET NULL,
    media_id INT NULL REFERENCES media_assets(media_id) ON DELETE SET NULL,
    person_name VARCHAR(150) NOT NULL,
    is_minor BOOLEAN NOT NULL DEFAULT FALSE,
    guardian_name VARCHAR(150) NULL,
    guardian_relationship VARCHAR(80) NULL,
    permitted_uses VARCHAR(150) NOT NULL DEFAULT 'website_and_donor_reports',
    recorded_by INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    withdrawn_at TIMESTAMPTZ NULL,
    withdrawn_by INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    CONSTRAINT chk_minor_guardian CHECK (
        is_minor = FALSE OR (guardian_name IS NOT NULL AND guardian_relationship IS NOT NULL)
    )
);

-- ----------------------------------------------------------------------------
-- 4. SEED DATA: PILLARS, FIELD PERMISSION & SAMPLE PROJECTS/BUSINESSES
-- ----------------------------------------------------------------------------
INSERT INTO pillars (slug, name, icon_key, short_description, display_order) VALUES
('education', 'Education', 'book-open', 'Expanding school access, literacy, and practical skills across Solomon Islands communities.', 1),
('basic-human-needs', 'Basic Human Needs', 'droplet', 'Supporting clean water systems, resilient shelter, and essential community infrastructure.', 2),
('job-creation', 'Job Creation', 'briefcase', 'Launching local businesses that employ and train community members toward self-sustaining enterprise.', 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO permissions (permission_key, category, label, description) VALUES
('field:submit_own', 'Field Data', 'Submit & Edit Own Field Entries', 'Submit new field records and edit own unapproved or returned submissions.')
ON CONFLICT (permission_key) DO NOTHING;

INSERT INTO roles (role_name, description, is_system_role) VALUES
('Field Worker', 'Submits and edits own field entries via the low-bandwidth field PWA.', TRUE)
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles r JOIN permissions p ON p.permission_key = 'field:submit_own'
WHERE r.role_name = 'Field Worker'
ON CONFLICT DO NOTHING;

-- Sample active projects/businesses so offline dropdowns work immediately
INSERT INTO projects_businesses (pillar_id, record_kind, name, province_or_area, summary, is_active, is_public, display_order)
SELECT p.pillar_id, 'project', 'Honiara Community Literacy Initiative', 'Honiara', 'After-school reading and foundational numeracy support.', TRUE, TRUE, 1
FROM pillars p WHERE p.slug = 'education'
AND NOT EXISTS (SELECT 1 FROM projects_businesses WHERE name = 'Honiara Community Literacy Initiative');

INSERT INTO projects_businesses (pillar_id, record_kind, name, province_or_area, summary, is_active, is_public, display_order)
SELECT p.pillar_id, 'project', 'Malaita Clean Water Catchment Program', 'Malaita Province', 'Village rainwater harvesting and clean water filtration maintenance.', TRUE, TRUE, 2
FROM pillars p WHERE p.slug = 'basic-human-needs'
AND NOT EXISTS (SELECT 1 FROM projects_businesses WHERE name = 'Malaita Clean Water Catchment Program');

INSERT INTO projects_businesses (pillar_id, record_kind, name, province_or_area, summary, is_active, is_public, display_order)
SELECT p.pillar_id, 'business', 'Solomon Rise Timber & Carpentry Enterprise', 'Guadalcanal Province', 'Community carpentry workshop training and employing local apprentices.', TRUE, TRUE, 3
FROM pillars p WHERE p.slug = 'job-creation'
AND NOT EXISTS (SELECT 1 FROM projects_businesses WHERE name = 'Solomon Rise Timber & Carpentry Enterprise');
```

### API Endpoints & Data Isolation Rules
- `GET /api/field/reference-data`: Returns active rows from `pillars` and `projects_businesses` (`WHERE is_active = TRUE`) for offline caching in `IndexedDB`.
- `GET /api/field/entries`: Filters strictly by `WHERE recorded_by = :current_user_id` for `field:submit_own` users. Field workers never receive donor CRM records, financial totals across other businesses, or admin CMS data.
- `POST /api/field/entries` & `POST /api/field/entries/:id/photos`: Idempotent endpoints keyed by `client_submission_id` and `photo_uuid` that enforce `version_number` optimistic locking (`HTTP 409` on conflict) and store uploaded photos in **Amazon S3**.

---

## 6. Mandatory Acceptance Tests Before Handoff

1. **< 1 MB & Slow-3G Budget Test:** In Chrome DevTools (throttled to *Slow 3G*, cache disabled), verify `/field/login` and `/field` transfer **< 1 MB** total and render readable main controls in **< 5 seconds**.
2. **10-Entry Airplane Mode Test:**
   - Complete initial sign-in online so app shell and dropdown reference data cache locally.
   - Enable **Airplane Mode** on a low-cost Android device (or mobile emulator).
   - Record **10 distinct entries** with compressed photos and consent details across multiple entry types.
   - Force-close and reopen the PWA while still in Airplane Mode; verify all 10 entries and photos persist in `IndexedDB`.
   - Disable Airplane Mode, reconnect, and trigger sync; verify all 10 entries and photos appear in `/admin` with **zero lost or duplicated records**.
3. **Interrupted Upload & Retry Test:** Drop network connection mid-sync, reconnect, and verify remaining photos complete without duplicating already-uploaded items.
4. **Offline Conflict Test:** Edit the same record from two devices offline, sync both, and verify both versions are preserved and selectable in the conflict resolution screen.
5. **Expired Session Safety Test:** Expire the user's session cookie while offline entries are queued, reconnect, and verify unsynced entries remain intact until the user logs back in.