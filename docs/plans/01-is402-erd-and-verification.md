# Plan 01 — IS 402 ERD Image, DBML Fixes, Normalization Review & SQL Re-Verification

**One-line goal:** Fix three DBML defects, render high-resolution ERD PNG/SVG exports, write Spencer's tab-by-tab Excel review guide and schema delta log, and re-verify `srca_init.sql` + `roles_grants.sql` after migrations `010`–`011`.  
**Serves:** IS 402 | IS 401

## Rubric Lines Covered
- **IS 402:** `402-2` (3NF Excel workbook, 20 pts), `402-3` (Surrogate Keys tab, 10 pts), `402-4` (ERD completeness & notation, 15 pts), `402-5` (PostgreSQL create + populate SQL, 15 pts), `402-8` (Least-privilege roles & schema-evolution clarity, 5 pts)
- **IS 401 (overlap):** `401-5` / `401-53` (ERD placed on Tuesday FigJam PNG, 12 pts group)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** 60+ of IS 402's 100 points come from three files that already exist (`IS402_Team4-07_Normalization.xlsx`, `SRCA_ERD.dbml`, `srca_init.sql`) — they need targeted defect fixes, an image render, and human review, not a rewrite. The ERD image is also required on **Tuesday's FigJam PNG (11:59 PM MT)**.
- **Suggested Timing:** **Tue PM** (DBML fix + ERD PNG/SVG by 6:00 PM MT for FigJam), **Wed** (Excel review & SQL re-verification).

## Current State (Verified on `feat/eb-runtime-config`, merged as PR #9; PR #2 merged; ERD items updated for merged PR #15)
- `docs/is402/srca_init.sql` (1,961 lines): Already updated through migrations `001`–`011` (`009_totp_hardening.sql`, `010_consent_no_default.sql`, `011_credential_version.sql`), strips demo password, warns against running on production RDS.
- `docs/is402/SRCA_ERD.dbml` (580 lines): Covers all 33 tables in 5 `TableGroup`s, including `009`–`011` columns; the 3 defects listed below were fixed by merged PR #15:
  1. Line 3 header says `(migrations 001-010)` instead of `001-011`.
  2. Composite FK `field_entries(project_id, pillar_id) -> projects_businesses(id, pillar_id)` (`srca_init.sql:365-366`) is exported as 4 single-column `Ref:` lines (`SRCA_ERD.dbml:526-529`), producing 2 invalid cross-column relationships (`field_entries.pillar_id > projects_businesses.id` and `field_entries.project_id > projects_businesses.pillar_id`).
  3. Composite `UNIQUE` constraints are tagged as single-column `[unique]` on `cms_sections` (`page_slug`, `section_key`), `projects_businesses` (`pillar_id`), `triage_rules` (`inquiry_type`, `pillar_id`), and `university_applications` (`challenge_id`, `contact_id`).
- `docs/is402/roles_grants.sql` (70 lines): Creates `srca_migrator` + `srca_app`, revokes `TRUNCATE` and `schema_migrations` privileges, includes `GRANT srca_migrator TO CURRENT_USER;` for managed PG/RDS.
- `docs/is402/SQL_VERIFICATION.md` (59 lines): Logs clean runs through migration `009` only — **not yet re-verified after `010` and `011`** or the updated `roles_grants.sql` revocations.
- `docs/is402/IS402_Team4-07_Normalization.xlsx`: Exists (18,445 bytes), **not yet human-reviewed** by Spencer.
- **Missing:** `docs/is402/NORMALIZATION_REVIEW.md`, `docs/is402/SCHEMA_DELTA.md`, and `docs/is402/LIVE_CRUD_PROOF.sql`.

