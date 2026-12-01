-- =============================================================================
-- 011_credential_version.sql  —  Password changes end every older session
--
-- credential_version goes up by one whenever a password is changed or reset.
-- A session (and a half-finished login waiting for its MFA code) remembers the
-- version it signed in with; middleware/auth.js signs it out as soon as the
-- two differ, so an old session or an in-flight login with the old password
-- can never outlive a password change.
--
-- must_change_password is set by an admin's "reset password" (a temporary
-- password); the user must pick their own before doing anything else.
-- =============================================================================

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS credential_version   INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS password_changed_at  TIMESTAMPTZ;

COMMENT ON COLUMN users.credential_version IS
  'Bumped on every password change/reset; sessions signed in with an older value are ended.';
COMMENT ON COLUMN users.must_change_password IS
  'TRUE after an admin sets a temporary password; cleared when the user picks their own.';
