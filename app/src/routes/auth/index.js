/**
 * routes/auth — sign in, MFA, sign out. Mounted at '/' in app.js.
 *
 *   GET/POST /login          desktop sign-in (US admins)            -> /admin
 *   GET/POST /field/login    light sign-in for field phones          -> /field
 *   POST     /api/auth/login same password step as JSON (field PWA)
 *   GET      /api/auth/me    who am I? 401 when signed out (PWA uses it before syncing)
 *   POST     /logout
 *   GET/POST /account/password  signed-in "Change password" (any role)
 *   GET/POST /mfa/setup      first-time authenticator enrollment (QR code)
 *   GET/POST /mfa/verify     6-digit code on a new / untrusted device
 *   POST     /admin/preview/start, /admin/preview/stop   Preview-as-Role on/off
 *
 * Both login pages share ONE handler (RBAC spec 1.1). Only the page and the
 * landing spot differ. Flow:
 *   1. password (bcrypt) -> 2. lockout check -> 3. MFA (setup or verify, unless
 *   this browser is a trusted device) -> 4. new session id -> redirect.
 *
 * Security decisions:
 *  - Same error for "no such email" and "wrong password" so attackers can't
 *    test which emails have accounts. We also run bcrypt on a dummy hash for
 *    unknown emails so both paths take about the same time.
 *  - Lockout: 5 wrong passwords/codes in a row lock the account for 15 minutes
 *    (users.failed_login_count / locked_until), so it holds across both web
 *    servers. Every failure is also written to audit_logs. Admins can unlock
 *    early (unlockUser in middleware/auth.js).
 *  - MFA is TOTP (authenticator app), never SMS: it works with no cell signal.
 *  - "Trusted device" (team decision D1: MFA once per new device): after a
 *    correct code, the browser gets a random token in an HttpOnly cookie and the
 *    trusted_devices table stores only its SHA-256 hash. It expires after 30 days
 *    and an admin can revoke it (or reset MFA, which revokes them all).
 *  - The session id is regenerated after login to block session fixation, and
 *    each sign-in is recorded in user_sessions so a lost phone can be signed out.
 */
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcrypt');
const { authenticator } = require('otplib');
const QRCode = require('qrcode');

const db = require('../../config/db');
const env = require('../../config/env');
const { logAudit } = require('../../middleware/audit');
const { fetchUser, setPassword } = require('../../middleware/auth');
const { isAdminUser, hasPermission, forbidden, requireLogin } = require('../../middleware/permissions');
const { loginLimiter, passwordLimiter } = require('../../middleware/rateLimit');
const { passwordProblem } = require('../../services/passwordRules');
const csrf = require('../../middleware/csrf');
const { applyFieldCsp } = require('../../middleware/fieldCsp');

const router = express.Router();

// Accept codes from the previous/next 30-second window too: cheap Android
// phones often have clocks that drift a little.
const totp = authenticator.clone({ window: 1 });
const { encryptTotpSecret, decryptTotpSecret, isEncrypted } = require('../../services/totpCrypto');

const TOTP_STEP_MS = 30000;

/**
 * Check a 6-digit code (window: 1 = the previous, current or next 30 s step).
 * Returns the matched time step number, or null. The step is what the replay
 * guard compares: each step can be used once per user.
 */
function verifyTotpStep(code, plaintextSecret) {
  if (!/^\d{6}$/.test(code) || !plaintextSecret) return null;
  const delta = totp.checkDelta(code, plaintextSecret);
  if (delta === null || delta === undefined) return null;
  return Math.floor(Date.now() / TOTP_STEP_MS) + delta;
}

const ISSUER = 'SR&C';
// session.pending = { userId, entry, startedAt, credVersion } holds a login whose
// password was right but whose MFA code is not checked yet. It is not a sign-in.
const PENDING_TTL_MS = 10 * 60 * 1000; // a half-finished login expires after 10 minutes
const FIELD_SESSION_MS = 14 * 24 * 60 * 60 * 1000; // field staff: long sessions (they may be offline for days)
const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000; // desktop admins: one working day
const TRUST_COOKIE_PREFIX = 'srca_td_';

