'use strict';

/**
 * cmsBusinesses.js — Publication-safe business/project profile management.
 *
 * Working columns (name, summary, pillar_id, province_or_area, start_date,
 * sustainability_status, sustainability_notes, public_latitude/longitude,
 * draft_media_id, draft_is_public, is_active, display_order) hold the draft.
 * Public routes read ONLY published_* columns (never the working columns, not
 * even as a fallback) when is_public = TRUE AND published_at IS NOT NULL.
 * is_active still drives the internal field-app project list right away; the
 * public site uses published_is_active.
 */

const db = require('../config/db');
const { logAudit } = require('../middleware/audit');

class BusinessError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function toId(raw) {
  const n = Number.parseInt(String(raw || ''), 10);
  return Number.isInteger(n) && n > 0 && String(n) === String(raw).trim() ? n : null;
}

function parseCoord(raw, min, max, label) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new BusinessError(400, `${label} must be between ${min} and ${max}.`);
  }
  return Number(n.toFixed(5));
}

function parseDate(raw) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new BusinessError(400, 'Start date must be YYYY-MM-DD.');
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) {
    throw new BusinessError(400, 'Enter a valid start date.');
  }
  return s;
}

function parseInput(body, isCreate = false) {
  const b = body || {};
  const recordKind = b.record_kind === 'project' ? 'project' : 'business';
  const pillarId = toId(b.pillar_id);
  if (!pillarId) throw new BusinessError(400, 'Choose a valid pillar.');
  const name = String(b.name || '').trim().slice(0, 150);
  if (!name) throw new BusinessError(400, 'Name is required.');
  const area = String(b.province_or_area || '').trim().slice(0, 120);
  if (!area) throw new BusinessError(400, 'Province or area is required.');
  const summary = String(b.summary || '').trim().slice(0, 4000);
  if (!summary) throw new BusinessError(400, 'Summary is required.');
  let slug = String(b.slug || '').trim().toLowerCase().slice(0, 80);
  if (isCreate && !slug) {
    slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  }
  if (isCreate && !/^[a-z0-9-]+$/.test(slug)) {
    throw new BusinessError(400, 'Slug may only contain lowercase letters, numbers, and hyphens.');
  }
  const startDate = parseDate(b.start_date);
  const sustainabilityStatus = String(b.sustainability_status || '').trim().slice(0, 80) || null;
  const sustainabilityNotes = String(b.sustainability_notes || '').trim().slice(0, 2000) || null;
  const lat = parseCoord(b.public_latitude, -90, 90, 'Public latitude');
  const lng = parseCoord(b.public_longitude, -180, 180, 'Public longitude');
  if ((lat === null) !== (lng === null)) {
    throw new BusinessError(400, 'Provide both public latitude and longitude, or leave both blank.');
  }
  const rawMedia = b.media_id !== undefined ? String(b.media_id).trim() : '';
  const mediaId = rawMedia ? toId(rawMedia) : null;
  if (rawMedia && !mediaId) throw new BusinessError(400, 'Invalid image selection.');
  // The create form has no "active" box (new rows start active). On the edit
  // form an unticked checkbox sends nothing, which must mean inactive.
  const isActive = isCreate && b.is_active === undefined
    ? true
    : (b.is_active === 'on' || b.is_active === 'true' || b.is_active === true);
  const draftIsPublic = b.draft_is_public === 'on' || b.draft_is_public === 'true' || b.draft_is_public === true;
  const displayOrder = Math.min(999, Math.max(1, Number.parseInt(b.display_order, 10) || 1));

  return {
    record_kind: recordKind,
    pillar_id: pillarId,
    slug,
    name,
    province_or_area: area,
    summary,
    start_date: startDate,
    sustainability_status: sustainabilityStatus,
    sustainability_notes: sustainabilityNotes,
    public_latitude: lat,
    public_longitude: lng,
    draft_media_id: mediaId,
    is_active: isActive,
    draft_is_public: draftIsPublic,
    display_order: displayOrder,
  };
}

