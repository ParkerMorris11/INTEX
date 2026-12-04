'use strict';
const router = require('express').Router();
const db = require('../../config/db');
const { requirePermission } = require('../../middleware/permissions');
const { logAudit } = require('../../middleware/audit');
const { id } = require('../../services/crmStaff');
const { problem, version } = require('../../services/ai/draftReplies');
const donor = require('../../services/ai/donorUpdates');
// Both permissions: the workflow exposes source records and arbitrary staff wording.
router.use('/donor-updates', requirePermission('field:review_all'), requirePermission('crm:view_financials'),
  (req,res,next)=>{res.set('Cache-Control','no-store');next();});
const SELECT = `SELECT *,start_date::text AS start,end_date::text AS end FROM donor_update_drafts WHERE id=$1`;
// Turns the id in the link into a real number, or says the record is missing.
function validId(value) { const n=id(value); if (!n) throw problem(404,'Record not found.'); return n; }
// Loads one donor-update draft.
async function load(runner, value, lock=false) {
  const row = (await runner.query(SELECT+(lock?' FOR UPDATE':''),[validId(value)])).rows[0];
  if (!row) throw problem(404,'Draft not found.');
  return row;
}
// True while the source figures in the database still hash to what the draft was built from. If not,
// the draft is stale and can't be approved until regenerated.
async function current(runner,row) { return donor.hash(await donor.snapshot(runner,row.start,row.end,row.pillar_id)) === row.source_hash; }
// Draws the draft page.
function render(res,row,{error=null,edit=row.introduction,stale=false,external=false,submittedVersion=row.version_number}={}) {
  return res.render('admin/donor-update',{title:'Donor update draft',report:row,error,edit,stale,external,submittedVersion,shareIntroduction:donor.INTRODUCTION});
}
// A short page when the draft cannot be shown.
function failure(res,err) {
  return res.status(err.status).render('admin/message',{title:'Donor update unavailable',heading:'Donor update unavailable',message:err.message});
}
// The list of donor-update drafts.
router.get('/donor-updates',async(req,res,next)=>{
  try {
    const [pillars,reports]=await Promise.all([db.query('SELECT id,name FROM pillars ORDER BY display_order'),
      db.query('SELECT id,start_date,end_date,created_at FROM donor_update_drafts ORDER BY id DESC LIMIT 50')]);
    res.render('admin/donor-updates',{title:'Donor updates',pillars:pillars.rows,reports:reports.rows,error:null,form:{}});
  } catch(err){next(err);}
});
// Create a draft: freeze a snapshot of the approved public figures for the date range (optionally one
// pillar) and store its hash. No model writes the figures; they come from SQL. The only free text is
// the staff introduction, which starts as a fixed sentence.
router.post('/donor-updates/generate',async(req,res,next)=>{
  try {
    const {start,end}=donor.interval(req.body.start,req.body.end);
    const pillar=req.body.pillar_id === '' ? null : validId(req.body.pillar_id);
    const reportId=await db.withTransaction(async client=>{
      if (pillar && !(await client.query('SELECT id FROM pillars WHERE id=$1',[pillar])).rowCount) throw problem(400,'Choose a valid pillar.');
      const snapshot=await donor.snapshot(client,start,end,pillar);
      const row=(await client.query(`INSERT INTO donor_update_drafts
        (start_date,end_date,pillar_id,introduction,source_snapshot,source_hash,created_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,[start,end,pillar,donor.INTRODUCTION,snapshot,donor.hash(snapshot),req.user.id])).rows[0];
      await logAudit(req,'DONOR_UPDATE_GENERATED','donor_update_drafts',row.id,{version:1},client);
      return row.id;
    });
    res.redirect(303,'/admin/donor-updates/'+reportId);
  } catch(err) {
    if (!err.status) return next(err);
    try {
      const pillars=await db.query('SELECT id,name FROM pillars ORDER BY display_order');
      res.status(err.status).render('admin/donor-updates',{title:'Donor updates',pillars:pillars.rows,reports:[],error:err.message,form:req.body});
    } catch(recoveryError){next(recoveryError);}
  }
});
// Drill-down from a figure to one source record. Only entries that are still approved, public and free
// of withdrawn consent are shown, so a withdrawn record can't be viewed through this page.
router.get('/donor-updates/source/:id',async(req,res,next)=>{
  try {
    const rows=await db.query(`SELECT fe.id,fe.entry_date::text,fe.entry_type,fe.project_id,fe.pillar_id,
      fe.units_count,fe.people_served,fe.active_employees,fe.approved_at
      FROM field_entries fe WHERE fe.id=$1 AND fe.review_status='approved' AND fe.is_public
      AND NOT EXISTS (SELECT 1 FROM consent_records cr WHERE cr.field_entry_id=fe.id AND cr.withdrawn_at IS NOT NULL)`,[validId(req.params.id)]);
    if (!rows.rowCount) throw problem(404,'This source is no longer eligible. Regenerate the donor update.');
    res.render('admin/donor-source',{title:'Donor source record',source:rows.rows[0]});
  } catch(err){if(err.status)return failure(res,err);next(err);}
});
// Opens one draft, and warns if the source reports changed.
router.get('/donor-updates/:id',async(req,res,next)=>{
  try { const row=await load(db,req.params.id); render(res,row,{stale:!await current(db,row)}); }
  catch(err){if(err.status)return failure(res,err);next(err);}
});
// One endpoint for save, regenerate, approve and manual use, all in one transaction on a locked row.
// Any edit or regeneration bumps version_number and clears the approval, so an approval always refers
// to one saved version of the wording plus one frozen source snapshot. "Use" re-checks that the
// approved snapshot still matches before it shows the shareable text.
router.post('/donor-updates/:id',async(req,res,next)=>{
  try {
    const result=await db.withTransaction(async client=>{
      const row=await load(client,req.params.id,true);
      if (version(req.body.version)!==row.version_number) throw problem(409,'Another staff member changed this draft. Reload before continuing.');
      const action=req.body.action;
      if (action==='save') {
        const text=donor.introduction(req.body.introduction);
        if(text!==row.introduction) {
          await client.query(`UPDATE donor_update_drafts SET introduction=$2,version_number=version_number+1,
            approved_version=NULL,approved_by=NULL,approved_at=NULL,approved_snapshot=NULL WHERE id=$1`,[row.id,text]);
          await logAudit(req,'DONOR_UPDATE_EDITED','donor_update_drafts',row.id,{version:row.version_number+1},client);
        }
      } else if(action==='regenerate') {
        const snapshot=await donor.snapshot(client,row.start,row.end,row.pillar_id);
        await client.query(`UPDATE donor_update_drafts SET source_snapshot=$2,source_hash=$3,version_number=version_number+1,generated_at=NOW(),
          approved_version=NULL,approved_by=NULL,approved_at=NULL,approved_snapshot=NULL WHERE id=$1`,[row.id,snapshot,donor.hash(snapshot)]);
        await logAudit(req,'DONOR_UPDATE_REGENERATED','donor_update_drafts',row.id,{version:row.version_number+1},client);
      } else if (action==='approve' || action==='use') {
        if (!await current(client,row)) throw problem(409,'Sources changed. Regenerate and approve again before sharing.');
        if (donor.introduction(req.body.introduction)!==donor.introduction(row.introduction)) throw problem(409,'Save wording changes before approval or manual use.');
        donor.introduction(row.introduction);
        if (action==='approve') {
          if(req.body.reviewed!=='on') throw problem(400,'Review the sources and staff wording, then tick the review box.');
          if(row.approved_version===row.version_number && row.approved_at) return null;
          await client.query(`UPDATE donor_update_drafts SET approved_version=version_number,approved_by=$2,approved_at=NOW(),
            approved_snapshot=$3 WHERE id=$1`,[row.id,req.user.id,{introduction:row.introduction,shareIntroduction:donor.INTRODUCTION,
              generatedAt:row.generated_at,source:row.source_snapshot,sourceHash:row.source_hash,version:row.version_number}]);
        } else {
          if(row.approved_version!==row.version_number || !row.approved_at) throw problem(409,'Approve this saved version before manual use.');
          const approved=row.approved_snapshot;
          if(!approved || typeof approved.shareIntroduction!=='string' || approved.version!==row.version_number || approved.sourceHash!==row.source_hash
            || donor.hash(approved.source)!==row.source_hash || donor.introduction(approved.introduction)!==donor.introduction(row.introduction)) {
            throw problem(409,'The approval snapshot does not match. Regenerate and approve again.');
          }
        }
        await logAudit(req,action==='approve'?'DONOR_UPDATE_APPROVED':'DONOR_UPDATE_MANUAL_USE','donor_update_drafts',row.id,
          {version:row.version_number,source_hash:row.source_hash},client);
        if(action==='use') return {...row,source_snapshot:row.approved_snapshot.source,introduction:row.approved_snapshot.shareIntroduction};
      } else throw problem(400,'Choose save, regenerate, approve, or manual use.');
      return null;
    });
    if(result) return render(res,result,{external:true});
    res.redirect(303,'/admin/donor-updates/'+req.params.id);
  } catch(err) {
    if(!err.status)return next(err);
    if(err.status===404)return failure(res,err);
    try {const row=await load(db,req.params.id);render(res.status(err.status),row,{error:err.message,
      edit:typeof req.body.introduction==='string'?req.body.introduction:row.introduction,
      stale:!await current(db,row),submittedVersion:req.body.version});} catch(e){next(e);}
  }
});
module.exports=router;
