# IS 402 submission checklist (Team 4-07)

**Due:** Thu Dec 3, 11:59 PM MT, on the INTEX portal (`intex.schuetzler.net`). Written Wed Dec 2, ~1 AM MT, against `main` @ `c3e10e0`.

## TL;DR
- Hand in **4 things**: the normalization workbook, the ERD (PNG **and** SVG), the SQL script `srca_init.sql`, and (optional but useful) `roles_grants.sql`.
- The SQL script was re-tested from scratch on Dec 2: it runs clean on an empty PostgreSQL 16 database ([`SQL_VERIFICATION.md`](SQL_VERIFICATION.md) §7).
- **Still open:** Spencer looks over the adopted workbook corrections ([`WORKBOOK_CHANGES.md`](WORKBOOK_CHANGES.md)); someone confirms which portal slot takes each file; someone takes the Wednesday "vertical slice" screenshot (`402-09`).

---

## 1. What to hand in

| # | File | Where it is in the repo | Rubric | Notes |
|---|---|---|---|---|
| 1 | Normalization workbook | `docs/is402/IS402_Team4-07_Normalization.xlsx` | `402-01`, `402-02`, `402-03` | 5 tabs: UNF, 1NF, 2NF, 3NF, Surrogate Keys. Corrected Dec 2 ([`WORKBOOK_CHANGES.md`](WORKBOOK_CHANGES.md)); column names on the last tab match `srca_init.sql`. Spencer looks it over before upload. |
| 2 | ERD image | `docs/is402/SRCA_ERD.png` (4079 × 2376 px) | `402-04`, `402-05` | Good for a quick look. Text gets too small to read when the image is shrunk, so also hand in #3. |
| 3 | ERD, zoomable | `docs/is402/SRCA_ERD.svg` | `402-04`, `402-05` | Same diagram as a vector file: opens in any browser and stays sharp at any zoom. If the portal only takes PDF, open the SVG in a browser and "Print → Save as PDF". |
| 4 | SQL create + populate script | `docs/is402/srca_init.sql` | `402-06`, `402-07` | One file: tables, keys, constraints, views, triggers and sample data, all in one transaction. |
| 5 | (Optional) Roles and grants script | `docs/is402/roles_grants.sql` | `402-22` | Creates the least-privilege app role `srca_app`. Run after #4. |
| 6 | (Optional) Hybrid workbook, supporting evidence | `docs/is402/IS402_Team4-07_Normalization_Hybrid.xlsx` | `402-10`, `402-03` | 10 tabs. Same normalization steps, with the final-schema tabs matching the live database at migration `022` (58 tables). **Not a replacement for #1.** Hand it in only if Spencer wants it beside the baseline. |

