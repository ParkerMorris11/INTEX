'use strict';
const {interval}=require('./donorUpdates');
function counts(denominator,numerator) {
  return {denominator:Number(denominator),numerator:Number(numerator),
    rate:Number(denominator)?Math.round(Number(numerator)/Number(denominator)*1000)/10:null};
}
async function summary(runner,start,end) {
  interval(start,end);
  const {rows}=await runner.query(`WITH cohort AS (
    SELECT id,CASE WHEN ai_triage_status='completed' AND ai_triage_json IS NOT NULL THEN 'provider' ELSE 'rules' END AS origin
    FROM inquiries WHERE triaged_at >= $1::date::timestamp AT TIME ZONE 'UTC'
      AND triaged_at < ($2::date+1)::timestamp AT TIME ZONE 'UTC'
  ), overridden AS (
    SELECT DISTINCT c.id FROM cohort c JOIN audit_logs a ON a.target_id=c.id::text AND a.target_table='inquiries'
    WHERE a.action_type IN ('AI_TRIAGE_OVERRIDE','TRIAGE_OVERRIDE')
      AND a.created_at >= $1::date::timestamp AT TIME ZONE 'UTC'
      AND a.created_at < ($2::date+1)::timestamp AT TIME ZONE 'UTC'
      AND a.metadata_json->>'field_changed' IN ('inquiry_type','pillar_id','owner_user_id','is_spam_suspected')
      AND a.metadata_json ? 'old_value' AND a.metadata_json ? 'new_value'
      AND a.metadata_json->'old_value' IS DISTINCT FROM a.metadata_json->'new_value'
  ) SELECT c.origin,COUNT(*)::int AS denominator,COUNT(o.id)::int AS numerator
    FROM cohort c LEFT JOIN overridden o ON o.id=c.id GROUP BY c.origin`,[start,end]);
  const groups={rules:counts(0,0),provider:counts(0,0)};
  for(const row of rows)groups[row.origin]=counts(row.denominator,row.numerator);
  return {start,end,...counts(groups.rules.denominator+groups.provider.denominator,
    groups.rules.numerator+groups.provider.numerator),groups};
}
module.exports={counts,summary};
