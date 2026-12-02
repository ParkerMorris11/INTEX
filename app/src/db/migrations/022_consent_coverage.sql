-- =============================================================================
-- 022_consent_coverage.sql (IS 403 CL-C15/C16/C17)
--
-- Per-item consent coverage for photos and stories. Written by James as
-- 016_consent_coverage.sql; renumbered to 022 because 016 is Spencer's
-- 016_hybrid_design_additions (live in production). It runs after 017-021
-- on every database. Nothing in 017-021 uses the objects created here.
--
-- What it does to existing rows:
--   * consent_records gets five new columns. Existing rows get NULL, except
--     guardian_permission, which gets FALSE (constant default: no table
--     rewrite). Unknown historical consent event dates stay NULL.
--   * New, empty tables: consent_items, consent_item_subjects,
--     consent_item_revisions. There is NO backfill.
--   * GRANDFATHER RULE: a photo or story with no consent_items row keeps the
--     consent rule it had before this migration (008). Only items that have a
--     consent_items row (every new upload, or anything staff record coverage
--     for) must pass consent_website_ready(). So content that is public today
--     stays public, and withdrawing a consent still hides it.
--   * publishable_media also refuses receipts and photos whose entry is not
--     approved. The admin publish route already refused both, so no photo
--     published through the app changes.
--   * public_map_pins reads only the PUBLISHED copy of a project
--     (published_name / published_area / published lat-lng from 018), and
--     joins the project only when it is public and published. A saved draft
--     never reaches the public map.
--
-- Both views keep the exact column names, order and types they have had since
-- 008 (CREATE OR REPLACE VIEW cannot change them), so the srca_readonly grants
-- from 016_hybrid_design_additions stay in place.
-- =============================================================================

