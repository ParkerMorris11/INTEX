'use strict';

/**
 * crudTables.js — Purpose-built, allowlisted admin CRUD & inspection workflows
 * for team_and_partners, pillars, support_types, currency_rates,
 * email_templates, university_challenges, university_applications, and
 * governance inspection (sessions/trusted_devices/audit_logs/ai_call_logs/conflicts).
 */

const express = require('express');
const multer = require('multer');
const db = require('../../config/db');
const { requirePermission, hasPermission } = require('../../middleware/permissions');
const { logAudit } = require('../../middleware/audit');

const MAX_ADMIN_PHOTO_BYTES = 250 * 1024; // 250 KB web cap (RBAC spec §3.2)
const uploadTeamPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ADMIN_PHOTO_BYTES },
}).single('photo');

// Identifies the image type from its first bytes (magic numbers) instead of trusting the browser-
// supplied filename or Content-Type, so a renamed non-image can't be stored as a photo.
function sniffImageMime(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

// Turns a link id into a whole number. Anything else becomes nothing.
function toId(raw) {
  const n = Number.parseInt(String(raw || ''), 10);
  return Number.isInteger(n) && n > 0 && String(n) === String(raw).trim() ? n : null;
}

// Only http(s) links are accepted for stored URLs, which blocks javascript: and data: links. Returns
// undefined when invalid and null when empty.
function safeHttpUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  return /^https?:\/\/[^\s]+$/i.test(s) ? s.slice(0, 255) : undefined;
}

