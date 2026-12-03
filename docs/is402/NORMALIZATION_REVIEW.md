# IS 402 Normalization Workbook Review (`402-02`, `402-03`)

**Reviewed file:** `docs/is402/IS402_Team4-07_Normalization.xlsx` (corrected Dec 2, 2026: see §5 and [`WORKBOOK_CHANGES.md`](WORKBOOK_CHANGES.md); sections 1 to 2a describe the file as it was before)  
**Review method:** Direct XML/cell extraction of all 5 sheets (`UNF`, `1NF`, `2NF`, `3NF`, `Surrogate Keys`) on December 1, 2026.

---

## 1. Tab-by-Tab Verification Checklist

| Tab | Step | Natural Keys / Surrogate Rule | Verified Findings | Status |
| --- | --- | --- | --- | --- |
| `UNF` | 1 of 5 | No surrogate keys | Captures 5 source domains (`Inquiry Form`, `Field Entry Form`, `Staff, RBAC & Audit`, `CMS & Accountability`, `AI Triage & University Board`) with repeating groups in `{braces}` (e.g., `{pillars_of_interest}`, `{support_types}`, `{crm_notes}`, `{photos} -> {consents}`, `{sync_conflicts}`, `{roles} -> {permissions}`). | PASS |
| `1NF` | 2 of 5 | Natural keys only; zero `_id` surrogates | Splits all repeating groups and multi-selects into 24 atomic tables (`inquiry_pillars`, `inquiry_support_types`, `inquiry_notes`, `field_entry_photos`, `consent_records`, `field_entry_conflicts`, `user_roles`, `role_permissions`, `user_sessions`, `trusted_devices`, `cms_revisions`, `university_applications`, etc.) with natural/composite PKs. | PASS |
| `2NF` | 3 of 5 | Natural keys only; zero `_id` surrogates | Extracts 4 lookup/parent tables (`pillars`, `support_types`, `roles`, `permissions`) to eliminate partial dependencies on composite keys (`pillar_slug -> pillar_name`, `support_key -> support_label`, `role_name -> brief_alias`, `permission_key -> permission_description`). **But** row 13 (`inquiries`) says "No partial deps on composite PK" while its key is `submitted_at + contact_email` and `contact_name`, `phone`, `organization_name` and `country_state` depend on `contact_email` alone: that is a partial dependency, left until 3NF. | **NEEDS FIX** (see §2a) |
| `3NF` | 4 of 5 | Natural keys only; zero `_id` surrogates | Extracts 4 entity tables (`contacts`, `projects_businesses`, `currency_rates`, `media_assets`) to remove transitive dependencies (`contact_email -> contact profile`, `project_slug -> project profile`, `currency_code -> usd_per_unit`, `s3_key -> storage metadata`). Explicitly documents the controlled `field_entries(project_slug, pillar_slug)` composite FK for general vs. project entries. | PASS |
| `Surrogate Keys` | 5 of 5 | Dedicated surrogate-key step | Introduces `INTEGER IDENTITY` / `BIGINT IDENTITY` / `BIGSERIAL` surrogate PKs across 33 tables while preserving natural keys as `UNIQUE` (`email`, `slug`, `client_submission_id`, `photo_uuid`, `s3_key`) and keeping ISO 4217 `currency_code CHAR(3)` as a natural PK. | PASS for structure; **column names drift from `001` on** (see §2a) |

---

## 2. Observed Drift vs. Post-008 Migrations (Preserved in `SCHEMA_DELTA.md`)
- Tab 5 (`Surrogate Keys`) is explicitly titled *"Matches Migrations 001–008 1-to-1"*.
- Three later baseline migrations (`009`–`011`) changed columns after Tab 5 was written:
  1. `009_totp_hardening.sql`: `users.totp_secret` widened to `TEXT` and added `users.totp_last_used_step`.
  2. `010_consent_no_default.sql`: drops the `DEFAULT` on `inquiries.consent_to_contact` and adds the check `inquiries_consent_required` (`consent_to_contact IS TRUE`). It does not touch `consent_records.permitted_uses`. That column keeps `DEFAULT 'internal_only'` (set in `008`), so Tab 5 row 21 is still accurate.
  3. `011_credential_version.sql`: added `users.credential_version`.
- Per Prof. Hilton's schema-evolution rule (`402-10`), the workbook is **not** redrawn for `009+` / `012+`; all post-baseline changes are tracked in [`SCHEMA_DELTA.md`](SCHEMA_DELTA.md).

## 2a. Correction (Wed Dec 2, 2026): the drift is not only `009`–`011`
§2 above is incomplete. A read-only comparison of the `Surrogate Keys` tab with a database built from `srca_init.sql` found **about 47 column names in 23 of the 33 tables that do not exist in the frozen schema**, and most come from `001`–`008`, not `009`–`011`. Examples: `users.failed_login_attempts` (database: `failed_login_count`), `roles.name` (`role_name`), `projects_businesses.title` (`name`), `consent_records.consented_at` (`recorded_at`), `audit_logs.details_json` (`metadata_json`), `field_entries.reviewed_by/reviewed_at` (`approved_by/approved_at`), `inquiries.first_responded_at` (`last_human_response_at`). All 33 table names match. So the tab title "Matches Migrations 001–008 1-to-1" is not accurate.

The 2NF note on `inquiries` (row 13) is also wrong, as the table in §1 says.

**Resolved Dec 2:** the corrected copy from draft PR #104 was adopted as the workbook (§5).

## 3. Pending Human Action
- **Spencer:** Review each 2NF → 3NF split in `IS402_Team4-07_Normalization.xlsx` for Friday Q&A defense and confirm portal upload status.
- **Spencer:** look over the adopted corrections ([`WORKBOOK_CHANGES.md`](WORKBOOK_CHANGES.md)); change or revert anything you disagree with before the upload.

## 5. Corrections adopted (Wed Dec 2, 2026)

The corrected copy drafted in PR #104 is now `IS402_Team4-07_Normalization.xlsx`, on Parker's decision. The cell-by-cell list is in [`WORKBOOK_CHANGES.md`](WORKBOOK_CHANGES.md). The earlier file is in git history (commit `76e5891`).

| Tab | Finding | Now |
| --- | --- | --- |
| `2NF` | `inquiries` and `consent_records` were marked "no partial deps" but had them | Fixed: the partial dependencies are moved out at 2NF |
| `3NF` | `consent_records` listed a nullable FK inside the primary key | Fixed |
| `3NF` | `field_entries` keeps both project and pillar | Labelled a documented exception, with the composite FK that enforces it |
| `3NF` | "27-table model", summary rows folding 23 tables together | One row per table: 33 |
| `3NF` | Nothing said `country_state` is the contact's own location | Sentence added |
| `Surrogate Keys` | 47 column names not in `srca_init.sql`; 139 real columns not listed | Checked by script against a database built from `srca_init.sql`: 0 wrong names, 0 missing columns, 33 tables |
| All tabs | Keys not marked | PK bold + underline, FK italic, with a legend on each tab |
| `UNF` | Some later attributes (project profile columns, `first_responded_at`) are not in the UNF | **Still open.** Not changed |
