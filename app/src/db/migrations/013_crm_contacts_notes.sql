-- IS 403 CL-C05: an inquiry is a case; contacts remain canonical people.
CREATE TABLE IF NOT EXISTS inquiry_contacts (
  inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE RESTRICT,
  relationship_label VARCHAR(100) NOT NULL CHECK (length(btrim(relationship_label)) > 0),
  added_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  link_token UUID NOT NULL DEFAULT gen_random_uuid(),
  version_number INTEGER NOT NULL DEFAULT 1 CHECK (version_number > 0),
  PRIMARY KEY (inquiry_id, contact_id)
);
CREATE INDEX IF NOT EXISTS idx_inquiry_contacts_person ON inquiry_contacts(contact_id);
ALTER TABLE inquiry_notes ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
ALTER TABLE inquiry_notes ADD COLUMN IF NOT EXISTS version_number INTEGER NOT NULL DEFAULT 1 CHECK (version_number > 0);
CREATE TABLE IF NOT EXISTS inquiry_note_revisions (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  note_id INTEGER NOT NULL REFERENCES inquiry_notes(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number > 0),
  previous_body TEXT NOT NULL,
  edited_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  edited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (note_id, version_number)
);
CREATE INDEX IF NOT EXISTS idx_inquiry_note_revisions_note ON inquiry_note_revisions(note_id, version_number);
