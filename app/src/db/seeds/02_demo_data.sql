-- =============================================================================
-- seeds/02_demo_data.sql  —  Demo logins, the Nov 2026 baseline field data,
-- triage rules, CMS text, and sample CRM records.
--
-- Safe to re-run: every insert skips rows that already exist. In AWS it runs
-- on each deploy via npm run db:bootstrap; the seed logins' passwords and
-- roles are only (re)applied when SEED_PASSWORD changes (see below).
--
-- BASELINE: SR&C's verified Nov 2026 numbers, and nothing else:
--   105 WASH stations serving 450+ people   (stored as 450, the "at least" figure)
--   977 children in school
--    65 widows & single mothers given food support
--   110 local staff
-- Each is ONE approved entry holding SR&C's total. SR&C has not split these
-- by area, program or month, so we don't either: no made-up regional split,
-- no made-up GPS points, no made-up hours or revenue. The pilots are still
-- being planned, so they have no staff or revenue entries at all.
-- The entry date 2026-11-20 is the day the team recorded the figures; it is
-- what the public "As of" label shows.
--
-- Everything else in this file (review-queue entries, the story, CRM people,
-- university challenges) is DEMO data for testing and grading. Those rows say
-- "DEMO" or use example.org-style addresses so no one mistakes them for SR&C
-- facts.
--
-- Nothing on the public site is hardcoded; approve another entry and the
-- numbers move.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Demo users for graders. There is NO password in this file (the repo is
-- public). seed.js / bootstrap.js hash SEED_PASSWORD with bcrypt and pass the
-- hash in the transaction-local setting srca.demo_password_hash; bootstrap only
-- does that when SEED_PASSWORD changed, so a redeploy never undoes a password
-- change or a role revocation.
-- Without the setting (e.g. this file run by hand in psql) the five users are
-- still created, so the demo rows below have their authors, but with an
-- unusable hash ('!' never matches bcrypt): nobody can sign in as them, and no
-- roles are granted, until a password is set. To set one by hand:
--   PGOPTIONS="-c srca.demo_password_hash=<bcrypt hash>" psql -f ...
-- MFA is NOT enrolled yet (totp_secret NULL): each grader sets it up once on
-- first sign-in.
-- -----------------------------------------------------------------------------
INSERT INTO users (email, full_name, password_hash, mfa_enabled)
SELECT v.email, v.full_name,
       COALESCE(NULLIF(current_setting('srca.demo_password_hash', TRUE), ''), '!no-password-set'),
       FALSE
FROM (VALUES
  ('admin@srca.life',    'Demo Admin'),
  ('editor@srca.life',   'Demo Editor'),
  ('viewer@srca.life',   'Demo Viewer'),
  ('field@srca.life',    'Demo Field Officer'),
  ('reviewer@srca.life', 'Demo Field Reviewer')
) AS v(email, full_name)
ON CONFLICT (email) DO NOTHING;

-- Roles only come with a password (see above): an ordinary re-run must not
-- give back a role an admin removed.
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM (VALUES
  ('admin@srca.life',    'Master / Super Admin'),     -- brief: admin
  ('editor@srca.life',   'Website & Content Admin'),  -- brief: editor
  ('viewer@srca.life',   'Viewer'),                   -- brief: viewer
  ('field@srca.life',    'Field Worker'),             -- field-only: /login → /field, /admin → 403
  ('reviewer@srca.life', 'Field Reviewer')            -- approves field entries
) AS v(email, role_name)
JOIN users u ON u.email = v.email
JOIN roles r ON r.role_name = v.role_name
WHERE COALESCE(current_setting('srca.demo_password_hash', TRUE), '') <> ''
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------------------------------
-- Field entries. Fixed client_submission_id UUIDs make the seed idempotent.
-- Approved baseline rows were recorded by the field officer and approved by
-- the reviewer. Exact GPS here is private; the public map rounds it.
-- -----------------------------------------------------------------------------
INSERT INTO field_entries
  (client_submission_id, pillar_id, project_id, entry_type, entry_date,
   units_count, people_served, encounter_type, active_employees, hours_worked,
   monthly_revenue, receipt_amount, currency_code, latitude, longitude, location_note, notes,
   recorded_by, recorded_at, review_status,
   approved_at, approved_by, returned_at, returned_by, reviewer_note, is_public)
