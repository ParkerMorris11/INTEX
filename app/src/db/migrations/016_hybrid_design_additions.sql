-- 016: hybrid design additions (IS 402). Brings the parts of the normalized
-- design (docs: SRCA_Normalization_Workbook.xlsx, "Hybrid" tabs) that the live
-- schema did not have. ADDITIVE ONLY: no existing column, constraint, view or
-- grant is changed, so the running app keeps working unchanged.
--   1. field_entry_versions: automatic, append-only snapshot of every save
--   2. countries, organizations, locations: lookup tables + optional FKs
--   3. university board: members, rubric, scores, milestones, progress reports
--   4. donor updates with the field entries behind each figure
--   5. admin + public views; srca_readonly (NOLOGIN) can read public views only
-- Not taken from the design, on purpose: a UUID primary key on field_entries
-- (client_submission_id UUID UNIQUE already gives idempotent retries) and a
-- CHECK requiring hours + revenue on business_metrics (the field API only
-- requires active_employees, so it would reject real submissions).

-- ---------------------------------------------------------------------------
-- 1. Field entry history
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS field_entry_versions (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 entry_id INTEGER NOT NULL REFERENCES field_entries(id) ON DELETE CASCADE,
 version_number INTEGER NOT NULL CHECK(version_number>=1),
 review_status VARCHAR(20) NOT NULL,
 change_kind VARCHAR(10) NOT NULL CHECK(change_kind IN ('insert','update')),
 snapshot JSONB NOT NULL,
 saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_field_entry_versions_entry ON field_entry_versions(entry_id,id);

CREATE OR REPLACE FUNCTION field_entries_snapshot() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO field_entry_versions (entry_id, version_number, review_status, change_kind, snapshot)
  VALUES (NEW.id, NEW.version_number, NEW.review_status, lower(TG_OP), to_jsonb(NEW));
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_field_entries_snapshot_insert ON field_entries;
CREATE TRIGGER trg_field_entries_snapshot_insert
  AFTER INSERT ON field_entries
  FOR EACH ROW EXECUTE FUNCTION field_entries_snapshot();
DROP TRIGGER IF EXISTS trg_field_entries_snapshot_update ON field_entries;
CREATE TRIGGER trg_field_entries_snapshot_update
  AFTER UPDATE ON field_entries
  FOR EACH ROW WHEN (OLD.* IS DISTINCT FROM NEW.*)
  EXECUTE FUNCTION field_entries_snapshot();

-- History is append-only. The only delete allowed is the cascade when its
-- field entry is deleted (that delete runs inside the FK trigger, depth > 1).
CREATE OR REPLACE FUNCTION field_entry_versions_block_changes() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'field_entry_versions is append-only: % is not allowed', TG_OP;
END;
$$;
DROP TRIGGER IF EXISTS trg_field_entry_versions_append_only ON field_entry_versions;
CREATE TRIGGER trg_field_entry_versions_append_only
  BEFORE UPDATE OR DELETE ON field_entry_versions
  FOR EACH ROW EXECUTE FUNCTION field_entry_versions_block_changes();
DROP TRIGGER IF EXISTS trg_field_entry_versions_no_truncate ON field_entry_versions;
CREATE TRIGGER trg_field_entry_versions_no_truncate
  BEFORE TRUNCATE ON field_entry_versions
  FOR EACH STATEMENT EXECUTE FUNCTION field_entry_versions_block_changes();

-- Baseline: one snapshot of every entry that existed before history began.
INSERT INTO field_entry_versions (entry_id, version_number, review_status, change_kind, snapshot)
SELECT fe.id, fe.version_number, fe.review_status, 'insert', to_jsonb(fe)
FROM field_entries fe
WHERE NOT EXISTS (SELECT 1 FROM field_entry_versions v WHERE v.entry_id = fe.id);

-- ---------------------------------------------------------------------------
-- 2. Countries, organizations, locations
-- The old free-text columns (contacts.organization_name, contacts.country_state,
-- projects_businesses.province_or_area) stay until the app reads the new FKs.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS countries (
 country_code CHAR(2) PRIMARY KEY CHECK(country_code ~ '^[A-Z]{2}$'),
 country_name VARCHAR(100) NOT NULL UNIQUE
);
INSERT INTO countries (country_code, country_name) VALUES
  ('US','United States'),('CA','Canada'),('GB','United Kingdom'),('AU','Australia'),
  ('NZ','New Zealand'),('SB','Solomon Islands'),('PG','Papua New Guinea'),('FJ','Fiji'),
  ('VU','Vanuatu'),('WS','Samoa'),('TO','Tonga'),('KI','Kiribati'),('NR','Nauru'),
  ('TV','Tuvalu'),('FM','Micronesia (Federated States of)'),('MH','Marshall Islands'),
  ('PW','Palau'),('NC','New Caledonia'),('PF','French Polynesia'),
  ('DE','Germany'),('FR','France'),('NL','Netherlands'),('BE','Belgium'),('AT','Austria'),
  ('SE','Sweden'),('NO','Norway'),('DK','Denmark'),('FI','Finland'),('CH','Switzerland'),
  ('IE','Ireland'),('ES','Spain'),('IT','Italy'),('PT','Portugal'),
  ('JP','Japan'),('KR','South Korea'),('CN','China'),('TW','Taiwan'),('HK','Hong Kong'),
  ('SG','Singapore'),('MY','Malaysia'),('PH','Philippines'),('ID','Indonesia'),
  ('TH','Thailand'),('VN','Vietnam'),('IN','India'),
  ('BR','Brazil'),('MX','Mexico'),('AR','Argentina'),('CL','Chile'),('CO','Colombia'),('PE','Peru'),
  ('NG','Nigeria'),('GH','Ghana'),('KE','Kenya'),('ZA','South Africa'),('UG','Uganda'),
  ('TZ','Tanzania'),('ET','Ethiopia'),('EG','Egypt'),
  ('IL','Israel'),('AE','United Arab Emirates'),('SA','Saudi Arabia'),
  ('ZZ','Other / not listed')
ON CONFLICT (country_code) DO NOTHING;

CREATE TABLE IF NOT EXISTS organizations (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name VARCHAR(150) NOT NULL,
 organization_type VARCHAR(20) NOT NULL DEFAULT 'other'
   CHECK(organization_type IN ('university','ngo','business','foundation','government','church','other')),
 website_url VARCHAR(255) CHECK(website_url IS NULL OR website_url ~ '^https?://'),
 country_code CHAR(2) REFERENCES countries(country_code),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_organizations_name_ci ON organizations(lower(btrim(name)));
DROP TRIGGER IF EXISTS trg_organizations_updated ON organizations;
CREATE TRIGGER trg_organizations_updated
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE contacts ADD COLUMN IF NOT EXISTS organization_id INTEGER REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS country_code CHAR(2) REFERENCES countries(country_code);
CREATE INDEX IF NOT EXISTS idx_contacts_organization ON contacts(organization_id);

-- Backfill: one organization per distinct name already typed on contacts.
INSERT INTO organizations (name)
SELECT DISTINCT ON (lower(btrim(organization_name))) btrim(organization_name)
FROM contacts
WHERE organization_name IS NOT NULL AND btrim(organization_name) <> ''
ORDER BY lower(btrim(organization_name)), btrim(organization_name)
ON CONFLICT DO NOTHING;
UPDATE contacts c SET organization_id = o.id
FROM organizations o
WHERE c.organization_id IS NULL
  AND c.organization_name IS NOT NULL
  AND lower(btrim(c.organization_name)) = lower(btrim(o.name));

CREATE TABLE IF NOT EXISTS locations (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name VARCHAR(100) NOT NULL UNIQUE,
 province VARCHAR(40) NOT NULL CHECK(province IN ('Central','Choiseul','Guadalcanal','Honiara','Isabel',
   'Makira-Ulawa','Malaita','Rennell and Bellona','Temotu','Western')),
 latitude NUMERIC(9,6) NOT NULL CHECK(latitude BETWEEN -90 AND 90),
 longitude NUMERIC(9,6) NOT NULL CHECK(longitude BETWEEN -180 AND 180)
);
INSERT INTO locations (name, province, latitude, longitude) VALUES
  ('Honiara','Honiara',-9.4333,159.9500),
  ('Gizo','Western',-8.1030,156.8390),
  ('Auki','Malaita',-8.7670,160.7000),
  ('Kirakira','Makira-Ulawa',-10.4530,161.9190),
  ('Buala','Isabel',-8.1000,159.5830),
  ('Lata','Temotu',-10.7170,165.8000),
  ('Taro','Choiseul',-6.7000,156.3670),
  ('Tulagi','Central',-9.1000,160.1500)
ON CONFLICT (name) DO NOTHING;

ALTER TABLE projects_businesses ADD COLUMN IF NOT EXISTS location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL;
ALTER TABLE projects_businesses ADD COLUMN IF NOT EXISTS self_sustaining_target_usd NUMERIC(12,2)
  CHECK(self_sustaining_target_usd IS NULL OR self_sustaining_target_usd > 0);
CREATE INDEX IF NOT EXISTS idx_projects_businesses_location ON projects_businesses(location_id);
-- Backfill where the typed area names a known place or province.
UPDATE projects_businesses pb SET location_id = l.id
FROM locations l
WHERE pb.location_id IS NULL
  AND (pb.province_or_area ILIKE '%' || l.name || '%'
       OR (l.name = l.province AND pb.province_or_area ILIKE '%' || l.province || '%'));

-- ---------------------------------------------------------------------------
-- 3. University board
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS application_members (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 application_id INTEGER NOT NULL REFERENCES university_applications(id) ON DELETE CASCADE,
 member_name VARCHAR(150) NOT NULL CHECK(length(btrim(member_name))>0),
 member_email VARCHAR(255) CHECK(member_email IS NULL OR member_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
 member_program VARCHAR(150),
 UNIQUE(application_id, member_name)
);

CREATE TABLE IF NOT EXISTS rubric_criteria (
 id SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name VARCHAR(80) NOT NULL UNIQUE,
 description TEXT,
 max_points SMALLINT NOT NULL CHECK(max_points>0),
 weight NUMERIC(4,2) NOT NULL DEFAULT 1.00 CHECK(weight>0),
 is_active BOOLEAN NOT NULL DEFAULT TRUE
);
INSERT INTO rubric_criteria (name, description, max_points, weight) VALUES
  ('Understanding the problem','Shows a clear grasp of the problem and the people affected',10,1.00),
  ('Fit with local conditions','Works with low connectivity, low cost, unreliable power and local language',10,1.50),
  ('Feasibility','A realistic plan, timeline and team for the funding requested',10,1.00),
  ('Sustainability','Can continue after the funding ends and creates local jobs or skills',10,1.00),
  ('Value for money','Budget is reasonable for the expected outcome',10,0.50)
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS application_scores (
 application_id INTEGER NOT NULL REFERENCES university_applications(id) ON DELETE CASCADE,
 criterion_id SMALLINT NOT NULL REFERENCES rubric_criteria(id) ON DELETE RESTRICT,
 reviewer_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 points SMALLINT NOT NULL CHECK(points>=0),
 comment TEXT,
 scored_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 PRIMARY KEY(application_id, criterion_id, reviewer_user_id)
);
CREATE OR REPLACE FUNCTION application_scores_check_max() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE m SMALLINT;
BEGIN
  SELECT max_points INTO m FROM rubric_criteria WHERE id = NEW.criterion_id;
  IF NEW.points > m THEN
    RAISE EXCEPTION 'points (%) exceed the maximum (%) for this criterion', NEW.points, m;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_application_scores_max ON application_scores;
CREATE TRIGGER trg_application_scores_max
  BEFORE INSERT OR UPDATE ON application_scores
  FOR EACH ROW EXECUTE FUNCTION application_scores_check_max();

CREATE TABLE IF NOT EXISTS funding_milestones (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 application_id INTEGER NOT NULL REFERENCES university_applications(id) ON DELETE CASCADE,
 milestone_number SMALLINT NOT NULL CHECK(milestone_number>=1),
 title VARCHAR(200) NOT NULL,
 amount_usd NUMERIC(12,2) NOT NULL CHECK(amount_usd>=0),
 due_date DATE NOT NULL,
 state VARCHAR(16) NOT NULL DEFAULT 'planned'
   CHECK(state IN ('planned','report_due','report_submitted','released')),
 released_at TIMESTAMPTZ,
 released_by INTEGER REFERENCES users(id) ON DELETE RESTRICT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(application_id, milestone_number),
 CHECK((state='released' AND released_at IS NOT NULL AND released_by IS NOT NULL)
   OR (state<>'released' AND released_at IS NULL AND released_by IS NULL))
);
DROP TRIGGER IF EXISTS trg_funding_milestones_updated ON funding_milestones;
CREATE TRIGGER trg_funding_milestones_updated
  BEFORE UPDATE ON funding_milestones
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS progress_reports (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 milestone_id INTEGER NOT NULL REFERENCES funding_milestones(id) ON DELETE CASCADE,
 summary TEXT NOT NULL CHECK(length(btrim(summary))>0),
 state VARCHAR(14) NOT NULL DEFAULT 'submitted' CHECK(state IN ('submitted','accepted','needs_changes')),
 submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 reviewed_by INTEGER REFERENCES users(id) ON DELETE RESTRICT,
 reviewed_at TIMESTAMPTZ,
 review_note TEXT,
 CHECK((state='submitted' AND reviewed_at IS NULL AND reviewed_by IS NULL)
   OR (state<>'submitted' AND reviewed_at IS NOT NULL AND reviewed_by IS NOT NULL)),
 CHECK(state<>'needs_changes' OR review_note IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_progress_reports_milestone ON progress_reports(milestone_id, submitted_at);

-- ---------------------------------------------------------------------------
-- 4. Donor updates: every figure can be traced to the field entries behind it
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS donor_updates (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 period_start DATE NOT NULL,
 period_end DATE NOT NULL,
 draft_number SMALLINT NOT NULL DEFAULT 1 CHECK(draft_number>=1),
 title VARCHAR(200) NOT NULL,
 body_text TEXT NOT NULL,
 state VARCHAR(10) NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','approved','sent')),
 created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 approved_by INTEGER REFERENCES users(id) ON DELETE RESTRICT,
 approved_at TIMESTAMPTZ,
 ai_call_log_id BIGINT REFERENCES ai_call_logs(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(period_start, period_end, draft_number),
 CHECK(period_end >= period_start),
 CHECK(state='draft' OR (approved_at IS NOT NULL AND approved_by IS NOT NULL))
);
DROP TRIGGER IF EXISTS trg_donor_updates_updated ON donor_updates;
CREATE TRIGGER trg_donor_updates_updated
  BEFORE UPDATE ON donor_updates
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS donor_update_figures (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 donor_update_id INTEGER NOT NULL REFERENCES donor_updates(id) ON DELETE CASCADE,
 label VARCHAR(100) NOT NULL,
 value NUMERIC(14,2) NOT NULL,
 UNIQUE(donor_update_id, label)
);

CREATE TABLE IF NOT EXISTS donor_update_figure_sources (
 figure_id INTEGER NOT NULL REFERENCES donor_update_figures(id) ON DELETE CASCADE,
 entry_id INTEGER NOT NULL REFERENCES field_entries(id) ON DELETE RESTRICT,
 PRIMARY KEY(figure_id, entry_id)
);
CREATE INDEX IF NOT EXISTS idx_donor_update_figure_sources_entry ON donor_update_figure_sources(entry_id);

-- ---------------------------------------------------------------------------
-- 5. Views (derived values are computed here, never stored)
-- ---------------------------------------------------------------------------
-- Admin: entries waiting for review, oldest first.
CREATE OR REPLACE VIEW review_queue AS
SELECT fe.id AS entry_id, fe.entry_type, fe.entry_date, fe.recorded_at,
       u.full_name AS recorded_by_name, p.name AS pillar_name, pb.name AS project_name,
       fe.sync_status, fe.version_number,
       (SELECT count(*) FROM field_entry_photos fep WHERE fep.entry_id = fe.id) AS photo_count,
       public.business_days_between(fe.recorded_at, now()) AS business_days_waiting
FROM field_entries fe
JOIN users u ON u.id = fe.recorded_by
JOIN pillars p ON p.id = fe.pillar_id
LEFT JOIN projects_businesses pb ON pb.id = fe.project_id
WHERE fe.review_status = 'pending';

-- Admin: each business's latest approved numbers and progress to its target.
CREATE OR REPLACE VIEW business_progress AS
SELECT pb.id AS business_id, pb.name, pb.slug, pb.is_public,
       latest.entry_date AS as_of_date, latest.active_employees, latest.hours_worked,
       latest.monthly_revenue, latest.currency_code,
       round(latest.monthly_revenue * cr.usd_per_unit, 2) AS monthly_revenue_usd,
       pb.self_sustaining_target_usd,
       CASE WHEN pb.self_sustaining_target_usd IS NULL OR latest.monthly_revenue IS NULL THEN NULL
            ELSE least(100, round(100 * latest.monthly_revenue * cr.usd_per_unit / pb.self_sustaining_target_usd, 1))
       END AS progress_pct
FROM projects_businesses pb
LEFT JOIN LATERAL (
  SELECT fe.* FROM field_entries fe
  WHERE fe.project_id = pb.id AND fe.entry_type = 'business_metrics' AND fe.review_status = 'approved'
  ORDER BY fe.entry_date DESC, fe.id DESC LIMIT 1
) latest ON TRUE
LEFT JOIN currency_rates cr ON cr.currency_code = latest.currency_code
WHERE pb.record_kind = 'business';

-- Admin: rubric totals per application (weighted average across reviewers).
CREATE OR REPLACE VIEW application_score_totals AS
SELECT a.id AS application_id, a.university_name, a.status,
       count(DISTINCT s.reviewer_user_id) AS reviewer_count,
       round(sum(s.points * rc.weight) / NULLIF(count(DISTINCT s.reviewer_user_id), 0), 2) AS weighted_score,
       (SELECT round(sum(max_points * weight), 2) FROM rubric_criteria WHERE is_active) AS max_weighted_score
FROM university_applications a
LEFT JOIN application_scores s ON s.application_id = a.id
LEFT JOIN rubric_criteria rc ON rc.id = s.criterion_id
GROUP BY a.id, a.university_name, a.status;

-- Public: published businesses with their latest public numbers (no revenue).
CREATE OR REPLACE VIEW public_businesses AS
SELECT bp.business_id, bp.name, bp.slug, pb.summary, pb.province_or_area,
       l.name AS location_name, bp.as_of_date, bp.active_employees, bp.progress_pct
FROM business_progress bp
JOIN projects_businesses pb ON pb.id = bp.business_id
LEFT JOIN locations l ON l.id = pb.location_id
WHERE pb.is_public AND pb.is_active;

CREATE OR REPLACE VIEW public_partners AS
SELECT id, name, role_or_category, bio_or_description, website_url, media_id, display_order
FROM team_and_partners
WHERE is_public AND entity_type = 'partner';

CREATE OR REPLACE VIEW public_leadership AS
SELECT id, entity_type, name, role_or_category, bio_or_description, media_id, display_order
FROM team_and_partners
WHERE is_public AND entity_type IN ('leadership','board');

CREATE OR REPLACE VIEW public_documents AS
SELECT id, doc_category, title, reporting_period, summary, media_id, external_url, display_order
FROM accountability_documents
WHERE is_public;

CREATE OR REPLACE VIEW public_content AS
SELECT page_slug, section_key, display_order, published_title AS title, published_body AS body,
       published_cta_label AS cta_label, published_cta_url AS cta_url, published_media_id AS media_id,
       published_at
FROM cms_sections
WHERE is_visible AND published_at IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 6. srca_readonly: can read the public views and nothing else. NOLOGIN until
-- someone gives it a password (it then needs only these grants).
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'srca_readonly') THEN
    CREATE ROLE srca_readonly NOLOGIN;
  END IF;
END
$$;
DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO srca_readonly', current_database());
END
$$;
GRANT USAGE ON SCHEMA public TO srca_readonly;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM srca_readonly;
GRANT SELECT ON public_impact_stats, public_pillar_stats, public_map_pins, publishable_media,
  public_businesses, public_partners, public_leadership, public_documents, public_content
  TO srca_readonly;
