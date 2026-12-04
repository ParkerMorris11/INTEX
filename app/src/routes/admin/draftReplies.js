'use strict';
const routerFactory = require('express').Router;
const db = require('../../config/db');
const drafts = require('../../services/ai/draftReplies');
const model = require('../../services/ai/replyDraftModel');
const { id } = require('../../services/crmStaff');
const { hasPermission } = require('../../middleware/permissions');
const { logAudit } = require('../../middleware/audit');
const SELECT = `SELECT i.id,i.inquiry_type,i.ai_draft_reply,i.ai_draft_status,i.ai_draft_version,
 i.ai_draft_approved_version,i.ai_draft_approved_by,i.ai_draft_approved_at,i.ai_draft_financial,
 c.full_name AS contact_name FROM inquiries i JOIN contacts c ON c.id=i.contact_id WHERE i.id=$1`;
const TEMPLATE = `SELECT body_text FROM email_templates
 WHERE (inquiry_type=$1 AND template_key LIKE 'first_reply_%') OR template_key='first_reply_general'
 ORDER BY (inquiry_type=$1) DESC NULLS LAST,id LIMIT 1`;
// The only inquiry facts a model may see (CL-E06): categories, no contact or message columns.
const FACTS = `SELECT p.slug AS pillar, ARRAY(SELECT s.support_key FROM inquiry_support_types t
 JOIN support_types s ON s.id=t.support_type_id WHERE t.inquiry_id=i.id ORDER BY s.support_key) AS support_types
 FROM inquiries i LEFT JOIN pillars p ON p.id=i.pillar_id WHERE i.id=$1`;
// Where the current text came from: the latest generate or discard event.
const ORIGIN = `SELECT action_type, metadata_json AS meta FROM audit_logs WHERE target_table='inquiries' AND target_id=$1
 AND action_type IN ('AI_DRAFT_REPLY_GENERATED','AI_DRAFT_REPLY_DISCARDED') ORDER BY id DESC LIMIT 1`;
