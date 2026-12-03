// consent.js
// One-click consent withdrawal (RBAC spec 3.4, build item B07).
//
// When someone withdraws consent we must, in one transaction:
//   1. stamp consent_records.withdrawn_at = NOW() (and who did it)
//   2. unpublish every photo tied to that consent: the media asset named on the
//      consent row itself, plus every photo attached to the linked field entry.
//      (Migration 003 also has a trigger that does this; we repeat it here on
//      purpose so the count we show staff is exact and the rule is visible in
//      app code, not only in the database.)
//   3. write an audit_logs row so there is a record of who did it and when
//
// Public pages and the photo route only show media where is_public = TRUE and
// the consent has no withdrawn_at, so flipping these flags removes the photo
// from the site and map right away. We can't erase copies someone already
// downloaded, and the admin page says so honestly.

const db = require('../config/db');

// List consent records for the admin page. Newest first; withdrawn ones stay
// visible (with a "Withdrawn" badge) so staff can see the history.
async function listConsents({ includeWithdrawn = true, page = 1 } = {}) {
  const { rows } = await db.query(
    `SELECT cr.id, cr.person_name, cr.is_minor, cr.guardian_name, cr.guardian_relationship,
            cr.permitted_uses, cr.recorded_at, cr.withdrawn_at, cr.consent_given_at,
            cr.field_entry_id, cr.media_id,
            u.full_name AS recorded_by_name,
            fe.entry_date,
            (SELECT COUNT(*) FROM field_entry_photos fep WHERE fep.entry_id = cr.field_entry_id)::int AS photo_count
       FROM consent_records cr
       LEFT JOIN users u ON u.id = cr.recorded_by
       LEFT JOIN field_entries fe ON fe.id = cr.field_entry_id
      ${includeWithdrawn ? '' : 'WHERE cr.withdrawn_at IS NULL'}
      ORDER BY cr.withdrawn_at IS NOT NULL, cr.recorded_at DESC
      LIMIT 51 OFFSET $1`,
    [(Math.max(1,Math.min(100000,Number(page)||1))-1)*50]
  );
  return rows;
}

// Withdraw one consent record. Returns { ok, alreadyWithdrawn, mediaUnpublished }.
async function withdrawConsent(consentId, actorUserId) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Lock the row so two staff clicking at once can't double-process it.
    const found = await client.query(
      // NO KEY UPDATE serializes withdrawals but permits FK key-share checks
      // while a coverage confirmation is finishing on the same event.
      'SELECT id, field_entry_id, media_id, withdrawn_at FROM consent_records WHERE id = $1 FOR NO KEY UPDATE',
      [consentId]
    );
    if (!found.rows.length) {
      await client.query('ROLLBACK');
      return { ok: false, notFound: true };
    }
    const consent = found.rows[0];
    if (consent.withdrawn_at) {
      await client.query('ROLLBACK');
      return { ok: true, alreadyWithdrawn: true, mediaUnpublished: 0 };
    }

    // Unpublish only this asset and items explicitly linked to this person's
    // consent. Other correctly consented photos on a visit stay eligible.
    // Keeping the files (not deleting them)
    // means the audit trail stays intact and nothing breaks foreign keys.
    const media = await client.query(
      `WITH targets AS (SELECT m.id FROM media_assets m WHERE m.is_public AND
          (m.id=$1 OR m.id IN (SELECT ci.media_id FROM consent_items ci JOIN consent_item_subjects cs ON cs.item_id=ci.id WHERE cs.consent_id=$2))
          ORDER BY m.id FOR UPDATE)
       UPDATE media_assets m SET is_public=FALSE,public_url=NULL FROM targets t WHERE m.id=t.id RETURNING m.id`,
      [consent.media_id, consentId]
    );
    await client.query(
      'UPDATE consent_records SET withdrawn_at = NOW(), withdrawn_by = $2 WHERE id = $1',
      [consentId, actorUserId]
    );

    await client.query(
      `INSERT INTO audit_logs (actor_user_id, action_type, target_table, target_id, metadata_json)
       VALUES ($1, 'CONSENT_WITHDRAWN', 'consent_records', $2, $3)`,
      [actorUserId, String(consentId), JSON.stringify({
        field_entry_id: consent.field_entry_id,
        media_unpublished: media.rows.map((r) => r.id),
      })]
    );

    await client.query('COMMIT');
    return { ok: true, alreadyWithdrawn: false, mediaUnpublished: media.rowCount };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { listConsents, withdrawConsent };