SELECT v.uuid::uuid, pb.pillar_id, pb.id, v.entry_type, v.entry_date::date,
       v.units, v.people, v.encounter, v.employees, v.hours,
       v.revenue, v.receipt, 'SBD', v.lat, v.lng, v.location_note, v.notes,
       fu.id, (v.entry_date::date + TIME '09:00') AT TIME ZONE 'Pacific/Guadalcanal', v.review_status,
       CASE WHEN v.review_status = 'approved' THEN TIMESTAMPTZ '2026-11-25 10:00+11' END,
       CASE WHEN v.review_status = 'approved' THEN ru.id END,
       CASE WHEN v.review_status = 'returned' THEN TIMESTAMPTZ '2026-11-27 14:00+11' END,
       CASE WHEN v.review_status = 'returned' THEN ru.id END,
       v.reviewer_note,
       v.is_public
FROM (VALUES
  -- uuid, project, type, date, units, people, encounter, employees, hours, revenue, receipt, lat, lng, location_note, notes, review_status, reviewer_note, is_public
  -- ---- Verified Nov 2026 baseline (one total each) ------------------------
  ('00000000-0000-4000-8000-000000000101', 'wash-stations',    'wash_station',     '2026-11-20', 105, 450, 'unique_individuals', NULL::int, NULL::numeric, NULL::numeric, NULL::numeric, NULL::numeric, NULL::numeric, 'Solomon Islands (whole program)', 'Baseline: SR&C reported 105 WASH stations serving 450+ people (Nov 2026). Not split by area.', 'approved', NULL, TRUE),
  ('00000000-0000-4000-8000-000000000201', 'school-fees',      'school_fees',      '2026-11-20', NULL, 977, 'unique_individuals', NULL, NULL, NULL, NULL, NULL, NULL, 'Honiara and outer islands', 'Baseline: SR&C reported 977 children in school (Nov 2026).', 'approved', NULL, FALSE),
  ('00000000-0000-4000-8000-000000000301', 'food-support',     'food_support',     '2026-11-20', NULL, 65, 'unique_individuals', NULL, NULL, NULL, NULL, NULL, NULL, 'Solomon Islands', 'Baseline: SR&C reported 65 widows and single mothers given food support (Nov 2026).', 'approved', NULL, FALSE),
  ('00000000-0000-4000-8000-000000000401', 'srca-staff-total', 'business_metrics', '2026-11-20', NULL, NULL, NULL, 110, NULL, NULL, NULL, NULL, NULL, 'Solomon Islands', 'Baseline: SR&C reported about 110 local staff (Nov 2026). Whole organization, not split by program.', 'approved', NULL, FALSE),
  -- ---- DEMO review-queue rows (made up for testing; NOT counted until approved)
  ('00000000-0000-4000-8000-000000000501', 'wash-stations', 'wash_station', '2026-11-28', 2, 9, 'unique_individuals', NULL, NULL, NULL, NULL, -9.433100, 159.962000, 'DEMO place', 'DEMO entry (made up for testing): two new stations finished.', 'pending', NULL, FALSE),
  ('00000000-0000-4000-8000-000000000502', 'school-fees', 'school_fees', '2026-11-26', NULL, 6, 'unique_individuals', NULL, NULL, NULL, 2100, -9.428500, 159.950200, 'DEMO place', 'DEMO entry (made up for testing): term fees paid, receipt photo on the phone.', 'returned', 'Receipt total does not match 6 students — please check the amount and resubmit.', FALSE),
  ('00000000-0000-4000-8000-000000000503', 'wash-stations', 'story', '2026-11-29', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DEMO place', 'DEMO story (made up for testing): a mother says the new water tank means her children no longer walk to the river before school.', 'pending', NULL, FALSE)
) AS v(uuid, project_slug, entry_type, entry_date, units, people, encounter, employees, hours, revenue, receipt,
       lat, lng, location_note, notes, review_status, reviewer_note, is_public)
JOIN projects_businesses pb ON pb.slug = v.project_slug
JOIN users fu ON fu.email = 'field@srca.life'
JOIN users ru ON ru.email = 'reviewer@srca.life'
ON CONFLICT (client_submission_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Databases seeded BEFORE this cleanup got an invented regional split, made-up
-- GPS points, hours and pilot revenue. Bring them in line with the rows above.
-- Every statement matches the old seed values exactly (fixed seed UUIDs plus
-- the old numbers), so real entries and later staff edits are never touched.
-- On a fresh database none of these match anything.
-- -----------------------------------------------------------------------------
DELETE FROM field_entries
 WHERE client_submission_id IN (
   '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000103',
   '00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000202',
   '00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000302',
   '00000000-0000-4000-8000-000000000402', '00000000-0000-4000-8000-000000000403',
   '00000000-0000-4000-8000-000000000404', '00000000-0000-4000-8000-000000000405',
   '00000000-0000-4000-8000-000000000406');

UPDATE field_entries
   SET units_count = 105, people_served = 450, entry_date = DATE '2026-11-20', latitude = NULL, longitude = NULL,
       location_note = 'Solomon Islands (whole program)',
       notes = 'Baseline: SR&C reported 105 WASH stations serving 450+ people (Nov 2026). Not split by area.'
 WHERE client_submission_id = '00000000-0000-4000-8000-000000000101' AND units_count = 30 AND people_served = 131;
UPDATE field_entries
   SET people_served = 977, entry_date = DATE '2026-11-20', latitude = NULL, longitude = NULL,
       location_note = 'Honiara and outer islands',
       notes = 'Baseline: SR&C reported 977 children in school (Nov 2026).'
 WHERE client_submission_id = '00000000-0000-4000-8000-000000000201' AND people_served = 412;
UPDATE field_entries
   SET people_served = 65, entry_date = DATE '2026-11-20', location_note = 'Solomon Islands',
       notes = 'Baseline: SR&C reported 65 widows and single mothers given food support (Nov 2026).'
 WHERE client_submission_id = '00000000-0000-4000-8000-000000000301' AND people_served = 40;
UPDATE field_entries fe
   SET project_id = pb.id, pillar_id = pb.pillar_id, active_employees = 110, hours_worked = NULL,
       location_note = 'Solomon Islands',
       notes = 'Baseline: SR&C reported about 110 local staff (Nov 2026). Whole organization, not split by program.'
  FROM projects_businesses pb
 WHERE pb.slug = 'srca-staff-total'
   AND fe.client_submission_id = '00000000-0000-4000-8000-000000000401' AND fe.active_employees = 48;
UPDATE field_entries
   SET notes = 'DEMO entry (made up for testing): ' || notes, location_note = 'DEMO place'
 WHERE client_submission_id IN ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000502',
                                '00000000-0000-4000-8000-000000000503')
   AND notes NOT LIKE 'DEMO%';

-- DEMO consent for the DEMO story (adult; given on the phone at capture time).
INSERT INTO consent_records (field_entry_id, person_name, is_minor, permitted_uses, recorded_by, recorded_at)
SELECT fe.id, 'DEMO Community Member', FALSE, 'website_and_donor_reports', fe.recorded_by, fe.recorded_at
FROM field_entries fe
WHERE fe.client_submission_id = '00000000-0000-4000-8000-000000000503'
  AND NOT EXISTS (SELECT 1 FROM consent_records cr WHERE cr.field_entry_id = fe.id);

-- -----------------------------------------------------------------------------
-- Triage rules (the $0 default routing). Only users with CRM access own
-- inquiries: the admin owns money conversations, the editor owns the rest.
-- -----------------------------------------------------------------------------
INSERT INTO triage_rules (inquiry_type, pillar_id, owner_user_id, partnership_fit, priority, notes)
SELECT v.inquiry_type, pl.id, u.id, v.fit, v.priority, v.notes
FROM (VALUES
  ('donor',            NULL,           'admin@srca.life',  'high_fit',            10, 'Donors go to the admin, who can see giving ranges.'),
  ('funder',           NULL,           'admin@srca.life',  'high_fit',            10, 'Foundations and grant makers.'),
  ('business',         'job-creation', 'admin@srca.life',  'high_fit',            20, 'Business partners for the job-creation pilots.'),
  ('business',         NULL,           'editor@srca.life', 'standard',            30, 'Other business inquiries.'),
  ('university',       NULL,           'editor@srca.life', 'standard',            30, 'University student projects (see the challenge board).'),
  ('volunteer_mentor', NULL,           'editor@srca.life', 'standard',            40, 'Volunteers and mentors.'),
  (NULL,               NULL,           'editor@srca.life', 'needs_clarification', 999, 'Catch-all: anything no other rule matches.')
) AS v(inquiry_type, pillar_slug, owner_email, fit, priority, notes)
JOIN users u ON u.email = v.owner_email
LEFT JOIN pillars pl ON pl.slug = v.pillar_slug
ON CONFLICT ON CONSTRAINT triage_rules_one_per_pair DO NOTHING;

-- ai_settings: the row already exists from migration 006; make sure it is
-- there and leave whatever an admin set alone.
INSERT INTO ai_settings (id, ai_enabled) VALUES (1, FALSE) ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- CMS: Home and About sections. Each has published text (what the public
-- sees). home/impact_intro also has a newer DRAFT, so the editor demo shows a
-- pending change and the dashboard's "Unpublished Drafts" counter is 1.
-- -----------------------------------------------------------------------------
INSERT INTO cms_sections
  (page_slug, section_key, display_order, draft_title, draft_body, draft_cta_label, draft_cta_url,
   published_title, published_body, published_cta_label, published_cta_url, published_at, published_by, updated_by)
SELECT v.page_slug, v.section_key, v.display_order,
       v.draft_title, v.draft_body, v.cta_label, v.cta_url,
       v.pub_title, v.pub_body, v.cta_label, v.cta_url,
       TIMESTAMPTZ '2026-11-25 09:00+00', u.id, u.id
FROM (VALUES
  ('home', 'hero', 1,
   'Rising together in the Solomon Islands',
   'Solomon Rise & Care helps families with clean water, school fees, and local jobs — tracked in the field and shared openly.',
   'Rising together in the Solomon Islands',
   'Solomon Rise & Care helps families with clean water, school fees, and local jobs — tracked in the field and shared openly.',
   'Get involved', '/get-involved'),
  ('home', 'impact_intro', 2,
   'Every number here comes from approved field reports',
   'Our field officers record each WASH station, school-fee payment and food delivery on their phones, even without signal. Staff check every entry before it counts. The totals below update on their own, with the date they were last confirmed.',
   'Our impact, verified in the field',
   'Every number on this page comes from field reports our staff have reviewed and approved.',
   NULL, NULL),
  ('about', 'story', 1,
   'Who we are',
   'Solomon Rise & Care (SR&C) is a Solomon Islands nonprofit with about 110 local staff. We work in three areas: education, clean water and shelter, and job creation.',
   'Who we are',
   'Solomon Rise & Care (SR&C) is a Solomon Islands nonprofit with about 110 local staff. We work in three areas: education, clean water and shelter, and job creation.',
   NULL, NULL),
  ('about', 'approach', 2,
   'A job first, then a business',
   'We hire locally first — our WASH crews and mentors are community members. Next we are planning small pilots, a café and a farm, to test businesses that can sustain themselves.',
   'A job first, then a business',
   'We hire locally first — our WASH crews and mentors are community members. Next we are planning small pilots, a café and a farm, to test businesses that can sustain themselves.',
   'See our work', '/our-work')
) AS v(page_slug, section_key, display_order, draft_title, draft_body, pub_title, pub_body, cta_label, cta_url)
JOIN users u ON u.email = 'editor@srca.life'
ON CONFLICT (page_slug, section_key) DO NOTHING;

-- One publish snapshot per section, so version history is not empty.
INSERT INTO cms_revisions (section_id, revision_kind, snapshot_json, saved_by, revision_note, created_at)
SELECT s.id, 'publish',
       jsonb_build_object('title', s.published_title, 'body', s.published_body,
                          'cta_label', s.published_cta_label, 'cta_url', s.published_cta_url,
                          'media_id', s.published_media_id),
       s.published_by, 'Initial published copy (seed)', s.published_at
FROM cms_sections s
WHERE s.published_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM cms_revisions r WHERE r.section_id = s.id);

