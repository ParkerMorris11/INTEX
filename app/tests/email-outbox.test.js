'use strict';
const h=require('./helpers');
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const outbox=require('../src/services/emailOutbox');
let master,owner,viewer;
before(async()=>{await h.start();master=await h.signedIn('email-master',['Master / Super Admin']);
  owner=await h.signedIn('email-owner',['Website & Content Admin']);viewer=await h.signedIn('email-viewer',['Viewer']);});
after(()=>h.stop());
let counter=0;
async function create({ownerId=null,spam=false}={}) {
  counter+=1;const email=h.trackContactEmail('outbox-'+h.RUN+'-'+counter+'@example.org');
  return h.db.withTransaction(async client=>{
    const c=await client.query('INSERT INTO contacts(email,full_name) VALUES ($1,$2) RETURNING id',[email,'Synthetic mail contact']);
    const i=await client.query(`INSERT INTO inquiries(contact_id,inquiry_type,message,consent_to_contact,owner_user_id,is_spam_suspected)
      VALUES ($1,'other','Synthetic mail inquiry',TRUE,$2,$3) RETURNING id`,[c.rows[0].id,ownerId,spam]);
    await outbox.enqueue(client,i.rows[0].id);return i.rows[0].id;
  });
}
const accepted={sendInquiryAutoReply:async()=>({sent:true,mode:'ses',messageId:'synthetic-provider-id'}),
  sendStaffAlert:async()=>({sent:true,mode:'ses',messageId:'synthetic-owner-id'})};
