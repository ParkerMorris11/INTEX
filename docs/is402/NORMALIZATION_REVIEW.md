# IS 402 Normalization Workbook Review (`402-02`, `402-03`)

**Reviewed file:** `docs/is402/IS402_Team4-07_Normalization.xlsx` (preserved unmodified; Spencer's review pending)  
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

**What to do:** the workbook is Spencer's file and is not edited here. Draft PR #104 has a proposed corrected copy for Spencer to accept or decline. Until then, if asked in Q&A: the ERD and `srca_init.sql` are the exact schema; the workbook shows the normalization steps, and some of its column names were simplified.

## 3. Pending Human Action
- **Spencer:** Review each 2NF → 3NF split in `IS402_Team4-07_Normalization.xlsx` for Friday Q&A defense and confirm portal upload status.
- **Spencer:** decide on draft PR #104 (proposed workbook corrections for §2a) before uploading the workbook.