-- -----------------------------------------------------------------------------
-- University challenge board.
-- -----------------------------------------------------------------------------
INSERT INTO university_challenges (pillar_id, title, problem_statement, desired_outcome, eligibility, funding_info, created_by)
SELECT pl.id, v.title, v.problem, v.outcome, v.eligibility, v.funding, u.id
FROM (VALUES
  ('clean-water-sanitation', 'Low-cost water quality checks for WASH stations',
   'DEMO challenge (for SR&C to confirm): a simple way for crews to check tank water quality after installation.',
   'A test routine under US$5 per station that a field officer can run and log on a phone.',
   'Undergraduate or graduate teams; remote work with one optional field visit.',
   'Travel support discussed case by case (handled offline).'),
  ('job-creation', 'Offline bookkeeping for the café pilot',
   'DEMO challenge: the café pilot is still being planned. When it opens it will need a simple way to track sales without internet.',
   'A one-page daily tally sheet plus a monthly summary template that works without internet.',
   'Accounting, IS or business students.', NULL)
) AS v(pillar_slug, title, problem, outcome, eligibility, funding)
JOIN pillars pl ON pl.slug = v.pillar_slug
JOIN users u ON u.email = 'admin@srca.life'
WHERE NOT EXISTS (SELECT 1 FROM university_challenges c WHERE c.title = v.title);

