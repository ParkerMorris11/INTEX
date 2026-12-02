'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const d = require('../src/services/ai/draftReplies');
const initial = {ai_draft_version:0,ai_draft_status:'none',ai_draft_reply:null};
const actor = {id:7,financial:false};
function stored(n) { return {ai_draft_reply:n.text,ai_draft_status:n.state,ai_draft_version:n.version,
  ai_draft_approved_version:n.approvedVersion,ai_draft_approved_by:n.approvedBy,ai_draft_approved_at:n.approvedAt,
  ai_draft_financial:n.financial}; }
test('version-bound reply approval, no-op save, edit invalidation, regeneration and discard', () => {
  const generated = d.transition(initial,'generate','Thank you',0,actor);
  assert.equal(generated.state,'pending_review');
  const approved = d.transition(stored(generated),'approve','Thank you',1,actor);
  assert.equal(approved.approvedVersion,1); assert.equal(approved.approvedBy,7);
  assert.equal(d.transition(stored(approved),'save','Thank you',1,actor),null);
  const edited = d.transition(stored(approved),'save','New wording',1,{...actor,financial:true});
  assert.equal(edited.approvedBy,null); assert.equal(edited.state,'pending_review'); assert.equal(edited.financial,true);
  const regenerated = d.transition(stored(approved),'generate','Thank you',1,actor);
  assert.equal(regenerated.approvedAt,null); assert.equal(regenerated.version,2);
  const discarded = d.transition(stored(approved),'discard',null,1,actor);
  assert.equal(discarded.text,null); assert.equal(discarded.state,'discarded');
});
test('stale saves and approval of unsaved text fail; input and templates are bounded', () => {
  const saved = stored(d.transition(initial,'generate','Saved text',0,actor));
  for (const action of ['save','approve','discard','generate']) assert.throws(() => d.transition(saved,action,'Other',0,actor),{status:409});
  assert.throws(() => d.transition(saved,'approve','Unsaved text',1,actor),{status:409});
  for (const value of ['', 'a'.repeat(8001), null, ['text']]) assert.throws(() => d.body(value),{status:400});
  assert.match(d.fill(null,{contact_name:'Sample Person',inquiry_type:'volunteer_mentor'},'Staff'),/Hi Sample/);
  assert.equal(d.fill('{{first_name}}',{contact_name:'$&'},'Staff'),'$&');
});
test('browser line endings preserve content identity; NUL is rejected',()=>{
  const saved=stored(d.transition(initial,'generate','Hello\n\nThank you',0,actor));
  assert.equal(d.transition(saved,'approve','Hello\r\n\r\nThank you',1,actor).approvedVersion,1);
  assert.equal(d.transition(saved,'save','Hello\r\n\r\nThank you',1,actor),null);
  assert.throws(()=>d.body('Text\u0000'),{status:400});
});
