'use strict';

// One eligibility policy for dropdowns and submitted owners/assignees.
const ELIGIBLE = `SELECT DISTINCT u.id, u.full_name FROM users u
 JOIN user_roles ur ON ur.user_id = u.id
 JOIN role_permissions rp ON rp.role_id = ur.role_id
 JOIN permissions p ON p.id = rp.permission_id
 WHERE u.is_active AND p.permission_key IN ('crm:view_general', 'crm:view_financials')`;
async function owners(runner) {
  return (await runner.query(ELIGIBLE + ' ORDER BY u.full_name')).rows;
}
async function eligible(runner, id, { financial = false } = {}) {
  // Keep deactivation from racing the assignment.
  const user = await runner.query('SELECT id FROM users WHERE id = $1 AND is_active FOR SHARE', [id]);
  if (!user.rowCount) return false;
  const membership = await runner.query(`SELECT ur.user_id FROM user_roles ur
    JOIN role_permissions rp ON rp.role_id=ur.role_id JOIN permissions p ON p.id=rp.permission_id
    WHERE ur.user_id=$1 AND p.permission_key IN ('crm:view_general','crm:view_financials')
      AND (NOT $2::boolean OR p.permission_key='crm:view_financials')
    FOR SHARE OF ur, rp`, [id,financial]);
  return membership.rowCount > 0;
}
function id(value) {
  const s = String(value == null ? '' : value);
  if (!/^[1-9]\d*$/.test(s)) return null;
  const n = Number(s);
  return Number.isSafeInteger(n) && n <= 2147483647 ? n : null;
}
module.exports = { owners, eligible, id };
