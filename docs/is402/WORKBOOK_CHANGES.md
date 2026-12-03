# Changes made to the normalization workbook on Dec 2, 2026 (`402-02`, `402-03`)

**Workbook (corrected):** `docs/is402/IS402_Team4-07_Normalization.xlsx`
**Original:** the version before these changes is in git history (commit `76e5891`, Nov 30). To get it back: `git show 76e5891:docs/is402/IS402_Team4-07_Normalization.xlsx > old.xlsx`.
**Status:** adopted on Dec 2, 2026 on Parker's decision, so the hand-in is not blocked. It was drafted as a proposal for Spencer (draft PR #104, now closed). Spencer can still change or revert any of it.

**Check run before adopting:** every column name on the `Surrogate Keys` tab was compared by script with a database built from `srca_init.sql`. Before: 47 names that are not in the schema and 139 real columns not listed. After: 0 and 0, across all 33 tables.

All five tabs, their order, column widths, fonts, fills and freeze panes are kept. The schema baseline is `docs/is402/srca_init.sql` (migrations 001-011, frozen by `402-10`). Nothing was taken from later migrations.

Source of the findings: the Dec 1 review (see `docs/is402/NORMALIZATION_REVIEW.md`, section 4). Each finding below was checked against the original cells first, and all of them were confirmed.

## Key formatting (all tabs, `402-02`, `402-03`)

The rubric (`docs/rubric/R2_is402.md`, rows `402-02` and `402-03`) does not name a key-marking style, so this copy uses a common one and explains it on each tab.

| Marker | Meaning |
|---|---|
| bold + underline | primary key (PK) attribute |
| italic | foreign key (FK) attribute |
| bold + underline + italic | PK column that is also an FK |

- Row 3 is new on every tab (merged across the table). It holds the legend. On `UNF` it says no keys exist yet.
- Marking is applied in the key column (PKs) and the attribute column (FKs) on `1NF`, `2NF` and `3NF`. On `Surrogate Keys` it is applied in the Primary Key column and the Columns column.
- Which columns count as FKs on `1NF` and `2NF` is a reading of each row (for example `owner_email`, `recorded_by_email`, `client_submission_id` on child tables). Spencer should check these.

## UNF

| Cell | Change | Reason |
|---|---|---|
| A3 | New legend row (merged A3:C3) | Legend. States there are no keys at UNF. |

No other change.

## 1NF

| Cell | Change | Reason |
|---|---|---|
| A3 | New legend row (merged A3:D3), plus a note that column names on this tab are working names | Legend. Early tabs use working names; real names are on `3NF` and `Surrogate Keys`. |
| B5:B28 | PK attributes bold + underline (FK parts of a key also italic) | Key marking. Text unchanged. |
| C5:C28 | FK attributes italic | Key marking. Text unchanged. |

No table, column or note text was changed on this tab.

## 2NF

| Cell | Change | Reason |
|---|---|---|
| A2 | Now lists `contacts` among the extracted tables | Contacts are extracted at 2NF now. |
| A3 | New legend row (merged A3:D3) plus working-name note | Legend. |
| Row 9 (new) `contacts (NEW)` | New row. Key `email`. Attributes `full_name, phone, organization_name, organization_role, country_state, newsletter_opt_in` | In `inquiries` the key is `submitted_at + contact_email`. The contact columns depend on `contact_email` alone, which is only part of the key. That is a partial dependency, so it belongs at 2NF, not 3NF. |
| Row 14 `inquiries` (was row 13), C and D | Contact columns removed from C; `contact_email (FK -> contacts)` added; D rewritten | The old D said "No partial deps on composite PK" and deferred the contact split to 3NF. That was wrong. |
| Rows 17-18 `consent_records` (was inside row 16, "All other 1NF tables") | Pulled out of the catch-all row and split into two rows: photo consents (key `photo_uuid + person_name + consented_at`) and entry consents with no photo (key `client_submission_id + person_name + consented_at`) | The old row claimed zero partial dependencies. `client_submission_id` depends on `photo_uuid` alone (part of the key). It is removed from the photo-consent row because `field_entry_photos` already gives it. A consent about an entry with no photo cannot use `photo_uuid` in its key, so it gets its own keyed row. |
| Row 19 "All other 1NF tables", C | `consent_records` removed from the list | It now has its own rows. |
| Rows 5-8, 10-13, 15-16 | Text unchanged (rows below row 8 moved down by the new rows). Key marking added | Formatting only. |

## 3NF

