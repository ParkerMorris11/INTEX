// routes/admin/index.js
// The staff admin portal, mounted at /admin (Spencer's lane).
//
// Mounted in app.js:  app.use('/admin', fieldOnlyGuard, csrf.verify, require('./routes/admin'));
//
// Security model (RBAC spec section 2.3): every route below is protected on the
// SERVER. The sidebar hides links a person can't use, but hiding is only a
// convenience; the requirePermission() checks here are the real gate.
//   - whole router: requireLogin -> requireAnyAdmin -> fieldOnlyGuard
//     (field-only accounts get 403 on anything under /admin)
//   - each area: requirePermission('<key>') for the one key it needs
//
// Pages:
//   GET  /                         dashboard (counters shown by permission)
//   GET  /review                   field entry review queue        field:review_all
//   POST /review/:id/approve|return                                field:review_all
//   POST /review/:id/conflicts/keep-server  close a sync conflict   field:review_all
//   GET  /review/photos/:mediaId/file  private photo preview        field:review_all
//   POST /review/photos/:mediaId/publish|unpublish   field:review_all + (consent:manage | cms:publish)
//   GET  /crm                      inquiry list + filters           crm:view_general | crm:view_financials
//   POST /crm                      log an inquiry by hand (Create)  CRM edit rights
//   GET  /crm/export.csv           CSV export (audit-logged)        crm:view_financials
//   GET  /crm/:id                  one inquiry (Read)
//   POST /crm/:id/status|note|owner|triage|contact  (Update; read-only Viewer role gets 403)
//   POST /crm/:id/notes/:noteId/delete   delete one note            note author | crm:view_financials
//   POST /crm/:id/delete           delete an inquiry (Delete)       crm:view_financials (Master Admin)
//   GET  /consent, POST /consent/:id/withdraw                       consent:manage
//   GET  /site, POST /site/:key/draft (cms:edit), /publish + /rollback/:rev (cms:publish)
//   GET/POST /documents, /documents/:id, /documents/:id/delete      cms:edit (public switch: cms:publish)
//   GET  /users, /roles + create/assign/deactivate/reset MFA        roles:manage
//   POST /users/:id/reset-password (temporary password)             roles:manage
//        (no self-edits; only a Master Admin can grant or touch Master Admin)
//   GET/POST /settings/triage      owner routing table              roles:manage
//   GET/POST /settings/ai          AI switch (ships OFF)            Master Admin only
//
// Full CRUD (IS 403): CRM inquiries are the main demo (create by hand, read,
// update status/owner/contact, delete), and accountability documents have
// create/read/update/delete too, and show up live on /accountability.

const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('../../config/db');
const {
  requireLogin,
  requirePermission,
  requireAnyAdmin,
  hasPermission,
  forbidden,
  PERMISSIONS,
} = require('../../middleware/permissions');
const fieldOnlyGuard = require('../../middleware/fieldOnlyGuard');
const { logAudit } = require('../../middleware/audit');
const { passwordProblem } = require('../../services/passwordRules');
const authHelpers = require('../../middleware/auth');
const csrf = require('../../middleware/csrf');
const businessDays = require('../../services/businessDays');
const consentService = require('../../services/consent');
const triageRules = require('../../services/triageRules');
const crmStaff = require('../../services/crmStaff');
const emailOutbox = require('../../services/emailOutbox');
const followUps = require('../../services/followUps');
const { conditionalRuleError, CONSENT_METHODS } = require('../../services/inquiryValidation');
const bedrock = require('../../services/ai/bedrock');
// The USD giving-range categories live with the public form, so there is one list.
const { GIVING_RANGES } = require('../public');

const router = express.Router();

// Admin forms are normal HTML form posts. Parsing here as well as in app.js is
// harmless (the parser skips a body that was already read).
router.use(express.urlencoded({ extended: false, limit: '100kb' }));

// Every admin route needs a full login, at least one admin permission, and
// must not be a field-only account.
router.use(requireLogin, requireAnyAdmin, fieldOnlyGuard);

// Every admin form carries the session's CSRF token (hidden _csrf field), and
// every POST is checked, so another website can't submit admin forms as a
// signed-in staff member. Safe to run even if app.js also applies it.
router.use(csrf.provideToken, csrf.verify);

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

// The five CRM pipeline stages, in order (same list as the DB check constraint).
const INQUIRY_STATUSES = ['New', 'Contacted', 'In Conversation', 'Partner-Donor', 'Closed'];

// Run a count query for the dashboard. A missing table (e.g. before a later
// migration lands) shows "-" instead of crashing the whole page.
async function safeCount(sql, params = []) {
  try {
    const { rows } = await db.query(sql, params);
    return rows[0] ? Number(Object.values(rows[0])[0]) : 0;
  } catch (err) {
    console.error('[admin] dashboard count failed:', err.message);
    return null;
  }
}

// Master Admin = the seeded system role "Master / Super Admin" (brief alias
// "admin"), matched by its EXACT name. We used to match any role name that
// contained "master", so a custom role called "Webmaster" counted. Someone
// holding all 8 permissions also counts, because that is the same power under
// another name (and only a Master Admin can build such a role, see below).
const MASTER_ROLE_NAME = 'Master / Super Admin';

// True when this person is the top admin, or holds every permission.
function isMasterAdmin(user) {
  if (!user) return false;
  const roles = Array.isArray(user.roles) ? user.roles : [];
  const names = roles.map((r) => (typeof r === 'string' ? r : (r && r.role_name) || ''));
  return names.includes(MASTER_ROLE_NAME) || PERMISSIONS.every((k) => hasPermission(user, k));
}

// Stops the page unless this person is a top admin.
function requireMasterAdmin(req, res, next) {
  if (isMasterAdmin(req.user)) return next();
  return forbidden(req, res, 'Only a Master Admin can change the AI switch.');
}

// ---------------------------------------------------------------------------
// Who may hand out which role (stops privilege escalation, review P0 #1)
//
// roles:manage alone must not be a path to more power. The rules:
//   1. Nobody changes their own roles (add or remove).
//   2. Only a Master Admin can grant, remove, or build a role that equals
//      Master Admin, or deactivate / reset MFA / sign out a Master Admin.
//   3. Everyone else can only hand out permissions they hold themselves.
//      Exception: field:submit_own. It only lets a person send field entries
//      for review (they can't approve them), and handing it out is how a
//      Role & User Admin sets up a new field worker.
//   4. The last active Master Admin can't be removed or deactivated, so the
//      organization can never lock itself out.
// Every refusal is written to the audit log and answered with a 403.
// ---------------------------------------------------------------------------
const ALWAYS_GRANTABLE = ['field:submit_own'];

// A role "is Master" if it is the seeded Master role or carries all 8 keys.
function roleIsMaster(role) {
  if (!role) return false;
  const keys = role.permission_keys || [];
  return role.role_name === MASTER_ROLE_NAME || role.brief_alias === 'admin'
    || PERMISSIONS.every((k) => keys.includes(k));
}

// Why `actor` may NOT hand out these permission keys, or null if they may.
function grantProblem(actor, permissionKeys, isMasterRole) {
  if (isMasterAdmin(actor)) return null;
  if (isMasterRole) return 'Only a Master Admin can give out the Master Admin role or all 8 permissions.';
  const missing = permissionKeys.filter((k) => !ALWAYS_GRANTABLE.includes(k) && !hasPermission(actor, k));
  if (missing.length) {
    return `You can only give out permissions you hold yourself. This role also needs: ${missing.join(', ')}.`;
  }
  return null;
}

// One role with its permission keys (or null).
async function loadRole(roleId) {
  const { rows } = await db.query(
    `SELECT r.id, r.role_name, r.brief_alias,
            COALESCE(array_agg(p.permission_key) FILTER (WHERE p.id IS NOT NULL), '{}') AS permission_keys
       FROM roles r
       LEFT JOIN role_permissions rp ON rp.role_id = r.id
       LEFT JOIN permissions p ON p.id = rp.permission_id
      WHERE r.id = $1
      GROUP BY r.id`,
    [roleId]
  );
  return rows[0] || null;
}

// Any user (active or not) with role names and permission keys, so we can ask
// "is this person a Master Admin?" before touching their account.
async function loadTargetUser(userId) {
  const { rows } = await db.query(
    `SELECT u.id, u.full_name, u.is_active,
            COALESCE(array_agg(DISTINCT r.role_name) FILTER (WHERE r.id IS NOT NULL), '{}') AS roles,
            COALESCE(array_agg(DISTINCT p.permission_key) FILTER (WHERE p.id IS NOT NULL), '{}') AS permissions
       FROM users u
       LEFT JOIN user_roles ur       ON ur.user_id = u.id
       LEFT JOIN roles r             ON r.id = ur.role_id
       LEFT JOIN role_permissions rp ON rp.role_id = r.id
       LEFT JOIN permissions p       ON p.id = rp.permission_id
      WHERE u.id = $1
      GROUP BY u.id`,
    [userId]
  );
  return rows[0] || null;
}

// How many ACTIVE users hold the Master role. Used to protect the last one.
async function activeMasterCount() {
  const { rows } = await db.query(
    `SELECT COUNT(DISTINCT u.id)::int AS n
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
      WHERE u.is_active = TRUE AND (r.role_name = $1 OR r.brief_alias = 'admin')`,
    [MASTER_ROLE_NAME]
  );
  return rows[0].n;
}

// Log the refused attempt (who tried what on whom), then answer 403.
async function refuse(req, res, attempted, table, targetId, reason) {
  await logAudit(req, 'ADMIN_ACTION_REFUSED', table, targetId, { attempted, reason });
  return forbidden(req, res, reason);
}

// One-time messages shown after a redirect ("Entry approved", etc.).
function flash(req, type, text) {
  if (req.session) req.session.adminFlash = { type, text };
}

