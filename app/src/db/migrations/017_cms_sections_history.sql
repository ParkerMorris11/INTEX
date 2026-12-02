-- =============================================================================
-- 017_cms_sections_history.sql — Optimistic concurrency, draft order/visibility,
-- archive support, and full revision snapshots for cms_sections.
-- =============================================================================

ALTER TABLE cms_sections
  ADD COLUMN IF NOT EXISTS draft_display_order INTEGER,
  ADD COLUMN IF NOT EXISTS draft_is_visible BOOLEAN,
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS version_number INTEGER NOT NULL DEFAULT 1 CHECK (version_number >= 1);

UPDATE cms_sections
   SET draft_display_order = COALESCE(draft_display_order, display_order),
       draft_is_visible = COALESCE(draft_is_visible, is_visible);

ALTER TABLE cms_sections
  ALTER COLUMN draft_display_order SET NOT NULL,
  ALTER COLUMN draft_display_order SET DEFAULT 1,
  ALTER COLUMN draft_is_visible SET NOT NULL,
  ALTER COLUMN draft_is_visible SET DEFAULT TRUE;

ALTER TABLE cms_sections DROP COLUMN has_unpublished_changes;
ALTER TABLE cms_sections ADD COLUMN has_unpublished_changes BOOLEAN GENERATED ALWAYS AS (
     draft_title         IS DISTINCT FROM published_title
  OR draft_body          IS DISTINCT FROM published_body
  OR draft_cta_label     IS DISTINCT FROM published_cta_label
  OR draft_cta_url       IS DISTINCT FROM published_cta_url
  OR draft_media_id      IS DISTINCT FROM published_media_id
  OR draft_display_order IS DISTINCT FROM display_order
  OR draft_is_visible    IS DISTINCT FROM is_visible
) STORED;

ALTER TABLE cms_revisions
  ADD COLUMN IF NOT EXISTS section_version INTEGER;

ALTER TABLE cms_revisions DROP CONSTRAINT IF EXISTS cms_revisions_revision_kind_check;
ALTER TABLE cms_revisions
  ADD CONSTRAINT cms_revisions_revision_kind_check
  CHECK (revision_kind IN ('create', 'draft_save', 'publish', 'unpublish', 'rollback', 'archive', 'ai_draft'));