-- -----------------------------------------------------------------------------
-- Sample CRM data (fictional people, example.org addresses).
--   * Morgan has TWO inquiries → one contact, two inquiries (normalization demo).
--   * Morgan's donor inquiry is 10 days old, status New, only the automatic
--     receipt was sent → shows as OVERDUE (5+ business days, no human reply).
-- Guarded by a check on the first contact so re-running adds nothing.
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_morgan   INTEGER;
  v_priya    INTEGER;
  v_tomasi   INTEGER;
  v_inq      INTEGER;
  v_admin    INTEGER := (SELECT id FROM users WHERE email = 'admin@srca.life');
  v_editor   INTEGER := (SELECT id FROM users WHERE email = 'editor@srca.life');
  v_water    INTEGER := (SELECT id FROM pillars WHERE slug = 'clean-water-sanitation');
  v_edu      INTEGER := (SELECT id FROM pillars WHERE slug = 'education-support');
  -- Job Creation is retired (migration 013); Tomasi's past inquiry keeps it as history.
  v_jobs     INTEGER := (SELECT id FROM pillars WHERE slug = 'job-creation');
BEGIN
  IF EXISTS (SELECT 1 FROM contacts WHERE email = 'morgan.ellis@example.org') THEN
    RETURN;
  END IF;

  INSERT INTO contacts (email, full_name, phone, organization_name, country_state, newsletter_opt_in)
  VALUES ('morgan.ellis@example.org', 'Morgan Ellis', NULL, NULL, 'Utah, USA', TRUE)
  RETURNING id INTO v_morgan;

  INSERT INTO contacts (email, full_name, organization_name, organization_role, country_state)
  VALUES ('priya.raman@example.edu', 'Priya Raman', 'Example State University', 'Faculty advisor', 'Idaho, USA')
  RETURNING id INTO v_priya;

  INSERT INTO contacts (email, full_name, organization_name, organization_role, country_state)
  VALUES ('tomasi.k@example.com', 'Tomasi Kaua', 'Pacific Example Traders', 'Owner', 'Honiara, Solomon Islands')
  RETURNING id INTO v_tomasi;

  -- 1) OVERDUE donor inquiry: 10 days old, auto-reply only.
  INSERT INTO inquiries (contact_id, inquiry_type, pillar_id, giving_range, message, consent_to_contact, source_page, status,
                         owner_user_id, triage_rule_id, partnership_fit, triaged_at,
                         auto_reply_sent_at, created_at)
  VALUES (v_morgan, 'donor', v_water, '$1,000–$5,000',
          'I would like to fund a WASH station for a family this year. How do gifts get tracked?',
          TRUE, 'get-involved', 'New', v_admin,
          (SELECT id FROM triage_rule_for('donor', v_water)), 'high_fit',
          NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days' + INTERVAL '1 minute', NOW() - INTERVAL '10 days')
  RETURNING id INTO v_inq;
  INSERT INTO inquiry_pillars (inquiry_id, pillar_id) VALUES (v_inq, v_water);
  INSERT INTO inquiry_support_types (inquiry_id, support_type_id)
    SELECT v_inq, id FROM support_types WHERE support_key = 'one_time_gift';

  -- 2) Same person, new volunteer inquiry yesterday (not overdue).
  INSERT INTO inquiries (contact_id, inquiry_type, pillar_id, message, consent_to_contact, source_page, status,
                         owner_user_id, triage_rule_id, partnership_fit, triaged_at, auto_reply_sent_at, created_at)
  VALUES (v_morgan, 'volunteer_mentor', v_edu,
          'Could I also mentor students remotely?', TRUE, 'get-involved', 'New', v_editor,
          (SELECT id FROM triage_rule_for('volunteer_mentor', v_edu)), 'standard',
          NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day')
  RETURNING id INTO v_inq;
  INSERT INTO inquiry_pillars (inquiry_id, pillar_id) VALUES (v_inq, v_edu);
  INSERT INTO inquiry_support_types (inquiry_id, support_type_id)
    SELECT v_inq, id FROM support_types WHERE support_key = 'mentoring';

  -- 3) University inquiry, 2 days old.
  INSERT INTO inquiries (contact_id, inquiry_type, pillar_id, university_program, message, consent_to_contact, source_page, status,
                         owner_user_id, triage_rule_id, partnership_fit, triaged_at, auto_reply_sent_at, created_at)
  VALUES (v_priya, 'university', v_water, 'Civil Engineering capstone',
          'Our capstone team is interested in the water quality challenge for next semester.',
          TRUE, 'get-involved', 'New', v_editor,
          (SELECT id FROM triage_rule_for('university', v_water)), 'standard',
          NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days')
  RETURNING id INTO v_inq;
  INSERT INTO inquiry_pillars (inquiry_id, pillar_id) VALUES (v_inq, v_water), (v_inq, v_edu);
  INSERT INTO inquiry_support_types (inquiry_id, support_type_id)
    SELECT v_inq, id FROM support_types WHERE support_key = 'student_project';

  -- 4) Business inquiry already answered by a human (status Contacted).
  INSERT INTO inquiries (contact_id, inquiry_type, pillar_id, message, consent_to_contact, source_page, status,
                         owner_user_id, triage_rule_id, partnership_fit, triaged_at,
                         auto_reply_sent_at, last_human_response_at, created_at)
  VALUES (v_tomasi, 'business', v_jobs,
          'We could buy produce from the farming pilot for our shop each week.',
          TRUE, 'get-involved', 'Contacted', v_admin,
          (SELECT id FROM triage_rule_for('business', v_jobs)), 'high_fit',
          NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days', NOW() - INTERVAL '5 days', NOW() - INTERVAL '6 days')
  RETURNING id INTO v_inq;
  INSERT INTO inquiry_pillars (inquiry_id, pillar_id) VALUES (v_inq, v_jobs);
  INSERT INTO inquiry_support_types (inquiry_id, support_type_id)
    SELECT v_inq, id FROM support_types WHERE support_key = 'business_partnership';
  INSERT INTO inquiry_notes (inquiry_id, author_user_id, note_kind, note_body, created_at)
  VALUES (v_inq, v_admin, 'human_reply',
          'Replied by email: introduced the farming pilot lead and suggested a call next week.',
          NOW() - INTERVAL '5 days');
END $$;
