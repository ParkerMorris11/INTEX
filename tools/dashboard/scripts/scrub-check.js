'use strict';
// Build-time leak check. Reports only the kind of match, never the matched text.
const PATTERNS = [
  ['AWS access key', /\b(AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}/],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['Postgres URL with password', /postgres(ql)?:\/\/[^\s:@\/]+:[^\s@\/]+@/i],
  ['Secret assignment', /\b(SESSION_SECRET|TOTP_ENCRYPTION_KEY|DB_APP_PASSWORD|SEED_PASSWORD|DATABASE_URL|AWS_SECRET_ACCESS_KEY)\s*[=:]\s*["']?[^\s"'<]{8,}/],
  ['Email address', /\b[A-Za-z0-9._%+-]+@(?!example\.|noreply)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
  ['Phone number', /(?<![\w.])\+?1?[\s.(-]*\d{3}[\s.)-]+\d{3}[\s.-]+\d{4}(?![\w.])/],
];

function findLeaks(text, file) {
  const hits = [];
  for (const [kind, re] of PATTERNS) if (re.test(String(text))) hits.push({ file, kind });
  return hits;
}

module.exports = { findLeaks, PATTERNS };