// Parse a route id safely; non-numbers become null (then we answer 404).
function toId(value) {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// A simple "we cannot find that" page.
function notFound(res, what = 'That item') {
  return res.status(404).render('admin/message', { title: 'Not found', heading: 'Not found', message: `${what} could not be found.` });
}

// Make the logged-in user, permission checks and flash available to every view.
router.use((req, res, next) => {
  res.locals.user = req.user;
  res.locals.can = (key) => hasPermission(req.user, key);
  res.locals.isMaster = isMasterAdmin(req.user);
  res.locals.canEditCrm = canEditCrm(req.user);
  res.locals.currentPath = req.originalUrl.split('?')[0];
  res.locals.flash = req.session ? req.session.adminFlash : null;
  if (req.session) delete req.session.adminFlash;
  next();
});

// Header bell: open inquiries plus entries with an unresolved sync conflict,
// each counted only if the person may open that page. Same rules as the
// dashboard cards, so the two numbers always agree. A failed count shows as
// nothing rather than breaking the page.
router.use(async (req, res, next) => {
  const bell = { inquiries: 0, conflicts: 0 };
  res.locals.bell = bell;
  if (req.method !== 'GET' || req.path.endsWith('/file') || req.path.endsWith('.csv')) return next();
  try {
    const canCrm = hasPermission(req.user, 'crm:view_general') || hasPermission(req.user, 'crm:view_financials');
    const canReview = hasPermission(req.user, 'field:review_all');
    const [inqCount, confCount] = await Promise.all([
      canCrm ? safeCount("SELECT COUNT(*) FROM inquiries WHERE status <> 'Closed'") : Promise.resolve(0),
      canReview ? safeCount('SELECT COUNT(DISTINCT entry_id) FROM field_entry_conflicts WHERE resolved_at IS NULL') : Promise.resolve(0),
    ]);
    bell.inquiries = inqCount || 0;
    bell.conflicts = confCount || 0;
  } catch (err) {
    console.error('[admin] bell count failed:', err.message);
  }
  next();
});

// ---------------------------------------------------------------------------
// GET /admin — dashboard
// ---------------------------------------------------------------------------
router.get('/', async (req, res, next) => {
  try {
    const user = req.user;
    const cards = {};

    if (hasPermission(user, 'field:review_all')) {
      cards.pending = await safeCount("SELECT COUNT(*) FROM field_entries WHERE review_status = 'pending'");
      cards.conflicts = res.locals.bell.conflicts;
    }

    // Approved this month is shown to everyone in the portal: it is the
    // "verified impact" number and contains no private details.
    cards.approvedThisMonth = 0;
    cards.peopleServedApproved = 0;
    let asOf = null;
    try {
      const r = await db.query(
        `SELECT COUNT(*) FILTER (WHERE approved_at >= date_trunc('month', NOW()))::int AS approved_this_month,
                COALESCE(SUM(people_served), 0)::bigint AS people_served,
                MAX(approved_at) AS as_of
           FROM field_entries
          WHERE review_status = 'approved'`
      );
      if (r.rows[0]) {
        cards.approvedThisMonth = Number(r.rows[0].approved_this_month || 0);
        cards.peopleServedApproved = Number(r.rows[0].people_served || 0);
        asOf = r.rows[0].as_of || null;
      }
    } catch (err) { /* table not ready yet; leave defaults */ }

    let inquiryStatusSummary;
    let recentInquiries;
    let entriesAwaitingReview;

    const hasCrmAccess = hasPermission(user, 'crm:view_general') || hasPermission(user, 'crm:view_financials');
    const hasFieldReview = hasPermission(user, 'field:review_all');

    if (hasCrmAccess) {
      try {
        cards.followUps = await followUps.counts(user);
      } catch (err) {
        cards.followUps = null;
      }
      cards.openInquiries = await safeCount("SELECT COUNT(*) FROM inquiries WHERE status <> 'Closed'");
      // Overdue uses the same JS rule as the CRM list so the two always agree.
      try {
        const { rows } = await db.query(
          "SELECT status, created_at, last_human_response_at FROM inquiries WHERE status = 'New' AND last_human_response_at IS NULL"
        );
        cards.overdue = rows.filter((r) => businessDays.isOverdue(r)).length;
      } catch (err) {
        cards.overdue = null;
      }

      try {
        const { rows: statusRows } = await db.query(
          'SELECT status, COUNT(*)::int AS count FROM inquiries GROUP BY status'
        );
        const countsByStatus = Object.create(null);
        let otherCount = 0;
        let total = 0;
        for (const r of statusRows) {
          const cnt = Number(r.count) || 0;
          total += cnt;
          if (INQUIRY_STATUSES.includes(r.status)) {
            countsByStatus[r.status] = (countsByStatus[r.status] || 0) + cnt;
          } else {
            otherCount += cnt;
          }
        }
        const slices = INQUIRY_STATUSES.map((st) => ({
          status: st,
          count: countsByStatus[st] || 0,
          pct: total > 0 ? Math.round(((countsByStatus[st] || 0) / total) * 1000) / 10 : 0,
          filterable: true,
        }));
        if (otherCount > 0) {
          slices.push({
            status: 'Other',
            count: otherCount,
            pct: total > 0 ? Math.round((otherCount / total) * 1000) / 10 : 0,
            filterable: false,
          });
        }
        inquiryStatusSummary = { total, slices };
      } catch (err) {
        console.error('[admin] dashboard inquiryStatusSummary failed:', err.message);
        inquiryStatusSummary = null;
      }

      try {
        const { rows: recentRows } = await db.query(
          `${CRM_SELECT} ORDER BY i.created_at DESC, i.id DESC LIMIT 5`
        );
        recentInquiries = recentRows.map((raw) => {
          const masked = maskRow(raw, user);
          return {
            id: masked.id,
            contact_name: masked.contact_name,
            organization_name: masked.organization_name,
            inquiry_type: masked.inquiry_type,
            created_at: masked.created_at,
            owner_name: masked.owner_name,
            status: masked.status,
            overdue: masked.overdue,
            is_spam_suspected: Boolean(masked.is_spam_suspected),
          };
        });
      } catch (err) {
        console.error('[admin] dashboard recentInquiries failed:', err.message);
        recentInquiries = null;
      }
    } else if (hasFieldReview) {
      try {
        const { rows: reviewRows } = await db.query(
          `SELECT fe.id, fe.entry_type, fe.entry_date, fe.review_status,
                  p.name AS pillar_name, pb.name AS project_name,
                  COALESCE(oc.open_count, 0)::int AS open_conflicts
             FROM field_entries fe
             JOIN pillars p ON p.id = fe.pillar_id
             LEFT JOIN projects_businesses pb ON pb.id = fe.project_id
             LEFT JOIN LATERAL (
               SELECT c.id, COUNT(*) OVER () AS open_count
                 FROM field_entry_conflicts c
                WHERE c.entry_id = fe.id AND c.resolved_at IS NULL
                ORDER BY c.created_at DESC
                LIMIT 1
             ) oc ON TRUE
            WHERE fe.review_status = 'pending' OR oc.id IS NOT NULL
            ORDER BY (oc.id IS NOT NULL) DESC, fe.entry_date ASC, fe.id ASC
            LIMIT 5`
        );
        entriesAwaitingReview = reviewRows;
      } catch (err) {
        console.error('[admin] dashboard entriesAwaitingReview failed:', err.message);
        entriesAwaitingReview = null;
      }
    }

    if (hasPermission(user, 'cms:edit') || hasPermission(user, 'cms:publish')) {
      // has_unpublished_changes is a generated column: draft text differs from live text.
      cards.drafts = await safeCount('SELECT COUNT(*) FROM cms_sections WHERE has_unpublished_changes');
    }

    // Backups are AWS RDS automated snapshots; the server can't see them
    // directly, so the ops person records the last restore test in an env var.
    const backupNote = process.env.LAST_BACKUP_NOTE ||
      'RDS automated daily backups are on (7-day retention). Record the last restore test in LAST_BACKUP_NOTE.';

    res.render('admin/dashboard', {
      title: 'Dashboard',
      cards,
      asOf,
      backupNote,
      inquiryStatusSummary,
      recentInquiries,
      entriesAwaitingReview,
      loadAdminMap: true,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Review queue (field:review_all)
// ---------------------------------------------------------------------------
// Photos on APPROVED entries, with everything a reviewer needs to decide
// whether one may go on the website. `website_ok` uses the same consent rule
// as the publishable_media view (migration 008): a person photo needs its own
// active consent that says "website", and receipts are never shown publicly.
async function reviewPhotos({ filter = 'all', page = 1 } = {}) {
  const safeFilter = ['all', 'private', 'public'].includes(filter) ? filter : 'all';
  const safePage = Math.max(1, Math.min(10000, Number.parseInt(page, 10) || 1));
  const pageSize = 50;
  const offset = (safePage - 1) * pageSize;
  const filterSql = safeFilter === 'private'
    ? 'AND m.is_public = FALSE'
    : (safeFilter === 'public' ? 'AND m.is_public = TRUE' : '');

  const { rows } = await db.query(
    `SELECT m.id AS media_id, m.alt_text, m.is_public, m.mime_type, m.requires_consent,
            fep.entry_id, fep.photo_kind, fep.caption,
            fe.entry_type, fe.entry_date,
            own.permitted_uses AS consent_uses, own.is_minor AS consent_minor,
            own.withdrawn_at AS consent_withdrawn_at,
            (fep.photo_kind <> 'receipt'
             AND consent_website_ready(NULL,m.id)
             AND m.mime_type LIKE 'image/%'
             AND (m.requires_consent = FALSE OR EXISTS (
                   SELECT 1 FROM consent_records cr
                    WHERE cr.withdrawn_at IS NULL
                      AND cr.permitted_uses = 'website_and_donor_reports'
                      AND (cr.media_id = m.id OR (cr.media_id IS NULL AND cr.field_entry_id = fep.entry_id))))
             AND NOT EXISTS (
                   SELECT 1 FROM consent_records x
                    WHERE x.media_id = m.id
                      AND (x.withdrawn_at IS NOT NULL OR x.permitted_uses <> 'website_and_donor_reports'))
            ) AS website_ok
       FROM field_entry_photos fep
       JOIN media_assets m ON m.id = fep.media_id
       JOIN field_entries fe ON fe.id = fep.entry_id
       LEFT JOIN LATERAL (
         SELECT cr.permitted_uses, cr.is_minor, cr.withdrawn_at
           FROM consent_records cr
          WHERE cr.media_id = m.id
          ORDER BY cr.recorded_at DESC
          LIMIT 1
       ) own ON TRUE
      WHERE fe.review_status = 'approved'
        ${filterSql}
      ORDER BY m.is_public ASC, fe.approved_at DESC NULLS LAST, m.id DESC
      LIMIT $1 OFFSET $2`,
    [pageSize + 1, offset]
  );
  const hasMore = rows.length > pageSize;
  return {
    rows: hasMore ? rows.slice(0, pageSize) : rows,
    filter: safeFilter,
    page: safePage,
    hasMore,
  };
}

// The queue of field reports a leader still needs to check.
router.get('/review', requirePermission('field:review_all'), async (req, res, next) => {
  try {
    // Open conflicts come from field_entry_conflicts (resolved_at IS NULL),
    // not from the sync_status flag, so an entry leaves the queue as soon as
    // its conflict is closed. We show the newest open conflict side by side.
    const [{ rows }, photoPageData] = await Promise.all([
      db.query(
        `SELECT fe.*,
                p.name AS pillar_name, pb.name AS project_name, u.full_name AS recorded_by_name,
                oc.id AS conflict_id, oc.phone_payload, oc.server_payload, oc.server_version AS conflict_server_version,
                oc.created_at AS conflict_at,
                oc.submitted_by_name AS conflict_by_name, COALESCE(oc.open_count, 0)::int AS open_conflicts,
                (SELECT COUNT(*) FROM field_entry_photos fep WHERE fep.entry_id = fe.id)::int AS photo_count,
                (SELECT COUNT(*) FROM field_entry_photos fep
                   WHERE fep.entry_id = fe.id AND fep.photo_kind = 'person')::int AS person_photo_count,
                (SELECT COUNT(*) FROM consent_records cr
                   WHERE cr.field_entry_id = fe.id AND cr.withdrawn_at IS NULL)::int AS active_consents,
                (SELECT COUNT(*) FROM consent_records cr
                   WHERE cr.field_entry_id = fe.id AND cr.is_minor = TRUE AND cr.withdrawn_at IS NULL)::int AS minor_consents
           FROM field_entries fe
           JOIN pillars p ON p.id = fe.pillar_id
           LEFT JOIN projects_businesses pb ON pb.id = fe.project_id
           LEFT JOIN users u ON u.id = fe.recorded_by
           LEFT JOIN LATERAL (
             SELECT c.id, c.phone_payload, c.server_payload, c.server_version, c.created_at, su.full_name AS submitted_by_name,
                    COUNT(*) OVER () AS open_count
               FROM field_entry_conflicts c
               LEFT JOIN users su ON su.id = c.submitted_by
              WHERE c.entry_id = fe.id AND c.resolved_at IS NULL
              ORDER BY c.created_at DESC
              LIMIT 1
           ) oc ON TRUE
          WHERE fe.review_status = 'pending' OR oc.id IS NOT NULL
          ORDER BY (oc.id IS NOT NULL) DESC, fe.entry_date ASC, fe.id ASC
          LIMIT 200`
      ),
      reviewPhotos({ filter: req.query.photo_filter, page: req.query.photo_page }),
    ]);
    const { toApiEntry } = require('../api/field');
    res.render('admin/review', {
      title: 'Review queue',
      entries: rows.map((r) => (r.conflict_id ? { ...r, live_payload: toApiEntry(r) } : r)),
      photos: photoPageData.rows,
      photoFilter: photoPageData.filter,
      photoPage: photoPageData.page,
      photoHasMore: photoPageData.hasMore,
      canPublishPhotos: canPublishPhotos(req.user),
    });
  } catch (err) {
    next(err);
  }
});

// Is there an unresolved sync conflict on this entry?
async function hasOpenConflict(entryId) {
  const { rowCount } = await db.query(
    'SELECT 1 FROM field_entry_conflicts WHERE entry_id = $1 AND resolved_at IS NULL LIMIT 1', [entryId]
  );
  return rowCount > 0;
}

// Reads the version the form sent, so we notice if someone else saved first.
function parseExpectedVersion(body) {
  if (!body || body.expected_version === undefined || body.expected_version === '') return null;
  const n = Number(body.expected_version);
  return Number.isInteger(n) && n >= 1 ? n : NaN;
}

// Says yes to a field report, so its numbers can be used in public totals.
router.post('/review/:id/approve', requirePermission('field:review_all'), async (req, res, next) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'That entry');
  const expectedVersion = parseExpectedVersion(req.body);
  if (Number.isNaN(expectedVersion)) {
    flash(req, 'error', 'Invalid entry version. Reload the review queue and try again.');
    return res.redirect(303, '/admin/review');
  }
  try {
    const outcome = await db.withTransaction(async (client) => {
      const { rows: [row] } = await client.query('SELECT id, version_number, review_status FROM field_entries WHERE id = $1 FOR UPDATE', [id]);
      if (!row) return { status: 'missing' };
      if (expectedVersion !== null && row.version_number !== expectedVersion) {
        return { status: 'stale', currentVersion: row.version_number };
      }
      const { rowCount: openConflict } = await client.query(
        'SELECT 1 FROM field_entry_conflicts WHERE entry_id = $1 AND resolved_at IS NULL LIMIT 1',
        [id]
      );
      if (openConflict > 0) return { status: 'conflict' };
      if (row.review_status === 'approved') return { status: 'already_approved' };

      const result = await client.query(
        `UPDATE field_entries fe
            SET review_status = 'approved', approved_by = $2, approved_at = NOW(),
                version_number = version_number + 1,
                is_public = (fe.entry_type <> 'story' OR EXISTS (
                  SELECT 1 FROM consent_records cr
                   WHERE cr.field_entry_id = fe.id AND cr.media_id IS NULL AND cr.withdrawn_at IS NULL
                     AND cr.permitted_uses = 'website_and_donor_reports')),
                updated_at = NOW()
          WHERE fe.id = $1
          RETURNING fe.id, fe.is_public, fe.version_number`,
        [id, req.user.id]
      );
      // Approving bumps version_number, but it does not change what the
      // people on the entry agreed to. Move verified coverage to the new
      // version so an approved, consented story is not hidden until someone
      // re-verifies it. Only coverage that was current at the version being
      // approved moves; coverage already stale from an edit stays stale.
      await client.query(
        `UPDATE consent_items SET covered_source_version = $2
          WHERE field_entry_id = $1 AND coverage_verified AND covered_source_version = $3`,
        [id, result.rows[0].version_number, row.version_number]
      );
      await logAudit(req, 'FIELD_ENTRY_APPROVED', 'field_entries', id, {
        is_public: result.rows[0].is_public,
        from_version: row.version_number,
        to_version: result.rows[0].version_number,
      }, client);
      return { status: 'ok', is_public: result.rows[0].is_public };
    });

    if (outcome.status === 'conflict') {
      flash(req, 'error', `Entry #${id} has a sync conflict. Keep the server version (or ask the worker to resend theirs) before approving.`);
    } else if (outcome.status === 'stale') {
      flash(req, 'error', `Entry #${id} changed (now version ${outcome.currentVersion}) while you were viewing it. Review the latest values and try again.`);
    } else if (outcome.status === 'missing' || outcome.status === 'already_approved') {
      flash(req, 'info', `Entry #${id} was already approved or doesn't exist.`);
    } else {
      flash(req, 'success', `Entry #${id} approved. Public totals now include it. Its photos stay private until someone publishes them below.`);
    }
    res.redirect(303, '/admin/review');
  } catch (err) {
    next(err);
  }
});

// Close an open sync conflict by keeping what the server has. The phone's
// version is NOT lost: it stays in field_entry_conflicts.phone_payload. If the
// phone's version was the right one, return the entry instead and the worker
// resends it from the phone with "Keep mine" (which closes it as kept_phone).
// The trigger from migration 008 then sets sync_status back to 'synced'.
router.post('/review/:id/conflicts/keep-server', requirePermission('field:review_all'), async (req, res, next) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'That entry');
  const expectedVersion = parseExpectedVersion(req.body);
  if (Number.isNaN(expectedVersion)) {
    flash(req, 'error', 'Invalid entry version. Reload the review queue and try again.');
    return res.redirect(303, '/admin/review');
  }
  try {
    const result = await db.withTransaction(async (client) => {
      const { rows: [row] } = await client.query('SELECT id, version_number FROM field_entries WHERE id = $1 FOR UPDATE', [id]);
      if (!row) return { status: 'missing' };
      if (expectedVersion !== null && row.version_number !== expectedVersion) {
        return { status: 'stale', currentVersion: row.version_number };
      }
      const closed = await client.query(
        `UPDATE field_entry_conflicts
            SET resolved_at = NOW(), resolved_by = $2, resolution = 'kept_server'
          WHERE entry_id = $1 AND resolved_at IS NULL
          RETURNING id`,
        [id, req.user.id]
      );
      if (closed.rowCount) {
        await logAudit(req, 'FIELD_CONFLICT_RESOLVED', 'field_entries', id, {
          resolution: 'kept_server',
          version_number: row.version_number,
          conflict_ids: closed.rows.map((r) => r.id),
        }, client);
      }
      return { status: closed.rowCount ? 'ok' : 'none' };
    });
    if (result.status === 'stale') {
      flash(req, 'error', `Entry #${id} changed (now version ${result.currentVersion}) while you were viewing it. Review the latest values and try again.`);
    } else {
      flash(req, result.status === 'ok' ? 'success' : 'info', result.status === 'ok'
        ? `Kept the server version of entry #${id}. The phone's copy is saved in the conflict history.`
        : `Entry #${id} has no open conflict.`);
    }
    res.redirect(303, '/admin/review');
  } catch (err) {
    next(err);
  }
});

// Sends a field report back to the worker to fix.
router.post('/review/:id/return', requirePermission('field:review_all'), async (req, res, next) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'That entry');
  const expectedVersion = parseExpectedVersion(req.body);
  if (Number.isNaN(expectedVersion)) {
    flash(req, 'error', 'Invalid entry version. Reload the review queue and try again.');
    return res.redirect(303, '/admin/review');
  }
  const feedback = String(req.body.feedback || '').trim().slice(0, 1000);
  if (!feedback) {
    flash(req, 'error', 'Please write a short note so the field worker knows what to fix.');
    return res.redirect(303, '/admin/review');
  }
  try {
    // The note is what the field worker sees under "Needs attention" in /field.
    // A returned entry is never public (the DB also enforces this), and
    // neither are its photos: publishable_media only looks at the photo, so a
    // photo published while the entry was approved would otherwise stay live.
    const outcome = await db.withTransaction(async (client) => {
      const { rows: [row] } = await client.query('SELECT id, version_number FROM field_entries WHERE id = $1 FOR UPDATE', [id]);
      if (!row) return { status: 'missing' };
      if (expectedVersion !== null && row.version_number !== expectedVersion) {
        return { status: 'stale', currentVersion: row.version_number };
      }
      const result = await client.query(
        `UPDATE field_entries
            SET review_status = 'returned', returned_at = NOW(), returned_by = $2,
                reviewer_note = $3, is_public = FALSE, version_number = version_number + 1, updated_at = NOW()
          WHERE id = $1
          RETURNING id, version_number`,
        [id, req.user.id, feedback]
      );
      const photos = await client.query(
        `UPDATE media_assets SET is_public = FALSE, public_url = NULL
          WHERE is_public = TRUE AND id IN (SELECT media_id FROM field_entry_photos WHERE entry_id = $1)
          RETURNING id`,
        [id]
      );
      await logAudit(req, 'FIELD_ENTRY_RETURNED', 'field_entries', id, {
        feedback,
        from_version: row.version_number,
        to_version: result.rows[0].version_number,
        photos_unpublished: photos.rows.map((r) => r.id),
      }, client);
      return { status: 'ok' };
    });
    if (outcome.status === 'missing') return notFound(res, 'That entry');
    if (outcome.status === 'stale') {
      flash(req, 'error', `Entry #${id} changed (now version ${outcome.currentVersion}) while you were viewing it. Review the latest values and try again.`);
      return res.redirect(303, '/admin/review');
    }
    flash(req, 'success', `Entry #${id} returned to the field worker with your note.`);
    res.redirect(303, '/admin/review');
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Publishing field photos (review P0 #3)
//
// Photos arrive private. A reviewer who can also publish content
// (consent:manage or cms:publish, e.g. Field Publisher or Master Admin) can
// put one on the website from the review queue. It is allowed only when:
//   - the entry is approved,
//   - it is an image and not a receipt,
//   - the consent rule passes: a person photo needs that person's own active
//     consent that says "website and donor reports" (the publishable_media
//     view from migration 008 is the final check, inside the transaction),
//   - it has alt text (WCAG, and a DB check requires it for public files).
// Withdrawing consent later takes it down again (consent service + trigger).
// ---------------------------------------------------------------------------
function canPublishPhotos(user) {
  return hasPermission(user, 'field:review_all')
    && (hasPermission(user, 'consent:manage') || hasPermission(user, 'cms:publish'));
}

// Only a reviewer who can also publish may put a photo on the website.
function requirePhotoPublisher(req, res, next) {
  if (canPublishPhotos(req.user)) return next();
  return forbidden(req, res, 'Publishing photos needs review access plus consent or publish access.');
}

// A thrown value that means "refuse politely", not "server error".
class Refusal extends Error {}

// Private preview of one field photo for reviewers (never cached). The public
// route /api/public/media/:id only serves photos that passed the consent check;
// reviewers need to see a photo BEFORE that, to write its alt text.
const LOCAL_UPLOAD_DIR = path.join(__dirname, '..', '..', '..', 'uploads');

// Shows a private photo to a reviewer. The public site cannot see it yet.
router.get('/review/photos/:mediaId/file', requirePermission('field:review_all'), async (req, res) => {
  const id = toId(req.params.mediaId);
  res.set('Cache-Control', 'no-store, max-age=0');
  if (!id) return res.status(404).end();
  try {
    const { rows } = await db.query(
      `SELECT m.storage_kind, m.s3_key, m.file_bytes, m.mime_type
         FROM media_assets m JOIN field_entry_photos fep ON fep.media_id = m.id
        WHERE m.id = $1 AND m.mime_type LIKE 'image/%'`,
      [id]
    );
    const media = rows[0];
    if (!media) return res.status(404).end();
    res.type(media.mime_type);
    res.set('X-Content-Type-Options', 'nosniff');
    if (media.storage_kind === 'db' && media.file_bytes) return res.send(media.file_bytes);
    if (media.storage_kind === 's3' && media.s3_key) {
      const bucket = process.env.S3_BUCKET || process.env.PHOTOS_BUCKET;
      if (bucket) {
        const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
        const s3 = new S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });
        const out = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: media.s3_key }));
        return out.Body.pipe(res);
      }
      // Dev laptop without a bucket: photos.js keeps the file under app/uploads/.
      const file = path.join(LOCAL_UPLOAD_DIR, media.s3_key);
      if (file.startsWith(LOCAL_UPLOAD_DIR + path.sep) && fs.existsSync(file)) return res.sendFile(file);
    }
    return res.status(404).end();
  } catch (err) {
    console.error('[admin] photo preview failed:', err.message);
    return res.status(404).end();
  }
});

