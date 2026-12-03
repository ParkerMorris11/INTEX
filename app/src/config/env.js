/**
 * env.js — one place that reads environment variables.
 *
 * Why: the rest of the app asks `env.x` instead of poking process.env everywhere,
 * so defaults and type conversion (strings -> booleans/numbers) happen once.
 *
 * Locally the values come from a .env file (loaded with dotenv if it is installed).
 * In AWS they come from Elastic Beanstalk environment properties, so no .env file
 * ships to the server.
 */
const path = require('path');

// dotenv is a convenience for local work only. If it is missing we carry on.
try {
  require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
} catch (err) {
  /* dotenv not installed: fine, use real environment variables */
}

/** Turn "true"/"1"/"yes" into true. Anything else (or unset) uses the fallback. */
function bool(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase());
}

/** Parse an integer, falling back when the value is missing or not a number. */
function int(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * One web origin (scheme + host + optional port), or the fallback when the value
 * is missing or not a plain http(s) origin. It goes into the CSP and into a page
 * attribute, so a path, a wildcard or a stray quote must never get through.
 */
function origin(value, fallback) {
  const v = String(value || '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i.test(v) ? v : fallback;
}

/** Split a space/comma separated list (used for extra CSP sources). */
function list(value) {
  return String(value || '')
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

const env = {
  NODE_ENV,
  isProduction,
  isTest: NODE_ENV === 'test',
  // Beanstalk's Node platform sets PORT=8080 and nginx forwards to it.
  PORT: int(process.env.PORT, 3000),
  APP_BASE_URL: process.env.APP_BASE_URL || 'http://localhost:3000',

  // Sessions
  SESSION_SECRET: process.env.SESSION_SECRET || '',
  SESSION_TABLE: process.env.SESSION_TABLE || 'session',

  // Database (db.js decides between DATABASE_URL and the PG* variables)
  DATABASE_URL: process.env.DATABASE_URL || '',
  PGSSL: bool(process.env.PGSSL, false),
  // RDS uses an Amazon CA that Node does not trust by default, so we ship the
  // CA bundle (certs/) and verify in production. ssl.js applies this rule.
  PGSSL_REJECT_UNAUTHORIZED: bool(process.env.PGSSL_REJECT_UNAUTHORIZED, isProduction),
  PG_POOL_MAX: int(process.env.PG_POOL_MAX, 10),

  // Security switches
  MFA_ENFORCED: bool(process.env.MFA_ENFORCED, true),
  // Named accounts that may sign in without setting up an authenticator, for
  // example a grader's demo login. Comma or space separated emails. Empty by
  // default. It never applies to an account that already has an authenticator.
  MFA_EXEMPT_EMAILS: list(process.env.MFA_EXEMPT_EMAILS).map((e) => e.toLowerCase()),
  // 64 hex chars (32 bytes) used to encrypt authenticator seeds at rest.
  // Comes from Secrets Manager in AWS; see services/totpCrypto.js.
  TOTP_ENCRYPTION_KEY: process.env.TOTP_ENCRYPTION_KEY || '',
  TRUSTED_DEVICE_DAYS: int(process.env.TRUSTED_DEVICE_DAYS, 30),
  // Only redirect to HTTPS where a load balancer actually terminates TLS.
  FORCE_HTTPS: bool(process.env.FORCE_HTTPS, isProduction),
  // Number of proxy hops in front of Node. Beanstalk = ALB + nginx = 2.
  TRUST_PROXY: int(process.env.TRUST_PROXY, isProduction ? 2 : 0),

  // Login lockout: 5 wrong tries inside 15 minutes locks the account for 15 minutes.
  LOCKOUT_MAX_ATTEMPTS: int(process.env.LOCKOUT_MAX_ATTEMPTS, 5),
  LOCKOUT_MINUTES: int(process.env.LOCKOUT_MINUTES, 15),

  // AWS — Sydney is the closest region to the Solomon Islands.
  AWS_REGION: process.env.AWS_REGION || 'ap-southeast-2',
  S3_BUCKET: process.env.S3_BUCKET || '',
  SES_FROM_EMAIL: process.env.SES_FROM_EMAIL || 'hello@srca.life',
  BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID || '',

  // Extra Content-Security-Policy sources other lanes may need (map tiles, etc.)
  CSP_EXTRA_SCRIPT_SRC: list(process.env.CSP_EXTRA_SCRIPT_SRC),
  CSP_EXTRA_IMG_SRC: list(process.env.CSP_EXTRA_IMG_SRC),
  CSP_EXTRA_CONNECT_SRC: list(process.env.CSP_EXTRA_CONNECT_SRC),

  // Where the big public media lives (the home hero video and its poster). It is a
  // separate host so the video never touches the app servers. Used by the CSP
  // (media-src, img-src) and by the home page. Only full-mode browsers ever call it.
  MEDIA_HOST: origin(process.env.MEDIA_HOST, 'https://media.srca.life'),

  // Online giving DEMO (Stripe test mode). Off unless BOTH are set. The key must be a
  // Stripe TEST secret key (sk_test_...): services/stripe.js refuses anything else, so this
  // demo can never take real money. In AWS the key belongs in the APP_SECRET_ARN secret.
  DONATION_DEMO_ENABLED: bool(process.env.DONATION_DEMO_ENABLED, false),
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || '',
};

// Fail fast: a guessable session secret in production would let anyone forge logins.
if (isProduction && env.SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET must be set (32+ characters) in production.');
}
// Fail fast: without a real key, MFA seeds would be encrypted with a key derived
// from SESSION_SECRET, so one leaked value would expose both.
if (isProduction && !/^[0-9a-fA-F]{64}$/.test(env.TOTP_ENCRYPTION_KEY)) {
  throw new Error('TOTP_ENCRYPTION_KEY must be set (64 hex characters) in production.');
}
if (!env.SESSION_SECRET) {
  // Local-only fallback so `npm run dev` works out of the box. Sessions reset on restart.
  env.SESSION_SECRET = 'dev-only-secret-not-for-production-use-0000';
}

module.exports = env;
