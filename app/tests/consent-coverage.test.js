'use strict';
const h=require('./helpers');
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const photos=require('../src/services/photos');
let worker,publisher,viewer;
const given=new Date(Date.now()-2*86400000).toISOString();
before(async()=>{await h.start();worker=await h.signedIn('coverage-worker',['Field Worker'],{entry:'field'});
 publisher=await h.signedIn('coverage-publisher',['Field Publisher']);viewer=await h.signedIn('coverage-viewer',['Viewer']);});
after(()=>h.stop());
async function entry(type='visit',consent){
 const r=await worker.client.postJson('/api/field/entries',{client_submission_id:h.uuid(),entry_type:type,
  project_id:await h.projectId('food-support'),entry_date:h.today(),notes:'Synthetic consent coverage source',
  latitude:-9.43,longitude:159.95,...(consent?{consent}:{})});
 assert.equal(r.status,201,r.text);return h.trackEntry(r.json().entry.id);
}
function person(extra={}){return{consent_given:true,person_name:'Synthetic adult',is_minor:false,
 permitted_uses:'website_and_donor_reports',consent_given_at:given,people_count:1,all_people_covered:true,...extra};}
async function photo(entryId,raw){
 const checked=photos.validateConsent(raw);assert.ok(checked.value,checked.error);
 const result=await photos.recordPhoto({entryId,photoUuid:h.uuid(),bytes:Buffer.from('synthetic-photo'),size:15,
   contentType:'image/jpeg',width:1,height:1,userId:worker.user.id,consent:checked.value,caption:'Synthetic photo'});
 return result.photo.media_id;
}
async function publish(mediaId){return publisher.client.postForm('/admin/review/photos/'+mediaId+'/publish',{alt_text:'Synthetic image description'});}
async function ready(mediaId){return(await h.db.query('SELECT consent_website_ready(NULL,$1) AS ready',[mediaId])).rows[0].ready;}
async function verify(kind,id,records,count=records.length,extra={}){
 const ci=(await h.db.query('SELECT version_number FROM consent_items WHERE media_id=$1 OR field_entry_id=$2',[kind==='media'?id:null,kind==='stories'?id:null])).rows[0];
 return publisher.client.postForm('/admin/consent/coverage/'+kind+'/'+id+'/verify',{
  version_number:ci?ci.version_number:0,classification:'person',people_count:count,consent_ids:records,
  all_people_covered:'on',...extra,
 });
}
async function record(kind,id,extra={}){
 return publisher.client.postForm('/admin/consent/coverage/'+kind+'/'+id+'/record',{
  event_key:h.uuid(),person_name:'Second synthetic adult',consent_given_at:given,consent_method:'Synthetic verbal attestation',
  consent_confirmed:'on',permitted_uses:'website_and_donor_reports',...extra,
 });
}
test('group coverage, delayed event timing and scoped withdrawal preserve an unrelated photo',async()=>{
 const e=await entry();const group=await photo(e,person({people_count:2}));
 const unrelated=await photo(e,person({person_name:'Unrelated synthetic adult'}));
 await publisher.client.postForm('/admin/review/'+e+'/approve');
 assert.equal(await ready(group),false);await publish(group);
 assert.equal((await h.client().get('/api/public/media/'+group)).status,404);
 assert.equal((await record('media',group)).status,303);
 let records=(await h.db.query('SELECT id,consent_given_at,recorded_at FROM consent_records WHERE media_id=$1 ORDER BY id',[group])).rows;
 assert.equal(records.length,2);assert.equal(records[0].consent_given_at.toISOString(),given);assert.ok(records[0].recorded_at>records[0].consent_given_at);
 assert.equal((await verify('media',group,records.map(r=>r.id),2)).status,303);
 assert.equal(await ready(group),true);await publish(group);await publish(unrelated);
 assert.equal((await h.client().get('/api/public/media/'+group)).status,200);
 assert.equal((await h.client().get('/api/public/media/'+unrelated)).status,200);
 assert.equal((await publisher.client.postForm('/admin/consent/'+records[0].id+'/withdraw')).status,303);
 assert.equal((await h.client().get('/api/public/media/'+group)).status,404);
 assert.equal((await h.client().get('/api/public/media/'+unrelated)).status,200);
 assert.equal(await ready(group),false);await publish(group);
 assert.equal((await h.client().get('/api/public/media/'+group)).status,404);
});
test('pending, legacy unknown, donor-only and internal-only uploads cannot become public',async()=>{
 const e=await entry();await publisher.client.postForm('/admin/review/'+e+'/approve');
 for(const raw of [{pending_consent:true},person({consent_given_at:undefined}),person({permitted_uses:'donor_reports_only'}),person({permitted_uses:'internal_only'})]){
  const media=await photo(e,raw);await publish(media);
  assert.equal((await h.client().get('/api/public/media/'+media)).status,404);
  assert.equal(await ready(media),false);
 }
});
test('minor guardian permission and explicit non-person classifications are enforced',async()=>{
 const e=await entry();await publisher.client.postForm('/admin/review/'+e+'/approve');
 assert.ok(photos.validateConsent(person({is_minor:true,guardian_name:'Synthetic guardian',guardian_relationship:'Parent',guardian_agrees:false})).error);
 assert.ok(photos.validateConsent({pending_consent:true,is_minor:true}).error);
 const child=await photo(e,person({is_minor:true,guardian_name:'Synthetic guardian',guardian_relationship:'Parent',guardian_agrees:true}));
 await publish(child);assert.equal((await h.client().get('/api/public/media/'+child)).status,200);
 const place=await photo(e,{no_people:true,kind:'site'});await publish(place);
 assert.equal((await h.client().get('/api/public/media/'+place)).status,200);
 const receipt=await photo(e,{no_people:true,kind:'receipt'});await publish(receipt);
 assert.equal((await h.client().get('/api/public/media/'+receipt)).status,404);
 assert.equal((await record('media',child,{is_minor:'on',guardian_name:' ',guardian_relationship:'Parent',guardian_permission:'on'})).status,400);
});
test('staff recording validates scopes, dates, CSRF and permissions; history stays private',async()=>{
 const e=await entry();const a=await photo(e,{pending_consent:true}),b=await photo(e,person());
 assert.equal((await record('media',a,{person_name:' '})).status,400);
 assert.equal((await record('media',a,{consent_given_at:'2099-01-01T00:00'})).status,400);
 assert.equal((await record('media',a,{permitted_uses:''})).status,400);
 const otherRecord=(await h.db.query('SELECT id FROM consent_records WHERE media_id=$1',[b])).rows[0].id;
 assert.equal((await verify('media',a,[otherRecord])).status,400);
 const path='/admin/consent/coverage/media/'+a;
 for(const c of [viewer.client,worker.client]){
  assert.equal((await c.get(path)).status,403);assert.equal((await c.postForm(path+'/record')).status,403);
 }
 assert.equal((await h.client().get(path)).status,302);
 assert.equal((await publisher.client.request('POST',path+'/record',{form:{}})).status,403);
 assert.equal((await record('media',a)).status,303);
 const recordId=(await h.db.query('SELECT id FROM consent_records WHERE media_id=$1',[a])).rows[0].id;
 const detail=await publisher.client.get('/admin/consent/records/'+recordId);assert.equal(detail.status,200);
 assert.match(detail.text,/Second synthetic adult|Synthetic verbal attestation/);assert.match(detail.headers.get('cache-control'),/no-store/);
 const current=(await h.db.query('SELECT version_number FROM consent_items WHERE media_id=$1',[a])).rows[0].version_number;
 assert.equal((await verify('media',a,[recordId])).status,303);
 assert.equal((await publisher.client.postForm(path+'/verify',{version_number:current,classification:'person',people_count:1,consent_ids:recordId,all_people_covered:'on'})).status,409);
});
test('a withdrawn story disappears from the public map without removing approved numeric data',async()=>{
 const story=await entry('story',person());
 await publisher.client.postForm('/admin/review/'+story+'/approve');
 assert.equal((await h.db.query('SELECT 1 FROM public_map_pins WHERE entry_id=$1',[story])).rowCount,1);
 const cr=(await h.db.query('SELECT id FROM consent_records WHERE field_entry_id=$1 AND media_id IS NULL',[story])).rows[0];
 await publisher.client.postForm('/admin/consent/'+cr.id+'/withdraw');
 assert.equal((await h.db.query('SELECT 1 FROM public_map_pins WHERE entry_id=$1',[story])).rowCount,0);
 const row=(await h.db.query('SELECT review_status,is_public FROM field_entries WHERE id=$1',[story])).rows[0];
 assert.equal(row.review_status,'approved');assert.equal(row.is_public,false);
});
test('story edits invalidate coverage; an approved story can be explicitly republished after confirmation',async()=>{
 const story=await entry('story',person());await publisher.client.postForm('/admin/review/'+story+'/approve');
 const cr=(await h.db.query('SELECT id FROM consent_records WHERE field_entry_id=$1 AND media_id IS NULL',[story])).rows[0];
 const source=(await h.db.query('SELECT version_number,project_id FROM field_entries WHERE id=$1',[story])).rows[0];
 const changed=await publisher.client.putJson('/api/field/entries/'+story,{entry_type:'story',project_id:source.project_id,
   entry_date:h.today(),notes:'Updated private story about another person',version_number:source.version_number,latitude:-9.43,longitude:159.95});
 assert.equal(changed.status,200,changed.text);
 assert.equal((await h.db.query('SELECT consent_website_ready($1,NULL) AS ready',[story])).rows[0].ready,false);
 assert.equal((await h.db.query('SELECT 1 FROM public_map_pins WHERE entry_id=$1',[story])).rowCount,0);
 assert.equal((await verify('stories',story,[cr.id])).status,303);
 await publisher.client.postForm('/admin/review/'+story+'/approve');
 const version=(await h.db.query('SELECT version_number FROM field_entries WHERE id=$1',[story])).rows[0].version_number;
 assert.equal((await publisher.client.postForm('/admin/review/'+story+'/story-publication',{action:'publish',version_number:version})).status,303);
 assert.equal((await h.db.query('SELECT 1 FROM public_map_pins WHERE entry_id=$1',[story])).rowCount,1);
 const cms=await h.signedIn('coverage-content',['Website & Content Admin']);
 const view=await cms.client.get('/admin/consent/coverage/stories/'+story);assert.equal(view.status,200);
 assert.doesNotMatch(view.text,/Updated private story about another person/);
 assert.equal((await cms.client.postForm('/admin/review/'+story+'/story-publication',{action:'publish',version_number:version})).status,403);
});
test('large groups and old consent records are selectable through paginated coverage',async()=>{
 const e=await entry(),media=await photo(e,{pending_consent:true});
 const rows=await h.db.query(`INSERT INTO consent_records(field_entry_id,media_id,person_name,permitted_uses,recorded_by,consent_given_at,consent_method)
   SELECT $1,$2,'Synthetic group member '||g,'website_and_donor_reports',$3,$4,'Synthetic group event' FROM generate_series(1,105) g RETURNING id`,
  [e,media,publisher.user.id,given]);
 assert.equal((await verify('media',media,rows.rows.map(r=>r.id),105)).status,303);
 assert.equal(await ready(media),true);
 const page=await publisher.client.get('/admin/consent/coverage/media/'+media+'?records_page=2');assert.equal(page.status,200);
 assert.match(page.text,/Next consent records|Previous consent records/);
 const oldest=rows.rows[0].id;
 assert.equal((await verify('media',media,[oldest],1)).status,303);
});
test('concurrent coverage confirmation and withdrawal never resurrect publication or fail withdrawal',async()=>{
 for(let n=0;n<3;n+=1){
  const e=await entry(),media=await photo(e,person());await publisher.client.postForm('/admin/review/'+e+'/approve');await publish(media);
  const cr=(await h.db.query('SELECT id FROM consent_records WHERE media_id=$1',[media])).rows[0];
  const results=await Promise.all([verify('media',media,[cr.id]),publisher.client.postForm('/admin/consent/'+cr.id+'/withdraw')]);
  assert.ok([303,400,409].includes(results[0].status));assert.equal(results[1].status,303);
  assert.equal(await ready(media),false);assert.equal((await h.client().get('/api/public/media/'+media)).status,404);
 }
});
