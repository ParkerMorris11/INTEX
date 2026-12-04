'use strict';
const { createHash } = require('crypto');
const { problem, body } = require('./draftReplies');
// Donor update drafts are built from database figures, not generated text. The only free text is the
// staff-written introduction, and introduction() below refuses numbers in it.
const INTRODUCTION = 'Thank you for supporting SR&C. Please review these approved program figures before sharing.';
// Strict YYYY-MM-DD validation (the Date round trip rejects dates like 2026-02-31) and a cap of 365
// days on the range.
function interval(start, end) {
  for (const value of [start,end]) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')
      || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value) {
      throw problem(400,'Use valid calendar dates.');
    }
  }
  const days = (Date.parse(end)-Date.parse(start))/86400000;
  if (days < 0 || days > 365) throw problem(400,'Choose dates no more than 365 days apart.');
  return {start,end};
}
function introduction(value) {
  const text = body(value);
  if (text.length > 4000) throw problem(400,'Keep the introduction under four thousand characters.');
  // Numeric facts belong in the locked source table. All staff prose is labeled unverified.
  if (/[\p{N}]|\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|percent)\b/iu.test(text)) {
    throw problem(400,'Keep numerical claims in the sourced figures table. Staff wording is not fact-checked.');
  }
  return text;
}
// Turns raw rows into the labelled totals shown to donors. Eligibility is applied a second time here,
// in JavaScript, as a check on the SQL: approved, public and not withdrawn. People-served totals are
// labelled "not deduplicated" because one person can appear in several entries. Employee counts use
// the latest snapshot per project, not a sum over time.
function facts(rows, start, end) {
  interval(start,end);
  const unique = new Map();
  for (const row of rows) {
    if (unique.has(row.id)) throw problem(503,'Duplicate source rows; no report generated.');
    unique.set(row.id,row);
  }
  const eligible = [...unique.values()].filter(r=>r.review_status==='approved' && r.is_public && !r.withdrawn
    && r.entry_date <= end);
  const during = eligible.filter(r=>r.entry_date >= start);
  const latest = new Map();
  for (const r of eligible.filter(r=>r.entry_type==='business_metrics' && r.project_id && r.active_employees !== null)
    .sort((a,b)=>a.entry_date.localeCompare(b.entry_date) || String(a.approved_at).localeCompare(String(b.approved_at)) || a.id-b.id)) latest.set(r.project_id,r);
  const make = (key,label,column,sources,calculation) => ({key,label,column,calculation,
    total:sources.reduce((n,r)=>n+Number(r[column] || 0),0),
    sources:sources.map(r=>({id:r.id,date:r.entry_date,approvedAt:r.approved_at,value:Number(r[column] || 0),
      version:r.version_number,updatedAt:r.updated_at,projectId:r.project_id,pillarId:r.pillar_id}))});
  const wash = during.filter(r=>r.entry_type==='wash_station');
  return [make('wash','WASH stations built','units_count',wash,'Sum during interval'),
    make('water','Reported people served by WASH','people_served',wash,'Sum during interval; not deduplicated people'),
    make('school','Reported children supported in school','people_served',during.filter(r=>r.entry_type==='school_fees'),'Sum during interval; not deduplicated people'),
    make('food','Reported widows and single mothers supported','people_served',during.filter(r=>r.entry_type==='food_support'),'Sum during interval; not deduplicated people'),
    make('staff','Active local employees as of interval end','active_employees',[...latest.values()].sort((a,b)=>a.project_id-b.project_id),
      'Sum latest eligible snapshot per project on or before interval end, including before interval start')];
}
// Sorts object keys recursively so the hash doesn't depend on key order.
function canonical(value) {
  if(Array.isArray(value)) return value.map(canonical);
  if(value && typeof value==='object') return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));
  return value;
}
// PostgreSQL JSONB can reorder object keys. Identity must survive storage.
function hash(snapshot) { return createHash('sha256').update(JSON.stringify(canonical(snapshot))).digest('hex'); }
// A frozen copy of the source figures for one date range (and optional pillar). Its hash is stored
// with the draft, so any later change to the underlying data shows up as "stale". Fetches 5001 rows to
// detect overflow past the 5000-row cap.
async function snapshot(runner, start, end, pillar) {
  interval(start,end);
  // No narrative, photos, revenue, contact data, or exact coordinates are selected.
  // Counts are public aggregates; a withdrawn consent record conservatively excludes its entry.
  const {rows} = await runner.query(`WITH eligible AS (
    SELECT fe.* FROM field_entries fe WHERE fe.review_status='approved' AND fe.is_public
      AND fe.entry_date <= $2::date AND ($3::int IS NULL OR fe.pillar_id=$3)
      AND NOT EXISTS (SELECT 1 FROM consent_records cr WHERE cr.field_entry_id=fe.id AND cr.withdrawn_at IS NOT NULL)
    ), latest_staff AS (
      SELECT DISTINCT ON (project_id) * FROM eligible
      WHERE entry_type='business_metrics' AND project_id IS NOT NULL AND active_employees IS NOT NULL
      ORDER BY project_id,entry_date DESC,approved_at DESC,id DESC
    ), selected AS (
      SELECT * FROM eligible WHERE entry_date >= $1::date AND entry_type IN ('wash_station','school_fees','food_support')
      UNION ALL SELECT * FROM latest_staff
    ) SELECT fe.id,fe.entry_date::text,fe.entry_type,fe.project_id,fe.pillar_id,
    fe.units_count,fe.people_served,fe.active_employees,fe.version_number,fe.updated_at::text,
    fe.approved_at::text,fe.review_status,fe.is_public,
    EXISTS (SELECT 1 FROM consent_records cr WHERE cr.field_entry_id=fe.id AND cr.withdrawn_at IS NOT NULL) AS withdrawn
    FROM selected fe
    ORDER BY fe.id LIMIT 5001`,[start,end,pillar]);
  if (rows.length > 5000) throw problem(422,'Too many source records. Choose a smaller interval or pillar.');
  return {start,end,pillarId:pillar,metrics:facts(rows,start,end)};
}
module.exports = {INTRODUCTION,interval,introduction,facts,hash,snapshot};
