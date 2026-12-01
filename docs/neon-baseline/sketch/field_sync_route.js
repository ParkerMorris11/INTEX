/**
 * Reference field sync routes:
 *  - POST /api/field/entries      -> idempotent create via client_submission_id
 *  - PUT  /api/field/entries/:id  -> optimistic locking via version_number (409 on conflict)
 */
const express = require('express');
const { pool } = require('../src/config/db');
const { requirePermission } = require('./permissions');

const router = express.Router();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VALID_TYPES = new Set([
  'wash_station', 'school_fee', 'food_support', 'business_metrics', 'visit', 'people_served', 'story',
]);

// POST /api/field/entries — Safe to retry endlessly after flaky 2G/3G timeouts.
router.post('/entries', requirePermission('field:submit_own'), async (req, res, next) => {
  const b = req.body || {};
  if (!UUID_RE.test(String(b.client_submission_id || ''))) {
    return res.status(400).json({ error: 'Valid client_submission_id UUID is required', code: 'BAD_INPUT' });
  }
  if (!Number.isInteger(b.project_business_id) || !VALID_TYPES.has(b.entry_type) || !b.entry_date) {
    return res.status(400).json({ error: 'project_business_id, entry_type, and entry_date are required', code: 'BAD_INPUT' });
  }

  // Enforce guardian consent rule server-side whenever story/photo consent rows are attached.
  const consents = Array.isArray(b.consents) ? b.consents : [];
  for (const c of consents) {
    if (!c.person_name) {
      return res.status(400).json({ error: 'Consent requires person_name', code: 'CONSENT_INVALID' });
    }
    if (c.is_minor && (!c.guardian_confirmed || !c.guardian_name || !c.guardian_relationship)) {
      return res.status(400).json({ error: 'Minor consent requires confirmed guardian name and relationship', code: 'GUARDIAN_REQUIRED' });
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert idempotently: if client_submission_id already exists, do nothing and inspect owner.
    const insertRes = await client.query(
      `INSERT INTO field_entries (
         client_submission_id, project_business_id, entry_type, entry_date,
         gps_lat, gps_lng, location_note, people_served, encounter_type,
         wash_stations_built, students_supported, widows_supported,
         active_employees, hours_worked, receipt_amount, monthly_revenue,
         currency_code, note, recorded_by, recorded_at, review_status
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,'pending')
       ON CONFLICT (client_submission_id) DO NOTHING
       RETURNING entry_id, client_submission_id, version_number, review_status`,
      [
        b.client_submission_id,
        b.project_business_id,
        b.entry_type,
        b.entry_date,
        b.gps_lat ?? null,
        b.gps_lng ?? null,
        b.location_note ?? null,
        b.people_served ?? null,
        b.encounter_type ?? null,
        b.wash_stations_built ?? null,
        b.students_supported ?? null,
        b.widows_supported ?? null,
        b.active_employees ?? null,
        b.hours_worked ?? null,
        b.receipt_amount ?? null,
        b.monthly_revenue ?? null,
        b.currency_code || 'SBD',
        b.note ?? null,
        req.user.id,
        b.recorded_at || new Date().toISOString(),
      ]
    );

    if (insertRes.rowCount === 0) {
      const existingRes = await client.query(
        `SELECT entry_id, client_submission_id, version_number, review_status, recorded_by
           FROM field_entries
          WHERE client_submission_id = $1`,
        [b.client_submission_id]
      );
      await client.query('COMMIT');
      const existing = existingRes.rows[0];
      // Prevent another user on a shared phone from reading or claiming someone else's entry.
      if (existing.recorded_by !== req.user.id) {
        return res.status(403).json({ error: 'Submission belongs to another user', code: 'OWNER_MISMATCH' });
      }
      return res.status(200).json({
        entry_id: existing.entry_id,
        client_submission_id: existing.client_submission_id,
        version_number: existing.version_number,
        review_status: existing.review_status,
        deduplicated: true,
      });
    }

    const created = insertRes.rows[0];
    for (const c of consents) {
      await client.query(
        `INSERT INTO consent_records
           (field_entry_id, person_name, is_minor, guardian_confirmed, guardian_name, guardian_relationship, permitted_uses, recorded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          created.entry_id,
          c.person_name.trim(),
          Boolean(c.is_minor),
          Boolean(c.guardian_confirmed),
          c.guardian_name || null,
          c.guardian_relationship || null,
          c.permitted_uses || 'website_and_donor_reports',
          req.user.id,
        ]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json({ ...created, deduplicated: false });
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
});

// PUT /api/field/entries/:id — Optimistic locking prevents silent overwrites across offline devices.
router.put('/entries/:id', requirePermission('field:submit_own'), async (req, res, next) => {
  const entryId = Number(req.params.id);
  const expectedVersion = Number(req.body?.version_number);
  if (!Number.isInteger(entryId) || entryId <= 0 || !Number.isInteger(expectedVersion) || expectedVersion < 1) {
    return res.status(400).json({ error: 'Valid entry id and version_number are required', code: 'BAD_INPUT' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Lock row so concurrent updates serialize cleanly.
    const currentRes = await client.query(
      `SELECT entry_id, recorded_by, review_status, version_number, people_served,
              wash_stations_built, students_supported, widows_supported,
              active_employees, note, updated_at
         FROM field_entries
        WHERE entry_id = $1
        FOR UPDATE`,
      [entryId]
    );

    const current = currentRes.rows[0];
    if (!current) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Entry not found', code: 'NOT_FOUND' });
    }

    const canReviewAll = req.user.permissions.includes('field:review_all');
    if (!canReviewAll && current.recorded_by !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Cannot edit another worker entry', code: 'FORBIDDEN' });
    }
    if (!canReviewAll && current.review_status === 'approved') {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Approved entries are locked from field edits', code: 'LOCKED' });
    }

    // Conflict detected: store both versions in field_entry_conflicts and return HTTP 409.
    if (current.version_number !== expectedVersion) {
      const clientPayload = {
        version_number: expectedVersion,
        people_served: req.body.people_served ?? null,
        wash_stations_built: req.body.wash_stations_built ?? null,
        students_supported: req.body.students_supported ?? null,
        widows_supported: req.body.widows_supported ?? null,
        active_employees: req.body.active_employees ?? null,
        note: req.body.note ?? null,
      };
      const conflictRes = await client.query(
        `INSERT INTO field_entry_conflicts
           (entry_id, submitted_by, client_version_number, server_version_number, client_payload, server_payload)
         VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING conflict_id`,
        [entryId, req.user.id, expectedVersion, current.version_number, clientPayload, current]
      );
      await client.query(
        `UPDATE field_entries SET sync_status = 'conflict', updated_at = NOW() WHERE entry_id = $1`,
        [entryId]
      );
      await client.query('COMMIT');
      return res.status(409).json({
        error: 'Version conflict detected',
        code: 'VERSION_CONFLICT',
        conflict_id: conflictRes.rows[0].conflict_id,
        serverVersion: current,
        clientVersion: clientPayload,
      });
    }

    const updatedRes = await client.query(
      `UPDATE field_entries
          SET people_served = $2,
              wash_stations_built = $3,
              students_supported = $4,
              widows_supported = $5,
              active_employees = $6,
              note = $7,
              sync_status = 'synced',
              review_status = CASE WHEN review_status = 'returned' THEN 'pending' ELSE review_status END,
              version_number = version_number + 1,
              updated_at = NOW()
        WHERE entry_id = $1
        RETURNING entry_id, version_number, review_status, updated_at`,
      [
        entryId,
        req.body.people_served ?? current.people_served,
        req.body.wash_stations_built ?? current.wash_stations_built,
        req.body.students_supported ?? current.students_supported,
        req.body.widows_supported ?? current.widows_supported,
        req.body.active_employees ?? current.active_employees,
        req.body.note ?? current.note,
      ]
    );

    await client.query('COMMIT');
    return res.status(200).json(updatedRes.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
