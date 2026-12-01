-- IS 403 CL-C08/CL-C09: receipts and owner alerts are separate durable events.
ALTER TABLE inquiries ADD COLUMN owner_assignment_version INTEGER NOT NULL DEFAULT 0;
CREATE TABLE email_outbox (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  message_kind VARCHAR(20) NOT NULL CHECK(message_kind IN ('receipt','owner_alert')),
  owner_user_id INTEGER REFERENCES users(id) ON DELETE RESTRICT,
  recipient_email VARCHAR(255) NOT NULL,
  event_key VARCHAR(160) NOT NULL UNIQUE,
  state VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','accepted','failed','simulated','cancelled')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts >= 0),
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  lease_until TIMESTAMPTZ,
  lease_token UUID,
  last_safe_error VARCHAR(80),
  provider_message_id VARCHAR(200),
  accepted_at TIMESTAMPTZ,
  last_retry_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_email_outbox_work ON email_outbox(state,next_attempt_at);
CREATE INDEX idx_email_outbox_inquiry ON email_outbox(inquiry_id,id DESC);
