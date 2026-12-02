# IS 402 Normalization Workbook Review (`402-02`, `402-03`)

**Reviewed file:** `docs/is402/IS402_Team4-07_Normalization.xlsx` (preserved unmodified; Spencer's review pending)  
**Review method:** Direct XML/cell extraction of all 5 sheets (`UNF`, `1NF`, `2NF`, `3NF`, `Surrogate Keys`) on December 1, 2026.

---

## 1. Tab-by-Tab Verification Checklist

| Tab | Step | Natural Keys / Surrogate Rule | Verified Findings | Status |
| --- | --- | --- | --- | --- |
| `UNF` | 1 of 5 | No surrogate keys | Captures 5 source domains (`Inquiry Form`, `Field Entry Form`, `Staff, RBAC & Audit`, `CMS & Accountability`, `AI Triage & University Board`) with repeating groups in `{braces}` (e.g., `{pillars_of_interest}`, `{support_types}`, `{crm_notes}`, `{photos} -> {consents}`, `{sync_conflicts}`, `{roles} -> {permissions}`). | PASS |
| `1NF` | 2 of 5 | Natural keys only; zero `_id` surrogates | Splits all repeating groups and multi-selects into 24 atomic tables (`inquiry_pillars`, `inquiry_support_types`, `inquiry_notes`, `field_entry_photos`, `consent_records`, `field_entry_conflicts`, `user_roles`, `role_permissions`, `user_sessions`, `trusted_devices`, `cms_revisions`, `university_applications`, etc.) with natural/composite PKs. | PASS |
| `2NF` | 3 of 5 | Natural keys only; zero `_id` surrogates | Extracts 4 lookup/parent tables (`pillars`, `support_types`, `roles`, `permissions`) to eliminate partial dependencies on composite keys (`pillar_slug -> pillar_name`, `support_key -> support_label`, `role_name -> brief_alias`, `permission_key -> permission_description`). | PASS |
| `3NF` | 4 of 5 | Natural keys only; zero `_id` surrogates | Extracts 4 entity tables (`contacts`, `projects_businesses`, `currency_rates`, `media_assets`) to remove transitive dependencies (`contact_email -> contact profile`, `project_slug -> project profile`, `currency_code -> usd_per_unit`, `s3_key -> storage metadata`). Explicitly documents the controlled `field_entries(project_slug, pillar_slug)` composite FK for general vs. project entries. | PASS |
| `Surrogate Keys` | 5 of 5 | Dedicated surrogate-key step | Introduces `INTEGER IDENTITY` / `BIGINT IDENTITY` / `BIGSERIAL` surrogate PKs across 33 tables while preserving natural keys as `UNIQUE` (`email`, `slug`, `client_submission_id`, `photo_uuid`, `s3_key`) and keeping ISO 4217 `currency_code CHAR(3)` as a natural PK. | PASS (with 009–011 drift note below) |

---

## 2. Observed Drift vs. Post-008 Migrations (Preserved in `SCHEMA_DELTA.md`)
- Tab 5 (`Surrogate Keys`) is explicitly titled *"Matches Migrations 001–008 1-to-1"*.
- Three later baseline migrations (`009`–`011`) changed columns after Tab 5 was written:
  1. `009_totp_hardening.sql`: `users.totp_secret` widened to `TEXT` and added `users.totp_last_used_step`.
  2. `010_consent_no_default.sql`: drops the `DEFAULT` on `inquiries.consent_to_contact` and adds the check `inquiries_consent_required` (`consent_to_contact IS TRUE`). It does not touch `consent_records.permitted_uses`. That column keeps `DEFAULT 'internal_only'` (set in `008`), so Tab 5 row 21 is still accurate.
  3. `011_credential_version.sql`: added `users.credential_version`.
- Per Prof. Hilton's schema-evolution rule (`402-10`), the workbook is **not** redrawn for `009+` / `012+`; all post-baseline changes are tracked in [`SCHEMA_DELTA.md`](SCHEMA_DELTA.md).

## 3. Pending Human Action
- **Spencer:** Review each 2NF → 3NF split in `IS402_Team4-07_Normalization.xlsx` for Friday Q&A defense and confirm portal upload status.

## 4. Review of Dec 1: open findings

Added Dec 1, 2026. Sections 1 and 2 above mark every tab PASS. That is too generous. A second review found the items below. The original workbook has **not** been changed. A corrected copy, `IS402_Team4-07_Normalization_PROPOSED.xlsx`, sits beside it, and every change is listed cell by cell in [`WORKBOOK_PROPOSED_CHANGES.md`](WORKBOOK_PROPOSED_CHANGES.md). Spencer decides whether to adopt it.

| Tab | Finding | Status in the original file |
| --- | --- | --- |
| `2NF` | `inquiries` (key `submitted_at + contact_email`) says "no partial deps", but the contact columns depend on `contact_email` alone. `consent_records` has the same problem (`client_submission_id` depends on `photo_uuid` alone). | OPEN. Fixed in the proposed copy. |
| `3NF` | `consent_records` lists `photo_uuid` in the primary key but calls it a nullable foreign key. | OPEN. Fixed in the proposed copy. |
| `3NF` | `field_entries` keeps both project and pillar. In the frozen baseline this is real (`project_id` and `pillar_id` with a composite FK), not loose wording. The original calls it "controlled". | OPEN. Proposed copy labels it a documented exception, with the reason. |
| `3NF` | Says "27-table model"; a row headed "9 tables" lists 11; three summary rows fold 23 tables together. The real baseline count is 33. | OPEN. Proposed copy has one row per table. |
| `3NF` | Nothing says `country_state` is the contact's own location (rubric trap `organization -> country`). | OPEN. Sentence added in the proposed copy. |
| `Surrogate Keys` | Title says "Matches Migrations 001-008 1-to-1". Section 2 above blames the drift only on 009-011, but 47 column names differ from `srca_init.sql`, starting from migration 001 (for example `failed_login_attempts` vs `failed_login_count`). | OPEN. Proposed copy renames them and retitles to 001-011. |
| All tabs | No key is marked (no bold, underline or italic on keys). | OPEN. Proposed copy marks PK and FK and adds a legend. |
| `UNF` | Several attributes that appear later (project profile columns, `first_responded_at`) are not in the UNF. | OPEN. Not changed in the proposed copy. |

So the PASS statuses in section 1 hold for tab structure only. Read the `2NF`, `3NF` and `Surrogate Keys` tabs as open until Spencer adopts the corrections or answers them another way. The pending action in section 3 still stands: Spencer reviews, then uploads the final file to the portal before Thu Dec 3, 11:59 PM MT.

