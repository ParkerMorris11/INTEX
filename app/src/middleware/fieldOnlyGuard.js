/**
 * fieldOnlyGuard.js — keeps field-only accounts out of /admin.
 *
 * Rule from the RBAC spec: a user whose only permission is field:submit_own
 * gets HTTP 403 on every /admin/* route and asset. Mounted in app.js in front
 * of the whole admin router, so the admin lane can't forget it.
 *
 * Logged-out visitors are sent to /login (desktop sign-in) instead.
 */
const { isAdminUser, requireLogin, forbidden } = require('./permissions');

/** True when the person can use the field app but nothing in /admin. */
function isFieldOnly(user) {
  return Boolean(user) && !isAdminUser(user);
}

// Only the login check is needed for others: each admin route then checks its
// own permission. This guard just closes the door for field-only accounts.
function fieldOnlyGuard(req, res, next) {
  if (!req.user) return requireLogin(req, res, next);
  if (isFieldOnly(req.user)) {
    return forbidden(req, res, 'Field accounts use the field app at /field.');
  }
  return next();
}

module.exports = fieldOnlyGuard;
module.exports.fieldOnlyGuard = fieldOnlyGuard;
module.exports.isFieldOnly = isFieldOnly;
