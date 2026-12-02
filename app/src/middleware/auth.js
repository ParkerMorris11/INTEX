/**
 * auth.js — figures out who is signed in, once per request.
 *
 * loadUser runs on every (non-static) request. If the session holds a userId it
 * loads that user, their roles and their permission keys from the database in
 * ONE query and sets:
 *
 *   req.user = { id, name, email, permissions: ['cms:edit', ...], roles: ['Field Worker', ...] }
 *
 * Why reload from the DB every request instead of storing permissions in the
 * session: when an admin removes a role or deactivates an account, it takes
 * effect on that person's very next click. The result is cached on `req`, so
 * one request never queries twice.
 *
 * Also here: small helpers the admin portal can call for account security
 * (unlock after lockout, revoke trusted devices, reset MFA, sign out
 * everywhere), so the admin lane doesn't need to know how lockout, trusted
 * devices or the session store work.
 *
 * Schema (src/db/migrations/001_rbac.sql): every table's key is `id`.
 */
const db = require('../config/db');
const env = require('../config/env');
const { logAudit } = require('./audit');
const { isAdminUser, hasPermission } = require('./permissions');

// One query: user + all role names + all permission keys (deduplicated).
const USER_SQL = `
  SELECT u.id, u.full_name, u.email, u.is_active, u.mfa_enabled, u.credential_version, u.must_change_password,
         COALESCE(array_agg(DISTINCT r.role_name) FILTER (WHERE r.role_name IS NOT NULL), '{}') AS roles,
         COALESCE(array_agg(DISTINCT p.permission_key) FILTER (WHERE p.permission_key IS NOT NULL), '{}') AS permissions
    FROM users u
    LEFT JOIN user_roles ur       ON ur.user_id = u.id
    LEFT JOIN roles r             ON r.id = ur.role_id
    LEFT JOIN role_permissions rp ON rp.role_id = r.id
    LEFT JOIN permissions p       ON p.id = rp.permission_id
   WHERE u.id = $1
   GROUP BY u.id`;

/** Load a user with roles + permissions, or null if missing/deactivated. */
async function fetchUser(userId) {
  const { rows } = await db.query(USER_SQL, [userId]);
  const row = rows[0];
  if (!row || !row.is_active) return null;
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    mfaEnabled: row.mfa_enabled,
    credentialVersion: row.credential_version,
    mustChangePassword: row.must_change_password,
    roles: row.roles,
    permissions: row.permissions,
  };
}

/**
 * "Preview as role" (RBAC spec): a roles:manage admin can view /admin with
 * another role's permissions to check what that role sees. POST
 * /admin/preview/start (routes/auth) sets req.session.previewRoleId; here we
 * swap in that role's permissions and keep the real user on req.realUser.
 *
 * The preview gets ONLY the previewed role's permissions. We used to add
 * roles:manage so the admin could switch back, but that made a "Viewer"
 * preview show CRM edit buttons a real Viewer never sees. Switching back now
 * goes through POST /admin/preview/stop, which checks req.realUser instead.
 * While previewing, every write is blocked (middleware/readOnly.js).
 */
async function applyPreviewRole(req, user) {
  const roleId = req.session.previewRoleId;
  if (!roleId) return user;
  // req.realUser is only set during a valid preview. Code that must name the
  // real person (for example audit actors) reads it, not req.user.
  // Lost roles:manage since starting, or the role was deleted: end the preview
  // quietly so the leftover flag can't keep blocking their writes.
  if (!hasPermission(user, 'roles:manage')) {
    delete req.session.previewRoleId;
    return user;
  }
  const { rows } = await db.query(
    `SELECT r.role_name, COALESCE(array_agg(p.permission_key) FILTER (WHERE p.permission_key IS NOT NULL), '{}') AS permissions
       FROM roles r
       LEFT JOIN role_permissions rp ON rp.role_id = r.id
       LEFT JOIN permissions p       ON p.id = rp.permission_id
      WHERE r.id = $1
      GROUP BY r.id`,
    [roleId]
  );
  if (!rows[0]) {
    delete req.session.previewRoleId;
    return user;
  }
  req.realUser = user;
  return { ...user, roles: [rows[0].role_name], permissions: rows[0].permissions, previewing: true, previewRoleName: rows[0].role_name };
}

