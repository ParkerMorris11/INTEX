-- =============================================================================
-- seeds/01_reference.sql  —  Reference data the app cannot work without:
-- permission keys, system roles, pillars, projects/businesses, currency rate,
-- support types, email templates.
--
-- Every insert is "ON CONFLICT DO NOTHING" (or guarded by NOT EXISTS), so
-- running the seed twice changes nothing and never overwrites staff edits.
-- Run through seed.js (wraps both seed files in one transaction).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- The 8 atomic permission keys (exact strings the code checks).
-- -----------------------------------------------------------------------------
INSERT INTO permissions (permission_key, category, label, description) VALUES
  ('field:submit_own',    'Field Data',  'Submit & Edit Own Field Entries',    'Submit new field records and edit own unapproved or returned submissions.'),
  ('field:review_all',    'Field Data',  'Review & Approve All Field Entries', 'View all staff field submissions, approve/return entries, and resolve sync conflicts.'),
  ('cms:edit',            'Website CMS', 'Edit Website Content (Drafts)',      'Edit public pages, stories, businesses, media, and section ordering as drafts.'),
  ('cms:publish',         'Website CMS', 'Publish Website Content',            'Publish saved drafts live, manage public visibility, and roll back version history.'),
  ('consent:manage',      'Privacy',     'Manage Consent & Withdrawals',       'View private beneficiary/guardian consent records and withdraw public media.'),
  ('crm:view_general',    'CRM',         'View General Inquiries & Contacts',  'View inquiries, partners, statuses, and notes without donor financial amounts.'),
  ('crm:view_financials', 'CRM',         'View Donor Financials & Export CSV', 'View donor giving ranges, financial summaries, and export CRM data to CSV.'),
  ('roles:manage',        'Governance',  'Manage Users & Custom Roles',        'Create/deactivate staff accounts, reset MFA, and create or assign roles.')
ON CONFLICT (permission_key) DO NOTHING;

-- -----------------------------------------------------------------------------
-- System roles: James's six + "Viewer" (read-only, missing from his spec).
-- brief_alias maps them to the case brief: admin / editor / viewer (+ field).
-- -----------------------------------------------------------------------------
INSERT INTO roles (role_name, description, is_system_role, brief_alias) VALUES
  ('Master / Super Admin',    'Full unrestricted access to all admin, CMS, field review, financial CRM, and role controls.', TRUE, 'admin'),
  ('Role & User Admin',       'Manages staff user accounts, MFA resets, and custom role definitions.',                       TRUE, NULL),
  ('Website & Content Admin', 'Edits and publishes website pages, manages consent, and views general inquiries without donor financials.', TRUE, 'editor'),
  ('Field Publisher',         'Submits and reviews all field entries, verifies consent, and publishes content live.',        TRUE, NULL),
  ('Field Reviewer',          'Submits own field entries and reviews/approves all staff field submissions.',                 TRUE, NULL),
  ('Field Worker',            'Submits and edits own field entries via the low-bandwidth field app. Blocked from /admin.',   TRUE, 'field'),
  ('Viewer',                  'Read-only: can look at general inquiries and the dashboard but cannot change anything.',      TRUE, 'viewer')
ON CONFLICT (role_name) DO NOTHING;

