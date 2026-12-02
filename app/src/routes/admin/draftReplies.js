'use strict';
const routerFactory = require('express').Router;
const db = require('../../config/db');
const drafts = require('../../services/ai/draftReplies');
const { id } = require('../../services/crmStaff');
const { hasPermission } = require('../../middleware/permissions');
const { logAudit } = require('../../middleware/audit');
const SELECT = `SELECT i.id,i.inquiry_type,i.ai_draft_reply,i.ai_draft_status,i.ai_draft_version,
 i.ai_draft_approved_version,i.ai_draft_approved_by,i.ai_draft_approved_at,i.ai_draft_financial,
 c.full_name AS contact_name FROM inquiries i JOIN contacts c ON c.id=i.contact_id WHERE i.id=$1`;
function guard(row, req) {
  if (!row) throw drafts.problem(404, 'This inquiry no longer exists.');
  if (row.ai_draft_financial && !hasPermission(req.user, 'crm:view_financials')) {
    throw drafts.problem(403, 'This draft needs financial access.');
  }
}
module.exports = function ({ canViewCrm, requireCrmEdit }) {
  const router = routerFactory();
  const render = (res, row, edit, error) => res.render('admin/reply-draft', {
    title: 'First reply draft', draft: row, edit: edit === undefined ? row.ai_draft_reply || '' : edit, error });
  router.get('/crm/:id/draft-reply', canViewCrm, requireCrmEdit, async (req,res,next) => {
    if (!id(req.params.id)) return res.sendStatus(404);
    res.set('Cache-Control', 'no-store');
    try {
      const row = (await db.query(SELECT,[req.params.id])).rows[0]; guard(row,req);
      render(res,row);
    } catch(err) { if (err.status) return res.status(err.status).render('admin/message', {
      title:'Draft unavailable',heading:'Draft unavailable',message:err.message }); next(err); }
  });
  router.post('/crm/:id/draft-reply', canViewCrm, requireCrmEdit, async (req,res,next) => {
    if (!id(req.params.id)) return res.sendStatus(404);
    res.set('Cache-Control', 'no-store');
    try {
      await db.withTransaction(async client => {
        const row = (await client.query(SELECT+' FOR UPDATE OF i',[req.params.id])).rows[0]; guard(row,req);
        let text = req.body.text;
        if (req.body.action === 'generate') {
          const templates = await client.query(`SELECT body_text FROM email_templates
            WHERE (inquiry_type=$1 AND template_key LIKE 'first_reply_%') OR template_key='first_reply_general'
            ORDER BY (inquiry_type=$1) DESC NULLS LAST,id LIMIT 1`,[row.inquiry_type]);
          text = drafts.fill(templates.rows[0]?.body_text,row,req.user.name);
        }
        const changed = drafts.transition(row,req.body.action,text,req.body.version,
          { id:req.user.id, financial:hasPermission(req.user,'crm:view_financials') });
        if (!changed) return;
        await client.query(`UPDATE inquiries SET ai_draft_reply=$2,ai_draft_status=$3,ai_draft_version=$4,
          ai_draft_approved_version=$5,ai_draft_approved_by=$6,ai_draft_approved_at=$7,ai_draft_financial=$8 WHERE id=$1`,
        [row.id,changed.text,changed.state,changed.version,changed.approvedVersion,changed.approvedBy,changed.approvedAt,changed.financial]);
        const event = {generate:'GENERATED',save:'EDITED',approve:'APPROVED',discard:'DISCARDED'}[req.body.action];
        await logAudit(req,'AI_DRAFT_REPLY_'+event,'inquiries',row.id,
          {from:row.ai_draft_status,to:changed.state,version:changed.version},client);
      });
      res.redirect(303,'/admin/crm/'+req.params.id+'/draft-reply');
    } catch(err) {
      if (!err.status) return next(err);
      if (err.status === 403 || err.status === 404) return res.sendStatus(err.status);
      try {
      const row = (await db.query(SELECT,[req.params.id])).rows[0];
      try { guard(row,req); } catch (e) { return res.sendStatus(e.status); }
      // Keep the submitted version on errors: a second click cannot overwrite the newer text.
      render(res.status(err.status),{...row,ai_draft_version:req.body.version},req.body.text,err.message);
      } catch (recoveryError) { next(recoveryError); }
    }
  });
  return router;
};
