'use strict';
// Pure due-date math shared by the build (Node) and the browser (inlined via toString).
// Items: { t: epoch ms, status }. Dates are bucketed by the America/Denver calendar day.
function computeDue(items, nowMs, lastDueMs) {
  var fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' });
  var todayKey = fmt.format(new Date(nowMs));
  var in48 = nowMs + 48 * 3600 * 1000;
  var open = items.filter(function (r) { return r.status !== 'done' && typeof r.t === 'number' && !isNaN(r.t); })
    .slice().sort(function (a, b) { return a.t - b.t; });
  var today = [], next48 = [], overdue = 0;
  open.forEach(function (r) {
    var late = r.t < nowMs;
    if (late) overdue++;
    if (late || fmt.format(new Date(r.t)) === todayKey) today.push(r);
    else if (r.t <= in48) next48.push(r);
  });
  var daysLeft = typeof lastDueMs === 'number' && !isNaN(lastDueMs) ? Math.max(0, Math.ceil((lastDueMs - nowMs) / 86400000)) : null;
  return { today: today, next48: next48, overdue: overdue, daysLeft: daysLeft };
}

function timing(t, nowMs) {
  if (t < nowMs) return ['missing', 'Overdue'];
  if (t - nowMs < 3 * 3600 * 1000) return ['partial', 'Due < 3h'];
  return ['done', 'On track'];
}

module.exports = { computeDue, timing };
