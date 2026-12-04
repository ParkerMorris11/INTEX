'use strict';

/**
 * cmsSections.js — Structured CMS section editing, preview, publication,
 * unpublication, archiving, optimistic concurrency, and full-snapshot restore.
 *
 * Only slots listed in SUPPORTED_SLOTS are offered in the editor because those
 * are the slots public templates (home.ejs, about.ejs) actually render.
 */

const db = require('../config/db');
const { logAudit } = require('../middleware/audit');

const SUPPORTED_SLOTS = [
  { page_slug: 'home', section_key: 'hero', label: 'Home — Hero banner' },
  { page_slug: 'home', section_key: 'impact_intro', label: 'Home — Impact numbers intro' },
  { page_slug: 'about', section_key: 'story', label: 'About — What we believe' },
  { page_slug: 'about', section_key: 'approach', label: 'About — Our approach' },
];

const SUPPORTED_SLOT_MAP = new Map(
  SUPPORTED_SLOTS.map((s) => [`${s.page_slug}.${s.section_key}`, s])
);

const CMS_FIELDS = [
  { key: 'title', max: 200, required: true },
  { key: 'body', max: 10000, required: true },
  { key: 'cta_label', max: 80 },
  { key: 'cta_url', max: 255 },
];

// Button links must be a site-relative path or an https URL. "//host" and "/\host" look relative but
// browsers treat them as another site, so they are rejected. Returns null for empty and undefined for
// invalid, so callers can tell the two apart.
function safeCtaUrl(url) {
  const u = String(url || '').trim();
  if (!u) return null;
  if (u.startsWith('/') && !u.startsWith('//') && !u.startsWith('/\\')) return u;
  if (/^https:\/\/[^\s]+$/i.test(u)) return u;
  return undefined;
}

// Strict positive-integer parse for ids that arrive from forms or URLs. "12abc", "0", "012" and "1.5"
// all return null, so a tampered value can't match a different row.
function toId(raw) {
  const n = Number.parseInt(String(raw || ''), 10);
  return Number.isInteger(n) && n > 0 && String(n) === String(raw).trim() ? n : null;
}

// Each section keeps its draft (draft_*) and published copy side by side on one row. A snapshot of
// either copy is what gets saved into cms_revisions so any version can be restored later.
function snapshotOf(section, prefix) {
  return {
    title: section[`${prefix}_title`],
    body: section[`${prefix}_body`],
    cta_label: section[`${prefix}_cta_label`],
    cta_url: section[`${prefix}_cta_url`],
    media_id: section[`${prefix}_media_id`],
    display_order: prefix === 'draft' ? section.draft_display_order : section.display_order,
    is_visible: prefix === 'draft' ? section.draft_is_visible : section.is_visible,
  };
}

class CmsError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Finds a section by numeric id or "page.section_key" and locks the row (FOR UPDATE) for the rest of
// the transaction, so two editors can't publish, reorder or archive the same section at once.
async function lockSection(client, key) {
  const k = String(key || '').slice(0, 150);
  const [page, section] = k.includes('.') ? k.split('.', 2) : [null, null];
  const { rows } = await client.query(
    `SELECT * FROM cms_sections
      WHERE id::text = $1 OR (page_slug = $2 AND section_key = $3)
      LIMIT 1
      FOR UPDATE`,
    [k, page, section]
  );
  return rows[0] || null;
}

// Optimistic concurrency. The edit form carries the version_number it was loaded with; if the row has
// moved on we refuse with a 409 instead of overwriting someone else's change. A missing token (null)
// skips the check.
function assertExpectedVersion(section, expectedVersion) {
  if (expectedVersion !== null && section.version_number !== expectedVersion) {
    throw new CmsError(409, 'This section was updated by someone else. Reload before saving or publishing.');
  }
}

// An image can only be attached if it appears in the publishable_media view, which holds only images
// that are approved and consented for public use. This keeps an un-consented photo off the public site
// even if someone tampers with the form.
async function assertMediaPublishable(client, mediaId) {
  if (!mediaId) return null;
  const { rows } = await client.query(
    'SELECT id FROM publishable_media WHERE id = $1',
    [mediaId]
  );
  if (!rows.length) {
    throw new CmsError(409, 'The selected image is not approved and consented for public use.');
  }
  return rows[0].id;
}

