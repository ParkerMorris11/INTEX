#!/usr/bin/env node
/**
 * test-copy.js: a safe local copy of the app with labelled synthetic accounts.
 *
 * Why: the team must rehearse field entry, review and publishing WITHOUT ever
 * creating test entries on the live site (approved entries change the public
 * numbers). This runs main on a laptop against a local throwaway database.
 *
 *   node scripts/test-copy.js setup    migrate, seed, create 3 test accounts
 *   node scripts/test-copy.js start    run the app on this laptop (photos in the database)
 *   node scripts/test-copy.js status   list the test accounts and what they own (read-only)
 *   node scripts/test-copy.js remove   delete the test accounts and what they own
 *
 * The database comes ONLY from the DATABASE_URL environment variable (never
 * from a file, never hard-coded). It is never printed in full: host and
 * database name only. Every command refuses unless the safety rules hold.
 *
 * Marker: a test-copy account has an email at @example.test AND a display name
 * starting "TEST COPY". Everything a tester creates is found by its owner being
 * one of those accounts. Nothing else is ever touched.
 *
 * Uses only what the app already has: no new dependency, no new SQL files,
 * no change under src/.
 */
'use strict';

const path = require('path');
const crypto = require('crypto');

const APP_DIR = path.join(__dirname, '..');

const MARKER_DOMAIN = 'example.test'; // reserved test domain (RFC 6761): mail can never go anywhere real
const MARKER_NAME_PREFIX = 'TEST COPY';
const REMOVED_NAME = `${MARKER_NAME_PREFIX} (removed)`;

/** The three synthetic accounts. Role names come from seeds/01_reference.sql. */
const ACCOUNTS = [
  { key: 'field-worker', label: 'Field Worker', role: 'Field Worker', lands: '/field' },
  { key: 'reviewer', label: 'Reviewer', role: 'Field Publisher', lands: '/admin' },
  { key: 'viewer', label: 'Viewer', role: 'Viewer', lands: '/admin' },
].map((a) => ({ ...a, email: `test-copy-${a.key}@${MARKER_DOMAIN}`, fullName: `${MARKER_NAME_PREFIX} ${a.label}` }));

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);
// Names we know belong to the live site or the graders' demo (same idea as scripts/check.js), plus anything that looks like one.
const KNOWN_DB_NAMES = /^(srca|srca_prod|srca_demo|postgres|ebdb|template0|template1)$/;
const LOOKS_LIKE_LIVE = /prod|demo|live/;
// Variables that would make the app load the real AWS configuration.
const AWS_VARS = ['APP_SECRET_ARN', 'DB_SECRET_ARN', 'DB_HOST'];