// Staff pages for team, shared lists, email wording, university board, and sign-in safety.
module.exports = function crudTablesRouter({ flash, notFound, canViewCrm, requireCrmEdit }) {
  const router = express.Router();
  const canCms = requirePermission('cms:edit', 'cms:publish');

  // -------------------------------------------------------------------------
  // 1. team_and_partners (/admin/team)
  // -------------------------------------------------------------------------
  router.get('/team', canCms, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const [{ rows: members }, { rows: mediaOptions }, { rows: standaloneMedia }] = await Promise.all([
        db.query(
          `SELECT tp.*, pm.alt_text AS media_alt
             FROM team_and_partners tp
             LEFT JOIN publishable_media pm ON pm.id = tp.media_id
            ORDER BY tp.entity_type, tp.display_order, tp.id`
        ),
        db.query(
          `SELECT pm.id, COALESCE(NULLIF(BTRIM(pm.alt_text), ''), 'Image #' || pm.id) AS label
             FROM publishable_media pm ORDER BY pm.id DESC LIMIT 100`
        ),
        db.query(
          `SELECT m.id, m.alt_text, m.requires_consent, m.is_public,
                  consent_website_ready(NULL, m.id) AS consent_ready
             FROM media_assets m
            WHERE m.is_public = FALSE
              AND NOT EXISTS (SELECT 1 FROM field_entry_photos fep WHERE fep.media_id = m.id)
              AND m.mime_type LIKE 'image/%'
            ORDER BY m.id DESC LIMIT 50`
        ),
      ]);
      res.render('admin/team', { title: 'Team & partners', members, mediaOptions, standaloneMedia });
    } catch (err) {
      next(err);
    }
  });

  // Saves a team photo. A picture of a person stays private until permission is recorded. A logo can be public if a publisher uploaded it.
  router.post('/team/upload-photo', requirePermission('cms:edit'), (req, res, next) => {
    uploadTeamPhoto(req, res, async (uploadErr) => {
      if (uploadErr) {
        flash(req, 'error', uploadErr.code === 'LIMIT_FILE_SIZE'
          ? 'Photo must be 250 KB or smaller. Resize/compress it first.'
          : 'Could not read uploaded photo.');
        return res.redirect(303, '/admin/team');
      }
      try {
        const b = req.body || {};
        const altText = String(b.alt_text || '').trim().slice(0, 300);
        const isOrgLogo = b.is_org_logo === 'on' || b.is_org_logo === 'true';
        if (!req.file || !req.file.buffer || !altText) {
          flash(req, 'error', 'Choose an image file (250 KB max) and enter descriptive alt text.');
          return res.redirect(303, '/admin/team');
        }
        const mime = sniffImageMime(req.file.buffer);
        if (!mime) {
          flash(req, 'error', 'Only JPEG, PNG, or WebP images are allowed.');
          return res.redirect(303, '/admin/team');
        }
        const canPublish = hasPermission(req.user, 'cms:publish');
        // Non-person logos can become selectable immediately if uploaded by a publisher;
        // photos of people always start private until consent coverage is confirmed.
        const requiresConsent = !isOrgLogo;
        const isPublic = Boolean(isOrgLogo && canPublish);
        const { rows: [media] } = await db.query(
          `INSERT INTO media_assets
             (storage_kind, file_bytes, alt_text, file_size_bytes, mime_type, requires_consent, uploaded_by, is_public)
           VALUES ('db', $1, $2, $3, $4, $5, $6, $7)
           RETURNING id`,
          [req.file.buffer, altText, req.file.buffer.length, mime, requiresConsent, req.user.id, isPublic]
        );
        await logAudit(req, 'TEAM_PHOTO_UPLOADED', 'media_assets', media.id, {
          mime_type: mime,
          bytes: req.file.buffer.length,
          requires_consent: requiresConsent,
          is_public: isPublic,
        });
        if (requiresConsent) {
          flash(req, 'success', `Photo #${media.id} uploaded. Record consent coverage before selecting it on the public site.`);
          return res.redirect(303, `/admin/consent/coverage/media/${media.id}`);
        }
        flash(req, 'success', isPublic
          ? `Logo/image #${media.id} uploaded and ready to select below.`
          : `Logo/image #${media.id} uploaded (a publisher must make it public before it appears in the dropdown).`);
        return res.redirect(303, '/admin/team');
      } catch (err) {
        next(err);
      }
    });
  });

  // Private preview for standalone/consent media (never cached).
  router.get('/media/:mediaId/file', requirePermission('cms:edit', 'consent:manage', 'field:review_all'), async (req, res) => {
    const id = toId(req.params.mediaId);
    res.set('Cache-Control', 'no-store, max-age=0');
    if (!id) return res.status(404).end();
    try {
      const { rows } = await db.query(
        `SELECT storage_kind, file_bytes, mime_type
           FROM media_assets
          WHERE id = $1 AND mime_type LIKE 'image/%'`,
        [id]
      );
      const media = rows[0];
      if (!media || media.storage_kind !== 'db' || !media.file_bytes) return res.status(404).end();
      res.type(media.mime_type);
      res.set('X-Content-Type-Options', 'nosniff');
      return res.send(media.file_bytes);
    } catch (err) {
      return res.status(404).end();
    }
  });

  // Publish standalone media (team headshots after consent verification, or org logos).
  router.post('/media/:mediaId/publish', requirePermission('cms:publish'), async (req, res, next) => {
    const id = toId(req.params.mediaId);
    if (!id) return notFound(res, 'That image');
    const redirectTo = String(req.body.return_to || '').startsWith('/admin/consent/')
      ? `/admin/consent/coverage/media/${id}`
      : '/admin/team';
    try {
      const outcome = await db.withTransaction(async (client) => {
        const { rows } = await client.query(
          `SELECT m.id, m.mime_type, m.alt_text,
                  EXISTS (SELECT 1 FROM field_entry_photos fep WHERE fep.media_id = m.id) AS is_field_photo
             FROM media_assets m
            WHERE m.id = $1
            FOR UPDATE OF m`,
          [id]
        );
        const media = rows[0];
        if (!media) return { status: 'missing' };
        // Field-entry photos are published through the Review Queue, so they are refused here.
        if (media.is_field_photo) return { status: 'field_photo' };
        if (!String(media.mime_type || '').startsWith('image/')) return { status: 'bad_type' };
        const altText = String((req.body && req.body.alt_text) || media.alt_text || '').trim().slice(0, 300);
        if (!altText) return { status: 'no_alt' };

        // Set public first, then check the publishable_media view. If consent isn't verified we throw,
        // which rolls this UPDATE back, so a photo can never end up public without consent.
        await client.query('UPDATE media_assets SET is_public = TRUE, alt_text = $2 WHERE id = $1', [id, altText]);
        const ok = await client.query('SELECT 1 FROM publishable_media WHERE id = $1', [id]);
        if (!ok.rowCount) {
          throw Object.assign(new Error('This photo needs verified website consent before it can be published.'), { code: 'CONSENT_NOT_READY' });
        }
        await logAudit(req, 'STANDALONE_MEDIA_PUBLISHED', 'media_assets', id, {}, client);
        return { status: 'ok' };
      });
      if (outcome.status === 'missing') return notFound(res, 'That image');
      if (outcome.status === 'field_photo') {
        flash(req, 'error', 'Field entry photos must be published through the Review Queue.');
      } else if (outcome.status === 'bad_type' || outcome.status === 'no_alt') {
        flash(req, 'error', 'Only images with descriptive alt text can be published.');
      } else {
        flash(req, 'success', `Image #${id} is now public and selectable in Team & partners.`);
      }
      return res.redirect(303, redirectTo);
    } catch (err) {
      if (err && err.code === 'CONSENT_NOT_READY') {
        flash(req, 'error', err.message);
        return res.redirect(303, redirectTo);
      }
      next(err);
    }
  });

  // Takes a team image off the public site.
  router.post('/media/:mediaId/unpublish', requirePermission('cms:publish'), async (req, res, next) => {
    const id = toId(req.params.mediaId);
    if (!id) return notFound(res, 'That image');
    const redirectTo = String(req.body.return_to || '').startsWith('/admin/consent/')
      ? `/admin/consent/coverage/media/${id}`
      : '/admin/team';
    try {
      const result = await db.query(
        `UPDATE media_assets SET is_public = FALSE, public_url = NULL
          WHERE id = $1 AND is_public = TRUE
            AND NOT EXISTS (SELECT 1 FROM field_entry_photos fep WHERE fep.media_id = $1)
          RETURNING id`,
        [id]
      );
      if (result.rowCount) await logAudit(req, 'STANDALONE_MEDIA_UNPUBLISHED', 'media_assets', id, {});
      flash(req, 'success', result.rowCount ? `Image #${id} is private again.` : `Image #${id} was already private.`);
      return res.redirect(303, redirectTo);
    } catch (err) {
      next(err);
    }
  });

  // Adds a person or partner group.
  router.post('/team', requirePermission('cms:edit'), async (req, res, next) => {
    try {
      const b = req.body || {};
      const entityType = ['leadership', 'board', 'partner'].includes(b.entity_type) ? b.entity_type : null;
      const name = String(b.name || '').trim().slice(0, 150);
      const roleOrCat = String(b.role_or_category || '').trim().slice(0, 120) || null;
      const bio = String(b.bio_or_description || '').trim().slice(0, 2000) || null;
      const websiteUrl = safeHttpUrl(b.website_url);
      const order = Math.min(999, Math.max(1, Number.parseInt(b.display_order, 10) || 1));
      const rawMedia = b.media_id ? String(b.media_id).trim() : '';
      const mediaId = rawMedia ? toId(rawMedia) : null;

      if (!entityType || !name || websiteUrl === undefined || (rawMedia && !mediaId)) {
        flash(req, 'error', 'Enter a valid type, name, and http(s) website URL.');
        return res.redirect(303, '/admin/team');
      }
      if (mediaId) {
        const ok = await db.query('SELECT 1 FROM publishable_media WHERE id = $1', [mediaId]);
        if (!ok.rows.length) {
          flash(req, 'error', 'Selected image is not approved and consented for public use.');
          return res.redirect(303, '/admin/team');
        }
      }

      const { rows: [created] } = await db.query(
        `INSERT INTO team_and_partners
           (entity_type, name, role_or_category, bio_or_description, website_url, media_id, display_order, is_public)
         VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE)
         RETURNING id`,
        [entityType, name, roleOrCat, bio, websiteUrl, mediaId, order]
      );
      await logAudit(req, 'TEAM_MEMBER_CREATED', 'team_and_partners', created.id, { entity_type: entityType });
      flash(req, 'success', `Added ${name} (hidden until published).`);
      res.redirect(303, '/admin/team');
    } catch (err) {
      next(err);
    }
  });

  // Saves edits to a person or partner.
  router.post('/team/:id', canCms, async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That team/partner record');
      const { rows: curRows } = await db.query('SELECT * FROM team_and_partners WHERE id = $1', [id]);
      const current = curRows[0];
      if (!current) return notFound(res, 'That team/partner record');

      const b = req.body || {};
      const canPublish = Boolean(res.locals.can && res.locals.can('cms:publish'));
      const canEdit = Boolean(res.locals.can && res.locals.can('cms:edit'));
      const wantsTogglePublic = b.toggle_public === '1';

      if (wantsTogglePublic) {
        if (!canPublish) return res.status(403).render('admin/message', { title: 'Permission required', heading: 'Permission required', message: 'Publish permission is required.' });
        const nextPub = !current.is_public;
        await db.query('UPDATE team_and_partners SET is_public = $2 WHERE id = $1', [id, nextPub]);
        await logAudit(req, nextPub ? 'TEAM_MEMBER_PUBLISHED' : 'TEAM_MEMBER_UNPUBLISHED', 'team_and_partners', id, {});
        flash(req, 'success', `${current.name} is now ${nextPub ? 'public' : 'hidden'}.`);
        return res.redirect(303, '/admin/team');
      }

      if (!canEdit) return res.status(403).render('admin/message', { title: 'Permission required', heading: 'Permission required', message: 'Edit permission is required.' });
      const entityType = ['leadership', 'board', 'partner'].includes(b.entity_type) ? b.entity_type : null;
      const name = String(b.name || '').trim().slice(0, 150);
      const roleOrCat = String(b.role_or_category || '').trim().slice(0, 120) || null;
      const bio = String(b.bio_or_description || '').trim().slice(0, 2000) || null;
      const websiteUrl = safeHttpUrl(b.website_url);
      const order = Math.min(999, Math.max(1, Number.parseInt(b.display_order, 10) || 1));
      const rawMedia = b.media_id ? String(b.media_id).trim() : '';
      const mediaId = rawMedia ? toId(rawMedia) : null;

      if (!entityType || !name || websiteUrl === undefined || (rawMedia && !mediaId)) {
        flash(req, 'error', 'Enter a valid type, name, and http(s) website URL.');
        return res.redirect(303, '/admin/team');
      }
      if (mediaId) {
        const ok = await db.query('SELECT 1 FROM publishable_media WHERE id = $1', [mediaId]);
        if (!ok.rows.length) {
          flash(req, 'error', 'Selected image is not approved and consented for public use.');
          return res.redirect(303, '/admin/team');
        }
      }

      await db.query(
        `UPDATE team_and_partners
            SET entity_type = $2, name = $3, role_or_category = $4, bio_or_description = $5,
                website_url = $6, media_id = $7, display_order = $8
          WHERE id = $1`,
        [id, entityType, name, roleOrCat, bio, websiteUrl, mediaId, order]
      );
      await logAudit(req, 'TEAM_MEMBER_UPDATED', 'team_and_partners', id, { entity_type: entityType });
      flash(req, 'success', `Updated ${name}.`);
      res.redirect(303, '/admin/team');
    } catch (err) {
      next(err);
    }
  });

  // Removes a person or partner from the list.
  router.post('/team/:id/delete', canCms, async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That team/partner record');
      const { rows } = await db.query('SELECT * FROM team_and_partners WHERE id = $1', [id]);
      const current = rows[0];
      if (!current) return notFound(res, 'That team/partner record');
      const canPublish = Boolean(res.locals.can && res.locals.can('cms:publish'));
      if (current.is_public && !canPublish) {
        return res.status(403).render('admin/message', { title: 'Permission required', heading: 'Permission required', message: 'Publish permission is required to delete a public entry.' });
      }
      await db.query('DELETE FROM team_and_partners WHERE id = $1', [id]);
      await logAudit(req, 'TEAM_MEMBER_DELETED', 'team_and_partners', id, { name: current.name });
      flash(req, 'success', `Removed ${current.name}.`);
      res.redirect(303, '/admin/team');
    } catch (err) {
      next(err);
    }
  });

  // -------------------------------------------------------------------------
  // 2. Reference data: pillars, support_types, currency_rates (/admin/reference-data)
  // -------------------------------------------------------------------------
  router.get('/reference-data', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const [{ rows: pillars }, { rows: supportTypes }, { rows: rates }] = await Promise.all([
        db.query('SELECT * FROM pillars ORDER BY display_order, id'),
        db.query('SELECT * FROM support_types ORDER BY display_order, id'),
        db.query('SELECT * FROM currency_rates ORDER BY currency_code'),
      ]);
      res.render('admin/reference-data', { title: 'Reference data', pillars, supportTypes, rates });
    } catch (err) {
      next(err);
    }
  });

  // Renames a work area or changes its order.
  router.post('/reference-data/pillars/:id', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That pillar');
      const name = String((req.body && req.body.name) || '').trim().slice(0, 100);
      const shortDesc = String((req.body && req.body.short_description) || '').trim().slice(0, 2000);
      const order = Math.min(999, Math.max(1, Number.parseInt(req.body && req.body.display_order, 10) || 1));
      if (!name || !shortDesc) {
        flash(req, 'error', 'Pillar name and description are required.');
        return res.redirect(303, '/admin/reference-data');
      }
      const { rowCount } = await db.query(
        'UPDATE pillars SET name = $2, short_description = $3, display_order = $4 WHERE id = $1',
        [id, name, shortDesc, order]
      );
      if (!rowCount) return notFound(res, 'That pillar');
      await logAudit(req, 'PILLAR_UPDATED', 'pillars', id, { display_order: order });
      flash(req, 'success', `Updated pillar ${name}.`);
      res.redirect(303, '/admin/reference-data');
    } catch (err) {
      next(err);
    }
  });

  // Adds a way people can help, for the public form.
  router.post('/reference-data/support-types', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      const key = String((req.body && req.body.support_key) || '').trim().toLowerCase().slice(0, 40);
      const label = String((req.body && req.body.label) || '').trim().slice(0, 100);
      const order = Math.min(999, Math.max(1, Number.parseInt(req.body && req.body.display_order, 10) || 1));
      if (!/^[a-z_]+$/.test(key) || !label) {
        flash(req, 'error', 'Support key (lowercase letters/underscores) and label are required.');
        return res.redirect(303, '/admin/reference-data');
      }
      try {
        const { rows: [created] } = await db.query(
          'INSERT INTO support_types (support_key, label, display_order) VALUES ($1, $2, $3) RETURNING id',
          [key, label, order]
        );
        await logAudit(req, 'SUPPORT_TYPE_CREATED', 'support_types', created.id, { key });
      } catch (err) {
        if (err.code === '23505') return res.status(409).render('admin/message', { title: 'Duplicate key', heading: 'Duplicate key', message: 'That support key already exists.' });
        throw err;
      }
      flash(req, 'success', `Added support type ${label}.`);
      res.redirect(303, '/admin/reference-data');
    } catch (err) {
      next(err);
    }
  });

  // Edits one help choice.
  router.post('/reference-data/support-types/:id', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That support type');
      const label = String((req.body && req.body.label) || '').trim().slice(0, 100);
      const order = Math.min(999, Math.max(1, Number.parseInt(req.body && req.body.display_order, 10) || 1));
      if (!label) {
        flash(req, 'error', 'Label is required.');
        return res.redirect(303, '/admin/reference-data');
      }
      const { rowCount } = await db.query(
        'UPDATE support_types SET label = $2, display_order = $3 WHERE id = $1',
        [id, label, order]
      );
      if (!rowCount) return notFound(res, 'That support type');
      await logAudit(req, 'SUPPORT_TYPE_UPDATED', 'support_types', id, {});
      flash(req, 'success', `Updated support type ${label}.`);
      res.redirect(303, '/admin/reference-data');
    } catch (err) {
      next(err);
    }
  });

  // Removes a help choice that is not in use.
  router.post('/reference-data/support-types/:id/delete', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That support type');
      const ref = await db.query('SELECT 1 FROM inquiry_support_types WHERE support_type_id = $1 LIMIT 1', [id]);
      if (ref.rows.length) {
        return res.status(409).render('admin/message', {
          title: 'Cannot delete support type',
          heading: 'Cannot delete support type',
          message: 'This support type is referenced by existing inquiries and cannot be deleted.',
        });
      }
      const { rowCount } = await db.query('DELETE FROM support_types WHERE id = $1', [id]);
      if (!rowCount) return notFound(res, 'That support type');
      await logAudit(req, 'SUPPORT_TYPE_DELETED', 'support_types', id, {});
      flash(req, 'success', 'Deleted support type.');
      res.redirect(303, '/admin/reference-data');
    } catch (err) {
      next(err);
    }
  });

  // Saves a money rate. Amounts in the app use these rates.
  router.post('/reference-data/currency-rates', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      const b = req.body || {};
      const code = String(b.currency_code || '').trim().toUpperCase();
      const rate = Number(b.usd_per_unit);
      const asOf = String(b.as_of_date || '').trim();
      const note = String(b.source_note || '').trim().slice(0, 500);
      if (!/^[A-Z]{3}$/.test(code) || !Number.isFinite(rate) || rate <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(asOf) || !note) {
        flash(req, 'error', 'Enter a 3-letter currency code, positive USD rate, YYYY-MM-DD date, and source note.');
        return res.redirect(303, '/admin/reference-data');
      }
      await db.query(
        `INSERT INTO currency_rates (currency_code, usd_per_unit, as_of_date, source_note)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (currency_code) DO UPDATE
           SET usd_per_unit = EXCLUDED.usd_per_unit,
               as_of_date = EXCLUDED.as_of_date,
               source_note = EXCLUDED.source_note`,
        [code, rate, asOf, note]
      );
      await logAudit(req, 'CURRENCY_RATE_SAVED', 'currency_rates', code, { as_of_date: asOf });
      flash(req, 'success', `Saved currency rate for ${code}. Historic field entries keep their original values.`);
      res.redirect(303, '/admin/reference-data');
    } catch (err) {
      next(err);
    }
  });

  // -------------------------------------------------------------------------
  // 3. email_templates (/admin/email-templates)
  // -------------------------------------------------------------------------
  router.get('/email-templates', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const { rows: templates } = await db.query(
        `SELECT t.*, u.full_name AS updated_by_name
           FROM email_templates t LEFT JOIN users u ON u.id = t.updated_by
          ORDER BY t.template_key`
      );
      res.render('admin/email-templates', { title: 'Email templates', templates });
    } catch (err) {
      next(err);
    }
  });

  // Saves email wording. It is not sent from this page.
  router.post('/email-templates/:id', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That email template');
      const subject = String((req.body && req.body.subject) || '').trim().slice(0, 200);
      const bodyText = String((req.body && req.body.body_text) || '').trim().slice(0, 5000);
      if (!subject || !bodyText) {
        flash(req, 'error', 'Subject and body text are required.');
        return res.redirect(303, '/admin/email-templates');
      }
      const { rowCount } = await db.query(
        'UPDATE email_templates SET subject = $2, body_text = $3, updated_by = $4 WHERE id = $1',
        [id, subject, bodyText, req.user.id]
      );
      if (!rowCount) return notFound(res, 'That email template');
      await logAudit(req, 'EMAIL_TEMPLATE_UPDATED', 'email_templates', id, {});
      flash(req, 'success', 'Updated email template.');
      res.redirect(303, '/admin/email-templates');
    } catch (err) {
      next(err);
    }
  });

  // -------------------------------------------------------------------------
  // 4. university_challenges & university_applications (/admin/university)
  // -------------------------------------------------------------------------
  router.get('/university', canViewCrm, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const [{ rows: challenges }, { rows: applications }, { rows: pillars }] = await Promise.all([
        db.query(
          `SELECT uc.*, p.name AS pillar_name
             FROM university_challenges uc JOIN pillars p ON p.id = uc.pillar_id
            ORDER BY uc.id DESC LIMIT 100`
        ),
        db.query(
          `SELECT ua.*, uc.title AS challenge_title, c.full_name AS contact_name
             FROM university_applications ua
             JOIN university_challenges uc ON uc.id = ua.challenge_id
             JOIN contacts c ON c.id = ua.contact_id
            ORDER BY ua.id DESC LIMIT 100`
        ),
        db.query('SELECT id, name FROM pillars ORDER BY display_order, name'),
      ]);
      // The view shows its forms only when canEdit is true. It used to be left
      // out here, so the page threw (500) for everyone. Same rule as the POST
      // routes below (requireCrmEdit): res.locals.canEditCrm is set for every
      // admin request in routes/admin/index.js.
      res.render('admin/university', {
        title: 'University project board', challenges, applications, pillars,
        canEdit: Boolean(res.locals.canEditCrm),
      });
    } catch (err) {
      next(err);
    }
  });

  // Adds a university project idea.
  router.post('/university/challenges', canViewCrm, requireCrmEdit, async (req, res, next) => {
    try {
      const b = req.body || {};
      const pillarId = toId(b.pillar_id);
      const title = String(b.title || '').trim().slice(0, 180);
      const problem = String(b.problem_statement || '').trim().slice(0, 4000);
      const outcome = String(b.desired_outcome || '').trim().slice(0, 4000);
      const eligibility = String(b.eligibility || '').trim().slice(0, 2000);
      const funding = String(b.funding_info || '').trim().slice(0, 150) || null;
      const status = ['Open', 'In Progress', 'Closed'].includes(b.status) ? b.status : 'Open';
      const isPublic = b.is_public === 'on' || b.is_public === 'true' || b.is_public === true;
      if (!pillarId || !title || !problem || !outcome || !eligibility) {
        flash(req, 'error', 'Pillar, title, problem statement, desired outcome, and eligibility are required.');
        return res.redirect(303, '/admin/university');
      }
      const { rows: [created] } = await db.query(
        `INSERT INTO university_challenges
           (pillar_id, title, problem_statement, desired_outcome, eligibility, funding_info, status, is_public, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [pillarId, title, problem, outcome, eligibility, funding, status, isPublic, req.user.id]
      );
      await logAudit(req, 'UNIVERSITY_CHALLENGE_CREATED', 'university_challenges', created.id, { status });
      flash(req, 'success', `Created challenge "${title}".`);
      res.redirect(303, '/admin/university');
    } catch (err) {
      next(err);
    }
  });

  // Edits a university project idea.
  router.post('/university/challenges/:id', canViewCrm, requireCrmEdit, async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That university challenge');
      const b = req.body || {};
      const status = ['Open', 'In Progress', 'Closed'].includes(b.status) ? b.status : null;
      const title = String(b.title || '').trim().slice(0, 180);
      const funding = String(b.funding_info || '').trim().slice(0, 150) || null;
      const isPublic = b.is_public === 'on' || b.is_public === 'true' || b.is_public === true;
      if (!status || !title) {
        flash(req, 'error', 'Title and valid status are required.');
        return res.redirect(303, '/admin/university');
      }
      const { rowCount } = await db.query(
        'UPDATE university_challenges SET title = $2, funding_info = $3, status = $4, is_public = $5 WHERE id = $1',
        [id, title, funding, status, isPublic]
      );
      if (!rowCount) return notFound(res, 'That university challenge');
      await logAudit(req, 'UNIVERSITY_CHALLENGE_UPDATED', 'university_challenges', id, { status });
      flash(req, 'success', 'Updated university challenge.');
      res.redirect(303, '/admin/university');
    } catch (err) {
      next(err);
    }
  });

  // Removes a university project idea.
  router.post('/university/challenges/:id/delete', canViewCrm, requireCrmEdit, async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That university challenge');
      const ref = await db.query('SELECT 1 FROM university_applications WHERE challenge_id = $1 LIMIT 1', [id]);
      if (ref.rows.length) {
        return res.status(409).render('admin/message', {
          title: 'Cannot delete challenge',
          heading: 'Cannot delete challenge',
          message: 'This challenge has student applications. Close it instead of deleting.',
        });
      }
      const { rowCount } = await db.query('DELETE FROM university_challenges WHERE id = $1', [id]);
      if (!rowCount) return notFound(res, 'That university challenge');
      await logAudit(req, 'UNIVERSITY_CHALLENGE_DELETED', 'university_challenges', id, {});
      flash(req, 'success', 'Deleted university challenge.');
      res.redirect(303, '/admin/university');
    } catch (err) {
      next(err);
    }
  });

  // Updates a school's application status.
  router.post('/university/applications/:id', canViewCrm, requireCrmEdit, async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That university application');
      const b = req.body || {};
      const status = ['Applied', 'Under Review', 'Approved', 'Completed', 'Declined'].includes(b.status) ? b.status : null;
      const notes = String(b.reviewer_notes || '').trim().slice(0, 2000) || null;
      if (!status) {
        flash(req, 'error', 'Pick a valid application status.');
        return res.redirect(303, '/admin/university');
      }
      const { rowCount } = await db.query(
        'UPDATE university_applications SET status = $2, reviewer_notes = $3 WHERE id = $1',
        [id, status, notes]
      );
      if (!rowCount) return notFound(res, 'That university application');
      await logAudit(req, 'UNIVERSITY_APPLICATION_UPDATED', 'university_applications', id, { status });
      flash(req, 'success', 'Updated application status.');
      res.redirect(303, '/admin/university');
    } catch (err) {
      next(err);
    }
  });

  // -------------------------------------------------------------------------
  // 5. Governance & system inspection (/admin/governance, /admin/conflicts)
  // -------------------------------------------------------------------------
  router.get('/governance', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const page = Math.min(10000, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
      const actionFilter = String(req.query.action_type || '').trim().slice(0, 80);
      const offset = (page - 1) * 50;
      const auditParams = actionFilter ? [actionFilter, offset] : [offset];
      const auditWhere = actionFilter ? 'WHERE a.action_type = $1' : '';
      const limitOffset = actionFilter ? 'LIMIT 51 OFFSET $2' : 'LIMIT 51 OFFSET $1';
      const [{ rows: auditLogs }, { rows: actionTypes }, { rows: aiLogs }, { rows: devices }, { rows: sessionCount }] = await Promise.all([
        db.query(
          `SELECT a.id, a.action_type, a.target_table, a.target_id, a.created_at,
                  u.email AS actor_email
             FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
            ${auditWhere}
            ORDER BY a.created_at DESC, a.id DESC ${limitOffset}`,
          auditParams
        ),
        db.query('SELECT DISTINCT action_type FROM audit_logs ORDER BY action_type LIMIT 200'),
        db.query(
          `SELECT id, workflow_type, model_id, status, latency_ms, input_tokens, output_tokens, created_at
             FROM ai_call_logs ORDER BY created_at DESC LIMIT 50`
        ),
        db.query(
          `SELECT td.id, td.user_id, td.created_at, td.expires_at, u.email
             FROM trusted_devices td JOIN users u ON u.id = td.user_id
            WHERE td.expires_at > NOW()
            ORDER BY td.created_at DESC LIMIT 50`
        ),
        db.query('SELECT COUNT(*)::int AS active_sessions FROM "session" WHERE expire > NOW()'),
      ]);
      res.render('admin/governance', {
        title: 'Governance & logs',
        auditLogs: auditLogs.slice(0, 50),
        hasMoreAudit: auditLogs.length > 50,
        actionTypes: actionTypes.map((r) => r.action_type),
        actionFilter,
        page,
        aiLogs,
        devices,
        activeSessions: sessionCount[0] ? sessionCount[0].active_sessions : 0,
      });
    } catch (err) {
      next(err);
    }
  });

  // Forgets a trusted phone, so the next sign-in asks for the code again.
  router.post('/governance/trusted-devices/:id/revoke', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      const id = toId(req.params.id);
      if (!id) return notFound(res, 'That trusted device');
      const { rowCount } = await db.query('DELETE FROM trusted_devices WHERE id = $1', [id]);
      if (!rowCount) return notFound(res, 'That trusted device');
      await logAudit(req, 'TRUSTED_DEVICE_REVOKED', 'trusted_devices', id, {});
      flash(req, 'success', 'Revoked trusted device.');
      res.redirect(303, '/admin/governance');
    } catch (err) {
      next(err);
    }
  });

  // Clears sign-in sessions that have already ended.
  router.post('/governance/sessions/purge-expired', requirePermission('roles:manage'), async (req, res, next) => {
    try {
      const { rowCount } = await db.query('DELETE FROM "session" WHERE expire <= NOW()');
      await logAudit(req, 'EXPIRED_SESSIONS_PURGED', 'session', 'expired', { count: rowCount });
      flash(req, 'success', `Removed ${rowCount} expired session(s).`);
      res.redirect(303, '/admin/governance');
    } catch (err) {
      next(err);
    }
  });

  // Field reports where the phone copy and the office copy disagree.
  router.get('/conflicts', requirePermission('field:review_all'), async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const { rows: conflicts } = await db.query(
        `SELECT fc.id, fc.entry_id AS field_entry_id, COALESCE(fc.resolution, 'unresolved') AS resolution,
                fc.resolved_at, fc.created_at,
                fc.server_payload AS server_snapshot, fc.phone_payload AS client_payload,
                fe.entry_type, fe.version_number, u.full_name AS resolved_by_name
           FROM field_entry_conflicts fc
           JOIN field_entries fe ON fe.id = fc.entry_id
           LEFT JOIN users u ON u.id = fc.resolved_by
          ORDER BY (fc.resolved_at IS NULL) DESC, fc.created_at DESC
          LIMIT 50`
      );
      res.render('admin/conflicts', { title: 'Sync conflicts', conflicts });
    } catch (err) {
      next(err);
    }
  });

  // Field notes: read-only list for leaders. Notes are written on the phone or
  // Chromebook (see /api/field/notes); text is shown escaped and never logged.
  router.get('/field-notes', requirePermission('field:review_all'), async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const w = Number(req.query.worker);
      const worker = Number.isInteger(w) && w > 0 && w <= 2147483647 ? w : null;
      const { rows: notes } = await db.query(
        `SELECT n.id, n.body, n.recorded_at, n.entry_id, u.id AS worker_id, u.full_name AS worker_name,
                fe.entry_type, fe.entry_date
           FROM field_notes n
           JOIN users u ON u.id = n.recorded_by
           LEFT JOIN field_entries fe ON fe.id = n.entry_id
          WHERE n.deleted_at IS NULL AND ($1::int IS NULL OR n.recorded_by = $1)
          ORDER BY n.recorded_at DESC
          LIMIT 200`,
        [worker]
      );
      const { rows: workers } = await db.query(
        `SELECT u.id, u.full_name, COUNT(*)::int AS notes
           FROM field_notes n JOIN users u ON u.id = n.recorded_by
          WHERE n.deleted_at IS NULL GROUP BY u.id, u.full_name ORDER BY u.full_name`
      );
      // Passing db as the runner makes a failed audit write throw, so the notes are
      // never shown without a durable audit record (the default helper only logs the error).
      await logAudit(req, 'FIELD_NOTES_VIEWED', 'field_notes', null, { worker_filter: worker, shown: notes.length }, db);
      res.render('admin/field-notes', { title: 'Field notes', notes, workers, worker });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
