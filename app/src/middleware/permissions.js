/**
 * permissions.js — server-side access checks (the real security boundary).
 *
 * Hiding a button in the UI is not security; every protected route must also
 * call one of these. Permissions come from the database on every request
 * (see auth.js), so revoking a role takes effect immediately.
 *
 * Usage:
 *   const { requireLogin, requirePermission, requireAnyAdmin } = require('../../middleware/permissions');
 *   router.post('/review/:id/approve', requirePermission('field:review_all'), handler);
 *   router.get('/crm/export', requirePermission('crm:view_financials'), handler);
 *   // more than one key = the user needs ANY one of them:
 *   router.get('/crm', requirePermission('crm:view_general', 'crm:view_financials'), handler);
 */

// The 8 permission keys from the RBAC spec. Kept here so typos fail loudly.
const PERMISSIONS = Object.freeze([
  'field:submit_own',
  'field:review_all',
  'cms:edit',
  'cms:publish',
  'consent:manage',
  'crm:view_general',
  'crm:view_financials',
  'roles:manage',
]);

// Every key except field:submit_own opens some part of /admin.
const ADMIN_PERMISSIONS = Object.freeze(PERMISSIONS.filter((p) => p !== 'field:submit_own'));

/**
 * Does this user hold the given permission key? Missing user or malformed
 * permissions mean "no", so a check can never throw its way into access.
 */
function hasPermission(user, key) {
  return Boolean(user && Array.isArray(user.permissions) && user.permissions.includes(key));
}

/** True when the user can see at least one admin area. */
function isAdminUser(user) {
  return Boolean(user && ADMIN_PERMISSIONS.some((p) => hasPermission(user, p)));
}

/** API calls get JSON errors; browser page loads get a redirect or a small page. */
function wantsJson(req) {
  return (
    req.originalUrl.startsWith('/api/') ||
    req.xhr ||
    (req.get('accept') || '').includes('application/json')
  );
}

/** Where to send a logged-out visitor: field paths use the light field login. */
function loginPathFor(req) {
  return req.originalUrl.startsWith('/field') || req.originalUrl.startsWith('/api/field')
    ? '/field/login'
    : '/login';
}

/** Send a 403 in the right format. */
function forbidden(req, res, message = 'You do not have access to this page.') {
  res.status(403);
  if (wantsJson(req)) return res.json({ error: 'forbidden', message });
  return res.render('auth/message', {
    title: 'No access',
    heading: 'You don’t have access to this page',
    message,
    link: req.user && !isAdminUser(req.user) ? { href: '/field/', text: 'Go to the field app' } : { href: '/', text: 'Go to the home page' },
  });
}

/** Block anyone who is not fully signed in (password + MFA). */
function requireLogin(req, res, next) {
  // req.user is only set by loadUser after the whole login (password and MFA).
  // A half-finished login lives in session.pending and does not count.
  if (req.user) return next();

  // 401 (not a redirect) for APIs, so the field PWA can keep its outbox and ask
  // the person to sign in again instead of losing saved entries.
  if (wantsJson(req)) {
    return res.status(401).json({ error: 'unauthorized', message: 'Please sign in again.' });
  }

  // Remember where they were going (GET only; we never replay a POST).
  if (req.method === 'GET' && req.session) req.session.returnTo = req.originalUrl;
  return res.redirect(loginPathFor(req));
}

/** Require a login and ANY of the listed permission keys. */
function requirePermission(...keys) {
  const flat = keys.flat();
  for (const key of flat) {
    if (!PERMISSIONS.includes(key)) {
      // A typo here would silently lock everyone out (or worse), so stop at boot time.
      throw new Error(`Unknown permission key: ${key}`);
    }
  }
  return function permissionCheck(req, res, next) {
    if (!req.user) return requireLogin(req, res, next);
    if (flat.some((k) => hasPermission(req.user, k))) return next();
    return forbidden(req, res);
  };
}

/** Require a login and at least one admin permission (anything beyond field:submit_own). */
function requireAnyAdmin(req, res, next) {
  if (!req.user) return requireLogin(req, res, next);
  if (isAdminUser(req.user)) return next();
  return forbidden(req, res, 'Field accounts use the field app at /field.');
}

module.exports = {
  PERMISSIONS,
  ADMIN_PERMISSIONS,
  hasPermission,
  isAdminUser,
  wantsJson,
  forbidden,
  requireLogin,
  requirePermission,
  requireAnyAdmin,
};
