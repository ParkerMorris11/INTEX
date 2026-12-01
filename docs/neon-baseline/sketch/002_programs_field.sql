-- Migration 002: Provinces, Pillars, Currency Rates, Projects/Businesses,
-- Field Entries (with idempotency + optimistic locking), and Conflict Log.
--
-- 3NF notes:
--  1. field_entries does NOT store pillar_id or province_id; both derive through
--     project_business_id -> projects_businesses (eliminates transitive dependencies).
--  2. currency_code references currency_rates so FX rates are never repeated per row.
--  3. Exact GPS coordinates live privately on field_entries; public map pins use
--     provinces.center_lat/lng or 2-decimal rounded coordinates (~1.1 km).

BEGIN;

CREATE TABLE provinces (
    province_id   SERIAL PRIMARY KEY,
    code          VARCHAR(10) UNIQUE NOT NULL,
    name          VARCHAR(80) UNIQUE NOT NULL,
    center_lat    NUMERIC(9,6) NOT NULL,
    center_lng    NUMERIC(9,6) NOT NULL,
    display_order INT NOT NULL DEFAULT 1
);

CREATE TABLE pillars (
    pillar_id         SERIAL PRIMARY KEY,
    slug              VARCHAR(50) UNIQUE NOT NULL,
    name              VARCHAR(100) NOT NULL,
    icon_key          VARCHAR(50) NOT NULL,
    short_description TEXT NOT NULL,
    display_order     INT NOT NULL DEFAULT 1
);

CREATE TABLE currency_rates (
    currency_code  CHAR(3) PRIMARY KEY,
    rate_to_usd    NUMERIC(10,6) NOT NULL CHECK (rate_to_usd > 0),
    effective_date DATE NOT NULL,
    source_note    VARCHAR(200) NOT NULL
);

CREATE TABLE projects_businesses (
    project_business_id   SERIAL PRIMARY KEY,
    pillar_id             INT NOT NULL REFERENCES pillars(pillar_id) ON DELETE RESTRICT,
    province_id           INT NOT NULL REFERENCES provinces(province_id) ON DELETE RESTRICT,
    record_kind           VARCHAR(20) NOT NULL CHECK (record_kind IN ('project', 'business')),
    name                  VARCHAR(150) UNIQUE NOT NULL,
    summary               TEXT NOT NULL,
    start_date            DATE NULL,
    sustainability_status VARCHAR(80) NULL,
    sustainability_notes  TEXT NULL,
    is_active             BOOLEAN NOT NULL DEFAULT TRUE,
    is_public             BOOLEAN NOT NULL DEFAULT FALSE,
    display_order         INT NOT NULL DEFAULT 1,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_businesses_pillar ON projects_businesses(pillar_id);
CREATE INDEX idx_projects_businesses_province ON projects_businesses(province_id);

CREATE TABLE field_entries (
    entry_id             SERIAL PRIMARY KEY,
    client_submission_id UUID UNIQUE NOT NULL, -- Offline PWA idempotency key
    project_business_id  INT NOT NULL REFERENCES projects_businesses(project_business_id) ON DELETE RESTRICT,
    entry_type           VARCHAR(32) NOT NULL CHECK (
        entry_type IN ('wash_station', 'school_fee', 'food_support', 'business_metrics', 'visit', 'people_served', 'story')
    ),
    entry_date           DATE NOT NULL,
    gps_lat              NUMERIC(9,6) NULL, -- Private: never exposed verbatim on public site
    gps_lng              NUMERIC(9,6) NULL, -- Private: never exposed verbatim on public site
    location_note        TEXT NULL,
    people_served        INT NULL CHECK (people_served >= 0),
    encounter_type       VARCHAR(30) NULL CHECK (encounter_type IN ('service_encounter', 'unique_individuals')),
    wash_stations_built  INT NULL CHECK (wash_stations_built >= 0),
    students_supported   INT NULL CHECK (students_supported >= 0),
    widows_supported     INT NULL CHECK (widows_supported >= 0),
    active_employees     INT NULL CHECK (active_employees >= 0),
    hours_worked         NUMERIC(8,2) NULL CHECK (hours_worked >= 0),
    receipt_amount       NUMERIC(12,2) NULL CHECK (receipt_amount >= 0),
    monthly_revenue      NUMERIC(12,2) NULL CHECK (monthly_revenue >= 0), -- Private internal metric
    currency_code        CHAR(3) NOT NULL DEFAULT 'SBD' REFERENCES currency_rates(currency_code),
    note                 TEXT NULL,
    recorded_by          INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    recorded_at          TIMESTAMPTZ NOT NULL,
    sync_status          VARCHAR(20) NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('synced', 'conflict')),
    review_status        VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'returned', 'rejected')),
    reviewed_by          INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    reviewed_at          TIMESTAMPTZ NULL,
    reviewer_note        TEXT NULL,
    is_public            BOOLEAN NOT NULL DEFAULT FALSE,
    version_number       INT NOT NULL DEFAULT 1 CHECK (version_number >= 1), -- Optimistic locking
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_field_entries_review_status ON field_entries(review_status, entry_date DESC);
CREATE INDEX idx_field_entries_recorded_by ON field_entries(recorded_by, created_at DESC);
CREATE INDEX idx_field_entries_project_approved
    ON field_entries(project_business_id, entry_date DESC)
    WHERE review_status = 'approved';

-- Stores both versions whenever an optimistic-lock 409 occurs so zero data is lost silently.
CREATE TABLE field_entry_conflicts (
    conflict_id           SERIAL PRIMARY KEY,
    entry_id              INT NOT NULL REFERENCES field_entries(entry_id) ON DELETE CASCADE,
    submitted_by          INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    client_version_number INT NOT NULL,
    server_version_number INT NOT NULL,
    client_payload        JSONB NOT NULL,
    server_payload        JSONB NOT NULL,
    resolved_by           INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    resolved_at           TIMESTAMPTZ NULL,
    resolution            VARCHAR(20) NULL CHECK (resolution IN ('kept_client', 'kept_server', 'merged')),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
