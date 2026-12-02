'use strict';
/**
 * activity-since.js: a READ-ONLY report of what was added or approved since a
 * given time, and by whom. Rows from the original seed are marked SEEDED,
 * everything else is marked NEW. It never writes: the connection runs inside a
 * READ ONLY transaction, so Postgres itself refuses any write.
 *
 *   node scripts/activity-since.js --since "2026-12-03T18:00:00-07:00"
 *   node scripts/activity-since.js --since "2026-12-03T18:00:00-07:00" --json
 *
 * Privacy: shows display names and role names only. No email addresses, no
 * phone numbers, no inquiry message text, no connection password.
 */
const path = require('path');

// How a seeded row is recognised (see src/db/seeds/02_demo_data.sql):
//  - field entries: the fixed client_submission_id UUIDs 00000000-0000-4000-8000-...
//  - users: the five fixed demo sign-in emails
//  - inquiries: the three fixed example.* contacts
//  - site content: the "(seed)" revision note
const SEED_UUID_LIKE = '00000000-0000-4000-8000-%';
const SEED_USER_EMAILS = ['admin@srca.life', 'editor@srca.life', 'viewer@srca.life', 'field@srca.life', 'reviewer@srca.life'];
const SEED_CONTACT_EMAILS = ['morgan.ellis@example.org', 'priya.raman@example.edu', 'tomasi.k@example.com'];
const ROW_CAP = 200;

/** Reads --since (required) and --json. Throws a plain message on bad input. */
function parseArgs(argv) {
  const out = { since: null, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--since') { out.sinceRaw = argv[i + 1]; i += 1; }
    else if (a.startsWith('--since=')) out.sinceRaw = a.slice(8);
    else throw new Error(`Unknown option "${a}". Use --since "<time>" and optionally --json.`);
  }
  if (!out.sinceRaw) throw new Error('Missing --since. Example: --since "2026-12-03T18:00:00-07:00"');
  // Require a full date and time with a zone, so the answer is never off by a time zone.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(out.sinceRaw)) {
    throw new Error(`Cannot read --since "${out.sinceRaw}". Use a full time with a zone, like 2026-12-03T18:00:00-07:00 or 2026-12-04T01:00:00Z.`);
  }
  const d = new Date(out.sinceRaw);
  if (Number.isNaN(d.getTime())) throw new Error(`--since "${out.sinceRaw}" is not a real time.`);
  out.since = d;
  return out;
}

/**
 * Opens one connection and starts a READ ONLY transaction before anything
 * else runs. Any INSERT, UPDATE, DELETE or DDL on it fails with Postgres
 * error 25006. The caller must call client.release() when done.
 */
async function openReadOnly(pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET TRANSACTION READ ONLY');
  } catch (err) {
    client.release();
    throw err;
  }
  return client;
}

const WHO_ROLES = `(SELECT string_agg(r.role_name, ', ' ORDER BY r.role_name)
                      FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = %U%.id)`;
const who = (alias) => `${alias}.full_name AS %P%_name, ${WHO_ROLES.replace('%U%', alias)} AS %P%_roles`;
const whoCols = (alias, prefix) => who(alias).replace(/%P%/g, prefix);
const mark = (isSeed) => (isSeed ? 'SEEDED' : 'NEW');

