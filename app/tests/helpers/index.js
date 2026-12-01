'use strict';

/**
 * helpers/index.js — shared setup for every test file.
 *
 *   const h = require('./helpers');        // MUST be the first require
 *   before(() => h.start());               // migrate, seed if empty, start the app
 *   after(() => h.stop());                 // clean up test rows, stop the app
 *
 * The app runs in this same process (require('../src/app')) on a random free
 * port, against the real Postgres database in DATABASE_URL. Nothing is mocked:
 * sign-in, MFA, CSRF, permissions and the database rules are all the real ones.
 *
 * Test users get unique emails (t-<run>-<label>@example.org) so a run never
 * collides with an earlier one. Rows a test creates are tracked and deleted in
 * stop(). Users can't be deleted (the audit log points at them), so they are
 * deactivated instead.
 */

require('./env'); // must run before anything in src/ is loaded

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { authenticator } = require('otplib');
const { decryptTotpSecret } = require('../../src/services/totpCrypto');

const db = require('../../src/config/db');
const { migrate } = require('../../src/db/migrate');
const { seed } = require('../../src/db/seeds/seed');
const { Client, csrfFromHtml } = require('./client');

// One short id per test-file run, used in emails, titles and notes.
const RUN = `${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`;

const created = { users: [], entries: [], media: [], contactEmails: [], afterHooks: [] };

let server = null;
let baseUrl = null;

// ---------------------------------------------------------------------------
// App + database lifecycle
// ---------------------------------------------------------------------------

/**
 * Bring the database up to date and start the app on a free port.
 * Migrations always run (they are idempotent). The seed only runs on an empty
 * database (no roles yet), because the tests rely on the seeded roles,
 * projects, CMS sections and triage rules.
 */
