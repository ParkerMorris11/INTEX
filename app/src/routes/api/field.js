'use strict';

/**
 * Field PWA API.
 * Mounted in src/app.js as:
 *   app.use('/api/field', apiLimiter, requireLogin, csrf.verifyApi, require('./routes/api/field'))
 *
 * Endpoints (all JSON, all need a signed-in user — requireLogin answers 401
 * JSON here, which the phone turns into "sign in to sync" without losing data):
 *   GET  /me                          who is signed in (the phone tags offline entries with this id)
 *   GET  /reference-data              pillars + active projects, cached on the phone for offline dropdowns
 *   GET  /entries                     own entries (everyone's if field:review_all, unless ?mine=1)
 *   POST /entries                     create — idempotent by client_submission_id
 *   PUT  /entries/:id                 update — optimistic lock on version_number. On a clash the
 *                                     server keeps both versions in field_entry_conflicts and
 *                                     answers 409 with its copy
 *   GET  /notes, PUT/DELETE /notes/:clientNoteId   private text notes (Notes tab); PUT is idempotent by the phone-made id
 *   POST /entries/:id/photos/presign  S3 presigned PUT, or tells the phone to upload directly
 *   POST /entries/:id/photos/complete record a photo the phone already PUT to S3
 *   POST /entries/:id/photos          direct multipart upload when there is no S3 bucket
 *
 * Design notes:
 * - Phones retry a lot (timeouts, app restarts). client_submission_id is
 *   UNIQUE, so a repeat returns the row we already have (HTTP 200) instead of
 *   creating a duplicate.
 * - The pillar is always taken from the chosen project on the server, so a
 *   phone can't send a project/pillar pair that disagree (the composite
 *   foreign key would reject it anyway).
 * - Field workers only ever see their own entries. No CRM, donor or
 *   organisation-wide money totals are exposed here.
 */

const express = require('express');
const db = require('../../config/db');
const { requireLogin, requirePermission, hasPermission, isAdminUser } = require('../../middleware/permissions');
const { logAudit } = require('../../middleware/audit');
const photos = require('../../services/photos');

const router = express.Router();

// app.js already runs requireLogin before this router; repeating it here keeps
// the router safe even if someone mounts it somewhere else.
router.use(requireLogin);

// Field data is personal and phones are shared: no browser or proxy caching.
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// ---------------------------------------------------------------------------
// Entry types. These match the CHECK constraint in 002_programs_field.sql and
// the public_impact_stats view (which sums wash_station units/people,
// school_fees children and food_support widows). The phone's form.js uses the
// same keys. `metrics` lists the number columns each type may fill; anything
// else the phone sends is ignored.
// ---------------------------------------------------------------------------
const ENTRY_TYPES = {
  wash_station: {
    label: 'WASH station',
    peopleRequired: true,
    metrics: { units_count: 'int' },
    required: ['units_count'],
  },
  school_fees: {
    label: 'School enrollment / fees',
    peopleRequired: true, // children whose fees were paid = kids in school
    // Receipt stored exactly as written with its currency (decision D4);
    // staff and judge screens convert to USD for display.
    metrics: { receipt_amount: 'money', currency_code: ['SBD', 'USD'] },
    required: [],
  },
  food_support: {
    label: 'Food support (widows & single mothers)',
    peopleRequired: true,
    metrics: {},
    required: [],
  },
  business_metrics: {
    label: 'Business numbers',
    peopleRequired: false,
    metrics: { active_employees: 'int', hours_worked: 'number', monthly_revenue: 'money', currency_code: ['SBD', 'USD'] },
    required: ['active_employees'],
  },
  visit: {
    label: 'Household or project visit',
    peopleRequired: false,
    metrics: {},
    required: [],
  },
  story: {
    label: 'Community story',
    peopleRequired: false,
    consentRequired: true,
    metrics: {},
    required: [],
  },
};

// Older names from the first draft of the field spec, accepted so an older
// phone build doesn't get stuck with entries the server refuses.
const TYPE_ALIASES = { school_enrollment: 'school_fees', household_visit: 'visit' };

// Every metric column we manage. On every write, columns the chosen type
// doesn't use are set to NULL, so switching a type never leaves stale numbers.
const METRIC_COLUMNS = ['units_count', 'active_employees', 'hours_worked', 'monthly_revenue', 'receipt_amount'];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Keeps only the numbers that belong to this kind of report.
function cleanMetrics(type, raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, kind] of Object.entries(ENTRY_TYPES[type].metrics)) {
    const v = src[key];
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(kind)) {
      if (kind.includes(v)) out[key] = v;
    } else if (kind === 'int') {
      const n = Number(v);
      if (Number.isInteger(n) && n >= 0 && n < 1e7) out[key] = n;
    } else {
      const n = Number(v); // 'number' and 'money'
      if (Number.isFinite(n) && n >= 0 && n < 1e9) out[key] = Math.round(n * 100) / 100;
    }
  }
  return out;
}