// A real bcrypt hash of a random string. Compared against for unknown emails
// so "no such user" takes as long as "wrong password".
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);

// Every auth page is personal and holds a CSRF token: never cache it anywhere.
router.use(['/login', '/field/login', '/mfa', '/api/auth', '/logout', '/account'], (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Field sign-in and field MFA must not inherit the main site's Google Fonts CSP.
router.use(applyFieldCsp);

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/**
 * Only allow redirects to our own paths (blocks "open redirect" tricks like //evil.com).
 * A single leading slash is not enough: "//evil.com" and "/\evil.com" are read
 * by browsers as other hosts.
 */
function safeLocalPath(p) {
  return typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/\\') ? p : null;
}

/** Where a fully signed-in user should land. */
function destinationFor(user, entry, returnTo) {
  // Field-only accounts never see /admin, whatever they clicked earlier.
  if (!isAdminUser(user)) return '/field/';
  const back = safeLocalPath(returnTo);
  if (back && !back.startsWith('/login') && !back.startsWith('/mfa')) return back;
  return entry === 'field' ? '/field/' : '/admin';
}

/** Minimal cookie reader (avoids another dependency just for this). */
function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1 && part.slice(0, idx).trim() === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

// Settings for the trusted-phone cookie. Page scripts cannot read it.
function cookieOptions(maxAgeMs) {
  return {
    httpOnly: true, // page scripts can't read it
    secure: env.isProduction, // HTTPS only in AWS
    sameSite: 'lax', // not sent on cross-site POSTs
    path: '/',
    maxAge: maxAgeMs,
  };
}

// ---------------------------------------------------------------------------
// Lockout (users.failed_login_count + users.locked_until)
// ---------------------------------------------------------------------------

async function isLockedOut(userId) {
  const { rows } = await db.query('SELECT locked_until > NOW() AS locked FROM users WHERE id = $1', [userId]);
  return Boolean(rows[0] && rows[0].locked);
}

/**
 * Count one failed password/code. The 5th failure in a row sets locked_until.
 * If an old lock has already expired, counting starts again from 1 so the
 * user gets a fresh 5 tries. Postgres evaluates every SET expression against
 * the OLD row values, which is why the "new count" expression appears twice.
 */
async function recordFailure(req, userId, action, reason) {
  const { rows } = await db.query(
    `UPDATE users SET
       failed_login_count = CASE WHEN locked_until IS NOT NULL AND locked_until <= NOW() THEN 1
                                 ELSE failed_login_count + 1 END,
       locked_until = CASE
         WHEN (CASE WHEN locked_until IS NOT NULL AND locked_until <= NOW() THEN 1
                    ELSE failed_login_count + 1 END) >= $2
           THEN NOW() + ($3::int * INTERVAL '1 minute')
         WHEN locked_until <= NOW() THEN NULL
         ELSE locked_until END
     WHERE id = $1
     RETURNING failed_login_count, locked_until > NOW() AS locked`,
    [userId, env.LOCKOUT_MAX_ATTEMPTS, env.LOCKOUT_MINUTES]
  );
  await logAudit(req, action, 'users', userId, { reason });
  const row = rows[0];
  if (row && row.locked && row.failed_login_count === env.LOCKOUT_MAX_ATTEMPTS) {
    await logAudit(req, 'ACCOUNT_LOCKED', 'users', userId, { minutes: env.LOCKOUT_MINUTES });
  }
  return Boolean(row && row.locked);
}

const LOCKED_MESSAGE = `Too many wrong tries. This account is locked for ${env.LOCKOUT_MINUTES} minutes. An admin can unlock it sooner.`;

// ---------------------------------------------------------------------------
// Trusted devices (random token in a cookie, its hash in trusted_devices)
// ---------------------------------------------------------------------------

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/** Remember this browser for TRUSTED_DEVICE_DAYS. One cookie per user, so a shared phone works. */
async function setTrustedDevice(req, res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const label = (req.get('user-agent') || 'Unknown device').slice(0, 150);
  await db.query(
    `INSERT INTO trusted_devices (user_id, token_hash, device_label, expires_at)
     VALUES ($1, $2, $3, NOW() + ($4::int * INTERVAL '1 day'))`,
    [userId, hashToken(token), label, env.TRUSTED_DEVICE_DAYS]
  );
  res.cookie(TRUST_COOKIE_PREFIX + userId, token, cookieOptions(env.TRUSTED_DEVICE_DAYS * 24 * 60 * 60 * 1000));
}

/** True if this browser holds an unexpired, unrevoked trusted-device token for the user. */
async function isTrustedDevice(req, userId) {
  const token = readCookie(req, TRUST_COOKIE_PREFIX + userId);
  if (!token) return false;
  // Looking up by hash: the database never holds the token itself.
  const { rows } = await db.query(
    `UPDATE trusted_devices SET last_used_at = NOW()
      WHERE user_id = $1 AND token_hash = $2 AND revoked_at IS NULL AND expires_at > NOW()
      RETURNING id`,
    [userId, hashToken(token)]
  );
  return rows.length > 0;
}

// ---------------------------------------------------------------------------
// Login steps
// ---------------------------------------------------------------------------

/** Read the half-finished login (password OK, MFA not yet) from the session. */
function getPending(req) {
  const p = req.session && req.session.pending;
  if (!p || Date.now() - p.startedAt > PENDING_TTL_MS) {
    if (req.session) delete req.session.pending;
    return null;
  }
  return p;
}

/**
 * Finish the login: new session id, store the user, set lifetime, audit, and
 * return the URL to send them to.
 */
async function completeLogin(req, res, user, entry, { trustDevice = false } = {}) {
  const returnTo = req.session.returnTo;

  // regenerate() throws away the old session id (anti session-fixation).
  await new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
  req.session.userId = user.id;
  // The password version this session signed in with (see middleware/auth.js loadUser).
  req.session.credVersion = user.credentialVersion;
  req.session.loginEntry = entry;
  req.session.authenticatedAt = Date.now();
  // Field staff get days, not hours, so they can sync after a trip without signing in again.
  req.session.cookie.maxAge = isAdminUser(user) ? ADMIN_SESSION_MS : FIELD_SESSION_MS;
  await new Promise((resolve, reject) => req.session.save((err) => (err ? reject(err) : resolve())));

  if (trustDevice) await setTrustedDevice(req, res, user.id);

  // Successful sign-in clears the failure counter.
  await db.query(
    'UPDATE users SET failed_login_count = 0, locked_until = NULL, last_login_at = NOW() WHERE id = $1',
    [user.id]
  );
  // Readable record of this sign-in (surface + device) so an admin can end a lost phone's session.
  await db
    .query(
      `INSERT INTO user_sessions (user_id, sid, login_surface, user_agent, ip_address)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT (sid) DO NOTHING`,
      [user.id, req.sessionID, entry === 'field' ? 'field' : 'admin', (req.get('user-agent') || '').slice(0, 400), String(req.ip || '').slice(0, 64)]
    )
    .catch((err) => console.error('[auth] could not record user_sessions row:', err.message));
  await logAudit(req, 'LOGIN_SUCCESS', 'users', user.id, { entry, actorUserId: user.id });

  return destinationFor(user, entry, returnTo);
}

/**
 * Step 1, shared by both login pages and the JSON endpoint.
 * Returns { error } | { redirect } (redirect may be an MFA page or the final page).
 */
async function passwordStep(req, res, entry) {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const generic = 'That email and password don’t match. Please try again.';

  if (!email || !password || email.length > 255 || password.length > 200) {
    return { error: generic };
  }

  const { rows } = await db.query(
    // Emails are stored lower-cased by a DB trigger, so a plain match is enough.
    `SELECT id, password_hash, is_active, totp_secret, mfa_enabled
       FROM users WHERE email = $1`,
    [email]
  );
  const account = rows[0];

  if (!account) {
    await bcrypt.compare(password, DUMMY_HASH); // equalize timing
    await logAudit(req, 'LOGIN_FAILED', 'users', 'unknown', { reason: 'unknown_email', email });
    return { error: generic };
  }

  // Checked before the password so a locked account can't keep being guessed.
  // This is also why a locked account answers 429 even for the right password.
  if (await isLockedOut(account.id)) return { error: LOCKED_MESSAGE, locked: true };

  // Inactive accounts still pay for a bcrypt compare and get the generic error,
  // so a deactivated account looks the same as a wrong password.
  const passwordOk = await bcrypt.compare(password, account.password_hash || DUMMY_HASH);
  if (!passwordOk || !account.is_active) {
    const locked = await recordFailure(req, account.id, 'LOGIN_FAILED', account.is_active ? 'bad_password' : 'inactive');
    return locked ? { error: LOCKED_MESSAGE, locked: true } : { error: generic };
  }

  const user = await fetchUser(account.id);
  if (!user) return { error: generic };

  const hasMfa = Boolean(account.mfa_enabled && account.totp_secret);

  // Trusted browser + MFA already set up: skip the code (D1: once per device).
  // Needs hasMfa, so a first-time user can never skip enrolment with a cookie.
  if (hasMfa && (await isTrustedDevice(req, user.id))) {
    return { redirect: await completeLogin(req, res, user, entry) };
  }

  // MFA switched off (local testing only) and the user never enrolled: done.
  if (!hasMfa && !env.MFA_ENFORCED) {
    return { redirect: await completeLogin(req, res, user, entry) };
  }

  // A named demo account (MFA_EXEMPT_EMAILS) that never enrolled: done. An
  // account with an authenticator is never exempt, so this cannot remove MFA
  // from someone who has it.
  if (!hasMfa && env.MFA_EXEMPT_EMAILS.includes(email.toLowerCase())) {
    await logAudit(req, 'MFA_EXEMPT_LOGIN', 'users', user.id, { actorUserId: user.id });
    return { redirect: await completeLogin(req, res, user, entry) };
  }

  // Otherwise park the login in the session until the code is checked.
  req.session.pending = { userId: user.id, entry, startedAt: Date.now(), credVersion: user.credentialVersion };
  return { redirect: hasMfa ? '/mfa/verify' : '/mfa/setup' };
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

function renderLogin(res, entry, extra = {}) {
  res.render('auth/login', {
    title: entry === 'field' ? 'Field sign in' : 'Staff sign in',
    entry,
    formAction: entry === 'field' ? '/field/login' : '/login',
    email: '',
    error: null,
    notice: null,
    ...extra,
  });
}

// Shows the sign-in page. A person who is already signed in skips it.
function showLogin(entry) {
  return (req, res) => {
    // Already signed in? Skip the form. Field-only users always go to /field (spec 1.1).
    if (req.user) return res.redirect(entry === 'field' ? '/field/' : destinationFor(req.user, entry));
    // ?next=/field/ (used by the field app) says where to go after signing in.
    const next = safeLocalPath(req.query.next);
    if (next) req.session.returnTo = next;
    const notice = req.query.signedout ? 'You’re signed out.' : null;
    return renderLogin(res, entry, { notice });
  };
}

// Checks the email and password. A new phone then asks for the 6-digit code.
function handleLogin(entry) {
  return async (req, res, next) => {
    try {
      const email = String(req.body.email || '').slice(0, 255);

      // CSRF: checked by hand here so a stale page (e.g. cached on a phone)
      // shows the form again with a fresh token instead of a dead-end error.
      const expected = req.session.csrfToken;
      const sent = String(req.body._csrf || '');
      if (!expected || sent.length !== expected.length ||
          !crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected))) {
        return renderLogin(res.status(403), entry, {
          email,
          error: 'This page was out of date. Please sign in again.',
        });
      }

      const result = await passwordStep(req, res, entry);
      if (result.error) {
        return renderLogin(res.status(result.locked ? 429 : 401), entry, { email, error: result.error });
      }
      return res.redirect(303, result.redirect);
    } catch (err) {
      return next(err);
    }
  };
}

router.get('/login', showLogin('desktop'));
router.get('/field/login', showLogin('field'));
router.post('/login', loginLimiter, handleLogin('desktop'));
router.post('/field/login', loginLimiter, handleLogin('field'));

/**
 * JSON version of the password step for the field PWA. It answers with the
 * next URL to open (an MFA page, or /field when this phone is trusted).
 * CSRF: JSON bodies are accepted without a token (see csrf.verifyApi).
 */
router.post('/api/auth/login', loginLimiter, csrf.verifyApi, async (req, res, next) => {
  try {
    const entry = req.body.entry === 'desktop' ? 'desktop' : 'field';
    const result = await passwordStep(req, res, entry);
    if (result.error) return res.status(result.locked ? 429 : 401).json({ error: 'login_failed', message: result.error });
    return res.json({ ok: true, redirect: result.redirect, mfaRequired: result.redirect.startsWith('/mfa') });
  } catch (err) {
    return next(err);
  }
});

/** Who is signed in. The PWA calls this before syncing so entries go out under the right person. */
router.get('/api/auth/me', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'unauthorized' });
  const { id, name, email, roles, permissions, mustChangePassword } = req.user;
  return res.json({ user: { id, name, email, roles, permissions, mustChangePassword }, csrfToken: req.csrfToken() });
});

