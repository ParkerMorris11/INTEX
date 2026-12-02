# IS 402 Schema Evolution & Delta Log (`402-10`)

**Baseline rule (`402-10`):** The IS 402 grading baseline (`IS402_Team4-07_Normalization.xlsx`, `SRCA_ERD.dbml`, and `srca_init.sql`) is intentionally frozen at **migrations `001`–`011`** (`33` domain tables). Application features added after the baseline are tracked here rather than redrawing the assignment ERD or workbook.

---

## 1. Merged Application Migrations (`012`–`015` on `main`)

| Migration | PR | Summary of Schema Change |
| --- | --- | --- |
| `012_migration_status_fn.sql` | Merged | Adds `applied_migrations()` `SECURITY DEFINER` function so `srca_app` preflight checks pending/drifted migrations without direct `SELECT` on `schema_migrations`. |
| `013_crm_contacts_notes.sql` | Merged (#20) | Adds `inquiry_contacts` (many-to-many additional contacts per inquiry) and `inquiry_note_revisions` (immutable note-edit history) + note metadata columns. |
| `014_email_outbox.sql` | Merged (#23) | Adds `email_outbox` (durable receipt & owner-alert queue with lease/retry state) and `inquiries.owner_assignment_version`. |
| `015_crm_followups.sql` | Merged (#25) | Adds `crm_followups` and `inquiry_followup_requests` (idempotency ledger for staff follow-up tasks). |

---

## 2. Proposed Unmerged Migrations (`016`–`019` in Open Admin PR Stack)

| Migration | Open Draft PR | Summary of Proposed Change |
| --- | --- | --- |
| `016_consent_coverage.sql` | Draft #27 (`feat/admin-consent-coverage`) | Adds `consent_items`, `consent_item_subjects`, `consent_item_revisions`, event keys, and `consent_website_ready()`. |
| `017_cms_sections_history.sql` | Draft #55 (`feat/admin-cms-sections`) | Adds optimistic `version_number`, draft ordering/visibility, `archived_at`, and full revision snapshots for `cms_sections`. |
| `018_business_profiles_draft_publish.sql` | Draft #56 (`feat/admin-cms-businesses`) | Adds draft/published snapshot separation on `projects_businesses` and `project_business_revisions`. |
| `019_stories_and_result_corrections.sql` | Draft #57 (`feat/admin-cms-stories-results`) | Adds `story_editions`, `story_revisions`, and `field_entry_corrections` (pending reapproval workflow). |

---

## 3. Reserved for Later Approved Changes (AI 1)
- *Reserved:* Any approved schema additions from AI 1 (e.g., AI draft-reply / donor-update metadata) will use the next free migration number (`020+`) and be appended here once merged.