// Puts a photo on the website when permission and alt text are in place.
router.post('/review/photos/:mediaId/publish', requirePermission('field:review_all'), requirePhotoPublisher, async (req, res, next) => {
  const id = toId(req.params.mediaId);
  if (!id) return notFound(res, 'That photo');
  const altText = String(req.body.alt_text || '').trim().slice(0, 300);
  if (!altText) {
    flash(req, 'error', 'Please describe the photo (alt text) before publishing it.');
    return res.redirect(303, '/admin/review#photos');
  }
  try {
    await db.withTransaction(async (client) => {
      // Lock the photo row so a consent withdrawal can't slip in mid-check.
      const { rows } = await client.query(
        `SELECT m.id, m.mime_type, fep.entry_id, fep.photo_kind, fe.review_status
           FROM media_assets m
           JOIN field_entry_photos fep ON fep.media_id = m.id
           JOIN field_entries fe ON fe.id = fep.entry_id
          WHERE m.id = $1
          FOR UPDATE OF m`,
        [id]
      );
      const photo = rows[0];
      if (!photo) throw new Refusal('That photo could not be found.');
      if (photo.review_status !== 'approved') throw new Refusal('Approve the entry before publishing its photos.');
      if (photo.photo_kind === 'receipt') throw new Refusal('Receipts are never shown on the public site.');
      if (!String(photo.mime_type).startsWith('image/')) throw new Refusal('Only images can be published here.');

      await client.query('UPDATE media_assets SET is_public = TRUE, alt_text = $2 WHERE id = $1', [id, altText]);
      // Final check with the same view the public site reads. If consent
      // doesn't allow website use, this finds nothing and we roll back.
      const ok = await client.query('SELECT 1 FROM publishable_media WHERE id = $1', [id]);
      if (!ok.rowCount) {
        throw new Refusal('This photo has no active consent for website use, so it stays private.');
      }
      await logAudit(req, 'PHOTO_PUBLISHED', 'media_assets', id, {
        entry_id: photo.entry_id, photo_kind: photo.photo_kind,
      }, client);
    });
    flash(req, 'success', `Photo #${id} is now public. Withdrawing consent takes it down again.`);
    res.redirect(303, '/admin/review#photos');
  } catch (err) {
    if (err instanceof Refusal) {
      // Rolled back already; record the attempt outside the transaction.
      await logAudit(req, 'PHOTO_PUBLISH_REFUSED', 'media_assets', id, { reason: err.message });
      flash(req, 'error', err.message);
      return res.redirect(303, '/admin/review#photos');
    }
    next(err);
  }
});