async function listSections() {
  const { rows } = await db.query(
    `SELECT s.*, pu.full_name AS published_by_name, uu.full_name AS updated_by_name,
            dm.alt_text AS draft_media_alt, pm.alt_text AS published_media_alt
       FROM cms_sections s
       LEFT JOIN users pu ON pu.id = s.published_by
       LEFT JOIN users uu ON uu.id = s.updated_by
       LEFT JOIN media_assets dm ON dm.id = s.draft_media_id
       LEFT JOIN media_assets pm ON pm.id = s.published_media_id
      WHERE s.is_archived = FALSE
      ORDER BY s.page_slug, s.draft_display_order, s.id`
  );
  return rows;
}

async function listEligibleMedia() {
  const { rows } = await db.query(
    `SELECT pm.id, COALESCE(NULLIF(BTRIM(pm.alt_text), ''), 'Image #' || pm.id) AS label
       FROM publishable_media pm
      ORDER BY pm.id DESC
      LIMIT 100`
  );
  return rows;
}

async function availableSlots() {
  const { rows } = await db.query(
    'SELECT page_slug, section_key, is_archived FROM cms_sections'
  );
  const active = new Set(
    rows.filter((r) => !r.is_archived).map((r) => `${r.page_slug}.${r.section_key}`)
  );
  return SUPPORTED_SLOTS.filter((s) => !active.has(`${s.page_slug}.${s.section_key}`));
}

