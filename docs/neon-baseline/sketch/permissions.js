/**
 * Auth, MFA, field-only isolation, and 8-permission RBAC middleware.
 * Reloads permissions from PostgreSQL per request so deactivation or role edits
 * take effect immediately without stale session data.
 */
const { pool } = require('../src/config/db');

const ALL_PERMISSIONS = new Set([
  'field:submit_own',
  'field:review_all',
  'cms:edit',
  'cms:publish',
  'consent:manage',
  'crm:view_general',
  'crm:view_financials',
  'roles:manage',
]);

async function loadUserWithPermissions(userId, previewRoleId = null) {
  const userRes = await pool.query(
    `SELECT user_id, email, full_name, mfa_enabled, is_active
       FROM users
      WHERE user_id = $1`,
    [userId]
  );
  const user = userRes.rows[0];
  if (!user || !user.is_active) return null;

  const permRes = await pool.query(
    `SELECT DISTINCT p.permission_key, r.role_name
       FROM user_roles ur
       JOIN roles r ON r.role_id = ur.role_id
       LEFT JOIN role_permissions rp ON rp.role_id = r.role_id
       LEFT JOIN permissions p ON p.permission_id = rp.permission_id
      WHERE ur.user_id = $1`,
    [userId]
  );

  const realPermissions = [...new Set(permRes.rows.map((r) => r.permission_key).filter(Boolean))];
  const roles = [...new Set(permRes.rows.map((r) => r.role_name))];

  // "Preview as Role" lets roles:manage admins inspect restricted views safely (read-only).
  let effectivePermissions = realPermissions;
  let isPreviewing = false;
  if (previewRoleId && realPermissions.includes('roles:manage')) {
    const previewRes = await pool.query(
      `SELECT p.permission_key
         FROM role_permissions rp
         JOIN permissions p ON p.permission_id = rp.permission_id
        WHERE rp.role_id = $1`,
      [previewRoleId]
    );
    effectivePermissions = previewRes.rows.map((r) => r.permission_key);
    isPreviewing = true;
  }

  const isFieldOnly =
    effectivePermissions.length === 1 && effectivePermissions[0] === 'field:submit_own';

  return {
    id: user.user_id,
    email: user.email,
    name: user.full_name,
    mfaEnabled: user.mfa_enabled,
    roles,
    permissions: effectivePermissions,
    isFieldOnly,
    isPreviewing,
  };
}

async function attachUser(req, res, next) {
  try {
    if (!req.session?.userId) {
      req.user = null;
      res.locals.user = null;
      return next();
    }
    const loaded = await loadUserWithPermissions(
      req.session.userId,
      req.session.previewRoleId || null
    );
    if (!loaded) {
      // Account was deactivated: destroy session right away.
      req.session.destroy(() => {});
      req.user = null;
      res.locals.user = null;
      return next();
    }
    req.user = loaded;
    res.locals.user = loaded;
    return next();
  } catch (err) {
    return next(err);
  }
}

function isApiRequest(req) {
  return req.path.startsWith('/api/') || req.accepts(['html', 'json']) === 'json';
}

function requireAuth(req, res, next) {
  if (req.user) return next();
  if (isApiRequest(req)) {
    // Field PWA catches 401 and pauses outbox sync without wiping IndexedDB.
    return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
  }
  const loginPath = req.originalUrl.startsWith('/field') ? '/field/login' : '/login';
  return res.redirect(302, `${loginPath}?next=${encodeURIComponent(req.originalUrl)}`);
}

function requireMfa(req, res, next) {
  if (!req.user) return requireAuth(req, res, next);
  if (req.session.mfaVerified) return next();

  if (isApiRequest(req)) {
    return res.status(403).json({ error: 'MFA verification required', code: 'MFA_REQUIRED' });
  }
  return res.redirect(302, req.user.mfaEnabled ? '/mfa/verify' : '/mfa/setup');
}

function blockFieldOnlyFromAdmin(req, res, next) {
  if (!req.user) return requireAuth(req, res, next);
  if (req.user.isFieldOnly) {
    if (isApiRequest(req)) {
      return res.status(403).json({ error: 'Admin access denied for field-only account', code: 'FORBIDDEN' });
    }
    // Redirect field-only staff directly to /field without rendering desktop admin bundles.
    return res.redirect(302, '/field');
  }
  return next();
}

function requirePermission(permissionKey) {
  if (!ALL_PERMISSIONS.has(permissionKey)) {
    throw new Error(`Unknown permission key: ${permissionKey}`);
  }
  return (req, res, next) => {
    if (!req.user) return requireAuth(req, res, next);

    // Block all writes while "Preview as Role" is active so previews can never mutate data.
    if (req.user.isPreviewing && !['GET', 'HEAD'].includes(req.method)) {
      return res.status(403).json({ error: 'Exit Preview as Role before making changes', code: 'PREVIEW_READ_ONLY' });
    }

    if (!req.user.permissions.includes(permissionKey)) {
      if (isApiRequest(req)) {
        return res.status(403).json({ error: `Missing permission: ${permissionKey}`, code: 'FORBIDDEN' });
      }
      return res.status(403).render('pages/admin/403', { requiredPermission: permissionKey });
    }
    return next();
  };
}

module.exports = {
  ALL_PERMISSIONS,
  attachUser,
  requireAuth,
  requireMfa,
  blockFieldOnlyFromAdmin,
  requirePermission,
};
