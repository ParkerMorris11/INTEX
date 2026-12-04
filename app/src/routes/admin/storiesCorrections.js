'use strict';

const express = require('express');
const db = require('../../config/db');
const { requirePermission } = require('../../middleware/permissions');
const sc = require('../../services/storiesAndCorrections');
const cmsSections = require('../../services/cmsSections');

// Story drafts, and fixes to numbers that were already approved.
module.exports = function storiesCorrectionsRouter({ flash, notFound }) {
  const router = express.Router();
  const canAccessCms = requirePermission('cms:edit', 'cms:publish');
  // Result corrections can be proposed by field reviewers or CMS editors. Only field:review_all can
  // approve or reject them (routes below).
  const canProposeCorrection = requirePermission('field:review_all', 'cms:edit');

  // Turns the service layer's StoryCorrectionError into a 404 page, a 409 conflict page, or a flash
  // message and redirect. Anything unexpected is re-thrown for the global error handler.
  function handleError(req, res, err, fallback = '/admin/stories') {
    if (err instanceof sc.StoryCorrectionError) {
      if (err.status === 404) return notFound(res, err.message);
      if (err.status === 409) {
        return res.status(409).render('admin/message', {
          title: 'Conflict',
          heading: 'Conflict',
          message: err.message,
        });
      }
      flash(req, 'error', err.message);
      return res.redirect(303, fallback);
    }
    throw err;
  }

  // The list of story drafts.
  router.get('/stories', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const [stories, { rows: pillars }, mediaOptions] = await Promise.all([
        sc.listStories(),
        db.query('SELECT id, name FROM pillars ORDER BY display_order, name'),
        cmsSections.listEligibleMedia(),
      ]);
      res.render('admin/stories', {
        title: 'Stories',
        stories,
        pillars,
        mediaOptions,
      });
    } catch (err) {
      next(err);
    }
  });

  // Saves story edits. The live site does not change yet.
  router.post('/stories/:entryId/draft', requirePermission('cms:edit'), async (req, res, next) => {
    try {
      await sc.saveStoryDraft(req, req.params.entryId, req.body);
      flash(req, 'success', `Saved story draft for entry #${req.params.entryId}. Live site is unchanged.`);
      res.redirect(303, '/admin/stories');
    } catch (err) {
      try { return handleError(req, res, err, '/admin/stories'); } catch (e) { return next(e); }
    }
  });

  // Shows the story the way the public site would.
  router.get('/stories/:entryId/preview', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const story = await sc.getStoryForPreview(req.params.entryId);
      if (!story) return notFound(res, 'That story draft');
      res.render('admin/story-preview', { title: `Preview: ${story.draft_title}`, story });
    } catch (err) {
      next(err);
    }
  });

  // Older saved copies of this story.
  router.get('/stories/:entryId/history', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const data = await sc.getStoryHistory(req.params.entryId, req.query.page, 20);
      if (!data) return notFound(res, 'That story edition');
      res.render('admin/story-history', {
        title: `Story history #${req.params.entryId}`,
        edition: data.edition,
        revisions: data.revisions,
        page: data.page,
        hasMore: data.hasMore,
      });
    } catch (err) {
      next(err);
    }
  });

  // Puts the story on the public site.
  router.post('/stories/:entryId/publish', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      await sc.publishStory(req, req.params.entryId, req.body);
      flash(req, 'success', `Published story #${req.params.entryId}.`);
      res.redirect(303, '/admin/stories');
    } catch (err) {
      try { return handleError(req, res, err, '/admin/stories'); } catch (e) { return next(e); }
    }
  });

  // Takes the story off the public site.
  router.post('/stories/:entryId/unpublish', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      await sc.unpublishStory(req, req.params.entryId, req.body);
      flash(req, 'success', `Unpublished story #${req.params.entryId}.`);
      res.redirect(303, '/admin/stories');
    } catch (err) {
      try { return handleError(req, res, err, '/admin/stories'); } catch (e) { return next(e); }
    }
  });

  // Puts an older story copy back.
  router.post('/stories/:entryId/rollback/:revisionId', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      await sc.rollbackStory(req, req.params.entryId, req.params.revisionId, req.body);
      flash(req, 'success', `Restored earlier version of story #${req.params.entryId}.`);
      res.redirect(303, '/admin/stories');
    } catch (err) {
      try { return handleError(req, res, err, `/admin/stories/${req.params.entryId}/history`); } catch (e) { return next(e); }
    }
  });

  // Result corrections (pending reapproval; prior approved entry stays live)
  router.get('/corrections', canProposeCorrection, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const data = await sc.listCorrections();
      res.render('admin/corrections', {
        title: 'Result corrections',
        approvedEntries: data.approvedEntries,
        corrections: data.corrections,
      });
    } catch (err) {
      next(err);
    }
  });

  // Asks a leader to fix numbers on an approved report. The public numbers stay until they say yes.
  router.post('/review/:entryId/corrections', canProposeCorrection, async (req, res, next) => {
    try {
      await sc.proposeCorrection(req, req.params.entryId, req.body);
      flash(req, 'success', `Submitted result correction for entry #${req.params.entryId} for field-review approval.`);
      res.redirect(303, '/admin/corrections');
    } catch (err) {
      try { return handleError(req, res, err, '/admin/corrections'); } catch (e) { return next(e); }
    }
  });

  // Approving is the step that changes public totals: the service applies the proposed numbers to the
  // approved entry and keeps the old numbers in previous_json.
  router.post('/review/corrections/:correctionId/approve', requirePermission('field:review_all'), async (req, res, next) => {
    try {
      await sc.approveCorrection(req, req.params.correctionId);
      flash(req, 'success', 'Approved result correction. Public totals now reflect the updated entry.');
      res.redirect(303, '/admin/corrections');
    } catch (err) {
      try { return handleError(req, res, err, '/admin/corrections'); } catch (e) { return next(e); }
    }
  });

  // Sends the fix back. The live numbers stay as they were.
  router.post('/review/corrections/:correctionId/reject', requirePermission('field:review_all'), async (req, res, next) => {
    try {
      await sc.rejectCorrection(req, req.params.correctionId, req.body);
      flash(req, 'info', 'Returned result correction. Live approved numbers were not changed.');
      res.redirect(303, '/admin/corrections');
    } catch (err) {
      try { return handleError(req, res, err, '/admin/corrections'); } catch (e) { return next(e); }
    }
  });

  return router;
};
