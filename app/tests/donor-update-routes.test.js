'use strict';
const h=require('./helpers');
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const donor=require('../src/services/ai/donorUpdates');
let master,viewer,pillar,approvedId,pendingId;
before(async()=>{
  await h.start();master=await h.signedIn('donor-master',['Master / Super Admin']);viewer=await h.signedIn('donor-viewer',['Viewer']);
  pillar=(await h.db.query('SELECT id FROM pillars ORDER BY id LIMIT 1')).rows[0].id;
  async function entry(approved) {
    const r=await h.db.query(`INSERT INTO field_entries (client_submission_id,pillar_id,entry_type,entry_date,
      units_count,people_served,recorded_by,review_status,approved_at,approved_by,is_public)
      VALUES ($1,$2,'wash_station','2090-01-03',2,8,$3,$4,$5,$6,$7) RETURNING id`,
    [h.uuid(),pillar,master.user.id,approved?'approved':'pending',approved?new Date():null,approved?master.user.id:null,approved]);
    return h.trackEntry(r.rows[0].id);
  }
  approvedId=await entry(true);pendingId=await entry(false);
  h.onCleanup(()=>h.db.query('DELETE FROM donor_update_drafts WHERE created_by=$1',[master.user.id]));
});
after(()=>h.stop());
test('donor HTTP workflow reconciles sources, navigates source links, invalidates approval on correction and withdrawal',async()=>{
  const form={start:'2090-01-01',end:'2090-01-31',pillar_id:String(pillar)};
  const generated=await master.client.postForm('/admin/donor-updates/generate',form);assert.equal(generated.status,303);
  const path=generated.location;
  const report=async()=>(await h.db.query('SELECT * FROM donor_update_drafts WHERE id=$1',[path.split('/').pop()])).rows[0];
  let r=await report();assert.equal(r.source_snapshot.metrics[0].total,2);
  assert.deepEqual(r.source_snapshot.metrics[0].sources.map(s=>s.id),[approvedId]);
  const page=await master.client.get(path);assert.match(page.text,new RegExp(`/admin/donor-updates/source/${approvedId}`));
  assert.equal((await master.client.get(`/admin/donor-updates/source/${approvedId}`)).status,200);
  assert.equal((await master.client.get(`/admin/donor-updates/source/${pendingId}`)).status,404);
  const approve=()=>master.client.postForm(path,{action:'approve',version:r.version_number,introduction:r.introduction,reviewed:'on'});
  assert.equal((await approve()).status,303);r=await report();assert.equal(r.approved_version,1);assert.equal(r.approved_snapshot.sourceHash,r.source_hash);
  assert.equal((await master.client.postForm(path,{action:'use',version:1,introduction:r.introduction})).status,200,'stored JSONB approval survives object key reordering');
  await h.db.query('UPDATE field_entries SET units_count=4,version_number=version_number+1 WHERE id=$1',[approvedId]);
  assert.equal((await master.client.postForm(path,{action:'use',version:1,introduction:r.introduction})).status,409);
  assert.match((await master.client.get(path)).text,/Prior approval is invalid/);
  assert.ok(!(await master.client.get(path)).text.includes(`/admin/donor-updates/source/${approvedId}`),'stale source figures and links are suppressed');
  assert.equal((await master.client.postForm(path,{action:'regenerate',version:1})).status,303);r=await report();assert.equal(r.approved_by,null);assert.equal(r.source_snapshot.metrics[0].total,4);
  assert.equal((await approve()).status,303);
  await h.db.query(`INSERT INTO consent_records (field_entry_id,person_name,recorded_by,recorded_at,withdrawn_at)
    VALUES ($1,'TEST Synthetic',$2,NOW()-INTERVAL '1 minute',NOW())`,[approvedId,master.user.id]);
  assert.equal((await master.client.postForm(path,{action:'use',version:r.version_number,introduction:r.introduction})).status,409);
  assert.equal((await master.client.postForm(path,{action:'save',version:1,introduction:'Stale wording'})).status,409);
  assert.equal((await master.client.postForm(path,{action:'save',version:r.version_number,introduction:'We reached 999 people'})).status,400);
  assert.equal((await viewer.client.get(path)).status,403);
  assert.equal((await viewer.client.postForm(path,{action:'approve',version:2,introduction:donor.INTRODUCTION,reviewed:'on'})).status,403);
  assert.equal((await master.client.request('POST',path,{form:{action:'regenerate',version:2}})).status,403);
  assert.equal((await master.client.postForm('/admin/donor-updates/generate',{...form,start:'2090-02-30'})).status,400);
});
