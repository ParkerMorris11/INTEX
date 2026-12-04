'use strict';
const db=require('../../config/db');
const {id}=require('../../services/crmStaff');
const {logAudit}=require('../../middleware/audit');
const {problem}=require('../../services/ai/draftReplies');
// Lets a staff person mark an inquiry as spam, or clear that mark.
module.exports=function({canViewCrm,requireCrmEdit}) {
  const router=require('express').Router();
  // Saves the spam yes-or-no. The old answer must still match, so two people do not overwrite each other.
  router.post('/crm/:id/spam',canViewCrm,requireCrmEdit,async(req,res,next)=>{
    if(!id(req.params.id))return res.sendStatus(404);
    if(!['true','false'].includes(req.body.previous) || !['true','false'].includes(req.body.spam))return res.sendStatus(400);
    try {
      await db.withTransaction(async client=>{
        const old=(await client.query('SELECT is_spam_suspected,triage_source FROM inquiries WHERE id=$1 FOR UPDATE',[req.params.id])).rows[0];
        if(!old)throw problem(404,'Inquiry not found.');
        if(String(old.is_spam_suspected)!==req.body.previous)throw problem(409,'The spam flag changed. Reload before saving.');
        const spam=req.body.spam==='true';
        if(old.is_spam_suspected===spam)return;
        await client.query("UPDATE inquiries SET is_spam_suspected=$2,triage_source='manual' WHERE id=$1",[req.params.id,spam]);
        await logAudit(req,'TRIAGE_OVERRIDE','inquiries',req.params.id,{field_changed:'is_spam_suspected',
          old_value:old.is_spam_suspected,new_value:spam,suggested_by:old.triage_source},client);
      });
      res.redirect(303,'/admin/crm/'+req.params.id);
    } catch(err){if(err.status)return res.status(err.status).render('admin/message',{
      title:'Spam flag',heading:'Spam flag',message:err.message});next(err);}
  });
  return router;
};