async function buildReport(client, since) {
  const q = async (text, params) => (await client.query(text, params)).rows;
  const cap = (rows) => ({ rows: rows.slice(0, ROW_CAP), truncated: rows.length > ROW_CAP });

  const created = cap(await q(
    `SELECT fe.id, fe.entry_type, fe.created_at AS at, fe.review_status AS status,
            (fe.client_submission_id::text LIKE $2) AS seeded, ${whoCols('u', 'who')}
       FROM field_entries fe JOIN users u ON u.id = fe.recorded_by
      WHERE fe.created_at >= $1 ORDER BY fe.created_at, fe.id LIMIT ${ROW_CAP + 1}`,
    [since, SEED_UUID_LIKE]));

  // Review events: audit rows first (they keep every approve and return), then
  // entries whose approved_at / returned_at is in range but have no audit row
  // (the seeded baseline rows were approved by the seed, not through the screen).
  const reviews = cap(await q(
    `SELECT * FROM (
       SELECT a.created_at AS at, CASE a.action_type WHEN 'FIELD_ENTRY_APPROVED' THEN 'approved' ELSE 'returned' END AS event,
              fe.id, fe.entry_type, fe.review_status AS status,
              (fe.client_submission_id::text LIKE $2) AS seeded, ${whoCols('u', 'who')}
         FROM audit_logs a
         JOIN field_entries fe ON a.target_table = 'field_entries' AND a.target_id = fe.id::text
         LEFT JOIN users u ON u.id = a.actor_user_id
        WHERE a.created_at >= $1 AND a.action_type IN ('FIELD_ENTRY_APPROVED', 'FIELD_ENTRY_RETURNED')
       UNION ALL
       SELECT fe.approved_at, 'approved', fe.id, fe.entry_type, fe.review_status,
              (fe.client_submission_id::text LIKE $2), ${whoCols('u', 'who')}
         FROM field_entries fe LEFT JOIN users u ON u.id = fe.approved_by
        WHERE fe.approved_at >= $1
          AND NOT EXISTS (SELECT 1 FROM audit_logs a WHERE a.action_type = 'FIELD_ENTRY_APPROVED'
                           AND a.target_table = 'field_entries' AND a.target_id = fe.id::text)
       UNION ALL
       SELECT fe.returned_at, 'returned', fe.id, fe.entry_type, fe.review_status,
              (fe.client_submission_id::text LIKE $2), ${whoCols('u', 'who')}
         FROM field_entries fe LEFT JOIN users u ON u.id = fe.returned_by
        WHERE fe.returned_at >= $1
          AND NOT EXISTS (SELECT 1 FROM audit_logs a WHERE a.action_type = 'FIELD_ENTRY_RETURNED'
                           AND a.target_table = 'field_entries' AND a.target_id = fe.id::text)
     ) x ORDER BY at, id LIMIT ${ROW_CAP + 1}`,
    [since, SEED_UUID_LIKE]));

  // Effect on the public totals: entries that are approved NOW and were
  // approved since the time. Same columns the public view (public_impact_stats) sums.
  const [effect] = await q(
    `SELECT COUNT(*)::int AS entries,
            COALESCE(SUM(units_count)   FILTER (WHERE entry_type = 'wash_station'), 0)::int AS wash_stations,
            COALESCE(SUM(people_served) FILTER (WHERE entry_type = 'wash_station'), 0)::int AS wash_people_served,
            COALESCE(SUM(people_served) FILTER (WHERE entry_type = 'school_fees'), 0)::int  AS children_in_school,
            COALESCE(SUM(people_served) FILTER (WHERE entry_type = 'food_support'), 0)::int AS widows_supported,
            COUNT(*) FILTER (WHERE entry_type = 'business_metrics')::int AS staff_snapshots
       FROM field_entries WHERE review_status = 'approved' AND approved_at >= $1`, [since]);
  const [seededEffect] = await q(
    `SELECT COUNT(*)::int AS entries FROM field_entries
      WHERE review_status = 'approved' AND approved_at >= $1 AND client_submission_id::text LIKE $2`,
    [since, SEED_UUID_LIKE]);
  const [publicNow] = await q(
    `SELECT wash_stations, wash_people_served, children_in_school, widows_supported, local_staff FROM public_impact_stats`);
  const [returnedNow] = await q(
    `SELECT COUNT(*)::int AS entries FROM field_entries WHERE review_status = 'returned' AND returned_at >= $1`, [since]);

  const photos = cap(await q(
    `SELECT a.created_at AS at, CASE a.action_type WHEN 'PHOTO_PUBLISHED' THEN 'published' ELSE 'withdrawn' END AS event,
            a.target_id AS media_id, fe.id AS entry_id, (fe.client_submission_id::text LIKE $2) AS seeded, ${whoCols('u', 'who')}
       FROM audit_logs a
       LEFT JOIN field_entry_photos fp ON a.target_id = fp.media_id::text
       LEFT JOIN field_entries fe ON fe.id = fp.entry_id
       LEFT JOIN users u ON u.id = a.actor_user_id
      WHERE a.created_at >= $1 AND a.action_type IN ('PHOTO_PUBLISHED', 'PHOTO_UNPUBLISHED')
        AND a.target_table = 'media_assets'
      ORDER BY a.created_at, a.id LIMIT ${ROW_CAP + 1}`,
    [since, SEED_UUID_LIKE]));

  // Type and status only: no names, emails, phone numbers or message text.
  const inquiries = cap(await q(
    `SELECT i.id, i.inquiry_type, i.status, i.created_at AS at,
            (c.email = ANY($2::text[])) AS seeded
       FROM inquiries i JOIN contacts c ON c.id = i.contact_id
      WHERE i.created_at >= $1 ORDER BY i.created_at, i.id LIMIT ${ROW_CAP + 1}`,
    [since, SEED_CONTACT_EMAILS]));

  const site = cap(await q(
    `SELECT cr.id, cr.created_at AS at, cr.revision_kind AS event, s.page_slug, s.section_key,
            (COALESCE(cr.revision_note, '') LIKE '%(seed)') AS seeded, ${whoCols('u', 'who')}
       FROM cms_revisions cr JOIN cms_sections s ON s.id = cr.section_id
       LEFT JOIN users u ON u.id = cr.saved_by
      WHERE cr.created_at >= $1 AND cr.revision_kind IN ('publish', 'rollback')
      ORDER BY cr.created_at, cr.id LIMIT ${ROW_CAP + 1}`, [since]));

  const usersCreated = cap(await q(
    `SELECT u.id, u.created_at AS at, (u.email = ANY($2::text[])) AS seeded, u.is_active,
            u.full_name AS who_name, ${WHO_ROLES.replace('%U%', 'u')} AS who_roles
       FROM users u WHERE u.created_at >= $1 ORDER BY u.created_at, u.id LIMIT ${ROW_CAP + 1}`,
    [since, SEED_USER_EMAILS]));
  const usersChanged = cap(await q(
    `SELECT a.created_at AS at, a.action_type AS event, tu.id AS user_id,
            (tu.email = ANY($2::text[])) AS seeded,
            tu.full_name AS target_name, ${whoCols('u', 'who')}
       FROM audit_logs a
       LEFT JOIN users tu ON tu.id = CASE WHEN a.target_table = 'users' THEN NULLIF(regexp_replace(a.target_id, '\\D', '', 'g'), '')::int
                                           WHEN a.target_table = 'user_roles' THEN NULLIF(split_part(a.target_id, ':', 1), '')::int END
       LEFT JOIN users u ON u.id = a.actor_user_id
      WHERE a.created_at >= $1
        AND a.action_type IN ('USER_CREATED', 'USER_DEACTIVATED', 'USER_REACTIVATED', 'ROLE_ASSIGNED', 'ROLE_REMOVED',
                              'PASSWORD_RESET', 'MFA_ENROLLED')
      ORDER BY a.created_at, a.id LIMIT ${ROW_CAP + 1}`,
    [since, SEED_USER_EMAILS]));

  const signIns = cap(await q(
    `SELECT s.id, s.created_at AS at, s.login_surface AS surface, (u.email = ANY($2::text[])) AS seeded,
            u.full_name AS who_name, ${WHO_ROLES.replace('%U%', 'u')} AS who_roles
       FROM user_sessions s JOIN users u ON u.id = s.user_id
      WHERE s.created_at >= $1 ORDER BY s.created_at, s.id LIMIT ${ROW_CAP + 1}`,
    [since, SEED_USER_EMAILS]));

  return {
    since: since.toISOString(),
    generated_at: new Date().toISOString(),
    field_entries_created: created,
    field_entries_reviewed: reviews,
    public_totals_effect: { ...effect, approved_seed_rows: seededEffect.entries, returned_since: returnedNow.entries, public_totals_now: publicNow },
    photos, inquiries, site_content: site,
    users_created: usersCreated, users_changed: usersChanged, sign_ins: signIns,
  };
}

