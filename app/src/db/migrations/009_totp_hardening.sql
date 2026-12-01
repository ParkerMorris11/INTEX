-- =============================================================================
-- 009_totp_hardening.sql — MFA secrets encrypted at rest + no code replay
--
-- * totp_secret becomes TEXT: it now holds AES-256-GCM ciphertext
--   ("enc:v1:..."), written by src/services/totpCrypto.js. Existing plaintext
--   rows keep working and are re-encrypted at the user's next sign-in.
-- * totp_last_used_step: the last accepted 30-second TOTP step. /mfa/verify
--   only accepts a code whose step is strictly greater (atomic UPDATE), so a
--   code seen over someone's shoulder can't be reused inside its window.
-- =============================================================================
ALTER TABLE users
  ALTER COLUMN totp_secret TYPE TEXT,
  ADD COLUMN IF NOT EXISTS totp_last_used_step BIGINT;

COMMENT ON COLUMN users.totp_secret IS
  'AES-256-GCM encrypted TOTP seed (enc:v1:<iv>:<tag>:<ct>); NULL when MFA is not enrolled.';
COMMENT ON COLUMN users.totp_last_used_step IS
  'Last accepted 30-second TOTP step; blocks replay of a code inside its window.';
