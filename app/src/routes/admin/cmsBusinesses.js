'use strict';

const express = require('express');
const db = require('../../config/db');
const { requirePermission } = require('../../middleware/permissions');
const cmsBusinesses = require('../../services/cmsBusinesses');
const cmsSections = require('../../services/cmsSections');

// Staff pages for business profiles. A draft stays off the public site until someone publishes it.
module.exports = function cmsBusinessesRouter({ flash, notFound }) {
  const router = express.Router();
  // Two levels: cms:edit can create profiles and save drafts; cms:publish is also needed to publish,
  // unpublish and roll back. Either permission opens the list, preview and history pages.
  const canAccessCms = requirePermission('cms:edit', 'cms:publish');

  // Turns the service layer's BusinessError into the right response: 404 page, 409 conflict page, 403
  // page. Other validation errors flash a message and redirect back. Anything unexpected is re-thrown
  // for the global error handler.
  function handleError(req, res, err, fallback = '/admin/businesses') {
    if (err instanceof cmsBusinesses.BusinessError) {
      if (err.status === 404) return notFound(res, err.message);
      if (err.status === 409) {
        return res.status(409).render('admin/message', {
          title: 'Business profile conflict',
          heading: 'Business profile conflict',
          message: err.message,
        });
      }
      if (err.status === 403) {
        return res.status(403).render('admin/message', {
          title: 'Permission required',
          heading: 'Permission required',
          message: err.message,
        });
      }
      flash(req, 'error', err.message);
      return res.redirect(303, fallback);
    }
    throw err;
  }

  // The list of business and project profiles.
  router.get('/businesses', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const [businesses, { rows: pillars }, mediaOptions] = await Promise.all([
        cmsBusinesses.listBusinesses(),
        db.query('SELECT id, slug, name FROM pillars ORDER BY display_order, name'),
        cmsSections.listEligibleMedia(),
      ]);
      res.render('admin/businesses', {
        title: 'Businesses & projects',
        businesses,
        pillars,
        mediaOptions,
      });
    } catch (err) {
      next(err);
    }
  });

  // Saves a new profile as a draft. It is not public yet.
  router.post('/businesses', requirePermission('cms:edit'), async (req, res, next) => {
    try {
      const created = await cmsBusinesses.createBusiness(req, req.body);
      flash(req, 'success', `Created draft profile for ${created.name}. Publish it to make it public.`);
      res.redirect(303, '/admin/businesses');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Preview renders the draft columns, which the public site never reads. no-store so a stale preview
  // isn't cached.
  router.get('/businesses/:id/preview', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const b = await cmsBusinesses.getBusinessForPreview(req.params.id);
      if (!b) return notFound(res, 'That business or project');
      res.render('admin/business-preview', {
        title: `Preview: ${b.name}`,
        business: b,
      });
    } catch (err) {
      next(err);
    }
  });

  // Older saved copies, so staff can put one back.
  router.get('/businesses/:id/history', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const data = await cmsBusinesses.getHistory(req.params.id, req.query.page, 20);
      if (!data) return notFound(res, 'That business or project');
      res.render('admin/business-history', {
        title: `History: ${data.business.name}`,
        business: data.business,
        revisions: data.revisions,
        page: data.page,
        hasMore: data.hasMore,
      });
    } catch (err) {
      next(err);
    }
  });

  // Saves edits on the draft. The live site does not change.
  router.post('/businesses/:id/draft', requirePermission('cms:edit'), async (req, res, next) => {
    try {
      const updated = await cmsBusinesses.saveDraft(req, req.params.id, req.body);
      flash(req, 'success', `Saved draft for ${updated.name}. Live site is unchanged until published.`);
      res.redirect(303, '/admin/businesses');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Puts the draft on the public site.
  router.post('/businesses/:id/publish', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      const updated = await cmsBusinesses.publishBusiness(req, req.params.id, req.body);
      flash(req, 'success', `Published ${updated.published_name}.`);
      res.redirect(303, '/admin/businesses');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Takes the profile off the public site. The draft stays.
  router.post('/businesses/:id/unpublish', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      const updated = await cmsBusinesses.unpublishBusiness(req, req.params.id, req.body);
      flash(req, 'success', `Unpublished ${updated.name}. Draft copy is preserved.`);
      res.redirect(303, '/admin/businesses');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Puts an older saved copy back in place of the current one.
  router.post('/businesses/:id/rollback/:revisionId', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      const updated = await cmsBusinesses.rollbackBusiness(req, req.params.id, req.params.revisionId, req.body);
      flash(req, 'success', `Restored earlier profile for ${updated.name}.`);
      res.redirect(303, '/admin/businesses');
    } catch (err) {
      try { return handleError(req, res, err, `/admin/businesses/${req.params.id}/history`); } catch (e) { return next(e); }
    }
  });

  // Open to either CMS permission, but deleting a profile that is already public needs cms:publish.
  // The route passes canPublish and the service enforces it.
  router.post('/businesses/:id/delete', canAccessCms, async (req, res, next) => {
    try {
      const canPublish = Boolean(res.locals.can && res.locals.can('cms:publish'));
      await cmsBusinesses.deleteBusiness(req, req.params.id, canPublish);
      flash(req, 'success', 'Deleted business/project profile.');
      res.redirect(303, '/admin/businesses');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  return router;
};
