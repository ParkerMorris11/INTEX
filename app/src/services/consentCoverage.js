'use strict';
// Central persistence for field and staff consent. No event date is invented.
async function item(client,{entryId=null,mediaId=null}) {
 return (await client.query(`INSERT INTO consent_items(field_entry_id,media_id)
   VALUES ($1,$2) ON CONFLICT(field_entry_id,media_id) DO UPDATE SET field_entry_id=EXCLUDED.field_entry_id
   RETURNING *`,[entryId,mediaId])).rows[0];
}
async function snapshot(client,itemId,actor) {
 const r=await client.query(`SELECT ci.*,ARRAY(SELECT consent_id FROM consent_item_subjects WHERE item_id=ci.id ORDER BY consent_id) AS consent_ids
   FROM consent_items ci WHERE ci.id=$1`,[itemId]);
 await client.query('INSERT INTO consent_item_revisions(item_id,snapshot_json,actor_id) VALUES ($1,$2,$3)',
   [itemId,JSON.stringify(r.rows[0]),actor]);
}
async function recordFromIntake(client,{entryId=null,mediaId=null,sourceEntryId=null,userId,consent}) {
 const row=await item(client,{entryId,mediaId});
 const isPlace=consent.no_people===true;
 let recordId=null;
 if(!isPlace&&!consent.pending_consent) {
  const result=await client.query(`INSERT INTO consent_records(field_entry_id,media_id,person_name,is_minor,guardian_name,guardian_relationship,
    permitted_uses,recorded_by,consent_given_at,guardian_permission,consent_method)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'field attestation') RETURNING id`,
  [mediaId?sourceEntryId:entryId,mediaId,consent.person_name,consent.is_minor,consent.guardian_name,
   consent.guardian_relationship,consent.permitted_uses,userId,consent.consent_given_at||null,consent.guardian_agrees===true]);
  recordId=result.rows[0].id;
  await client.query('INSERT INTO consent_item_subjects(item_id,consent_id) VALUES ($1,$2)',[row.id,recordId]);
 }
 const count=isPlace?0:(consent.people_count||1);
 const verified=isPlace||(!consent.pending_consent&&consent.all_people_covered===true&&count===1&&!!consent.consent_given_at);
 await client.query(`UPDATE consent_items SET classification=$2,people_count=$3,non_person_reason=$4,
   coverage_verified=$5,verified_by=CASE WHEN $5 THEN $6::int END,verified_at=CASE WHEN $5 THEN NOW() END,
   covered_source_version=(SELECT version_number FROM field_entries WHERE id=consent_items.field_entry_id),
   version_number=version_number+1 WHERE id=$1`,
 [row.id,isPlace?'non_person':'person',count,isPlace?'Field staff explicitly recorded no identifiable people':null,verified,userId]);
 await snapshot(client,row.id,userId);
 return recordId;
}
module.exports={item,snapshot,recordFromIntake};