## Files to Touch
- `docs/is402/SRCA_ERD.dbml` (fix the 3 defects)
- `docs/is402/SRCA_ERD.png` and `docs/is402/SRCA_ERD.svg` (new rendered exports)
- `docs/is402/SQL_VERIFICATION.md` (append `010`–`011` + `roles_grants.sql` verification output)
- `docs/is402/NORMALIZATION_REVIEW.md` (new tab-by-tab review guide for Spencer)
- `docs/is402/SCHEMA_DELTA.md` (new delta log explaining changes since baseline per Prof. Hilton's rule `402-10`)
- `docs/is402/LIVE_CRUD_PROOF.sql` (new read-only SELECTs for Wednesday's vertical-slice DB screenshot)
- *(Do not overwrite `docs/is402/IS402_Team4-07_Normalization.xlsx` without Spencer's sign-off.)*

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — DBML defect fixes + ERD image render (`~120 lines` + binary PNG/SVG)**
  - **Goal:** Fix the 3 DBML defects (`001-011` header, composite FK on `field_entries`, composite `indexes { ... [unique] }`) and render legible `SRCA_ERD.png` + `SRCA_ERD.svg` for Tuesday's FigJam PNG and IS 402.
  - **Files:** `docs/is402/SRCA_ERD.dbml`, `docs/is402/SRCA_ERD.png`, `docs/is402/SRCA_ERD.svg`.
  - **Tests:** Plain-JS parity script confirming table & column counts match `app/src/db/migrations/001`–`011`; visual zoom check on PNG/SVG.
  - **Acceptance:** Zero bogus cross-column refs or false single-column `[unique]` tags; ERD image legible with crow's-foot cardinality & optionality.

- **Slice 2 — SQL re-verification (`010`–`011`), Normalization Review Guide, Schema Delta Log & Live CRUD Proof (`~220 lines`)**
  - **Goal:** Re-run `srca_init.sql` + `roles_grants.sql` on a clean Neon test DB, log verified output, and deliver Spencer's review/delta/CRUD proof docs.
  - **Files:** `docs/is402/SQL_VERIFICATION.md`, `docs/is402/NORMALIZATION_REVIEW.md`, `docs/is402/SCHEMA_DELTA.md`, `docs/is402/LIVE_CRUD_PROOF.sql`.
  - **Tests:** `psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f docs/is402/srca_init.sql` (exit 0) + `roles_grants.sql` 8-check privilege matrix on Neon test DB.
  - **Acceptance:** `SQL_VERIFICATION.md` logs post-`011` pass + `TRUNCATE`/`schema_migrations` denials; Spencer has a tab-by-tab Excel checklist and delta log per Prof. Hilton's rule (`402-10`).

## Steps
1. Follow [BUILD_ORDER.md](BUILD_ORDER.md); start the slice from current `origin/main` after its prerequisites have merged and target `main`.
2. Fix the 3 defects in `docs/is402/SRCA_ERD.dbml`:
   - Update header comment to `migrations 001-011`.
   - Replace the 4 broken `Ref:` lines (`:526-529`) with the true composite DBML ref: `Ref: field_entries.(project_id, pillar_id) > projects_businesses.(id, pillar_id)`.
   - Replace single-column `[unique]` tags on composite-unique columns with DBML `indexes { (col1, col2) [unique] }` blocks.
3. Write a small plain-JS check (or verify via Node script) confirming that every table and column in `SRCA_ERD.dbml` matches `app/src/db/migrations/001`–`011`.
4. Render `docs/is402/SRCA_ERD.svg` and high-resolution `docs/is402/SRCA_ERD.png` (showing crow's-foot cardinality and optionality cleanly; readable zoomed in on FigJam and in PDF).
5. Run `docs/is402/srca_init.sql` and `docs/is402/roles_grants.sql` against a **fresh throwaway Neon test database** (never RDS/production). Record exact exit code, table count, row counts, and privilege-matrix checks (including `TRUNCATE` and `schema_migrations` denials for `srca_app`) in `docs/is402/SQL_VERIFICATION.md`.
6. Inspect `docs/is402/IS402_Team4-07_Normalization.xlsx` (read-only script/inspection) and write `docs/is402/NORMALIZATION_REVIEW.md` with tab-by-tab checks for Spencer:
   - Exact 5-tab flow (`UNF` → `1NF` → `2NF` → `3NF` → `Surrogate Keys`).
   - Zero `_id` surrogate columns on tabs 1–4.
   - Multi-selects/repeating groups split in 1NF (`inquiry_pillars`, `inquiry_support_types`, `field_entry_photos`, `consent_records`).
   - Explicit 3NF note on `field_entries.pillar_id` (composite FK to `projects_businesses(id, pillar_id)`).
7. Write `docs/is402/SCHEMA_DELTA.md` documenting evolutions (`009` TOTP hardening, `010` consent CHECK, `011` credential_version, `012` `applied_migrations()` function, plus `013`–`015` merged to `main` (PR #20 `013_crm_contacts_notes.sql` / `inquiry_contacts`, PR #23 `014_email_outbox.sql`, PR #25 `015_crm_followups.sql`), `016_consent_coverage.sql` from open PR #27, and optional `017_university_board.sql`), citing Prof. Hilton's verbal rule (`402-10`: do not redo initial Excel/ERD/SQL once locked).
8. Write `docs/is402/LIVE_CRUD_PROOF.sql` with read-only `SELECT` queries showing a synthetic persisted inquiry and approved field entry on the Neon test database. Capture sanitized evidence and label it separately from the deployed live URL.

## Tests
- Execute `psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f docs/is402/srca_init.sql` on a clean throwaway Neon test database; assert exit 0 and expected row counts.
- Execute `docs/is402/roles_grants.sql` on the throwaway Neon test DB (where role creation is permitted); assert `srca_app` can `SELECT/INSERT/UPDATE/DELETE` app tables, cannot `UPDATE/DELETE/TRUNCATE` `audit_logs`, cannot `TRUNCATE` any table, and cannot touch `schema_migrations`.
- Run `npm run check` on the Neon test DB (`TEST_DATABASE_URL`) to verify no app regression.

## Acceptance Criteria
- `SRCA_ERD.dbml` has zero invalid cross-column refs and zero false single-column `[unique]` tags.
- `docs/is402/SRCA_ERD.png` and `.svg` exist, are legible, and match migrations `001`–`011`.
- `SQL_VERIFICATION.md` records clean execution of `srca_init.sql` and `roles_grants.sql` post-`011`.
- `NORMALIZATION_REVIEW.md`, `SCHEMA_DELTA.md`, and `LIVE_CRUD_PROOF.sql` are committed and ready for Spencer.

## Risks & Conflicts
- **Schema evolution trap (`402-10`):** Do **not** regenerate the Excel workbook or ERD after `013+` migrations land; log `013+` changes in `SCHEMA_DELTA.md` instead.
- **Human-only steps:** Spencer must personally review `IS402_Team4-07_Normalization.xlsx` so he can defend every 2NF→3NF split in Q&A, place `SRCA_ERD.png` on Tuesday's FigJam board, and confirm exact IS 402 upload slots (Excel + ERD + `.sql`) in `#intex`.
- **Conflict avoidance:** Do not touch `app/src/db/migrations/` (`013`–`015` are on `main` (PRs #20/#23/#25) and `016` is reserved by open PR #27; `017` is reserved for optional `06.3`). Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.

## Out of Scope
- Editing live RDS or running `srca_init.sql` on production.
- Visual/UI polish on the web app.
- Rewriting `IS402_Team4-07_Normalization.xlsx` from scratch.
- Merging to `main`.
