'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {summary,counts}=require('../src/services/ai/overrideReport');
test('override summary groups, explicit denominator, zero data and bounded interval',async()=>{
  assert.deepEqual(counts(0,0),{denominator:0,numerator:0,rate:null});
  assert.deepEqual(counts(3,1),{denominator:3,numerator:1,rate:33.3});
  const runner={query:async(sql,params)=>{
    assert.deepEqual(params,['2026-01-01','2026-01-31']);assert.match(sql,/SELECT DISTINCT c.id/);
    return {rows:[{origin:'rules',denominator:3,numerator:1},{origin:'provider',denominator:2,numerator:1}]};
  }};
  const result=await summary(runner,'2026-01-01','2026-01-31');
  assert.equal(result.denominator,5);assert.equal(result.numerator,2);assert.equal(result.rate,40);
  assert.equal((await summary({query:async()=>({rows:[]})},'2026-01-01','2026-01-31')).rate,null);
  await assert.rejects(summary(runner,'bad','2026-01-31'),{status:400});
});
