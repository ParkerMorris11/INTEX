'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const d=require('../src/services/ai/donorUpdates');
const source=(id,type,date,extra={})=>({id,entry_type:type,entry_date:date,review_status:'approved',is_public:true,
  units_count:2,people_served:5,project_id:1,active_employees:10,version_number:1,approved_at:date,...extra});
test('all contributing IDs reconcile; events and latest-per-project snapshots stay separate',()=>{
  const rows=[source(1,'wash_station','2026-01-03'),source(2,'wash_station','2026-01-04'),
    source(3,'school_fees','2026-01-04',{review_status:'pending'}),source(4,'food_support','2026-01-04',{is_public:false}),
    source(5,'food_support','2026-01-04',{withdrawn:true}),source(6,'business_metrics','2025-11-01'),
    source(7,'business_metrics','2026-01-05',{active_employees:12}),source(8,'business_metrics','2025-12-01',{project_id:2,active_employees:8}),
    source(9,'business_metrics','2026-02-01',{active_employees:100})];
  const metrics=d.facts(rows,'2026-01-01','2026-01-31');
  assert.equal(metrics[0].total,4);assert.deepEqual(metrics[0].sources.map(s=>s.id),[1,2]);
  assert.equal(metrics[1].total,10);assert.equal(metrics[2].total,0);assert.equal(metrics[3].total,0);
  assert.equal(metrics[4].total,20);assert.deepEqual(metrics[4].sources.map(s=>s.id),[7,8]);
  for(const m of metrics)assert.equal(m.total,m.sources.reduce((sum,s)=>sum+s.value,0));
  assert.throws(()=>d.facts([rows[0],rows[0]],'2026-01-01','2026-01-31'),{status:503});
});
test('invalid dates, empty records, oversized ranges, staff-added numbers and corrections',()=>{
  for(const dates of [['2026-02-30','2026-03-01'],['bad','2026-01-01'],['2026-02-01','2026-01-01'],['2024-01-01','2026-01-01']]) assert.throws(()=>d.interval(...dates),{status:400});
  assert.ok(d.facts([],'2026-01-01','2026-01-31').every(m=>m.total===0&&!m.sources.length));
  for(const text of ['We reached 50 people','We reached fifty people','We reached ５０ people'])assert.throws(()=>d.introduction(text),{status:400});
  assert.equal(d.introduction(d.INTRODUCTION),d.INTRODUCTION);
  assert.equal(d.introduction('Thanks\r\nfor supporting us.'),'Thanks\nfor supporting us.');
  assert.throws(()=>d.interval('0000-01-01','0000-01-31'),{status:400});
  assert.equal(d.hash({start:'date',metrics:[{value:2,id:1}]}),d.hash({metrics:[{id:1,value:2}],start:'date'}));
  const original=[source(1,'wash_station','2026-01-03')];
  const baseline=d.hash(d.facts(original,'2026-01-01','2026-01-31'));
  for(const change of [{units_count:4},{review_status:'returned'},{withdrawn:true},{is_public:false},{version_number:2}])
    assert.notEqual(d.hash(d.facts([{...original[0],...change}],'2026-01-01','2026-01-31')),baseline);
});
test('interval limit is 366 days between dates and the message says so',()=>{
  assert.deepEqual(d.interval('2025-01-01','2026-01-02'),{start:'2025-01-01',end:'2026-01-02'});
  assert.throws(()=>d.interval('2025-01-01','2026-01-03'),{status:400,message:/366 days/});
});