// Takes a photo off the website.
router.post('/review/photos/:mediaId/unpublish', requirePermission('field:review_all'), requirePhotoPublisher, async (req, res, next) => {
  const id = toId(req.params.mediaId);
  if (!id) return notFound(res, 'That photo');
  try {
    const result = await db.query(
      `UPDATE media_assets SET is_public = FALSE, public_url = NULL
        WHERE id = $1 AND is_public = TRUE
          AND id IN (SELECT media_id FROM field_entry_photos)
        RETURNING id`,
      [id]
    );
    if (result.rowCount) await logAudit(req, 'PHOTO_UNPUBLISHED', 'media_assets', id, {});
    flash(req, 'success', result.rowCount ? `Photo #${id} is private again.` : `Photo #${id} was already private.`);
    res.redirect(303, '/admin/review#photos');
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// CRM (crm:view_general or crm:view_financials)
// ---------------------------------------------------------------------------
// A consent correction may make an already-approved story ready again.
// Visibility is a separate explicit publication action, never a side effect
// of recording consent. Both review and publication permission are required.
router.post('/review/:id/story-publication', requirePermission('field:review_all'), requirePermission('cms:publish'), async(req,res,next)=>{
  const id=crmStaff.id(req.params.id),version=crmStaff.id(req.body.version_number);
  if(!id||!version||!['publish','unpublish'].includes(req.body.action))return res.sendStatus(400);
  try {
    const outcome=await db.withTransaction(async client=>{
      const r=await client.query("SELECT id,version_number,review_status FROM field_entries WHERE id=$1 AND entry_type='story' FOR UPDATE",[id]);
      if(!r.rowCount)return 'missing';
      if(r.rows[0].version_number!==version)return 'conflict';
      const publish=req.body.action==='publish';
      if(publish){
        const eligible=await client.query(`SELECT consent_website_ready($1,NULL) AS consent,
          EXISTS(SELECT 1 FROM field_entry_conflicts WHERE entry_id=$1 AND resolved_at IS NULL) AS conflict`,[id]);
        if(r.rows[0].review_status!=='approved'||!eligible.rows[0].consent||eligible.rows[0].conflict)return 'not_ready';
      }
      await client.query('UPDATE field_entries SET is_public=$2 WHERE id=$1',[id,publish]);
      await logAudit(req,publish?'STORY_VISIBILITY_PUBLISHED':'STORY_VISIBILITY_UNPUBLISHED','field_entries',id,{source_version:version},client);
      return 'saved';
    });
    if(outcome==='missing')return notFound(res,'That story');
    if(outcome!=='saved')return res.status(409).render('admin/message',{title:'Story not ready',heading:'Story not ready',message:'Reload and check source approval, conflicts and complete current consent before publication.'});
    res.redirect(303,hasPermission(req.user,'consent:manage')?'/admin/consent/coverage/stories/'+id:'/admin/review');
  }catch(err){next(err);}
});

const canViewCrm = requirePermission('crm:view_general', 'crm:view_financials');

// Who may CHANGE CRM records (status, notes, owner, sorting)? The Viewer role
// holds only crm:view_general and must stay read-only ("a viewer doing a POST
// gets 403"). So editing needs crm:view_financials, or crm:view_general plus
// at least one other admin permission (e.g. the Website & Content Admin).
function canEditCrm(user) {
  if (hasPermission(user, 'crm:view_financials')) return true;
  if (!hasPermission(user, 'crm:view_general')) return false;
  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  return perms.some((k) => k !== 'crm:view_general' && k !== 'field:submit_own');
}

// Viewers may look. This stops them from changing an inquiry.
function requireCrmEdit(req, res, next) {
  if (canEditCrm(req.user)) return next();
  return forbidden(req, res, 'Your role can view inquiries but not change them.');
}

const CRM_SORT_MAP = {
  newest: 'i.created_at DESC, i.id DESC',
  oldest: 'i.created_at ASC, i.id ASC',
  due: "(i.status = 'New' AND i.last_human_response_at IS NULL) DESC, i.created_at ASC, i.id ASC",
  name: 'LOWER(c.full_name) ASC, i.id DESC',
};

// Keeps a date only when it looks like 2026-12-03 and is a real day.
function validDateYmd(value) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) return null;
  return s;
}

// Build the WHERE clause and normalized filter state for the CRM list and CSV export.
// Values always go in as $n params; search never touches private notes or giving_range.
function crmFilters(query, user) {
  const where = [];
  const params = [];
  const normalized = {
    q: '',
    type: '',
    status: '',
    pillar: '',
    owner: '',
    mine: '',
    overdue: '',
    spam: '',
    from: '',
    to: '',
    sort: 'newest',
    per_page: 25,
    page: 1,
    filterError: null,
  };

  const qRaw = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : '';
  if (qRaw) {
    normalized.q = qRaw;
    const escaped = qRaw.replace(/[\\%_]/g, '\\$&');
    const like = `%${escaped}%`;
    params.push(like);
    const likeIdx = params.length;
    const idMatch = /^#?(\d+)$/.exec(qRaw);
    if (idMatch) {
      const parsedId = Number(idMatch[1]);
      if (Number.isSafeInteger(parsedId) && parsedId > 0 && parsedId <= 2147483647) {
        params.push(parsedId);
        where.push(`(i.id = $${params.length} OR c.full_name ILIKE $${likeIdx} ESCAPE '\\' OR c.email ILIKE $${likeIdx} ESCAPE '\\' OR COALESCE(c.organization_name, '') ILIKE $${likeIdx} ESCAPE '\\')`);
      } else {
        where.push(`(c.full_name ILIKE $${likeIdx} ESCAPE '\\' OR c.email ILIKE $${likeIdx} ESCAPE '\\' OR COALESCE(c.organization_name, '') ILIKE $${likeIdx} ESCAPE '\\')`);
      }
    } else {
      where.push(`(c.full_name ILIKE $${likeIdx} ESCAPE '\\' OR c.email ILIKE $${likeIdx} ESCAPE '\\' OR COALESCE(c.organization_name, '') ILIKE $${likeIdx} ESCAPE '\\')`);
    }
  }

  if (query.type && triageRules.INQUIRY_TYPES.includes(query.type)) {
    normalized.type = query.type;
    params.push(query.type);
    where.push(`i.inquiry_type = $${params.length}`);
  }
  if (query.status && INQUIRY_STATUSES.includes(query.status)) {
    normalized.status = query.status;
    params.push(query.status);
    where.push(`i.status = $${params.length}`);
  }
  if (query.pillar) {
    // Match the routing pillar OR any pillar box the visitor ticked.
    const pillarSlug = String(query.pillar).trim().slice(0, 60);
    if (pillarSlug) {
      normalized.pillar = pillarSlug;
      params.push(pillarSlug);
      where.push(`(pl.slug = $${params.length} OR EXISTS (
        SELECT 1 FROM inquiry_pillars ip JOIN pillars p2 ON p2.id = ip.pillar_id
         WHERE ip.inquiry_id = i.id AND p2.slug = $${params.length}))`);
    }
  }
  if (query.mine === '1' && user && user.id) {
    normalized.mine = '1';
    params.push(user.id);
    where.push(`i.owner_user_id = $${params.length}`);
  }
  if (query.owner === 'unassigned') {
    normalized.owner = 'unassigned';
    where.push('i.owner_user_id IS NULL');
  } else if (toId(query.owner)) {
    normalized.owner = String(toId(query.owner));
    params.push(toId(query.owner));
    where.push(`i.owner_user_id = $${params.length}`);
  }

  if (query.spam === 'flagged') {
    normalized.spam = 'flagged';
    where.push('i.is_spam_suspected = TRUE');
  } else if (query.spam === 'not_flagged') {
    normalized.spam = 'not_flagged';
    where.push('i.is_spam_suspected = FALSE');
  }

  const fromDate = validDateYmd(query.from);
  const toDate = validDateYmd(query.to);
  if ((query.from && !fromDate) || (query.to && !toDate)) {
    normalized.filterError = 'Dates must be in YYYY-MM-DD format.';
  } else if (fromDate && toDate && fromDate > toDate) {
    normalized.filterError = 'Start date cannot be after end date.';
  } else {
    if (fromDate) {
      normalized.from = fromDate;
      params.push(fromDate);
      where.push(`(i.created_at AT TIME ZONE 'UTC')::date >= $${params.length}::date`);
    }
    if (toDate) {
      normalized.to = toDate;
      params.push(toDate);
      where.push(`(i.created_at AT TIME ZONE 'UTC')::date <= $${params.length}::date`);
    }
  }

  if (query.overdue === '1') {
    normalized.overdue = '1';
    where.push("i.status = 'New' AND i.last_human_response_at IS NULL");
  }

  if (query.sort && Object.prototype.hasOwnProperty.call(CRM_SORT_MAP, query.sort)) {
    normalized.sort = query.sort;
  }
  const perPage = Number(query.per_page);
  if ([25, 50, 100].includes(perPage)) normalized.per_page = perPage;
  const page = Number.parseInt(query.page, 10);
  if (Number.isFinite(page) && page >= 1) normalized.page = page;

  return {
    sql: where.length ? `WHERE ${where.join(' AND ')}` : '',
    params,
    orderSql: CRM_SORT_MAP[normalized.sort],
    normalized,
  };
}

const CRM_SELECT = `
  SELECT i.id, i.inquiry_type, i.status, i.owner_user_id, i.giving_range,
         i.university_program, i.message,
         i.created_at, i.last_human_response_at, i.auto_reply_sent_at,
         i.triage_source, i.is_spam_suspected, i.partnership_fit,
         pl.slug AS pillar_slug, pl.name AS pillar_name,
         c.id AS contact_id, c.full_name AS contact_name, c.email AS contact_email,
         c.organization_name, c.organization_role, c.country_state, c.newsletter_opt_in,
         o.full_name AS owner_name
    FROM inquiries i
    JOIN contacts c ON c.id = i.contact_id
    LEFT JOIN pillars pl ON pl.id = i.pillar_id
    LEFT JOIN users o ON o.id = i.owner_user_id`;

// Remove money details on the SERVER for anyone without crm:view_financials,
// so they never even reach the browser.
function maskRow(row, user) {
  const out = { ...row, overdue: businessDays.isOverdue(row) };
  if (!hasPermission(user, 'crm:view_financials')) {
    out.giving_range = null;
    out.giving_masked = true;
  }
  return out;
}

// Staff who can own inquiries: active users with any CRM permission.
async function crmOwners() {
  return crmStaff.owners(db);
}

// The work areas, in display order.
async function allPillars() {
  const { rows } = await db.query('SELECT id, slug, name FROM pillars ORDER BY display_order, name');
  return rows;
}

// Extra people linked to an inquiry.
router.use(require('./crmContacts')({ canViewCrm, requireCrmEdit }));
// Email send status for an inquiry.
router.use(require('./crmEmail')({ canViewCrm, requireCrmEdit }));
// First-reply drafts. A person must approve them.
router.use(require('./draftReplies')({ canViewCrm, requireCrmEdit }));
// Donor update drafts built from approved reports.
router.use(require('./donorUpdates'));
// The list of test gifts.
router.use(require('./gifts'));
// The spam yes-or-no on an inquiry.
router.use(require('./triageSpam')({ canViewCrm, requireCrmEdit }));
// Follow-up tasks for inquiries.
router.use(require('./followUps')({ canViewCrm, requireCrmEdit }));
// Team, reference data, email templates, university board, governance and
// sync-conflict screens. Each route carries its own permission guard.
router.use(require('./crudTables')({ flash, notFound, canViewCrm, requireCrmEdit }));
router.use(require('./consentCoverage'));

const CRM_FROM_SQL = `
  FROM inquiries i
  JOIN contacts c ON c.id = i.contact_id
  LEFT JOIN pillars pl ON pl.id = i.pillar_id
  LEFT JOIN users o ON o.id = i.owner_user_id`;

// The inquiry list. Money amounts are hidden from people who cannot see them.
router.get('/crm', canViewCrm, async (req, res, next) => {
  try {
    const { sql, params, orderSql, normalized } = crmFilters(req.query, req.user);
    const perPage = normalized.per_page;
    let totalCount = 0;
    let totalPages = 1;
    let page = normalized.page;
    let inquiries = [];
    let queryError = null;

    try {
      if (normalized.overdue === '1') {
        // Apply exact business-day overdue rule across the full matching dataset before pagination.
        const { rows: candidates } = await db.query(
          `SELECT i.id, i.status, i.created_at, i.last_human_response_at
             ${CRM_FROM_SQL} ${sql} ORDER BY ${orderSql}`,
          params
        );
        const matchingIds = candidates.filter((r) => businessDays.isOverdue(r)).map((r) => r.id);
        totalCount = matchingIds.length;
        totalPages = Math.max(1, Math.ceil(totalCount / perPage));
        page = Math.min(page, totalPages);
        const pageIds = matchingIds.slice((page - 1) * perPage, page * perPage);
        if (pageIds.length) {
          const { rows } = await db.query(
            `${CRM_SELECT} WHERE i.id = ANY($1::int[]) ORDER BY ${orderSql}`,
            [pageIds]
          );
          inquiries = rows.map((r) => maskRow(r, req.user));
        }
      } else {
        const countRes = await db.query(`SELECT COUNT(*) AS total ${CRM_FROM_SQL} ${sql}`, params);
        totalCount = Number(countRes.rows[0] ? countRes.rows[0].total : 0);
        totalPages = Math.max(1, Math.ceil(totalCount / perPage));
        page = Math.min(page, totalPages);
        const offset = (page - 1) * perPage;
        const { rows } = await db.query(
          `${CRM_SELECT} ${sql} ORDER BY ${orderSql} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, perPage, offset]
        );
        inquiries = rows.map((r) => maskRow(r, req.user));
      }
    } catch (err) {
      console.error('[admin/crm] query failed:', err.message);
      queryError = 'Could not load inquiries right now. Please refresh to try again.';
    }

    // Live counts for the triage rail. Counts match each rail link's exact filter predicate.
    let railCounts = null;
    try {
      const { rows: [c] } = await db.query(
        `SELECT COUNT(*)::int AS open,
                COUNT(*) FILTER (WHERE i.owner_user_id = $1)::int AS mine,
                COUNT(*) FILTER (WHERE i.owner_user_id IS NULL)::int AS unassigned,
                COUNT(*) FILTER (WHERE i.is_spam_suspected)::int AS spam,
                COUNT(*) FILTER (WHERE f.is_overdue)::int AS overdue
           FROM inquiries i
           LEFT JOIN inquiry_flags f ON f.inquiry_id = i.id`,
        [req.user.id]
      );
      railCounts = c;
    } catch (err) {
      console.error('[admin/crm] rail counts failed:', err.message);
    }

    const newInquiryDraft = req.session && req.session.newInquiryDraft ? req.session.newInquiryDraft : null;
    if (req.session && req.session.newInquiryDraft) delete req.session.newInquiryDraft;

    const filterState = { ...normalized, page };
    res.render('admin/crm', {
      title: 'Inquiries',
      inquiries,
      filters: filterState,
      totalCount,
      totalPages,
      queryError,
      railCounts,
      newInquiryDraft,
      statuses: INQUIRY_STATUSES,
      types: triageRules.INQUIRY_TYPES,
      pillars: await allPillars(),
      owners: await crmOwners(),
      givingRanges: GIVING_RANGES,
      manualSources: MANUAL_SOURCES,
      consentMethods: CONSENT_METHODS,
    });
  } catch (err) {
    next(err);
  }
});

// CSV export. Must be declared BEFORE /crm/:id so "export.csv" isn't read as an id.
router.get('/crm/export.csv', requirePermission('crm:view_financials'), async (req, res, next) => {
  try {
    const { sql, params, orderSql, normalized } = crmFilters(req.query, req.user);
    const exportSql = CRM_SELECT.replace(
      'o.full_name AS owner_name',
      `o.full_name AS owner_name,
         ARRAY(SELECT st.label FROM inquiry_support_types ist
                 JOIN support_types st ON st.id = ist.support_type_id
                WHERE ist.inquiry_id = i.id ORDER BY st.display_order) AS support_types`
    );
    const { rows: rawRows } = await db.query(`${exportSql} ${sql} ORDER BY ${orderSql}`, params);
    const rows = normalized.overdue === '1'
      ? rawRows.filter((r) => businessDays.isOverdue(r))
      : rawRows;

    // Escape for CSV, and stop "formula injection": a cell starting with = + - @
    // could run as a formula in Excel, so we prefix it with an apostrophe.
    const cell = (v) => {
      let s = v == null ? '' : (v instanceof Date ? v.toISOString() : String(v));
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header = ['inquiry_id', 'created_at', 'status', 'type', 'pillar', 'owner', 'contact_name',
      'contact_email', 'organization', 'organization_role', 'country_state', 'newsletter_opt_in',
      'support_types', 'university_program', 'giving_range_usd', 'overdue'];
    const lines = [header.join(',')];
    for (const r of rows) {
      const supportTypes = Array.isArray(r.support_types) ? r.support_types.join('; ') : '';
      lines.push([r.id, r.created_at, r.status, r.inquiry_type, r.pillar_name, r.owner_name, r.contact_name,
        r.contact_email, r.organization_name, r.organization_role, r.country_state,
        r.newsletter_opt_in ? 'yes' : 'no', supportTypes, r.university_program,
        r.giving_range, businessDays.isOverdue(r) ? 'yes' : 'no']
        .map(cell).join(','));
    }

    // Every export is audit-logged: who, when, how many rows, which filters.
    await logAudit(req, 'CRM_EXPORT_CSV', 'inquiries', 'export', { rows: rows.length, filters: req.query });

    const stamp = new Date().toISOString().slice(0, 10);
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="srca-crm-${stamp}.csv"`);
    res.set('Cache-Control', 'no-store');
    res.send(`﻿${lines.join('\r\n')}\r\n`); // BOM so Excel reads UTF-8 names correctly
  } catch (err) {
    next(err);
  }
});

// Fallback first replies if the email_templates table has no row for a type.
// Staff edit and send these themselves; nothing here is ever auto-sent.
const FALLBACK_REPLY = 'Hi {{first_name}},\n\nThank you for contacting Solomon Rise & Care. I wanted to follow up personally on your {{inquiry_type}} inquiry.\n\nBest,\n{{staff_name}}';

// Pick the editable template for this inquiry type and fill in the blanks.
async function replyTemplate(inquiry, staffName) {
  let body = FALLBACK_REPLY;
  try {
    const { rows } = await db.query(
      `SELECT body_text FROM email_templates
        WHERE (inquiry_type = $1 AND template_key LIKE 'first_reply_%')
           OR template_key = 'first_reply_general'
        ORDER BY (inquiry_type = $1) DESC NULLS LAST
        LIMIT 1`,
      [inquiry.inquiry_type]
    );
    if (rows.length) body = rows[0].body_text;
  } catch (err) { /* table missing: use the fallback */ }
  const firstName = String(inquiry.contact_name || '').trim().split(/\s+/)[0] || 'there';
  return body
    .replace(/\{\{first_name\}\}/g, firstName)
    .replace(/\{\{staff_name\}\}/g, staffName || 'The SR&C team')
    .replace(/\{\{inquiry_type\}\}/g, String(inquiry.inquiry_type || 'general').replace(/_/g, ' / '));
}

// One inquiry, with its notes and status.
router.get('/crm/:id', canViewCrm, async (req, res, next) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'That inquiry');
  try {
    const { rows } = await db.query(
      `SELECT i.*, pl.slug AS pillar_slug, pl.name AS pillar_name,
              EXISTS (SELECT 1 FROM email_outbox eo WHERE eo.inquiry_id=i.id
                AND eo.message_kind='receipt' AND eo.state='accepted') AS receipt_provider_accepted,
              c.full_name AS contact_name, c.email AS contact_email, c.phone AS contact_phone,
              c.organization_name, c.organization_role, c.country_state, c.newsletter_opt_in, c.updated_at::text AS contact_version,
              ARRAY(SELECT st.label FROM inquiry_support_types ist
                      JOIN support_types st ON st.id = ist.support_type_id
                     WHERE ist.inquiry_id = i.id ORDER BY st.display_order) AS support_labels,
              o.full_name AS owner_name
         FROM inquiries i
         JOIN contacts c ON c.id = i.contact_id
         LEFT JOIN pillars pl ON pl.id = i.pillar_id
         LEFT JOIN users o ON o.id = i.owner_user_id
        WHERE i.id = $1`,
      [id]
    );
    if (!rows.length) return notFound(res, 'That inquiry');
    const inquiry = maskRow(rows[0], req.user);
    const seesMoney = hasPermission(req.user, 'crm:view_financials');

    const [notes, ticked, related, pillars] = await Promise.all([
      // Notes marked financial are hidden from people without money access.
      db.query(
        `SELECT n.id, n.author_user_id, n.is_financial, n.note_body, n.note_kind, n.created_at, n.edited_at, n.version_number,
                u.full_name AS author_name
           FROM inquiry_notes n LEFT JOIN users u ON u.id = n.author_user_id
          WHERE n.inquiry_id = $1 AND (n.is_financial = FALSE OR $2)
          ORDER BY n.created_at DESC`, [id, seesMoney]),
      db.query(
        `SELECT p.slug, p.name FROM inquiry_pillars ip JOIN pillars p ON p.id = ip.pillar_id
          WHERE ip.inquiry_id = $1 ORDER BY p.display_order`, [id]),
      // Other inquiries from the same person (dedupe by email means one contact).
      db.query(
        `SELECT id, inquiry_type, status, created_at FROM inquiries
          WHERE contact_id = $1 AND id <> $2 ORDER BY created_at DESC LIMIT 20`, [rows[0].contact_id, id]),
      allPillars(),
    ]);

    res.render('admin/crm-detail', {
      title: `Inquiry #${id}`,
      inquiry,
      notes: notes.rows,
      ticked: ticked.rows,
      allPillars: pillars,
      related: related.rows,
      owners: await crmOwners(),
      statuses: INQUIRY_STATUSES,
      types: triageRules.INQUIRY_TYPES,
      replyDue: businessDays.replyDueDate(inquiry),
      template: await replyTemplate(inquiry, req.user.name),
      seesMoney,
      currentUserId: req.user.id,
    });
  } catch (err) {
    next(err);
  }
});

// Changes the inquiry status.
router.post('/crm/:id/status', canViewCrm, requireCrmEdit, async (req, res, next) => {
  const id = toId(req.params.id);
  const status = String(req.body.status || '');
  if (!id) return notFound(res, 'That inquiry');
  if (!INQUIRY_STATUSES.includes(status)) {
    flash(req, 'error', 'Please pick one of the five statuses.');
    return res.redirect(303, `/admin/crm/${id}`);
  }
  try {
    const before = await db.query('SELECT status FROM inquiries WHERE id = $1', [id]);
    if (!before.rows.length) return notFound(res, 'That inquiry');
    // Moving out of "New" means a person has responded, which clears the
    // 5-business-day overdue flag (the auto-reply never does this).
    // "Closed" needs a closed date (DB rule); reopening clears it.
    await db.query(
      `UPDATE inquiries
          SET status = $2::varchar,
              last_human_response_at = CASE WHEN $2::varchar <> 'New'
                                            THEN COALESCE(last_human_response_at, NOW())
                                            ELSE last_human_response_at END,
              closed_at = CASE WHEN $2::varchar = 'Closed' THEN COALESCE(closed_at, NOW()) ELSE NULL END,
              updated_at = NOW()
        WHERE id = $1`,
      [id, status]
    );
    await logAudit(req, 'CRM_STATUS_CHANGED', 'inquiries', id, { from: before.rows[0].status, to: status });
    flash(req, 'success', `Status set to ${status}.`);
    res.redirect(303, `/admin/crm/${id}`);
  } catch (err) {
    next(err);
  }
});

// Adds a private note. The note text is not copied into the audit log.
router.post('/crm/:id/note', canViewCrm, requireCrmEdit, async (req, res, next) => {
  const id = toId(req.params.id);
  const body = String(req.body.note || '').trim().slice(0, 4000);
  if (!id) return notFound(res, 'That inquiry');
  if (!body) {
    flash(req, 'error', 'The note was empty.');
    return res.redirect(303, `/admin/crm/${id}`);
  }
  const replied = req.body.replied === 'on';
  // Only people who can see money may file a note as financial.
  const financial = req.body.is_financial === 'on' && hasPermission(req.user, 'crm:view_financials');
  try {
    await db.withTransaction(async (client) => {
      await client.query(
        `INSERT INTO inquiry_notes (inquiry_id, author_user_id, note_kind, note_body, is_financial)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, req.user.id, replied ? 'human_reply' : 'note', body, financial]
      );
      // "I replied to this person" records a human response (clears overdue).
      if (replied) {
        await client.query('UPDATE inquiries SET last_human_response_at = NOW(), updated_at = NOW() WHERE id = $1', [id]);
      }
      // We log that a note was added, not its text (it may hold personal details).
      await logAudit(req, 'CRM_NOTE_ADDED', 'inquiries', id, { replied, financial }, client);
    });
    flash(req, 'success', 'Note saved.');
    res.redirect(303, `/admin/crm/${id}`);
  } catch (err) {
    if (err.code === '23503') return notFound(res, 'That inquiry'); // no such inquiry
    next(err);
  }
});

// Picks who owns this inquiry.
router.post('/crm/:id/owner', canViewCrm, requireCrmEdit, async (req, res, next) => {
  const id = crmStaff.id(req.params.id);
  if (!id) return notFound(res, 'That inquiry');
  const newOwner = req.body.owner_user_id === '' ? null : crmStaff.id(req.body.owner_user_id);
  if (req.body.owner_user_id !== '' && !newOwner) {
    return res.status(400).render('admin/message', { title: 'Invalid owner', heading: 'Invalid owner', message: 'Choose an eligible staff member, or choose Unassigned.' });
  }
  try {
    const result = await db.withTransaction(async (client) => {
      const before = await client.query('SELECT owner_user_id, triage_source FROM inquiries WHERE id = $1 FOR UPDATE', [id]);
      if (!before.rows.length) return 'missing';
      const old = before.rows[0];
      if (String(old.owner_user_id || '') !== req.body.expected_owner_id) return 'conflict';
      if (newOwner && !await crmStaff.eligible(client, newOwner)) return 'invalid';
      if (old.owner_user_id === newOwner) return 'unchanged';
      await client.query(
        "UPDATE inquiries SET owner_user_id = $2, triage_source = 'manual', owner_assignment_version = owner_assignment_version + 1, updated_at = NOW() WHERE id = $1",
        [id, newOwner]
      );
      await logAudit(req, 'TRIAGE_OVERRIDE', 'inquiries', id, {
        field_changed: 'owner_user_id', old_value: old.owner_user_id,
        new_value: newOwner, suggested_by: old.triage_source,
      }, client);
      await emailOutbox.cancelOldOwners(client, id);
      await emailOutbox.enqueue(client, id, { receipt: false });
      return 'changed';
    });
    if (result === 'missing') return notFound(res, 'That inquiry');
    if (result === 'conflict' || result === 'invalid') {
      return res.status(result === 'conflict' ? 409 : 400).render('admin/message', {
        title: 'Check owner', heading: 'Check owner', message: result === 'conflict'
          ? 'The owner changed. Reload before trying again.' : 'Choose active staff with CRM access.',
      });
    }
    flash(req, 'success', result === 'unchanged' ? 'Owner is unchanged.' : 'Owner updated.');
    res.redirect(303, `/admin/crm/${id}`);
  } catch (err) {
    next(err);
  }
});

// Change the sorted type or pillar (staff can override any rules/AI suggestion).
router.post('/crm/:id/triage', canViewCrm, requireCrmEdit, async (req, res, next) => {
  const id = crmStaff.id(req.params.id);
  if (!id) return notFound(res, 'That inquiry');
  const type = req.body.inquiry_type;
  const pillarId = req.body.pillar_id === '' ? null : crmStaff.id(req.body.pillar_id);
  if (!triageRules.INQUIRY_TYPES.includes(type) || (req.body.pillar_id !== '' && !pillarId)
    || !triageRules.INQUIRY_TYPES.includes(req.body.previous_type)
    || (req.body.previous_pillar !== '' && !crmStaff.id(req.body.previous_pillar))) return res.sendStatus(400);
  try {
    const found = await db.withTransaction(async client => {
    const before = await client.query(
      'SELECT inquiry_type, pillar_id, triage_source, ai_triage_json FROM inquiries WHERE id = $1 FOR UPDATE', [id]
    );
    if (!before.rows.length) return false;
    const old = before.rows[0];
    if (old.inquiry_type !== req.body.previous_type || String(old.pillar_id || '') !== req.body.previous_pillar) {
      throw Object.assign(new Error('Sorting changed. Reload before saving.'), {status:409});
    }
    if (pillarId && !(await client.query('SELECT id FROM pillars WHERE id=$1',[pillarId])).rowCount) {
      throw Object.assign(new Error('Choose a valid pillar.'), {status:400});
    }
    if (old.inquiry_type === type && old.pillar_id === pillarId) return true;
    await client.query(
      "UPDATE inquiries SET inquiry_type = $2, pillar_id = $3, triage_source = 'manual', updated_at = NOW() WHERE id = $1",
      [id, type, pillarId]
    );
    // One audit row per field that actually changed. If the AI had made a
    // suggestion we also record what it said, to measure its accuracy later.
    const ai = old.ai_triage_json || null;
    for (const [field, oldValue, newValue] of [['inquiry_type', old.inquiry_type, type], ['pillar_id', old.pillar_id, pillarId]]) {
      if (oldValue !== newValue) {
        await logAudit(req, ai ? 'AI_TRIAGE_OVERRIDE' : 'TRIAGE_OVERRIDE', 'inquiries', id, {
          field_changed: field,
          old_value: oldValue,
          new_value: newValue,
          suggested_by: old.triage_source,
          ai_value: ai ? (field === 'inquiry_type' ? ai.inquiry_type : ai.pillar_slug) : undefined,
        }, client);
      }
    }
    return true;
    });
    if (!found) return notFound(res, 'That inquiry');
    flash(req, 'success', 'Sorting updated.');
    res.redirect(303, `/admin/crm/${id}`);
  } catch (err) {
    if (err.status) return res.status(err.status).render('admin/message',{title:'Sorting',heading:'Sorting',message:err.message});
    next(err);
  }
});

// ---------------------------------------------------------------------------
// CRM: Create, Update contact, Delete (full CRUD on inquiries, review P0 #4)
// ---------------------------------------------------------------------------

// Where a hand-logged inquiry came from. Stored in source_page as "staff:<how>"
// so reports can tell website forms from inquiries staff typed in.
const MANUAL_SOURCES = { phone: 'Phone call', email: 'Email', in_person: 'In person', event: 'Event' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Create: staff log an inquiry that came in by phone, email or in person, so
// every lead lives in the CRM and gets the same 5-business-day clock.
router.post('/crm', canViewCrm, requireCrmEdit, async (req, res, next) => {
  const b = req.body || {};
  const name = String(b.full_name || '').trim().slice(0, 150);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 255);
  const message = String(b.message || '').trim().slice(0, 4000);
  const type = triageRules.normalizeType(b.inquiry_type);
  const pillarId = toId(b.pillar_id);
  const source = Object.prototype.hasOwnProperty.call(MANUAL_SOURCES, b.source) ? b.source : 'email';
  const organization = String(b.organization || '').trim().slice(0, 150) || null;
  // Giving range: a category from the same USD list as the public form, and
  // only if this person may see money at all. Anything else is not stored.
  const givingRange = hasPermission(req.user, 'crm:view_financials') && GIVING_RANGES.includes(b.giving_range)
    ? b.giving_range : null;
  // Consent is never assumed: the staff member attests that the person agreed
  // to be contacted and says how. Who attested and when is the audit row below.
  const consentAttested = b.consent_attested === 'on' || b.consent_attested === 'true';
  const consentMethod = Object.prototype.hasOwnProperty.call(CONSENT_METHODS, b.consent_method) ? b.consent_method : null;
  // Keeps what the person typed, so a mistake does not wipe the form.
  const saveDraft = () => {
    if (!req.session) return;
    req.session.newInquiryDraft = {
      full_name: name,
      email,
      phone: String(b.phone || '').trim().slice(0, 50),
      organization: organization || '',
      inquiry_type: type,
      pillar_id: pillarId ? String(pillarId) : '',
      source,
      giving_range: givingRange || '',
      message,
      consent_method: consentMethod || '',
    };
  };
  if (!name || !EMAIL_RE.test(email) || !message) {
    saveDraft();
    flash(req, 'error', 'A name, a valid email and a short summary of what they asked are required.');
    return res.redirect(303, '/admin/crm#new-inquiry');
  }
  if (!consentAttested || !consentMethod) {
    saveDraft();
    flash(req, 'error', 'Only log someone who agreed to be contacted: tick the consent box and say how they agreed.');
    return res.redirect(303, '/admin/crm#new-inquiry');
  }
  // Same conditional rules as the public form (services/inquiryValidation.js).
  const ruleError = conditionalRuleError({
    inquiryType: type, organization, givingRange: String(b.giving_range || '').trim(), universityProgram: null,
  });
  if (ruleError) {
    saveDraft();
    flash(req, 'error', ruleError.message);
    return res.redirect(303, '/admin/crm#new-inquiry');
  }
  try {
    // Same rules table as the website form picks the owner.
    const rules = await triageRules.triage({ inquiryType: type, pillarId, message, givingRange });
    const newId = await db.withTransaction(async (client) => {
      // One contact per email (dedupe), exactly like the public form.
      const contact = await client.query(
        `INSERT INTO contacts (email, full_name, phone, organization_name)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE
           SET full_name = EXCLUDED.full_name,
               phone = COALESCE(EXCLUDED.phone, contacts.phone),
               organization_name = COALESCE(EXCLUDED.organization_name, contacts.organization_name)
         RETURNING id`,
        [email, name, String(b.phone || '').trim().slice(0, 50) || null, organization]
      );
      const inquiry = await client.query(
        `INSERT INTO inquiries
           (contact_id, inquiry_type, pillar_id, giving_range, message, consent_to_contact, source_page,
            status, owner_user_id, triage_source, triage_rule_id, partnership_fit, triaged_at)
         VALUES ($1, $2, $3, $4, $5, TRUE, $6, 'New', $7, 'rules', $8, $9, NOW())
         RETURNING id`,
        [contact.rows[0].id, rules.inquiry_type, rules.pillar_id, givingRange, message,
          `staff:${source}`, rules.owner_user_id, rules.triage_rule_id, rules.partnership_fit]
      );
      const id = inquiry.rows[0].id;
      if (rules.pillar_id) {
        await client.query('INSERT INTO inquiry_pillars (inquiry_id, pillar_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [id, rules.pillar_id]);
      }
      // No names or message text in the audit log, only what kind of record it was.
      // The audit row (actor + time) is the record of the consent attestation.
      await logAudit(req, 'CRM_INQUIRY_CREATED', 'inquiries', id, {
        inquiry_type: rules.inquiry_type, source, consent_attested: true, consent_method: consentMethod,
      }, client);
      await emailOutbox.enqueue(client, id, { receipt: false });
      return id;
    });
    flash(req, 'success', `Inquiry #${newId} logged. The reply clock starts now.`);
    res.redirect(303, `/admin/crm/${newId}`);
  } catch (err) {
    next(err);
  }
});

// Update: fix a contact's name, email, phone or organization. The email is
// unique (one contact per person), so changing it to one we already have is
// refused instead of silently merging two people.
router.post('/crm/:id/contact', canViewCrm, requireCrmEdit, async (req, res, next) => {
  const id = crmStaff.id(req.params.id);
  if (!id) return notFound(res, 'That inquiry');
  const b = req.body || {};
  if (typeof b.contact_version !== 'string' || b.contact_version.length > 80) {
    return res.status(400).render('admin/message', { title: 'Reload contact', heading: 'Reload contact', message: 'Reload this inquiry before editing its contact.' });
  }
  const values = {
    full_name: String(b.full_name || '').trim().slice(0, 150),
    email: String(b.email || '').trim().toLowerCase().slice(0, 255),
    phone: String(b.phone || '').trim().slice(0, 50) || null,
    organization_name: String(b.organization_name || '').trim().slice(0, 150) || null,
    organization_role: String(b.organization_role || '').trim().slice(0, 100) || null,
    country_state: String(b.country_state || '').trim().slice(0, 100) || null,
    newsletter_opt_in: b.newsletter_opt_in === 'on' || b.newsletter_opt_in === 'true' || b.newsletter_opt_in === '1',
  };
  if (!values.full_name || !EMAIL_RE.test(values.email)) {
    flash(req, 'error', 'The contact needs a name and a valid email.');
    return res.redirect(303, `/admin/crm/${id}`);
  }
  try {
    const result = await db.withTransaction(async (client) => {
      const before = await client.query(
        `SELECT c.id,c.full_name,c.email,c.phone,c.organization_name,c.organization_role,
                c.country_state,c.newsletter_opt_in,c.updated_at::text AS version
         FROM inquiries i JOIN contacts c ON c.id=i.contact_id WHERE i.id=$1 FOR UPDATE OF i,c`, [id]);
      if (!before.rowCount) return 'missing';
      const old = before.rows[0];
      if (old.version !== b.contact_version) return 'conflict';
      await client.query(
        `UPDATE contacts
            SET full_name=$2,email=$3,phone=$4,organization_name=$5,
                organization_role=$6,country_state=$7,newsletter_opt_in=$8
          WHERE id=$1`,
        [old.id,values.full_name,values.email,values.phone,values.organization_name,
         values.organization_role,values.country_state,values.newsletter_opt_in]);
      const changed = Object.keys(values).filter((k) => String(old[k] ?? '') !== String(values[k] ?? ''));
      await logAudit(req, 'CRM_CONTACT_UPDATED', 'contacts', old.id, { inquiry_id: id, fields_changed: changed }, client);
      return 'saved';
    });
    if (result === 'missing') return notFound(res, 'That inquiry');
    if (result === 'conflict') return res.status(409).render('admin/message', {
      title: 'Contact changed', heading: 'Contact changed', message: 'This shared contact changed. Reload before saving.' });
    flash(req, 'success', 'Contact details saved.');
    res.redirect(303, `/admin/crm/${id}`);
  } catch (err) {
    if (err.code === '23505') {
      flash(req, 'error', 'Another contact already uses that email. Open that contact instead.');
      return res.redirect(303, `/admin/crm/${id}`);
    }
    next(err);
  }
});

// Delete one note. Its author can remove it (a typo, a note on the wrong
// inquiry), and so can someone with financial access. Financial notes can
// only be removed by people who could see them. The audit row records that a
// note was deleted and what kind it was, never its text.
router.post('/crm/:id/notes/:noteId/delete', canViewCrm, requireCrmEdit, async (req, res, next) => {
  const id = crmStaff.id(req.params.id);
  const noteId = crmStaff.id(req.params.noteId);
  if (!id || !noteId) return notFound(res, 'That note');
  if (req.body.confirm !== 'on') {
    flash(req, 'error', 'Tick "Confirm" to delete the note.');
    return res.redirect(303, `/admin/crm/${id}`);
  }
  try {
    const result = await db.withTransaction(async (client) => {
      const found = await client.query(
        'SELECT id,author_user_id,note_kind,is_financial,version_number FROM inquiry_notes WHERE id=$1 AND inquiry_id=$2 FOR UPDATE', [noteId,id]);
      const note = found.rows[0];
      if (!note) return 'missing';
      const seesMoney = hasPermission(req.user, 'crm:view_financials');
      if ((note.is_financial && !seesMoney) || (!seesMoney && note.author_user_id !== req.user.id)) return 'forbidden';
      if (note.version_number !== crmStaff.id(req.body.version_number)) return 'conflict';
      const gone = await client.query('DELETE FROM inquiry_notes WHERE id=$1 AND inquiry_id=$2 RETURNING id', [noteId,id]);
      if (!gone.rowCount) return 'missing';
      await logAudit(req, 'CRM_NOTE_DELETED', 'inquiry_notes', noteId, {
        inquiry_id: id, note_kind: note.note_kind, is_financial: note.is_financial, author_user_id: note.author_user_id,
      }, client);
      return 'deleted';
    });
    if (result === 'missing') return notFound(res, 'That note');
    if (result === 'forbidden') return forbidden(req, res, 'You can only delete notes you wrote.');
    if (result === 'conflict') return res.status(409).render('admin/message', {
      title: 'Note changed', heading: 'Note changed', message: 'This note changed. Reload before deleting it.' });
    flash(req, 'success', 'Note deleted.');
    res.redirect(303, `/admin/crm/${id}`);
  } catch (err) {
    next(err);
  }
});

// Delete a whole inquiry (Master Admin: crm:view_financials). The usual reason
// is a person asking SR&C to remove their details, or obvious spam, so this
// is a real delete: its notes and pillar links go with it (ON DELETE CASCADE).
// If the contact has no other inquiries or university applications, the
// contact row is removed too, so no personal details are left behind.
// History is kept where it matters: the audit row records who deleted which
// inquiry, its type, status and dates (no name, email or message).
router.post('/crm/:id/delete', requirePermission('crm:view_financials'), async (req, res, next) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'That inquiry');
  if (req.body.confirm !== 'on') {
    flash(req, 'error', 'Tick "I understand this can\'t be undone" to delete the inquiry.');
    return res.redirect(303, `/admin/crm/${id}`);
  }
  const reason = String(req.body.reason || '').trim().slice(0, 200) || null;
  try {
    const deleted = await db.withTransaction(async (client) => {
      const gone = await client.query(
        `DELETE FROM inquiries WHERE id = $1
         RETURNING id, contact_id, inquiry_type, status, created_at, source_page`,
        [id]
      );
      if (!gone.rowCount) return null;
      const row = gone.rows[0];
      // A separate statement after the lock gets a fresh READ COMMITTED snapshot
      // if attachment of this person on another case was still committing.
      await client.query('SELECT id FROM contacts WHERE id=$1 FOR UPDATE', [row.contact_id]);
      const contact = await client.query(
        `DELETE FROM contacts c
          WHERE c.id = $1
            AND NOT EXISTS (SELECT 1 FROM inquiries i WHERE i.contact_id = c.id)
            AND NOT EXISTS (SELECT 1 FROM university_applications a WHERE a.contact_id = c.id)
            AND NOT EXISTS (SELECT 1 FROM inquiry_contacts ic WHERE ic.contact_id = c.id)
          RETURNING id`,
        [row.contact_id]
      );
      await logAudit(req, 'CRM_INQUIRY_DELETED', 'inquiries', id, {
        inquiry_type: row.inquiry_type,
        status: row.status,
        received_at: row.created_at,
        source_page: row.source_page,
        contact_removed: contact.rowCount > 0,
        reason,
      }, client);
      return row;
    });
    if (!deleted) return notFound(res, 'That inquiry');
    flash(req, 'success', `Inquiry #${id} deleted.`);
    res.redirect(303, '/admin/crm');
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Consent (consent:manage)
// ---------------------------------------------------------------------------
router.get('/consent', requirePermission('consent:manage'), async (req, res, next) => {
  try {
    const page = Math.max(1,Math.min(100000,crmStaff.id(req.query.page)||1));
    const consents = await consentService.listConsents({ page });
    res.set('Cache-Control','no-store');
    res.render('admin/consent', { title: 'Consent records', consents:consents.slice(0,50),page,more:consents.length>50 });
  } catch (err) {
    next(err);
  }
});

// Takes permission back. The story or photo leaves the public site right away.
router.post('/consent/:id/withdraw', requirePermission('consent:manage'), async (req, res, next) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'That consent record');
  try {
    const result = await consentService.withdrawConsent(id, req.user.id);
    if (result.notFound) return notFound(res, 'That consent record');
    flash(req, 'success', result.alreadyWithdrawn
      ? 'Consent was already withdrawn.'
      : `Consent withdrawn. ${result.mediaUnpublished} photo(s) removed from the public site.`);
    res.redirect(303, '/admin/consent');
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Site editor / CMS (cms:edit to save drafts, cms:publish to go live)
// ---------------------------------------------------------------------------
router.use(require('./cmsSections')({ flash, notFound }));
router.use(require('./cmsBusinesses')({ flash, notFound }));
router.use(require('./storiesCorrections')({ flash, notFound }));

// ---------------------------------------------------------------------------
// Accountability documents: full CRUD (cms:edit; going public needs cms:publish)
//
// Annual reports, governance papers and financial summaries listed on the
// public /accountability page. Staff paste a link (https://...) to the file;
// uploading PDFs here is a later step. Rules:
//   - cms:edit can add, edit and delete documents, but new ones start hidden.
//   - only cms:publish can switch a document public or hidden, and only
//     cms:publish can delete one that is public right now.
// Deleting is a real delete. Everything about a document is public
// information, so the audit row keeps a full copy (title, period, link): if a
// report is removed by mistake, it can be put back from the log.
// ---------------------------------------------------------------------------
const DOC_CATEGORIES = { annual_report: 'Annual report', governance: 'Governance', financial_summary: 'Financial summary' };
const canEditDocs = requirePermission('cms:edit', 'cms:publish');

// Clean and check the form. Returns { values } or { error }.
// hasFile: the document already has an uploaded file (media_id), so a link is optional.
function documentInput(body, hasFile = false) {
  const b = body || {};
  const values = {
    doc_category: Object.prototype.hasOwnProperty.call(DOC_CATEGORIES, b.doc_category) ? b.doc_category : null,
    title: String(b.title || '').trim().slice(0, 180),
    reporting_period: String(b.reporting_period || '').trim().slice(0, 80),
    summary: String(b.summary || '').trim().slice(0, 2000) || null,
    external_url: String(b.external_url || '').trim().slice(0, 255) || null,
    display_order: Math.min(999, Math.max(1, Number.parseInt(b.display_order, 10) || 1)),
  };
  if (!values.doc_category) return { error: 'Pick what kind of document this is.' };
  if (!values.title || !values.reporting_period) return { error: 'A title and a reporting period (for example "Jan-Dec 2026") are required.' };
  // https only: the public page links straight to it.
  if (values.external_url ? !/^https:\/\/[^\s]+$/i.test(values.external_url) : !hasFile) {
    return { error: 'The link must start with https://' };
  }
  return { values };
}

// Loads one public report file.
async function loadDocument(id) {
  const { rows } = await db.query('SELECT * FROM accountability_documents WHERE id = $1', [id]);
  return rows[0] || null;
}

// The list of accountability files staff can publish.
router.get('/documents', canEditDocs, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT d.*, u.full_name AS uploaded_by_name
         FROM accountability_documents d LEFT JOIN users u ON u.id = d.uploaded_by
        ORDER BY d.display_order, d.created_at DESC`
    );
    // ?edit=<id> opens that document in the form instead of a blank one.
    const editId = toId(req.query.edit);
    const doc = editId ? rows.find((d) => d.id === editId) || null : null;
    res.render('admin/documents', {
      title: 'Accountability documents', documents: rows, doc, categories: DOC_CATEGORIES,
      canPublish: hasPermission(req.user, 'cms:publish'),
    });
  } catch (err) {
    next(err);
  }
});

// Create
router.post('/documents', canEditDocs, async (req, res, next) => {
  const { values, error } = documentInput(req.body);
  if (error) {
    flash(req, 'error', error);
    return res.redirect(303, '/admin/documents');
  }
  const makePublic = req.body.is_public === 'on' && hasPermission(req.user, 'cms:publish');
  try {
    const r = await db.query(
      `INSERT INTO accountability_documents
         (doc_category, title, reporting_period, summary, external_url, display_order, is_public, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [values.doc_category, values.title, values.reporting_period, values.summary, values.external_url,
        values.display_order, makePublic, req.user.id]
    );
    await logAudit(req, 'DOCUMENT_CREATED', 'accountability_documents', r.rows[0].id, { ...values, is_public: makePublic });
    flash(req, 'success', makePublic
      ? `"${values.title}" added and shown on the Accountability page.`
      : `"${values.title}" added. It stays hidden until someone with publish access shows it.`);
    res.redirect(303, '/admin/documents');
  } catch (err) {
    next(err);
  }
});

// Update
router.post('/documents/:id', canEditDocs, async (req, res, next) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'That document');
  try {
    const before = await loadDocument(id);
    if (!before) return notFound(res, 'That document');
    const { values, error } = documentInput(req.body, Boolean(before.media_id));
    if (error) {
      flash(req, 'error', error);
      return res.redirect(303, `/admin/documents?edit=${id}`);
    }
    // Only publishers can change whether it is public; editors keep what it was.
    const isPublic = hasPermission(req.user, 'cms:publish') ? req.body.is_public === 'on' : before.is_public;
    await db.query(
      `UPDATE accountability_documents
          SET doc_category = $2, title = $3, reporting_period = $4, summary = $5,
              external_url = $6, display_order = $7, is_public = $8
        WHERE id = $1`,
      [id, values.doc_category, values.title, values.reporting_period, values.summary,
        values.external_url, values.display_order, isPublic]
    );
    // Old and new values: all of this is public information, no personal data.
    const changes = {};
    for (const k of [...Object.keys(values), 'is_public']) {
      const after = k === 'is_public' ? isPublic : values[k];
      if (String(before[k] ?? '') !== String(after ?? '')) changes[k] = { from: before[k], to: after };
    }
    await logAudit(req, 'DOCUMENT_UPDATED', 'accountability_documents', id, { changes });
    flash(req, 'success', `"${values.title}" saved.`);
    res.redirect(303, '/admin/documents');
  } catch (err) {
    next(err);
  }
});

// Delete (confirm box required)
router.post('/documents/:id/delete', canEditDocs, async (req, res, next) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'That document');
  if (req.body.confirm !== 'on') {
    flash(req, 'error', 'Tick "Confirm" to delete the document.');
    return res.redirect(303, '/admin/documents');
  }
  try {
    const doc = await loadDocument(id);
    if (!doc) return notFound(res, 'That document');
    if (doc.is_public && !hasPermission(req.user, 'cms:publish')) {
      return refuse(req, res, 'DOCUMENT_DELETE', 'accountability_documents', id,
        'This document is live on the website. Someone with publish access has to hide or delete it.');
    }
    await db.withTransaction(async (client) => {
      await client.query('DELETE FROM accountability_documents WHERE id = $1', [id]);
      await logAudit(req, 'DOCUMENT_DELETED', 'accountability_documents', id, {
        doc_category: doc.doc_category, title: doc.title, reporting_period: doc.reporting_period,
        external_url: doc.external_url, media_id: doc.media_id, was_public: doc.is_public,
      }, client);
    });
    flash(req, 'success', `"${doc.title}" deleted.`);
    res.redirect(303, '/admin/documents');
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Users and roles (roles:manage)
// ---------------------------------------------------------------------------
router.get('/users', requirePermission('roles:manage'), async (req, res, next) => {
  try {
    const [users, roles] = await Promise.all([
      db.query(
        `SELECT u.id, u.full_name, u.email, u.is_active, u.mfa_enabled, u.last_login_at,
                COALESCE(array_agg(r.role_name ORDER BY r.role_name) FILTER (WHERE r.id IS NOT NULL), '{}') AS roles,
                COALESCE(bool_or(r.role_name = $1 OR r.brief_alias = 'admin'), FALSE) AS is_master
           FROM users u
           LEFT JOIN user_roles ur ON ur.user_id = u.id
           LEFT JOIN roles r ON r.id = ur.role_id
          GROUP BY u.id
          ORDER BY u.is_active DESC, u.full_name`, [MASTER_ROLE_NAME]),
      db.query(
        `SELECT r.id, r.role_name, r.brief_alias, r.description,
                COALESCE(array_agg(p.permission_key ORDER BY p.permission_key) FILTER (WHERE p.id IS NOT NULL), '{}') AS permission_keys
           FROM roles r
           LEFT JOIN role_permissions rp ON rp.role_id = r.id
           LEFT JOIN permissions p ON p.id = rp.permission_id
          GROUP BY r.id
          ORDER BY r.is_system_role DESC, r.role_name`),
    ]);
    // The dropdowns only offer roles this admin is allowed to hand out. The
    // server checks again on every post (a hidden option is not security).
    const grantable = roles.rows.filter((r) => !grantProblem(req.user, r.permission_keys, roleIsMaster(r)));
    // is_master above only looks at the Master role itself; a custom role
    // holding all 8 keys is still caught by the server checks on each post.
    res.render('admin/users', {
      title: 'Users',
      users: users.rows,
      roles: grantable,
      allRoles: roles.rows,
      currentUserId: req.user.id,
    });
  } catch (err) {
    next(err);
  }
});

// Adds a staff user. They set up their sign-in code on the first login.
router.post('/users', requirePermission('roles:manage'), async (req, res, next) => {
  const fullName = String(req.body.full_name || '').trim().slice(0, 150);
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 255);
  const password = String(req.body.temp_password || '');
  const roleId = toId(req.body.role_id);
  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || !roleId) {
    flash(req, 'error', 'Name, a valid email, a role, and a temporary password of at least 12 characters are required.');
    return res.redirect(303, '/admin/users');
  }
  try {
    // A new account must not be a back door to more power than the creator has.
    const role = await loadRole(roleId);
    if (!role) return notFound(res, 'That role');
    const problem = grantProblem(req.user, role.permission_keys, roleIsMaster(role));
    if (problem) return refuse(req, res, 'USER_CREATE', 'roles', roleId, problem);

    const bcrypt = require('bcrypt');
    const hash = await bcrypt.hash(password, 12);
    const newId = await db.withTransaction(async (client) => {
      // MFA is NOT set up here on purpose: the new person enrolls their own
      // authenticator app at first sign-in (totp_secret starts empty).
      const u = await client.query(
        'INSERT INTO users (email, full_name, password_hash) VALUES ($1, $2, $3) RETURNING id',
        [email, fullName, hash]
      );
      await client.query(
        'INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES ($1, $2, $3)',
        [u.rows[0].id, roleId, req.user.id]
      );
      await logAudit(req, 'USER_CREATED', 'users', u.rows[0].id, { role_id: roleId }, client);
      return u.rows[0].id;
    });
    flash(req, 'success', `User #${newId} created. Share the temporary password privately; they set up MFA at first sign-in.`);
    res.redirect(303, '/admin/users');
  } catch (err) {
    if (err.code === '23505') { // unique violation: email already used
      flash(req, 'error', 'A user with that email already exists.');
      return res.redirect(303, '/admin/users');
    }
    next(err);
  }
});

// Changes which roles a person has. Nobody can raise their own power.
router.post('/users/:id/roles', requirePermission('roles:manage'), async (req, res, next) => {
  const userId = toId(req.params.id);
  const roleId = toId(req.body.role_id);
  const remove = req.body.action === 'remove';
  if (!userId || !roleId) return notFound(res, 'That user or role');
  try {
    // Rule 1: nobody edits their own roles (no self-promotion, and a Master
    // Admin can't accidentally remove their own access).
    if (userId === req.user.id) {
      return refuse(req, res, remove ? 'ROLE_REMOVE' : 'ROLE_ASSIGN', 'users', userId,
        "You can't change your own roles. Ask another admin.");
    }
    const [role, target] = await Promise.all([loadRole(roleId), loadTargetUser(userId)]);
    if (!role || !target) return notFound(res, 'That user or role');
    const masterRole = roleIsMaster(role);

    // Rules 2 and 3: the same check for adding AND removing, so a Role & User
    // Admin can't strip the Master Admin's role either.
    const problem = grantProblem(req.user, role.permission_keys, masterRole)
      || (isMasterAdmin(target) && !isMasterAdmin(req.user) ? 'Only a Master Admin can change a Master Admin\'s roles.' : null);
    if (problem) return refuse(req, res, remove ? 'ROLE_REMOVE' : 'ROLE_ASSIGN', 'users', userId, problem);

    if (remove) {
      // Rule 4: keep at least one active Master Admin.
      if (masterRole && target.is_active && isMasterAdmin(target) && (await activeMasterCount()) <= 1) {
        return refuse(req, res, 'ROLE_REMOVE', 'users', userId, 'This is the last active Master Admin, so the role stays.');
      }
      await db.query('DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2', [userId, roleId]);
    } else {
      await db.query(
        `INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES ($1, $2, $3)
         ON CONFLICT (user_id, role_id) DO NOTHING`,
        [userId, roleId, req.user.id]
      );
    }
    await logAudit(req, remove ? 'ROLE_REMOVED' : 'ROLE_ASSIGNED', 'user_roles', `${userId}:${roleId}`,
      { role_name: role.role_name });
    flash(req, 'success', remove ? 'Role removed.' : 'Role assigned.');
    res.redirect(303, '/admin/users');
  } catch (err) {
    next(err);
  }
});

// Shared guard for account actions on someone else (deactivate, MFA reset,
// sign out everywhere): only a Master Admin may do these to a Master Admin.
// Returns the target user, or null after it has already sent a response.
async function guardAccountAction(req, res, userId, attempted) {
  const target = await loadTargetUser(userId);
  if (!target) {
    notFound(res, 'That user');
    return null;
  }
  if (isMasterAdmin(target) && !isMasterAdmin(req.user)) {
    await refuse(req, res, attempted, 'users', userId, 'Only a Master Admin can do this to a Master Admin account.');
    return null;
  }
  return target;
}

// Soft deactivate / reactivate (never delete: keeps history attributed).
router.post('/users/:id/active', requirePermission('roles:manage'), async (req, res, next) => {
  const userId = toId(req.params.id);
  if (!userId) return notFound(res, 'That user');
  if (userId === req.user.id) {
    flash(req, 'error', "You can't deactivate your own account.");
    return res.redirect(303, '/admin/users');
  }
  const active = req.body.active === 'true';
  try {
    const target = await guardAccountAction(req, res, userId, active ? 'USER_REACTIVATE' : 'USER_DEACTIVATE');
    if (!target) return undefined;
    if (!active && target.is_active && isMasterAdmin(target) && (await activeMasterCount()) <= 1) {
      return refuse(req, res, 'USER_DEACTIVATE', 'users', userId, 'This is the last active Master Admin and can\'t be deactivated.');
    }
    await db.query('UPDATE users SET is_active = $2 WHERE id = $1', [userId, active]);
    // A deactivated user is already refused on their next click (loadUser
    // checks is_active), but we also end their live sessions so nothing of
    // theirs stays in the session store and the sign-in history shows the end.
    let sessionsEnded = 0;
    if (!active) sessionsEnded = await authHelpers.endSessionsForUser(userId, { endedBy: req.user.id });
    await logAudit(req, active ? 'USER_REACTIVATED' : 'USER_DEACTIVATED', 'users', userId,
      active ? {} : { sessions_ended: sessionsEnded });
    flash(req, 'success', active ? 'User reactivated.' : 'User deactivated. Their past work stays attributed to them.');
    res.redirect(303, '/admin/users');
  } catch (err) {
    next(err);
  }
});

// Changes a person's name or email.
router.post('/users/:id/profile', requirePermission('roles:manage'), async (req, res, next) => {
  const userId = toId(req.params.id);
  if (!userId) return notFound(res, 'That user');
  const fullName = String(req.body.full_name || '').trim().slice(0, 150);
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 255);
  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    flash(req, 'error', 'A full name and a valid email address are required.');
    return res.redirect(303, '/admin/users');
  }
  try {
    const target = await guardAccountAction(req, res, userId, 'USER_PROFILE_UPDATED');
    if (!target) return undefined;
    if (grantProblem(req.user, target.permissions, isMasterAdmin(target))) {
      return refuse(req, res, 'USER_PROFILE_UPDATED', 'users', userId,
        'You can only edit the profile of someone whose permissions you also hold.');
    }
    const { rows: clash } = await db.query('SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2', [email, userId]);
    if (clash.length) {
      flash(req, 'error', 'Another account already uses that email address.');
      return res.redirect(303, '/admin/users');
    }
    await db.withTransaction(async (client) => {
      await client.query('UPDATE users SET full_name = $1, email = $2, updated_at = NOW() WHERE id = $3', [fullName, email, userId]);
      await logAudit(req, 'USER_PROFILE_UPDATED', 'users', userId, { changed_name: true, changed_email: target.email !== email }, client);
    });
    flash(req, 'success', `Updated profile for ${fullName}.`);
    res.redirect(303, '/admin/users');
  } catch (err) {
    next(err);
  }
});