/** Validates a phone payload. Returns { errors: [...] } or { value }. */
function cleanEntryInput(body, { requireConsent = true } = {}) {
  const errors = [];
  const b = body || {};
  const type = TYPE_ALIASES[b.entry_type] || b.entry_type;
  const spec = ENTRY_TYPES[type];

  if (!spec) errors.push('Choose an entry type.');
  const projectId = Number(b.project_id);
  if (!Number.isInteger(projectId) || projectId <= 0) errors.push('Choose a project or business.');

  const entryDate = typeof b.entry_date === 'string' ? b.entry_date : '';
  if (!DATE_RE.test(entryDate) || Number.isNaN(Date.parse(entryDate))) {
    errors.push('Entry date must look like 2026-12-01.');
  } else {
    // Allow a day and a half ahead for time zones (Honiara is UTC+11), nothing further.
    const latest = new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);
    if (entryDate > latest || entryDate < '2015-01-01') errors.push('Entry date is out of range.');
  }

  let peopleServed = null;
  if (b.people_served !== undefined && b.people_served !== null && b.people_served !== '') {
    peopleServed = Number(b.people_served);
    if (!Number.isInteger(peopleServed) || peopleServed < 0 || peopleServed > 1e6) {
      errors.push('People served must be a whole number, 0 or more.');
    }
  }
  if (spec && spec.peopleRequired && peopleServed === null) errors.push('Fill in how many people.');

  const metrics = spec ? cleanMetrics(type, b.details) : {};
  if (spec) {
    for (const key of spec.required) if (metrics[key] === undefined) errors.push(`Missing ${key.replace(/_/g, ' ')}.`);
  }

  // Story entries require person consent (never "no people").
  let consent = null;
  if (spec && spec.consentRequired && (requireConsent || b.consent !== undefined)) {
    const checked = photos.validateConsent(b.consent);
    if (checked.error) {
      errors.push(checked.error);
    } else if (checked.value.no_people) {
      errors.push('A story entry requires person consent.');
    } else {
      consent = checked.value;
    }
  }

  // GPS is optional: under tree canopy or indoors it often fails, and saving
  // must never be blocked by that. The typed place name is the fallback.
  let lat = null;
  let lng = null;
  if (b.latitude !== undefined && b.latitude !== null && b.latitude !== '') {
    lat = Number(b.latitude);
    lng = Number(b.longitude);
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) {
      errors.push('GPS location is not valid.');
    } else {
      lat = Math.round(lat * 1e6) / 1e6;
      lng = Math.round(lng * 1e6) / 1e6;
    }
  }

  if (errors.length) return { errors };
  // Trims a text box and cuts it if it is too long.
  const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  return {
    value: {
      entry_type: type,
      project_id: projectId,
      entry_date: entryDate,
      people_served: peopleServed,
      metrics,
      consent,
      latitude: lat,
      longitude: lng,
      location_note: text(b.location_note, 300),
      notes: text(b.notes, 2000),
      recorded_at: b.recorded_at && !Number.isNaN(Date.parse(b.recorded_at)) ? new Date(b.recorded_at) : new Date(),
    },
  };
}

/** Column → value pairs for INSERT/UPDATE (pillar comes from the project). */
function entryColumns(v, pillarId) {
  const cols = {
    project_id: v.project_id,
    pillar_id: pillarId,
    entry_type: v.entry_type,
    entry_date: v.entry_date,
    people_served: v.people_served,
    latitude: v.latitude,
    longitude: v.longitude,
    location_note: v.location_note,
    notes: v.notes,
    // currency_code is NOT NULL (default SBD) and references currency_rates.
    currency_code: v.metrics.currency_code || 'SBD',
  };
  for (const c of METRIC_COLUMNS) cols[c] = v.metrics[c] ?? null;
  return cols;
}

// ---------------------------------------------------------------------------
// Row → JSON for the phone
// ---------------------------------------------------------------------------

function isoDate(d) {
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 10);
  // pg returns DATE columns as a local-midnight Date, so read the local parts.
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Turns a database value into a number, or leaves it empty.
const num = (v) => (v === null || v === undefined ? null : Number(v));