// ---------------------------------------------------------------------------
// MFA
// ---------------------------------------------------------------------------

/** First sign-in (or after an MFA reset): show a QR code for the authenticator app. */
router.get('/mfa/setup', async (req, res, next) => {
  try {
    const pending = getPending(req);
    if (!pending) return res.redirect('/login');

    const { rows } = await db.query('SELECT email, totp_secret, mfa_enabled FROM users WHERE id = $1', [pending.userId]);
    const account = rows[0];
    if (!account) return res.redirect('/login');
    if (account.mfa_enabled && account.totp_secret) return res.redirect('/mfa/verify');

    // The new secret waits in the session (not the database) until the user
    // proves it works, so an abandoned setup leaves no half-enrolled account.
    if (!pending.setupSecret) pending.setupSecret = totp.generateSecret();
    const otpauthUrl = totp.keyuri(account.email, ISSUER, pending.setupSecret);
    const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 200 });

    return res.render('auth/mfa-setup', {
      title: 'Set up sign-in codes',
      entry: pending.entry,
      qrDataUrl,
      otpauthUrl,
      secret: pending.setupSecret,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/mfa/setup', loginLimiter, csrf.verify, async (req, res, next) => {
  try {
    const pending = getPending(req);
    if (!pending || !pending.setupSecret) return res.redirect('/login');

    if (await isLockedOut(pending.userId)) {
      delete req.session.pending;
      return renderLogin(res.status(429), pending.entry, { error: LOCKED_MESSAGE });
    }

    const code = String(req.body.code || '').replace(/\s/g, '');
    const setupStep = verifyTotpStep(code, pending.setupSecret);
    if (setupStep === null) {
      if (await recordFailure(req, pending.userId, 'MFA_FAILED', 'setup_bad_code')) {
        delete req.session.pending;
        return renderLogin(res.status(429), pending.entry, { error: LOCKED_MESSAGE });
      }
      const { rows } = await db.query('SELECT email FROM users WHERE id = $1', [pending.userId]);
      const otpauthUrl = totp.keyuri(rows[0].email, ISSUER, pending.setupSecret);
      return res.status(401).render('auth/mfa-setup', {
        title: 'Set up sign-in codes',
        entry: pending.entry,
        qrDataUrl: await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 200 }),
        otpauthUrl,
        secret: pending.setupSecret,
        error: 'That code didn’t match. Check the app shows SR&C and try the newest code.',
      });
    }

    // Code works: save the secret, encrypted at rest, and burn this code's step
    // so the same code can't be replayed on /mfa/verify. First writer wins:
    // the row must still be unenrolled and on the password version this login
    // started with, so a second setup page open elsewhere can't overwrite a
    // secret that was just enrolled.
    const enrolled = await db.query(
      `UPDATE users
          SET totp_secret = $1, totp_last_used_step = $2, mfa_enabled = TRUE, mfa_enrolled_at = NOW()
        WHERE id = $3 AND mfa_enabled = FALSE AND totp_secret IS NULL AND credential_version = $4
        RETURNING id`,
      [encryptTotpSecret(pending.setupSecret), setupStep, pending.userId, pending.credVersion]
    );
    if (enrolled.rowCount !== 1) {
      // Someone (another tab or device) finished setup first, or the password
      // changed: this secret is thrown away and the login starts again.
      delete req.session.pending;
      await logAudit(req, 'MFA_SETUP_SUPERSEDED', 'users', pending.userId, { actorUserId: pending.userId });
      return res.redirect(303, '/login');
    }
    await logAudit(req, 'MFA_ENROLLED', 'users', pending.userId, { actorUserId: pending.userId });

    const user = await fetchUser(pending.userId);
    // The password was changed or reset while this login waited for its code:
    // the password it started with is no longer valid, so start again.
    if (!user || user.credentialVersion !== pending.credVersion) {
      delete req.session.pending;
      return res.redirect(303, '/login');
    }
    const redirect = await completeLogin(req, res, user, pending.entry, { trustDevice: req.body.trust === 'on' });
    return res.redirect(303, redirect);
  } catch (err) {
    return next(err);
  }
});

