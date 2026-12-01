# SRCA Admin Portal & RBAC Technical Specification

- **Client:** Solomon Rise & Care Association (SRCA) — Solomon Islands Nonprofit (~115 employees)
- **Pillars:** Education, Basic Human Needs (clean water, shelter), Job Creation (community businesses)
- **Scope:** Staff Admin Portal (`/admin`), Dual Sign-In & Role Routing (`/login` & `/field/login`), PostgreSQL 3NF Schema, and Field App Auth Handoff
- **Stack:** PostgreSQL (AWS RDS/Aurora), AWS Elastic Beanstalk (Multi-AZ), Amazon S3 Media Storage, Server Session Cookies + Offline TOTP MFA

---

## 1. Architecture & Operational Decisions

### 1.1 Dual Sign-In Entry Points (`/login` vs. `/field/login`)
- **Operational Context:** US admins use desktops on fast internet; Solomon Islands field staff use low-cost Android phones on slow, intermittent, or costly mobile data outside Honiara.
- **Routing Rule:** Both login forms post to the same backend authentication controller (`POST /api/auth/login`), verifying password hash and offline-capable **TOTP MFA** (never SMS):
  - **In-Country Field Sign-In (`/field/login`):** Ultra-lightweight (< 1 MB) sign-in screen routing directly to `/field` (built separately as an offline-first PWA).
  - **Desktop Admin Sign-In (`/login`):** Routes users holding any `/admin` permission to `/admin` (with an optional link to switch to `/field`). If a `field:submit_own`-only user signs in at `/login`, immediately redirect (`HTTP 302`) to `/field` without loading desktop admin bundles.
- **Server Enforcement:** Reject `field:submit_own`-only sessions from all `/admin/*` routes and assets with `HTTP 403 Forbidden`.

### 1.2 Scope Decision: No Paid AI Services
- **Decision:** Exclude third-party LLM/AI APIs for inquiry triage and email drafting to avoid recurring monthly fees and prompt maintenance overhead.
- **Alternative:** Use deterministic rule-based routing (mapping *Pillar* and *Inquiry Type* dropdowns directly to default staff owners) plus editable email templates sent via a transactional email API (e.g., AWS SES, Postmark, or SendGrid—which also satisfies the external API requirement) with SPF, DKIM, and DMARC configured.

---

## 2. Role-Based Access Control (RBAC) & Custom Role Builder

### 2.1 Eight Atomic Permission Keys
| Permission Key | Category | Capabilities Granted |
| :--- | :--- | :--- |
| `field:submit_own` | Field Data | Submit new field entries; view, edit, and resubmit only own unapproved or returned entries. |
| `field:review_all` | Field Data | View all staff field submissions; edit, approve, or return submissions; resolve sync conflicts. |
| `cms:edit` | Website CMS | Edit page sections, stories, business profiles, leadership bios, and media as Drafts; reorder items. |
| `cms:publish` | Website CMS | Publish drafts to live site, roll back version history, and toggle public visibility. |
| `consent:manage` | Privacy | View private consent records and trigger One-Click Consent Withdrawal (unpublishes linked media). |
| `crm:view_general` | CRM | View inquiries, contacts, statuses, and notes while **masking donor giving ranges and financials**. |
| `crm:view_financials` | CRM | View donor records, giving ranges, financial summaries, and export CRM data to CSV. |
| `roles:manage` | Governance | Create users, deactivate accounts, reset MFA, create/clone custom roles, and assign roles. |

### 2.2 Pre-Seeded System Roles (`is_system_role = TRUE`)
1. **Master / Super Admin:** All 8 permissions. Unrestricted access to everything.
2. **Role & User Admin:** `roles:manage`. Manages accounts, MFA resets, and custom roles without seeing website drafts or donor financials.
3. **Website & Content Admin:** `cms:edit`, `cms:publish`, `consent:manage`, `crm:view_general`. Edits/publishes entire website, manages consent, and views general inquiries; donor giving amounts are masked.
4. **Field Publisher:** `field:submit_own`, `field:review_all`, `cms:edit`, `cms:publish`, `consent:manage`. Submits/reviews all field entries, verifies consent, and publishes content live.
5. **Field Reviewer:** `field:submit_own`, `field:review_all`. Submits own entries and reviews/approves/returns all field submissions; blocked from CMS and CRM.
6. **Field Worker:** `field:submit_own`. Auto-routed to `/field`; submits/edits only own entries; blocked (`403`) from `/admin`.

