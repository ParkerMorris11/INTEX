# 01 · Admin CRM gaps: additional contacts, audit-log page, owner-assignment email

**Goal:** Close the last Lite CRM gaps the client asked for: several contacts per CRM record, a read-only audit-log page, and an email to the staff member an inquiry is reassigned to.

**Serves:** IS 403 · IS 402
**Rubric lines:** 403-5 (CL-C05 additional contacts, CL-C09 owner notification) · 403-4 (CL-F03 audit log visible to admins) · 402-1 (data discovery: "extra contacts per record") · 402-6 (CRUD on one more table) · 402-7 (integrity)

**Type:** Code build (PR-sized, about 3–4 hours) · **Suggested owner:** Spencer (admin items, per strategy step 9), builder thread under him
**Timing:** Start right after Codex reviews the plans (Tue evening). PR open by **Wed noon MT**. Must merge before **Thu noon** feature freeze.

---

## Why it matters
- "Attach additional contacts to a record" is a named client requirement (CL-C05) and the one CRM item with no table at all. Reviewers and the strategy doc both list it as missing.
- Admin-only audit **page** turns an invisible table into something we can demo in 10 seconds ("who exported the CRM, who approved this entry"). Judges and faculty probe exactly that.
- CL-C09 says staff are emailed when an inquiry is "submitted/assigned". Today only submission sends the alert.

## Current state (verified on `feature/app-scaffold` @ 82bc9d3)
- `contacts` holds one person per email (`app/src/db/migrations/005_crm.sql`). **No `additional_contacts` table** anywhere in migrations 001–011.
- CRM routes live in `app/src/routes/admin/index.js` (`GET /crm` ~731, `GET /crm/:id` ~815, `POST /crm/:id/owner` ~942, `POST /crm/:id/contact` ~1102). Writes are guarded by `requireCrmEdit` (~659); viewers are read-only.
- `POST /crm/:id/owner` writes the owner and an audit row but **sends no email**. `sendStaffAlert()` exists in `app/src/services/email.js:109` and is used only by the public form (`app/src/routes/api/inquiries.js` ~226). Email is log-only (masked) until `SES_FROM_EMAIL` is set.
- `audit_logs` is append-only (001) and written by `logAudit(...)` for ~25 actions (CRM, CMS, review, photos, users, triage). **There is no page to read it.**
- Highest migration on `main`: **012** (`012_migration_status_fn.sql`). **Superseded:** PR #20 (`013_crm_contacts_notes.sql`, table `inquiry_contacts`, `/admin/crm/:id/contacts`) already owns **013** and satisfies additional contacts — do **not** rebuild it (`014`/`015`/`016` are reserved by PRs `#23`/`#25`/`#27`, `017` by optional `06.3`). Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.

