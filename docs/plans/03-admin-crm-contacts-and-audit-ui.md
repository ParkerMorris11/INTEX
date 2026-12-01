# Plan 03 — Admin CRM Additional Contacts, Audit Log Viewer & Inquiry Field Completeness

**One-line goal:** Additional CRM contacts are delivered by PR #20 (`013_crm_contacts_notes.sql`, table `inquiry_contacts`; do NOT rebuild); build a read-only Audit Log viewer (`/admin/audit`), expose/export the newer inquiry fields in CRM edit and CSV export, and notify the new owner on reassignment.  
**Serves:** IS 403 | IS 402 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-5` (Admin dashboard, full CRUD, Lite CRM, 12 pts), `403-4` (Auth, RBAC, Audit Log, 12 pts), `CL-C05` (notes, extra contacts, owner), `CL-C07` (admin-only CSV export), `CL-F03` (audit log viewer)
- **IS 402:** `402-1` / `402-12` (additional contacts entity), `402-7` / `402-21` (audit trail integrity)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** PR #20 (`013_crm_contacts_notes.sql`, table `inquiry_contacts`, routes at `/admin/crm/:id/contacts`) already satisfies the additional-contacts gap — do **not** rebuild it. The remaining Admin/CRM gaps are the `/admin/audit` viewer page (currently `audit_logs` is DB-only), full 14-field CRM edit/CSV parity, and owner-reassignment notification. Closing these makes the Friday Admin demo and Thursday overnight faculty audit rock-solid.
- **Suggested Timing:** **Tue Night / Wed AM**. Follow [BUILD_ORDER.md](BUILD_ORDER.md).

## Current State (Verified on `feat/eb-runtime-config`)
- **Highest existing migration on `main`:** `012_migration_status_fn.sql`. Open PRs already reserve `013`–`016`: `#20` (`013_crm_contacts_notes.sql`, table `inquiry_contacts` + `/admin/crm/:id/contacts`, note corrections, owner validation — supersedes Slice 1), `#23` (`014_email_outbox.sql`), `#25` (`015_crm_followups.sql`), and `#27` (`016_consent_coverage.sql`). Optional `06.3` owns `017_university_board.sql`. Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.
- **Existing CRM (`app/src/routes/admin/index.js`, `app/src/views/admin/crm.ejs`, `crm-detail.ejs`):**
  - Has filters (`type`, `status`, `pillar`, `owner`, `overdue=1`), 5-business-day overdue flag, status transitions, notes add/delete, owner assign, triage override, contact edit, Master-only hard delete, and admin-only CSV export (`GET /admin/crm/export.csv`).
  - **Status of gaps:**
    1. Additional contacts table & CRUD UI on `crm-detail.ejs` — **delivered by PR #20 (`013_crm_contacts_notes.sql`, table `inquiry_contacts`, `/admin/crm/:id/contacts`); do NOT rebuild.** Remaining `03.1` acceptance (RBAC/Neon tests) is covered by `#20`'s review.
    2. No `/admin/audit` route or view (no nav link in `admin-top.ejs`).
    3. `POST /admin/crm/:id/contact` does not edit `organization_role`, `country_state`, or `newsletter_opt_in`.
    4. `GET /admin/crm/export.csv` omits `organization_role`, `country_state`, `newsletter_opt_in`, `support_types`, and `university_program`.