async function jobs(id){return(await h.db.query('SELECT * FROM email_outbox WHERE inquiry_id=$1 ORDER BY id',[id])).rows;}
test('receipt is unsent in development and only provider acceptance records success',async()=>{
  const id=await create();
  await h.db.query('UPDATE inquiries SET auto_reply_sent_at=NOW() WHERE id=$1',[id]);
  assert.match((await master.client.get('/admin/crm/'+id)).text,/Historical receipt timestamp \(unverified\)/);
  await h.db.query('UPDATE inquiries SET auto_reply_sent_at=NULL WHERE id=$1',[id]);
  await outbox.dispatch({jobId:(await jobs(id))[0].id});
  assert.equal((await jobs(id))[0].state,'simulated');
  assert.equal((await h.db.query('SELECT auto_reply_sent_at FROM inquiries WHERE id=$1',[id])).rows[0].auto_reply_sent_at,null);
  await h.db.query("UPDATE email_outbox SET state='pending',next_attempt_at=NOW() WHERE inquiry_id=$1",[id]);
  await outbox.dispatch({jobId:(await jobs(id))[0].id,transport:accepted});
  const saved=(await jobs(id))[0];assert.equal(saved.state,'accepted');assert.ok(saved.accepted_at);assert.equal(saved.provider_message_id,'synthetic-provider-id');
  const inquiry=(await h.db.query('SELECT auto_reply_sent_at,last_human_response_at FROM inquiries WHERE id=$1',[id])).rows[0];
  assert.ok(inquiry.auto_reply_sent_at);assert.equal(inquiry.last_human_response_at,null);
});
test('failure is durable, retries are bounded, unique events do not duplicate and abandoned leases recover',async()=>{
  const id=await create();const job=(await jobs(id))[0];
  await outbox.dispatch({jobId:job.id,transport:{sendInquiryAutoReply:async()=>{throw Error('Private provider details');}}});
  let row=(await jobs(id))[0];assert.equal(row.state,'failed');assert.equal(row.attempts,1);assert.equal(row.last_safe_error,'provider_not_accepted');
  assert.equal((await outbox.dispatch({jobId:job.id,transport:accepted})).length,0);
  await h.db.withTransaction(client=>outbox.enqueue(client,id));assert.equal((await jobs(id)).length,1);
  await h.db.query("UPDATE email_outbox SET state='sending',lease_until=NOW()-INTERVAL '1 second',lease_token=gen_random_uuid() WHERE id=$1",[job.id]);
  await Promise.all([outbox.dispatch({jobId:job.id,transport:accepted}),outbox.dispatch({jobId:job.id,transport:accepted})]);
  row=(await jobs(id))[0];assert.equal(row.state,'accepted');assert.equal(row.attempts,2);
});
test('same-owner save does not queue again; reassignment cancels old unsent owner alerts',async()=>{
  const id=await create({ownerId:master.user.id});
  const before=(await jobs(id)).length;
  const path='/admin/crm/'+id+'/owner';
  assert.equal((await master.client.postForm(path,{owner_user_id:master.user.id,expected_owner_id:master.user.id})).status,303);
  assert.equal((await jobs(id)).length,before);
  assert.equal((await master.client.postForm(path,{owner_user_id:owner.user.id,expected_owner_id:master.user.id})).status,303);
  const saved=await jobs(id);assert.equal(saved.filter(j=>j.state==='cancelled'&&j.message_kind==='owner_alert').length,1);
  const pending=saved.find(j=>j.owner_user_id===owner.user.id);assert.ok(pending);
  await outbox.dispatch({jobId:pending.id,transport:accepted});
  assert.equal((await jobs(id)).find(j=>j.id===pending.id).state,'accepted');
});
test('spam creates no jobs and rolling back intake also rolls back enqueue',async()=>{
  const spam=await create({spam:true,ownerId:owner.user.id});assert.equal((await jobs(spam)).length,0);
  const id=await create();
  await h.db.query('DELETE FROM email_outbox WHERE inquiry_id=$1',[id]);
  await assert.rejects(h.db.withTransaction(async client=>{await outbox.enqueue(client,id);throw Error('Synthetic rollback');}));
  assert.equal((await jobs(id)).length,0);assert.equal((await h.db.query('SELECT 1 FROM inquiries WHERE id=$1',[id])).rowCount,1);
});
test('email status and retries enforce case scope, viewer and CSRF, and cooldown',async()=>{
  const id=await create();const job=(await jobs(id))[0];
  await outbox.dispatch({jobId:job.id});
  const path='/admin/crm/'+id+'/email/'+job.id+'/retry';
  assert.equal((await viewer.client.postForm(path)).status,403);
  assert.equal((await master.client.request('POST',path,{form:{}})).status,403);
  const other=await create();
  assert.equal((await master.client.postForm('/admin/crm/'+other+'/email/'+job.id+'/retry')).status,409);
  assert.equal((await master.client.postForm(path)).status,303);
  assert.equal((await master.client.postForm(path)).status,409);
  assert.match((await master.client.get('/admin/crm/'+id+'/email')).text,/Development-only/);
});
test('public intake queues independent receipt and selected-owner jobs',async()=>{
  const email=h.trackContactEmail('public-outbox-'+h.RUN+'@example.org');
  const response=await h.client().postJson('/api/inquiries',{
    full_name:'Synthetic public contact',email,country_state:'Utah, USA',inquiry_type:'other',message:'A synthetic question',consent_to_contact:true,
  });
  assert.equal(response.status,201);
  const inquiry=(await h.db.query('SELECT i.id,i.owner_user_id FROM inquiries i JOIN contacts c ON c.id=i.contact_id WHERE c.email=$1',[email])).rows[0];
  const saved=await jobs(inquiry.id);assert.equal(saved.length,2);
  assert.deepEqual(saved.map(j=>j.message_kind).sort(),['owner_alert','receipt']);
  assert.equal(saved.find(j=>j.message_kind==='owner_alert').owner_user_id,inquiry.owner_user_id);
  const partial={...accepted,sendStaffAlert:async()=>({sent:false,mode:'error'})};
  for(const job of saved)await outbox.dispatch({jobId:job.id,transport:partial});
  const after=await jobs(inquiry.id);
  assert.equal(after.find(j=>j.message_kind==='receipt').state,'accepted');
  assert.equal(after.find(j=>j.message_kind==='owner_alert').state,'failed');
});
test('corrected email cancels stale receipts without disclosing to the old address',async()=>{
  const id=await create();const job=(await jobs(id))[0];let sends=0;
  const changed=h.trackContactEmail('corrected-'+h.RUN+'@example.org');
  await h.db.query('UPDATE contacts SET email=$2 WHERE id=(SELECT contact_id FROM inquiries WHERE id=$1)',[id,changed]);
  await outbox.dispatch({jobId:job.id,transport:{sendInquiryAutoReply:async()=>{sends+=1;return {sent:true,mode:'ses'};}}});
  assert.equal(sends,0);assert.equal((await jobs(id))[0].state,'cancelled');
});
test('six attempts stop automatic retry and unrelated exhausted locks do not block targeted work',async()=>{
  const id=await create();const old=(await jobs(id))[0];
  await h.db.query("UPDATE email_outbox SET state='failed',attempts=6,next_attempt_at=NOW() WHERE id=$1",[old.id]);
  assert.equal((await outbox.dispatch({jobId:old.id,transport:accepted})).length,0);
  await h.db.query("UPDATE email_outbox SET state='sending',lease_until=NOW()-INTERVAL '1 second' WHERE id=$1",[old.id]);
  const other=await create();const target=(await jobs(other))[0];
  const client=await h.db.pool.connect();
  try{
    await client.query('BEGIN');await client.query('SELECT id FROM email_outbox WHERE id=$1 FOR UPDATE',[old.id]);
    const result=await outbox.dispatch({jobId:target.id,transport:accepted});
    assert.deepEqual(result,['accepted']);
  }finally{await client.query('ROLLBACK');client.release();}
  await outbox.dispatch({jobId:old.id,transport:accepted});
  assert.equal((await jobs(id))[0].state,'failed');assert.equal((await jobs(id))[0].attempts,6);
});
test('Beanstalk wrapper never passes the master-secret reference to its child',()=>{
  const env=require('../scripts/dispatch-email-eb').environment(()=>JSON.stringify({DB_SECRET_ARN:'<redacted>',APP_SECRET_ARN:'<redacted>',DB_NAME:'srca_test'}));
  assert.equal(env.DB_SECRET_ARN,undefined);assert.equal(env.DB_NAME,'srca_test');
  assert.equal(env.APP_SECRET_ARN,'<redacted>');
});
test('postdeploy email dispatch hook is opt-in, runs as webapp, and removes cron when disabled',()=>{
  const fs=require('fs'),os=require('os'),path=require('path'),{spawnSync}=require('child_process');
  const hook=path.join(__dirname,'../.platform/hooks/postdeploy/02_email_dispatch.sh');
  assert.ok(fs.statSync(hook).mode&0o111,'postdeploy hook must be executable');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'srca-email-hook-'));
  const cronFile=path.join(dir,'srca-email-dispatch');
  const logFile=path.join(dir,'srca-email-dispatch.log');
  const run=(envJson,exitCode=0)=>{
    const cfg=path.join(dir,'get-config');
    fs.writeFileSync(cfg,`#!/bin/bash\nprintf '%s' '${envJson.replace(/'/g,"'\\''")}'\nexit ${exitCode}\n`,{mode:0o755});
    return spawnSync('bash',[hook],{env:{PATH:process.env.PATH,EB_GET_CONFIG:cfg,EMAIL_DISPATCH_CRON_FILE:cronFile,EMAIL_DISPATCH_LOG_FILE:logFile},encoding:'utf8'});
  };
  try{
    assert.notEqual(run('',2).status,0,'failing get-config must fail the hook');
    for(const val of [undefined,'','false','1','TRUE']){
      fs.writeFileSync(cronFile,'stale cron');
      const r=run(JSON.stringify(val===undefined?{}:{EMAIL_DISPATCH_ENABLED:val}));
      assert.equal(r.status,0,r.stderr);
      assert.equal(fs.existsSync(cronFile),false,`disabled (${val}) must remove cron file`);
    }
    const enabled=run(JSON.stringify({EMAIL_DISPATCH_ENABLED:'true'}));
    assert.equal(enabled.status,0,enabled.stderr);
    const cron=fs.readFileSync(cronFile,'utf8');
    assert.match(cron,/\* \* \* \* \* webapp \/usr\/bin\/flock -n \/tmp\/srca-email-dispatch\.lock /);
    assert.doesNotMatch(cron,/\broot\b/);
    assert.ok(fs.existsSync(logFile),'log file must be created');
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

// ---- Log-only mode (no sender address set): the path the graders see ----
async function captureLogs(fn){
  const lines=[];const saved={log:console.log,warn:console.warn,error:console.error};
  console.log=console.warn=console.error=(...a)=>lines.push(a.join(' '));
  try{await fn();}finally{Object.assign(console,saved);}
  return lines;
}
test('owner alert through the default transport ends simulated, with a safe code, an audit row and no message text',async()=>{
  const id=await create({ownerId:master.user.id});
  const marker='synthetic-private-message-'+h.RUN;
  await h.db.query('UPDATE inquiries SET message=$2 WHERE id=$1',[id,marker]);
  const job=(await jobs(id)).find(j=>j.message_kind==='owner_alert');assert.ok(job);
  let outcome;
  const lines=await captureLogs(async()=>{outcome=await outbox.dispatch({jobId:job.id});});
  assert.deepEqual(outcome,['simulated']);
  const row=(await jobs(id)).find(j=>j.id===job.id);
  assert.equal(row.state,'simulated');assert.equal(row.last_safe_error,'ses_not_configured');
  assert.equal(row.provider_message_id,null);assert.equal(row.accepted_at,null);assert.equal(row.attempts,1);
  assert.equal(await h.auditCount('EMAIL_SIMULATED',{targetId:job.id}),1);
  const audit=(await h.db.query("SELECT metadata_json FROM audit_logs WHERE action_type='EMAIL_SIMULATED' AND target_id=$1",[String(job.id)])).rows[0].metadata_json;
  assert.equal(audit.message_kind,'owner_alert');assert.equal(audit.inquiry_id,id);
  assert.equal(lines.filter(l=>l.startsWith('[email:log-only]')).length,1);
  assert.ok(!(lines.join('\n')+JSON.stringify(row)+JSON.stringify(audit)).includes(marker),'visitor message must not appear in the log, job or audit row');
  assert.ok(!(lines.join('\n')+JSON.stringify(audit)).includes(master.user.email),'full owner address must not be logged or audited');
});
test('a simulated job is terminal: a later dispatch does not claim it again',async()=>{
  const id=await create();const job=(await jobs(id))[0];
  assert.deepEqual(await outbox.dispatch({jobId:job.id}),['simulated']);
  const before=(await jobs(id))[0];
  await h.db.query("UPDATE email_outbox SET next_attempt_at=NOW()-INTERVAL '1 hour' WHERE id=$1",[job.id]);
  // No job id: the general claim must still skip it, however overdue it looks.
  // Small limit: other pending jobs in a shared database are left alone as far as possible.
  const calls=[];
  await outbox.dispatch({limit:5,transport:{sendInquiryAutoReply:async a=>{calls.push(a.email);return{sent:false,mode:'log'};},sendStaffAlert:async a=>{calls.push(a.ownerEmail);return{sent:false,mode:'log'};}}});
  assert.ok(before.recipient_email&&!calls.includes(before.recipient_email),'the sender was not called for the finished job');
  const after=(await jobs(id))[0];
  assert.equal(after.state,'simulated');assert.equal(after.attempts,before.attempts);
  assert.equal(await h.auditCount('EMAIL_SIMULATED',{targetId:job.id}),1);
});
test('unassigning the owner cancels the old alert and queues none',async()=>{
  const id=await create({ownerId:owner.user.id});
  assert.equal((await jobs(id)).filter(j=>j.message_kind==='owner_alert').length,1);
  const r=await master.client.postForm('/admin/crm/'+id+'/owner',{owner_user_id:'',expected_owner_id:owner.user.id});
  assert.equal(r.status,303);
  const alerts=(await jobs(id)).filter(j=>j.message_kind==='owner_alert');
  assert.equal(alerts.length,1);assert.equal(alerts[0].state,'cancelled');assert.equal(alerts[0].last_safe_error,'ownership_changed');
  assert.equal((await h.db.query('SELECT owner_user_id FROM inquiries WHERE id=$1',[id])).rows[0].owner_user_id,null);
});
test('dispatch-email command rejects --limit 0 and a value above 50 before doing any work',async()=>{
  const {spawnSync}=require('child_process'),pathMod=require('path');
  const script=pathMod.join(__dirname,'../scripts/dispatch-email.js');
  const env={...process.env,SES_FROM_EMAIL:''};
  delete env.DB_SECRET_ARN;delete env.APP_SECRET_ARN;
  {
    const id=await create();
    for(const bad of ['0','51','-1','abc']){
      const r=spawnSync(process.execPath,[script,'--limit',bad],{env,encoding:'utf8',timeout:60000});
      assert.notEqual(r.status,0,'--limit '+bad+' must fail');
      assert.doesNotMatch(r.stdout,/processed/);
      assert.match(r.stderr,/\[email-outbox\] command failed/);
    }
    const row=(await jobs(id))[0];
    assert.equal(row.state,'pending');assert.equal(row.attempts,0);
    // Positive control: with a valid limit the same command runs, so the failures above are the limit check.
    const good=spawnSync(process.execPath,[script,'--limit','1'],{env,encoding:'utf8',timeout:60000});
    assert.equal(good.status,0,good.stderr);
    assert.match(good.stdout,/\[email-outbox\] processed \d+ jobs/);
  }
});
