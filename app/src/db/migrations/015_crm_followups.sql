-- IS 403 extra mile: follow-ups are private CRM work, not logged replies.
CREATE TABLE IF NOT EXISTS crm_followups (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
 title VARCHAR(160) NOT NULL CHECK(length(btrim(title))>0),
 private_note VARCHAR(1000),
 is_financial BOOLEAN NOT NULL DEFAULT FALSE,
 assigned_to INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 due_date DATE NOT NULL,
 state VARCHAR(12) NOT NULL DEFAULT 'open' CHECK(state IN ('open','completed','cancelled')),
 created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 completed_by INTEGER REFERENCES users(id) ON DELETE RESTRICT,
 completed_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 version_number INTEGER NOT NULL DEFAULT 1 CHECK(version_number>0),
 request_token UUID NOT NULL UNIQUE,
 request_fingerprint CHAR(64) NOT NULL,
 CHECK((state='completed' AND completed_at IS NOT NULL AND completed_by IS NOT NULL)
   OR (state<>'completed' AND completed_at IS NULL AND completed_by IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_crm_followups_assignee_due ON crm_followups(assigned_to,state,due_date);
CREATE INDEX IF NOT EXISTS idx_crm_followups_inquiry ON crm_followups(inquiry_id,id);
DROP TRIGGER IF EXISTS trg_crm_followups_updated ON crm_followups;
CREATE TRIGGER trg_crm_followups_updated
  BEFORE UPDATE ON crm_followups
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
