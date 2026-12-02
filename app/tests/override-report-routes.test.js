'use strict';
const h=require('./helpers');
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {summary}=require('../src/services/ai/overrideReport');
let master,viewer,id;
before(async()=>{
  await h.start();master=await h.signedIn('override-master',['Master / Super Admin']);viewer=await h.signedIn('override-viewer',['Viewer']);
  const email=h.trackContactEmail(`override-${h.RUN}@example.org`);
  const contact=(await h.db.query('INSERT INTO contacts (email,full_name) VALUES ($1,$2) RETURNING id',[email,'TEST Override'])).rows[0];
  id=(await h.db.query(`INSERT INTO inquiries (contact_id,inquiry_type,message,consent_to_contact,triaged_at,triage_source)
    VALUES ($1,'other','TEST',TRUE,'2091-01-02','rules') RETURNING id`,[contact.id])).rows[0].id;
});
after(()=>h.stop());
test('real SQL counts repeated overrides once, ignores no-ops, deleted inquiries and manual-only untriaged rows',async()=>{
  for(const change of [{field_changed:'inquiry_type',old_value:'other',new_value:'donor'},
    {field_changed:'pillar_id',old_value:null,new_value:1},{field_changed:'owner_user_id',old_value:1,new_value:2},
    {field_changed:'is_spam_suspected',old_value:false,new_value:false}]) {
    await h.db.query(`INSERT INTO audit_logs (actor_user_id,action_type,target_table,target_id,metadata_json,created_at)
      VALUES ($1,'TRIAGE_OVERRIDE','inquiries',$2,$3,'2091-01-03')`,[master.user.id,String(id),change]);
  }
  const extra=await h.db.query(`INSERT INTO inquiries (contact_id,inquiry_type,message,consent_to_contact,triaged_at,triage_source)
    SELECT contact_id,'other','TEST',TRUE,'2091-01-02','rules' FROM inquiries WHERE id=$1 RETURNING id`,[id]);
  await h.db.query(`INSERT INTO inquiries (contact_id,inquiry_type,message,consent_to_contact,triaged_at,triage_source,ai_triage_status,ai_triage_json)
    SELECT contact_id,'other','TEST',TRUE,'2091-01-02','rules','completed','{}'::jsonb FROM inquiries WHERE id=$1`,[id]);
  await h.db.query(`INSERT INTO inquiries (contact_id,inquiry_type,message,consent_to_contact,triage_source)
    SELECT contact_id,'other','TEST',TRUE,'manual' FROM inquiries WHERE id=$1`,[id]);
  for(const target of [extra.rows[0].id,2147483647]) await h.db.query(`INSERT INTO audit_logs
    (actor_user_id,action_type,target_table,target_id,metadata_json,created_at)
    VALUES ($1,'TRIAGE_OVERRIDE','inquiries',$2,$3,'2091-01-03')`,[master.user.id,String(target),
      {field_changed:'is_spam_suspected',old_value:false,new_value:target===2147483647}]);
  const result=await summary(h.db,'2091-01-01','2091-01-31');
  assert.equal(result.denominator,3);assert.equal(result.numerator,1);assert.equal(result.rate,33.3);
  assert.equal(result.groups.rules.denominator,2);assert.equal(result.groups.provider.denominator,1);
  assert.equal((await summary(h.db,'2092-01-01','2092-01-31')).rate,null);
});
test('sorting and spam are permission gated, stale safe and no-op aware',async()=>{
  const path=`/admin/crm/${id}/triage`;const before=await h.auditCount('TRIAGE_OVERRIDE',{targetId:id});
  const fields={inquiry_type:'other',pillar_id:'',previous_type:'other',previous_pillar:''};
  assert.equal((await master.client.postForm(path,fields)).status,303);
  assert.equal(await h.auditCount('TRIAGE_OVERRIDE',{targetId:id}),before);
  assert.equal((await master.client.postForm(path,{...fields,inquiry_type:'donor'})).status,303);
  assert.equal((await master.client.postForm(path,{...fields,inquiry_type:'other'})).status,409);
  assert.equal((await master.client.postForm(path,{...fields,inquiry_type:'invalid'})).status,400);
  assert.equal((await master.client.postForm(path,{...fields,pillar_id:'1junk'})).status,400);
  assert.equal((await master.client.postForm(`/admin/crm/${id}/spam`,{previous:'false',spam:'true'})).status,303);
  const spamBefore=await h.auditCount('TRIAGE_OVERRIDE',{targetId:id});
  assert.equal((await master.client.postForm(`/admin/crm/${id}/spam`,{previous:'true',spam:'true'})).status,303);
  assert.equal(await h.auditCount('TRIAGE_OVERRIDE',{targetId:id}),spamBefore);
  assert.equal((await master.client.postForm(`/admin/crm/${id}/spam`,{previous:'false',spam:'false'})).status,409);
  assert.equal((await viewer.client.postForm(`/admin/crm/${id}/spam`,{previous:'true',spam:'false'})).status,403);
  assert.equal((await viewer.client.get('/admin/settings/ai')).status,403);
  for(const url of ['/admin/settings/ai?end[x]=bad','/admin/settings/ai?end=0000-01-01','/admin/settings/ai?start='])
    assert.equal((await master.client.get(url)).status,400);
});
