-- =============================================================================
-- 010_consent_no_default.sql  —  Require explicit contact consent on inquiries
--
-- Previously inquiries.consent_to_contact had DEFAULT TRUE, so an INSERT that
-- omitted the column silently recorded consent without the visitor agreeing,
-- and nothing in the schema stopped consent_to_contact = FALSE from being
-- stored. Drop the default (keeping NOT NULL) and add a CHECK constraint that
-- consent_to_contact IS TRUE.
-- =============================================================================

ALTER TABLE inquiries
  ALTER COLUMN consent_to_contact DROP DEFAULT;

ALTER TABLE inquiries
  DROP CONSTRAINT IF EXISTS inquiries_consent_required;

ALTER TABLE inquiries
  ADD CONSTRAINT inquiries_consent_required
  CHECK (consent_to_contact IS TRUE) NOT VALID;

-- Validate the constraint when all existing rows satisfy it (all seeded demo
-- rows and public form submissions have consent_to_contact = TRUE). If an
-- older database somehow holds a legacy FALSE row, leave the constraint
-- NOT VALID so the migration still succeeds while blocking any new FALSE rows.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM inquiries WHERE consent_to_contact IS NOT TRUE) THEN
    ALTER TABLE inquiries VALIDATE CONSTRAINT inquiries_consent_required;
  END IF;
END $$;