// Stops the page if the inquiry is gone, or if the draft talks about money and this person cannot see money.
function guard(row, req) {
  if (!row) throw drafts.problem(404, 'This inquiry no longer exists.');
  if (row.ai_draft_financial && !hasPermission(req.user, 'crm:view_financials')) {
    throw drafts.problem(403, 'This draft needs financial access.');
  }
}
// Optional AI wording (off by default), only for the "generate_ai" button. It
// runs before the transaction so a slow model never holds the row lock.
// Returns null when AI is off, or when the request would fail anyway (missing
// row, no access, stale form): the transaction then answers exactly as before.
async function askModel(req) {
  if (!(await model.enabled())) return null;
  const row = (await db.query(SELECT,[req.params.id])).rows[0];
  try { guard(row,req); if (drafts.version(req.body.version) !== row.ai_draft_version) return null; }
  catch (err) { return null; }
  const template = (await db.query(TEMPLATE,[row.inquiry_type])).rows[0]?.body_text || drafts.FALLBACK;
  const facts = (await db.query(FACTS,[row.id])).rows[0] || {};
  const ai = await model.suggest({ inquiryId: row.id, userId: req.user.id, template,
    inquiry: { inquiry_type: row.inquiry_type, pillar: facts.pillar, support_types: facts.support_types } });
  return { ...ai, inquiryType: row.inquiry_type };
}
// 'suggestion': the text began as model wording. 'fallback': AI was asked but the template was used.
async function aiNote(row) {
  if (!row.ai_draft_reply) return null;
  const last = (await db.query(ORIGIN,[String(row.id)])).rows[0];
  const meta = (last && last.action_type === 'AI_DRAFT_REPLY_GENERATED' && last.meta) || {};
  if (meta.source === 'model') return 'suggestion';
  return meta.source === 'template' && meta.version === row.ai_draft_version ? 'fallback' : null;
}
// The first-reply draft. A person edits and approves it. It is never sent by itself.
module.exports = function ({ canViewCrm, requireCrmEdit }) {
  const router = routerFactory();
  // Draws the draft page, including whether the computer helped write the words.
  const render = async (res, row, edit, error) => res.render('admin/reply-draft', {
    title: 'First reply draft', draft: row, edit: edit === undefined ? row.ai_draft_reply || '' : edit, error,
    aiOn: await model.enabled(), aiNote: await aiNote(row) });
  // Opens the draft. Nothing is sent.
  router.get('/crm/:id/draft-reply', canViewCrm, requireCrmEdit, async (req,res,next) => {
    if (!id(req.params.id)) return res.sendStatus(404);
    res.set('Cache-Control', 'no-store');
    try {
      const row = (await db.query(SELECT,[req.params.id])).rows[0]; guard(row,req);
      await render(res,row);
    } catch(err) { if (err.status) return res.status(err.status).render('admin/message', {
      title:'Draft unavailable',heading:'Draft unavailable',message:err.message }); next(err); }
  });
  // Saves, approves, or throws away the draft. Two people cannot overwrite each other.
  router.post('/crm/:id/draft-reply', canViewCrm, requireCrmEdit, async (req,res,next) => {
    if (!id(req.params.id)) return res.sendStatus(404);
    res.set('Cache-Control', 'no-store');
    // "generate_ai" is "generate" plus an optional model suggestion; plain "generate" never asks a model.
    const wantsAi = req.body.action === 'generate_ai';
    const action = wantsAi ? 'generate' : req.body.action;
    try {
      const ai = wantsAi ? await askModel(req) : null;
      await db.withTransaction(async client => {
        const row = (await client.query(SELECT+' FOR UPDATE OF i',[req.params.id])).rows[0]; guard(row,req);
        let text = req.body.text;
        let origin = {};
        if (action === 'generate') {
          const templates = await client.query(TEMPLATE,[row.inquiry_type]);
          // Use the model wording only if it passed every check and the inquiry was not re-sorted meanwhile.
          const useAi = Boolean(ai && ai.status === 'completed' && ai.inquiryType === row.inquiry_type);
          text = drafts.fill(useAi ? ai.text : templates.rows[0]?.body_text,row,req.user.name);
          if (ai) origin = useAi ? { source:'model', ai:'completed', model:ai.model }
            : { source:'template', ai: ai.status === 'completed' ? 'unavailable' : ai.status };
        }
        const changed = drafts.transition(row,action,text,req.body.version,
          { id:req.user.id, financial:hasPermission(req.user,'crm:view_financials') });
        if (!changed) return;
        await client.query(`UPDATE inquiries SET ai_draft_reply=$2,ai_draft_status=$3,ai_draft_version=$4,
          ai_draft_approved_version=$5,ai_draft_approved_by=$6,ai_draft_approved_at=$7,ai_draft_financial=$8 WHERE id=$1`,
        [row.id,changed.text,changed.state,changed.version,changed.approvedVersion,changed.approvedBy,changed.approvedAt,changed.financial]);
        const event = {generate:'GENERATED',save:'EDITED',approve:'APPROVED',discard:'DISCARDED'}[action];
        await logAudit(req,'AI_DRAFT_REPLY_'+event,'inquiries',row.id,
          {from:row.ai_draft_status,to:changed.state,version:changed.version,...origin},client);
      });
      res.redirect(303,'/admin/crm/'+req.params.id+'/draft-reply');
    } catch(err) {
      if (!err.status) return next(err);
      if (err.status === 403 || err.status === 404) return res.sendStatus(err.status);
      try {
      const row = (await db.query(SELECT,[req.params.id])).rows[0];
      try { guard(row,req); } catch (e) { return res.sendStatus(e.status); }
      // Keep the submitted version on errors: a second click cannot overwrite the newer text.
      await render(res.status(err.status),{...row,ai_draft_version:req.body.version},req.body.text,err.message);
      } catch (recoveryError) { next(recoveryError); }
    }
  });
  return router;
};
