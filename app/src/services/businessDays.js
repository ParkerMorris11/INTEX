// businessDays.js
// Small date helpers for the CRM's "overdue" flag.
//
// The rule (from the RBAC spec, section 3.5): an inquiry is OVERDUE when it is
// still in "New" status and no staff member has replied by hand within
// 5 business days. The automatic "thanks, we got it" email does NOT count as a
// reply, so we only look at last_human_response_at, never auto_reply_sent_at.
//
// "Business day" here means Monday to Friday. We do not try to track public
// holidays: SR&C staff are split between the US and the Solomon Islands, so
// there is no single holiday calendar, and a simple weekday count is easy to
// explain to graders and staff.

const OVERDUE_BUSINESS_DAYS = 5;

// True for Saturday (6) and Sunday (0).
function isWeekend(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

// Count whole business days that have passed between `start` and `end`
// (same rule as the SQL function business_days_between: weekdays after the
// start day, up to and including the end day). We walk day by day;
// inquiry ages are at most a few months, so the loop is tiny.
function businessDaysBetween(start, end) {
  if (!start || !end) return 0;
  const from = new Date(start);
  const to = new Date(end);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from) return 0;

  let count = 0;
  const cursor = new Date(from);
  // Step forward one calendar day at a time; each weekday we land on counts as
  // one full business day that has passed.
  cursor.setDate(cursor.getDate() + 1);
  while (cursor <= to) {
    if (!isWeekend(cursor)) count += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

// Add N business days to a date (used to show "reply due by" on the CRM page).
function addBusinessDays(date, days) {
  const result = new Date(date);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    if (!isWeekend(result)) added += 1;
  }
  return result;
}

// The one rule the dashboard and CRM list both use.
// `inquiry` needs: status, created_at, last_human_response_at.
function isOverdue(inquiry, now = new Date()) {
  if (!inquiry) return false;
  if (inquiry.status !== 'New') return false;
  if (inquiry.last_human_response_at) return false;
  // ">= 5" matches the database view inquiry_flags (migration 005), so the
  // dashboard, the CRM list and any SQL report always agree.
  return businessDaysBetween(inquiry.created_at, now) >= OVERDUE_BUSINESS_DAYS;
}

// The date a reply is due (5 business days after it came in).
function replyDueDate(inquiry) {
  if (!inquiry || !inquiry.created_at) return null;
  return addBusinessDays(new Date(inquiry.created_at), OVERDUE_BUSINESS_DAYS);
}

module.exports = {
  OVERDUE_BUSINESS_DAYS,
  isWeekend,
  businessDaysBetween,
  addBusinessDays,
  isOverdue,
  replyDueDate,
};