## Files to touch
- `app/src/db/migrations/013_additional_contacts.sql` (**SUPERSEDED by PR #20 `013_crm_contacts_notes.sql` — do NOT create or rebuild**)
- `app/src/routes/admin/index.js` (CRM section + new `GET /audit`)
- `app/src/views/admin/crm-detail.ejs` (contacts card)
- `app/src/views/admin/audit.ejs` (new)
- `app/src/views/layouts/admin-top.ejs` (one nav link, shown only to admins)
- `app/src/db/bootstrap.js` **only if** its grants list tables explicitly (check first; skip if default privileges cover new tables)
- `app/tests/crm-contacts.test.js`, `app/tests/audit-view.test.js` (new)
- `app/README.md` (one line naming the new CRUD entity)

## Steps
1. **(SUPERSEDED, archive only — covered by PR #20 `013_crm_contacts_notes.sql`; do NOT rebuild)** ~~**Migration 013** `additional_contacts`:~~
   - ~~`id` identity PK; `contact_id` FK → `contacts(id) ON DELETE CASCADE`, NOT NULL; `full_name VARCHAR(150) NOT NULL`; `role_title VARCHAR(120)`; `email VARCHAR(254)`; `phone VARCHAR(40)`; `is_primary BOOLEAN NOT NULL DEFAULT FALSE`; `created_by` FK → `users(id) ON DELETE RESTRICT`; `created_at`, `updated_at` + the existing `set_updated_at()` trigger.~~
   - ~~`CHECK (email IS NOT NULL OR phone IS NOT NULL)`; partial unique index: one `is_primary = TRUE` per `contact_id`; index on `contact_id`.~~
   - ~~Comment header in the same style as 005 (why the table exists, CL-C05).~~
   - Do **not** edit any migration ≤ 012 (the runner fails on checksum drift).
2. **Grants:** confirm the `srca_app` role can `SELECT/INSERT/UPDATE/DELETE` the new table after `npm run db:bootstrap` (read `bootstrap.js`; add the table only if grants are explicit). No `TRUNCATE`.
3. **Routes** (all parameterized, all behind `requireCrmEdit` for writes, `canViewCrm` for reads):
   - `POST /crm/:id/contacts` add · `POST /crm/:id/contacts/:cid` edit · `POST /crm/:id/contacts/:cid/delete` remove (confirm box).
   - Validate with the same helpers the public form uses (email format, lengths). Reject a `cid` that belongs to another contact (IDOR) with 404.
   - Audit rows `CRM_EXTRA_CONTACT_ADDED/UPDATED/DELETED` with ids only, **no names or emails in `details`** (same rule as `CRM_INQUIRY_DELETED`).
   - Viewers see the list; financial masking rules are unchanged.
4. **Owner email:** in `POST /crm/:id/owner`, when the owner changes to a different active user, call `sendStaffAlert({ ownerEmail, inquiryId, inquiryType, pillar })`. Never email the visitor. Add `notified: true|false` to the existing audit row. Failure to send must not fail the request.
5. **Audit page** `GET /admin/audit`: admin-only (`roles:manage`, same gate as Users). Newest first, 50 per page, filters: action, staff user, date from/to (all parameterized). Columns: when (MT), who, action, table, record id, details (escaped JSON). Read-only: no edit/delete routes exist for audit rows.
6. **Views:** a plain "Other contacts" card on `crm-detail.ejs` (table + small add form). Plain styling with existing admin CSS. No redesign.
7. Update `app/README.md` CRUD list.

## Tests (Neon **test** database only via `TEST_DATABASE_URL`; never RDS or production)
- `crm-contacts.test.js`: editor adds/edits/deletes an extra contact; viewer gets 403 on all three and nothing changes; second `is_primary` on same contact is refused; `cid` from another record → 404; audit rows written without PII; email/phone both empty → 400.
- `audit-view.test.js`: admin 200 with filters; editor and viewer 403; field worker 403; SQL-injection string in a filter returns 200/400 with no error leak.
- Owner reassignment: stub `email.sendEmail`, reassign → exactly one call to the **new owner**; reassign to the same owner → zero calls.
- `npm test` full suite stays green; `npm run db:bootstrap` twice on the test DB is idempotent.

## Acceptance criteria
- [ ] *(SUPERSEDED, archive only — covered by PR #20 `013_crm_contacts_notes.sql`)* Migration 013 applies on an empty test DB and on a DB already at 012.
- [ ] A CRM record shows, adds, edits and removes extra contacts; viewers can't write (test).
- [ ] Reassigning an inquiry produces one staff alert (log-only locally) and an audit row.
- [ ] `/admin/audit` lists real rows with filters; non-admins get 403.
- [ ] All new SQL is parameterized; no PII in audit `details`.
- [ ] *(SUPERSEDED, archive only — covered by PR #20 `013_crm_contacts_notes.sql`)* Plan 09's schema-change list gets a line for 013 (hand the text to Spencer).

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — *(Superseded by PR #20 `013_crm_contacts_notes.sql`)* Additional contacts: schema + routes** · do NOT rebuild
- Goal: Superseded by PR #20 (`013_crm_contacts_notes.sql`, table `inquiry_contacts`, `/admin/crm/:id/contacts`). Remaining acceptance (RBAC/Neon tests) is covered by PR #20's review.

**Slice 2 — Additional contacts: CRM detail card** · branch `plan01/s2-additional-contacts-view` · ~120 lines
- Goal: Show, add, edit and remove extra contacts on the CRM detail page with existing admin styles.
- Files: `app/src/views/admin/crm-detail.ejs`, `app/README.md` (CRUD entity line)
- Tests: Extend `crm-contacts.test.js`: detail page lists contacts, viewer sees list but no forms, values are HTML-escaped.
- Done when: An editor manages extra contacts from the page; a viewer sees them read-only.

**Slice 3 — Email the new owner on reassignment** · branch `plan01/s3-owner-reassign-email` · ~60 lines
- Goal: `POST /crm/:id/owner` calls `sendStaffAlert` for a changed owner; audit row records `notified`.
- Files: `app/src/routes/admin/index.js` (owner route only), `app/tests/crm-contacts.test.js` or a new small test
- Tests: Stubbed `email.sendEmail`: one call to the new owner; zero when owner unchanged; send failure doesn't fail the request.
- Done when: Reassignment sends one log-only alert locally.

**Slice 4 — Admin audit-log page** · branch `plan01/s4-audit-page` · ~200 lines
- Goal: Read-only `/admin/audit` with filters and paging, admin-only, plus one nav link for admins.
- Files: `app/src/routes/admin/index.js` (new route), `app/src/views/admin/audit.ejs`, `app/src/views/layouts/admin-top.ejs` (one link), `app/tests/audit-view.test.js`
- Tests: Admin 200 with filters; editor, viewer, field 403; injection string in a filter gives no error leak.
- Done when: Admins can read who did what; no write routes exist.

## Risks / conflicts
- `app/src/routes/admin/index.js` is the hotspot shared with plans 02 and 03. **Merge this plan first**; 02 and 03 rebase on it.
- Migration number: **013 is already owned by PR #20 (`013_crm_contacts_notes.sql`)** (`014`/`015`/`016` by PRs `#23`/`#25`/`#27`, `017` by optional `06.3`). Do not create a duplicate `013` migration. Never renumber a migration that has already been applied to RDS.
- After merge the deploy worker must run the predeploy bootstrap (it applies pending migrations). This plan does not deploy.
- IS 402 artifacts (`srca_init.sql`, DBML) were verified through 011; see plan 09 for whether to regenerate.

## Out of scope
- UI polish or CRM restyle; organizations-as-entities model; a `provinces` table; audit-log CSV export; changes to AWS; merging the PR stack.
