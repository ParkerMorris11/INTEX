# 09 · IS 402 evidence: reviewed workbook, ERD image, clean SQL run, schema-change list

**Goal:** Turn the IS 402 files that already exist (merged via PR #2) into reviewed, submittable evidence without rebuilding them. Prof. Hilton stated at kickoff that teams do not redo the Excel workbook, ERD, or initial SQL script as the schema evolves.

**Serves:** IS 402 · IS 401
**Rubric lines:** 402-1 (data discovery, 10) · 402-2 (3NF workbook, one step per tab, 20) · 402-3 (separate surrogate-keys tab, 10) · 402-4 (ERD: all tables, fields, types, relationships, crow's-foot cardinality + optionality, 15) · 402-5 (SQL creates and populates, runs clean, 15) · 402-8 (roles + explain schema changes since Tuesday, 5) · 401-5 (ERD image on Tuesday FigJam)

**Type:** Review, diagram export, clean-DB verification, and short docs (no app code) · **Suggested owners:** **Spencer** (primary), **Parker** (backup on DB roles + faculty slot question)
**Timing:** ERD image on FigJam **Tue Dec 1 by 6–8 PM MT**. Workbook reviewed **Wed Dec 2 by 6 PM MT**. Final files ready **Thu Dec 3 by 3 PM MT**. Portal deadline **Thu Dec 3, 11:59 PM MT**.

---

## Why it matters
- These artifacts carry 75 of the 100 IS 402 rubric points plus the Tuesday IS 401 FigJam ERD slot.
- The files already exist in `docs/is402/`, so rebuilding from scratch wastes hours. What is missing is human review, a rendered ERD image, a fresh SQL verification run at migration 011, and a short schema-change log for Friday Q&A.

## Current state (verified)
- `docs/is402/IS402_Team4-07_Normalization.xlsx`: exists with 5 tabs (`UNF`, `1NF`, `2NF`, `3NF`, `Surrogate Keys`). It was AI-generated and has not been reviewed by a human.
- `docs/is402/SRCA_ERD.dbml`: 33 tables (`schema_migrations` excluded). Already includes columns from migrations 009, 010, and 011 (`totp_last_used_step`, `inquiries_consent_required` note, `credential_version`), though its header comment still says `migrations 001-010`. No rendered PNG or PDF exists in `docs/is402/`.
- `docs/is402/srca_init.sql`: creates the schema, loads seed data (with unusable `!no-password-set` hashes unless `srca.demo_password_hash` is set), and records migrations `001`–`011` with SHA-256 checksums in `schema_migrations`.
- `docs/is402/roles_grants.sql`: defines least-privilege `srca_migrator` and `srca_app` roles, revokes `UPDATE`/`DELETE`/`TRUNCATE` on `audit_logs`, and transfers object ownership to `srca_migrator`.
- `docs/is402/SQL_VERIFICATION.md`: records the `001`–`008` run (local PG 16 + Neon), the `009` drift fix, and the demo-password removal. **Gap:** it does not record a re-run of `srca_init.sql`, `pg_dump -s` diff, or `roles_grants.sql` check after migrations `010` and `011`.
- `app/src/db/migrations/`: `001_rbac.sql` through `012_migration_status_fn.sql` exist on `main` (`012` adds only the `applied_migrations()` function, no tables). Open PRs reserve `013`–`016`: `#20` (`013_crm_contacts_notes.sql`, `inquiry_contacts`), `#23` (`014_email_outbox.sql`), `#25` (`015_crm_followups.sql`), `#27` (`016_consent_coverage.sql`); optional `06.3` reserves `017` (`017_university_board.sql`, university scoring/milestones); `donor_updates` / `donor_update_sources` is superseded, archive-only, and claims no number. Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.
- `docs/rubric/R2_is402.md`: documents the rubric weights and traps (verbal no-redo rule, separate surrogate-keys tab, 1NF/3NF traps, and ambiguous upload slots for ERD and `.sql`).

## Files to touch
- `docs/is402/WORKBOOK_REVIEW.md` (new — tab-by-tab review findings and fixes)
- `docs/is402/IS402_Team4-07_Normalization.xlsx` (fix-only edits if the review catches defects; do not rebuild)
- `docs/is402/SRCA_ERD.png` and `docs/is402/SRCA_ERD.pdf` (new — rendered high-res exports)
- `docs/is402/SRCA_ERD.dbml` (optional one-line header comment fix `001-011` if verified; regenerate only if 013+ merge before Thu 3 PM)
- `docs/is402/SQL_VERIFICATION.md` (append verified 011 re-run results)
- `docs/is402/SCHEMA_CHANGES.md` (new — one-line what/why list from 009 onward)

## Steps
1. **Human tab-by-tab workbook review (`docs/is402/WORKBOOK_REVIEW.md`):**
   - Open `docs/is402/IS402_Team4-07_Normalization.xlsx` and check every tab in order:
     - `UNF`: shows realistic SR&C repeating groups before decomposition.
     - `1NF`: splits every multi-select and repeating group (`Pillars of interest`, `Type of support`, `Photos`, and per-person `Consents`). No comma-separated lists.
     - `2NF`: no partial dependencies on composite keys (check `inquiry_pillars`, `inquiry_support_types`, `field_entry_photos`, `role_permissions`).
     - `3NF`: no transitive dependencies (check `project → pillar` and `email → contact name/org`).
     - Surrogate keys: **zero** synthetic ID columns on `UNF`, `1NF`, `2NF`, or `3NF`; surrogate PKs and updated FKs appear only on `Surrogate Keys`.
     - Readability: every tab has a clear one-line annotation stating what that step changed.
   - Log every finding and fix in `docs/is402/WORKBOOK_REVIEW.md`. Patch only broken cells in the `.xlsx`.
   - Oral check: Spencer practices explaining one 1NF split, one 2NF split, one 3NF split, and the surrogate-key swap aloud for Q&A.

2. **Render and verify the ERD image (`docs/is402/SRCA_ERD.png` + `.pdf`):**
   - Render `docs/is402/SRCA_ERD.dbml` in a diagram tool that supports crow's-foot cardinality **and** optionality. If the chosen tool cannot draw optionality markers, add them by hand in FigJam or Lucidchart before exporting.
   - Verify every table, column name, PostgreSQL data type, PK, and FK against `srca_init.sql` (33 tables, zero orphan tables, zero unresolved M:N links).
   - Export legible, high-resolution `docs/is402/SRCA_ERD.png` and `docs/is402/SRCA_ERD.pdf`.
   - Place `SRCA_ERD.png` on Tuesday's IS 401 FigJam board by **Tue 6–8 PM MT**.

3. **Re-run `srca_init.sql` and `roles_grants.sql` on an empty database:**
   - Use a **local PostgreSQL 16 throwaway database** and/or a **Neon TEST branch**. Never touch RDS or production.
   - Run `psql -v ON_ERROR_STOP=1 -f docs/is402/srca_init.sql` on an empty DB (test both default mode and with `PGOPTIONS="-c srca.demo_password_hash=..."` if desired, using a throwaway hash).
   - Record in a new section appended to `docs/is402/SQL_VERIFICATION.md`: date/time (MT), PG version, exit code, table count, seeded row counts, `pg_dump -s` diff against a DB built by `npm run migrate` (must be 0 differing lines), `schema_migrations` match (`001`–`011`), and the `roles_grants.sql` least-privilege checks (`srca_app` denied DDL and `DELETE` on `audit_logs`; `srca_migrator` allowed `ALTER TABLE`).

4. **Write `docs/is402/SCHEMA_CHANGES.md` + apply the Thu 3 PM cutoff rule:**
   - Add one short line (what changed + why) for each post-baseline migration:
     - `009_totp_hardening.sql`: `users.totp_secret` to `TEXT` + `totp_last_used_step` for encrypted MFA secrets and replay blocking.
     - `010_consent_no_default.sql`: drop `DEFAULT TRUE` on `inquiries.consent_to_contact` + `CHECK (consent_to_contact IS TRUE)` so consent is always explicit.
     - `011_credential_version.sql`: `users.credential_version`, `must_change_password`, `password_changed_at` so password changes invalidate older sessions.
     - `012_migration_status_fn.sql`: read-only `applied_migrations()` function for the predeploy check (no tables).
     - Any of `013` (`013_crm_contacts_notes.sql`, PR #20), `014` (`014_email_outbox.sql`, PR #23), `015` (`015_crm_followups.sql`, PR #25), `016` (`016_consent_coverage.sql`, PR #27), or `017` (optional university scoring/milestones, `017_university_board.sql`) that merge.
   - **Cutoff rule:** if `013+` merge **before Thu 3 PM MT**, regenerate `srca_init.sql` and `SRCA_ERD.dbml` using the same process as `SQL_VERIFICATION.md` §4 (`pg_dump -s` diff = 0), re-run Step 3, and re-export the ERD image. Otherwise, freeze and submit the verified `011` artifacts alongside `SCHEMA_CHANGES.md`.

5. **Confirm portal upload slots (open question — owner: Parker):**
   - Check `intex.schuetzler.net` and confirm with faculty in `#intex` where the ERD image and `.sql` script are uploaded, and whether one combined `.sql` file (`srca_init.sql`) or separate create/populate files are expected. Do not guess; record the answer before Thursday's upload.

## Tests
- Clean empty-DB run of `docs/is402/srca_init.sql` exits `0` with `0` errors and `0` warnings.
- `pg_dump -s` diff between `srca_init.sql` and `npm run migrate` has `0` differing lines, and `schema_migrations` entries (`001`–`011`, or latest if regenerated) match.
- `docs/is402/roles_grants.sql` exits `0` and enforces every check in `SQL_VERIFICATION.md` §2.

## Acceptance criteria
- [ ] `docs/is402/WORKBOOK_REVIEW.md` records a complete tab-by-tab review (`UNF` → `1NF` → `2NF` → `3NF` → `Surrogate Keys`), all defects fixed, and Spencer can explain each step aloud.
- [ ] `docs/is402/SRCA_ERD.png` and `docs/is402/SRCA_ERD.pdf` show all tables, fields, types, PKs/FKs, crow's-foot cardinality, and optionality; PNG is on Tuesday's FigJam.
- [ ] `docs/is402/SQL_VERIFICATION.md` has a dated `011` (or latest) empty-DB run, `pg_dump -s` 0-line diff, row counts, and `roles_grants.sql` results.
- [ ] `docs/is402/SCHEMA_CHANGES.md` lists `009`–`011` plus `012` and any merged `013`–`017` migrations and matches the Thu 3 PM cutoff decision.
- [ ] Portal upload slots for Excel, ERD, and `.sql` are confirmed with faculty before submission.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — ERD image (+ DBML header fix)** · branch `plan09/s1-erd-image` · 1-line text diff + PNG/PDF
- Goal: Render ERD with crow's-foot + optionality; fix the `001-010` header comment to `001-011`.
- Files: `docs/is402/SRCA_ERD.png`, `SRCA_ERD.pdf`, `SRCA_ERD.dbml` (header only)
- Tests: Spot-check 5 tables' columns/types against `srca_init.sql`.
- Done when: Image on Tuesday FigJam by 8 PM.

**Slice 2 — Workbook review** · branch `plan09/s2-workbook-review` · docs ~120 lines + xlsx fixes
- Goal: `WORKBOOK_REVIEW.md` findings and fix-only edits in the workbook.
- Files: `docs/is402/WORKBOOK_REVIEW.md`, the `.xlsx`
- Tests: Checklist items ticked per tab.
- Done when: Spencer explains each step aloud.

**Slice 3 — Clean SQL re-run at 011** · branch `plan09/s3-sql-rerun` · docs ~60 lines
- Goal: Append the empty-DB run, `pg_dump -s` diff and grants checks to `SQL_VERIFICATION.md`.
- Files: that file
- Tests: Run on local PG16 and/or Neon test branch only.
- Done when: 0-line diff recorded with date.

**Slice 4 — Schema-change list** · branch `plan09/s4-schema-changes` · docs ~40 lines
- Goal: `SCHEMA_CHANGES.md` for 009–012 and any merged 013–017.
- Files: that file
- Tests: Each line matches its migration file.
- Done when: Q&A-ready list.

**Slice 5 — (Conditional) Regenerate SQL + DBML after 013+** · branch `plan09/s5-regenerate-is402` · generated diff; review the summary, not every line
- Goal: Only if 013+ merge before Thu 3 PM: regenerate both, re-run slice 3, re-export slice 1.
- Files: `srca_init.sql`, `SRCA_ERD.dbml`, ERD images
- Tests: `pg_dump -s` diff 0.
- Done when: ERD and SQL match each other.

## Risks / conflicts
- **AI-generated workbook:** `IS402_Team4-07_Normalization.xlsx` is unreviewed. Faculty open every tab and ask teammates to explain specific 2NF/3NF splits in Q&A; skipping Step 1 risks 30 points (`402-2` + `402-3`).
- **ERD/SQL mismatch:** The submitted ERD image must match whatever `srca_init.sql` version is submitted (either both at `011`, or both regenerated after `013+`).
- **Wrong database target:** Never run `srca_init.sql` on production RDS (production uses `npm run db:bootstrap` from the EB predeploy hook). Never hand-edit any database.
- **File overlap:** `docs/is402/*` is owned by this plan; coordinate with open PRs `#20`/`#23`/`#25`/`#27` and plan 06 only if `013`–`017` merge before Thu 3 PM.

## Out of scope
- Rebuilding the Excel workbook, ERD, or `srca_init.sql` from scratch.
- Application code changes, UI polish, or AWS/RDS configuration changes.