### 2.3 Custom Role Builder (`/admin/roles`) & Server Enforcement
- Admins with `roles:manage` can create or clone roles and toggle any combination of the 8 permissions.
- Enforce permissions via backend middleware (e.g., `requirePermission('crm:view_financials')`) on every route—never rely solely on hiding UI buttons. Strip `giving_range` and financial notes from API responses on the server whenever the caller lacks `crm:view_financials`.

---

## 3. Core Admin Portal Modules (`/admin`)

### 3.1 Operational Home Dashboard (`/admin`)
- Dynamically display actionable counters based on user permissions:
  - *Pending Field Entries* & *Sync Conflicts* (`field:review_all`)
  - *New Inquiries* & *Overdue Inquiries (> 5 business days)* (`crm:view_general`)
  - *Unpublished Drafts* (`cms:edit` / `cms:publish`)
- Show read-only **Verified Public Impact Preview** cards (Active Business Employees, People Served, Active Projects) with exact **As-Of Dates** calculated from approved database records.

### 3.2 Self-Service Website Editor ("Site Editor" Tab)
Build a **Structured Section & Template Editor** (not a free-form page builder) so non-technical SRCA staff can update content independently without breaking layouts or accessibility:
- **Section Forms:** Edit headlines, body copy, CTAs, and named contacts for *Home*, *About*, *Our Work (3 Pillars)*, *Accountability*, *Get Involved*, and *Contact*.
- **Safe Reordering:** Reorder cards, projects, partners, and sections via **Move Up / Move Down** controls updating a `display_order` integer column.
- **Built-In Media Library (Amazon S3):** Upload/replace images inside the editor, require **Alt Text** on every upload, auto-compress/resize server-side (capping web variants under ~250 KB), and store files in S3 (never ephemeral server disk).
- **Entity Managers:** Structured forms for **SRCA Businesses** (description, start date, sustainability indicator, employment snapshot), **Partners & Leadership**, and **Accountability Documents** (PDF uploads with reporting periods).
- **Draft, Preview, Publish & Version History:** Edits save as `draft` first (`cms:edit`), can be previewed, and go live only when published (`cms:publish`), archiving prior versions in `cms_revisions` for one-click rollback. Editing published content creates a new draft revision.

### 3.3 Field Entry Review Queue & Impact Engine
- **Independent States:** Track `sync_status` (`synced`, `conflict`), `review_status` (`pending`, `approved`, `returned`), and `is_public` (`true`, `false`) separately.
- **Privacy & Approval Gate:** Approving a business entry feeds headcount into public totals while keeping `monthly_revenue`, exact GPS coordinates, and internal notes private. Returning an entry with feedback sends it back to the field worker's `/field` app under *Needs Attention*. Resolve offline sync conflicts side-by-side.
- **Aggregation Rules:**
  - *Current Employees:* Use each business's **latest approved snapshot date** (never sum headcounts across consecutive months).
  - *People Served:* Label clearly by reporting period with an `As of [Date]` stamp.

### 3.4 Consent & Privacy Management
- Link every photo/story to `consent_records` (`person_name`, `is_minor`, `guardian_name`, `guardian_relationship`, `permitted_uses`, `recorded_by`, `recorded_at`, `withdrawn_at`).
- Block setting `is_public = TRUE` on any media/story lacking valid consent (or guardian consent if `is_minor = TRUE`), while allowing numeric metrics on the same entry to be approved independently.
- **One-Click Consent Withdrawal:** Immediately sets `withdrawn_at = NOW()`, hides the item from all public pages/galleries, revokes public S3 URLs, and logs to `audit_logs`.