ALTER TABLE consent_records ADD COLUMN consent_given_at TIMESTAMPTZ;
ALTER TABLE consent_records ADD COLUMN consent_method VARCHAR(100);
ALTER TABLE consent_records ADD COLUMN guardian_permission BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE consent_records ADD COLUMN staff_event_key UUID UNIQUE;
ALTER TABLE consent_records ADD COLUMN staff_event_fingerprint CHAR(64);
CREATE TABLE consent_items (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 field_entry_id INTEGER REFERENCES field_entries(id) ON DELETE CASCADE,
 media_id INTEGER REFERENCES media_assets(id) ON DELETE CASCADE,
 classification VARCHAR(12) NOT NULL DEFAULT 'person' CHECK(classification IN ('person','non_person')),
 people_count INTEGER NOT NULL DEFAULT 1 CHECK(people_count BETWEEN 0 AND 500),
 non_person_reason VARCHAR(400),
 coverage_verified BOOLEAN NOT NULL DEFAULT FALSE,
 verified_by INTEGER REFERENCES users(id) ON DELETE RESTRICT,
 verified_at TIMESTAMPTZ,
 covered_source_version INTEGER,
 version_number INTEGER NOT NULL DEFAULT 1 CHECK(version_number>0),
 CHECK((field_entry_id IS NULL) <> (media_id IS NULL)),
 UNIQUE NULLS NOT DISTINCT(field_entry_id,media_id),
 CHECK(NOT coverage_verified OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)),
 CHECK(classification<>'non_person' OR (people_count=0 AND length(btrim(COALESCE(non_person_reason,'')))>0))
);
CREATE TABLE consent_item_subjects (
 item_id INTEGER NOT NULL REFERENCES consent_items(id) ON DELETE CASCADE,
 consent_id INTEGER NOT NULL REFERENCES consent_records(id) ON DELETE CASCADE,
 PRIMARY KEY(item_id,consent_id)
);
CREATE INDEX idx_consent_subject_record ON consent_item_subjects(consent_id);
CREATE TABLE consent_item_revisions (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 item_id INTEGER NOT NULL REFERENCES consent_items(id) ON DELETE CASCADE,
 snapshot_json JSONB NOT NULL,
 actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE FUNCTION consent_website_ready(entry_id INTEGER,asset_id INTEGER) RETURNS BOOLEAN AS $$
 SELECT EXISTS(SELECT 1 FROM consent_items ci
  WHERE ci.field_entry_id IS NOT DISTINCT FROM entry_id AND ci.media_id IS NOT DISTINCT FROM asset_id
    AND ci.coverage_verified
    AND (ci.field_entry_id IS NULL OR ci.covered_source_version=(SELECT fe.version_number FROM field_entries fe WHERE fe.id=ci.field_entry_id))
    AND (ci.classification='non_person' AND ci.people_count=0 AND length(btrim(ci.non_person_reason))>0
      OR ci.classification='person' AND ci.people_count>0
        AND (SELECT count(*) FROM consent_item_subjects cs WHERE cs.item_id=ci.id)=ci.people_count
        AND NOT EXISTS(SELECT 1 FROM consent_item_subjects cs JOIN consent_records cr ON cr.id=cs.consent_id
          WHERE cs.item_id=ci.id AND (cr.withdrawn_at IS NOT NULL OR cr.permitted_uses<>'website_and_donor_reports'
            OR cr.consent_given_at IS NULL OR cr.consent_given_at>NOW() OR length(btrim(cr.person_name))=0
            OR cr.is_minor AND (NOT cr.guardian_permission OR length(btrim(COALESCE(cr.guardian_name,'')))=0
              OR length(btrim(COALESCE(cr.guardian_relationship,'')))=0)))))
$$ LANGUAGE sql STABLE
-- A function in a view runs with the CALLER's rights. srca_readonly (016) may
-- read the public views but no tables, so without SECURITY DEFINER its SELECT
-- on publishable_media / public_map_pins would fail on consent_items. The
-- function only returns a yes/no for one id; search_path is pinned.
SECURITY DEFINER SET search_path FROM CURRENT;

-- -----------------------------------------------------------------------------
-- publishable_media. Same columns as 003/008. Rules, all required:
--   1. the file is public;
--   2. coverage: verified per-item coverage, OR no consent_items row at all
--      (grandfathered: the file keeps the 008 rule below and nothing else);
--   3. not a receipt, and its field entry (if any) is approved;
--   4. the 008 rule, unchanged: needs no consent or has an active website
--      consent on the file or (story-level) on its entry;
--   5. the 008 rule, unchanged: the file's own consent is not withdrawn or
--      narrower than website use.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW publishable_media AS
SELECT m.id, m.storage_kind, m.s3_key, m.public_url, m.alt_text, m.mime_type,
       m.width_px, m.height_px, fep.entry_id
FROM media_assets m
LEFT JOIN field_entry_photos fep ON fep.media_id = m.id
LEFT JOIN field_entries fe ON fe.id = fep.entry_id
WHERE m.is_public = TRUE
  AND (consent_website_ready(NULL, m.id)
       OR NOT EXISTS (SELECT 1 FROM consent_items ci WHERE ci.media_id = m.id))
  AND (fep.id IS NULL OR (fep.photo_kind <> 'receipt' AND fe.review_status = 'approved'))
  AND (
    m.requires_consent = FALSE
    OR EXISTS (
      SELECT 1 FROM consent_records cr
      WHERE cr.withdrawn_at IS NULL
        AND cr.permitted_uses = 'website_and_donor_reports'
        AND (cr.media_id = m.id
             OR (cr.media_id IS NULL AND fep.entry_id IS NOT NULL AND cr.field_entry_id = fep.entry_id))
    )
  )
  AND NOT EXISTS (
    SELECT 1 FROM consent_records own
    WHERE own.media_id = m.id
      AND (own.withdrawn_at IS NOT NULL OR own.permitted_uses <> 'website_and_donor_reports')
  );

-- -----------------------------------------------------------------------------
-- public_map_pins. Same columns as 002/008 (project_name and province_or_area
-- keep their VARCHAR(150) / VARCHAR(120) types because published_name and
-- published_area from 018 have the same types).
--   * Rounding unchanged from 008 (2 decimals for business entries, 1 for
--     anything recorded at a home).
--   * The project is joined only when it is public AND published, and only its
--     published_* copy is read. Drafts (the base columns) never reach the map.
--   * Stories: verified coverage, OR (grandfathered: no consent_items row) an
--     active, story-level website consent, which is the consent the admin
--     approve route already required before a story could go public.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public_map_pins AS
SELECT fe.id AS entry_id,
       fe.entry_type,
       fe.entry_date,
       fe.units_count,
       fe.people_served,
       p.slug  AS pillar_slug,
       p.name  AS pillar_name,
       pb.published_name AS project_name,
       pb.published_area AS province_or_area,
       ROUND(COALESCE(fe.latitude,  pb.published_latitude),
             CASE WHEN fe.entry_type = 'business_metrics' THEN 2 ELSE 1 END) AS lat,
       ROUND(COALESCE(fe.longitude, pb.published_longitude),
             CASE WHEN fe.entry_type = 'business_metrics' THEN 2 ELSE 1 END) AS lng
FROM field_entries fe
JOIN pillars p ON p.id = fe.pillar_id
LEFT JOIN projects_businesses pb
  ON pb.id = fe.project_id AND pb.is_public AND pb.published_at IS NOT NULL
WHERE fe.review_status = 'approved'
  AND fe.is_public = TRUE
  AND COALESCE(fe.latitude, pb.published_latitude) IS NOT NULL
  AND (
    fe.entry_type <> 'story'
    OR consent_website_ready(fe.id, NULL)
    OR (NOT EXISTS (SELECT 1 FROM consent_items ci WHERE ci.field_entry_id = fe.id)
        AND EXISTS (SELECT 1 FROM consent_records cr
                    WHERE cr.field_entry_id = fe.id
                      AND cr.media_id IS NULL
                      AND cr.withdrawn_at IS NULL
                      AND cr.permitted_uses = 'website_and_donor_reports'))
  );

-- -----------------------------------------------------------------------------
-- Withdrawal safety net (replaces the 003 trigger function; same trigger).
--   * A photo-specific consent takes down that photo only (the 008 per-photo
--     model), plus every item whose coverage lists that consent.
--   * A story-level consent (media_id IS NULL) still takes down the story and
--     every photo on its entry, exactly as the 003 trigger did, so legacy
--     (grandfathered) photos covered by a story consent are hidden too.
--   * Coverage that lists the withdrawn consent is un-verified.
-- Rows are locked in id order first so two withdrawals cannot deadlock.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION consent_withdrawn_unpublish() RETURNS trigger AS $$
BEGIN
 IF NEW.withdrawn_at IS NOT NULL AND OLD.withdrawn_at IS NULL THEN
  PERFORM id FROM media_assets WHERE id=NEW.media_id
    OR (NEW.media_id IS NULL AND id IN (SELECT fep.media_id FROM field_entry_photos fep WHERE fep.entry_id=NEW.field_entry_id))
    OR id IN (SELECT ci.media_id FROM consent_items ci JOIN consent_item_subjects cs ON cs.item_id=ci.id WHERE cs.consent_id=NEW.id)
    ORDER BY id FOR UPDATE;
  PERFORM id FROM field_entries WHERE entry_type='story' AND
    (id IN (SELECT ci.field_entry_id FROM consent_items ci JOIN consent_item_subjects cs ON cs.item_id=ci.id WHERE cs.consent_id=NEW.id)
      OR (NEW.media_id IS NULL AND id=NEW.field_entry_id)) ORDER BY id FOR UPDATE;
  UPDATE media_assets SET is_public=FALSE,public_url=NULL WHERE id=NEW.media_id
    OR (NEW.media_id IS NULL AND id IN (SELECT fep.media_id FROM field_entry_photos fep WHERE fep.entry_id=NEW.field_entry_id))
    OR id IN (SELECT ci.media_id FROM consent_items ci JOIN consent_item_subjects cs ON cs.item_id=ci.id WHERE cs.consent_id=NEW.id);
  UPDATE field_entries SET is_public=FALSE WHERE entry_type='story' AND
    (id IN (SELECT ci.field_entry_id FROM consent_items ci JOIN consent_item_subjects cs ON cs.item_id=ci.id WHERE cs.consent_id=NEW.id)
     OR (NEW.media_id IS NULL AND id=NEW.field_entry_id));
  UPDATE consent_items ci SET coverage_verified=FALSE,verified_by=NULL,verified_at=NULL,version_number=version_number+1
    WHERE id IN (SELECT item_id FROM consent_item_subjects WHERE consent_id=NEW.id);
 END IF;
 RETURN NEW;
END;
$$ LANGUAGE plpgsql;