## Files to Touch
- *(Superseded by PR #20 — do NOT create a new additional-contacts migration; PR #20 owns `app/src/db/migrations/013_crm_contacts_notes.sql` and `inquiry_contacts` CRUD.)*
- `app/src/routes/admin/index.js` (`GET /admin/audit`, extend contact edit + CSV columns, owner-reassignment notification)
- `app/src/views/admin/crm-detail.ejs` (edit fields for `organization_role`, `country_state`, `newsletter_opt_in`)
- `app/src/views/admin/audit.ejs` (new — paginated/filtered read-only audit log table)
- `app/src/views/layouts/admin-top.ejs` (add Audit Log nav link gated to admin/authorized permission)
- `app/tests/audit-ui.test.js` (new)
- `app/tests/crm-additional-contacts.test.js` (or extend CRM tests in Slices 3–4 for edit/CSV parity & owner reassignment)
- `docs/is402/SCHEMA_DELTA.md` (record PR #20's `013_crm_contacts_notes.sql` without redoing Excel/ERD)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — *(Superseded by PR #20 — `013_crm_contacts_notes.sql`)* Additional CRM Contacts**
  - **Status:** **Superseded by PR #20 (`013_crm_contacts_notes.sql`, table `inquiry_contacts`, routes `/admin/crm/:id/contacts`, note corrections, owner validation). Do NOT rebuild.**
  - **Acceptance:** Remaining `03.1` acceptance (RBAC/Neon tests, idempotent bootstrap, audit logging) is covered by PR #20's review.

- **Slice 2 — Read-only Audit Log Viewer UI (`/admin/audit`) (`~180 lines`)**
  - **Goal:** Expose append-only `audit_logs` in the admin portal for admins with action-type filter and pagination (may depend on PR #20 merging).
  - **Files:** `app/src/routes/admin/index.js`, `app/src/views/admin/audit.ejs`, `app/src/views/layouts/admin-top.ejs`, `app/tests/audit-ui.test.js`.
  - **Tests:** `npm run check` confirming Admin gets `200` with recent events and Viewer/Field get `403`.
  - **Acceptance:** `/admin/audit` renders paginated audit history without leaking PII and blocks non-admin roles.

- **Slice 3 — CRM Contact Edit & CSV Export Parity (`~120 lines`)**
  - **Goal:** Expose `organization_role`, `country_state`, `newsletter_opt_in`, `support_types`, and `university_program` in CRM contact edit and admin-only CSV export.
  - **Files:** `app/src/routes/admin/index.js`, `app/src/views/admin/crm-detail.ejs`, `app/tests/crm-additional-contacts.test.js`.
  - **Tests:** `npm run check`; assert new CSV columns and keep Viewer/Editor at `403`.
  - **Acceptance:** CSV and CRM edit cover all 14 inquiry fields.

- **Slice 4 — Owner-Reassignment Notification (`~80 lines`)**
  - **Goal:** Notify the newly assigned staff member (`CL-C09`); keep transport log-only in tests.
  - **Files:** `app/src/routes/admin/index.js`, `app/src/services/email.js`, `app/tests/crm-additional-contacts.test.js`.
  - **Tests:** `npm run check`; assert one masked notification on reassignment and none on unchanged owner.
  - **Acceptance:** Notification goes only to the new owner; test execution sends no real email.

## Steps
1. Follow [BUILD_ORDER.md](BUILD_ORDER.md); start each remaining slice (`03.2`–`03.4`) from current `origin/main` after its prerequisites (including PR #20) have merged and target `main`.
2. *(Superseded by PR #20 — `013_crm_contacts_notes.sql`)* Do **not** create a new additional-contacts migration or duplicate routes; PR #20 delivers `inquiry_contacts` and `/admin/crm/:id/contacts` CRUD.
3. Update `app/src/views/admin/crm-detail.ejs` (Slice 3) to include `organization_role`, `country_state`, and `newsletter_opt_in` in the primary contact edit form.
4. Update `GET /admin/crm/export.csv` (Slice 3) to include `organization_role`, `country_state`, `newsletter_opt_in`, `support_types`, and `university_program` (keeping CSV formula-injection escaping and `crm:view_financials` gate).
5. Add `GET /admin/audit` (Slice 2, gated by `requirePermission('roles:manage')` or Master Admin — confirm against `ADMIN_PORTAL_RBAC_SPEC.md`) + `app/src/views/admin/audit.ejs` showing recent `audit_logs` rows (timestamp, actor email/name, `action_type`, `target_table`, `target_id`, safe metadata summary) with filter by `action_type` and pagination (e.g., 50/page). Add nav link in `admin-top.ejs`.
6. Add owner-reassignment notification in `POST /admin/crm/:id/owner` (Slice 4) using `app/src/services/email.js` (log-only in tests).
7. Add tests and run `npm run check` on the Neon test DB.

## Tests
- PR #20 review covers `inquiry_contacts` CRUD, Viewer `403`, preview `403`, cascade, and idempotent Neon bootstrap.
- Slice 3–4 CRM tests:
  - CSV export includes the new columns and remains `403` for Viewer and Editor without `crm:view_financials`.
  - Owner reassignment sends one masked log-only notification on change and none when unchanged.
- `app/tests/audit-ui.test.js`:
  - Admin gets `200` on `/admin/audit` and sees recent `CRM_EXPORT_CSV` / `FIELD_ENTRY_APPROVED` rows; Viewer and Field worker get `403`.
- Run full `npm run check` on the **Neon test DB** (never RDS/production).

## Acceptance Criteria
- PR #20 (`013_crm_contacts_notes.sql`, `inquiry_contacts`) passes review with clean idempotent bootstrap on Neon and strict RBAC (`403` for Viewer).
- `/admin/audit` displays append-only audit history for admins and blocks unauthorized roles.
- CRM edit and CSV export cover all 14 inquiry fields, and owner reassignment logs one masked notification.
- All existing + new tests pass on Node 22 against Neon test DB.

## Risks & Conflicts
- **Migration numbering:** No new migration is needed in Plan 03 (`013_crm_contacts_notes.sql` is owned by PR #20; `014_email_outbox.sql` by PR #23; `015_crm_followups.sql` by PR #25; `016_consent_coverage.sql` by PR #27; optional `06.3` owns `017_university_board.sql`). Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.
- **Branch conflicts:** Touches `app/src/routes/admin/index.js` and `crm-detail.ejs` — wait for PR #20 to merge before `03.2`+ so `admin/index.js` stays conflict-free.

## Out of Scope
- Visual restyling of admin pages (keep plain existing `admin.css`).
- AWS/RDS changes or merging to `main`.
- CRM email-template editor or free-text full-text search (nice-to-have only).