### 3.5 Lite CRM & University Project Board
- **Contact vs. Inquiry Normalization:** Match repeat submitters by email to a single `contacts` record (supporting multiple contacts and internal notes) while creating a separate `inquiries` row per submission.
- **Pipeline & Filters:** Assign owner, add notes, move through `New` -> `Contacted` -> `In Conversation` -> `Partner/Donor` -> `Closed`, and filter by *Type*, *Status*, *Pillar*, and *Owner*.
- **5-Business-Day Overdue Flag:** Track `last_human_response_at` separately from `auto_reply_sent_at`. Flag inquiries in `New` status with no human staff response after 5 business days (auto-reply receipts do not clear the flag).
- **Financial Masking & Export:** Hide `giving_range` unless user has `crm:view_financials`. Restrict **Export CRM to CSV** to `crm:view_financials` (audit-logged).
- **University Board:** Post open student challenges and update application statuses (`Applied`, `Under Review`, `Approved`, `Completed`); handle funding transfers offline.

---

## 4. High-Value, Zero-Bloat Safeguards

1. **Preview as Role Toggle:** Session toggle in `/admin/roles` letting `roles:manage` admins view `/admin` as any selected role to verify restricted views and masked financials before assigning roles.
2. **Soft User Deactivation (`is_active`):** Disable accounts instead of hard-deleting rows so `field_entries`, `crm_notes`, and `audit_logs` retain valid foreign-key attribution.
3. **One-Click Admin MFA Reset:** Clears a user's `totp_secret` (logged in `audit_logs`) so field staff with lost/replaced phones can re-enroll on next login without DB access.
4. **Collapsible Quick Help Banners:** Dismissible 2-sentence helper callouts at the top of *Site Editor*, *Review Queue*, and *Roles* explaining Draft/Publish and consent rules.

---

## 5. Visual Design & Accessibility (WCAG 2.2 AA)

- **Style:** Editorial simplicity—clean tables, generous spacing, clear status badges, minimal animation.
- **Color Palette (Contrast >= 4.5:1):**
  - Primary Brand: Deep Ocean Blue/Teal (`#0F4C5C`) for sidebar, table headers, focus outlines.
  - Surfaces: Warm Off-White (`#FAF9F6`) canvas, White (`#FFFFFF`) cards, `#E2E8F0` borders.
  - Text: Deep Charcoal (`#1E293B`).
  - Primary CTA Accent: Restrained Gold (`#9A6700` with white text, or `#C88A1E` with dark text).
  - Status Badges (always paired with text labels): Green (`#166534` on `#DCFCE7`) for *Approved/Published*; Amber (`#92400E` on `#FEF3C7`) for *Pending/Draft*; Crimson (`#991B1B` on `#FEE2E2`) for *Overdue/Returned/Withdrawn*.
- **Typography & Icons:** `Source Sans 3` (16px min body) with system sans-serif fallback. Always pair the three pillars with consistent vector icons (never color alone).
- **Accessibility:** Explicit `<label>` tags, visible keyboard focus rings, and `aria-live` status announcements.

---

## 6. Executable PostgreSQL 3NF Schema & Seed Script

Paste the SQL below directly into PostgreSQL (RDS/Aurora) to create all required 3NF tables, foreign keys, indexes, atomic permissions, and pre-seeded system roles:

