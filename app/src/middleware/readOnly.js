/**
 * readOnly.js — two "look, don't touch" rules, enforced on the server.
 *
 * 1. Preview-as-Role is read-only.
 *    While an admin is previewing another role (req.session.previewRoleId is
 *    set), every request that could change data (anything except GET / HEAD /
 *    OPTIONS) gets a 403, on every part of the site: /admin, /api/field,
 *    /api/inquiries and so on. A preview is for checking what a role can SEE;
 *    it must never let the admin act with a different set of permissions.
 *    Only two writes are let through, so the admin can always get out:
 *      POST /admin/preview/stop   end the preview (routes/auth)
 *      POST /logout               sign out
 *
 * 2. The Viewer role is read-only in /admin.
 *    An account whose only admin permission is crm:view_general (the seeded
 *    "Viewer" role, or a custom role built the same way) can look at the
 *    dashboard and inquiries but every POST/PUT/PATCH/DELETE under /admin
 *    returns 403. Each admin route also checks its own permission; this is a
 *    second lock so a route that forgets can't let a Viewer change data
 *    (faculty test "a Viewer doing a POST gets 403").
 *
 * Mounted in app.js right after loadUser, before any router.
 */
const { ADMIN_PERMISSIONS, hasPermission, forbidden } = require('./permissions');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// The only writes allowed during a preview (method + exact path).
const PREVIEW_EXITS = new Set(['POST /admin/preview/stop', 'POST /logout']);

/** Path without a trailing slash, so "/logout/" and "/logout" match the same rule. */
function cleanPath(req) {
  const p = req.path || '/';
  return p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p;
}

/** True when the user's admin access is "view general inquiries" and nothing else. */
function isViewOnlyAdmin(user) {
  if (!user) return false;
  // field:submit_own is not in ADMIN_PERMISSIONS, so a Viewer who also has it
  // still counts as view-only in /admin.
  const adminKeys = ADMIN_PERMISSIONS.filter((k) => hasPermission(user, k));
  return adminKeys.length === 1 && adminKeys[0] === 'crm:view_general';
}

function readOnlyGuard(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const path = cleanPath(req);

  // Rule 1: previewing a role. Checked on the session flag itself (not just
  // req.user.previewing) so a write is blocked even if the preview lookup failed.
  if (req.session && req.session.previewRoleId) {
    if (PREVIEW_EXITS.has(`${req.method} ${path}`)) return next();
    return forbidden(req, res, 'You are previewing another role, so nothing can be changed. Stop the preview to make changes.');
  }

  // Rule 2: Viewer accounts can't change anything in /admin.
  if ((path === '/admin' || path.startsWith('/admin/')) && isViewOnlyAdmin(req.user)) {
    return forbidden(req, res, 'Your role can view this information but not change it.');
  }

  return next();
}

module.exports = readOnlyGuard;
module.exports.readOnlyGuard = readOnlyGuard;
module.exports.isViewOnlyAdmin = isViewOnlyAdmin;
module.exports.PREVIEW_EXITS = PREVIEW_EXITS;