// Shapes one saved report the way the phone expects it.
function toApiEntry(row) {
  // Rebuild the phone's `details` object from the metric columns this type uses.
  const spec = ENTRY_TYPES[row.entry_type];
  const details = {};
  if (spec) {
    for (const key of Object.keys(spec.metrics)) {
      const v = key === 'currency_code' ? row.currency_code : num(row[key]);
      if (v !== null && v !== undefined) details[key] = v;
    }
  }
  return {
    id: row.id,
    client_submission_id: row.client_submission_id,
    entry_type: row.entry_type,
    project_id: row.project_id,
    pillar_id: row.pillar_id,
    entry_date: isoDate(row.entry_date),
    people_served: num(row.people_served),
    latitude: num(row.latitude),
    longitude: num(row.longitude),
    location_note: row.location_note,
    notes: row.notes,
    details,
    version_number: row.version_number,
    review_status: row.review_status,
    reviewer_note: row.reviewer_note,
    sync_status: row.sync_status,
    recorded_at: row.recorded_at,
    updated_at: row.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** The project's pillar, or undefined if the project is missing/inactive. */
async function projectPillar(projectId) {
  const { rows } = await db.query(
    'SELECT pillar_id FROM projects_businesses WHERE id = $1 AND is_active = TRUE',
    [projectId]
  );
  return rows[0] ? rows[0].pillar_id : undefined;
}

// Loads one field report.
async function loadEntry(id) {
  const { rows } = await db.query('SELECT * FROM field_entries WHERE id = $1', [id]);
  return rows[0] || null;
}

/** Owner or reviewer may touch an entry; anyone else gets a 404 (don't reveal it exists). */
function canAccess(req, row) {
  return Number(row.recorded_by) === Number(req.user.id) || hasPermission(req.user, 'field:review_all');
}

// Turns a link id into a whole number, or nothing.
function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

router.get('/me', (req, res) => {
  res.json({
    id: req.user.id,
    name: req.user.name,
    can_submit: hasPermission(req.user, 'field:submit_own'),
    can_review: hasPermission(req.user, 'field:review_all'),
    has_admin: isAdminUser(req.user), // shows a small "Admin" link for staff who have one
  });
});

// Lists for the phone's dropdowns. The phone keeps a copy for when it is offline.
router.get('/reference-data', async (req, res, next) => {
  try {
    const [pillars, projects] = await Promise.all([
      db.query('SELECT id, slug, name FROM pillars ORDER BY display_order, name'),
      db.query(
        `SELECT id, name, pillar_id, record_kind, province_or_area
           FROM projects_businesses
          WHERE is_active = TRUE
          ORDER BY display_order, name`
      ),
    ]);
    // Only what the dropdowns need — keeps this small on 3G.
    res.json({
      as_of: new Date().toISOString(),
      pillars: pillars.rows,
      projects: projects.rows.map((p) => ({
        id: p.id, name: p.name, pillar_id: p.pillar_id, kind: p.record_kind, area: p.province_or_area,
      })),
      entry_types: Object.entries(ENTRY_TYPES).map(([key, t]) => ({ key, label: t.label })),
      photo_storage: photos.storageMode(),
    });
  } catch (err) {
    next(err);
  }
});

// This person's reports. A reviewer can ask for everyone's.
router.get('/entries', async (req, res, next) => {
  try {
    // Field workers: always their own. Reviewers: everyone's, unless the phone asks ?mine=1.
    const mineOnly = req.query.mine === '1' || !hasPermission(req.user, 'field:review_all');
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(300, rawLimit) : 300;

    if (req.query.updated_since !== undefined) {
      const rawSince = String(req.query.updated_since).trim();
      const sinceMs = Date.parse(rawSince);
      if (Number.isNaN(sinceMs)) {
        return res.status(400).json({ error: 'validation', messages: ['Invalid updated_since timestamp.'] });
      }
      const rawAfter = Number.parseInt(req.query.after_id, 10);
      const afterId = Number.isInteger(rawAfter) && rawAfter >= 0 ? rawAfter : 0;
      const { rows } = mineOnly
        ? await db.query(
          `SELECT *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS _cursor_ts
             FROM field_entries
            WHERE recorded_by = $1 AND (updated_at, id) > ($2::timestamptz, $3::int)
            ORDER BY updated_at ASC, id ASC LIMIT $4`,
          [req.user.id, rawSince, afterId, limit + 1]
        )
        : await db.query(
          `SELECT *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS _cursor_ts
             FROM field_entries
            WHERE (updated_at, id) > ($1::timestamptz, $2::int)
            ORDER BY updated_at ASC, id ASC LIMIT $3`,
          [rawSince, afterId, limit + 1]
        );
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const last = page[page.length - 1];
      return res.json({
        entries: page.map(toApiEntry),
        has_more: hasMore,
        next_cursor: last ? {
          updated_since: last._cursor_ts,
          after_id: last.id,
        } : null,
      });
    }

    const beforeId = req.query.before_id !== undefined ? parseId(req.query.before_id) : null;
    if (req.query.before_id !== undefined && !beforeId) {
      return res.status(400).json({ error: 'validation', messages: ['Invalid before_id cursor.'] });
    }
    const { rows } = mineOnly
      ? await db.query(
        `SELECT * FROM field_entries
          WHERE recorded_by = $1 ${beforeId ? 'AND id < $3' : ''}
          ORDER BY id DESC LIMIT $2`,
        beforeId ? [req.user.id, limit + 1, beforeId] : [req.user.id, limit + 1]
      )
      : await db.query(
        `SELECT * FROM field_entries
          ${beforeId ? 'WHERE id < $2' : ''}
          ORDER BY id DESC LIMIT $1`,
        beforeId ? [limit + 1, beforeId] : [limit + 1]
      );
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const last = page[page.length - 1];
    res.json({
      entries: page.map(toApiEntry),
      has_more: hasMore,
      next_before_id: last ? last.id : null,
    });
  } catch (err) {
    next(err);
  }
});

// The phone sends the id of the worker who saved the entry. If the session now
// belongs to someone else (another tab signed in mid-sync on a shared phone),
// refuse rather than file the entry under the wrong person.
function wrongUser(req, res) {
  // The id can also come in a header (X-Expected-User-Id), because some phone
  // networks strip the body of a DELETE. Both are checked when both are sent.
  const sent = [req.body && req.body.expected_user_id, req.get('x-expected-user-id')]
    .filter((v) => v !== undefined && v !== null && v !== '');
  if (!sent.length) return false;
  if (sent.every((v) => Number(v) === Number(req.user.id))) return false;
  res.status(409).json({ error: 'wrong_user', message: 'Signed in as a different user. Sign in again to send this entry.' });
  return true;
}

// Saves a new report. Sending the same one again does not make a second copy.
router.post('/entries', requirePermission('field:submit_own'), async (req, res, next) => {
  try {
    if (wrongUser(req, res)) return undefined;
    const csid = req.body && req.body.client_submission_id;
    if (typeof csid !== 'string' || !UUID_RE.test(csid)) {
      return res.status(400).json({ error: 'validation', messages: ['Missing client_submission_id.'] });
    }

    // Idempotency first: a retry of something we already saved is a success, not an error.
    const existing = await db.query('SELECT * FROM field_entries WHERE client_submission_id = $1', [csid]);
    if (existing.rows[0]) {
      if (Number(existing.rows[0].recorded_by) !== Number(req.user.id)) {
        // Never let one person's sign-in claim someone else's entry.
        return res.status(403).json({ error: 'not_owner', message: 'This entry belongs to another user.' });
      }
      return res.status(200).json({ entry: toApiEntry(existing.rows[0]), duplicate: true });
    }

    const parsed = cleanEntryInput(req.body);
    if (parsed.errors) return res.status(400).json({ error: 'validation', messages: parsed.errors });
    const v = parsed.value;
    const pillarId = await projectPillar(v.project_id);
    if (pillarId === undefined) {
      return res.status(400).json({ error: 'validation', messages: ['That project is not active any more.'] });
    }

    const cols = {
      client_submission_id: csid,
      recorded_by: req.user.id,
      recorded_at: v.recorded_at,
      ...entryColumns(v, pillarId),
    };
    const names = Object.keys(cols);
    const params = Object.values(cols);
    // ON CONFLICT covers two retries racing each other past the check above.
    // Story entries also write their story-level consent record in the same
    // transaction so a story can never exist without consent.
    const createdRow = await db.withTransaction(async (client) => {
      const created = await client.query(
        `INSERT INTO field_entries (${names.join(', ')})
         VALUES (${names.map((_, i) => `$${i + 1}`).join(', ')})
         ON CONFLICT (client_submission_id) DO NOTHING
         RETURNING *`,
        params
      );
      if (!created.rows[0]) return null;
      if (v.consent) {
        await require('../../services/consentCoverage').recordFromIntake(client,{
          entryId:created.rows[0].id,userId:req.user.id,consent:v.consent,
        });
      }
      return created.rows[0];
    });
    if (createdRow) return res.status(201).json({ entry: toApiEntry(createdRow) });

    const raced = await db.query('SELECT * FROM field_entries WHERE client_submission_id = $1', [csid]);
    return res.status(200).json({ entry: toApiEntry(raced.rows[0]), duplicate: true });
  } catch (err) {
    next(err);
  }
});

// How a phone says which side the worker picked on the "Two versions" screen.
// 'merged' exists in the table for admins; a phone only ever picks one side.
const PHONE_RESOLUTIONS = ['kept_phone', 'kept_server'];

/** Only the fields an entry is made of; anything else in the phone's body is dropped. */
function phonePayload(body) {
  const b = body && typeof body === 'object' ? body : {};
  const keep = ['entry_type', 'project_id', 'entry_date', 'people_served', 'details', 'latitude', 'longitude',
    'location_note', 'notes', 'version_number', 'recorded_at'];
  const out = {};
  for (const k of keep) if (b[k] !== undefined) out[k] = b[k];
  return out;
}

/**
 * Which fields an edit changed, for the audit log. Numbers and choices are
 * logged with before and after values. Notes, place names and exact GPS only
 * say "changed": a note can name a family and GPS can point at a home, and
 * audit_logs keeps every row forever.
 */
function entryChanges(before, after) {
  const changes = {};
  // True when two values read the same, even if one was empty.
  const same = (a, b) => String(a ?? '') === String(b ?? '');
  for (const k of ['entry_type', 'project_id', 'entry_date', 'people_served']) {
    if (!same(before[k], after[k])) changes[k] = { from: before[k], to: after[k] };
  }
  const detailKeys = new Set([...Object.keys(before.details || {}), ...Object.keys(after.details || {})]);
  for (const k of detailKeys) {
    if (!same(before.details[k], after.details[k])) changes[k] = { from: before.details[k] ?? null, to: after.details[k] ?? null };
  }
  for (const k of ['notes', 'location_note']) if (!same(before[k], after[k])) changes[k] = 'changed';
  if (!same(before.latitude, after.latitude) || !same(before.longitude, after.longitude)) changes.gps = 'changed';
  return changes;
}

/** Closes every open conflict on an entry with the side the worker picked. Returns how many. */
async function resolveOpenConflicts(runner, entryId, userId, resolution) {
  const { rowCount } = await runner.query(
    `UPDATE field_entry_conflicts
        SET resolved_at = NOW(), resolved_by = $2, resolution = $3
      WHERE entry_id = $1 AND resolved_at IS NULL`,
    [entryId, userId, resolution]
  );
  return rowCount;
}

// Updates a report. If the office copy changed too, both copies are kept.
router.put('/entries/:id', requirePermission('field:submit_own'), async (req, res, next) => {
  let client = null;
  try {
    if (wrongUser(req, res)) return undefined;
    const id = parseId(req.params.id);
    const row = id ? await loadEntry(id) : null;
    if (!row || !canAccess(req, row)) return res.status(404).json({ error: 'not_found' });

    const resolution = PHONE_RESOLUTIONS.includes(req.body && req.body.resolution) ? req.body.resolution : null;
    const isReviewer = hasPermission(req.user, 'field:review_all');
    // Approved entries count toward public totals, so field workers can't change them.
    if (row.review_status === 'approved' && !isReviewer) {
      // The worker already chose "Use server version", and the server copy is
      // what stays, so that open conflict is settled.
      if (resolution === 'kept_server') await resolveOpenConflicts(db, id, req.user.id, 'kept_server');
      return res.status(423).json({ error: 'locked', message: 'Approved entries can no longer be edited.', server: toApiEntry(row) });
    }

    // Optimistic lock. The phone says which version it started from. If the
    // server has moved on (someone else edited it), we don't overwrite.
    // Instead we keep BOTH versions in field_entry_conflicts (a database
    // trigger then flags the entry 'conflict' for the review queue) and send
    // the server copy back so the phone can show them side by side.
    const sendConflict = async (current) => {
      if (!current) return res.status(404).json({ error: 'not_found' });
      const phone = JSON.stringify(phonePayload(req.body));
      // NOT EXISTS: if the phone retries the same stale edit, we keep one row, not ten.
      const saved = await db.query(
        `INSERT INTO field_entry_conflicts
           (entry_id, client_submission_id, server_version, phone_payload, server_payload, submitted_by)
         SELECT $1::int, $2::uuid, $3::int, $4::jsonb, $5::jsonb, $6::int
          WHERE NOT EXISTS (
            SELECT 1 FROM field_entry_conflicts c
             WHERE c.entry_id = $1::int AND c.resolved_at IS NULL
               AND c.server_version = $3::int AND c.phone_payload = $4::jsonb
               AND c.submitted_by = $6::int)
         RETURNING id`,
        [id, current.client_submission_id, current.version_number, phone, JSON.stringify(toApiEntry(current)), req.user.id]
      );
      if (saved.rows[0]) {
        // The two copies live in field_entry_conflicts; the audit row just records that it happened.
        await logAudit(req, 'FIELD_ENTRY_SYNC_CONFLICT', 'field_entries', id, {
          conflict_id: saved.rows[0].id,
          server_version: current.version_number,
          phone_version_started_from: req.body && req.body.version_number,
        });
      }
      return res.status(409).json({ error: 'conflict', server: toApiEntry({ ...current, sync_status: 'conflict' }) });
    };

    const expected = Number(req.body && req.body.version_number);
    if (!Number.isInteger(expected) || expected !== row.version_number) return await sendConflict(row);

    const parsed = cleanEntryInput(req.body, { requireConsent: false });
    if (parsed.errors) return res.status(400).json({ error: 'validation', messages: parsed.errors });
    const v = parsed.value;
    if (ENTRY_TYPES[v.entry_type].consentRequired && !v.consent) {
      const hasConsent = await db.query(
        `SELECT 1 WHERE EXISTS (SELECT 1 FROM consent_records WHERE field_entry_id=$1 AND media_id IS NULL AND withdrawn_at IS NULL)
          OR EXISTS (SELECT 1 FROM consent_items WHERE field_entry_id=$1)`,
        [id]
      );
      if (!hasConsent.rowCount) {
        return res.status(400).json({ error: 'validation', messages: ['Consent is required for a story entry.'] });
      }
    }
    const pillarId = await projectPillar(v.project_id);
    if (pillarId === undefined) {
      return res.status(400).json({ error: 'validation', messages: ['That project is not active any more.'] });
    }

    const cols = entryColumns(v, pillarId);
    const names = Object.keys(cols);
    const params = Object.values(cols);
    const sets = names.map((n, i) => `${n} = $${i + 1}`);
    params.push(id, expected);
    const idParam = `$${params.length - 1}`;
    const versionParam = `$${params.length}`;
    sets.push(
      'version_number = version_number + 1',
      // Stays 'conflict' while any conflict is still open (e.g. one an admin hasn't looked at yet).
      `sync_status = CASE WHEN EXISTS (SELECT 1 FROM field_entry_conflicts c
                                        WHERE c.entry_id = ${idParam} AND c.resolved_at IS NULL)
                          THEN 'conflict' ELSE 'synced' END`
    );
    // Any worker (including a reviewer fixing their own entry via the field app)
    // moves a "returned" entry back to the pending review queue.
    sets.push("review_status = CASE WHEN review_status = 'returned' THEN 'pending' ELSE review_status END");

    // One transaction: lock the entry first so approval, conflict insertion/
    // resolution, and the edit itself serialize in a consistent order.
    client = await db.pool.connect();
    await client.query('BEGIN');
    const { rows: [locked] } = await client.query('SELECT * FROM field_entries WHERE id = $1 FOR UPDATE', [id]);
    if (!locked) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'not_found' });
    }
    if (locked.review_status === 'approved' && !isReviewer) {
      if (resolution === 'kept_server') await resolveOpenConflicts(client, id, req.user.id, 'kept_server');
      await client.query('COMMIT');
      return res.status(423).json({ error: 'locked', message: 'Approved entries can no longer be edited.', server: toApiEntry(locked) });
    }
    if (locked.version_number !== expected) {
      await client.query('ROLLBACK');
      client.release();
      client = null;
      return await sendConflict(locked);
    }
    const resolved = resolution ? await resolveOpenConflicts(client, id, req.user.id, resolution) : 0;

    // Version check + write in ONE statement: if a second editor slips in
    // between our SELECT and this UPDATE, no row matches and they get a 409.
    const updated = await client.query(
      `UPDATE field_entries SET ${sets.join(', ')}
        WHERE id = ${idParam} AND version_number = ${versionParam}
        RETURNING *`,
      params
    );
    if (!updated.rows[0]) {
      await client.query('ROLLBACK');
      client.release();
      client = null;
      return await sendConflict(await loadEntry(id));
    }
    if (v.entry_type==='story'||locked.entry_type==='story') {
      await client.query('UPDATE field_entries SET is_public=FALSE WHERE id=$1',[id]);
      updated.rows[0].is_public=false;
    }

    if (v.consent) {
      await require('../../services/consentCoverage').recordFromIntake(client,{
        entryId:id,userId:req.user.id,consent:v.consent,
      });
    }

    // Every successful edit is audited. An edit to an APPROVED entry (only
    // reviewers can do that) changes public totals, so the row says so.
    await logAudit(req, 'FIELD_ENTRY_EDITED', 'field_entries', id, {
      from_version: expected,
      to_version: updated.rows[0].version_number,
      review_status: row.review_status,
      changes_public_totals: row.review_status === 'approved',
      conflicts_resolved: resolved ? { count: resolved, resolution } : undefined,
      changes: entryChanges(toApiEntry(row), toApiEntry(updated.rows[0])),
    }, client);
    await client.query('COMMIT');
    return res.json({ entry: toApiEntry(updated.rows[0]) });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    if (client) client.release();
  }
});

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

