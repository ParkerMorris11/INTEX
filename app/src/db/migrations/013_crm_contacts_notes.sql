-- IS 403 CL-C05: an inquiry is a case; contacts remain canonical people.
CREATE TABLE inquiry_contacts (
  inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE RESTRICT,
  relationship_label VARCHAR(100) NOT NULL CHECK (length(btrim(relationship_label)) > 0),
  added_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  link_token UUID NOT NULL DEFAULT gen_random_uuid(),
  version_number INTEGER NOT NULL DEFAULT 1 CHECK (version_number > 0),
  PRIMARY KEY (inquiry_id, contact_id)
);
CREATE INDEX idx_inquiry_contacts_person ON inquiry_contacts(contact_id);
ALTER TABLE inquiry_notes ADD COLUMN edited_at TIMESTAMPTZ;
ALTER TABLE inquiry_notes ADD COLUMN version_number INTEGER NOT NULL DEFAULT 1 CHECK (version_number > 0);
