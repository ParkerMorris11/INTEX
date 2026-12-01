'use strict';

// One eligibility policy for dropdowns and submitted owners/assignees.
// Matches canEditCrm: crm:view_financials, or crm:view_general plus another
// non-field permission (so read-only Viewers are excluded).
const ELIGIBLE = `SELECT u.id, u.full_name FROM users u
 WHERE u.is_active
   AND EXISTS (
     SELECT 1 FROM user_roles ur
     JOIN role_permissions rp ON rp.role_id = ur.role_id
     JOIN permissions p ON p.id = rp.permission_id
     WHERE ur.user_id = u.id AND p.permission_key IN ('crm:view_general', 'crm:view_financials')
   )
   AND EXISTS (
     SELECT 1 FROM user_roles ur
     JOIN role_permissions rp ON rp.role_id = ur.role_id
     JOIN permissions p ON p.id = rp.permission_id
     WHERE ur.user_id = u.id AND p.permission_key NOT IN ('crm:view_general', 'field:submit_own')
   )`;
async function owners(runner) {
  return (await runner.query(ELIGIBLE + ' ORDER BY u.full_name')).rows;
}
async function eligible(runner, id, { financial = false } = {}) {
  // Keep deactivation or role/permission changes from racing the assignment.
  const user = await runner.query('SELECT id FROM users WHERE id = $1 AND is_active FOR SHARE', [id]);
  if (!user.rowCount) return false;
  const membership = await runner.query(`SELECT p.permission_key FROM user_roles ur
    JOIN role_permissions rp ON rp.role_id = ur.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = $1
    FOR SHARE OF ur, rp`, [id]);
  const keys = new Set(membership.rows.map((r) => r.permission_key));
  if (keys.has('crm:view_financials')) return true;
  if (financial || !keys.has('crm:view_general')) return false;
  for (const k of keys) {
    if (k !== 'crm:view_general' && k !== 'field:submit_own') return true;
  }
  return false;
}
function id(value) {
  const s = String(value == null ? '' : value);
  if (!/^[1-9]\d*$/.test(s)) return null;
  const n = Number(s);
  return Number.isSafeInteger(n) && n <= 2147483647 ? n : null;
}
module.exports = { owners, eligible, id };