/** Shared checks: entry exists, caller may add to it, UUID + type valid. Sends the error itself. */
async function photoPreflight(req, res) {
  const id = parseId(req.params.id);
  const row = id ? await loadEntry(id) : null;
  if (!row || !canAccess(req, row)) {
    res.status(404).json({ error: 'not_found' });
    return null;
  }
  if (row.review_status === 'approved' && !hasPermission(req.user, 'field:review_all')) {
    res.status(423).json({ error: 'locked', message: 'Approved entries can no longer be changed.' });
    return null;
  }
  const b = req.body || {};
  if (typeof b.photo_uuid !== 'string' || !UUID_RE.test(b.photo_uuid)) {
    res.status(400).json({ error: 'validation', messages: ['Missing photo_uuid.'] });
    return null;
  }
  const contentType = b.content_type || (req.file && req.file.mimetype) || 'image/jpeg';
  if (!photos.ALLOWED_TYPES[contentType]) {
    res.status(400).json({ error: 'validation', messages: ['Photos must be JPEG or WebP.'] });
    return null;
  }
  return { id, photoUuid: b.photo_uuid, contentType };
}

// A short photo caption, or nothing.
const caption = (b) => (b && typeof b.caption === 'string' && b.caption.trim() ? b.caption.trim().slice(0, 300) : null);

