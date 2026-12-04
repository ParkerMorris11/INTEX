'use strict';
// Pages that record permission before a story or photo can be public. A child needs a grown-up's yes.
const express=require('express');
const {randomUUID,createHash}=require('crypto');
const db=require('../../config/db');
const {requirePermission}=require('../../middleware/permissions');
const {id}=require('../../services/crmStaff');
const coverage=require('../../services/consentCoverage');
const {logAudit}=require('../../middleware/audit');
const router=express.Router();
// Every route here handles consent for photos and stories, so all of them require consent:manage. The
// permission is also repeated on each route so a future route can't be added without it.
router.use('/consent/coverage',requirePermission('consent:manage'));
router.use('/consent/records',requirePermission('consent:manage'));
class Problem extends Error{constructor(status,message){super(message);this.status=status;}}
// no-store: these pages show people's names and guardian details, so browsers and proxies must not
// cache them.
const wrap=fn=>async(req,res,next)=>{try{res.set('Cache-Control','no-store');await fn(req,res);}catch(e){
 if(e instanceof Problem)return res.status(e.status).render('admin/message',{title:'Check consent',heading:'Check consent',message:e.message});
 next(e);
}};
// The only permitted-use choices staff can record. Anything else is rejected.
const uses=['website_and_donor_reports','donor_reports_only','internal_only'];
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
// Checks a text box and trims it. Too long, or empty when required, is rejected.
function text(value,max,required=false){
 if(typeof value!=='string'||value.trim().length>max||required&&!value.trim())throw new Problem(400,'Check required fields and their lengths.');
 return value.trim()||null;
}
// Consent time is entered in UTC. A future time (beyond 5 minutes of clock skew) or an implausible
// year is rejected so a typo can't forward-date or back-date consent.
function givenAt(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?Z?$/.test(value))throw new Problem(400,'Enter when consent was given, in UTC.');
 const stamp=Date.parse(value.endsWith('Z')?value:value+'Z');
 if(!Number.isFinite(stamp)||stamp>Date.now()+300000||stamp<Date.UTC(1900,0,1)
   ||new Date(stamp).toISOString().slice(0,10)!==value.slice(0,10))throw new Problem(400,'Consent time must be a valid date, not in the future.');
 return new Date(stamp).toISOString();
}
// Finds the photo (media) or story being reviewed. With lock=true it takes a row lock (FOR UPDATE) so
// the writes that follow are safe inside a transaction.
async function target(client,kind,value,lock=false){
 const targetId=id(value);if(!targetId||!['media','stories'].includes(kind))throw new Problem(404,'Story or media not found.');
 let r;
 if(kind==='media')r=await client.query(`SELECT m.id,m.alt_text AS label,m.is_public,m.requires_consent,m.mime_type,fep.entry_id AS source_entry_id,fep.photo_kind
   FROM media_assets m LEFT JOIN field_entry_photos fep ON fep.media_id=m.id WHERE m.id=$1`+(lock?' FOR UPDATE OF m':''),[targetId]);
 else r=await client.query("SELECT id,'Story entry #'||id AS label,id AS source_entry_id,version_number,review_status,is_public FROM field_entries WHERE id=$1 AND entry_type='story'"+(lock?' FOR UPDATE':''),[targetId]);
 if(!r.rowCount)throw new Problem(404,'Story or media not found.');
 return {...r.rows[0],entryId:kind==='stories'?targetId:null,mediaId:kind==='media'?targetId:null,kind};
}
// Loads the coverage row for that story or photo, if we have one.
async function loadItem(client,t,lock=false){
 return(await client.query('SELECT * FROM consent_items WHERE field_entry_id IS NOT DISTINCT FROM $1::int AND media_id IS NOT DISTINCT FROM $2::int'+(lock?' FOR UPDATE':''),[t.entryId,t.mediaId])).rows[0]||null;
}
// Lists permission records that belong to this story or photo.
async function privateRecords(client,t,{ids=null,page=1}={}){
 return(await client.query(`SELECT cr.*,u.full_name AS recorder FROM consent_records cr JOIN users u ON u.id=cr.recorded_by
   WHERE (($1::int IS NOT NULL AND (cr.media_id=$1 OR cr.media_id IS NULL AND cr.field_entry_id=$2))
     OR ($1::int IS NULL AND cr.media_id IS NULL AND cr.field_entry_id=$2))
     AND ($3::int[] IS NULL OR cr.id=ANY($3))
   ORDER BY cr.recorded_at DESC,cr.id DESC LIMIT $4 OFFSET $5`,[t.mediaId,t.source_entry_id,ids,ids?501:21,ids?0:(page-1)*20])).rows;
}
// Takes the photo or story off the public site. Called after every consent change so nothing stays
// public on out-of-date consent; publishing is a separate, later step.
async function hide(client,t){
 if(t.mediaId)await client.query('UPDATE media_assets SET is_public=FALSE,public_url=NULL WHERE id=$1',[t.mediaId]);
 else await client.query('UPDATE field_entries SET is_public=FALSE WHERE id=$1',[t.entryId]);
}
// The start page. A search jumps to one story or photo.
router.get('/consent/coverage',requirePermission('consent:manage'),wrap(async(req,res)=>{
 if(req.query.id||req.query.kind){if(!id(req.query.id)||!['media','stories'].includes(req.query.kind))throw new Problem(400,'Choose a photo/media ID or story entry ID.');
 return res.redirect(303,'/admin/consent/coverage/'+req.query.kind+'/'+req.query.id);}
 res.render('admin/consent-coverage',{title:'Consent coverage',target:null});
}));
// One story or photo, with its permission records.
router.get('/consent/coverage/:kind/:id',requirePermission('consent:manage'),wrap(async(req,res)=>{
 const t=await target(db,req.params.kind,req.params.id);
 const ci=await loadItem(db,t);
 const recordPage=Math.max(1,Math.min(100000,id(req.query.records_page)||1));
 const historyPage=Math.max(1,Math.min(100000,id(req.query.history_page)||1));
 const records=await privateRecords(db,t,{page:recordPage});
 const selected=ci?(await db.query(`SELECT cs.consent_id FROM consent_item_subjects cs JOIN consent_records cr ON cr.id=cs.consent_id
   WHERE cs.item_id=$1 AND cr.withdrawn_at IS NULL`,[ci.id])).rows.map(r=>r.consent_id):[];
 const history=ci?(await db.query(`SELECT r.id,r.created_at,r.snapshot_json,u.full_name AS actor FROM consent_item_revisions r
   JOIN users u ON u.id=r.actor_id WHERE r.item_id=$1 ORDER BY r.id DESC LIMIT 21 OFFSET $2`,[ci.id,(historyPage-1)*20])).rows:[];
 const ready=(await db.query('SELECT consent_website_ready($1,$2) AS ready',[t.entryId,t.mediaId])).rows[0].ready;
 res.render('admin/consent-coverage',{title:'Consent coverage',target:t,item:ci,records:records.slice(0,20),
   moreRecords:records.length>20,recordPage,selected,selectedElsewhere:selected.filter(cid=>!records.slice(0,20).some(cr=>cr.id===cid)),
   history:history.slice(0,20),moreHistory:history.length>20,historyPage,ready,eventKey:randomUUID(),uses});
}));
// One saved permission record.
router.get('/consent/records/:id',requirePermission('consent:manage'),wrap(async(req,res)=>{
 const r=await db.query(`SELECT cr.*,u.full_name AS recorder FROM consent_records cr JOIN users u ON u.id=cr.recorded_by WHERE cr.id=$1`,[id(req.params.id)||null]);
 if(!r.rowCount)throw new Problem(404,'Consent record not found.');
 res.render('admin/consent-record',{title:'Consent record',record:r.rows[0]});
}));
// Record one person's consent. staff_event_key (a per-form UUID) makes a resubmit harmless; reusing a
// key with different content is a 409.
// A minor needs a named guardian, the relationship, and explicit guardian permission. Recording new
// consent clears any earlier verification, so staff must verify coverage again.
router.post('/consent/coverage/:kind/:id/record',requirePermission('consent:manage'),wrap(async(req,res)=>{
 const b=req.body,name=text(b.person_name,150,true),method=text(b.consent_method,100,true);
 const minor=b.is_minor==='on',guardian=text(b.guardian_name||'',150),relationship=text(b.guardian_relationship||'',80);
 const permission=b.guardian_permission==='on',date=givenAt(b.consent_given_at);
 if(!uses.includes(b.permitted_uses))throw new Problem(400,'Choose the exact permitted use.');
 if(b.consent_confirmed!=='on')throw new Problem(400,'Confirm that this person or their guardian gave permission.');
 if(minor&&(!guardian||!relationship||!permission))throw new Problem(400,'A minor needs a named guardian, relationship and explicit guardian permission.');
 if(!uuid(b.event_key))throw new Problem(400,'Reload the consent form.');
 const fingerprint=createHash('sha256').update(JSON.stringify([name,method,minor,guardian,relationship,permission,date,b.permitted_uses])).digest('hex');
 await db.withTransaction(async client=>{
  const t=await target(client,req.params.kind,req.params.id,true),ci=await coverage.item(client,t);
  const r=await client.query(`INSERT INTO consent_records(field_entry_id,media_id,person_name,is_minor,guardian_name,guardian_relationship,
    permitted_uses,recorded_by,consent_given_at,consent_method,guardian_permission,staff_event_key,staff_event_fingerprint)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT(staff_event_key) DO NOTHING RETURNING id`,
   [t.mediaId?t.source_entry_id:t.entryId,t.mediaId,name,minor,minor?guardian:null,minor?relationship:null,b.permitted_uses,
    req.user.id,date,method,minor&&permission,b.event_key,fingerprint]);
  if(!r.rowCount){
   const previous=await client.query(`SELECT 1 FROM consent_records WHERE staff_event_key=$1 AND recorded_by=$2
     AND field_entry_id IS NOT DISTINCT FROM $3::int AND media_id IS NOT DISTINCT FROM $4::int AND staff_event_fingerprint=$5`,
    [b.event_key,req.user.id,t.mediaId?t.source_entry_id:t.entryId,t.mediaId,fingerprint]);
   if(!previous.rowCount)throw new Problem(409,'This request already recorded different consent. Reload.');return;
  }
  await client.query('INSERT INTO consent_item_subjects(item_id,consent_id) VALUES ($1,$2)',[ci.id,r.rows[0].id]);
  await client.query('UPDATE consent_items SET coverage_verified=FALSE,verified_by=NULL,verified_at=NULL,version_number=version_number+1 WHERE id=$1',[ci.id]);
  await hide(client,t);await coverage.snapshot(client,ci.id,req.user.id);
  await logAudit(req,'CONSENT_RECORDED','consent_records',r.rows[0].id,{item_id:ci.id},client);
 });
 res.redirect(303,'/admin/consent/coverage/'+req.params.kind+'/'+req.params.id);
}));
// Staff attest that every identifiable person in the item has an active consent record: exactly one
// record per person, so the number of ticked records must equal people_count. A non-person asset has
// zero people and needs a reason.
// version_number stops two staff verifying over each other. A receipt can never be classed as non-
// person, so receipts stay private.
router.post('/consent/coverage/:kind/:id/verify',requirePermission('consent:manage'),wrap(async(req,res)=>{
 const b=req.body,classification=b.classification;
 if(!['person','non_person'].includes(classification)||b.all_people_covered!=='on')throw new Problem(400,'Classify the item and explicitly confirm complete coverage.');
 const count=Number(b.people_count);
 if(!Number.isInteger(count)||count<0||count>500||classification==='person'&&count<1||classification==='non_person'&&count!==0)throw new Problem(400,'Enter the number of identifiable people (zero for a non-person asset).');
 const reason=text(b.non_person_reason||'',400,classification==='non_person');
 const values=b.consent_ids===undefined?[]:Array.isArray(b.consent_ids)?b.consent_ids:[b.consent_ids];
 const ids=values.map(id);
 if(ids.some(v=>!v)||new Set(ids).size!==ids.length||ids.length!==count)throw new Problem(400,'Select one consent record per identifiable person.');
 await db.withTransaction(async client=>{
  const t=await target(client,req.params.kind,req.params.id,true);
  let ci=await loadItem(client,t,true);
  if(String(ci?ci.version_number:0)!==b.version_number)throw new Problem(409,'Coverage changed. Reload before verifying.');
  if(!ci)ci=await coverage.item(client,t);
  if(ids.length){
   const records=await privateRecords(client,t,{ids});
   if(ids.some(cid=>!records.some(cr=>cr.id===cid&&!cr.withdrawn_at)))throw new Problem(400,'Select active consent belonging to this story or photo.');
  }
  if(t.photo_kind==='receipt'&&classification==='non_person')throw new Problem(400,'Receipts stay private; a non-person classification cannot publish one.');
  await client.query('DELETE FROM consent_item_subjects WHERE item_id=$1',[ci.id]);
  for(const cid of ids)await client.query('INSERT INTO consent_item_subjects(item_id,consent_id) VALUES ($1,$2)',[ci.id,cid]);
  await client.query(`UPDATE consent_items SET classification=$2,people_count=$3,non_person_reason=$4,coverage_verified=TRUE,
   verified_by=$5,verified_at=NOW(),covered_source_version=(SELECT version_number FROM field_entries WHERE id=consent_items.field_entry_id),
   version_number=version_number+1 WHERE id=$1`,[ci.id,classification,count,reason,req.user.id]);
  if(t.mediaId)await client.query('UPDATE media_assets SET requires_consent=$2 WHERE id=$1',[t.mediaId,classification==='person']);
  await hide(client,t);await coverage.snapshot(client,ci.id,req.user.id);
  await logAudit(req,'CONSENT_COVERAGE_VERIFIED','consent_items',ci.id,{classification,people_count:count},client);
 });
 res.redirect(303,'/admin/consent/coverage/'+req.params.kind+'/'+req.params.id);
}));
module.exports=router;