async function createSection(req, body) {
  const slotKey = String((body && body.slot) || '').trim();
  const slot = SUPPORTED_SLOT_MAP.get(slotKey);
  if (!slot) throw new CmsError(400, 'Choose a supported page section slot.');

  const values = {};
  for (const f of CMS_FIELDS) {
    const v = String(body[f.key] == null ? '' : body[f.key]).trim().slice(0, f.max);
    if (f.required && !v) throw new CmsError(400, `The ${f.key.replace('_', ' ')} can't be empty.`);
    values[f.key] = v || null;
  }
  const cta = safeCtaUrl(values.cta_url);
  if (cta === undefined) throw new CmsError(400, 'Button links must start with / or https://');
  values.cta_url = cta;
  const displayOrder = Math.min(999, Math.max(1, Number.parseInt(body.display_order, 10) || 1));
  const isVisible = body.is_visible === undefined ? true : body.is_visible === 'on' || body.is_visible === 'true' || body.is_visible === true;
  const mediaId = body.media_id ? toId(body.media_id) : null;
  if (body.media_id && !mediaId) throw new CmsError(400, 'Invalid image selection.');

  return db.withTransaction(async (client) => {
    await assertMediaPublishable(client, mediaId);
    const { rows: existing } = await client.query(
      'SELECT * FROM cms_sections WHERE page_slug = $1 AND section_key = $2 FOR UPDATE',
      [slot.page_slug, slot.section_key]
    );
    let row;
    if (existing.length) {
      if (!existing[0].is_archived) {
        throw new CmsError(409, 'That section already exists.');
      }
      const { rows } = await client.query(
        `UPDATE cms_sections
            SET is_archived = FALSE,
                draft_title = $2, draft_body = $3, draft_cta_label = $4, draft_cta_url = $5,
                draft_media_id = $6, draft_display_order = $7, draft_is_visible = $8,
                published_title = NULL, published_body = NULL, published_cta_label = NULL,
                published_cta_url = NULL, published_media_id = NULL, published_at = NULL, published_by = NULL,
                updated_by = $9, version_number = version_number + 1
          WHERE id = $1
          RETURNING *`,
        [existing[0].id, values.title, values.body, values.cta_label, values.cta_url,
          mediaId, displayOrder, isVisible, req.user.id]
      );
      row = rows[0];
    } else {
      const { rows } = await client.query(
        `INSERT INTO cms_sections
           (page_slug, section_key, display_order, is_visible, draft_display_order, draft_is_visible,
            draft_title, draft_body, draft_cta_label, draft_cta_url, draft_media_id, updated_by)
         VALUES ($1, $2, $3, $4, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [slot.page_slug, slot.section_key, displayOrder, isVisible,
          values.title, values.body, values.cta_label, values.cta_url, mediaId, req.user.id]
      );
      row = rows[0];
    }
    await client.query(
      `INSERT INTO cms_revisions (section_id, revision_kind, snapshot_json, saved_by, revision_note, section_version)
       VALUES ($1, 'create', $2, $3, 'Created draft section', $4)`,
      [row.id, JSON.stringify(snapshotOf(row, 'draft')), req.user.id, row.version_number]
    );
    await logAudit(req, 'CMS_SECTION_CREATED', 'cms_sections', row.id,
      { page: row.page_slug, section: row.section_key, version: row.version_number }, client);
    return row;
  });
}

async function saveDraft(req, key, body) {
  const values = {};
  for (const f of CMS_FIELDS) {
    const v = String((body && body[f.key]) == null ? '' : body[f.key]).trim().slice(0, f.max);
    if (f.required && !v) throw new CmsError(400, `The ${f.key.replace('_', ' ')} can't be empty.`);
    values[f.key] = v || null;
  }
  const cta = safeCtaUrl(values.cta_url);
  if (cta === undefined) throw new CmsError(400, 'Button links must start with / or https://');
  values.cta_url = cta;

  const expectedVersion = body && body.version_number !== undefined && String(body.version_number).trim() !== ''
    ? toId(body.version_number)
    : null;
  if (body && body.version_number !== undefined && String(body.version_number).trim() !== '' && !expectedVersion) {
    throw new CmsError(400, 'Invalid version token. Reload the page.');
  }

  const rawMedia = body && body.media_id !== undefined ? String(body.media_id).trim() : null;
  const hasMediaField = rawMedia !== null;
  const parsedMediaId = rawMedia ? toId(rawMedia) : null;
  if (rawMedia && !parsedMediaId) throw new CmsError(400, 'Invalid image selection.');

  const hasOrderField = body && body.display_order !== undefined && String(body.display_order).trim() !== '';
  const parsedOrder = hasOrderField ? Number.parseInt(body.display_order, 10) : null;
  if (hasOrderField && (!Number.isInteger(parsedOrder) || parsedOrder < 1 || parsedOrder > 999)) {
    throw new CmsError(400, 'Display order must be between 1 and 999.');
  }

  const hasVisibilityField = body && body.visibility_present === '1';
  const parsedVisible = body && (body.is_visible === 'on' || body.is_visible === 'true' || body.is_visible === true);

  return db.withTransaction(async (client) => {
    const section = await lockSection(client, key);
    if (!section || section.is_archived) throw new CmsError(404, 'That page section');
    assertExpectedVersion(section, expectedVersion);

    const nextMediaId = hasMediaField ? parsedMediaId : section.draft_media_id;
    if (nextMediaId && nextMediaId !== section.draft_media_id) {
      await assertMediaPublishable(client, nextMediaId);
    }
    const nextOrder = hasOrderField ? parsedOrder : section.draft_display_order;
    const nextVisible = hasVisibilityField ? Boolean(parsedVisible) : section.draft_is_visible;

    const { rows } = await client.query(
      `UPDATE cms_sections
          SET draft_title = $2, draft_body = $3, draft_cta_label = $4, draft_cta_url = $5,
              draft_media_id = $6, draft_display_order = $7, draft_is_visible = $8,
              updated_by = $9, version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [section.id, values.title, values.body, values.cta_label, values.cta_url,
        nextMediaId, nextOrder, nextVisible, req.user.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO cms_revisions (section_id, revision_kind, snapshot_json, saved_by, revision_note, section_version)
       VALUES ($1, 'draft_save', $2, $3, 'Draft saved in the site editor', $4)`,
      [updated.id, JSON.stringify(snapshotOf(updated, 'draft')), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_DRAFT_SAVED', 'cms_sections', updated.id,
      { page: updated.page_slug, section: updated.section_key, version: updated.version_number }, client);
    return updated;
  });
}

async function moveDraftOrder(req, key, direction, body) {
  if (direction !== 'up' && direction !== 'down') throw new CmsError(400, 'Invalid move direction.');
  const expectedVersion = body && body.version_number ? toId(body.version_number) : null;
  return db.withTransaction(async (client) => {
    const section = await lockSection(client, key);
    if (!section || section.is_archived) throw new CmsError(404, 'That page section');
    assertExpectedVersion(section, expectedVersion);

    const { rows: peers } = await client.query(
      `SELECT id, draft_display_order, version_number
         FROM cms_sections
        WHERE page_slug = $1 AND is_archived = FALSE
        ORDER BY draft_display_order, id
        FOR UPDATE`,
      [section.page_slug]
    );
    const idx = peers.findIndex((p) => p.id === section.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= peers.length) {
      return { section, moved: false };
    }
    const other = peers[swapIdx];
    const orderA = section.draft_display_order;
    const orderB = other.draft_display_order === orderA
      ? (direction === 'up' ? Math.max(1, orderA - 1) : orderA + 1)
      : other.draft_display_order;

    const { rows: updatedRows } = await client.query(
      `UPDATE cms_sections
          SET draft_display_order = $2, updated_by = $3, version_number = version_number + 1
        WHERE id = $1 RETURNING *`,
      [section.id, orderB, req.user.id]
    );
    await client.query(
      `UPDATE cms_sections
          SET draft_display_order = $2, updated_by = $3, version_number = version_number + 1
        WHERE id = $1`,
      [other.id, orderA, req.user.id]
    );
    const updated = updatedRows[0];
    await client.query(
      `INSERT INTO cms_revisions (section_id, revision_kind, snapshot_json, saved_by, revision_note, section_version)
       VALUES ($1, 'draft_save', $2, $3, $4, $5)`,
      [updated.id, JSON.stringify(snapshotOf(updated, 'draft')), req.user.id,
        `Reordered draft (${direction})`, updated.version_number]
    );
    await logAudit(req, 'CMS_DRAFT_SAVED', 'cms_sections', updated.id,
      { page: updated.page_slug, section: updated.section_key, moved: direction, version: updated.version_number }, client);
    return { section: updated, moved: true };
  });
}

// Publish copies the draft_* columns into published_* in a single UPDATE, then writes a "publish"
// revision and an audit entry. Publishing when nothing has changed is a no-op, so a double-click
// doesn't create an empty revision.
async function publishSection(req, key, body) {
  const expectedVersion = body && body.version_number !== undefined && String(body.version_number).trim() !== ''
    ? toId(body.version_number)
    : null;
  if (body && body.version_number !== undefined && String(body.version_number).trim() !== '' && !expectedVersion) {
    throw new CmsError(400, 'Invalid version token. Reload the page.');
  }
  return db.withTransaction(async (client) => {
    const section = await lockSection(client, key);
    if (!section || section.is_archived) throw new CmsError(404, 'That page section');
    assertExpectedVersion(section, expectedVersion);
    if (!section.has_unpublished_changes && section.published_at) {
      return { section, noop: true };
    }
    await assertMediaPublishable(client, section.draft_media_id);

    const { rows } = await client.query(
      `UPDATE cms_sections
          SET published_title = draft_title, published_body = draft_body,
              published_cta_label = draft_cta_label, published_cta_url = draft_cta_url,
              published_media_id = draft_media_id,
              display_order = draft_display_order, is_visible = draft_is_visible,
              published_at = NOW(), published_by = $2, version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [section.id, req.user.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO cms_revisions (section_id, revision_kind, snapshot_json, saved_by, revision_note, section_version)
       VALUES ($1, 'publish', $2, $3, 'Published from the site editor', $4)`,
      [updated.id, JSON.stringify(snapshotOf(updated, 'published')), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_PUBLISHED', 'cms_sections', updated.id,
      { page: updated.page_slug, section: updated.section_key, version: updated.version_number }, client);
    return { section: updated, noop: false };
  });
}

async function unpublishSection(req, key, body) {
  const expectedVersion = body && body.version_number !== undefined && String(body.version_number).trim() !== ''
    ? toId(body.version_number)
    : null;
  if (body && body.version_number !== undefined && String(body.version_number).trim() !== '' && !expectedVersion) {
    throw new CmsError(400, 'Invalid version token. Reload the page.');
  }
  return db.withTransaction(async (client) => {
    const section = await lockSection(client, key);
    if (!section || section.is_archived) throw new CmsError(404, 'That page section');
    assertExpectedVersion(section, expectedVersion);
    if (!section.published_at) return { section, noop: true };

    const { rows } = await client.query(
      `UPDATE cms_sections
          SET published_title = NULL, published_body = NULL,
              published_cta_label = NULL, published_cta_url = NULL,
              published_media_id = NULL, published_at = NULL, published_by = NULL,
              version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [section.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO cms_revisions (section_id, revision_kind, snapshot_json, saved_by, revision_note, section_version)
       VALUES ($1, 'unpublish', $2, $3, 'Unpublished from the site editor', $4)`,
      [updated.id, JSON.stringify(snapshotOf(updated, 'draft')), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_UNPUBLISHED', 'cms_sections', updated.id,
      { page: updated.page_slug, section: updated.section_key, version: updated.version_number }, client);
    return { section: updated, noop: false };
  });
}

async function archiveSection(req, key, body, canPublish) {
  const expectedVersion = body && body.version_number !== undefined && String(body.version_number).trim() !== ''
    ? toId(body.version_number)
    : null;
  if (body && body.version_number !== undefined && String(body.version_number).trim() !== '' && !expectedVersion) {
    throw new CmsError(400, 'Invalid version token. Reload the page.');
  }
  return db.withTransaction(async (client) => {
    const section = await lockSection(client, key);
    if (!section || section.is_archived) throw new CmsError(404, 'That page section');
    if (section.published_at && !canPublish) {
      throw new CmsError(403, 'You need publish permission to archive a live section.');
    }
    assertExpectedVersion(section, expectedVersion);

    const { rows } = await client.query(
      `UPDATE cms_sections
          SET is_archived = TRUE,
              published_title = NULL, published_body = NULL,
              published_cta_label = NULL, published_cta_url = NULL,
              published_media_id = NULL, published_at = NULL, published_by = NULL,
              updated_by = $2, version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [section.id, req.user.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO cms_revisions (section_id, revision_kind, snapshot_json, saved_by, revision_note, section_version)
       VALUES ($1, 'archive', $2, $3, 'Archived section', $4)`,
      [updated.id, JSON.stringify(snapshotOf(updated, 'draft')), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_ARCHIVED', 'cms_sections', updated.id,
      { page: updated.page_slug, section: updated.section_key, version: updated.version_number }, client);
    return updated;
  });
}

// Rollback restores an old revision into BOTH the draft and the published copy, and records a new
// "rollback" revision; history is never rewritten.
// The snapshot is re-validated first: it needs a title and body, a safe button link, and an image that
// is still publishable today.
async function rollbackSection(req, key, revisionIdRaw, body) {
  const revisionId = toId(revisionIdRaw);
  if (!revisionId) throw new CmsError(404, 'That version');
  const expectedVersion = body && body.version_number !== undefined && String(body.version_number).trim() !== ''
    ? toId(body.version_number)
    : null;
  if (body && body.version_number !== undefined && String(body.version_number).trim() !== '' && !expectedVersion) {
    throw new CmsError(400, 'Invalid version token. Reload the page.');
  }

  return db.withTransaction(async (client) => {
    const section = await lockSection(client, key);
    if (!section || section.is_archived) throw new CmsError(404, 'That page section');
    assertExpectedVersion(section, expectedVersion);

    const rev = await client.query(
      `SELECT id, snapshot_json, revision_kind
         FROM cms_revisions
        WHERE id = $1 AND section_id = $2
          AND revision_kind IN ('publish', 'rollback', 'draft_save', 'create', 'unpublish')`,
      [revisionId, section.id]
    );
    if (!rev.rows.length) throw new CmsError(404, 'That version');
    const snap = rev.rows[0].snapshot_json || {};
    if (!snap.title || !snap.body) {
      throw new CmsError(400, 'That version is incomplete and cannot be restored.');
    }
    const cta = safeCtaUrl(snap.cta_url);
    if (cta === undefined) {
      throw new CmsError(400, 'That version has an invalid button link and cannot be restored.');
    }
    const mediaId = snap.media_id ? toId(snap.media_id) : null;
    await assertMediaPublishable(client, mediaId);

    const restoredOrder = Number.isInteger(snap.display_order) && snap.display_order >= 1
      ? snap.display_order
      : section.display_order;
    const restoredVisible = typeof snap.is_visible === 'boolean' ? snap.is_visible : section.is_visible;

    const { rows } = await client.query(
      `UPDATE cms_sections
          SET draft_title = $2, draft_body = $3, draft_cta_label = $4, draft_cta_url = $5,
              draft_media_id = $6, draft_display_order = $7, draft_is_visible = $8,
              published_title = $2, published_body = $3, published_cta_label = $4, published_cta_url = $5,
              published_media_id = $6, display_order = $7, is_visible = $8,
              published_at = NOW(), published_by = $9, updated_by = $9,
              version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [section.id, snap.title, snap.body, snap.cta_label || null, cta,
        mediaId, restoredOrder, restoredVisible, req.user.id]
    );
    const updated = rows[0];
    const fullSnap = snapshotOf(updated, 'published');
    await client.query(
      `INSERT INTO cms_revisions (section_id, revision_kind, snapshot_json, saved_by, revision_note, section_version)
       VALUES ($1, 'rollback', $2, $3, $4, $5)`,
      [updated.id, JSON.stringify(fullSnap), req.user.id, `Rolled back to revision #${revisionId}`, updated.version_number]
    );
    await logAudit(req, 'CMS_ROLLBACK', 'cms_sections', updated.id,
      { revision_id: revisionId, version: updated.version_number }, client);
    return updated;
  });
}

async function getSectionHistory(key, page = 1, pageSize = 20) {
  const k = String(key || '').slice(0, 150);
  const [slug, sectionKey] = k.includes('.') ? k.split('.', 2) : [null, null];
  const { rows: secRows } = await db.query(
    `SELECT * FROM cms_sections
      WHERE id::text = $1 OR (page_slug = $2 AND section_key = $3)
      LIMIT 1`,
    [k, slug, sectionKey]
  );
  const section = secRows[0] || null;
  if (!section) return null;

  const p = Math.max(1, Number.parseInt(page, 10) || 1);
  const offset = (p - 1) * pageSize;
  const { rows: revisions } = await db.query(
    `SELECT r.*, u.full_name AS saved_by_name
       FROM cms_revisions r
       LEFT JOIN users u ON u.id = r.saved_by
      WHERE r.section_id = $1
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT $2 OFFSET $3`,
    [section.id, pageSize + 1, offset]
  );
  return {
    section,
    revisions: revisions.slice(0, pageSize),
    page: p,
    hasMore: revisions.length > pageSize,
  };
}

async function getSectionForPreview(key) {
  const k = String(key || '').slice(0, 150);
  const [slug, sectionKey] = k.includes('.') ? k.split('.', 2) : [null, null];
  const { rows } = await db.query(
    `SELECT s.*, pm.alt_text AS draft_media_alt
       FROM cms_sections s
       LEFT JOIN publishable_media pm ON pm.id = s.draft_media_id
      WHERE (s.id::text = $1 OR (s.page_slug = $2 AND s.section_key = $3))
        AND s.is_archived = FALSE
      LIMIT 1`,
    [k, slug, sectionKey]
  );
  return rows[0] || null;
}

module.exports = {
  SUPPORTED_SLOTS,
  CmsError,
  listSections,
  listEligibleMedia,
  availableSlots,
  createSection,
  saveDraft,
  moveDraftOrder,
  publishSection,
  unpublishSection,
  archiveSection,
  rollbackSection,
  getSectionHistory,
  getSectionForPreview,
  safeCtaUrl,
};