/** Returning user on a new or untrusted browser: ask for the 6-digit code. */
router.get('/mfa/verify', (req, res) => {
  const pending = getPending(req);
  if (!pending) return res.redirect('/login');
  return res.render('auth/mfa-verify', { title: 'Enter your code', entry: pending.entry, error: null });
});

router.post('/mfa/verify', loginLimiter, csrf.verify, async (req, res, next) => {
  try {
    const pending = getPending(req);
    if (!pending) return res.redirect('/login');

    if (await isLockedOut(pending.userId)) {
      delete req.session.pending;
      return renderLogin(res.status(429), pending.entry, { error: LOCKED_MESSAGE });
    }

    const { rows } = await db.query('SELECT totp_secret, mfa_enabled FROM users WHERE id = $1', [pending.userId]);
    const account = rows[0];
    if (!account || !account.totp_secret) return res.redirect('/mfa/setup');

    // People may type a space in the middle of the code.
    const code = String(req.body.code || '').replace(/\s/g, '');
    const plaintextSecret = decryptTotpSecret(account.totp_secret);
    const step = verifyTotpStep(code, plaintextSecret);

    // Claim the step atomically: only a step newer than the last accepted one
    // wins, so a replayed code (or two parallel posts of it) fails.
    let accepted = false;
    if (step !== null) {
      const claimed = await db.query(
        `UPDATE users SET totp_last_used_step = $2
          WHERE id = $1 AND (totp_last_used_step IS NULL OR totp_last_used_step < $2)
          RETURNING id`,
        [pending.userId, step]
      );
      accepted = claimed.rowCount === 1;
    }

    if (!accepted) {
      const reason = step === null ? 'bad_code' : 'replayed_code';
      if (await recordFailure(req, pending.userId, 'MFA_FAILED', reason)) {
        delete req.session.pending;
        return renderLogin(res.status(429), pending.entry, { error: LOCKED_MESSAGE });
      }
      return res.status(401).render('auth/mfa-verify', {
        title: 'Enter your code',
        entry: pending.entry,
        error:
          reason === 'replayed_code'
            ? 'That code was already used. Wait for the next code in your app and try again.'
            : 'That code didn’t match. Codes change every 30 seconds — try the newest one.',
      });
    }

    // Rows saved before migration 009 are plaintext: encrypt them now.
    if (!isEncrypted(account.totp_secret)) {
      await db.query('UPDATE users SET totp_secret = $1 WHERE id = $2 AND totp_secret = $3', [
        encryptTotpSecret(plaintextSecret),
        pending.userId,
        account.totp_secret,
      ]);
    }

    const user = await fetchUser(pending.userId);
    // The password was changed or reset while this login waited for its code:
    // the password it started with is no longer valid, so start again.
    if (!user || user.credentialVersion !== pending.credVersion) {
      delete req.session.pending;
      return res.redirect(303, '/login');
    }
    const redirect = await completeLogin(req, res, user, pending.entry, { trustDevice: req.body.trust === 'on' });
    return res.redirect(303, redirect);
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// Logout
// ---------------------------------------------------------------------------

/**
 * Same-site check for logout. Browsers send an Origin (or at least Referer)
 * header on every POST; a forged form on another site would carry that site's
 * origin. Logout accepts either a valid CSRF token or a matching origin, so the
 * plain "Sign out" form in the admin header and the field app's fetch() both work.
 */
function sameOrigin(req) {
  const source = req.get('origin') || req.get('referer');
  if (!source) return false;
  try {
    return new URL(source).host === req.get('host');
  } catch (err) {
    return false;
  }
}

/**
 * POST only (a GET logout link could be triggered by any image tag on another
 * site). The trusted-device cookie is kept on purpose: signing out doesn't make
 * this phone a stranger.
 */
router.post('/logout', (req, res, next) => {
  const expected = req.session.csrfToken;
  const sent = String((req.body && req.body._csrf) || req.get('x-csrf-token') || '');
  const tokenOk = expected && sent.length === expected.length && crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));
  if (!tokenOk && !sameOrigin(req)) return res.status(403).type('text').send('Sign-out blocked: request did not come from this site.');

  const toField = req.session.loginEntry === 'field' || (req.body && req.body.entry === 'field');
  const actorId = req.session.userId || null;
  const sid = req.sessionID;

  Promise.all([
    logAudit(req, 'LOGOUT', 'users', actorId, {}),
    actorId
      ? db.query('UPDATE user_sessions SET ended_at = NOW() WHERE sid = $1 AND ended_at IS NULL', [sid]).catch(() => {})
      : null,
  ]).finally(() => {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie('srca.sid', { path: '/' });
      const target = `${toField ? '/field/login' : '/login'}?signedout=1`;
      if (req.is('application/json') || (req.get('accept') || '').includes('application/json')) {
        return res.json({ ok: true, redirect: target });
      }
      return res.redirect(303, target);
    });
  });
});