-- Role → permission grants, written as (role name, permission key) pairs so
-- they read like the spec's table.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM (VALUES
  -- Master / Super Admin gets all 8
  ('Master / Super Admin', 'field:submit_own'),
  ('Master / Super Admin', 'field:review_all'),
  ('Master / Super Admin', 'cms:edit'),
  ('Master / Super Admin', 'cms:publish'),
  ('Master / Super Admin', 'consent:manage'),
  ('Master / Super Admin', 'crm:view_general'),
  ('Master / Super Admin', 'crm:view_financials'),
  ('Master / Super Admin', 'roles:manage'),
  ('Role & User Admin',       'roles:manage'),
  ('Website & Content Admin', 'cms:edit'),
  ('Website & Content Admin', 'cms:publish'),
  ('Website & Content Admin', 'consent:manage'),
  ('Website & Content Admin', 'crm:view_general'),
  ('Field Publisher', 'field:submit_own'),
  ('Field Publisher', 'field:review_all'),
  ('Field Publisher', 'cms:edit'),
  ('Field Publisher', 'cms:publish'),
  ('Field Publisher', 'consent:manage'),
  ('Field Reviewer', 'field:submit_own'),
  ('Field Reviewer', 'field:review_all'),
  ('Field Worker', 'field:submit_own'),
  -- Viewer: only the one "view" key. CRM write actions (owner, status, notes)
  -- should not be allowed by crm:view_general alone — see db/README.md.
  ('Viewer', 'crm:view_general')
) AS g(role_name, permission_key)
JOIN roles r       ON r.role_name = g.role_name
JOIN permissions p ON p.permission_key = g.permission_key
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------------------------------
-- Pillars (SR&C's three areas of work).
-- -----------------------------------------------------------------------------
INSERT INTO pillars (slug, name, icon_key, short_description, display_order) VALUES
  ('education',           'Education',             'book-open', 'School fees, uniforms, books and mentoring so Solomon Islands children stay in school.', 1),
  ('clean-water-shelter', 'Clean Water & Shelter', 'droplet',   'WASH stations at members'' homes, cyclone-resilient repairs, and food support for widows and single mothers.', 2),
  ('job-creation',        'Job Creation',          'briefcase', '"A job first, then a business": local jobs today and community businesses that can sustain themselves.', 3)
ON CONFLICT (slug) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Programs and pilot businesses.
--
-- Only facts SR&C has given us (kickoff, Nov 2026). SR&C started in 2025 and
-- has not told us a start date for any program, so start_date is left empty
-- rather than guessed. The cafe and farming pilots are still being planned:
-- status "Pilot (planning)", no start date, no map location (the cafe site is
-- still being scouted), and no staff or revenue numbers anywhere in the seed.
--
-- Map locations: the programs use one generalized point in Honiara, where
-- SR&C is based. It is NOT where any home, school or station is. Field
-- entries with their own GPS are rounded by the public_map_pins view.
--
-- "SR&C local staff (whole organization)" is a bookkeeping row, not a
-- program: it holds the 110 local staff SR&C reported, because SR&C has not
-- split that number by program. It is not public and not on the map. Staff
-- can send a new "Business numbers" entry against it when the total changes.
-- -----------------------------------------------------------------------------
-- Public rows also get their published_* copy (migration 018): public pages
-- read only that copy. ON CONFLICT DO NOTHING leaves existing rows alone.
INSERT INTO projects_businesses
  (pillar_id, record_kind, slug, name, province_or_area, summary, start_date,
   sustainability_status, public_latitude, public_longitude, is_active, is_public, display_order,
   draft_is_public, published_name, published_summary, published_pillar_id, published_area,
   published_sustainability_status, published_latitude, published_longitude,
   published_is_active, published_display_order, published_at)
SELECT pl.id, v.record_kind, v.slug, v.name, v.area, v.summary, NULL,
       v.status, v.lat, v.lng, TRUE, v.is_public, v.display_order,
       v.is_public,
       CASE WHEN v.is_public THEN v.name END, CASE WHEN v.is_public THEN v.summary END,
       CASE WHEN v.is_public THEN pl.id END, CASE WHEN v.is_public THEN v.area END,
       CASE WHEN v.is_public THEN v.status END,
       CASE WHEN v.is_public THEN v.lat END, CASE WHEN v.is_public THEN v.lng END,
       CASE WHEN v.is_public THEN TRUE END, CASE WHEN v.is_public THEN v.display_order END,
       CASE WHEN v.is_public THEN NOW() END
FROM (VALUES
  ('clean-water-shelter', 'project',  'wash-stations', 'WASH Stations Program',
   'Solomon Islands', 'Water tank, toilet, shower and sink built at members'' homes by local SR&C crews.',
   'Ongoing', -9.43::numeric, 159.95::numeric, TRUE, 1),
  ('clean-water-shelter', 'project',  'home-repairs', 'Cyclone-Resilient Home Repairs',
   'Solomon Islands', 'Repairs that help widows, elderly members and single parents stay safe through cyclone season.',
   'Ongoing', -9.43, 159.95, TRUE, 2),
  ('clean-water-shelter', 'project',  'food-support', 'Widows & Single Mothers Food Support',
   'Solomon Islands', 'Food support for widows and single mothers in SR&C communities.',
   'Ongoing', -9.43, 159.95, TRUE, 3),
  ('education',           'project',  'school-fees', 'School Fees Program',
   'Honiara and outer islands', 'School fees, uniforms, books and supplies, plus academic and spiritual mentoring (Nursery through Form 7).',
   'Ongoing', -9.43, 159.95, TRUE, 1),
  ('job-creation',        'business', 'cafe-pilot', 'Café & Shave Ice Pilot',
   'Honiara (site being scouted)', 'A planned 6-month pilot led by SR&C''s women''s team to test whether a small café can sustain itself.',
   'Pilot (planning)', NULL, NULL, TRUE, 1),
  ('job-creation',        'business', 'farming-pilot', 'Farming & Gardens Pilot',
   'Solomon Islands (site to be decided)', 'A planned 6-month pilot raising chickens, pigs and crops for local markets.',
   'Pilot (planning)', NULL, NULL, TRUE, 2),
  ('job-creation',        'project',  'srca-staff-total', 'SR&C local staff (whole organization)',
   'Solomon Islands', 'Holds the organization-wide local staff count. Not a program and not shown publicly.',
   NULL, NULL, NULL, FALSE, 99)
) AS v(pillar_slug, record_kind, slug, name, area, summary, status, lat, lng, is_public, display_order)
JOIN pillars pl ON pl.slug = v.pillar_slug
ON CONFLICT (slug) DO NOTHING;

-- Databases seeded before this cleanup got made-up start dates (2021-2023,
-- before SR&C existed) and made-up pilot sites. Clear them, but only where
-- the row still holds exactly the old seed value, so a real date or place an
-- admin typed in later is never touched.
UPDATE projects_businesses SET start_date = NULL
 WHERE (slug, start_date) IN (('wash-stations', DATE '2022-01-01'), ('home-repairs', DATE '2023-03-01'),
                              ('food-support', DATE '2023-06-01'), ('school-fees', DATE '2021-01-01'),
                              ('cafe-pilot', DATE '2026-08-01'), ('farming-pilot', DATE '2026-06-01'));
UPDATE projects_businesses
   SET sustainability_status = 'Pilot (planning)', public_latitude = NULL, public_longitude = NULL
 WHERE slug IN ('cafe-pilot', 'farming-pilot') AND sustainability_status = 'Pilot';
UPDATE projects_businesses
   SET summary = 'A planned 6-month pilot raising chickens, pigs and crops for local markets.'
 WHERE slug = 'farming-pilot'
   AND summary = 'Market-garden farming pilot that trains and employs local members.';
-- Old seed areas SR&C never gave us (only "Honiara and outer islands" for
-- schools is from the client).
UPDATE projects_businesses pb
   SET province_or_area = v.new_area
  FROM (VALUES
    ('wash-stations', 'Guadalcanal & Malaita',          'Solomon Islands'),
    ('home-repairs',  'Honiara',                        'Solomon Islands'),
    ('food-support',  'Honiara',                        'Solomon Islands'),
    ('school-fees',   'Honiara, Guadalcanal & Malaita', 'Honiara and outer islands'),
    ('cafe-pilot',    'Honiara',                        'Honiara (site being scouted)'),
    ('farming-pilot', 'Guadalcanal Plains',             'Solomon Islands (site to be decided)')
  ) AS v(slug, old_area, new_area)
 WHERE pb.slug = v.slug AND pb.province_or_area = v.old_area;

-- -----------------------------------------------------------------------------
-- Currency (decision D4): money is SHOWN in USD only. SBD receipts are
-- converted with this one dated rate, which is our stated assumption.
-- -----------------------------------------------------------------------------
INSERT INTO currency_rates (currency_code, usd_per_unit, as_of_date, source_note) VALUES
  ('USD', 1.000000, '2026-11-30', 'Base currency.'),
  ('SBD', 0.119048, '2026-11-30', 'Team assumption: about 8.4 SBD = 1 USD (service pitch). Verify before handoff.')
ON CONFLICT (currency_code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Support types offered on the Get Involved form.
-- -----------------------------------------------------------------------------
INSERT INTO support_types (support_key, label, display_order) VALUES
  ('one_time_gift',        'Interested in a one-time gift',     1),
  ('recurring_gift',       'Interested in giving regularly',     2),
  ('grant_funding',        'Grant or foundation funding', 3),
  ('business_partnership', 'Business partnership',      4),
  ('student_project',      'University student project', 5),
  ('mentoring',            'Mentoring or volunteering', 6),
  ('in_kind',              'In-kind donation',          7)
ON CONFLICT (support_key) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Reply templates (staff can edit these in the admin site).
-- -----------------------------------------------------------------------------
INSERT INTO email_templates (template_key, inquiry_type, subject, body_text) VALUES
  ('auto_reply_receipt', NULL, 'We received your message — SR&C',
   E'Hi {{first_name}},\n\nThank you for reaching out to Solomon Rise & Care. We received your message and a member of our team will reply within 5 business days.\n\nSR&C\nsrca.life'),
  ('first_reply_donor', 'donor', 'Thank you for your interest in supporting SR&C',
   E'Hi {{first_name}},\n\nThank you for your interest in supporting SR&C''s work in the Solomon Islands. I''d love to share how gifts are used for WASH stations and school fees, and answer any questions.\n\nWarmly,\n{{staff_name}}'),
  ('first_reply_university', 'university', 'Partnering with SR&C on a student project',
   E'Hi {{first_name}},\n\nThank you for your interest in a university partnership. Our open challenges are listed on our Get Involved page; I''d be glad to set up a short call to talk about fit.\n\nBest,\n{{staff_name}}'),
  ('first_reply_general', NULL, 'Thanks for contacting SR&C',
   E'Hi {{first_name}},\n\nThank you for contacting Solomon Rise & Care. {{staff_name}} here — I''m following up on your {{inquiry_type}} inquiry.\n\nBest,\n{{staff_name}}')
ON CONFLICT (template_key) DO NOTHING;