function snapshotDraft(row) {
  return {
    pillar_id: row.pillar_id,
    record_kind: row.record_kind,
    name: row.name,
    province_or_area: row.province_or_area,
    summary: row.summary,
    start_date: row.start_date ? new Date(row.start_date).toISOString().slice(0, 10) : null,
    sustainability_status: row.sustainability_status,
    sustainability_notes: row.sustainability_notes,
    public_latitude: row.public_latitude !== null ? Number(row.public_latitude) : null,
    public_longitude: row.public_longitude !== null ? Number(row.public_longitude) : null,
    media_id: row.draft_media_id,
    is_active: row.is_active,
    is_public: row.draft_is_public,
    display_order: row.display_order,
  };
}

function snapshotPublished(row) {
  return {
    pillar_id: row.published_pillar_id,
    record_kind: row.record_kind,
    name: row.published_name,
    province_or_area: row.published_area,
    summary: row.published_summary,
    start_date: row.published_start_date ? new Date(row.published_start_date).toISOString().slice(0, 10) : null,
    sustainability_status: row.published_sustainability_status,
    sustainability_notes: row.published_sustainability_notes,
    public_latitude: row.published_latitude !== null ? Number(row.published_latitude) : null,
    public_longitude: row.published_longitude !== null ? Number(row.published_longitude) : null,
    media_id: row.published_media_id,
    is_active: row.published_is_active,
    is_public: row.is_public,
    display_order: row.published_display_order,
  };
}

async function assertMediaPublishable(client, mediaId) {
  if (!mediaId) return;
  const { rows } = await client.query('SELECT id FROM publishable_media WHERE id = $1', [mediaId]);
  if (!rows.length) {
    throw new BusinessError(409, 'The selected image is not approved and consented for public use.');
  }
}

async function assertPillarValid(client, pillarId) {
  const { rows } = await client.query('SELECT id FROM pillars WHERE id = $1', [pillarId]);
  if (!rows.length) throw new BusinessError(400, 'Chosen pillar does not exist.');
}

// Field entries point at projects_businesses through project_id. Deleting a profile that has entries
// would orphan reported results, so deletion is refused (409) and staff are told to unpublish or mark
// the profile inactive instead.
async function hasFieldEntryReferences(client, id) {
  const { rows } = await client.query('SELECT 1 FROM field_entries WHERE project_id = $1 LIMIT 1', [id]);
  return rows.length > 0;
}

async function listBusinesses() {
  const { rows } = await db.query(
    `SELECT pb.*, p.name AS pillar_name, pp.name AS published_pillar_name,
            pu.full_name AS published_by_name, uu.full_name AS updated_by_name,
            (SELECT fe.active_employees FROM field_entries fe
              WHERE fe.project_id = pb.id AND fe.entry_type = 'business_metrics'
                AND fe.review_status = 'approved' AND fe.active_employees IS NOT NULL
              ORDER BY fe.entry_date DESC, fe.approved_at DESC LIMIT 1) AS computed_employees
       FROM projects_businesses pb
       JOIN pillars p ON p.id = pb.pillar_id
       LEFT JOIN pillars pp ON pp.id = pb.published_pillar_id
       LEFT JOIN users pu ON pu.id = pb.published_by
       LEFT JOIN users uu ON uu.id = pb.updated_by
      ORDER BY pb.record_kind, pb.display_order, pb.name`
  );
  return rows;
}

