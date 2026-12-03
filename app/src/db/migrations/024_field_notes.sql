-- =============================================================================
-- 024_field_notes.sql (IS 403: field app Notes tab)
--
-- Plain-text notes a field worker writes on the phone or Chromebook, with or
-- without an entry. They are private: only the worker who wrote a note can read
-- it through the notes API. Leaders read them on a separate read-only admin page. Notes never feed public stats, the map or any
-- public view, and photos are not part of a note.
--
--   client_note_id  UUID the phone makes before it sends, so a retry on a
--                   bad connection updates the same row (never a duplicate).
--   entry_id        optional link to one entry; SET NULL if the entry goes.
--   client_updated_at  when the phone last changed the note, so an older queued
--                   write that arrives late cannot undo a newer edit.
--   deleted_at      a delete is kept (soft) so a late retry of the same note
--                   cannot bring it back. The text is blanked when deleted.
-- New table only. Nothing existing is changed, so there is no backfill.
-- =============================================================================

CREATE TABLE field_notes (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  client_note_id  UUID NOT NULL UNIQUE,
  recorded_by     INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  entry_id        INTEGER REFERENCES field_entries(id) ON DELETE SET NULL,
  client_updated_at TIMESTAMPTZ,
  body            TEXT NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ,
  CHECK (deleted_at IS NOT NULL OR char_length(btrim(body)) > 0)
);

CREATE INDEX idx_field_notes_recorded_by ON field_notes(recorded_by, recorded_at DESC)
  WHERE deleted_at IS NULL;
