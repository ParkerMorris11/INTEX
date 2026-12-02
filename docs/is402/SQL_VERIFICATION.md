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
**Note:** the runs in this section and §3 used an earlier version of `roles_grants.sql` that also created an `srca_migrator` role (with an ownership-transfer step 6 and a step 1b). The script on `main` no longer does that. It has four steps and creates only `srca_app`. The `srca_migrator` role now appears only as an illustrative, commented-out block at the end of the file. The `srca_app` checks were repeated on the current script in §6.

What the current script does:
1. Creates `srca_app` as `NOLOGIN` if missing. `npm run db:bootstrap` later enables login with a password from Secrets Manager.
2. Grants `CONNECT` on the database. Revokes `CREATE` on schema `public` from `PUBLIC` and `srca_app`.
3. Grants `USAGE` on `public`, then `SELECT, INSERT, UPDATE, DELETE` on all tables and `USAGE, SELECT` on all sequences. Revokes `UPDATE, DELETE, TRUNCATE` on `audit_logs`, `TRUNCATE` on every table, and all access to `schema_migrations` and the `srca_ops` schema. Grants `EXECUTE` on `public.applied_migrations()` when it exists (migration `012`).
4. Sets default privileges so future tables and sequences get the same DML access.

Earlier run (older script version, throwaway passwords substituted, exit code 0):

| Check | Role | Result |
|---|---|---|
| `SELECT` from `users` | srca_app | allowed (5 rows) |
| `INSERT` on `audit_logs` | srca_app | allowed |
| `DELETE FROM audit_logs` | srca_app | **denied** (append-only) |
| `CREATE TABLE` | srca_app | **denied** (no DDL) |
| `DROP TABLE users` | srca_app | **denied** |

The older script's `srca_migrator` checks (`ALTER TABLE`, `CREATE TABLE` read back by `srca_app`, `npm run migrate` as `srca_migrator`) no longer apply, because the current script does not create that role.

**`srca_readonly`:** this role is not in `roles_grants.sql`, which belongs with the `001`–`011` baseline. It is created by migration `016_hybrid_design_additions.sql` (`NOLOGIN`, `SELECT` on the 9 public views only). It is documented in [`SCHEMA_DELTA.md`](SCHEMA_DELTA.md) and in `docs/is404/IS404_PDF.md` §5.

## 3. Fixes made during verification
1. **Migration ledger added to `srca_init.sql`.** Before the fix, running the app's `npm run migrate` on a DB built from this script failed with `relation "users" already exists`. The script now records the baseline migrations (with SHA-256 checksums of the files) in `schema_migrations`, so the runner only applies new migrations.
2. **Managed-Postgres ownership problems (history only).** On Neon, the older `roles_grants.sql` hit `must be owner of table users` and `permission denied to change default privileges` while handling `srca_migrator`. Those fixes were steps in the older script. They were dropped when the script was cut down to the `srca_app` grants above, so they are not in the file on `main`.

## RDS (production): do not run `srca_init.sql`
**Do NOT run `srca_init.sql` on the production RDS database; production uses `npm run db:bootstrap`.** The script is the IS 402 deliverable for an empty grading or local database.

Production order (automatic, from the Elastic Beanstalk predeploy hook; see `app/README.md`):
1. `npm run db:bootstrap` connects as the RDS master, applies pending migrations, creates or updates the `srca_app` role with least-privilege grants, and loads the reference and demo seed.
2. The app then runs as `srca_app`.

`roles_grants.sql` mentions a separate `srca_migrator` role only as an illustrative commented-out block. The production bootstrap does not create it: migrations run as the RDS master.

## 4. Drift fix after migration 009 (Tue Dec 1, 2026)
`srca_init.sql` and `SRCA_ERD.dbml` were generated from 001–008 and missed 009 (`users.totp_secret` → `TEXT`, new `users.totp_last_used_step`, two column comments). Both are patched, and the ledger now records 009. The sections above describe the earlier 001–008 run.

