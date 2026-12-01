-- IS 403 CL-C15/C16/C17. Unknown historical event dates remain NULL.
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
$$ LANGUAGE sql STABLE;
-- Preserve the restrictive photo-specific rules from 008, and add coverage,
-- receipt and source approval gates at the shared public byte/list boundary.
CREATE OR REPLACE VIEW publishable_media AS
 SELECT m.id,m.storage_kind,m.s3_key,m.public_url,m.alt_text,m.mime_type,
   m.width_px,m.height_px,fep.entry_id
 FROM media_assets m LEFT JOIN field_entry_photos fep ON fep.media_id=m.id
 LEFT JOIN field_entries fe ON fe.id=fep.entry_id
 WHERE m.is_public AND consent_website_ready(NULL,m.id)
   AND (fep.id IS NULL OR (fep.photo_kind<>'receipt' AND fe.review_status='approved'))
   AND (NOT m.requires_consent OR EXISTS(SELECT 1 FROM consent_records cr WHERE cr.withdrawn_at IS NULL
     AND cr.permitted_uses='website_and_donor_reports'
     AND (cr.media_id=m.id OR (cr.media_id IS NULL AND cr.field_entry_id=fep.entry_id))))
   AND NOT EXISTS(SELECT 1 FROM consent_records own WHERE own.media_id=m.id
     AND (own.withdrawn_at IS NOT NULL OR own.permitted_uses<>'website_and_donor_reports'));
CREATE OR REPLACE VIEW public_map_pins AS
 SELECT fe.id AS entry_id,fe.entry_type,fe.entry_date,fe.units_count,fe.people_served,
   p.slug AS pillar_slug,p.name AS pillar_name,pb.name AS project_name,pb.province_or_area,
   ROUND(COALESCE(fe.latitude,pb.public_latitude),CASE WHEN fe.entry_type='business_metrics' THEN 2 ELSE 1 END) AS lat,
   ROUND(COALESCE(fe.longitude,pb.public_longitude),CASE WHEN fe.entry_type='business_metrics' THEN 2 ELSE 1 END) AS lng
 FROM field_entries fe JOIN pillars p ON p.id=fe.pillar_id LEFT JOIN projects_businesses pb ON pb.id=fe.project_id
 WHERE fe.review_status='approved' AND fe.is_public AND COALESCE(fe.latitude,pb.public_latitude) IS NOT NULL
   AND (fe.entry_type<>'story' OR consent_website_ready(fe.id,NULL));
CREATE OR REPLACE FUNCTION consent_withdrawn_unpublish() RETURNS trigger AS $$
BEGIN
 IF NEW.withdrawn_at IS NOT NULL AND OLD.withdrawn_at IS NULL THEN
  -- Match staff workflow order: assets/entries first, coverage items last.
  -- Sort multi-item locks so two withdrawals cannot lock the same set backwards.
  PERFORM id FROM media_assets WHERE id=NEW.media_id OR id IN
    (SELECT ci.media_id FROM consent_items ci JOIN consent_item_subjects cs ON cs.item_id=ci.id WHERE cs.consent_id=NEW.id)
    ORDER BY id FOR UPDATE;
  PERFORM id FROM field_entries WHERE entry_type='story' AND
    (id IN (SELECT ci.field_entry_id FROM consent_items ci JOIN consent_item_subjects cs ON cs.item_id=ci.id WHERE cs.consent_id=NEW.id)
      OR (NEW.media_id IS NULL AND id=NEW.field_entry_id)) ORDER BY id FOR UPDATE;
  UPDATE media_assets SET is_public=FALSE,public_url=NULL WHERE id=NEW.media_id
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
