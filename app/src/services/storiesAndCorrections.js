'use strict';

/**
 * storiesAndCorrections.js — Editorial story drafts/publication (reusing
 * story-type field_entries) and pending result corrections (keeping the prior
 * approved entry live until a field:review_all reviewer approves).
 */

const db = require('../config/db');
const { logAudit } = require('../middleware/audit');

class StoryCorrectionError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function toId(raw) {
  const n = Number.parseInt(String(raw || ''), 10);
  return Number.isInteger(n) && n > 0 && String(n) === String(raw).trim() ? n : null;
}

function toNonNegInt(raw, label) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  const n = Number.parseInt(s, 10);
  if (!Number.isInteger(n) || n < 0 || String(n) !== s) {
    throw new StoryCorrectionError(400, `${label} must be a whole number 0 or greater.`);
  }
  return n;
}

function toNonNegNum(raw, label) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) {
    throw new StoryCorrectionError(400, `${label} must be 0 or greater.`);
  }
  return Number(n.toFixed(2));
}

function parseDate(raw) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new StoryCorrectionError(400, 'Entry date must be YYYY-MM-DD.');
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) {
    throw new StoryCorrectionError(400, 'Enter a valid entry date.');
  }
  return s;
}

function storySnapshot(se, kind = 'draft') {
  return {
    pillar_id: se.pillar_id,
    project_id: se.project_id,
    title: kind === 'published' ? se.published_title : se.draft_title,
    body: kind === 'published' ? se.published_body : se.draft_body,
    media_id: kind === 'published' ? se.published_media_id : se.draft_media_id,
    is_public: kind === 'published' ? se.published_is_public : se.draft_is_public,
  };
}

async function assertMediaPublishable(client, mediaId) {
  if (!mediaId) return;
  const { rows } = await client.query('SELECT id FROM publishable_media WHERE id = $1', [mediaId]);
  if (!rows.length) {
    throw new StoryCorrectionError(409, 'The selected image is not approved and consented for public use.');
  }
}

// Publication gate for stories. The source entry must be a story, approved by a reviewer, marked
// public, and consent_website_ready() must be true (every identifiable person covered, nothing
// withdrawn). FOR SHARE blocks a concurrent edit while we check.
async function assertStoryConsentAndApproval(client, entryId) {
  const { rows } = await client.query(
    `SELECT fe.id, fe.entry_type, fe.review_status, fe.is_public,
            consent_website_ready(fe.id, NULL) AS consent_ok
       FROM field_entries fe
      WHERE fe.id = $1
      FOR SHARE`,
    [entryId]
  );
  const fe = rows[0];
  if (!fe || fe.entry_type !== 'story') throw new StoryCorrectionError(404, 'That story entry');
  if (fe.review_status !== 'approved') {
    throw new StoryCorrectionError(409, 'The source story entry must be approved before publishing.');
  }
  if (!fe.is_public || !fe.consent_ok) {
    throw new StoryCorrectionError(409, 'This story does not have complete, active website consent coverage.');
  }
  return fe;
}

async function listStories() {
  const { rows } = await db.query(
    `SELECT fe.id AS field_entry_id, fe.entry_date, fe.review_status, fe.is_public AS source_is_public,
            fe.pillar_id AS source_pillar_id, fe.project_id AS source_project_id,
            fe.notes AS source_notes, fe.version_number AS source_version,
            p.name AS pillar_name, pb.name AS project_name,
            consent_website_ready(fe.id, NULL) AS consent_ok,
            se.id AS edition_id, se.draft_title, se.draft_body, se.draft_media_id, se.draft_is_public,
            se.published_title, se.published_body, se.published_media_id, se.published_is_public,
            se.published_at, se.version_number AS edition_version
       FROM field_entries fe
       JOIN pillars p ON p.id = fe.pillar_id
       LEFT JOIN projects_businesses pb ON pb.id = fe.project_id
       LEFT JOIN story_editions se ON se.field_entry_id = fe.id
      WHERE fe.entry_type = 'story'
      ORDER BY fe.entry_date DESC, fe.id DESC
      LIMIT 100`
  );
  return rows;
}