Useful backup files (not required): `SRCA_ERD.dbml` (the ERD's source text), `SRCA_ERD.html` (the ERD as a web page), `SRCA_ERD-dark.png`.

**Portal slots are not confirmed.** The class deck lists only an "IS 402 Excel file" slot; the brief asks for the workbook, ERD and SQL script. Check the portal (and `#intex` on Slack) for where the ERD and `.sql` go. If there is only one slot, zip files 1–5 together. The same `.sql` is also inside the IS 403 code zip.

## 2. How a grader runs the SQL (three commands)

Needs PostgreSQL 15 or newer (we tested 16). Use an **empty** database. Never run it on production.

```bash
createdb srca_grading
psql -v ON_ERROR_STOP=1 -d srca_grading -f srca_init.sql
psql -d srca_grading -c "SELECT (SELECT count(*) FROM pg_tables WHERE schemaname='public') AS tables, (SELECT count(*) FROM pg_views WHERE schemaname='public') AS views, (SELECT count(*) FROM field_entries) AS field_entries, (SELECT wash_stations FROM public_impact_stats) AS wash_stations;"
```

**What you should see:**
- Command 2 prints `BEGIN`, many `CREATE ...` and `INSERT ...` lines, and ends with `COMMIT`. There is one harmless `NOTICE` (a `DROP CONSTRAINT IF EXISTS` that skips). No `ERROR`.
- Command 3 prints `tables = 34` (33 data tables + the `schema_migrations` record of applied files), `views = 5`, `field_entries = 7`, `wash_stations = 105`.

The five demo staff accounts are created with an unusable password on purpose (no password is kept in the repo), so they have no roles after a plain run. To create them with roles, run command 2 as `PGOPTIONS="-c srca.demo_password_hash=<a bcrypt hash>" psql ...`.

Optional: `psql -v ON_ERROR_STOP=1 -d srca_grading -f roles_grants.sql` creates `srca_app` (no login, data access only, `audit_logs` insert-only). Safe to run twice.

## 3. Rubric rows 402-01 to 402-22 (status on `main`, Dec 2)

Proof for every "met" row: [`SQL_VERIFICATION.md`](SQL_VERIFICATION.md) §7 unless another file is named.

| Row | What it asks (short) | What we have | Status | What is left, and who |
|---|---|---|---|---|
| 402-01 | All entities and fields from the case | Workbook UNF tab; 33-table schema | **Partly** | UNF lacks some attributes that appear later, and stories / AI drafts / donor updates. Not changed by the Dec 2 corrections. Spencer's call. |
| 402-02 | 3NF in Excel, one step per tab | Workbook, 5 tabs | **Met** | The 2NF and 3NF findings are fixed in the Dec 2 corrections ([`NORMALIZATION_REVIEW.md`](NORMALIZATION_REVIEW.md) §5). Spencer look-over pending. |
| 402-03 | Surrogate keys on a separate tab | Workbook `Surrogate Keys` tab (33 tables) | **Met** | Every column name matches `srca_init.sql` (script check, Dec 2). |
| 402-04 | ERD with all tables, fields, types | `SRCA_ERD.png/.svg/.dbml` | **Met** | Parity check: 33 tables, 347 columns, 60 refs. Upload: whoever submits. |
| 402-05 | Relationships, cardinality, optionality | Same ERD | **Met** | Same parity check (nullability, keys, 1 one-to-one). |
| 402-06 | Create script, runs clean | `srca_init.sql` | **Met** | Exit 0, 0 errors, schema identical to migrations `001`–`011`. |
| 402-07 | Populate script with realistic data | `srca_init.sql` (seed section) | **Met, with a gap** | 12 tables are empty after a plain run, including `team_and_partners`, `accountability_documents`, `audit_logs`, `media_assets`, `user_roles`; no minor or withdrawn consent sample. Draft PR "Labelled sample rows in the grading script" is for Parker and Spencer to accept or decline. |
| 402-08 | App reads the DB; public numbers from approved entries | `app/src/services/stats.js` → views `public_impact_stats`, `public_pillar_stats` (approved entries only, with as-of date) | **Met** | — |
| 402-09 | Full CRUD in the app + Wednesday screenshot | CRUD on most tables (`docs/admin/CRUD_COVERAGE.md`) | **Partly** | (1) `projects_businesses` has no create/update/delete screen on `main`; business editing is in the admin stack still being integrated (draft PR #56). `field_entries` has no delete (by design: approve/return). (2) Wednesday vertical slice: a person approves an entry on the live site and screenshots the changed row. **Human-only.** |
| 402-10 | Don't redo baseline; explain changes | Baseline frozen at `001`–`011`; [`SCHEMA_DELTA.md`](SCHEMA_DELTA.md), [`HYBRID_SCHEMA_WORKLOG.md`](HYBRID_SCHEMA_WORKLOG.md) | **Met** | Delta notes now state the true production state (`001`–`016`, `020`, `021`). |
| 402-11 | 14 inquiry fields, multi-selects split out | `inquiries`, `inquiry_pillars`, `inquiry_support_types`, `support_types`, `contacts` | **Met** | — |
| 402-12 | Lite CRM: dedupe by email, contacts, notes, owner, status, 5-day flag | `contacts` (unique, lower-cased email), `inquiry_notes`, `inquiry_contacts` (013), `inquiry_flags` view | **Met** | — |
| 402-13 | 11 field-entry fields | `field_entries`, `field_entry_photos`, `consent_records` | **Met** | — |
| 402-14 | Offline idempotency + conflicts | `client_submission_id` (UUID, unique), `version_number`, `field_entry_conflicts`, `field_entry_versions` (016) | **Partly** | Data model met. The 10-entry airplane-mode test on a real phone is not recorded. **Human-only** (field app owner, James). |
| 402-15 | Pillars, projects, businesses | `pillars`, `projects_businesses` (`record_kind`) | **Met** | Editing screen: see 402-09. |
| 402-16 | Stories, photos, per-person consent | Story = `field_entries.entry_type = 'story'`; `media_assets`, `field_entry_photos`, `consent_records` (minor + guardian check, withdrawal trigger) | **Met** | No `stories` table by design ([`QA_NOTES.md`](QA_NOTES.md) §2). |
| 402-17 | Staff users, roles, MFA | `users`, `roles`, `permissions`, `role_permissions`, `user_roles`; TOTP columns | **Met** | — |
| 402-18 | CMS content and version history | `cms_sections`, `cms_revisions`, `team_and_partners`, `accountability_documents` | **Met** | Sample rows: see 402-07. |
| 402-19 | University board, or justify deferral | `university_challenges`, `university_applications` (+ 016 design tables); deferral in `docs/figjam/01_problem_solution_matrix.md` row 10 | **Met** | — |
| 402-20 | AI triage, overrides, drafts, donor updates | Triage columns on `inquiries`; overrides in `audit_logs`; `ai_call_logs`; `donor_update_drafts` (021) | **Met, explain in Q&A** | Table names differ from the rubric's; figure sources live in `source_snapshot` JSON ([`QA_NOTES.md`](QA_NOTES.md) §1). |
| 402-21 | Append-only audit log | `audit_logs` + triggers; `srca_app` cannot update/delete it | **Met** | Empty in the sample data (see 402-07). |
| 402-22 | DB roles, least privilege, backups + 1 tested restore | `roles_grants.sql`, `bootstrap.js`; roles in `docs/is404/IS404_PDF.md` §5; automated backups in `docs/is404/evidence/rds-srca-db.txt` | **Yes** | Restore tested Dec 2 with Parker's OK: copy Available in about 3 to 4 min, row counts match prod, copy deleted (`docs/is404/evidence/rds-restore-test-2026-12-02.md`) |

**Count:** 18 met (2 with a caveat to explain), 4 partly met, 0 not met. Of the 4, each needs a person: Spencer (402-01), a screenshot (402-09), a real phone (402-14) and Parker with AWS (402-22).

## 4. Open items

**Spencer**
- [ ] Look over the corrected workbook and [`WORKBOOK_CHANGES.md`](WORKBOOK_CHANGES.md) (adopted Dec 2 from draft PR #104). Change or revert anything you disagree with. Then upload the workbook.
- [ ] Be ready to explain one 2NF → 3NF split and why `field_entries.pillar_id` is kept ([`HYBRID_SCHEMA_WORKLOG.md`](HYBRID_SCHEMA_WORKLOG.md) §3).

**Parker**
- [ ] Decide on the draft sample-data PR (labelled demo rows in `srca_init.sql`). Merge it or close it; both are fine.
- [x] OK a tested restore of the RDS backup to a temporary instance. Done Dec 2 (`docs/is404/evidence/rds-restore-test-2026-12-02.md`).
- [ ] Wednesday vertical slice (`402-09`, due Wed Dec 2, 11:59 PM): someone approves a pending entry at `/admin/review` on srca.life, then screenshots the page and the changed `field_entries` row (`review_status`, `approved_at`, `approved_by`). Put both on the FigJam board.

**Whoever submits**
- [ ] Confirm the portal slots for the ERD and `.sql` (see §1), then upload files 1–4 (and 5 if there is room).
- [ ] Download what you uploaded and open it once, to make sure the right version went up.