// ---------------------------------------------------------------- text output

const stamp = (d) => (d ? new Date(d).toISOString().replace('T', ' ').slice(0, 19) + 'Z' : '-');
const person = (r, p = 'who') => (r[`${p}_name`] ? `${r[`${p}_name`]} (${r[`${p}_roles`] || 'no role'})` : 'system or visitor');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function table(headers, rows) {
  if (!rows.length) return '  (none)\n';
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const line = (cells) => '  ' + cells.map((c, i) => String(c).padEnd(widths[i])).join('  ').trimEnd();
  return [line(headers), line(widths.map((w) => '-'.repeat(w))), ...rows.map(line)].join('\n') + '\n';
}

function counts(rows) {
  const n = rows.filter((r) => r.seeded).length;
  return { seeded: n, fresh: rows.length - n };
}
function summary(text, section) {
  const c = counts(section.rows);
  const more = section.truncated ? ` (only the first ${ROW_CAP} are shown)` : '';
  return `  In plain words: ${text(c)}${more}\n`;
}

function render(report, conn) {
  const o = [];
  const h = (t) => o.push(`\n== ${t} ==\n`);
  o.push('SR&C activity since a given time (READ-ONLY report: nothing was changed)');
  o.push(`Since:      ${report.since}`);
  o.push(`Run at:     ${report.generated_at}`);
  if (conn) o.push(`Database:   ${conn.database} on ${conn.host}`);

  const fe = report.field_entries_created;
  h('1. Field entries created');
  o.push(table(['ID', 'Mark', 'Type', 'Created (UTC)', 'By', 'Status'], fe.rows.map((r) => [r.id, mark(r.seeded), r.entry_type, stamp(r.at), person(r), r.status])));
  o.push(summary((c) => `${plural(c.fresh, 'new entry was', 'new entries were')} created since this time, and ${c.seeded} seeded.`, fe));

  const rv = report.field_entries_reviewed;
  h('2. Field entries approved or returned');
  o.push(table(['ID', 'Mark', 'What', 'When (UTC)', 'Reviewed by', 'Type', 'Status now'], rv.rows.map((r) => [r.id, mark(r.seeded), r.event, stamp(r.at), person(r), r.entry_type, r.status])));
  o.push(summary((c) => `${plural(c.fresh, 'review event', 'review events')} on new entries, ${c.seeded} on seeded ones.`, rv));

  const ef = report.public_totals_effect;
  h('3. Effect on the public totals');
  o.push(table(['Public number', 'Change'], [
    ['WASH stations', `+${ef.wash_stations}`], ['People served by WASH', `+${ef.wash_people_served}`],
    ['Children in school', `+${ef.children_in_school}`], ['Widows and single mothers supported', `+${ef.widows_supported}`],
    ['Staff snapshot entries (staff = latest per project, not added up)', String(ef.staff_snapshots)],
  ]));
  const pn = ef.public_totals_now;
  o.push(`  Public totals right now: ${pn.wash_stations} stations, ${pn.wash_people_served} people served, ${pn.children_in_school} children in school, ${pn.widows_supported} widows supported, ${pn.local_staff} local staff.`);
  const newN = ef.entries - ef.approved_seed_rows;
  o.push(`  In plain words: ${plural(ef.entries, 'entry was', 'entries were')} approved since this time and still ${ef.entries === 1 ? 'counts' : 'count'} on the public site (${newN} new, ${ef.approved_seed_rows} seeded). The totals are ${ef.wash_stations} stations, ${ef.wash_people_served} WASH people, ${ef.children_in_school} children and ${ef.widows_supported} widows higher because of them. ${plural(ef.returned_since, 'entry was', 'entries were')} returned since, and its numbers are out.`);
  o.push('  Note: if the time is before 2026-11-24 23:00 UTC, the seeded baseline rows count here too. They are the original 105 / 450 / 977 / 65 figures.');

  const ph = report.photos;
  h('4. Photos published or withdrawn');
  o.push(table(['Photo', 'Mark', 'What', 'When (UTC)', 'By', 'Entry'], ph.rows.map((r) => [r.media_id, mark(r.seeded), r.event, stamp(r.at), person(r), r.entry_id || '-'])));
  o.push(summary((c) => `${plural(ph.rows.length, 'photo change', 'photo changes')} (${c.fresh} new, ${c.seeded} seeded). Returning an entry also takes its photos off the site.`, ph));

  const iq = report.inquiries;
  h('5. Inquiries received (type and status only)');
  o.push(table(['ID', 'Mark', 'Type', 'Received (UTC)', 'Status'], iq.rows.map((r) => [r.id, mark(r.seeded), r.inquiry_type, stamp(r.at), r.status])));
  o.push(summary((c) => `${plural(c.fresh, 'new inquiry was', 'new inquiries were')} received, plus ${c.seeded} seeded.`, iq));

  const st = report.site_content;
  h('6. Site content published or rolled back');
  o.push(table(['Rev', 'Mark', 'What', 'When (UTC)', 'By', 'Page / section'], st.rows.map((r) => [r.id, mark(r.seeded), r.event, stamp(r.at), person(r), `${r.page_slug}/${r.section_key}`])));
  o.push(summary((c) => `${plural(c.fresh, 'new publish or rollback', 'new publishes or rollbacks')}, plus ${c.seeded} seeded.`, st));

  const uc = report.users_created;
  h('7. User accounts created');
  o.push(table(['ID', 'Mark', 'Created (UTC)', 'Account', 'Active'], uc.rows.map((r) => [r.id, mark(r.seeded), stamp(r.at), person(r, 'who'), r.is_active ? 'yes' : 'no'])));
  o.push(summary((c) => `${plural(c.fresh, 'new account was', 'new accounts were')} created, plus ${c.seeded} seeded.`, uc));
  const ux = report.users_changed;
  o.push('  Account changes (from the audit log):');
  o.push(table(['Mark', 'What', 'When (UTC)', 'Account', 'Done by'], ux.rows.map((r) => [mark(r.seeded), r.event, stamp(r.at), r.target_name || '-', person(r)])));
  o.push(summary((c) => `${plural(ux.rows.length, 'account change', 'account changes')} (${c.fresh} on new accounts, ${c.seeded} on seeded demo accounts).`, ux));

  const si = report.sign_ins;
  h('8. Sign-ins');
  o.push(table(['ID', 'Account', 'When (UTC)', 'Where', 'Who'], si.rows.map((r) => [r.id, r.seeded ? 'SEEDED' : 'NEW', stamp(r.at), r.surface, person(r)])));
  o.push(summary((c) => `${plural(si.rows.length, 'sign-in', 'sign-ins')}: ${c.seeded} on seeded demo accounts, ${c.fresh} on other accounts. "SEEDED" here means the demo account, not the time it was used.`, si));

  o.push('\nTo take an entry back out: open /admin/review, find the entry and return it with a note.');
  o.push('A returned entry leaves the public numbers and its photos go private. Do not delete rows by hand.\n');
  return o.join('\n');
}