// Forgotten password: the admin types a temporary one and shares it privately.
// MFA is not touched. Setting someone's password is a step toward using their
// account, so the same rule as handing out roles applies: you can't do it to an
// account holding permissions you don't hold.
router.post('/users/:id/reset-password', requirePermission('roles:manage'), async (req, res, next) => {
  const userId = toId(req.params.id);
  if (!userId) return notFound(res, 'That user');
  if (userId === req.user.id) {
    flash(req, 'error', 'To change your own password, use "Change password" in the menu.');
    return res.redirect(303, '/admin/users');
  }
  const password = String(req.body.temp_password || '');
  try {
    const target = await guardAccountAction(req, res, userId, 'PASSWORD_RESET');
    if (!target) return undefined;
    if (grantProblem(req.user, target.permissions, isMasterAdmin(target))) {
      return refuse(req, res, 'PASSWORD_RESET', 'users', userId,
        'You can only reset the password of someone whose permissions you also hold.');
    }
    const problem = passwordProblem(password);
    if (problem) {
      flash(req, 'error', problem);
      return res.redirect(303, '/admin/users');
    }
    const bcrypt = require('bcrypt');
    // One transaction (middleware/auth.js setPassword): every session and
    // trusted device of theirs ends, and they must choose their own password
    // at next sign-in before anything else works.
    await authHelpers.setPassword(req, userId, await bcrypt.hash(password, 12), {
      mustChange: true, auditAction: 'PASSWORD_RESET',
    });
    flash(req, 'success', 'Temporary password set. Share it privately: they must choose their own when they sign in.');
    res.redirect(303, '/admin/users');
  } catch (err) {
    next(err);
  }
});

