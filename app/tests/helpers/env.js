'use strict';

/**
 * env.js — test settings. Loaded FIRST by every test file (through
 * helpers/index.js), before anything from src/ is required, because
 * src/config/env.js reads process.env once, when it is first loaded.
 *
 * What we set and why:
 *   NODE_ENV=test         never production: no HTTPS redirect, no Secure cookies
 *   TRUST_PROXY=1         req.ip comes from X-Forwarded-For. Each fake "browser"
 *                         in the tests sends its own made-up IP, so the per-IP
 *                         rate limits (5 public form posts per 10 minutes, 30
 *                         sign-ins per 15 minutes) don't block a test that
 *                         posts 30 inquiries. The limits themselves are unchanged.
 *   MFA_ENFORCED=true     the real sign-in flow, codes and all
 *   S3_BUCKET=''          photos are stored in Postgres (storage_kind 'db'),
 *   PHOTO_STORAGE=db      so the photo tests need no AWS account
 *   SES_FROM_EMAIL=''     auto-reply emails are logged, never sent
 *
 * dotenv (in src/config/env.js) never overrides a variable that is already
 * set, so these win over anything in app/.env.
 */

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to run the test suite with NODE_ENV=production.');
}

// TEST_DATABASE_URL, if given, is used instead of DATABASE_URL, so a
// developer can keep DATABASE_URL pointed at their normal dev database.
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

if (!process.env.DATABASE_URL) {
  throw new Error(
    'Set DATABASE_URL (or TEST_DATABASE_URL) to a local Postgres database for the tests, e.g.\n' +
      '  DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test npm test\n' +
      'The tests write rows (users, entries, inquiries), so use a throwaway database. See tests/README.md.'
  );
}

// The tests add and approve rows. Never point them at the AWS database by accident.
if (/amazonaws\.com|\.rds\./i.test(process.env.DATABASE_URL) && process.env.ALLOW_REMOTE_TEST_DB !== '1') {
  throw new Error('DATABASE_URL looks like the AWS (RDS) database. The tests only run against a local database.');
}

process.env.NODE_ENV = 'test';
process.env.TRUST_PROXY = '1';
process.env.FORCE_HTTPS = 'false';
process.env.MFA_ENFORCED = 'true';
process.env.S3_BUCKET = '';
process.env.PHOTOS_BUCKET = '';
process.env.PHOTO_STORAGE = 'db';
process.env.SES_FROM_EMAIL = '';
process.env.BEDROCK_MODEL_ID = process.env.BEDROCK_MODEL_ID || '';
if (!process.env.SESSION_SECRET) process.env.SESSION_SECRET = 'test-only-session-secret-0123456789abcdef';