async function start() {
  if (server) return baseUrl;
  await migrate({ pool: db.pool, log: () => {} });
  const { rows } = await db.query("SELECT COUNT(*)::int AS n FROM roles WHERE role_name = 'Viewer'");
  if (!rows[0].n) await seed({ pool: db.pool, log: () => {} });

  const app = require('../../src/app');
  server = await new Promise((resolve, reject) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
    s.on('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  return baseUrl;
}

/** Remove what this run created (unless KEEP_TEST_DATA=1), then stop the app and the pool. */
async function stop() {
  if (process.env.KEEP_TEST_DATA !== '1') await cleanup();
  if (server) {
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    await new Promise((resolve) => server.close(() => resolve()));
    server = null;
  }
  await db.pool.end().catch(() => {});
}

/** Each step is separate so one failure doesn't leave the rest behind. */
async function cleanup() {
  const step = async (label, fn) => {
    try {
      await fn();
    } catch (err) {
      console.warn(`[tests] cleanup "${label}" failed: ${err.message}`);
    }
  };

  for (const hook of created.afterHooks) await step('custom', hook);

  if (created.entries.length) {
    await step('photos', async () => {
      const { rows } = await db.query('SELECT media_id FROM field_entry_photos WHERE entry_id = ANY($1::int[])', [created.entries]);
      created.media.push(...rows.map((r) => r.media_id));
    });
    // Cascades to field_entry_photos, consent_records and field_entry_conflicts.
    await step('entries', () => db.query('DELETE FROM field_entries WHERE id = ANY($1::int[])', [created.entries]));
  }
  if (created.media.length) {
    await step('media', () => db.query('DELETE FROM media_assets WHERE id = ANY($1::int[])', [created.media]));
  }
  if (created.contactEmails.length) {
    const emails = created.contactEmails.map((e) => e.trim().toLowerCase());
    await step('inquiries', () => db.query(
      'DELETE FROM inquiries WHERE contact_id IN (SELECT id FROM contacts WHERE email = ANY($1::text[]))', [emails]
    ));
    await step('contacts', () => db.query('DELETE FROM contacts WHERE email = ANY($1::text[])', [emails]));
  }
  if (created.users.length) {
    await step('users', () => db.query('UPDATE users SET is_active = FALSE WHERE id = ANY($1::int[])', [created.users]));
  }
}

// ---------------------------------------------------------------------------
// Small lookups and values
// ---------------------------------------------------------------------------

function client(opts) {
  if (!baseUrl) throw new Error('Call h.start() in before() first.');
  return new Client(baseUrl, opts);
}

/** Today in YYYY-MM-DD (UTC); the field API accepts up to 36 hours ahead. */
function today() {
  return new Date().toISOString().slice(0, 10);
}

async function roleId(roleName) {
  const { rows } = await db.query('SELECT id FROM roles WHERE role_name = $1', [roleName]);
  if (!rows[0]) throw new Error(`Role "${roleName}" is missing. Run npm run seed on the test database.`);
  return rows[0].id;
}

/** An active project by its seed slug (falls back to any active project). */
async function projectId(slug = 'wash-stations') {
  const { rows } = await db.query(
    `SELECT id FROM projects_businesses WHERE is_active = TRUE
      ORDER BY (slug = $1) DESC, id LIMIT 1`,
    [slug]
  );
  if (!rows[0]) throw new Error('No active project found. Run npm run seed on the test database.');
  return rows[0].id;
}

/** Remember an entry id (from an API answer) so stop() deletes it. */
function trackEntry(id) {
  if (id) created.entries.push(Number(id));
  return id;
}

function trackContactEmail(email) {
  created.contactEmails.push(email);
  return email;
}

/** Run extra clean-up (e.g. putting CMS text back) when the file finishes. */
function onCleanup(fn) {
  created.afterHooks.push(fn);
}

async function auditCount(actionType, { actorId, targetId } = {}) {
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS n FROM audit_logs
      WHERE action_type = $1
        AND ($2::int IS NULL OR actor_user_id = $2::int)
        AND ($3::text IS NULL OR target_id = $3::text)`,
    [actionType, actorId || null, targetId == null ? null : String(targetId)]
  );
  return rows[0].n;
}

// ---------------------------------------------------------------------------
// Users and sign-in
// ---------------------------------------------------------------------------

let userCounter = 0;

/**
 * Make a staff account straight in the database, with the given system roles.
 * MFA is NOT set up: the first sign-in goes through /mfa/setup, like a real
 * new staff member. Returns { id, email, password, label }.
 */
async function createUser(label, roleNames = []) {
  userCounter += 1;
  const email = `t-${RUN}-${label}-${userCounter}@example.org`.toLowerCase();
  const password = `Test-Pass-${RUN}-ok`;
  // Cost 4 keeps the suite fast; the login code checks any bcrypt cost.
  const hash = await bcrypt.hash(password, 4);
  const { rows } = await db.query(
    'INSERT INTO users (email, full_name, password_hash) VALUES ($1, $2, $3) RETURNING id',
    [email, `Test ${label} ${RUN}`, hash]
  );
  const id = rows[0].id;
  created.users.push(id);

  if (roleNames.length) {
    const result = await db.query(
      `INSERT INTO user_roles (user_id, role_id)
       SELECT $1, id FROM roles WHERE role_name = ANY($2::text[])`,
      [id, roleNames]
    );
    if (result.rowCount !== roleNames.length) {
      throw new Error(`Some roles are missing (${roleNames.join(', ')}). Run npm run seed on the test database.`);
    }
  }
  return { id, email, password, label };
}

/** The half-finished login parked in the Postgres session row (setup secret lives here until confirmed). */
async function pendingFromSessionRow(c) {
  const sid = c.sessionId();
  if (!sid) return null;
  // Table names can't be $n parameters; this one comes from config, not from a user.
  const table = require('../../src/config/env').SESSION_TABLE || 'session';
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) throw new Error(`Bad SESSION_TABLE: ${table}`);
  const { rows } = await db.query(`SELECT sess FROM "${table}" WHERE sid = $1`, [sid]);
  return rows[0] && rows[0].sess ? rows[0].sess.pending || null : null;
}

/** The raw column value (ciphertext "enc:v1:..." since migration 009). */
async function rawStoredSecret(userId) {
  const { rows } = await db.query('SELECT totp_secret FROM users WHERE id = $1', [userId]);
  return rows[0] ? rows[0].totp_secret : null;
}

/** The authenticator seed, decrypted, i.e. what the user's phone holds. */
async function storedSecret(userId) {
  const raw = await rawStoredSecret(userId);
  return raw ? decryptTotpSecret(raw) : null;
}

const TOTP_STEP_MS = 30000;

/** A code for a given 30-second step number. */
function codeAtStep(secret, step) {
  return authenticator.clone({ epoch: step * TOTP_STEP_MS + 1000 }).generate(secret);
}

/**
 * A code the server will accept for this user right now. The replay guard
 * only takes a step newer than users.totp_last_used_step, and the server
 * accepts steps now-1..now+1, so pick the first unused one; if all are used
 * (several sign-ins inside one window), wait for the next step.
 */
async function freshCode(userId, secret) {
  for (;;) {
    const { rows } = await db.query('SELECT totp_last_used_step FROM users WHERE id = $1', [userId]);
    const last = rows[0] && rows[0].totp_last_used_step !== null ? Number(rows[0].totp_last_used_step) : -Infinity;
    const now = Math.floor(Date.now() / TOTP_STEP_MS);
    for (const step of [now - 1, now, now + 1]) {
      // Leave a little margin on now+1 / now-1 so the window doesn't move under us.
      if (step > last && (step !== now - 1 || Date.now() % TOTP_STEP_MS < 20000)) return codeAtStep(secret, step);
    }
    await new Promise((r) => setTimeout(r, TOTP_STEP_MS - (Date.now() % TOTP_STEP_MS) + 50));
  }
}

/**
 * Sign in through the real pages: password, then MFA.
 *   - first sign-in: /mfa/setup. The new secret is read from the database
 *     (the session row) and a code is made from it with otplib, the same way
 *     an authenticator app would.
 *   - later sign-ins on a new browser: /mfa/verify, with a code made from
 *     users.totp_secret (saved at setup).
 *   - a trusted browser skips the code.
 * Returns where the server sent the user at the end ('/admin', '/field', ...)
 * and loads the new session's CSRF token into the client.
 */
async function login(c, user, { entry = 'desktop', trust = true } = {}) {
  const loginPath = entry === 'field' ? '/field/login' : '/login';
  const page = await c.get(loginPath);
  if (page.status !== 200) throw new Error(`GET ${loginPath} gave ${page.status}`);

  const res = await c.request('POST', loginPath, {
    form: { _csrf: csrfFromHtml(page.text), email: user.email, password: user.password },
  });
  if (res.status !== 303) throw new Error(`Password step for ${user.email} gave ${res.status}`);
  let destination = res.location;

  if (destination === '/mfa/setup') {
    const setup = await c.get('/mfa/setup');
    if (setup.status !== 200) throw new Error(`GET /mfa/setup gave ${setup.status}`);
    const pending = await pendingFromSessionRow(c);
    const secret = pending && pending.setupSecret;
    if (!secret) throw new Error('No setup secret in the session row.');
    const done = await c.request('POST', '/mfa/setup', {
      form: { _csrf: csrfFromHtml(setup.text), code: authenticator.generate(secret), ...(trust ? { trust: 'on' } : {}) },
    });
    if (done.status !== 303) throw new Error(`POST /mfa/setup gave ${done.status}`);
    destination = done.location;
    user.totpSecret = await storedSecret(user.id);
  } else if (destination === '/mfa/verify') {
    const verify = await c.get('/mfa/verify');
    const secret = await storedSecret(user.id);
    const done = await c.request('POST', '/mfa/verify', {
      form: { _csrf: csrfFromHtml(verify.text), code: await freshCode(user.id, secret), ...(trust ? { trust: 'on' } : {}) },
    });
    if (done.status !== 303) throw new Error(`POST /mfa/verify gave ${done.status}`);
    destination = done.location;
  }

  await c.refreshCsrf();
  return destination;
}

/** createUser + a new browser + login, in one call. Returns { user, client, landing }. */
async function signedIn(label, roleNames, opts) {
  const user = await createUser(label, roleNames);
  const c = client();
  const landing = await login(c, user, opts);
  return { user, client: c, landing };
}

module.exports = {
  RUN,
  db,
  authenticator,
  codeAtStep,
  freshCode,
  rawStoredSecret,
  start,
  stop,
  client,
  today,
  uuid: () => crypto.randomUUID(),
  roleId,
  projectId,
  trackEntry,
  trackContactEmail,
  onCleanup,
  auditCount,
  createUser,
  login,
  signedIn,
  pendingFromSessionRow,
  storedSecret,
  csrfFromHtml,
};
