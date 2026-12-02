# IS 402 SQL verification record

## 7. From-scratch re-verification on `main` @ `c3e10e0` (Wed Dec 2, 2026, ~12:20–1:00 AM MT) — latest

**TL;DR:** every IS 402 script runs clean on an empty PostgreSQL 16 database. `srca_init.sql` builds exactly the schema that migrations `001`–`011` build (0 differing lines). All 18 migrations on `main` plus the seed build cleanly with the app's own bootstrap, and a second run changes nothing. No orphan rows. The ERD parity check passes.

**Environment:** a private throwaway cluster made for this run only (`initdb` in a scratch folder, TCP port 55471, trust auth, `postgres (PostgreSQL) 16.15 (Homebrew)`). Not the shared test databases, not Neon, not RDS. It was stopped and deleted afterwards. Throwaway passwords were random, never printed and never committed.

| # | Check | Command (short form) | Result |
|---|---|---|---|
| a1 | `srca_init.sql` on an empty database | `createdb v_init && psql -v ON_ERROR_STOP=1 -d v_init -f docs/is402/srca_init.sql` | exit **0**, **0 errors**. One harmless NOTICE (line 1311: `DROP CONSTRAINT IF EXISTS inquiries_consent_required ... skipping`). |
| a2 | Objects it creates | catalog queries on `pg_tables`, `pg_views`, `pg_proc`, `pg_constraint`, `pg_trigger` | **34 tables** (33 domain tables + the `schema_migrations` ledger), **5 views**, **7 functions**, **60 foreign keys**, **83 CHECK constraints**, **24 triggers**, ledger **11 rows** (`001`–`011`). No roles are created. |
| a3 | Same schema as migrations `001`–`011` | applied `001`–`011` to a second empty database (`v_mig011`) with the app's own `migrate()` from `app/src/db/migrate.js` (strict mode, a folder holding only those 11 files), then `pg_dump --schema-only --no-owner --no-privileges` of both, comments, `SET` lines and blank lines removed, `diff` | **0 differing lines.** The ledger table is in both (the script creates it with the same definition `migrate.js` uses), and the ledger rows (file names + SHA-256 checksums) are identical, so the checksums in `srca_init.sql` match the `001`–`011` files on `main` byte for byte. |
| a4 | `srca_init.sql`, then the app's migrations | built `v_initfwd` from `srca_init.sql`, then ran `migrate()` on the full `migrations/` folder | applied the **7** later files (`012`–`016`, `020`, `021`) with no error; `pg_dump --schema-only` then equals a database built by `npm run db:migrate` alone (**0 differing lines**). |
| b1 | `roles_grants.sql` runs and re-runs | `psql -v ON_ERROR_STOP=1 -d v_init -f docs/is402/roles_grants.sql` twice | both runs exit **0**, no warnings. Also exit 0 on the fully migrated database (`v_full`). |
| b2 | `srca_app` privileges, from the catalog (`v_init`) | `pg_roles`, `information_schema.role_table_grants`, `has_*_privilege()`, `pg_default_acl`, `pg_namespace.nspacl` | `NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE`. `CONNECT` on the database, no `CREATE` on it. `USAGE` on schema `public`, no `CREATE`. `SELECT, INSERT, UPDATE, DELETE` on all 33 domain tables and 5 views, except `audit_logs` = `INSERT, SELECT` only. `schema_migrations`: nothing. `TRUNCATE`: 0 tables. `REFERENCES`/`TRIGGER`: none. `USAGE, SELECT` on all 26 sequences. Default privileges: `arwd` on future tables, `rU` on future sequences. `EXECUTE` on the 7 functions comes from PostgreSQL's default `PUBLIC` grant, not from this script. |
| b3 | `srca_app` behaviour (inside `BEGIN ... ROLLBACK`, `SET ROLE srca_app`) | | `SELECT count(*) FROM pillars` → 3 (allowed). `INSERT INTO audit_logs` → `INSERT 0 1` (allowed). `UPDATE`/`DELETE audit_logs` → `permission denied`. `TRUNCATE inquiries` → `permission denied`. `CREATE TABLE` → `permission denied for schema public`. `SELECT FROM schema_migrations` → `permission denied`. `DROP TABLE users`, `ALTER TABLE users` → `must be owner`. |
| b4 | On the fully migrated database (`v_full`) | same catalog checks | `srca_app` can read 63 of 64 tables and views (all but `schema_migrations`), has `EXECUTE` on `applied_migrations()` (migration `012`), cannot update `audit_logs` or create in `public`. `srca_readonly` (migration `016`) can `SELECT` exactly the 9 public views and 0 tables. |
| c1 | All migrations on `main` from scratch, the app's own way | `createdb v_full`, then `npm run db:bootstrap` with only `BOOTSTRAP_DATABASE_URL` (throwaway URL), `DB_APP_PASSWORD` and `SEED_PASSWORD` set; `DATABASE_URL`, `APP_SECRET_ARN`, `DB_SECRET_ARN` unset; no `app/.env` file exists in the checkout | exit **0**. Applied **18** migrations (`001`–`016`, `020`, `021`), created `srca_app`, applied grants (its own built-in check passed), seeded both seed files. Result: **51 tables, 13 views, 11 functions, 94 foreign keys**, ledger 18 rows. Seed prints the public stats: 105 WASH stations, 450 people served, 977 children in school, 65 widows, 110 local staff. |
| c2 | Second run changes nothing | re-ran `npm run db:bootstrap`; compared a fingerprint (row count + md5 of every row of every table except `session`) before and after | `Database is up to date`, `migrations applied: 0`, `role srca_app: unchanged`, seed accounts unchanged. Fingerprints **identical**. |
| c3 | Plain path, twice | `MIGRATE_DATABASE_URL=… npm run db:migrate` then `SEED_DATABASE_URL=… npm run seed` on `v_plain`, then both again | first run: 18 migrations + seed; second run: `Database is up to date`, seed exit 0; fingerprints **identical**. |
| d | ERD parity | `node docs/is402/tools/check-erd-parity.js` (needs `@dbml/core`; installed in a scratch folder, not in the repo, and passed with `NODE_PATH`) | `PASS: SRCA_ERD.dbml vs 11 migrations — tables 33/33, columns 347/347, refs 60/60 (1 one-to-one); nullability, PK and UNIQUE keys compared` |
| e | `LIVE_CRUD_PROOF.sql` is read-only and runs | `PGOPTIONS='-c default_transaction_read_only=on' psql -v ON_ERROR_STOP=1 -f docs/is402/LIVE_CRUD_PROOF.sql` on `v_init` and on `v_full` | exit **0** on both, in a read-only session (so it cannot write). Ledger: 11 rows / `011_credential_version.sql` on `v_init`, 18 / `021_donor_update_drafts.sql` on `v_full`. Approved entries: education 1 (977 served), clean water 2 (515), job creation 1. Inquiries: 4 by type and status. Audit log: 0 rows. |
| f1 | Foreign keys: no orphan rows | a read-only `DO` block that, for every FK in `public`, counts child rows whose non-null key has no parent, and flags any `NOT VALID` FK | `v_init`: 60 FKs checked, **0** with orphans, 0 not validated. `v_full`: 94 checked, **0**, 0. |