Re-checked on a throwaway local PostgreSQL 16.15:
- `srca_init.sql` on an empty database: exit 0.
- `pg_dump -s` compared with a database built by `npm run migrate`: **0 differing lines**.
- `schema_migrations` (file names + checksums): identical.
- `SRCA_ERD.dbml` compared with `information_schema.columns`: all 33 tables, **0 column or type mismatches** (the `schema_migrations` ledger is not drawn).

## 5. No demo password in the repo (Tue Dec 1, 2026, director re-review)
`srca_init.sql` and `app/src/db/seeds/02_demo_data.sql` no longer contain a known demo password or a fallback bcrypt hash. Run by hand without `srca.demo_password_hash`, the five demo users are created with an unusable hash (`!no-password-set`, which bcrypt never matches) and no roles, so the baseline rows still have their authors. Set a password with `PGOPTIONS="-c srca.demo_password_hash=<bcrypt hash>"`. Migrations and the schema are unchanged (seed text only), so the `pg_dump -s` comparison above still applies.

## 6. Post-011 Re-Verification on Clean Disposable PostgreSQL 18.6 (Tue Dec 1, 2026)

**Scope:** Grading baseline (`001`–`011` only — intentionally frozen before `012` and later; see [`SCHEMA_DELTA.md`](SCHEMA_DELTA.md) for later migrations).  
**Environment:** Throwaway local PostgreSQL `18.6` (`127.0.0.1:54329`, database `srca_is402_verify`).  
**Script SHA-256 checksums (hashed on a Windows checkout with CRLF line endings; a macOS or Linux checkout with LF endings gives different hashes, so compare the table, foreign-key and ledger counts below instead):**
- `docs/is402/srca_init.sql`: `9326FBDEBEA3A796353B3A536110CBDB52B257A16EF450D09A07C8DC9E8F5246`
- `docs/is402/roles_grants.sql`: `E46559CA8A098C2B7D0CCEF172005AE655054EEDA8A106416ADBE41EB5125E1F`

**Commands executed (throwaway test credentials substituted only in temporary scratch copy, never committed):**
```powershell
psql -h 127.0.0.1 -p 54329 -U postgres -d postgres -c "DROP DATABASE IF EXISTS srca_is402_verify;" -c "CREATE DATABASE srca_is402_verify;"
psql -h 127.0.0.1 -p 54329 -U postgres -d srca_is402_verify -v ON_ERROR_STOP=1 -f docs/is402/srca_init.sql
psql -h 127.0.0.1 -p 54329 -U postgres -d srca_is402_verify -v ON_ERROR_STOP=1 -f <temp_roles_grants.sql>
```

**Verified results:**
- `srca_init.sql`: Exit code **0** (`COMMIT`).
- Objects created: **34 public tables** (`33` domain tables + `schema_migrations`), **60 foreign-key constraints**.
- `schema_migrations` ledger: **11 rows** (`001_rbac.sql` through `011_credential_version.sql`).
- Seeded reference/demo rows verified: `pillars` (3), `roles` (7), `support_types` (7), `currency_rates` (2), `email_templates` (4), `triage_rules` (7), `ai_settings` (1), `university_challenges` (2), `users` (5, unusable hash without `srca.demo_password_hash`).
- `roles_grants.sql` exit code **0**; `SET ROLE srca_app` checks:
  - `SELECT COUNT(*) FROM pillars` → `3` (**allowed**)
  - `INSERT INTO audit_logs(...)` → `INSERT 0 1` (**allowed**)
  - `DELETE FROM audit_logs` → `ERROR: permission denied for table audit_logs` (**denied**)
  - `TRUNCATE TABLE inquiries` → `ERROR: permission denied for table inquiries` (**denied**)
  - `CREATE TABLE evil_x(id int)` → `ERROR: permission denied for schema public` (**denied**)
  - `SELECT filename FROM schema_migrations` → `ERROR: permission denied for table schema_migrations` (**denied**)

