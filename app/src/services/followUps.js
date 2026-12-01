'use strict';
const db=require('../config/db');
const {hasPermission}=require('../middleware/permissions');
const TODAY="(CURRENT_TIMESTAMP AT TIME ZONE 'Pacific/Guadalcanal')::date";
async function counts(user) {
  if (!hasPermission(user,'crm:view_general') && !hasPermission(user,'crm:view_financials')) return null;
  return (await db.query(`SELECT count(*)::int AS open,
    count(*) FILTER(WHERE due_date<${TODAY})::int AS overdue FROM crm_followups
    WHERE assigned_to=$1 AND state='open' AND (NOT is_financial OR $2)`,
  [user.id,hasPermission(user,'crm:view_financials')])).rows[0];
}
module.exports={TODAY,counts};