| Cell | Change | Reason |
|---|---|---|
| A2 | Reworded: contacts already split at 2NF; 33 tables, one row each, same order as `Surrogate Keys`; one documented exception | Consistency with 2NF. Removes the "27-table" wording. |
| A3 | New legend row (merged A3:D3, taller). Contains the sentence: country_state is the contact's own location, not the organization's, so there is no organization -> country dependency. Also says column names are the real names from `srca_init.sql` | Rubric trap `organization -> country`. |
| Rows 5-37 | One row per table, 33 rows, in `Surrogate Keys` order. Old rows 5-13 are rewritten with real column names. Old summary rows 14-16 ("RBAC & Audit (8 tables)", "CMS (4 tables)", "CRM/AI/Univ (9 tables)") are removed | Those three rows folded 23 tables together. The one headed "9 tables" listed 11 names, and D16 said "27-table model". The real count is 33. `srca_init.sql` has 34 `CREATE TABLE` statements; one is the `schema_migrations` ledger, which is not part of the model, and `session` is counted. |
| Row 17 `field_entries`, C and D | The old "Controlled 3NF note" is replaced by a clearly labelled DOCUMENTED EXCEPTION. In the baseline, `field_entries` stores `project_id` and `pillar_id`, so project -> pillar is a real transitive dependency when a project is set. It is kept on purpose: a general entry with no project still needs a pillar, and the composite FK `field_entries_project_pillar_fk (project_id, pillar_id) -> projects_businesses (id, pillar_id)` stops the two values disagreeing. Reviewer columns now match the baseline (`approved_*`, `returned_*`) | Checked against `srca_init.sql`: the dependency is real, not loose wording. The rubric names `project -> pillar` as something the grader looks for, so it is labelled plainly instead of called "controlled". Spencer may prefer dropping the pillar when a project is set; that would change the frozen schema and is not proposed. |
| Row 21 `consent_records`, B, C, D | Key rewritten as `person_name + consented_at + subject`. `photo_uuid` and `client_submission_id` are FKs, not listed twice. D explains the baseline stores two nullable FK columns plus an id | The old row put `photo_uuid` in the primary key while C called it a nullable FK. A key column cannot be NULL. |
| Row 26 `contacts` (was row 5) | Marked "from 2NF" (no longer NEW). Note repeats the country_state point | It is extracted at 2NF now. |
| Rows 27, 29, 30, 31 (`inquiries`, `inquiry_pillars`, `inquiry_support_types`, `inquiry_notes`) | Key written as `submitted_at + contact_email (+ ...)`, with a note that `submitted_at` is stored as `created_at` | Keeps the key names used on earlier tabs. |
| `cms_sections` key | `page_slug + section_key` (old: `section_key`) | In the baseline, `section_key` is only unique together with `page_slug` (`cms_sections_page_key`). |
| `cms_revisions`, `team_and_partners`, `accountability_documents`, `field_entry_conflicts`, `triage_rules`, `ai_settings`, `ai_call_logs`, `university_challenges`, `university_applications`, `user_sessions`, `trusted_devices` keys | Rewritten from the baseline columns (for example `entity_type + name`, `doc_category + title + reporting_period`) | The old keys used names that are not in the baseline (`entry_kind`, `version_no`, `challenge_slug`, `setting_scope`). |
| `media_assets` | Note says `s3_key` is NULL for database-stored files, so there is no reliable natural key and later tables point to `media_id` | Baseline: `media_assets_one_storage` allows `s3_key` NULL. |
| `audit_logs`, `ai_call_logs` | Marked "working key, not guaranteed unique; step 5 adds an id" | The old composite keys can repeat. |
| `university_challenges` | Natural key is `title`, flagged as an assumption | The baseline has no slug column and no other natural key. The cell states this as an assumption. Spencer to confirm. |
| Row 38 (verification) | Says "ONE documented exception (field_entries)" and names 33 tables | The old row said zero exceptions. |

## Surrogate Keys

| Cell | Change | Reason |
|---|---|---|
| A1 | Title now says the column names match the frozen baseline, migrations 001-011 (was "Matches Migrations 001-008 1-to-1") | The ERD and DBML say 001-011. |
| A3 | New legend row (merged A3:E3) | Legend. |
| B5:B37 | PK attributes bold + underline. `ai_settings` PK type corrected from `INTEGER` to `SMALLINT` | Matches `srca_init.sql`. |
| D5:D37 | Column lists rebuilt from `srca_init.sql`, so every column of every table is listed (the old tab omitted many). FKs italic, UQ marked, table-level unique constraints listed | Names and completeness. |
| E5 `users` | `Auth & RBAC (001)` -> `Auth & RBAC (001/009/011)` | `totp_last_used_step` (009) and `credential_version`, `must_change_password`, `password_changed_at` (011) are in the baseline. |
| E27 `inquiries` | `Lite CRM (005/006)` -> `Lite CRM (005/006/010)` | Migration 010 changed the consent rule. |