/** What we may print about a database URL: host and database name only. */
function describeUrl(databaseUrl) {
  try {
    const u = new URL(databaseUrl);
    return { host: u.hostname.replace(/^\[|\]$/g, ''), database: decodeURIComponent(u.pathname.replace(/^\//, '')) };
  } catch (err) {
    return { host: '(unreadable)', database: '(unreadable)' };
  }
}

/**
 * The safety rules. Pure: pass the settings in, get back the list of failed
 * rules (empty = safe). Each message names the rule that failed.
 *
 * @param {{ nodeEnv?: string, databaseUrl?: string, awsVars?: string[] }} input
 * @returns {{ ok: boolean, problems: string[], host?: string, database?: string }}
 */
function checkSafety({ nodeEnv, databaseUrl, awsVars = [] } = {}) {
  const problems = [];

  if (String(nodeEnv || '').toLowerCase() === 'production') {
    problems.push('Rule 1: NODE_ENV is production. The test copy never runs in production mode.');
  }
  if (awsVars.length) {
    problems.push(`Rule 4: ${awsVars.join(', ')} is set, which points the app at AWS. Unset it for the test copy.`);
  }

  let host = '';
  let database = '';
  if (!databaseUrl) {
    problems.push('Rule 2: DATABASE_URL is not set. Set it to a local database, for example postgres://postgres@127.0.0.1:5432/srca_test_copy');
    return { ok: false, problems };
  }
  let parsed = null;
  try {
    parsed = new URL(databaseUrl);
  } catch (err) {
    problems.push('Rule 2: DATABASE_URL is not a readable postgres:// address.');
    return { ok: false, problems };
  }
  ({ host, database } = describeUrl(databaseUrl));

  // ?host=... in the query can override the host part, so it must not be there.
  const sneaky = ['host', 'hostaddr', 'service', 'dbname', 'options'].filter((k) => parsed.searchParams.has(k));
  if (sneaky.length) {
    problems.push(`Rule 2: DATABASE_URL has ${sneaky.join(', ')} in its query string, which could point somewhere else. Remove it.`);
  }
  if (!LOCAL_HOSTS.has(host)) {
    problems.push(`Rule 2: the database host "${host || '(none)'}" is not 127.0.0.1, localhost or ::1. The test copy only runs against a database on this laptop.`);
  }
  if (!database) {
    problems.push('Rule 3: DATABASE_URL has no database name.');
  } else if (KNOWN_DB_NAMES.test(database.toLowerCase()) || LOOKS_LIKE_LIVE.test(database.toLowerCase())) {
    problems.push(`Rule 3: the database name "${database}" looks like a production or demo database. Make a new one, for example srca_test_copy.`);
  }

  return { ok: problems.length === 0, problems, host, database };
}

/** A password the person can type on a phone: 20 characters, letters and digits, no look-alikes. */
function generatePassword() {
  const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(20);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) out += alphabet[bytes[i] % alphabet.length];
  return `Tc-${out}`;
}

// SQL fragment: the one definition of "is a test-copy account".
const IS_TEST_COPY = `u.email LIKE '%@${MARKER_DOMAIN}' AND u.full_name LIKE '${MARKER_NAME_PREFIX}%'`;

async function findAccounts(q) {
  const { rows } = await q.query(
    `SELECT u.id, u.email, u.full_name, u.is_active, u.mfa_enabled,
            COALESCE((SELECT string_agg(r.role_name, ', ' ORDER BY r.role_name)
                        FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id), '') AS roles
       FROM users u WHERE ${IS_TEST_COPY} ORDER BY u.id`
  );
  return rows;
}

/**
 * Run migrations and seeds with the app's own functions, then create the three
 * accounts. Returns the accounts with their one-time passwords.
 * Refuses (throws) if active test-copy accounts already exist.
 */
async function setup({ pool, log = () => {} } = {}) {
  const { migrate } = require('../src/db/migrate');
  const { seed } = require('../src/db/seeds/seed');
  const bcrypt = require('bcrypt');

  await migrate({ pool, log });
  // applySeedAccounts:false = reference data and demo content only. The five
  // shared demo logins are NOT created, so nobody has to know their password.
  await seed({ pool, log, applySeedAccounts: false });

  const existing = (await findAccounts(pool)).filter((a) => a.is_active);
  if (existing.length) {
    throw new Error(`The test accounts already exist (${existing.length}). Run "remove" first if you want fresh ones.`);
  }

  const created = [];
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const a of ACCOUNTS) {
      const password = generatePassword();
      const hash = await bcrypt.hash(password, 12);
      // No authenticator (totp_secret NULL, mfa_enabled FALSE): each person enrols at first sign-in.
      const { rows } = await client.query(
        'INSERT INTO users (email, full_name, password_hash) VALUES ($1, $2, $3) RETURNING id',
        [a.email, a.fullName, hash]
      );
      const granted = await client.query(
        'INSERT INTO user_roles (user_id, role_id) SELECT $1, id FROM roles WHERE role_name = $2',
        [rows[0].id, a.role]
      );
      if (granted.rowCount !== 1) throw new Error(`Role "${a.role}" is missing. The seed did not run.`);
      created.push({ id: rows[0].id, email: a.email, fullName: a.fullName, role: a.role, lands: a.lands, password });
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
  return created;
}

/** Counts of what each test-copy account owns. Read-only. */
async function status({ pool } = {}) {
  const accounts = await findAccounts(pool);
  const out = [];
  for (const a of accounts) {
    const one = async (sql) => (await pool.query(sql, [a.id])).rows[0].n;
    out.push({
      email: a.email,
      name: a.full_name,
      roles: a.roles,
      active: a.is_active,
      mfaEnrolled: a.mfa_enabled,
      entries: await one('SELECT COUNT(*)::int AS n FROM field_entries WHERE recorded_by = $1'),
      photos: await one('SELECT COUNT(*)::int AS n FROM media_assets WHERE uploaded_by = $1'),
      inquiries: await one('SELECT COUNT(*)::int AS n FROM inquiries WHERE owner_user_id = $1'),
      sessions: await one('SELECT COUNT(*)::int AS n FROM user_sessions WHERE user_id = $1'),
      auditRows: await one('SELECT COUNT(*)::int AS n FROM audit_logs WHERE actor_user_id = $1'),
    });
  }
  return out;
}

/**
 * Delete exactly what the test-copy accounts own, then the accounts, in one
 * transaction. Harmless to run twice.
 *
 * audit_logs is append-only (a database trigger blocks DELETE), and other
 * tables point at users with ON DELETE RESTRICT. An account that cannot be
 * deleted for that reason is deactivated, renamed "TEST COPY (removed)" with
 * a removed- email (still at the marker domain), signed out and stripped of
 * its authenticator, and reported as "kept". Its audit rows stay. Accounts
 * already switched off this way are skipped on later runs.
 */
async function remove({ pool } = {}) {
  const report = { entries: 0, photos: 0, consentRecords: 0, sessions: 0, inquiriesUnassigned: 0, deleted: [], kept: [], auditRowsLeft: 0 };
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const accounts = (await client.query(`SELECT u.id, u.email FROM users u WHERE ${IS_TEST_COPY} AND u.full_name <> $1 ORDER BY u.id`, [REMOVED_NAME])).rows;
    const ids = accounts.map((a) => a.id);

    if (ids.length) {
      // Sessions: the readable record, plus any session row that names the user.
      const sess = await client.query(
        `DELETE FROM session WHERE sid IN (SELECT sid FROM user_sessions WHERE user_id = ANY($1::int[]))
            OR (sess->>'userId') = ANY($2::text[])`,
        [ids, ids.map(String)]
      );
      report.sessions = sess.rowCount;

      // Entries they recorded. Cascades to photo links, consent records and sync conflicts.
      const photoLinks = await client.query(
        'SELECT media_id FROM field_entry_photos WHERE entry_id IN (SELECT id FROM field_entries WHERE recorded_by = ANY($1::int[]))',
        [ids]
      );
      report.consentRecords = (await client.query(
        'SELECT COUNT(*)::int AS n FROM consent_records WHERE recorded_by = ANY($1::int[]) OR field_entry_id IN (SELECT id FROM field_entries WHERE recorded_by = ANY($1::int[]))',
        [ids]
      )).rows[0].n;
      const entries = await client.query('DELETE FROM field_entries WHERE recorded_by = ANY($1::int[])', [ids]);
      report.entries = entries.rowCount;
      // Their photo files (stored in the database). Linked media first, then anything else they uploaded.
      const media = await client.query(
        'DELETE FROM media_assets WHERE id = ANY($1::int[]) OR uploaded_by = ANY($2::int[])',
        [photoLinks.rows.map((r) => r.media_id), ids]
      );
      report.photos = media.rowCount;

      // Inquiries are public submissions, not theirs to delete: only let go of the owner link.
      report.inquiriesUnassigned = (await client.query(
        'UPDATE inquiries SET owner_user_id = NULL WHERE owner_user_id = ANY($1::int[])', [ids]
      )).rowCount;

      for (const a of accounts) {
        const audit = (await client.query('SELECT COUNT(*)::int AS n FROM audit_logs WHERE actor_user_id = $1', [a.id])).rows[0].n;
        await client.query('SAVEPOINT one_user');
        try {
          await client.query('DELETE FROM users WHERE id = $1', [a.id]); // cascades roles, devices, sign-in records
          await client.query('RELEASE SAVEPOINT one_user');
          report.deleted.push(a.email);
        } catch (err) {
          await client.query('ROLLBACK TO SAVEPOINT one_user');
          // Still pointed at by an append-only audit row or another table: keep the row, switch it off.
          await client.query(
            `UPDATE users SET is_active = FALSE, full_name = $2, email = $3, totp_secret = NULL, mfa_enabled = FALSE
              WHERE id = $1`,
            [a.id, REMOVED_NAME, `removed-${a.id}-test-copy@${MARKER_DOMAIN}`]
          );
          await client.query('DELETE FROM trusted_devices WHERE user_id = $1', [a.id]);
          await client.query('DELETE FROM user_sessions WHERE user_id = $1', [a.id]);
          await client.query('RELEASE SAVEPOINT one_user');
          report.kept.push({ email: a.email, auditRows: audit, reason: err.code === '23503' ? 'still referenced (audit log is append-only)' : err.message });
        }
        report.auditRowsLeft += audit;
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
  return report;
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function safetyOrExit(command) {
  const result = checkSafety({
    nodeEnv: process.env.NODE_ENV,
    databaseUrl: process.env.DATABASE_URL,
    awsVars: AWS_VARS.filter((k) => process.env[k]),
  });
  if (!result.ok) {
    console.error(`test-copy ${command}: REFUSED. Nothing was changed.`);
    for (const p of result.problems) console.error(`  - ${p}`);
    process.exit(2);
  }
  console.log(`Database: ${result.database} on ${result.host} (checked: local, not a live or demo name)`);
  return result;
}

function printStatus(rows) {
  if (!rows.length) {
    console.log('No test-copy accounts found.');
    return;
  }
  for (const r of rows) {
    console.log(`${r.email}  [${r.roles || 'no role'}]  ${r.active ? 'active' : 'switched off'}  MFA ${r.mfaEnrolled ? 'enrolled' : 'not yet'}`);
    console.log(`    entries ${r.entries}, photos ${r.photos}, inquiries owned ${r.inquiries}, sign-ins ${r.sessions}, audit rows ${r.auditRows}`);
  }
}

async function main(argv) {
  const command = argv[2];
  if (!['setup', 'start', 'status', 'remove'].includes(command)) {
    console.error('Usage: node scripts/test-copy.js <setup|start|status|remove>');
    process.exit(1);
  }
  // Never fall back to a value from app/.env: the database must be named in the shell on purpose.
  if (!process.env.NODE_ENV) process.env.NODE_ENV = 'development';
  safetyOrExit(command);

  if (command === 'start') {
    const { spawn } = require('child_process');
    const port = process.env.PORT || '3000';
    console.log(`Starting the test copy on http://localhost:${port}  (photos in the database, no AWS, no email sent)`);
    const child = spawn(process.execPath, ['server.js'], {
      cwd: APP_DIR,
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_ENV: 'development',
        PORT: port,
        PHOTO_STORAGE: 'db',
        S3_BUCKET: '',
        PHOTOS_BUCKET: '',
        SES_FROM_EMAIL: '',
        BEDROCK_MODEL_ID: '',
        APP_SECRET_ARN: '',
        DB_SECRET_ARN: '',
        DB_HOST: '',
        MFA_ENFORCED: 'true',
      },
    });
    child.on('exit', (code) => process.exit(code || 0));
    return;
  }

  const db = require('../src/config/db');
  try {
    if (command === 'setup') {
      const accounts = await setup({ pool: db.pool, log: (...m) => console.log(...m) });
      console.log('\nCreated 3 synthetic accounts. The passwords are shown ONCE. Copy them now. They are not saved anywhere.\n');
      for (const a of accounts) console.log(`  ${a.fullName}\n    email:    ${a.email}\n    password: ${a.password}\n    role:     ${a.role}  (lands on ${a.lands})`);
      console.log('\nNo authenticator yet: each account sets one up at its first sign-in.');
      console.log('Next: node scripts/test-copy.js start');
    } else if (command === 'status') {
      printStatus(await status({ pool: db.pool }));
    } else if (command === 'remove') {
      const r = await remove({ pool: db.pool });
      console.log(`Removed: ${r.entries} entries, ${r.photos} photos, ${r.consentRecords} consent records, ${r.sessions} sessions.`);
      if (r.inquiriesUnassigned) console.log(`Let go of the owner on ${r.inquiriesUnassigned} inquiries (the inquiries themselves are untouched).`);
      console.log(`Accounts deleted: ${r.deleted.length ? r.deleted.join(', ') : 'none'}.`);
      for (const k of r.kept) {
        console.log(`Account kept but switched off and renamed: ${k.email} (${k.reason}; ${k.auditRows} audit rows stay, the audit log is append-only).`);
      }
      if (!r.deleted.length && !r.kept.length) console.log('Nothing to remove. Already clean.');
    }
  } finally {
    await db.pool.end().catch(() => {});
  }
}

if (require.main === module) {
  main(process.argv).then(
    () => {
      // `start` keeps running through its child process; others end here.
      if (process.argv[2] !== 'start') process.exit(0);
    },
    (err) => {
      console.error(`test-copy ${process.argv[2]} failed: ${err.message}`);
      process.exit(1);
    }
  );
}

module.exports = { checkSafety, setup, status, remove, describeUrl, generatePassword, ACCOUNTS, MARKER_DOMAIN, MARKER_NAME_PREFIX };
