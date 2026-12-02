-- Plan 07.1: approval is for manual use, never proof of delivery (CL-E03/E05).
ALTER TABLE inquiries
  ADD COLUMN ai_draft_version INTEGER NOT NULL DEFAULT 0 CHECK (ai_draft_version >= 0),
  ADD COLUMN ai_draft_approved_version INTEGER,
  ADD COLUMN ai_draft_approved_by INTEGER REFERENCES users(id) ON DELETE RESTRICT,
  ADD COLUMN ai_draft_approved_at TIMESTAMPTZ,
  ADD COLUMN ai_draft_financial BOOLEAN NOT NULL DEFAULT FALSE;
-- Keep legacy approved_sent for compatibility, but require fresh approval.
UPDATE inquiries SET ai_draft_financial = TRUE WHERE ai_draft_reply IS NOT NULL;
UPDATE inquiries SET ai_draft_status = 'pending_review' WHERE ai_draft_status = 'approved_sent';