### Column renames on the Surrogate Keys tab (47 names)

Every old name below is not a column in `srca_init.sql`. "removed" means the old tab listed a column that does not exist in the baseline, so it was dropped.

| Table | Old name | Real name |
|---|---|---|
| `users` | `failed_login_attempts` | `failed_login_count` |
| `roles` | `name` | `role_name` |
| `user_sessions` | `token_hash` | `sid` |
| `user_sessions` | `expires_at` | removed (no such column in the baseline) |
| `user_sessions` | `revoked_at` | `ended_at` |
| `trusted_devices` | `device_token_hash` | `token_hash` |
| `audit_logs` | `details_json` | `metadata_json` |
| `pillars` | `description` | `short_description` |
| `projects_businesses` | `title` | `name` |
| `field_entries` | `reviewed_by` | `approved_by (and returned_by)` |
| `field_entries` | `reviewed_at` | `approved_at (and returned_at)` |
| `field_entry_conflicts` | `base_version` | removed (no such column in the baseline) |
| `field_entry_conflicts` | `resolution_choice` | `resolution` |
| `field_entry_conflicts` | `detected_at` | `created_at` |
| `media_assets` | `uploaded_at` | `created_at` |
| `field_entry_photos` | `display_order` | removed (no such column in the baseline) |
| `consent_records` | `consented_at` | `recorded_at` |
| `cms_sections` | `title` | `draft_title (and published_title)` |
| `cms_sections` | `status` | removed (no such column in the baseline) |
| `cms_revisions` | `version_no` | removed (no such column in the baseline) |
| `cms_revisions` | `body_snapshot` | `snapshot_json` |
| `cms_revisions` | `edited_by` | `saved_by` |
| `cms_revisions` | `edited_at` | `created_at` |
| `team_and_partners` | `entry_kind` | `entity_type` |
| `team_and_partners` | `title_or_type` | `role_or_category` |
| `team_and_partners` | `bio` | `bio_or_description` |
| `accountability_documents` | `category` | `doc_category` |
| `accountability_documents` | `fiscal_year` | `reporting_period` |
| `accountability_documents` | `file_url` | `external_url (and media_id)` |
| `accountability_documents` | `published_at` | removed (no such column in the baseline) |
| `inquiries` | `first_responded_at` | `last_human_response_at` |
| `inquiries` | `ai_suggested_type` | removed (no such column in the baseline) |
| `inquiries` | `ai_suggested_pillar_id` | removed (no such column in the baseline) |
| `inquiries` | `ai_suggested_owner_id` | removed (no such column in the baseline) |
| `support_types` | `slug` | `support_key` |
| `email_templates` | `subject_template` | `subject` |
| `email_templates` | `body_template` | `body_text` |
| `ai_settings` | `bedrock_model_id` | `model_id` |
| `ai_settings` | `monthly_call_cap` | `monthly_call_limit` |
| `ai_call_logs` | `call_purpose` | `workflow_type` |
| `ai_call_logs` | `actor_user_id` | `triggered_by` |
| `ai_call_logs` | `fallback_used` | removed (no such column in the baseline) |
| `university_challenges` | `slug` | removed (no such column in the baseline) |
| `university_challenges` | `summary` | `problem_statement` |
| `university_applications` | `program_name` | removed (no such column in the baseline) |
| `university_applications` | `proposal_summary` | `proposal_text` |
| `university_applications` | `submitted_at` | `created_at` |

Columns the old tab left out are now listed (for example `mfa_enrolled_at`, `last_login_at`, `is_system_role`, `icon_key`, `caption`, `withdrawal_reason`, `partnership_fit`, `ai_triage_json`, `triage_timeout_ms`).

## Checks run on the proposed file

- Sheet names unchanged: `UNF`, `1NF`, `2NF`, `3NF`, `Surrogate Keys`.
- `3NF` has 33 table rows, equal to the 33 tables in `srca_init.sql` (excluding the `schema_migrations` ledger).
- All 33 table names on `Surrogate Keys` exist in `srca_init.sql`, and every column named in the Primary Key and Columns cells exists in that table (CREATE TABLE plus the baseline `ALTER TABLE ... ADD COLUMN` lines). Result: 0 mismatches.

## Not changed (left for Spencer)

- `UNF` attributes that first appear later (for example project/business profile columns, `first_responded_at`) are not added.
- `1NF` and `2NF` still use working column names (for example `crm_status`, `details_json`, `reviewed_by_email`). Only `3NF` and `Surrogate Keys` use real names.
- No `stories` entity: the baseline has no stories table (it arrives in a later migration, after the frozen baseline).
- Whether the file has been uploaded to the INTEX portal. After Spencer decides, the final file must be uploaded by Thu Dec 3, 11:59 PM MT.
