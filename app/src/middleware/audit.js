/**
 * audit.js — write a row to audit_logs for anything sensitive.
 *
 * Usage (any lane):
 *   const { logAudit } = require('../middleware/audit');
 *   await logAudit(req, 'FIELD_ENTRY_APPROVED', 'field_entries', entry.id, { from: 'pending' });
 *
 * Inside a transaction, pass the client as the 6th argument so the audit row
 * commits or rolls back together with the change it describes.
 *
 * Design choice: on its own, logging never throws. A failed audit insert is
 * printed to the server log, but it does not break the user's action. The one
 * exception is a call inside a transaction (client passed): see the catch below.
 */
const db = require('../config/db');

/**
 * @param {object} req          Express request (used for the actor, IP and browser)
 * @param {string} action       UPPER_SNAKE verb, e.g. 'LOGIN_SUCCESS', 'CRM_EXPORT_CSV'
 * @param {string} entityType   table name the action touched, e.g. 'users'
 * @param {string|number|null} entityId  row id (stored as text so any key type fits)
 * @param {object} [details]    extra JSON (never put passwords, TOTP secrets or donor PII here)
 * @param {object} [client]     optional pg client when called inside a transaction
 */
async function logAudit(req, action, entityType, entityId, details = {}, client = null) {
  // The actor is the logged-in user if there is one. During login itself the
  // session may only hold a pending user id, so the caller can pass actorUserId.
  const actorUserId =
    (details && details.actorUserId) ||
    (req && req.user && req.user.id) ||
    (req && req.session && req.session.userId) ||
    null;

  const metadata = {
    ...details,
    userAgent: req && req.get ? (req.get('user-agent') || '').slice(0, 200) : undefined,
  };
  delete metadata.actorUserId;
  const ip = req && req.ip ? String(req.ip).slice(0, 64) : null;

  const runner = client || db;
  try {
    await runner.query(
      `INSERT INTO audit_logs (actor_user_id, action_type, target_table, target_id, metadata_json, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [actorUserId, action, entityType || 'none', entityId == null ? '' : String(entityId), metadata, ip]
    );
  } catch (err) {
    console.error(`[audit] could not log "${action}":`, err.message);
    // Inside a transaction a failed insert has already aborted it; COMMIT would
    // then quietly roll back while the caller reports success. Fail loudly instead.
    if (client) throw err;
  }
}

module.exports = { logAudit };