// One-click MFA reset for a lost or replaced phone. They re-enroll next sign-in.
// Uses the shared helper in middleware/auth.js, which also forgets their
// trusted devices and ENDS every live session (review P1 #7): otherwise a
// stolen phone would stay signed in for up to 14 days after the "reset".
// It writes its own MFA_RESET audit row with the number of sessions ended.
router.post('/users/:id/reset-mfa', requirePermission('roles:manage'), async (req, res, next) => {
  const userId = toId(req.params.id);
  if (!userId) return notFound(res, 'That user');
  try {
    const target = await guardAccountAction(req, res, userId, 'MFA_RESET');
    if (!target) return undefined;
    const ended = await authHelpers.resetMfa(req, userId);
    flash(req, 'success', `MFA reset and ${ended} live session(s) signed out. They set up their authenticator app again at next sign-in.`);
    res.redirect(303, '/admin/users');
  } catch (err) {
    next(err);
  }
});

// "Sign out everywhere": end every live session and forget trusted devices,
// without touching MFA (e.g. a shared phone was left signed in).
router.post('/users/:id/sign-out', requirePermission('roles:manage'), async (req, res, next) => {
  const userId = toId(req.params.id);
  if (!userId) return notFound(res, 'That user');
  try {
    const target = await guardAccountAction(req, res, userId, 'SESSIONS_END');
    if (!target) return undefined;
    const ended = await authHelpers.signOutEverywhere(req, userId);
    flash(req, 'success', `${ended} live session(s) signed out. They will need their authenticator code on every device.`);
    res.redirect(303, '/admin/users');
  } catch (err) {
    next(err);
  }
});

