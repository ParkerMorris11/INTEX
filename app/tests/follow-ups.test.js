'use strict';
const h=require('./helpers');
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const follow=require('../src/services/followUps');
let master,editor,viewer,field,caseId,otherCase,taskId;
before(async()=>{
 await h.start();master=await h.signedIn('task-master',['Master / Super Admin']);
 editor=await h.signedIn('task-editor',['Website & Content Admin']);
 viewer=await h.signedIn('task-viewer',['Viewer']);field=await h.signedIn('task-field',['Field Worker']);
 const email=h.trackContactEmail('tasks-'+h.RUN+'@example.org');
 const c=await h.db.query('INSERT INTO contacts(email,full_name) VALUES ($1,$2) RETURNING id',[email,'Synthetic task contact']);
 const r=await h.db.query(`INSERT INTO inquiries(contact_id,inquiry_type,message,consent_to_contact)
   VALUES ($1,'other','Synthetic task inquiry',TRUE),($1,'other','Synthetic second task inquiry',TRUE) RETURNING id`,[c.rows[0].id]);
 [caseId,otherCase]=r.rows.map(r=>r.id);
});
after(()=>h.stop());
const url=()=>'/admin/crm/'+caseId+'/tasks';
function task(extra={}){return{title:'Synthetic follow-up',private_note:'Internal test context',assigned_to:master.user.id,due_date:'2020-01-01',request_token:h.uuid(),...extra};}
test('tasks persist, duplicate submits do not duplicate, state changes audit without logging a reply',async()=>{
 const fields=task();
 assert.equal((await master.client.postForm(url(),fields)).status,303);
 assert.equal((await master.client.postForm(url(),fields)).status,303);
 assert.equal((await master.client.postForm(url(),{...fields,title:'Different replay'})).status,409);
 const r=await h.db.query('SELECT * FROM crm_followups WHERE inquiry_id=$1',[caseId]);
 assert.equal(r.rowCount,1);taskId=r.rows[0].id;
 const row=r.rows[0];assert.equal(row.private_note,fields.private_note);
 assert.equal((await follow.counts({id:master.user.id,permissions:['crm:view_financials']})).overdue,1);
 assert.match((await master.client.get('/admin')).text,/1 overdue/);
 const path=url()+'/'+taskId;
 assert.equal((await master.client.postForm(path,{action:'complete',version_number:1})).status,303);
 let saved=(await h.db.query('SELECT * FROM crm_followups WHERE id=$1',[taskId])).rows[0];
 assert.equal(saved.state,'completed');assert.equal(saved.completed_by,master.user.id);assert.ok(saved.completed_at);
 assert.equal((await follow.counts({id:master.user.id,permissions:['crm:view_financials']})).open,0);
 assert.equal((await master.client.postForm(path,{action:'cancel',version_number:2})).status,409);
 assert.equal((await master.client.postForm(path,{action:'reopen',version_number:1})).status,409);
 assert.equal((await master.client.postForm(path,{action:'reopen',version_number:2})).status,303);
 assert.equal((await master.client.postForm(path,{...task({assigned_to:editor.user.id}),action:'save',version_number:3})).status,303);
 assert.equal((await follow.counts({id:editor.user.id,permissions:['crm:view_general']})).open,1);
 assert.equal((await master.client.postForm(path,{action:'cancel',version_number:4})).status,303);
 assert.equal((await h.db.query('SELECT last_human_response_at FROM inquiries WHERE id=$1',[caseId])).rows[0].last_human_response_at,null);
 assert.equal(await h.auditCount('CRM_FOLLOWUP_COMPLETE',{targetId:taskId}),1);
});
test('financial titles, private notes, counts and mutations stay hidden from general CRM access',async()=>{
 assert.equal((await master.client.postForm(url(),task({is_financial:'on',assigned_to:editor.user.id}))).status,400);
 const fields=task({title:'Restricted financial follow-up',private_note:'Restricted private task note',is_financial:'on',assigned_to:master.user.id});
 assert.equal((await master.client.postForm(url(),fields)).status,303);
 const row=(await h.db.query('SELECT id FROM crm_followups WHERE request_token=$1',[fields.request_token])).rows[0];
 assert.equal((await master.client.postForm(url()+'/'+row.id,{...fields,action:'save',version_number:1,assigned_to:editor.user.id})).status,400);
 for(const path of ['/admin/follow-ups?scope=all&state=all',url()+'?state=all']){
   const page=await editor.client.get(path);assert.equal(page.status,200);
   assert.doesNotMatch(page.text,/Restricted financial follow-up|Restricted private task note/);
 }
 assert.equal((await follow.counts({id:editor.user.id,permissions:['crm:view_general']})).open,0);
 assert.equal((await editor.client.postForm(url()+'/'+row.id,{action:'complete',version_number:1})).status,404);
 assert.equal((await editor.client.postForm(url(),task({is_financial:'on'}))).status,403);
});
test('invalid dates, owners and cross-record IDs fail; viewer, field, preview and CSRF are enforced',async()=>{
 for(const fields of [task({due_date:'2026-02-30'}),task({assigned_to:field.user.id}),task({assigned_to:viewer.user.id}),task({title:' '}),task({assigned_to:'1bad'})])
   assert.equal((await master.client.postForm(url(),fields)).status,400);
 assert.equal((await master.client.postForm('/admin/crm/'+otherCase+'/tasks/'+taskId,{action:'reopen',version_number:5})).status,404);
 for(const c of [viewer.client,field.client]){
   assert.equal((await c.postForm(url(),task())).status,403);
   assert.equal((await c.postForm(url()+'/'+taskId,{action:'complete',version_number:5})).status,403);
 }
 assert.equal((await field.client.get('/admin/follow-ups')).status,403);
 assert.equal((await h.client().get('/admin/follow-ups')).status,302);
 assert.equal((await master.client.request('POST',url(),{form:task()})).status,403);
 const sid=master.client.sessionId();
 await h.db.query(`UPDATE session SET sess=sess::jsonb||jsonb_build_object('previewRoleId',$2::int) WHERE sid=$1`,[sid,await h.roleId('Website & Content Admin')]);
 assert.equal((await master.client.postForm(url(),task())).status,403);
 await h.db.query(`UPDATE session SET sess=sess::jsonb-'previewRoleId' WHERE sid=$1`,[sid]);
});
test('a task due today in Solomon Islands is open but not overdue',async()=>{
 const user={id:master.user.id,permissions:['crm:view_financials']};
 const before=await follow.counts(user);
 const today=(await h.db.query('SELECT '+follow.TODAY+'::text AS today')).rows[0].today;
 assert.equal((await master.client.postForm(url(),task({due_date:today}))).status,303);
 const after=await follow.counts(user);assert.equal(after.open,before.open+1);assert.equal(after.overdue,before.overdue);
});
