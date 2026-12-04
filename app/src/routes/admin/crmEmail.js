'use strict';
const express = require('express');
const db = require('../../config/db');
const { id } = require('../../services/crmStaff');
const outbox = require('../../services/emailOutbox');
const { logAudit } = require('../../middleware/audit');
// Email status for one inquiry, and a way to try a failed send again.
module.exports = function crmEmail({ canViewCrm,requireCrmEdit }) {
  const router=express.Router();
  // Lists the emails we tried to send for this inquiry.
  router.get('/crm/:id/email',canViewCrm,async(req,res,next)=>{
    if (!id(req.params.id)) return res.sendStatus(404);
    try {
      const found=await db.query('SELECT id FROM inquiries WHERE id=$1',[req.params.id]);
      if (!found.rowCount) return res.sendStatus(404);
      const page=Math.max(1,Math.min(100000,id(req.query.page)||1));
      const r=await db.query(`SELECT id,message_kind,state,attempts,next_attempt_at,last_safe_error,
        accepted_at,created_at FROM email_outbox WHERE inquiry_id=$1 ORDER BY id DESC LIMIT 21 OFFSET $2`,
      [req.params.id,(page-1)*20]);
      res.set('Cache-Control','no-store');
      res.render('admin/crm-email',{title:'Email status',inquiryId:req.params.id,jobs:r.rows.slice(0,20),more:r.rowCount>20,page});
    } catch(err){next(err);}
  });
  // Tries a failed email again. Wait one minute between tries.
  router.post('/crm/:id/email/:jobId/retry',canViewCrm,requireCrmEdit,async(req,res,next)=>{
    if (!id(req.params.id) || !/^[1-9]\d{0,17}$/.test(req.params.jobId)) return res.sendStatus(404);
    try {
      const changed=await db.withTransaction(async client=>{
        await client.query('SELECT id FROM inquiries WHERE id=$1 FOR UPDATE',[req.params.id]);
        const r=await client.query(`UPDATE email_outbox SET state='pending',next_attempt_at=NOW(),last_retry_at=NOW()
          WHERE id=$1 AND inquiry_id=$2 AND state IN ('failed','simulated')
          AND (last_retry_at IS NULL OR last_retry_at<NOW()-INTERVAL '60 seconds') RETURNING id`,
        [req.params.jobId,req.params.id]);
        if (r.rowCount) await logAudit(req,'EMAIL_RETRY_REQUESTED','email_outbox',r.rows[0].id,{inquiry_id:Number(req.params.id)},client);
        return r.rowCount;
      });
      if (!changed) return res.status(409).render('admin/message',{title:'Email changed',heading:'Email changed',
        message:'Only failed or development-only jobs can be retried. Wait one minute between retries and reload.'});
      await outbox.dispatch({limit:1,jobId:req.params.jobId});
      res.redirect(303,'/admin/crm/'+req.params.id+'/email');
    } catch(err){next(err);}
  });
  return router;
};
