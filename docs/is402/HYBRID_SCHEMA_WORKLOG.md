# IS 402 hybrid schema work log (Dec 1–2, 2026)

**Owner:** Spencer · **Rubric:** `402-02`, `402-03`, `402-10`, `402-12`, `402-14`, `402-15`, `402-19`, `402-20`, `402-22`

## TL;DR

- Spencer wrote a stricter 3NF design (44 tables) in a separate workbook and **tested it** on a scratch database: it builds cleanly and passes 8 rule checks.
- We compared it, table by table, with the live schema the app used at the time (Dec 1: 38 tables, migrations `001`–`015`).
- We kept the live schema and **added only what it was missing** in one additive migration, `016_hybrid_design_additions.sql`. It was **applied to the production database** on Dec 2, ~01:09 UTC (6:09 PM MT Dec 1), and PR #87 merged it into `main`.
- Right after `016`, the live database had **50 tables and 13 views**. Nothing the app uses was changed, and srca.life stayed up. Later, `020` and `021` were applied (11:47 PM MT Dec 1; `021` adds `donor_update_drafts`), and on Dec 2 `017`, `018`, `019` and `022` went live with commit `b344ab7`, so production now has all of `001`–`022`: **58 tables and 13 views** (see [`SCHEMA_DELTA.md`](SCHEMA_DELTA.md)).
- The graded IS 402 baseline in this folder (workbook, ERD, `srca_init.sql`, frozen at `001`–`011`) is **not changed**, per `402-10`. This file is the schema-change note for that rule.

---

## 1. How this fits with the baseline (`402-10`)

The professor said not to redo the 3NF workbook, ERD or create script as the live database grows. Instead, keep them as the baseline and explain the changes. So:

