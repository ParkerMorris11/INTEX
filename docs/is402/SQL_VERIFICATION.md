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

## RDS (production): do not run `srca_init.sql`
**Do NOT run `srca_init.sql` on the production RDS database; production uses `npm run db:bootstrap`.** The script is the IS 402 deliverable for an empty grading or local database.

Production order (automatic, from the Elastic Beanstalk predeploy hook; see `app/README.md`):
1. `npm run db:bootstrap` connects as the RDS master, applies pending migrations, creates or updates the `srca_app` role with least-privilege grants, and loads the reference and demo seed.
2. The app then runs as `srca_app`.

`roles_grants.sql` also describes a separate `srca_migrator` role. It was verified (§2) but the production bootstrap does not create it: migrations run as the RDS master.

## 4. Drift fix after migration 009 (Tue Dec 1, 2026)
`srca_init.sql` and `SRCA_ERD.dbml` were generated from 001–008 and missed 009 (`users.totp_secret` → `TEXT`, new `users.totp_last_used_step`, two column comments). Both are patched, and the ledger now records 009. The sections above describe the earlier 001–008 run.

Re-checked on a throwaway local PostgreSQL 16.15:
- `srca_init.sql` on an empty database: exit 0.
- `pg_dump -s` compared with a database built by `npm run migrate`: **0 differing lines**.
- `schema_migrations` (file names + checksums): identical.
- `SRCA_ERD.dbml` compared with `information_schema.columns`: all 33 tables, **0 column or type mismatches** (the `schema_migrations` ledger is not drawn).

## 5. No demo password in the repo (Tue Dec 1, 2026, director re-review)
`srca_init.sql` and `app/src/db/seeds/02_demo_data.sql` no longer contain a known demo password or a fallback bcrypt hash. Run by hand without `srca.demo_password_hash`, the five demo users are created with an unusable hash (`!no-password-set`, which bcrypt never matches) and no roles, so the baseline rows still have their authors. Set a password with `PGOPTIONS="-c srca.demo_password_hash=<bcrypt hash>"`. Migrations and the schema are unchanged (seed text only), so the `pg_dump -s` comparison above still applies.
