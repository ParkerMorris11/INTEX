# Plan 03 — Admin CRM Additional Contacts, Audit Log Viewer & Inquiry Field Completeness

**One-line goal:** Add the `additional_contacts` table (migration `013`) and CRM detail UI, build a read-only Audit Log viewer (`/admin/audit`), and expose/export the newer inquiry fields in CRM edit and CSV export.  
**Serves:** IS 403 | IS 402 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-5` (Admin dashboard, full CRUD, Lite CRM, 12 pts), `403-4` (Auth, RBAC, Audit Log, 12 pts), `CL-C05` (notes, extra contacts, owner), `CL-C07` (admin-only CSV export), `CL-F03` (audit log viewer)
- **IS 402:** `402-1` / `402-12` (additional contacts entity), `402-7` / `402-21` (audit trail integrity)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** Inspection of `app/` shows two remaining Admin/CRM gaps: **no `additional_contacts` table/UI** and **no `/admin/audit` viewer page** (currently `audit_logs` is DB-only). Closing both makes the Friday Admin demo and Thursday overnight faculty audit rock-solid.
- **Suggested Timing:** **Tue Night / Wed AM**. Follow [BUILD_ORDER.md](BUILD_ORDER.md).

## Current State (Verified on `feat/eb-runtime-config`)
- **Highest existing migration:** `012_migration_status_fn.sql` → **new migration MUST be `013_additional_contacts.sql`**. Before creating a migration, run `ls app/src/db/migrations/` on current origin/main and use the next free number.
- **Existing CRM (`app/src/routes/admin/index.js`, `app/src/views/admin/crm.ejs`, `crm-detail.ejs`):**
  - Has filters (`type`, `status`, `pillar`, `owner`, `overdue=1`), 5-business-day overdue flag, status transitions, notes add/delete, owner assign, triage override, contact edit, Master-only hard delete, and admin-only CSV export (`GET /admin/crm/export.csv`).
  - **Missing:**
    1. No `additional_contacts` table or add/edit/remove UI on `crm-detail.ejs`.
    2. No `/admin/audit` route or view (no nav link in `admin-top.ejs`).
    3. `POST /admin/crm/:id/contact` does not edit `organization_role`, `country_state`, or `newsletter_opt_in`.
    4. `GET /admin/crm/export.csv` omits `organization_role`, `country_state`, `newsletter_opt_in`, `support_types`, and `university_program`.

## Files to Touch
- `app/src/db/migrations/013_additional_contacts.sql` (new)
- `app/src/routes/admin/index.js` (additional contacts CRUD routes, `GET /admin/audit`, extend contact edit + CSV columns)
- `app/src/views/admin/crm-detail.ejs` (additional contacts section: list, add, edit, remove; edit fields for `organization_role`, `country_state`, `newsletter_opt_in`)
- `app/src/views/admin/audit.ejs` (new — paginated/filtered read-only audit log table)
- `app/src/views/layouts/admin-top.ejs` (add Audit Log nav link gated to admin/authorized permission)
- `app/tests/crm-additional-contacts.test.js` (new)
- `app/tests/audit-ui.test.js` (new)
- `docs/is402/SCHEMA_DELTA.md` (record `013_additional_contacts.sql` without redoing Excel/ERD)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — `additional_contacts` migration (`013`), routes, CRM detail UI & tests (`~240 lines`)**
  - **Goal:** Allow multiple contacts per CRM record with strict RBAC (Viewer read-only) and audit logging.
  - **Files:** `app/src/db/migrations/013_additional_contacts.sql`, `app/src/routes/admin/index.js`, `app/src/views/admin/crm-detail.ejs`, `app/tests/crm-additional-contacts.test.js`, `docs/is402/SCHEMA_DELTA.md`.
  - **Tests:** `npm run check` (new CRUD + Viewer `403` + preview `403` + cascade tests) and the [Neon bootstrap check](BUILD_ORDER.md#neon-only-verification) run twice on Neon test DB.
  - **Acceptance:** Migration `013` idempotent, additional contacts CRUD works for Editor/Admin, blocked (`403`) for Viewer, and logged to `audit_logs`.

- **Slice 2 — Read-only Audit Log Viewer UI (`/admin/audit`) (`~180 lines`)**
  - **Goal:** Expose append-only `audit_logs` in the admin portal for admins with action-type filter and pagination.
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
1. Follow [BUILD_ORDER.md](BUILD_ORDER.md); start the slice from current `origin/main` after its prerequisites have merged and target `main`.
2. Create `app/src/db/migrations/013_additional_contacts.sql`:
   - Table `additional_contacts (id BIGSERIAL PRIMARY KEY, contact_id BIGINT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE, full_name VARCHAR(160) NOT NULL, role_title VARCHAR(160), email VARCHAR(254), phone VARCHAR(60), is_primary BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`.
   - Index on `contact_id` and partial unique index `WHERE is_primary = TRUE` per `contact_id` (if enforcing at most one primary extra contact).
   - Ensure the [Neon bootstrap check](BUILD_ORDER.md#neon-only-verification) grants `srca_app` `SELECT, INSERT, UPDATE, DELETE` on `additional_contacts` and sequence usage (verify default privileges / `bootstrap.js` handles new tables cleanly).
3. Add parameterized Express routes in `app/src/routes/admin/index.js`:
   - `POST /admin/crm/:id/additional-contacts` (add)
   - `POST /admin/crm/:id/additional-contacts/:extraId` (edit)
   - `POST /admin/crm/:id/additional-contacts/:extraId/delete` (remove)
   - Gate all 3 with `canViewCrm`, `requireCrmEdit`, CSRF, and read-only preview guard; write PII-free `audit_logs` rows (`CRM_ADDITIONAL_CONTACT_ADDED/UPDATED/DELETED`).
4. Update `app/src/views/admin/crm-detail.ejs` to render additional contacts with plain, accessible forms (hidden for Viewers / read-only preview) and include `organization_role`, `country_state`, and `newsletter_opt_in` in the primary contact edit form.
5. Update `GET /admin/crm/export.csv` to include `organization_role`, `country_state`, `newsletter_opt_in`, `support_types`, and `university_program` (keeping CSV formula-injection escaping and `crm:view_financials` gate).
6. Add `GET /admin/audit` (gated by `requirePermission('roles:manage')` or Master Admin — confirm against `ADMIN_PORTAL_RBAC_SPEC.md`) + `app/src/views/admin/audit.ejs` showing recent `audit_logs` rows (timestamp, actor email/name, `action_type`, `target_table`, `target_id`, safe metadata summary) with filter by `action_type` and pagination (e.g., 50/page). Add nav link in `admin-top.ejs`.
7. Add tests and run the [Neon bootstrap check](BUILD_ORDER.md#neon-only-verification) twice on Neon test DB to confirm idempotency.

## Tests
- `app/tests/crm-additional-contacts.test.js`:
  - Editor/Admin can add, edit, and delete an additional contact on a CRM record; changes persist and write `audit_logs`.
  - Viewer receives `403` on add/edit/delete; preview-as-role receives `403`.
  - Deleting a parent inquiry/contact cascades cleanly.
  - CSV export includes the new columns and remains `403` for Viewer and Editor without `crm:view_financials`.
- `app/tests/audit-ui.test.js`:
  - Admin gets `200` on `/admin/audit` and sees recent `CRM_EXPORT_CSV` / `FIELD_ENTRY_APPROVED` rows; Viewer and Field worker get `403`.
- Run full `npm run check` on the **Neon test DB** (never RDS/production).

## Acceptance Criteria
- `013_additional_contacts.sql` runs cleanly and `db:bootstrap` is idempotent across 2 consecutive runs on Neon.
- Staff can manage additional contacts per CRM record; Viewers are strictly read-only (`403`).
- `/admin/audit` displays append-only audit history for admins and blocks unauthorized roles.
- All existing + new tests pass on Node 22 against Neon test DB.

## Risks & Conflicts
- **Migration numbering:** Must be `013_...`. Coordinate with Plan 06 (University Board, `014_...`) so two branches never claim `013`. Before creating a migration, run `ls app/src/db/migrations/` on current origin/main and use the next free number.
- **Branch conflicts:** Touches `app/src/routes/admin/index.js` and `crm-detail.ejs` — keep PR small and merge before Plan 06 and Plan 07 touch `admin/index.js`.

## Out of Scope
- Visual restyling of admin pages (keep plain existing `admin.css`).
- AWS/RDS changes or merging to `main`.
- CRM email-template editor or free-text full-text search (nice-to-have only).
