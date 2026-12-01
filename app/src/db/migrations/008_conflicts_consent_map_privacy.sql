-- =============================================================================
-- 008_conflicts_consent_map_privacy.sql
--
-- Three fixes from the first build review, in a NEW file because 001-007 have
-- already run on some databases (migrate.js warns if an old file changes):
--
--   1. field_entry_conflicts: when two people edit the same field entry, the
--      server now keeps BOTH versions in a real table instead of only an audit
--      note. The review queue reads unresolved rows from here.
--   2. consent_records.permitted_uses now defaults to the NARROWEST use
--      (internal_only). The phone asks the question; if an answer is ever
--      missing we assume the least, not the most.
--   3. public_map_pins: entries recorded at homes (WASH stations are built at
--      members' homes, visits, food support for widows, school fees, stories)
--      are rounded to 1 decimal (about 11 km) instead of 2 (about 1 km). In a
--      small village 1 km can still point at one family. Business entries
--      keep 2 decimals because they are at a business, not a home.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. field_entry_conflicts
--
-- One row each time a phone sends an edit built on an old version_number.
-- The server row is NOT overwritten; we save:
--   phone_payload  what the phone tried to save
--   server_payload what the server had at that moment
-- Both use the same JSON shape the field API sends to the phone
-- (entry_type, project_id, entry_date, people_served, details{...},
--  latitude, longitude, location_note, notes, version_number), so an admin
-- screen can show them side by side.
--
-- Resolving a conflict = setting resolved_at, resolved_by and resolution
-- together. The phone resolves it when the worker taps "Keep mine" or "Use
-- server version"; an admin can resolve it from the review queue.
-- -----------------------------------------------------------------------------
CREATE TABLE field_entry_conflicts (
  id                    BIGSERIAL PRIMARY KEY,
  entry_id              INTEGER NOT NULL REFERENCES field_entries(id) ON DELETE CASCADE,
  client_submission_id  UUID,                 -- the phone's id for the entry (helps match phone logs)
  server_version        INTEGER,              -- version_number on the server when the edit was refused
  phone_payload         JSONB NOT NULL,
  server_payload        JSONB NOT NULL,
  submitted_by          INTEGER REFERENCES users(id) ON DELETE RESTRICT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at           TIMESTAMPTZ,
  resolved_by           INTEGER REFERENCES users(id) ON DELETE RESTRICT,
  resolution            TEXT CHECK (resolution IN ('kept_phone', 'kept_server', 'merged')),
  -- A conflict is either open (all three empty) or resolved (all three set),
  -- so the queue can never show a half-resolved row.
  CONSTRAINT field_entry_conflicts_resolved_together CHECK (
    (resolved_at IS NULL AND resolution IS NULL AND resolved_by IS NULL) OR
    (resolved_at IS NOT NULL AND resolution IS NOT NULL AND resolved_by IS NOT NULL))
);
-- The review queue only ever asks "which entries have an open conflict?"
CREATE INDEX idx_field_entry_conflicts_open ON field_entry_conflicts(entry_id) WHERE resolved_at IS NULL;
CREATE INDEX idx_field_entry_conflicts_entry ON field_entry_conflicts(entry_id, created_at DESC);

-- field_entries.sync_status is kept as a quick flag that always matches this
-- table: 'conflict' while any row is open, 'synced' once none are. The
-- database keeps it in step, so no code path (phone sync or admin screen) has
-- to remember to clear it.
CREATE OR REPLACE FUNCTION field_entry_conflicts_sync_flag() RETURNS trigger AS $$
DECLARE
  wanted VARCHAR(20);
BEGIN
  SELECT CASE WHEN EXISTS (SELECT 1 FROM field_entry_conflicts c
                            WHERE c.entry_id = NEW.entry_id AND c.resolved_at IS NULL)
              THEN 'conflict' ELSE 'synced' END
    INTO wanted;
  -- Only write when the flag really changes, so updated_at isn't bumped for nothing.
  UPDATE field_entries SET sync_status = wanted
   WHERE id = NEW.entry_id AND sync_status <> wanted;
  RETURN NULL;  -- AFTER trigger: the return value is ignored
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_field_entry_conflicts_flag
  AFTER INSERT OR UPDATE OF resolved_at ON field_entry_conflicts
  FOR EACH ROW EXECUTE FUNCTION field_entry_conflicts_sync_flag();

-- Entries already flagged 'conflict' before this table existed only have the
-- phone copy in audit_logs. Give each one an open conflict row (using the
-- newest audit copy if there is one) so the review queue still shows it.
INSERT INTO field_entry_conflicts
  (entry_id, client_submission_id, server_version, phone_payload, server_payload, submitted_by, created_at)
SELECT fe.id,
       fe.client_submission_id,
       fe.version_number,
       COALESCE(a.metadata_json -> 'phone_copy', '{}'::jsonb),
       jsonb_build_object(
         'entry_type', fe.entry_type, 'project_id', fe.project_id,
         'entry_date', to_char(fe.entry_date, 'YYYY-MM-DD'), 'people_served', fe.people_served,
         'details', jsonb_strip_nulls(jsonb_build_object(
           'units_count', fe.units_count, 'active_employees', fe.active_employees,
           'hours_worked', fe.hours_worked, 'monthly_revenue', fe.monthly_revenue,
           'receipt_amount', fe.receipt_amount)),
         'latitude', fe.latitude, 'longitude', fe.longitude,
         'location_note', fe.location_note, 'notes', fe.notes,
         'version_number', fe.version_number),
       a.actor_user_id,
       COALESCE(a.created_at, NOW())
FROM field_entries fe
LEFT JOIN LATERAL (
  SELECT al.metadata_json, al.actor_user_id, al.created_at
    FROM audit_logs al
   WHERE al.target_table = 'field_entries'
     AND al.target_id = fe.id::text
     AND al.action_type = 'field_entry.sync_conflict'
   ORDER BY al.created_at DESC
   LIMIT 1
) a ON TRUE
WHERE fe.sync_status = 'conflict';

-- -----------------------------------------------------------------------------
-- 2. Narrowest consent by default.
-- Existing rows keep what they say; only the default for new rows changes.
-- -----------------------------------------------------------------------------
ALTER TABLE consent_records ALTER COLUMN permitted_uses SET DEFAULT 'internal_only';

-- -----------------------------------------------------------------------------
-- 3. Coarser public map pins for anything recorded at a home.
-- Same columns, names and types as before (CREATE OR REPLACE VIEW requires
-- that), so src/services/stats.js needs no change.
--   business_metrics -> 2 decimals (~1 km): a business location, not a home
--   everything else  -> 1 decimal (~11 km): shows the area, never the house
-- Exact GPS stays private in field_entries and is never sent to the public.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public_map_pins AS
SELECT fe.id AS entry_id,
       fe.entry_type,
       fe.entry_date,
       fe.units_count,
       fe.people_served,
       p.slug  AS pillar_slug,
       p.name  AS pillar_name,
       pb.name AS project_name,
       pb.province_or_area,
       ROUND(COALESCE(fe.latitude,  pb.public_latitude),
             CASE WHEN fe.entry_type = 'business_metrics' THEN 2 ELSE 1 END) AS lat,
       ROUND(COALESCE(fe.longitude, pb.public_longitude),
             CASE WHEN fe.entry_type = 'business_metrics' THEN 2 ELSE 1 END) AS lng
FROM field_entries fe
JOIN pillars p ON p.id = fe.pillar_id
LEFT JOIN projects_businesses pb ON pb.id = fe.project_id
WHERE fe.review_status = 'approved'
  AND fe.is_public = TRUE
  AND COALESCE(fe.latitude, pb.public_latitude) IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 4. publishable_media: match a person's consent to THEIR photo.
-- Before, any website-level consent on the same field entry made every photo
-- on that entry publishable. Now that the phone asks each person where their
-- photo may be used, one person saying "website" must not publish a photo of
-- someone who said "internal only". A consent tied to a specific photo
-- (media_id set) only covers that photo. A consent with no photo (a story)
-- still covers the entry's photos, as before.
-- Same columns as in 003, so nothing that reads the view changes.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW publishable_media AS
SELECT m.id, m.storage_kind, m.s3_key, m.public_url, m.alt_text, m.mime_type,
       m.width_px, m.height_px, fep.entry_id
FROM media_assets m
LEFT JOIN field_entry_photos fep ON fep.media_id = m.id
WHERE m.is_public = TRUE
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
  -- If this photo's own consent was withdrawn or kept narrower, nothing else can publish it.
  AND NOT EXISTS (
    SELECT 1 FROM consent_records own
    WHERE own.media_id = m.id
      AND (own.withdrawn_at IS NOT NULL OR own.permitted_uses <> 'website_and_donor_reports')
  );