```sql
-- ============================================================================
-- SRCA 3NF POSTGRESQL DATABASE SCHEMA & SEED DATA
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. AUTHENTICATION, RBAC & AUDIT LOGS
-- ----------------------------------------------------------------------------
CREATE TABLE users (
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

CREATE TABLE roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    is_system_role BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE permissions (
    permission_id SERIAL PRIMARY KEY,
    permission_key VARCHAR(64) UNIQUE NOT NULL,
    category VARCHAR(50) NOT NULL,
    label VARCHAR(100) NOT NULL,
    description TEXT NOT NULL
);

CREATE TABLE role_permissions (
    role_id INT NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
    permission_id INT NOT NULL REFERENCES permissions(permission_id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    role_id INT NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

-- Multi-AZ Elastic Beanstalk PostgreSQL Session Store
CREATE TABLE user_sessions (
    sid VARCHAR(255) PRIMARY KEY,
    sess JSONB NOT NULL,
    expire TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_user_sessions_expire ON user_sessions(expire);

CREATE TABLE audit_logs (
    log_id BIGSERIAL PRIMARY KEY,
    actor_user_id INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    action_type VARCHAR(80) NOT NULL,
    target_table VARCHAR(80) NOT NULL,
    target_id VARCHAR(80) NOT NULL,
    metadata_json JSONB NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. PILLARS, PROJECTS & COMMUNITY BUSINESSES
-- ----------------------------------------------------------------------------
CREATE TABLE pillars (
    pillar_id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL, -- 'education', 'basic-human-needs', 'job-creation'
    name VARCHAR(100) NOT NULL,
    icon_key VARCHAR(50) NOT NULL,
    short_description TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 1
);

CREATE TABLE projects_businesses (
    project_business_id SERIAL PRIMARY KEY,
    pillar_id INT NOT NULL REFERENCES pillars(pillar_id) ON DELETE RESTRICT,
    record_kind VARCHAR(20) NOT NULL CHECK (record_kind IN ('project', 'business')),
    name VARCHAR(150) NOT NULL,
    province_or_area VARCHAR(120) NOT NULL, -- Generalized public location
    summary TEXT NOT NULL,
    start_date DATE NULL,
    sustainability_status VARCHAR(80) NULL, -- e.g., 'Seed Stage', 'Growing', 'Self-Sustaining'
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
CREATE TABLE field_entries (
    entry_id SERIAL PRIMARY KEY,
    client_submission_id UUID UNIQUE NOT NULL, -- Deduplication key from offline PWA
    project_business_id INT NOT NULL REFERENCES projects_businesses(project_business_id) ON DELETE RESTRICT,
    entry_type VARCHAR(32) NOT NULL CHECK (entry_type IN ('visit', 'people_served', 'business_metrics', 'story')),
    entry_date DATE NOT NULL,
    gps_lat DECIMAL(9,6) NULL, -- Private internal field
    gps_lng DECIMAL(9,6) NULL, -- Private internal field
    location_note TEXT NULL,
    people_served INT NULL CHECK (people_served >= 0),
    encounter_type VARCHAR(30) NULL CHECK (encounter_type IN ('service_encounter', 'unique_individuals')),
    active_employees INT NULL CHECK (active_employees >= 0),
    hours_worked DECIMAL(8,2) NULL CHECK (hours_worked >= 0),
    monthly_revenue DECIMAL(12,2) NULL CHECK (monthly_revenue >= 0), -- Private internal field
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
CREATE INDEX idx_field_entries_review_status ON field_entries(review_status);
CREATE INDEX idx_field_entries_recorded_by ON field_entries(recorded_by);

CREATE TABLE media_assets (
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

CREATE TABLE field_entry_photos (
    photo_id SERIAL PRIMARY KEY,
    photo_uuid UUID UNIQUE NOT NULL, -- Idempotency key for resumable photo uploads
    entry_id INT NOT NULL REFERENCES field_entries(entry_id) ON DELETE CASCADE,
    media_id INT NOT NULL REFERENCES media_assets(media_id) ON DELETE RESTRICT,
    caption TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE consent_records (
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
-- 4. SELF-SERVICE WEBSITE CMS (SECTIONS, ENTITIES & VERSION HISTORY)
-- ----------------------------------------------------------------------------
CREATE TABLE cms_sections (
    section_id SERIAL PRIMARY KEY,
    page_slug VARCHAR(60) NOT NULL, -- 'home', 'about', 'work', 'accountability', 'get-involved', 'contact'
    section_key VARCHAR(80) NOT NULL,
    title VARCHAR(200) NOT NULL,
    body_text TEXT NOT NULL,
    cta_label VARCHAR(80) NULL,
    cta_url VARCHAR(255) NULL,
    hero_media_id INT NULL REFERENCES media_assets(media_id) ON DELETE SET NULL,
    display_order INT NOT NULL DEFAULT 1,
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    updated_by INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    published_by INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    published_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (page_slug, section_key)
);

CREATE TABLE cms_revisions (
    revision_id SERIAL PRIMARY KEY,
    section_id INT NOT NULL REFERENCES cms_sections(section_id) ON DELETE CASCADE,
    snapshot_json JSONB NOT NULL,
    saved_by INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    revision_note VARCHAR(255) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE team_and_partners (
    entity_id SERIAL PRIMARY KEY,
    entity_type VARCHAR(30) NOT NULL CHECK (entity_type IN ('leadership', 'board', 'partner')),
    name VARCHAR(150) NOT NULL,
    role_or_category VARCHAR(120) NULL,
    bio_or_description TEXT NULL,
    website_url VARCHAR(255) NULL,
    media_id INT NULL REFERENCES media_assets(media_id) ON DELETE SET NULL,
    display_order INT NOT NULL DEFAULT 1,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE accountability_documents (
    doc_id SERIAL PRIMARY KEY,
    doc_category VARCHAR(40) NOT NULL CHECK (doc_category IN ('annual_report', 'governance', 'financial_summary')),
    title VARCHAR(180) NOT NULL,
    reporting_period VARCHAR(80) NOT NULL,
    summary TEXT NULL,
    media_id INT NOT NULL REFERENCES media_assets(media_id) ON DELETE RESTRICT,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_by INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. LITE CRM, INQUIRIES & UNIVERSITY PROJECT BOARD
-- ----------------------------------------------------------------------------
CREATE TABLE contacts (
    contact_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(50) NULL,
    organization_name VARCHAR(150) NULL,
    organization_role VARCHAR(100) NULL,
    country_state VARCHAR(100) NULL,
    newsletter_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inquiries (
    inquiry_id SERIAL PRIMARY KEY,
    contact_id INT NOT NULL REFERENCES contacts(contact_id) ON DELETE CASCADE,
    inquiry_type VARCHAR(40) NOT NULL CHECK (inquiry_type IN ('donor', 'funder', 'university', 'business', 'volunteer_mentor', 'other')),
    support_types TEXT[] NOT NULL DEFAULT '{}',
    giving_range VARCHAR(80) NULL, -- Masked unless caller holds crm:view_financials
    university_program VARCHAR(150) NULL,
    message TEXT NOT NULL,
    consent_to_contact BOOLEAN NOT NULL DEFAULT TRUE,
    source_page VARCHAR(120) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'In Conversation', 'Partner/Donor', 'Closed')),
    assigned_owner_id INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    auto_reply_sent_at TIMESTAMPTZ NULL,
    last_human_response_at TIMESTAMPTZ NULL, -- Used to calculate 5-business-day overdue flag
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_inquiries_status ON inquiries(status);
CREATE INDEX idx_inquiries_owner ON inquiries(assigned_owner_id);

CREATE TABLE inquiry_pillars (
    inquiry_id INT NOT NULL REFERENCES inquiries(inquiry_id) ON DELETE CASCADE,
    pillar_id INT NOT NULL REFERENCES pillars(pillar_id) ON DELETE CASCADE,
    PRIMARY KEY (inquiry_id, pillar_id)
);

CREATE TABLE inquiry_notes (
    note_id SERIAL PRIMARY KEY,
    inquiry_id INT NOT NULL REFERENCES inquiries(inquiry_id) ON DELETE CASCADE,
    author_user_id INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    note_body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE university_challenges (
    challenge_id SERIAL PRIMARY KEY,
    pillar_id INT NOT NULL REFERENCES pillars(pillar_id) ON DELETE RESTRICT,
    title VARCHAR(180) NOT NULL,
    problem_statement TEXT NOT NULL,
    desired_outcome TEXT NOT NULL,
    eligibility TEXT NOT NULL,
    funding_info VARCHAR(150) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE university_applications (
    application_id SERIAL PRIMARY KEY,
    challenge_id INT NOT NULL REFERENCES university_challenges(challenge_id) ON DELETE CASCADE,
    contact_id INT NOT NULL REFERENCES contacts(contact_id) ON DELETE RESTRICT,
    university_name VARCHAR(150) NOT NULL,
    team_summary TEXT NOT NULL,
    proposal_text TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Applied' CHECK (status IN ('Applied', 'Under Review', 'Approved', 'Completed', 'Declined')),
    reviewer_notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. SEED DATA: PILLARS, PERMISSIONS & PRE-DEFINED ROLES
-- ----------------------------------------------------------------------------
INSERT INTO pillars (slug, name, icon_key, short_description, display_order) VALUES
('education', 'Education', 'book-open', 'Expanding school access, literacy, and practical skills across Solomon Islands communities.', 1),
('basic-human-needs', 'Basic Human Needs', 'droplet', 'Supporting clean water systems, resilient shelter, and essential community infrastructure.', 2),
('job-creation', 'Job Creation', 'briefcase', 'Launching local businesses that employ and train community members toward self-sustaining enterprise.', 3);

INSERT INTO permissions (permission_key, category, label, description) VALUES
('field:submit_own', 'Field Data', 'Submit & Edit Own Field Entries', 'Submit new field records and edit own unapproved or returned submissions.'),
('field:review_all', 'Field Data', 'Review & Approve All Field Entries', 'View all staff field submissions, approve/return entries, and resolve sync conflicts.'),
('cms:edit', 'Website CMS', 'Edit Website Content (Drafts)', 'Edit public pages, stories, businesses, media, and section ordering as drafts.'),
('cms:publish', 'Website CMS', 'Publish Website Content', 'Publish saved drafts live, manage public visibility, and roll back version history.'),
('consent:manage', 'Privacy', 'Manage Consent & Withdrawals', 'View private beneficiary/guardian consent records and withdraw public media.'),
('crm:view_general', 'CRM', 'View General Inquiries & Contacts', 'View inquiries, partners, statuses, and notes without donor financial amounts.'),
('crm:view_financials', 'CRM', 'View Donor Financials & Export CSV', 'View donor giving ranges, financial summaries, and export CRM data to CSV.'),
('roles:manage', 'Governance', 'Manage Users & Custom Roles', 'Create/deactivate staff accounts, reset MFA, and create or assign roles.');

INSERT INTO roles (role_name, description, is_system_role) VALUES
('Master / Super Admin', 'Full unrestricted access to all admin, CMS, field review, financial CRM, and role controls.', TRUE),
('Role & User Admin', 'Manages staff user accounts, MFA resets, and custom role definitions.', TRUE),
('Website & Content Admin', 'Edits and publishes website pages, manages consent, and views general inquiries without donor financials.', TRUE),
('Field Publisher', 'Submits and reviews all field entries, verifies consent, and publishes content live.', TRUE),
('Field Reviewer', 'Submits own field entries and reviews/approves all staff field submissions.', TRUE),
('Field Worker', 'Submits and edits own field entries via the low-bandwidth field PWA.', TRUE);

-- Assign Permissions to Pre-Seeded Roles
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id FROM roles r CROSS JOIN permissions p
WHERE r.role_name = 'Master / Super Admin';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id FROM roles r JOIN permissions p ON p.permission_key IN ('roles:manage')
WHERE r.role_name = 'Role & User Admin';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id FROM roles r JOIN permissions p ON p.permission_key IN ('cms:edit', 'cms:publish', 'consent:manage', 'crm:view_general')
WHERE r.role_name = 'Website & Content Admin';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id FROM roles r JOIN permissions p ON p.permission_key IN ('field:submit_own', 'field:review_all', 'cms:edit', 'cms:publish', 'consent:manage')
WHERE r.role_name = 'Field Publisher';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id FROM roles r JOIN permissions p ON p.permission_key IN ('field:submit_own', 'field:review_all')
WHERE r.role_name = 'Field Reviewer';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id FROM roles r JOIN permissions p ON p.permission_key IN ('field:submit_own')
WHERE r.role_name = 'Field Worker';
```

---

## 7. Pre-Handoff Acceptance & Infrastructure Checklist

- **AWS Baseline:** Host PostgreSQL RDS/Aurora in private subnets (VPC CIDR non-overlapping with `10.10.0.0/16`), retrieve DB credentials from **AWS Secrets Manager** into Elastic Beanstalk environment properties, enforce HTTPS redirection, and store media in **Amazon S3**.
- **Staff Acceptance Test:** Before sign-off, verify a non-developer staff member using only the Admin Guide can: (1) edit text/images on a page, save a draft, and publish it; (2) review a field entry with guardian consent and approve it; (3) create a non-financial custom role and verify masked donor figures via *Preview as Role*; and (4) triage an inquiry and export the CRM CSV.