async function saveStoryDraft(req, entryIdRaw, body) {
  const entryId = toId(entryIdRaw);
  if (!entryId) throw new StoryCorrectionError(404, 'That story entry');
  const title = String((body && body.title) || '').trim().slice(0, 200);
  const storyBody = String((body && body.body) || '').trim().slice(0, 10000);
  if (!title || !storyBody) throw new StoryCorrectionError(400, 'Story title and text are required.');
  const pillarId = body && body.pillar_id ? toId(body.pillar_id) : null;
  const rawMedia = body && body.media_id !== undefined ? String(body.media_id).trim() : '';
  const mediaId = rawMedia ? toId(rawMedia) : null;
  if (rawMedia && !mediaId) throw new StoryCorrectionError(400, 'Invalid image selection.');
  const draftIsPublic = body && (body.draft_is_public === 'on' || body.draft_is_public === 'true' || body.draft_is_public === true);
  const expectedVersion = body && body.version_number ? toId(body.version_number) : null;

  return db.withTransaction(async (client) => {
    const { rows: feRows } = await client.query('SELECT * FROM field_entries WHERE id = $1 FOR SHARE', [entryId]);
    const fe = feRows[0];
    if (!fe || fe.entry_type !== 'story') throw new StoryCorrectionError(404, 'That story entry');
    if (mediaId) await assertMediaPublishable(client, mediaId);

    const effectivePillar = pillarId || fe.pillar_id;
    const { rows: seRows } = await client.query(
      'SELECT * FROM story_editions WHERE field_entry_id = $1 FOR UPDATE',
      [entryId]
    );
    let updated;
    if (!seRows.length) {
      const { rows } = await client.query(
        `INSERT INTO story_editions
           (field_entry_id, pillar_id, project_id, draft_title, draft_body, draft_media_id, draft_is_public, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [entryId, effectivePillar, fe.project_id, title, storyBody, mediaId, draftIsPublic, req.user.id]
      );
      updated = rows[0];
      await client.query(
        `INSERT INTO story_revisions (story_edition_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
         VALUES ($1, 'create', $2, $3, 'Created story draft', $4)`,
        [updated.id, JSON.stringify(storySnapshot(updated, 'draft')), req.user.id, updated.version_number]
      );
    } else {
      const current = seRows[0];
      if (expectedVersion !== null && current.version_number !== expectedVersion) {
        throw new StoryCorrectionError(409, 'This story draft changed. Reload before saving.');
      }
      const { rows } = await client.query(
        `UPDATE story_editions
            SET pillar_id = $2, draft_title = $3, draft_body = $4, draft_media_id = $5,
                draft_is_public = $6, updated_by = $7, version_number = version_number + 1
          WHERE id = $1
          RETURNING *`,
        [current.id, effectivePillar, title, storyBody, mediaId, draftIsPublic, req.user.id]
      );
      updated = rows[0];
      await client.query(
        `INSERT INTO story_revisions (story_edition_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
         VALUES ($1, 'draft_save', $2, $3, 'Saved story draft', $4)`,
        [updated.id, JSON.stringify(storySnapshot(updated, 'draft')), req.user.id, updated.version_number]
      );
    }
    await logAudit(req, 'CMS_STORY_DRAFT_SAVED', 'story_editions', updated.id,
      { field_entry_id: entryId, version: updated.version_number }, client);
    return updated;
  });
}

async function getStoryForPreview(entryIdRaw) {
  const entryId = toId(entryIdRaw);
  if (!entryId) return null;
  const { rows } = await db.query(
    `SELECT se.*, fe.review_status, fe.is_public AS source_is_public,
            consent_website_ready(fe.id, NULL) AS consent_ok,
            p.name AS pillar_name, pm.alt_text AS draft_media_alt
       FROM story_editions se
       JOIN field_entries fe ON fe.id = se.field_entry_id
       JOIN pillars p ON p.id = se.pillar_id
       LEFT JOIN publishable_media pm ON pm.id = se.draft_media_id
      WHERE se.field_entry_id = $1`,
    [entryId]
  );
  return rows[0] || null;
}

async function publishStory(req, entryIdRaw, body) {
  const entryId = toId(entryIdRaw);
  if (!entryId) throw new StoryCorrectionError(404, 'That story entry');
  const expectedVersion = body && body.version_number ? toId(body.version_number) : null;

  return db.withTransaction(async (client) => {
    await assertStoryConsentAndApproval(client, entryId);
    const { rows: seRows } = await client.query(
      'SELECT * FROM story_editions WHERE field_entry_id = $1 FOR UPDATE',
      [entryId]
    );
    const current = seRows[0];
    if (!current) throw new StoryCorrectionError(400, 'Save a story draft before publishing.');
    if (expectedVersion !== null && current.version_number !== expectedVersion) {
      throw new StoryCorrectionError(409, 'This story changed. Reload before publishing.');
    }
    await assertMediaPublishable(client, current.draft_media_id);

    const { rows } = await client.query(
      `UPDATE story_editions
          SET published_title = draft_title, published_body = draft_body,
              published_media_id = draft_media_id, published_is_public = draft_is_public,
              published_at = NOW(), published_by = $2, version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [current.id, req.user.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO story_revisions (story_edition_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
       VALUES ($1, 'publish', $2, $3, 'Published story', $4)`,
      [updated.id, JSON.stringify(storySnapshot(updated, 'published')), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_STORY_PUBLISHED', 'story_editions', updated.id,
      { field_entry_id: entryId, version: updated.version_number }, client);
    return updated;
  });
}

async function unpublishStory(req, entryIdRaw, body) {
  const entryId = toId(entryIdRaw);
  if (!entryId) throw new StoryCorrectionError(404, 'That story entry');
  const expectedVersion = body && body.version_number ? toId(body.version_number) : null;

  return db.withTransaction(async (client) => {
    const { rows: seRows } = await client.query(
      'SELECT * FROM story_editions WHERE field_entry_id = $1 FOR UPDATE',
      [entryId]
    );
    const current = seRows[0];
    if (!current) throw new StoryCorrectionError(404, 'That story edition');
    if (expectedVersion !== null && current.version_number !== expectedVersion) {
      throw new StoryCorrectionError(409, 'This story changed. Reload before unpublishing.');
    }
    const { rows } = await client.query(
      `UPDATE story_editions
          SET published_title = NULL, published_body = NULL, published_media_id = NULL,
              published_is_public = FALSE, published_at = NULL, published_by = NULL,
              version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [current.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO story_revisions (story_edition_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
       VALUES ($1, 'unpublish', $2, $3, 'Unpublished story', $4)`,
      [updated.id, JSON.stringify(storySnapshot(updated, 'draft')), req.user.id, updated.version_number]
    );
    await logAudit(req, 'CMS_STORY_UNPUBLISHED', 'story_editions', updated.id,
      { field_entry_id: entryId, version: updated.version_number }, client);
    return updated;
  });
}

async function getStoryHistory(entryIdRaw, page = 1, pageSize = 20) {
  const entryId = toId(entryIdRaw);
  if (!entryId) return null;
  const { rows: seRows } = await db.query('SELECT * FROM story_editions WHERE field_entry_id = $1', [entryId]);
  if (!seRows.length) return null;
  const se = seRows[0];
  const p = Math.max(1, Number.parseInt(page, 10) || 1);
  const { rows: revisions } = await db.query(
    `SELECT r.*, u.full_name AS saved_by_name
       FROM story_revisions r
       LEFT JOIN users u ON u.id = r.saved_by
      WHERE r.story_edition_id = $1
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT $2 OFFSET $3`,
    [se.id, pageSize + 1, (p - 1) * pageSize]
  );
  return { edition: se, revisions: revisions.slice(0, pageSize), page: p, hasMore: revisions.length > pageSize };
}

async function rollbackStory(req, entryIdRaw, revisionIdRaw, body) {
  const entryId = toId(entryIdRaw);
  const revisionId = toId(revisionIdRaw);
  if (!entryId || !revisionId) throw new StoryCorrectionError(404, 'That story version');
  const expectedVersion = body && body.version_number ? toId(body.version_number) : null;

  return db.withTransaction(async (client) => {
    await assertStoryConsentAndApproval(client, entryId);
    const { rows: seRows } = await client.query(
      'SELECT * FROM story_editions WHERE field_entry_id = $1 FOR UPDATE',
      [entryId]
    );
    const current = seRows[0];
    if (!current) throw new StoryCorrectionError(404, 'That story edition');
    if (expectedVersion !== null && current.version_number !== expectedVersion) {
      throw new StoryCorrectionError(409, 'This story changed. Reload before restoring.');
    }
    const { rows: revRows } = await client.query(
      'SELECT snapshot_json FROM story_revisions WHERE id = $1 AND story_edition_id = $2',
      [revisionId, current.id]
    );
    if (!revRows.length) throw new StoryCorrectionError(404, 'That story version');
    const s = revRows[0].snapshot_json || {};
    if (!s.title || !s.body) throw new StoryCorrectionError(400, 'That version is incomplete.');
    const mediaId = s.media_id ? toId(s.media_id) : null;
    await assertMediaPublishable(client, mediaId);

    const { rows } = await client.query(
      `UPDATE story_editions
          SET draft_title = $2, draft_body = $3, draft_media_id = $4, draft_is_public = $5,
              published_title = $2, published_body = $3, published_media_id = $4, published_is_public = $5,
              published_at = NOW(), published_by = $6, updated_by = $6,
              version_number = version_number + 1
        WHERE id = $1
        RETURNING *`,
      [current.id, s.title, s.body, mediaId, s.is_public !== false, req.user.id]
    );
    const updated = rows[0];
    await client.query(
      `INSERT INTO story_revisions (story_edition_id, revision_kind, snapshot_json, saved_by, revision_note, entity_version)
       VALUES ($1, 'rollback', $2, $3, $4, $5)`,
      [updated.id, JSON.stringify(storySnapshot(updated, 'published')), req.user.id, `Rolled back to revision #${revisionId}`, updated.version_number]
    );
    await logAudit(req, 'CMS_STORY_ROLLBACK', 'story_editions', updated.id,
      { field_entry_id: entryId, revision_id: revisionId, version: updated.version_number }, client);
    return updated;
  });
}

// Public query. Approval, is_public and consent are checked again at read time, not just at publish
// time, so withdrawing consent removes a published story immediately without anyone having to
// unpublish it. Only the published_* copy is read, never the draft.
async function getPublishedStories(dbSlugList) {
  const { rows } = await db.query(
    `SELECT se.id, se.published_title AS title, se.published_body AS body,
            se.published_at, p.slug AS pillar_slug, p.name AS pillar_name,
            pm.id AS media_id, pm.alt_text AS media_alt
       FROM story_editions se
       JOIN field_entries fe ON fe.id = se.field_entry_id
       JOIN pillars p ON p.id = se.pillar_id
       LEFT JOIN publishable_media pm ON pm.id = se.published_media_id
      WHERE se.published_at IS NOT NULL
        AND se.published_is_public = TRUE
        AND fe.entry_type = 'story'
        AND fe.review_status = 'approved'
        AND fe.is_public = TRUE
        AND consent_website_ready(fe.id, NULL)
        AND p.slug = ANY($1::text[])
      ORDER BY se.published_at DESC, se.id DESC
      LIMIT 20`,
    [dbSlugList]
  );
  return rows;
}

// ---------------------------------------------------------------------------
// Result corrections (pending approval; prior approved entry stays live)
// ---------------------------------------------------------------------------
async function listCorrections() {
  const [entriesRes, corrRes] = await Promise.all([
    db.query(
      `SELECT fe.id, fe.entry_type, fe.entry_date, fe.units_count, fe.people_served,
              fe.active_employees, fe.hours_worked, fe.version_number,
              p.name AS pillar_name, pb.name AS project_name
         FROM field_entries fe
         JOIN pillars p ON p.id = fe.pillar_id
         LEFT JOIN projects_businesses pb ON pb.id = fe.project_id
        WHERE fe.review_status = 'approved'
          AND fe.entry_type IN ('wash_station', 'school_fees', 'food_support', 'people_served', 'business_metrics')
        ORDER BY fe.entry_date DESC, fe.id DESC
        LIMIT 100`
    ),
    db.query(
      `SELECT c.*, fe.entry_type, fe.entry_date AS current_entry_date,
              fe.units_count AS current_units_count, fe.people_served AS current_people_served,
              fe.active_employees AS current_active_employees, fe.hours_worked AS current_hours_worked,
              fe.version_number AS current_entry_version,
              pu.full_name AS proposed_by_name, ru.full_name AS reviewed_by_name
         FROM field_entry_corrections c
         JOIN field_entries fe ON fe.id = c.field_entry_id
         LEFT JOIN users pu ON pu.id = c.proposed_by
         LEFT JOIN users ru ON ru.id = c.reviewed_by
        ORDER BY (c.status = 'pending') DESC, c.created_at DESC, c.id DESC
        LIMIT 100`
    ),
  ]);
  return { approvedEntries: entriesRes.rows, corrections: corrRes.rows };
}

async function proposeCorrection(req, entryIdRaw, body) {
  const entryId = toId(entryIdRaw);
  if (!entryId) throw new StoryCorrectionError(404, 'That field entry');
  const reason = String((body && body.reason) || '').trim().slice(0, 1000);
  if (!reason) throw new StoryCorrectionError(400, 'A reason for the correction is required.');
  const expectedVersion = toId(body && body.expected_entry_version);
  if (!expectedVersion) throw new StoryCorrectionError(400, 'Reload the entry before proposing a correction.');

  const entryDate = parseDate(body.entry_date);
  const unitsCount = toNonNegInt(body.units_count, 'Units count');
  const peopleServed = toNonNegInt(body.people_served, 'People served');
  const activeEmployees = toNonNegInt(body.active_employees, 'Active employees');
  const hoursWorked = toNonNegNum(body.hours_worked, 'Hours worked');

  return db.withTransaction(async (client) => {
    const { rows: feRows } = await client.query('SELECT * FROM field_entries WHERE id = $1 FOR SHARE', [entryId]);
    const fe = feRows[0];
    if (!fe || fe.review_status !== 'approved') {
      throw new StoryCorrectionError(404, 'That approved field entry');
    }
    if (fe.version_number !== expectedVersion) {
      throw new StoryCorrectionError(409, 'This field entry changed. Reload before proposing a correction.');
    }
    const { rows } = await client.query(
      `INSERT INTO field_entry_corrections
         (field_entry_id, expected_entry_version, proposed_entry_date, proposed_units_count,
          proposed_people_served, proposed_active_employees, proposed_hours_worked, reason, proposed_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [entryId, expectedVersion, entryDate || fe.entry_date,
        unitsCount !== null ? unitsCount : fe.units_count,
        peopleServed !== null ? peopleServed : fe.people_served,
        activeEmployees !== null ? activeEmployees : fe.active_employees,
        hoursWorked !== null ? hoursWorked : fe.hours_worked,
        reason, req.user.id]
    );
    await logAudit(req, 'FIELD_CORRECTION_PROPOSED', 'field_entry_corrections', rows[0].id,
      { field_entry_id: entryId, expected_version: expectedVersion }, client);
    return rows[0];
  });
}

// Applies a reviewer-approved correction. Both the correction and the entry are locked. The correction
// only applies if the entry is still approved and still at the version the correction was written
// against (expected_entry_version); otherwise a stale correction could overwrite newer data. The old
// numbers are saved in previous_json.
async function approveCorrection(req, correctionIdRaw) {
  const corrId = toId(correctionIdRaw);
  if (!corrId) throw new StoryCorrectionError(404, 'That correction');

  return db.withTransaction(async (client) => {
    const { rows: cRows } = await client.query(
      'SELECT * FROM field_entry_corrections WHERE id = $1 FOR UPDATE',
      [corrId]
    );
    const corr = cRows[0];
    if (!corr) throw new StoryCorrectionError(404, 'That correction');
    if (corr.status !== 'pending') {
      throw new StoryCorrectionError(409, 'This correction was already reviewed.');
    }
    const { rows: feRows } = await client.query(
      'SELECT * FROM field_entries WHERE id = $1 FOR UPDATE',
      [corr.field_entry_id]
    );
    const fe = feRows[0];
    if (!fe || fe.review_status !== 'approved') {
      throw new StoryCorrectionError(409, 'The source field entry is no longer approved.');
    }
    if (fe.version_number !== corr.expected_entry_version) {
      throw new StoryCorrectionError(409, 'The field entry changed after this correction was proposed. Propose a new correction.');
    }

    const previousJson = {
      entry_date: fe.entry_date,
      units_count: fe.units_count,
      people_served: fe.people_served,
      active_employees: fe.active_employees,
      hours_worked: fe.hours_worked,
      version_number: fe.version_number,
    };
    await client.query(
      `UPDATE field_entries
          SET entry_date = $2, units_count = $3, people_served = $4,
              active_employees = $5, hours_worked = $6,
              version_number = version_number + 1
        WHERE id = $1`,
      [fe.id, corr.proposed_entry_date || fe.entry_date,
        corr.proposed_units_count, corr.proposed_people_served,
        corr.proposed_active_employees, corr.proposed_hours_worked]
    );
    const { rows: updated } = await client.query(
      `UPDATE field_entry_corrections
          SET status = 'approved', previous_json = $2, reviewed_by = $3, reviewed_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [corr.id, JSON.stringify(previousJson), req.user.id]
    );
    await logAudit(req, 'FIELD_CORRECTION_APPROVED', 'field_entry_corrections', corr.id,
      { field_entry_id: fe.id }, client);
    return updated[0];
  });
}

async function rejectCorrection(req, correctionIdRaw, body) {
  const corrId = toId(correctionIdRaw);
  if (!corrId) throw new StoryCorrectionError(404, 'That correction');
  const note = String((body && body.review_note) || '').trim().slice(0, 1000) || 'Returned by reviewer';

  return db.withTransaction(async (client) => {
    const { rows: cRows } = await client.query(
      'SELECT * FROM field_entry_corrections WHERE id = $1 FOR UPDATE',
      [corrId]
    );
    const corr = cRows[0];
    if (!corr) throw new StoryCorrectionError(404, 'That correction');
    if (corr.status !== 'pending') {
      throw new StoryCorrectionError(409, 'This correction was already reviewed.');
    }
    const { rows: updated } = await client.query(
      `UPDATE field_entry_corrections
          SET status = 'rejected', review_note = $2, reviewed_by = $3, reviewed_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [corr.id, note, req.user.id]
    );
    await logAudit(req, 'FIELD_CORRECTION_REJECTED', 'field_entry_corrections', corr.id,
      { field_entry_id: corr.field_entry_id }, client);
    return updated[0];
  });
}

module.exports = {
  StoryCorrectionError,
  listStories,
  saveStoryDraft,
  getStoryForPreview,
  publishStory,
  unpublishStory,
  getStoryHistory,
  rollbackStory,
  getPublishedStories,
  listCorrections,
  proposeCorrection,
  approveCorrection,
  rejectCorrection,
};