async function getBusinessForPreview(idRaw) {
  const id = toId(idRaw);
  if (!id) return null;
  const { rows } = await db.query(
    `SELECT pb.*, p.name AS pillar_name, pm.alt_text AS draft_media_alt,
            (SELECT fe.active_employees FROM field_entries fe
              WHERE fe.project_id = pb.id AND fe.entry_type = 'business_metrics'
                AND fe.review_status = 'approved' AND fe.active_employees IS NOT NULL
              ORDER BY fe.entry_date DESC, fe.approved_at DESC LIMIT 1) AS computed_employees
       FROM projects_businesses pb
       JOIN pillars p ON p.id = pb.pillar_id
       LEFT JOIN publishable_media pm ON pm.id = pb.draft_media_id
      WHERE pb.id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function createBusiness(req, body) {
  const v = parseInput(body, true);
  return db.withTransaction(async (client) => {
    await assertPillarValid(client, v.pillar_id);
    await assertMediaPublishable(client, v.draft_media_id);
    let row;
    try {
      const { rows } = await client.query(
        `INSERT INTO projects_businesses
           (pillar_id, record_kind, slug, name, province_or_area, summary, start_date,
            sustainability_status, sustainability_notes, public_latitude, public_longitude,
            draft_media_id, is_active, is_public, draft_is_public, display_order, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, FALSE, $14, $15, $16)
         RETURNING *`,
        [v.pillar_id, v.record_kind, v.slug, v.name, v.province_or_area, v.summary, v.start_date,
          v.sustainability_status, v.sustainability_notes, v.public_latitude, v.public_longitude,
          v.draft_media_id, v.is_active, v.draft_is_public, v.display_order, req.user.id]
      );
      row = rows[0];
    } catch (err) {
      if (err.code === '23505') throw new BusinessError(409, 'A project or business with that slug already exists.');
      throw err;
    }
    await client.query(
      `INSERT INTO project_business_revisions
         (project_business_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
       VALUES ($1, 'create', $2, $3, 'Created draft profile', $4)`,
      [row.id, JSON.stringify(snapshotDraft(row)), req.user.id, row.version_number]
    );
    await logAudit(req, 'CMS_BUSINESS_CREATED', 'projects_businesses', row.id,
      { slug: row.slug, kind: row.record_kind, version: row.version_number }, client);
    return row;
  });
}

async function saveDraft(req, idRaw, body) {
  const id = toId(idRaw);
  if (!id) throw new BusinessError(404, 'That business or project');
  const v = parseInput(body, false);
  const expectedVersion = body && body.version_number !== undefined && String(body.version_number).trim() !== ''
    ? toId(body.version_number) : null;
  if (body && body.version_number !== undefined && String(body.version_number).trim() !== '' && !expectedVersion) {
    throw new BusinessError(400, 'Invalid version token. Reload the page.');
  }

  return db.withTransaction(async (client) => {
    const { rows: curRows } = await client.query('SELECT * FROM projects_businesses WHERE id = $1 FOR UPDATE', [id]);
    const current = curRows[0];
    if (!current) throw new BusinessError(404, 'That business or project');
    if (expectedVersion !== null && current.version_number !== expectedVersion) {
      throw new BusinessError(409, 'This profile was updated by someone else. Reload before saving.');
    }
    await assertPillarValid(client, v.pillar_id);
    if (v.pillar_id !== current.pillar_id && await hasFieldEntryReferences(client, id)) {
      throw new BusinessError(409, 'Cannot change pillar because field entries already reference this project/business.');
    }
    if (v.draft_media_id && v.draft_media_id !== current.draft_media_id) {
      await assertMediaPublishable(client, v.draft_media_id);
    }

    const { rows } = await client.query(
      `UPDATE projects_businesses
          SET pillar_id = $2, name = $3, province_or_area = $4, summary = $5, start_date = $6,
              sustainability_status = $7, sustainability_notes = $8,
              public_latitude = $9, public_longitude = $10,
              draft_media_id = $11, is_active = $12, draft_is_public = $13,
              display_order = $14, updated_by = $15, version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [id, v.pillar_id, v.name, v.province_or_area, v.summary, v.start_date,
        v.sustainability_status, v.sustainability_notes, v.public_latitude, v.public_longitude,
        v.draft_media_id, v.is_active, v.draft_is_public, v.display_order, req.user.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO project_business_revisions
         (project_business_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
       VALUES ($1, 'draft_save', $2, $3, 'Saved draft profile', $4)`,
      [updated.id, JSON.stringify(snapshotDraft(updated)), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_BUSINESS_DRAFT_SAVED', 'projects_businesses', updated.id,
      { version: updated.version_number }, client);
    return updated;
  });
}

async function publishBusiness(req, idRaw, body) {
  const id = toId(idRaw);
  if (!id) throw new BusinessError(404, 'That business or project');
  const expectedVersion = body && body.version_number ? toId(body.version_number) : null;

  return db.withTransaction(async (client) => {
    const { rows: curRows } = await client.query('SELECT * FROM projects_businesses WHERE id = $1 FOR UPDATE', [id]);
    const current = curRows[0];
    if (!current) throw new BusinessError(404, 'That business or project');
    if (expectedVersion !== null && current.version_number !== expectedVersion) {
      throw new BusinessError(409, 'This profile changed. Reload before publishing.');
    }
    await assertMediaPublishable(client, current.draft_media_id);

    const { rows } = await client.query(
      `UPDATE projects_businesses
          SET published_name = name, published_summary = summary, published_pillar_id = pillar_id,
              published_area = province_or_area, published_start_date = start_date,
              published_sustainability_status = sustainability_status,
              published_sustainability_notes = sustainability_notes,
              published_latitude = public_latitude, published_longitude = public_longitude,
              published_media_id = draft_media_id, is_public = draft_is_public,
              published_is_active = is_active, published_display_order = display_order,
              published_at = NOW(), published_by = $2, version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [id, req.user.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO project_business_revisions
         (project_business_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
       VALUES ($1, 'publish', $2, $3, 'Published profile', $4)`,
      [updated.id, JSON.stringify(snapshotPublished(updated)), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_BUSINESS_PUBLISHED', 'projects_businesses', updated.id,
      { is_public: updated.is_public, version: updated.version_number }, client);
    return updated;
  });
}

async function unpublishBusiness(req, idRaw, body) {
  const id = toId(idRaw);
  if (!id) throw new BusinessError(404, 'That business or project');
  const expectedVersion = body && body.version_number ? toId(body.version_number) : null;

  return db.withTransaction(async (client) => {
    const { rows: curRows } = await client.query('SELECT * FROM projects_businesses WHERE id = $1 FOR UPDATE', [id]);
    const current = curRows[0];
    if (!current) throw new BusinessError(404, 'That business or project');
    if (expectedVersion !== null && current.version_number !== expectedVersion) {
      throw new BusinessError(409, 'This profile changed. Reload before unpublishing.');
    }
    const { rows } = await client.query(
      `UPDATE projects_businesses
          SET is_public = FALSE, published_at = NULL, published_by = NULL,
              published_name = NULL, published_summary = NULL, published_pillar_id = NULL,
              published_area = NULL, published_start_date = NULL,
              published_sustainability_status = NULL, published_sustainability_notes = NULL,
              published_latitude = NULL, published_longitude = NULL, published_media_id = NULL,
              published_is_active = NULL, published_display_order = NULL,
              version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO project_business_revisions
         (project_business_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
       VALUES ($1, 'unpublish', $2, $3, 'Unpublished profile', $4)`,
      [updated.id, JSON.stringify(snapshotDraft(updated)), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_BUSINESS_UNPUBLISHED', 'projects_businesses', updated.id,
      { version: updated.version_number }, client);
    return updated;
  });
}

async function getHistory(idRaw, page = 1, pageSize = 20) {
  const id = toId(idRaw);
  if (!id) return null;
  const { rows: bRows } = await db.query('SELECT * FROM projects_businesses WHERE id = $1', [id]);
  if (!bRows.length) return null;
  const p = Math.max(1, Number.parseInt(page, 10) || 1);
  const { rows: revisions } = await db.query(
    `SELECT r.*, u.full_name AS saved_by_name
       FROM project_business_revisions r
       LEFT JOIN users u ON u.id = r.saved_by
      WHERE r.project_business_id = $1
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT $2 OFFSET $3`,
    [id, pageSize + 1, (p - 1) * pageSize]
  );
  return {
    business: bRows[0],
    revisions: revisions.slice(0, pageSize),
    page: p,
    hasMore: revisions.length > pageSize,
  };
}

async function rollbackBusiness(req, idRaw, revisionIdRaw, body) {
  const id = toId(idRaw);
  const revisionId = toId(revisionIdRaw);
  if (!id || !revisionId) throw new BusinessError(404, 'That version');
  const expectedVersion = body && body.version_number ? toId(body.version_number) : null;

  return db.withTransaction(async (client) => {
    const { rows: curRows } = await client.query('SELECT * FROM projects_businesses WHERE id = $1 FOR UPDATE', [id]);
    const current = curRows[0];
    if (!current) throw new BusinessError(404, 'That business or project');
    if (expectedVersion !== null && current.version_number !== expectedVersion) {
      throw new BusinessError(409, 'This profile changed. Reload before restoring.');
    }
    const { rows: revRows } = await client.query(
      'SELECT snapshot_json FROM project_business_revisions WHERE id = $1 AND project_business_id = $2',
      [revisionId, id]
    );
    if (!revRows.length) throw new BusinessError(404, 'That version');
    const s = revRows[0].snapshot_json || {};
    if (!s.name || !s.summary || !s.pillar_id) {
      throw new BusinessError(400, 'That snapshot is incomplete and cannot be restored.');
    }
    if (s.pillar_id !== current.pillar_id && await hasFieldEntryReferences(client, id)) {
      throw new BusinessError(409, 'Cannot restore a different pillar because field entries reference this record.');
    }
    const mediaId = s.media_id ? toId(s.media_id) : null;
    await assertMediaPublishable(client, mediaId);

    const { rows } = await client.query(
      `UPDATE projects_businesses
          SET pillar_id = $2, name = $3, province_or_area = $4, summary = $5, start_date = $6,
              sustainability_status = $7, sustainability_notes = $8,
              public_latitude = $9, public_longitude = $10,
              draft_media_id = $11, draft_is_public = $12, display_order = $13, is_active = $15,
              published_pillar_id = $2, published_name = $3, published_area = $4, published_summary = $5,
              published_start_date = $6, published_sustainability_status = $7,
              published_sustainability_notes = $8, published_latitude = $9, published_longitude = $10,
              published_media_id = $11, is_public = $12,
              published_display_order = $13, published_is_active = $15,
              published_at = NOW(), published_by = $14, updated_by = $14,
              version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [id, s.pillar_id, s.name, s.province_or_area, s.summary, s.start_date || null,
        s.sustainability_status || null, s.sustainability_notes || null,
        s.public_latitude ?? null, s.public_longitude ?? null,
        mediaId, s.is_public !== false, s.display_order || current.display_order, req.user.id,
        s.is_active === undefined || s.is_active === null ? current.is_active : s.is_active !== false]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO project_business_revisions
         (project_business_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
       VALUES ($1, 'rollback', $2, $3, $4, $5)`,
      [updated.id, JSON.stringify(snapshotPublished(updated)), req.user.id, `Rolled back to revision #${revisionId}`, updated.version_number]
    );
    await logAudit(req, 'CMS_BUSINESS_ROLLBACK', 'projects_businesses', updated.id,
      { revision_id: revisionId, version: updated.version_number }, client);
    return updated;
  });
}

// Deleting a profile that is already public needs publish permission (the route passes canPublish).
// The row is locked first so a concurrent publish can't race the delete.
async function deleteBusiness(req, idRaw, canPublish) {
  const id = toId(idRaw);
  if (!id) throw new BusinessError(404, 'That business or project');
  return db.withTransaction(async (client) => {
    const { rows } = await client.query('SELECT * FROM projects_businesses WHERE id = $1 FOR UPDATE', [id]);
    const current = rows[0];
    if (!current) throw new BusinessError(404, 'That business or project');
    if (current.is_public && !canPublish) {
      throw new BusinessError(403, 'Publish permission is required to delete a public business or project.');
    }
    if (await hasFieldEntryReferences(client, id)) {
      throw new BusinessError(409, 'Cannot delete because field entries reference this record. Unpublish or mark it inactive instead.');
    }
    await client.query('DELETE FROM projects_businesses WHERE id = $1', [id]);
    await logAudit(req, 'CMS_BUSINESS_DELETED', 'projects_businesses', id, { slug: current.slug }, client);
  });
}

module.exports = {
  BusinessError,
  listBusinesses,
  getBusinessForPreview,
  createBusiness,
  saveDraft,
  publishBusiness,
  unpublishBusiness,
  getHistory,
  rollbackBusiness,
  deleteBusiness,
};
