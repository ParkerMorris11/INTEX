# IS 402 files (database)

Rebuilt Dec 4, 2026 from the real files on `main` (migrations 001-024, 59 tables, 122 FKs). Generated, not typed; generators are in `tools/`.

> **Production gap.** These files describe migrations **001-024**. Production (`srca-prod` / `srca-db`) runs **023** until 024 is deployed, so the live database is missing `field_notes` until then. If 024 is not deployed before grading, say so in the IS 404 PDF.

| File | What it is | Generator |
|---|---|---|
| `srca_init.sql` | Create + populate script: the 24 migrations and 2 seed files copied unchanged, one transaction, plus the migration ledger. | `tools/build-init-sql.py` |
| `roles_grants.sql` | Least-privilege role `srca_app` (matches `bootstrap.js applyGrants`). | none |
| `SRCA_ERD.png` / `-dark.png` / `.svg` / `.html` | ERD, 59 tables, crow's foot, 7 domains. | `tools/schema-introspect.sql`, `tools/build-dbml.py` |
| `SRCA_ERD.dbml` | ERD source text (paste into dbdiagram.io). | `tools/build-dbml.py` |
| `IS402_Team4-07_Workbook.xlsx` | The IS 402 workbook, 13 tabs. UNF-3NF carried over from the baseline; Surrogate Keys rebuilt for all 59 tables. | `tools/build-workbook.py` (reads `IS402_Team4-07_Normalization.xlsx`, so keep that file) |
| `tools/domains.json` | Which of the 7 display domains each table belongs to. | none |

## Older files in this folder (kept because other docs link to them)
`IS402_Team4-07_Normalization.xlsx` (input to the workbook generator), `IS402_Team4-07_Normalization_Hybrid.xlsx`, `SCHEMA_DELTA.md`, `SQL_VERIFICATION.md`, `WORKBOOK_CHANGES.md`, `NORMALIZATION_REVIEW.md`, `HYBRID_SCHEMA_WORKLOG.md`, `QA_NOTES.md`, `LIVE_CRUD_PROOF.sql`, `SUBMISSION_CHECKLIST.md`. They describe the earlier 001-011 / 33-table ERD and are historical. Where they disagree with the files above, the files above win.

`tools/check-erd-parity.js` still checks against migrations 001-011 only, so it fails on the new 59-table DBML. It is not part of `npm run check`. `tools/render-erd.js` has the old 5-domain layout; the new ERD images were drawn with a 7-domain version that is not committed here.

## Checked Dec 4 (throwaway PostgreSQL 16, deleted afterwards)
- `psql -v ON_ERROR_STOP=1 -f srca_init.sql` on an empty DB: exit 0. 60 tables (59 + ledger), 13 views, 122 FKs, 148 CHECKs, 34 triggers.
- `pg_dump --schema-only` matches the app's own `npm run db:bootstrap` (24 migrations).
- ERD: every table and FK is drawn.

## Not verified
- UNF-3NF tabs were not re-derived; they describe the 33-table baseline.
- The real production database was not compared.
- Seed figures are the seed header's claim, not checked with the client.
- 24 tables are empty after a plain run (see the Sample Data tab).