// The list of roles and what each one can do.
router.get('/roles', requirePermission('roles:manage'), async (req, res, next) => {
  try {
    const [roles, permissions] = await Promise.all([
      db.query(
        `SELECT r.id, r.role_name, r.description, r.is_system_role,
                COALESCE(array_agg(p.permission_key ORDER BY p.permission_key) FILTER (WHERE p.id IS NOT NULL), '{}') AS permission_keys,
                (SELECT COUNT(*) FROM user_roles ur WHERE ur.role_id = r.id)::int AS user_count
           FROM roles r
           LEFT JOIN role_permissions rp ON rp.role_id = r.id
           LEFT JOIN permissions p ON p.id = rp.permission_id
          GROUP BY r.id
          ORDER BY r.is_system_role DESC, r.role_name`),
      db.query('SELECT id, permission_key, category, label, description FROM permissions ORDER BY category, permission_key'),
    ]);
    // Only offer the permission boxes this admin may hand out (checked again on post).
    const allowed = permissions.rows.filter((p) => !grantProblem(req.user, [p.permission_key], false));
    res.render('admin/roles', {
      title: 'Roles', roles: roles.rows, permissions: allowed, isMasterUser: isMasterAdmin(req.user),
    });
  } catch (err) {
    next(err);
  }
});

