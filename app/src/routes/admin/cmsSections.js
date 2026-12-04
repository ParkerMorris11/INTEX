'use strict';

const express = require('express');
const db = require('../../config/db');
const { requirePermission } = require('../../middleware/permissions');
const cmsSections = require('../../services/cmsSections');

// Staff pages for the words and pictures on the public site. A draft is not live until someone publishes it.
module.exports = function cmsSectionsRouter({ flash, notFound }) {
  const router = express.Router();
  const canAccessCms = requirePermission('cms:edit', 'cms:publish');

  // Turns a known problem into a page the staff person can read.
  function handleError(req, res, err, fallbackRedirect = '/admin/site') {
    if (err instanceof cmsSections.CmsError) {
      if (err.status === 404) return notFound(res, err.message);
      if (err.status === 409) {
        return res.status(409).render('admin/message', {
          title: 'Section changed',
          heading: 'Section changed',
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
      return res.redirect(303, fallbackRedirect);
    }
    throw err;
  }

  // The list of page sections, with a simple filter.
  router.get('/site', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const [allSections, slots, mediaOptions] = await Promise.all([
        cmsSections.listSections(),
        cmsSections.availableSlots(),
        cmsSections.listEligibleMedia(),
      ]);
      const pages = Array.from(new Set(allSections.map((s) => s.page_slug)));
      const filterPage = typeof req.query.page === 'string' && pages.includes(req.query.page) ? req.query.page : '';
      const filterState = ['draft', 'published'].includes(req.query.state) ? req.query.state : '';
      const filterQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80).toLowerCase() : '';
      const sections = allSections.filter((s) => {
        if (filterPage && s.page_slug !== filterPage) return false;
        if (filterState === 'draft' && !s.has_unpublished_changes) return false;
        if (filterState === 'published' && !s.published_at) return false;
        if (filterQ) {
          const hay = `${s.page_slug} ${s.section_key} ${s.draft_title || ''} ${s.published_title || ''}`.toLowerCase();
          if (!hay.includes(filterQ)) return false;
        }
        return true;
      });
      const { rows: history } = await db.query(
        `SELECT * FROM (
           SELECT r.id, r.section_id, r.revision_kind, r.revision_note, r.section_version,
                  r.created_at, u.full_name AS saved_by_name,
                  ROW_NUMBER() OVER (PARTITION BY r.section_id ORDER BY r.created_at DESC, r.id DESC) AS rn
             FROM cms_revisions r
             LEFT JOIN users u ON u.id = r.saved_by
            WHERE r.revision_kind IN ('publish', 'rollback')
         ) x WHERE rn <= 5`
      );
      const historyBySection = {};
      history.forEach((h) => {
        (historyBySection[h.section_id] = historyBySection[h.section_id] || []).push(h);
      });
      res.render('admin/site', {
        title: 'Site editor',
        sections,
        pages,
        filters: { page: filterPage, state: filterState, q: filterQ },
        availableSlots: slots,
        mediaOptions,
        historyBySection,
      });
    } catch (err) {
      next(err);
    }
  });

  // Adds a new section as a draft.
  router.post('/site/sections', requirePermission('cms:edit'), async (req, res, next) => {
    try {
      const created = await cmsSections.createSection(req, req.body);
      flash(req, 'success', `Created draft section ${created.page_slug} / ${created.section_key}.`);
      res.redirect(303, '/admin/site');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Shows the draft the way a visitor would see it.
  router.get('/site/:key/preview', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const section = await cmsSections.getSectionForPreview(req.params.key);
      if (!section) return notFound(res, 'That page section');
      const ctaUrl = cmsSections.safeCtaUrl(section.draft_cta_url);
      res.render('admin/site-preview', {
        title: `Preview: ${section.page_slug} / ${section.section_key}`,
        section,
        preview: {
          title: section.draft_title,
          body_text: section.draft_body,
          cta_label: ctaUrl ? section.draft_cta_label : null,
          cta_url: section.draft_cta_label && ctaUrl ? ctaUrl : null,
          media_id: section.draft_media_alt !== null || section.draft_media_id ? section.draft_media_id : null,
          media_alt: section.draft_media_alt || '',
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Older saved copies of this section.
  router.get('/site/:key/history', canAccessCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const data = await cmsSections.getSectionHistory(req.params.key, req.query.page, 20);
      if (!data) return notFound(res, 'That page section');
      res.render('admin/site-history', {
        title: `History: ${data.section.page_slug} / ${data.section.section_key}`,
        section: data.section,
        revisions: data.revisions,
        page: data.page,
        hasMore: data.hasMore,
      });
    } catch (err) {
      next(err);
    }
  });

  // Saves the draft. Visitors still see the published copy.
  router.post('/site/:key/draft', requirePermission('cms:edit'), async (req, res, next) => {
    try {
      const updated = await cmsSections.saveDraft(req, req.params.key, req.body);
      flash(req, 'success', `Draft saved for ${updated.page_slug} / ${updated.section_key}. It is not live until someone publishes it.`);
      res.redirect(303, '/admin/site');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Moves the draft up or down. Publish to make the new order live.
  router.post('/site/:key/move', requirePermission('cms:edit'), async (req, res, next) => {
    try {
      const { section, moved } = await cmsSections.moveDraftOrder(req, req.params.key, req.body && req.body.direction, req.body);
      flash(req, moved ? 'success' : 'info', moved
        ? `Updated draft order for ${section.page_slug} / ${section.section_key}. Publish to make it live.`
        : 'That section is already at the edge of its page.');
      res.redirect(303, '/admin/site');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Makes the draft the live copy.
  router.post('/site/:key/publish', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      const { section, noop } = await cmsSections.publishSection(req, req.params.key, req.body);
      flash(req, noop ? 'info' : 'success', noop
        ? 'There are no draft changes to publish.'
        : `${section.page_slug} / ${section.section_key} is now live.`);
      res.redirect(303, '/admin/site');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Takes the section off the live site. The draft stays.
  router.post('/site/:key/unpublish', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      const { section, noop } = await cmsSections.unpublishSection(req, req.params.key, req.body);
      flash(req, noop ? 'info' : 'success', noop
        ? 'That section was not live.'
        : `${section.page_slug} / ${section.section_key} was unpublished. Its draft is still saved.`);
      res.redirect(303, '/admin/site');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Hides the section from the editor list.
  router.post('/site/:key/archive', canAccessCms, async (req, res, next) => {
    try {
      const canPublish = Boolean(res.locals.can && res.locals.can('cms:publish'));
      const archived = await cmsSections.archiveSection(req, req.params.key, req.body, canPublish);
      flash(req, 'success', `Archived ${archived.page_slug} / ${archived.section_key}.`);
      res.redirect(303, '/admin/site');
    } catch (err) {
      try { return handleError(req, res, err); } catch (e) { return next(e); }
    }
  });

  // Puts an older saved copy back.
  router.post('/site/:key/rollback/:revisionId', requirePermission('cms:publish'), async (req, res, next) => {
    try {
      const updated = await cmsSections.rollbackSection(req, req.params.key, req.params.revisionId, req.body);
      flash(req, 'success', `Restored an earlier version of ${updated.page_slug} / ${updated.section_key}.`);
      res.redirect(303, '/admin/site');
    } catch (err) {
      try { return handleError(req, res, err, `/admin/site/${req.params.key}/history`); } catch (e) { return next(e); }
    }
  });

  return router;
};