// ----------------------------------------------------------------------- main

function connectionLabel() {
  // Host and database name only. Never the user, password or full URL.
  try {
    const raw = process.env.DATABASE_URL;
    if (raw) {
      const u = new URL(raw);
      return { host: u.hostname || 'local socket', database: decodeURIComponent(u.pathname.replace(/^\//, '')) || 'unknown' };
    }
  } catch (_) { /* fall through */ }
  return { host: process.env.PGHOST || 'unknown', database: process.env.PGDATABASE || 'unknown' };
}

async function main(argv) {
  let args;
  try { args = parseArgs(argv); } catch (err) { console.error(`activity-since: ${err.message}`); return 2; }
  require('dotenv').config({ path: path.join(__dirname, '../.env') });
  let db;
  let client;
  try {
    // Inside the try: a failure to load settings must print the short message
    // below, never a stack trace.
    await require('../src/config/loadSecrets').loadSecrets();
    db = require('../src/config/db');
    client = await openReadOnly(db.pool);
    const report = await buildReport(client, args.since);
    await client.query('ROLLBACK'); // nothing to keep: this ends the read-only transaction
    const conn = connectionLabel();
    console.log(args.json ? JSON.stringify({ database: conn, ...report }, null, 2) : render(report, conn));
    return 0;
  } catch (err) {
    console.error('activity-since: the report failed (' + (err && err.code ? err.code : 'error') + '). Nothing was changed.');
    if (client) await client.query('ROLLBACK').catch(() => {});
    return 1;
  } finally {
    if (client) client.release();
    if (db) await db.pool.end().catch(() => {});
  }
}

module.exports = { parseArgs, openReadOnly, buildReport, render, main, SEED_UUID_LIKE };

if (require.main === module) main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
