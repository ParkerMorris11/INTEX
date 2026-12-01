-- Manual-only seed reproducing SR&C's Nov 2026 baseline numbers strictly from
-- approved field_entries (zero hardcoded UI metrics).
-- Run once on purpose (npm run db:seed); NEVER run automatically on deploy.
--
-- Target Nov 2026 totals from SR&C client deck (Slide 3):
--   * 105 WASH stations built serving 450+ people
--   * 977 children in school through school fees
--   * 110 local staff employed (latest approved snapshot per active crew/business)
--   * 65 widows and single mothers receiving food support
-- Note: Exact provincial breakdown of the 105 WASH stations and 977 students is
-- not specified in client docs; baseline entries below record them under Honiara
-- HQ & provincial program rollups until SR&C confirms province splits.

BEGIN;

-- 1. All 9 Solomon Islands provinces + Honiara (10 rows)
INSERT INTO provinces (code, name, center_lat, center_lng, display_order) VALUES
  ('HN', 'Honiara',              -9.433300, 159.950000,  1),
  ('GU', 'Guadalcanal',          -9.577300, 160.145600,  2),
  ('ML', 'Malaita',              -8.990000, 160.910000,  3),
  ('WE', 'Western',              -8.128000, 157.427800,  4),
  ('CH', 'Choiseul',             -7.050100, 156.951100,  5),
  ('IS', 'Isabel',               -8.059200, 159.144700,  6),
  ('CE', 'Central',              -9.094700, 160.169400,  7),
  ('RB', 'Rennell and Bellona', -11.613100, 160.169400,  8),
  ('MK', 'Makira-Ulawa',        -10.573700, 161.809700,  9),
  ('TE', 'Temotu',              -10.686900, 166.062400, 10)
ON CONFLICT (code) DO NOTHING;

-- 2. Three official SR&C pillars
INSERT INTO pillars (slug, name, icon_key, short_description, display_order) VALUES
  ('education', 'Education', 'book-open',
   'Keeping children and youth in school (Nursery through Form 7) with school fees, supplies, and mentoring.', 1),
  ('basic-human-needs', 'Clean Water & Shelter', 'droplet',
   'Building household WASH stations (water tank, toilet, shower, sink), cyclone-safe home repairs, and widow food support.', 2),
  ('job-creation', 'Job Creation', 'briefcase',
   'A job first, then a business: employing local staff and launching community-run pilot enterprises.', 3)
ON CONFLICT (slug) DO NOTHING;

-- 3. FX conversion lookup (USD everywhere in reporting; SBD rate marked as assumption)
INSERT INTO currency_rates (currency_code, rate_to_usd, effective_date, source_note) VALUES
  ('USD', 1.000000, '2026-11-30', 'Base reporting currency (USD)'),
  ('SBD', 0.119048, '2026-11-30', 'Team assumption (~8.4 SBD = 1 USD; verify rate before final report)')
ON CONFLICT (currency_code) DO NOTHING;

-- 4. Core programs & pilot businesses (Slide 3–7 facts only; no invented revenue)
INSERT INTO projects_businesses (pillar_id, province_id, record_kind, name, summary, sustainability_status, is_active, is_public, display_order)
SELECT p.pillar_id, pr.province_id, v.kind, v.name, v.summary, v.status, TRUE, TRUE, v.ord
FROM (VALUES
  ('basic-human-needs', 'HN', 'project',  'Household WASH Stations Program',
   'Complete household water tank, toilet, shower, and sink built by local SR&C crews.', 'Ongoing Program', 1),
  ('education',         'HN', 'project',  'School Fee & Essentials Assistance',
   'School fees (Nursery to Form 7), uniforms, books, and BYU Pathway mentoring.', 'Ongoing Program', 2),
  ('basic-human-needs', 'HN', 'project',  'Widow & Single Mother Food Support',
   'Essential food support for widows and single mothers without family income.', 'Ongoing Program', 3),
  ('basic-human-needs', 'GU', 'project',  'Cyclone-Safe Home Repairs',
   'Repairing and reinforcing homes for widows, elderly, and single-parent families.', 'Ongoing Program', 4),
  ('job-creation',      'HN', 'business', 'SR&C Honiara Operations & Construction Crew',
   'Local Solomon Islands staff building WASH stations, repairing homes, and coordinating programs.', 'Active Operations', 5),
  ('job-creation',      'HN', 'business', 'Café & Shave Ice Shop (Pilot)',
   'Women-led 6-month pilot evaluating locations in Honiara (Pematina Plaza or port).', 'Pilot / Planning', 6),
  ('job-creation',      'GU', 'business', 'Farming & Gardens Enterprise (Pilot)',
   '6-month pilot raising chickens, pigs, and crops for local markets.', 'Pilot / Planning', 7),
  ('job-creation',      'MK', 'business', 'HER Project Partnership (Possible Pilot)',
   'Proposed World Vision collaboration producing reusable sanitary pads and menstrual health education in Makira.', 'Exploring Pilot', 8)
) AS v(pillar_slug, prov_code, kind, name, summary, status, ord)
JOIN pillars p ON p.slug = v.pillar_slug
JOIN provinces pr ON pr.code = v.prov_code
ON CONFLICT (name) DO NOTHING;

-- 5. Approved baseline field_entries reproducing exact Nov 2026 numbers
--    Uses fixed deterministic UUIDs so re-running seed never duplicates rows.
WITH admin_user AS (
  SELECT user_id FROM users ORDER BY user_id ASC LIMIT 1
)
INSERT INTO field_entries (
  client_submission_id, project_business_id, entry_type, entry_date,
  wash_stations_built, people_served, encounter_type,
  students_supported, widows_supported, active_employees,
  currency_code, note, recorded_by, recorded_at,
  review_status, reviewed_by, reviewed_at, is_public
)
SELECT
  v.sub_id::uuid,
  pb.project_business_id,
  v.entry_type,
  DATE '2026-11-30',
  v.wash_stations,
  v.people_served,
  v.encounter_type,
  v.students,
  v.widows,
  v.employees,
  'USD',
  v.note,
  u.user_id,
  TIMESTAMPTZ '2026-11-30 12:00:00+11',
  'approved',
  u.user_id,
  TIMESTAMPTZ '2026-11-30 12:05:00+11',
  TRUE
FROM admin_user u
CROSS JOIN (VALUES
  ('00000000-0000-4000-8000-000000000101', 'Household WASH Stations Program',
   'wash_station', 105, 450, 'unique_individuals', NULL, NULL, NULL,
   'Nov 2026 verified baseline: 105 WASH stations built serving 450+ people.'),
  ('00000000-0000-4000-8000-000000000102', 'School Fee & Essentials Assistance',
   'school_fee', NULL, 977, 'unique_individuals', 977, NULL, NULL,
   'Nov 2026 verified baseline: 977 children and youth kept in school.'),
  ('00000000-0000-4000-8000-000000000103', 'SR&C Honiara Operations & Construction Crew',
   'business_metrics', NULL, NULL, NULL, NULL, NULL, 110,
   'Nov 2026 verified baseline: 110 local Solomon Islands staff employed.'),
  ('00000000-0000-4000-8000-000000000104', 'Widow & Single Mother Food Support',
   'food_support', NULL, 65, 'unique_individuals', NULL, 65, NULL,
   'Nov 2026 verified baseline: 65 widows and single mothers receiving food support.')
) AS v(sub_id, pb_name, entry_type, wash_stations, people_served, encounter_type, students, widows, employees, note)
JOIN projects_businesses pb ON pb.name = v.pb_name
ON CONFLICT (client_submission_id) DO NOTHING;

COMMIT;