// ---------------------------------------------------------------------------
// Change password (self-service, any signed-in staff member)
// ---------------------------------------------------------------------------
// Here, not under /admin, so field-only accounts and read-only Viewers can use
// it too. Preview-as-Role still blocks it (middleware/readOnly.js). MFA is not
// touched. Wrong "current password" tries count toward the same lockout as
// sign-in, so a borrowed, already-signed-in browser can't guess it.

function renderPassword(req, res, { error = null, changed = false } = {}) {
  return res.render('auth/password', {
    title: 'Change password',
    error,
    changed,
    required: Boolean(req.user && req.user.mustChangePassword),
    entry: req.session.loginEntry === 'field' ? 'field' : 'desktop',
    backHref: isAdminUser(req.user) ? '/admin' : '/field/',
  });
}

router.get('/account/password', requireLogin, (req, res) => renderPassword(req, res, { changed: req.query.changed === '1' }));
// (While must_change_password is set, middleware/auth.js requirePasswordChange sends every other page here.)

router.post('/account/password', passwordLimiter, requireLogin, csrf.verify, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const current = String(req.body.current_password || '');
    const nextPassword = String(req.body.new_password || '');
    const confirm = String(req.body.confirm_password || '');
    // Shows the password page again with an error. The password is not changed.
    const refuse = (status, error) => renderPassword(req, res.status(status), { error });

    if (await isLockedOut(userId)) return refuse(429, LOCKED_MESSAGE);
    const problem = passwordProblem(nextPassword)
      || (nextPassword !== confirm ? 'The two new passwords do not match.' : null);
    if (problem) return refuse(400, problem);

    const { rows } = await db.query('SELECT password_hash FROM users WHERE id = $1', [userId]);
    if (!current || current.length > 200 || !(await bcrypt.compare(current, rows[0].password_hash))) {
      const locked = await recordFailure(req, userId, 'PASSWORD_CHANGE_FAILED', 'bad_current_password');
      return locked ? refuse(429, LOCKED_MESSAGE) : refuse(401, 'Your current password is not right.');
    }
    if (nextPassword === current) return refuse(400, 'Pick a new password that is different from the current one.');

    // One transaction: new hash + credential version, trusted devices revoked,
    // other sessions ended, audit row. This session stays signed in.
    const result = await setPassword(req, userId, await bcrypt.hash(nextPassword, 12), {
      mustChange: false, auditAction: 'PASSWORD_CHANGED', keepSid: req.sessionID,
    });
    req.session.credVersion = result.credentialVersion;
    await new Promise((resolve, reject) => req.session.save((err) => (err ? reject(err) : resolve())));
    return res.redirect(303, '/account/password?changed=1');
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// Preview as role (RBAC spec): "what does a Viewer / Field Reviewer see?"
// ---------------------------------------------------------------------------
// These live here, next to sign-in, because they change which permissions the
// session acts with. They are mounted before the admin router, so each one
// checks the login and CSRF token itself.
//
// The swap happens in middleware/auth.js (applyPreviewRole). While a preview
// is on, middleware/readOnly.js answers 403 to every write except
// POST /admin/preview/stop and POST /logout, so a preview can never be used to
// act with someone else's permissions.

/** Start previewing a role. Body: role_id. Needs roles:manage on the real account. */
router.post('/admin/preview/start', csrf.verify, async (req, res, next) => {
  try {
    if (!req.user) return res.redirect('/login');
    if (!hasPermission(req.user, 'roles:manage')) return forbidden(req, res);

    const roleId = Number.parseInt(req.body.role_id, 10);
    if (!Number.isInteger(roleId) || roleId <= 0) return res.redirect(303, '/admin/roles');

    const { rows } = await db.query(
      `SELECT r.id, r.role_name,
              COALESCE(array_agg(p.permission_key) FILTER (WHERE p.permission_key IS NOT NULL), '{}') AS permissions
         FROM roles r
         LEFT JOIN role_permissions rp ON rp.role_id = r.id
         LEFT JOIN permissions p       ON p.id = rp.permission_id
        WHERE r.id = $1
        GROUP BY r.id`,
      [roleId]
    );
    const role = rows[0];
    if (!role) return res.redirect(303, '/admin/roles');

    // A field-only role (e.g. Field Worker) can't open /admin at all, so a
    // preview would just be a 403 page with no way back. Say so instead.
    if (!isAdminUser({ permissions: role.permissions })) {
      return forbidden(req, res, `${role.role_name} has no admin access. Those accounts only use the field app at /field.`);
    }

    // You can only preview a role whose permissions you already hold. Without
    // this, a "Role & User Admin" (roles:manage only) could preview Master and
    // READ donor giving ranges, the consent list, or the CSV export, because
    // the read-only guard blocks writes during a preview but not reads.
    const actor = req.realUser || req.user;
    const missing = role.permissions.filter((k) => !hasPermission(actor, k));
    if (missing.length) {
      await logAudit(req, 'PREVIEW_ROLE_REFUSED', 'roles', role.id, { role_name: role.role_name, missing });
      return forbidden(req, res, `You can only preview roles whose permissions you already have. ${role.role_name} also needs: ${missing.join(', ')}.`);
    }

    req.session.previewRoleId = role.id;
    await logAudit(req, 'PREVIEW_ROLE_STARTED', 'roles', role.id, { role_name: role.role_name });
    return res.redirect(303, '/admin');
  } catch (err) {
    return next(err);
  }
});

/** End the preview and go back to the admin's own permissions. Always allowed. */
router.post('/admin/preview/stop', csrf.verify, async (req, res, next) => {
  try {
    if (!req.user) return res.redirect('/login');
    const roleId = req.session.previewRoleId;
    delete req.session.previewRoleId;
    if (roleId) await logAudit(req, 'PREVIEW_ROLE_STOPPED', 'roles', roleId, {});
    return res.redirect(303, '/admin/roles');
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