// Create a custom role from the permission keys this admin may hand out.
router.post('/roles', requirePermission('roles:manage'), async (req, res, next) => {
  const name = String(req.body.role_name || '').trim().slice(0, 100);
  const description = String(req.body.description || '').trim().slice(0, 500) || 'Custom role';
  const keys = [...new Set([].concat(req.body.permissions || []).filter((k) => PERMISSIONS.includes(k)))];
  if (!name || !keys.length) {
    flash(req, 'error', 'A role needs a name and at least one permission.');
    return res.redirect(303, '/admin/roles');
  }
  // A custom role can't be a copy of Master Admin, or carry keys the creator lacks.
  const problem = grantProblem(req.user, keys, keys.length === PERMISSIONS.length || name === MASTER_ROLE_NAME);
  if (problem) return refuse(req, res, 'ROLE_CREATE', 'roles', 'new', problem);
  try {
    await db.withTransaction(async (client) => {
      const r = await client.query(
        'INSERT INTO roles (role_name, description, is_system_role, created_by) VALUES ($1, $2, FALSE, $3) RETURNING id',
        [name, description, req.user.id]
      );
      await client.query(
        `INSERT INTO role_permissions (role_id, permission_id)
         SELECT $1, id FROM permissions WHERE permission_key = ANY($2::text[])`,
        [r.rows[0].id, keys]
      );
      await logAudit(req, 'ROLE_CREATED', 'roles', r.rows[0].id, { permissions: keys }, client);
    });
    flash(req, 'success', `Role "${name}" created.`);
    res.redirect(303, '/admin/roles');
  } catch (err) {
    if (err.code === '23505') {
      flash(req, 'error', 'A role with that name already exists.');
      return res.redirect(303, '/admin/roles');
    }
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Triage rules: the owner routing table (roles:manage)
// ---------------------------------------------------------------------------
router.get('/settings/triage', requirePermission('roles:manage'), async (req, res, next) => {
  try {
    const [rules, owners, pillars] = await Promise.all([
      db.query(
        `SELECT t.id, t.inquiry_type, t.pillar_id, t.owner_user_id, t.partnership_fit, t.priority,
                t.is_active, t.notes, pl.name AS pillar_name, u.full_name AS owner_name
           FROM triage_rules t
           LEFT JOIN pillars pl ON pl.id = t.pillar_id
           LEFT JOIN users u ON u.id = t.owner_user_id
          ORDER BY t.priority, t.id`),
      crmOwners(),
      allPillars(),
    ]);
    res.render('admin/triage', {
      title: 'Inquiry routing', rules: rules.rows, owners, pillars, types: triageRules.INQUIRY_TYPES,
    });
  } catch (err) {
    next(err);
  }
});

// Saves who new inquiries go to. New messages use the new rule right away.
router.post('/settings/triage', requirePermission('roles:manage'), async (req, res, next) => {
  try {
    if (req.body.action === 'delete') {
      const ruleId = toId(req.body.rule_id);
      if (!ruleId) return notFound(res, 'That rule');
      await db.query('DELETE FROM triage_rules WHERE id = $1', [ruleId]);
      await logAudit(req, 'TRIAGE_RULE_DELETED', 'triage_rules', ruleId, {});
      flash(req, 'success', 'Rule removed.');
      return res.redirect(303, '/admin/settings/triage');
    }

    const type = triageRules.INQUIRY_TYPES.includes(req.body.inquiry_type) ? req.body.inquiry_type : null;
    const pillarId = toId(req.body.pillar_id); // blank = any pillar
    const owner = toId(req.body.owner_user_id);
    const fits = ['high_fit', 'standard', 'needs_clarification'];
    const fit = fits.includes(req.body.partnership_fit) ? req.body.partnership_fit : null;
    const priority = Math.min(9999, Math.max(1, Number.parseInt(req.body.priority, 10) || 100));
    if (!owner) {
      flash(req, 'error', 'Pick an owner for the rule.');
      return res.redirect(303, '/admin/settings/triage');
    }
    // One rule per type + pillar pair (blank counts as a value), so saving the
    // same pair again replaces the old rule instead of making a duplicate.
    const r = await db.query(
      `INSERT INTO triage_rules (inquiry_type, pillar_id, owner_user_id, partnership_fit, priority, is_active, updated_by)
       VALUES ($1, $2, $3, $4, $5, TRUE, $6)
       ON CONFLICT ON CONSTRAINT triage_rules_one_per_pair DO UPDATE
         SET owner_user_id = EXCLUDED.owner_user_id, partnership_fit = EXCLUDED.partnership_fit,
             priority = EXCLUDED.priority, is_active = TRUE, updated_by = EXCLUDED.updated_by, updated_at = NOW()
       RETURNING id`,
      [type, pillarId, owner, fit, priority, req.user.id]
    );
    await logAudit(req, 'TRIAGE_RULE_SAVED', 'triage_rules', r.rows[0].id,
      { inquiry_type: type, pillar_id: pillarId, owner_user_id: owner, priority });
    flash(req, 'success', 'Routing rule saved. New inquiries use it right away.');
    res.redirect(303, '/admin/settings/triage');
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// AI switch (Master Admin only). Ships OFF: $0 when off.
// ---------------------------------------------------------------------------
router.get('/settings/ai', requireMasterAdmin, async (req, res, next) => {
  try {
    const end = req.query.end === undefined ? new Date().toISOString().slice(0,10) : req.query.end;
    if (typeof end !== 'string') return res.sendStatus(400);
    const start = req.query.start === undefined ? end.slice(0,7)+'-01' : req.query.start;
    const overrides = await require('../../services/ai/overrideReport').summary(db,start,end);
    const status = await bedrock.getStatus();
    res.render('admin/settings-ai', { title: 'AI helper', status, settings: status.settings, overrides });
  } catch (err) {
    if (err.status === 400) return res.status(400).render('admin/message', {title:'Invalid interval',heading:'Invalid interval',message:err.message});
    next(err);
  }
});

router.post('/settings/ai', requireMasterAdmin, async (req, res, next) => {
  const enable = req.body.ai_enabled === 'true';
  try {
    await db.withTransaction(async (client) => {
      // ai_settings is a one-row table (id = 1); recreate the row if missing.
      await client.query(
        `INSERT INTO ai_settings (id, ai_enabled, updated_by, updated_at) VALUES (1, $1, $2, NOW())
         ON CONFLICT (id) DO UPDATE SET ai_enabled = EXCLUDED.ai_enabled,
                                        updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
        [enable, req.user.id]
      );
      await logAudit(req, enable ? 'AI_ENABLED' : 'AI_DISABLED', 'ai_settings', '1', {}, client);
    });
    flash(req, 'success', enable
      ? 'AI helper switched on. Rules still pick every owner, and take over whenever AI is unavailable.'
      : 'AI helper switched off. No AI calls will be made ($0/month).');
    res.redirect(303, '/admin/settings/ai');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
// The pure role-grant rules, exported so a test can check them without a database.
module.exports.accessRules = { isMasterAdmin, roleIsMaster, grantProblem, MASTER_ROLE_NAME };