// ---------------------------------------------------------------------------
// Notes (the Notes tab). Plain text, private to the worker who wrote them.
// The phone makes client_note_id, so PUT is a safe retry: same id = same row.
// A delete keeps a blank row so a late retry cannot bring the note back.
// The text of a note is never written to the audit log (it can name people).
// ---------------------------------------------------------------------------
const NOTE_MAX = 2000;

// Shapes one note the way the phone expects it.
function toApiNote(r) {
  return {
    client_note_id: r.client_note_id,
    body: r.body,
    entry_id: r.entry_id,
    recorded_at: r.recorded_at,
    updated_at: r.updated_at,
  };
}

// This person's private notes.
router.get('/notes', requirePermission('field:submit_own'), async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM field_notes
        WHERE recorded_by = $1 AND deleted_at IS NULL
        ORDER BY recorded_at DESC LIMIT 300`,
      [req.user.id]
    );
    // user_id lets the phone refuse a list that belongs to a different account than the one it synced for.
    res.json({ user_id: req.user.id, notes: rows.map(toApiNote) });
  } catch (err) {
    next(err);
  }
});

// Saves a note. The same phone id updates the same note.
router.put('/notes/:clientNoteId', requirePermission('field:submit_own'), async (req, res, next) => {
  try {
    if (wrongUser(req, res)) return undefined;
    const csid = req.params.clientNoteId;
    if (!UUID_RE.test(csid)) return res.status(400).json({ error: 'validation', messages: ['Bad note id.'] });
    const body = typeof (req.body && req.body.body) === 'string' ? req.body.body.trim() : '';
    if (!body) return res.status(400).json({ error: 'validation', messages: ['Write something first.'] });
    if (body.length > NOTE_MAX) {
      return res.status(400).json({ error: 'validation', messages: [`Notes can be ${NOTE_MAX} letters at most.`] });
    }
    let entryId = null;
    const rawEntry = req.body.entry_id;
    if (rawEntry !== undefined && rawEntry !== null) {
      entryId = parseId(rawEntry);
      const entry = entryId && (await db.query('SELECT id, recorded_by FROM field_entries WHERE id = $1', [entryId])).rows[0];
      if (!entry || !canAccess(req, entry)) {
        return res.status(400).json({ error: 'validation', messages: ['That entry was not found.'] });
      }
    }
    const when = Date.parse(req.body.recorded_at);
    const recordedAt = Number.isFinite(when) && when <= Date.now() + 86400000 ? new Date(when).toISOString() : new Date().toISOString();

    const ct = Date.parse(req.body.client_updated_at);
    const clientAt = Number.isFinite(ct) && ct <= Date.now() + 86400000 ? new Date(ct).toISOString() : new Date().toISOString();

    // An older queued write (smaller client_updated_at) never replaces a newer one.
    const { rows } = await db.query(
      `INSERT INTO field_notes (client_note_id, recorded_by, entry_id, body, recorded_at, client_updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (client_note_id) DO UPDATE
          SET body = EXCLUDED.body, entry_id = EXCLUDED.entry_id,
              client_updated_at = EXCLUDED.client_updated_at, updated_at = NOW()
        WHERE field_notes.recorded_by = $2 AND field_notes.deleted_at IS NULL
          AND (field_notes.client_updated_at IS NULL OR EXCLUDED.client_updated_at >= field_notes.client_updated_at)
       RETURNING *, (xmax = 0) AS inserted`,
      [csid, req.user.id, entryId, body, recordedAt, clientAt]
    );
    if (!rows[0]) {
      const cur = (await db.query('SELECT recorded_by, deleted_at FROM field_notes WHERE client_note_id = $1', [csid])).rows[0];
      if (cur && Number(cur.recorded_by) !== Number(req.user.id)) {
        return res.status(403).json({ error: 'not_owner', message: 'This note belongs to another user.' });
      }
      if (cur && cur.deleted_at) return res.status(200).json({ deleted: true }); // deleted earlier: the retry is done
      return res.status(200).json({ stale: true }); // a newer edit is already saved: this older retry is done
    }
    return res.status(rows[0].inserted ? 201 : 200).json({ note: toApiNote(rows[0]) });
  } catch (err) {
    next(err);
  }
});

// Hides a note. A late retry cannot bring the words back.
router.delete('/notes/:clientNoteId', requirePermission('field:submit_own'), async (req, res, next) => {
  try {
    if (wrongUser(req, res)) return undefined;
    const csid = req.params.clientNoteId;
    if (!UUID_RE.test(csid)) return res.status(400).json({ error: 'validation', messages: ['Bad note id.'] });
    // Also writes a blank row when the server never saw the note, so a create
    // that is still queued on a phone cannot bring it back after this delete.
    const { rows } = await db.query(
      `INSERT INTO field_notes (client_note_id, recorded_by, body, deleted_at)
       VALUES ($1, $2, '', NOW())
       ON CONFLICT (client_note_id) DO UPDATE
          SET body = '', entry_id = NULL, deleted_at = COALESCE(field_notes.deleted_at, NOW()), updated_at = NOW()
        WHERE field_notes.recorded_by = $2
       RETURNING id`,
      [csid, req.user.id]
    );
    if (!rows[0]) return res.status(403).json({ error: 'not_owner', message: 'This note belongs to another user.' });
    await logAudit(req, 'FIELD_NOTE_DELETED', 'field_notes', rows[0].id, {});
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Asks where to put a photo, or says to send the file straight to us.
router.post('/entries/:id/photos/presign', requirePermission('field:submit_own'), async (req, res, next) => {
  try {
    const pre = await photoPreflight(req, res);
    if (!pre) return undefined;

    const size = Number(req.body.size);
    if (!(size > 0 && size <= photos.MAX_PHOTO_BYTES)) {
      return res.status(400).json({ error: 'validation', messages: ['Photo is too large — it should be shrunk on the phone first.'] });
    }

    // Already recorded? Only say "done" if it belongs to THIS entry (ownership already checked).
    const existing = await photos.findPhoto(pre.photoUuid);
    if (existing) {
      if (Number(existing.entry_id) !== Number(pre.id)) {
        return res.status(409).json({ error: 'photo_conflict', message: 'This photo ID belongs to a different entry.' });
      }
      return res.json({ mode: 'done' });
    }

    const mode = photos.storageMode();
    if (mode === 's3') {
      const key = photos.buildKey(pre.id, pre.photoUuid, pre.contentType);
      const signed = await photos.presignPut({ key, contentType: pre.contentType });
      return res.json({
        mode: 's3',
        upload_url: signed.url,
        method: signed.method,
        headers: signed.headers,
        complete_url: `${req.baseUrl}/entries/${pre.id}/photos/complete`,
      });
    }
    if (mode === 'db') {
      // Multipart isn't JSON, so csrf.verifyApi needs the session's token. We
      // hand it over in this JSON answer and the phone sends it back in the
      // X-CSRF-Token header. It is NOT put in the URL, because URLs end up in
      // server and proxy logs.
      const token = typeof req.csrfToken === 'function' ? req.csrfToken() : '';
      return res.json({
        mode: 'direct',
        upload_url: `${req.baseUrl}/entries/${pre.id}/photos`,
        csrf_token: token,
      });
    }
    return res.status(503).json({ error: 'storage_unavailable', message: 'Photo storage is not set up on the server yet. Photos stay on the phone.' });
  } catch (err) {
    next(err);
  }
});

// Records a photo the phone already stored.
router.post('/entries/:id/photos/complete', requirePermission('field:submit_own'), async (req, res, next) => {
  try {
    if (photos.storageMode() !== 's3') return res.status(400).json({ error: 'not_s3' });
    const pre = await photoPreflight(req, res);
    if (!pre) return undefined;

    const consent = photos.validateConsent(req.body.consent);
    if (consent.error) return res.status(400).json({ error: 'validation', messages: [consent.error] });

    // Trust S3, not the phone, for whether the bytes arrived and how big they are.
    const key = photos.buildKey(pre.id, pre.photoUuid, pre.contentType);
    const head = await photos.headObject(key);
    if (!head) return res.status(409).json({ error: 'upload_missing', message: 'Photo upload not found — will retry.' });
    if (!(head.size > 0 && head.size <= photos.MAX_PHOTO_BYTES)) {
      return res.status(400).json({ error: 'validation', messages: ['Photo is too large.'] });
    }

    let result;
    try {
      result = await photos.recordPhoto({
        entryId: pre.id,
        photoUuid: pre.photoUuid,
        key,
        size: head.size,
        contentType: pre.contentType,
        width: Number(req.body.width),
        height: Number(req.body.height),
        userId: req.user.id,
        consent: consent.value,
        caption: caption(req.body),
      });
    } catch (err) {
      // This photo_uuid is already recorded on another entry, so the bytes we
      // just HEADed at this entry's key belong to nothing. Remove them.
      if (err && err.code === 'PHOTO_ENTRY_MISMATCH') await photos.deleteObjectQuietly(key);
      throw err;
    }
    return res.status(result.duplicate ? 200 : 201).json({ ok: true, duplicate: result.duplicate });
  } catch (err) {
    next(err);
  }
});

// Direct upload (no S3 bucket). Multer is created lazily so S3 deployments never load it.
let directUpload = null;
// Takes a photo straight from the phone when we are not using outside storage.
router.post(
  '/entries/:id/photos',
  requirePermission('field:submit_own'),
  (req, res, next) => {
    if (photos.storageMode() !== 'db') {
      return res.status(400).json({ error: 'use_presign', message: 'Use the presigned S3 upload.' });
    }
    if (!directUpload) directUpload = photos.directUploadMiddleware();
    return directUpload(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: 'validation', messages: [err.code === 'LIMIT_FILE_SIZE' ? 'Photo is too large.' : 'Upload failed.'] });
      }
      return next();
    });
  },
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'validation', messages: ['No photo received.'] });
      const pre = await photoPreflight(req, res);
      if (!pre) return undefined;
      const consent = photos.validateConsent(req.body.consent);
      if (consent.error) return res.status(400).json({ error: 'validation', messages: [consent.error] });

      const result = await photos.recordPhoto({
        entryId: pre.id,
        photoUuid: pre.photoUuid,
        bytes: req.file.buffer,
        size: req.file.size,
        contentType: pre.contentType,
        width: Number(req.body.width),
        height: Number(req.body.height),
        userId: req.user.id,
        consent: consent.value,
        caption: caption(req.body),
      });
      return res.status(result.duplicate ? 200 : 201).json({ ok: true, duplicate: result.duplicate });
    } catch (err) {
      next(err);
    }
  }
);

// JSON errors for anything thrown above (the phone can't read an HTML error page).
// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
  console.error('[api/field]', err);
  if (err && err.code === 'PHOTO_ENTRY_MISMATCH') {
    return res.status(409).json({ error: 'photo_conflict', message: err.message });
  }
  // 23514 CHECK, 23503 foreign key, 22P02 bad input: the database rejected the values.
  if (err && ['23514', '23503', '22P02'].includes(err.code)) {
    return res.status(400).json({ error: 'validation', messages: ['The server rejected this entry. Please check the numbers.'] });
  }
  return res.status(500).json({ error: 'server_error', message: 'Something went wrong on the server. Your entry is still saved on the phone.' });
});

module.exports = router;
module.exports.toApiEntry = toApiEntry;
module.exports.ENTRY_TYPES = ENTRY_TYPES;