/** Middleware: sets req.user (or null) and exposes it to every view. */
async function loadUser(req, res, next) {
  req.user = null;
  res.locals.user = null;
  res.locals.can = () => false;

  const userId = req.session && req.session.userId;
  if (!userId) return next();

  try {
    let user = await fetchUser(userId);
    // The version check is what kills other devices after a password change.
    if (!user || req.session.credVersion !== user.credentialVersion) {
      // Account deleted or deactivated since they signed in, or the password
      // changed since (credential_version moved on): end the session now.
      delete req.session.userId;
      delete req.session.credVersion;
      return next();
    }
    user = await applyPreviewRole(req, user);
    req.user = user;
    res.locals.user = user;
    res.locals.isAdminUser = isAdminUser(user);
    res.locals.can = (key) => hasPermission(user, key);
    return next();
  } catch (err) {
    return next(err);
  }
}

// ---------------------------------------------------------------------------
// Account-security helpers (each one writes an audit row)
// ---------------------------------------------------------------------------

/** Clear a lockout early (e.g. a field worker who mistyped 5 times). */
async function unlockUser(req, userId) {
  await db.query('UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE id = $1', [userId]);
  await logAudit(req, 'ACCOUNT_UNLOCKED', 'users', userId, {});
}

/** Forget every remembered device for this user: next sign-in asks for a code everywhere. */
async function revokeTrustedDevices(req, userId) {
  await db.query(
    'UPDATE trusted_devices SET revoked_at = NOW(), revoked_by = $2 WHERE user_id = $1 AND revoked_at IS NULL',
    [userId, (req.user && req.user.id) || null]
  );
  await logAudit(req, 'TRUSTED_DEVICES_REVOKED', 'users', userId, {});
}

// connect-pg-simple's table name comes from config, not from a user, but it
// still can't be a $n parameter (Postgres only binds values, not table names).
// So we allow plain identifiers only and quote it.
function sessionTableName() {
  const name = env.SESSION_TABLE || 'session';
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error(`Bad SESSION_TABLE name: ${name}`);
  return `"${name}"`;
}

/**
 * Sign a user out everywhere (lost phone, MFA reset, "sign out everywhere").
 *
 *  - Deletes their rows from the session store. We match on the userId saved
 *    in the session, on a half-finished login waiting for its MFA code
 *    (sess.pending.userId), and on any sid we recorded in user_sessions.
 *  - Stamps user_sessions.ended_at so the admin's sign-in history shows it.
 *
 * keepSid: the caller's own session is left alone, so an admin who resets
 * their own MFA from a desk computer isn't kicked out mid-click.
 * Returns how many live sessions were ended.
 */
async function endSessionsForUser(userId, { endedBy = null, keepSid = null, runner = db } = {}) {
  const table = sessionTableName();
  const deleted = await runner.query(
    `DELETE FROM ${table} s
      WHERE (s.sess->>'userId' = $2
             OR s.sess->'pending'->>'userId' = $2
             OR s.sid IN (SELECT us.sid FROM user_sessions us WHERE us.user_id = $1))
        AND ($3::text IS NULL OR s.sid <> $3::text)`,
    [userId, String(userId), keepSid]
  );
  await runner.query(
    `UPDATE user_sessions SET ended_at = NOW(), ended_by = $2
      WHERE user_id = $1 AND ended_at IS NULL
        AND ($3::text IS NULL OR sid <> $3::text)`,
    [userId, endedBy, keepSid]
  );
  return deleted.rowCount;
}

/** Admin action: end every live session for a user and forget their devices. */
async function signOutEverywhere(req, userId) {
  // The actor is the real admin even while previewing a role.
  const actorId = (req.realUser && req.realUser.id) || (req.user && req.user.id) || null;
  const ended = await endSessionsForUser(userId, { endedBy: actorId, keepSid: req.sessionID || null });
  await db.query(
    'UPDATE trusted_devices SET revoked_at = NOW(), revoked_by = $2 WHERE user_id = $1 AND revoked_at IS NULL',
    [userId, actorId]
  );
  await logAudit(req, 'SESSIONS_ENDED', 'users', userId, { sessions_ended: ended, trusted_devices_revoked: true });
  return ended;
}

