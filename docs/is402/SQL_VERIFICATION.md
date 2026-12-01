# IS 402 SQL verification record

**Run:** Mon Nov 30, 2026, ~11:45 PM MT on Parker's Mac, throwaway local cluster (`app/.localpg`, port 54329), postgres (PostgreSQL) 16.15 (Homebrew).
Run on **two** empty databases:
1. **Local PostgreSQL 16** (superuser) — same major version as the planned RDS.
2. **Neon** managed Postgres (branch `intex-dev`, database `srca_is402`, PostgreSQL 18), run as the non-superuser owner role. This mirrors RDS, where the master user is **not** a superuser, and it caught bug #3 below.

Both runs: init exit 0, roles exit 0, every check in §2 identical. The app's full `npm test` suite also passes against Neon (**23/23**, Mon Nov 30 ~11:58 PM MT).

## 1. `srca_init.sql` on an empty database
```bash
createdb srca_is402_verify
psql -v ON_ERROR_STOP=1 -d srca_is402_verify -f docs/is402/srca_init.sql
```
- Exit code **0**, **0 errors, 0 warnings**.
- **33 tables** created in `public` (+ `schema_migrations` ledger).
- Rows populated: ai_settings 1, cms_revisions 4, cms_sections 4, consent_records 1, contacts 3, currency_rates 2, email_templates 4, field_entries 7, inquiries 4, inquiry_notes 1, inquiry_pillars 5, inquiry_support_types 4, permissions 8, pillars 3, projects_businesses 7, role_permissions 22, roles 7, support_types 7, triage_rules 7, university_challenges 2, user_roles 5, users 5.
- **Schema matches the app exactly:** `pg_dump -s` of this DB is identical to a DB built by the app's own runner (`npm run migrate && npm run seed`).

## 2. `roles_grants.sql` (least privilege)
Run as the admin user with throwaway passwords substituted for `<MIGRATOR_PASS>`/`<APP_PASS>` (real ones come from Secrets Manager on RDS). Exit code 0. Checks:

| Check | Role | Result |
|---|---|---|
| `SELECT` from `users` | srca_app | allowed (5 rows) |
| `INSERT` on `audit_logs` | srca_app | allowed |
| `DELETE FROM audit_logs` | srca_app | **denied** (append-only) |
| `CREATE TABLE` | srca_app | **denied** (no DDL) |
| `DROP TABLE users` | srca_app | **denied** |
| `ALTER TABLE users ADD COLUMN` | srca_migrator | allowed |
| `CREATE TABLE` then app reads it | srca_migrator → srca_app | allowed via default privileges |
| `npm run migrate` as srca_migrator | srca_migrator | "Database is up to date." |

## 3. Fixes made during verification
1. **Ownership bug fixed in `roles_grants.sql` (new step 6).** Before the fix, `srca_migrator` got `must be owner of table users` on any `ALTER TABLE`, because the init script runs as the admin user and Postgres only lets the owner alter a table. Every future migration (009+) would have failed on RDS. Step 6 now hands ownership of all `public` tables, views and functions to `srca_migrator`.
2. **Migration ledger added to `srca_init.sql`.** Before the fix, running the app's `npm run migrate` on a DB built from this script failed with `relation "users" already exists`. The script now records 001-008 (with SHA-256 checksums of the files) in `schema_migrations`, so the runner only applies new migrations.

3. **Managed-Postgres bug fixed in `roles_grants.sql` (step 1b).** On Neon the non-superuser admin got `permission denied to change default privileges` at step 5. Same thing would happen on RDS. Fix: `GRANT srca_migrator TO CURRENT_USER;` right after the roles are created, so the admin can set default privileges and transfer ownership for `srca_migrator`.

## RDS run order (for the IS 404 PDF)
1. As the RDS master user: `psql -v ON_ERROR_STOP=1 -f docs/is402/srca_init.sql` (or `npm run migrate && npm run seed`; not both).
2. As the RDS master user: `roles_grants.sql` with the two passwords taken from Secrets Manager.
3. App runs as `srca_app`; deploy-time migrations run as `srca_migrator`.
