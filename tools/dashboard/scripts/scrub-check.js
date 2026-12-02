'use strict';
// Build-time leak check. Reports only the kind of match, never the matched text.
const PATTERNS = [
  ['AWS access key', /\b(AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /(?<![A-Za-z0-9])(?:ghp|gho|github_pat)_[A-Za-z0-9_]*|\b(?:ghu|ghs|ghr)_[A-Za-z0-9_]{20,}/],
  ['Vercel deploy hook', /api\.vercel\.com\/v\d+\/integrations\/deploy/i],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['Postgres URL with password', /postgres(ql)?:\/\/[^\s:@\/]+:[^\s@\/]+@/i],
  ['Secret assignment', /\b(SESSION_SECRET|TOTP_ENCRYPTION_KEY|DB_APP_PASSWORD|SEED_PASSWORD|DATABASE_URL|AWS_SECRET_ACCESS_KEY)\s*[=:]\s*["']?[^\s"'<]{8,}/],
  ['Email address', /\b[A-Za-z0-9._%+-]+@(?!example\.|noreply)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
  ['Phone number', /(?<![\w.])\+?1?[\s.(-]*\d{3}[\s.)-]+\d{3}[\s.-]+\d{4}(?![\w.])/],
];

function findLeaks(text, file, opts = {}) {
  const s = String(text ?? '');
  const hits = [];
  for (const [kind, re] of PATTERNS) {
    if (re.test(s)) hits.push({ file, kind });
  }
  const options = opts && typeof opts === 'object' ? opts : {};
  const env = options.env !== undefined ? options.env : process.env;
  const rawToken =
    typeof options.githubToken === 'string'
      ? options.githubToken
      : env && typeof env.GITHUB_TOKEN === 'string'
        ? env.GITHUB_TOKEN
        : '';
  const token = rawToken.trim();
  if (token && s.includes(token)) {
    hits.push({ file, kind: 'Runtime GITHUB_TOKEN' });
  }
  return hits;
}

module.exports = { findLeaks, PATTERNS };
