'use strict';
const express=require('express');
const {randomUUID,createHash}=require('crypto');
const db=require('../../config/db');
const staff=require('../../services/crmStaff');
const {TODAY}=require('../../services/followUps');
const {hasPermission}=require('../../middleware/permissions');
const {logAudit}=require('../../middleware/audit');
// Expected, user-facing failures (bad input, not found, version conflict). `wrap` below renders them
// with the same HTTP status; anything else goes to the global error handler.
class Problem extends Error { constructor(status,message){super(message);this.status=status;} }
// The new-task form carries a one-time request_token (a UUID issued in `list`). Checking its shape
// here keeps junk out of the unique column used for replay protection below.
const tokenOK=v=>typeof v==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
// Validates and normalises the task form. The date is round-tripped through Date so impossible dates
// such as 2026-02-31 are rejected instead of rolling over to March.
// A financial task needs crm:view_financials, so nobody can create a task they would not be allowed to
// see afterwards.
function fields(body,user) {
  const title=body.title, note=body.private_note||'';
  if(typeof title!=='string'||!title.trim()||title.trim().length>160||typeof note!=='string'||note.trim().length>1000)
    throw new Problem(400,'Enter a title up to 160 characters and note up to 1000 characters.');
  const date=body.due_date;
  if(typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))
    || new Date(date).toISOString().slice(0,10)!==date ||date<'1900-01-01'||date>'2200-12-31')
    throw new Problem(400,'Enter a valid due date.');
  const assigned=staff.id(body.assigned_to);
  if(!assigned)throw new Problem(400,'Choose active staff with CRM access.');
  const financial=body.is_financial==='on';
  if(financial&&!hasPermission(user,'crm:view_financials'))throw new Problem(403,'Financial access is required.');
  return {title:title.trim(),note:note.trim()||null,date,assigned,financial};
}
// Follow-up tasks. Staff can see their list and add new ones.
module.exports=function followUps({canViewCrm,requireCrmEdit}) {
 const router=express.Router();
 const wrap=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(err){
   if(err instanceof Problem)return res.status(err.status).render('admin/message',{title:'Check follow-up',heading:'Check follow-up',message:err.message});
   next(err);
 }};
 // Locks the parent inquiry row (FOR UPDATE) so two task writes for the same inquiry are serialised
 // inside one transaction.
 async function loadInquiry(client,value) {
   const id=staff.id(value);if(!id)throw new Problem(404,'Inquiry not found.');
   const r=await client.query('SELECT id FROM inquiries WHERE id=$1 FOR UPDATE',[id]);
   if(!r.rowCount)throw new Problem(404,'Inquiry not found.');return id;
 }
 // Builds the task list. Money tasks stay hidden from people who cannot see money.
 async function list(req,res) {
   const inquiryId=req.params.id?staff.id(req.params.id):null;
   if(req.params.id&&!inquiryId)throw new Problem(404,'Inquiry not found.');
   if(inquiryId&&!(await db.query('SELECT 1 FROM inquiries WHERE id=$1',[inquiryId])).rowCount)throw new Problem(404,'Inquiry not found.');
   const page=Math.max(1,Math.min(100000,staff.id(req.query.page)||1));
   const state=['open','completed','cancelled','all'].includes(req.query.state)?req.query.state:'open';
   const mine=inquiryId?false:req.query.scope!=='all';
   const overdue=req.query.overdue==='1';
   // Financial tasks are filtered in SQL ($2) by the viewer's permission, not just hidden in the template.
   // LIMIT 21 with a page size of 20: the extra row tells us whether to show a "next page" link
   // without a separate COUNT(*).
   const result=await db.query(`SELECT t.*,t.due_date::text AS due_text,u.full_name AS assignee,done.full_name AS completed_by_name,
      (t.state='open' AND t.due_date<${TODAY}) AS overdue FROM crm_followups t
      JOIN users u ON u.id=t.assigned_to
      LEFT JOIN users done ON done.id=t.completed_by
      WHERE ($1::int IS NULL OR t.inquiry_id=$1) AND (NOT t.is_financial OR $2)
        AND (NOT $3 OR t.assigned_to=$4) AND ($5='all' OR t.state=$5)
        AND (NOT $6 OR (t.state='open' AND t.due_date<${TODAY}))
      ORDER BY t.due_date,t.id LIMIT 21 OFFSET $7`,
   [inquiryId,hasPermission(req.user,'crm:view_financials'),mine,req.user.id,state,overdue,(page-1)*20]);
   const owners=await staff.owners(db);
   const financialOwners=await db.query(`SELECT DISTINCT ur.user_id FROM user_roles ur
     JOIN role_permissions rp ON rp.role_id=ur.role_id JOIN permissions p ON p.id=rp.permission_id
     WHERE p.permission_key='crm:view_financials'`);
   const financialIds=new Set(financialOwners.rows.map(r=>r.user_id));
   owners.forEach(o=>{o.can_financial=financialIds.has(o.id);});
   res.set('Cache-Control','no-store');
   res.render('admin/follow-ups',{title:'Follow-ups',inquiryId,tasks:result.rows.slice(0,20),
     more:result.rowCount>20,page,state,mine,overdue,owners,requestToken:randomUUID()});
 }
 // Every follow-up this person is allowed to see.
 router.get('/follow-ups',canViewCrm,wrap(list));
 // Follow-ups for one inquiry.
 router.get('/crm/:id/tasks',canViewCrm,wrap(list));
 // Create a task. Safe to retry: request_token is unique, and a fingerprint of the submitted content
 // is stored with it. The same token with the same content replays silently (double-click, flaky
 // network); the same token with different content is a 409.
 router.post('/crm/:id/tasks',canViewCrm,requireCrmEdit,wrap(async(req,res)=>{
   const f=fields(req.body,req.user);if(!tokenOK(req.body.request_token))throw new Problem(400,'Reload the new task form.');
   await db.withTransaction(async client=>{
     const inquiryId=await loadInquiry(client,req.params.id);
     const fingerprint=createHash('sha256').update(JSON.stringify(f)).digest('hex');
     const replay=await client.query('SELECT request_fingerprint FROM crm_followups WHERE request_token=$1 AND inquiry_id=$2 AND created_by=$3 FOR UPDATE',
       [req.body.request_token,inquiryId,req.user.id]);
     if(replay.rowCount){
       if(replay.rows[0].request_fingerprint!==fingerprint)throw new Problem(409,'This request already saved different task details. Reload before creating another task.');
       return;
     }
     if(!await staff.eligible(client,f.assigned,{financial:f.financial}))throw new Problem(400,'Choose active CRM staff. Financial tasks need an assignee with financial access.');
     const r=await client.query(`INSERT INTO crm_followups(inquiry_id,title,private_note,is_financial,assigned_to,due_date,created_by,request_token,request_fingerprint)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(request_token) DO NOTHING RETURNING id`,
     [inquiryId,f.title,f.note,f.financial,f.assigned,f.date,req.user.id,req.body.request_token,fingerprint]);
     if(r.rowCount)await logAudit(req,'CRM_FOLLOWUP_CREATED','crm_followups',r.rows[0].id,
       {inquiry_id:inquiryId,assigned_to:f.assigned,is_financial:f.financial},client);
     else throw new Problem(409,'This task request was already used. Reload.');
   });
   res.redirect(303,'/admin/crm/'+req.params.id+'/tasks');
 }));
 // Edit or change state. version_number is an optimistic lock, so a stale form gets a 409 instead of
 // overwriting a newer change. The row is locked FOR UPDATE and invisible to staff without financial
 // access.
 // State moves: complete and cancel only apply to an open task; reopen only applies to a completed or
 // cancelled one; repeating the current state is rejected as stale.
 router.post('/crm/:id/tasks/:taskId',canViewCrm,requireCrmEdit,wrap(async(req,res)=>{
   const taskId=staff.id(req.params.taskId),version=staff.id(req.body.version_number);
   if(!taskId||!version)throw new Problem(400,'Reload the task before changing it.');
   const action=req.body.action;if(!['save','complete','reopen','cancel'].includes(action))throw new Problem(400,'Choose a task action.');
   await db.withTransaction(async client=>{
     const inquiryId=await loadInquiry(client,req.params.id);
     const r=await client.query(`SELECT * FROM crm_followups WHERE id=$1 AND inquiry_id=$2
       AND (NOT is_financial OR $3) FOR UPDATE`,[taskId,inquiryId,hasPermission(req.user,'crm:view_financials')]);
     const old=r.rows[0];if(!old)throw new Problem(404,'Follow-up not found.');
     if(old.version_number!==version)throw new Problem(409,'This task changed. Reload before saving.');
     let state=old.state;
     if(action==='save'){
       const f=fields(req.body,req.user);
       if(!await staff.eligible(client,f.assigned,{financial:f.financial}))throw new Problem(400,'Choose active CRM staff. Financial tasks need an assignee with financial access.');
       await client.query(`UPDATE crm_followups SET title=$2,private_note=$3,is_financial=$4,assigned_to=$5,due_date=$6,
         updated_at=NOW(),version_number=version_number+1 WHERE id=$1`,[taskId,f.title,f.note,f.financial,f.assigned,f.date]);
     }else{
       state=action==='complete'?'completed':action==='reopen'?'open':'cancelled';
       if(state===old.state||((state==='completed'||state==='cancelled')&&old.state!=='open'))throw new Problem(409,'That action no longer applies. Reload.');
       await client.query(`UPDATE crm_followups SET state=$2::varchar,completed_by=CASE WHEN $2::varchar='completed' THEN $3::int ELSE NULL END,
         completed_at=CASE WHEN $2::varchar='completed' THEN NOW() ELSE NULL END,updated_at=NOW(),version_number=version_number+1
         WHERE id=$1`,[taskId,state,req.user.id]);
     }
     await logAudit(req,'CRM_FOLLOWUP_'+action.toUpperCase(),'crm_followups',taskId,{inquiry_id:inquiryId,from:old.state,to:state},client);
   });
   res.redirect(303,'/admin/crm/'+req.params.id+'/tasks?state=all');
 }));
 return router;
};