**f2. Tables with zero rows**

| Database | Empty tables |
|---|---|
| After `srca_init.sql` (`v_init`, 34 tables) | `accountability_documents`, `ai_call_logs`, `audit_logs`, `field_entry_conflicts`, `field_entry_photos`, `media_assets`, `session`, `team_and_partners`, `trusted_devices`, `university_applications`, **`user_roles`**, `user_sessions` (12) |
| After the app's migrations + seed (`v_full`, 51 tables) | the same, minus `user_roles` (5 rows: the seed has a password hash, so it grants roles), plus the post-baseline tables `application_members`, `application_scores`, `crm_followups`, `donor_update_drafts`, `donor_updates`, `donor_update_figures`, `donor_update_figure_sources`, `email_outbox`, `funding_milestones`, `inquiry_contacts`, `inquiry_note_revisions`, `organizations`, `progress_reports` (24) |

Filled after `srca_init.sql`: ai_settings 1, cms_revisions 4, cms_sections 4, consent_records 1, contacts 3, currency_rates 2, email_templates 4, field_entries 7 (4 approved, 2 pending, 1 returned), inquiries 4, inquiry_notes 1, inquiry_pillars 5, inquiry_support_types 4, permissions 8, pillars 3, projects_businesses 7, role_permissions 22, roles 7, schema_migrations 11, support_types 7, triage_rules 7, university_challenges 2, users 5. The seeded database has the same counts for these tables, plus countries 63, field_entry_versions 7, locations 8, rubric_criteria 5 and user_roles 5.

**f3. What a plain run of `srca_init.sql` leaves empty or unusable**
- **`user_roles` is empty** and all 5 `users` rows have the unusable hash `!no-password-set`. That is on purpose (no password in the repo). Run with `PGOPTIONS="-c srca.demo_password_hash=<bcrypt hash>"` and the same script gives **5 `user_roles` rows** and 5 usable bcrypt hashes (checked on `v_inithash`, exit 0).
- The lookup tables (`roles` 7, `permissions` 8, `role_permissions` 22, `pillars` 3, `support_types` 7, `currency_rates` 2, `email_templates` 4, `triage_rules` 7) are all filled.
- The only consent record is an adult, not withdrawn, linked to a story entry. There is **no minor-with-guardian** consent and **no withdrawn** consent in the sample data, and no photo (`media_assets`, `field_entry_photos` empty). The schema enforces both rules (CHECK `consent_minor_guardian`, the withdrawal trigger), but a grader will not see a sample row.
- `team_and_partners`, `accountability_documents` (CMS content named in `402-18`) and `audit_logs` (`402-21`) have no rows.

**Not checked here:** production. This run never touched AWS or RDS. What production runs is recorded in `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` §11.

---

**Older results (kept for history).** Sections 1–6 below are earlier runs from Nov 30 – Dec 1. Section 7 above supersedes them where they differ.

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