| Artifact | Status |
|---|---|
| `IS402_Team4-07_Normalization.xlsx`, `SRCA_ERD.*`, `srca_init.sql`, `roles_grants.sql` | Baseline. Unchanged. |
| `SCHEMA_DELTA.md` (merged in PR #78) | Lists every migration after the baseline that is on `main` (`012`–`016`, `020`, `021`), including `016_hybrid_design_additions.sql`. |
| This file | Explains where `016_hybrid_design_additions` came from and why |

## 2. What we did, in order

### Step 1: reach the database (IS 404 overlap)

Running `psql` from the web server just hung. **Cause:** the server had no IAM role attached, so Session Manager and Secrets Manager calls from it failed. The VPC and security groups were already correct.

**Fix:**
1. Attached the Beanstalk instance role.
2. Added the AWS policy `AmazonSSMManagedInstanceCore` to that role, so Session Manager can connect. No SSH port is open.
3. Gave the role a temporary read-only grant on the database master secret.

**After the work:** the master-secret grant was **removed**. The README rule ("the web instance must not read the master secret") holds again; we checked, and the instance now gets `AccessDenied`.

### Step 2: build and test the 3NF design on a scratch database

- Spencer's workbook goes UNF → 1NF → 2NF → 3NF → surrogate keys, ending at **44 tables, 12 views**.
- We built it in a separate database, `srca_design`, on the same RDS server. It is not used by the app, and only the admin can connect to it.
- It built with no errors. A smoke test proved 8 rules, and nothing was saved:
  1. Re-sending an upload with the same ID makes no duplicate.
  2. Pending entries don't count toward public totals.
  3. A business entry needs employees, hours and revenue.
  4. A minor's consent needs a guardian.
  5. A photo is public only with consent, and is hidden when consent is withdrawn.
  6. Emails are stored in lower case.
  7. An inquiry needs consent to be contacted.
  8. An inquiry is flagged after 5 business days with no reply.

### Step 3: compare the design with the live schema

The live schema came from the team's migrations and already holds real data. Main differences:

- **Live is stronger:**
  - triggers (append-only audit log, automatic lower-case emails, `updated_at`);
  - a stricter guardian rule (name **and** relationship);
  - consent use levels;
  - required numbers for each entry type;
  - role-based access with MFA;
  - an email retry queue;
  - a record of offline sync conflicts.
- **The design is stronger:**
  - full entry version history;
  - organization, country and location tables;
  - the complete university board;
  - donor updates traced back to their field entries;
  - a read-only public role;
  - more views.

### Step 4: migration 016, adding the missing pieces

Everything in it is **additive**: no existing table, column, rule, view or grant changed.

| Added | What it does | Rubric |
|---|---|---|
| `field_entry_versions` | A trigger saves a JSON snapshot on every insert or change. Rows can't be edited or deleted (except when their entry is deleted). | `402-14` |
| `countries`, `organizations`, `locations` | Lookup tables, plus optional FKs `contacts.organization_id`, `contacts.country_code`, `projects_businesses.location_id`, filled in from the existing text | `402-12`, `402-15` |
| `projects_businesses.self_sustaining_target_usd` | Target used to show business progress | `402-15` |
| `application_members`, `rubric_criteria` (5 seeded), `application_scores`, `funding_milestones`, `progress_reports` | University board. A trigger caps scores at the criterion's maximum. A released milestone must record who released it and when. | `402-19` |
| `donor_updates`, `donor_update_figures`, `donor_update_figure_sources` | Design tables: the schema can link every figure in a donor update to the field entries behind it. No app code uses them yet. The app stores donor update drafts in `donor_update_drafts` (migration `021`) and keeps the sources in its `source_snapshot` column | `402-20` |
| Views: `review_queue`, `business_progress`, `application_score_totals`, `public_businesses`, `public_partners`, `public_leadership`, `public_documents`, `public_content` | Values worked out when read, never stored | `402-08` |
| Role `srca_readonly` (NOLOGIN) | Can SELECT the 9 public views only | `402-22` |

**Left out on purpose:**
- **A UUID primary key on `field_entries`.** `client_submission_id` (a UUID, UNIQUE) already stops duplicate uploads, and changing the key would break the app.
- **Requiring hours and revenue on business entries.** The field API only requires employee count, so this rule would reject real submissions.

### Step 5: test before production

1. **A copy of the live database:** applied the migration twice (the second run changes nothing), then 8 behaviour tests passed:
   - snapshots are saved;
   - history can't be edited;
   - deleting an entry still works;
   - the score cap works;
   - the milestone rule works;
   - `srca_app` can use the new tables (through default privileges);
   - `srca_readonly` can read the public views only.

   The copy was then dropped.
2. **With the team's open migrations `016`–`019`** (consent coverage, CMS history, business profiles, stories), on local PostgreSQL 16, in both possible orders: all 20 files applied with no errors.
3. **The repo's `npm test`**, against a local test database: 145 of 148 pass. The 3 failures check that hook files are executable, which Windows checkouts can't record. They're unrelated.

### Step 6: apply to production

- Applied the same way `migrate.js` does: under its advisory lock, in one transaction, and recorded in `schema_migrations` with its sha256 checksum.
- **Afterwards:** 50 tables, 13 views, and 7 starting snapshots (one per existing entry). srca.life returned HTTP 200 and the environment stayed Green.
- **Important:**
  - the file in PR #87 must stay **byte-identical**, or the predeploy preflight will report it as changed;
  - it was applied before review, so Parker needs to confirm keeping it.

## 3. Where the schema is not strict 3NF, and why that's safe

Use this for judge Q&A.

- **`field_entries.pillar_id`** repeats the project's pillar. It's kept because an entry may have no project. A composite FK `(project_id, pillar_id)` to `projects_businesses(id, pillar_id)` means the two can never disagree.
- **AI results on `inquiries`** (`ai_triage_json`, `ai_draft_reply`): there is one result per inquiry (1:1), so they still depend on the key.
- **Combined tables:**
  - `projects_businesses` holds projects and businesses;
  - `team_and_partners` holds leaders, board members and partners.

  A type column says which. Columns that don't apply to that type are NULL.
- **Old text columns** (`contacts.organization_name`, `contacts.country_state`, `projects_businesses.province_or_area`) stay next to the new FKs until the app reads the FKs.
- **History tables** (`field_entry_versions`, `cms_revisions`, `inquiry_note_revisions`) are copies of a row at a point in time. They're never updated, so storing the copy isn't a normalization problem.

## 4. Database roles (`402-22`)

| Role | Can do |
|---|---|
| `srca_admin` (RDS master) | Owns the schema. Runs migrations from outside the web server. Its password rotates automatically. |
| `srca_app` | Read and write data. INSERT-only on `audit_logs`. No DDL. Reads migration status only through `applied_migrations()`. |
| `srca_readonly` (new in 016) | NOLOGIN. SELECT on the 9 public views only. |

## 5. Still open

- [x] 016 kept: PR #87 merged into `main` on Dec 1 (MT), and production's ledger checksum for `016` matches the file (`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` §11).
- [x] Staff corrections of AI triage (`402-20`) are recorded: the app writes `TRIAGE_OVERRIDE` and `AI_TRIAGE_OVERRIDE` rows to `audit_logs` (`app/src/routes/admin/index.js`, `app/src/routes/admin/triageSpam.js`). No new table was needed. See [`QA_NOTES.md`](QA_NOTES.md) §1.
- [ ] After `017_cms_sections_history` merges, `public_content` should also filter `NOT is_archived`. Do that in a new migration; don't edit 016.
- [ ] Add `*.sql text eol=lf` to `.gitattributes`, so Windows checkouts can't change migration checksums.
- [x] `SCHEMA_DELTA.md` has a `016_hybrid_design_additions` row (PR #78).
- [ ] The app doesn't use the new tables and views yet (admin screens for rubric scoring, donor updates and the review-queue view).
- [ ] Drop the scratch database `srca_design` when it's no longer needed for evidence.

## 6. Files kept outside the repo (Spencer's laptop)

- The 44-table design scripts and smoke test.
- `016_test.sql` and `016_rollback.sql`.
- The live-vs-design comparison.
- ~~A hybrid version of Spencer's workbook~~ Now in the repo: [`IS402_Team4-07_Normalization_Hybrid.xlsx`](IS402_Team4-07_Normalization_Hybrid.xlsx). Parker's thread refreshed tabs 6, 7 and 9 on Dec 2 from a database built from migrations `001`–`022` (58 tables). Spencer's original (as of `016`) is unchanged on his laptop. Use it as change notes only; the baseline stays the graded workbook.
- The AWS change log with every step.

Ask Spencer if you need any of these committed.