/**
 * Lost or replaced phone: wipe the authenticator secret so the user enrolls a
 * new one at next sign-in, forget their trusted devices, and end every live
 * session. Without that last step a stolen phone would stay signed in for up
 * to 14 days (the field session length) after the "reset".
 */
async function resetMfa(req, userId) {
  const actorId = (req.realUser && req.realUser.id) || (req.user && req.user.id) || null;
  await db.query('UPDATE users SET totp_secret = NULL, totp_last_used_step = NULL, mfa_enabled = FALSE, mfa_enrolled_at = NULL WHERE id = $1', [userId]);
  await db.query(
    'UPDATE trusted_devices SET revoked_at = NOW(), revoked_by = $2 WHERE user_id = $1 AND revoked_at IS NULL',
    [userId, actorId]
  );
  const ended = await endSessionsForUser(userId, { endedBy: actorId, keepSid: req.sessionID || null });
  await logAudit(req, 'MFA_RESET', 'users', userId, { sessions_ended: ended });
  return ended;
}

/**
 * Set a new password (self-service change or admin reset), all or nothing in
 * ONE transaction: the new hash, credential_version + 1 (so every older session
 * and any half-finished login is dead, see loadUser), every trusted device
 * revoked, every other session row deleted, and the audit row. If any part
 * fails, nothing changes.
 *
 * @returns {Promise<{ credentialVersion: number, sessionsEnded: number }>}
 */
async function setPassword(req, userId, passwordHash, { mustChange, auditAction, keepSid = null }) {
  const actorId = (req.realUser && req.realUser.id) || (req.user && req.user.id) || null;
  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE users
          SET password_hash = $2, credential_version = credential_version + 1, must_change_password = $3,
              password_changed_at = NOW(), failed_login_count = 0, locked_until = NULL
        WHERE id = $1
        RETURNING credential_version`,
      [userId, passwordHash, mustChange]
    );
    // Throwing inside withTransaction rolls the whole change back.
    if (!rows[0]) throw new Error('User not found');
    const devices = await client.query(
      'UPDATE trusted_devices SET revoked_at = NOW(), revoked_by = $2 WHERE user_id = $1 AND revoked_at IS NULL',
      [userId, actorId]
    );
    const sessionsEnded = await endSessionsForUser(userId, { endedBy: actorId, keepSid, runner: client });
    await logAudit(req, auditAction, 'users', userId, {
      sessions_ended: sessionsEnded, trusted_devices_revoked: devices.rowCount, must_change_password: mustChange,
    }, client);
    return { credentialVersion: rows[0].credential_version, sessionsEnded };
  });
}

// The signed-in surfaces a user with a temporary password is kept out of.
// The public site, /account/password, /logout and /api/auth/me (the field
// app reads its CSRF token there) stay reachable.
const PASSWORD_CHANGE_GATED = /^\/(admin|api\/field)(\/|$)|^\/field(\/(?!login|logout)|$)/;

/**
 * After an admin reset (temporary password), nothing else works until the
 * user picks their own password: staff pages redirect to /account/password,
 * field API calls get 403 { error: 'password_change_required' }.
 */
function requirePasswordChange(req, res, next) {
  // Use the real account: a previewed role must not hide a forced password change.
  const user = req.realUser || req.user;
  if (!user || !user.mustChangePassword || !PASSWORD_CHANGE_GATED.test(req.path)) return next();
  if (req.path.startsWith('/api/')) return res.status(403).json({ error: 'password_change_required' });
  return res.redirect(303, '/account/password?required=1');
}

module.exports = {
  setPassword,
  requirePasswordChange,
  loadUser,
  fetchUser,
  unlockUser,
  revokeTrustedDevices,
  resetMfa,
  endSessionsForUser,
  signOutEverywhere,
};
