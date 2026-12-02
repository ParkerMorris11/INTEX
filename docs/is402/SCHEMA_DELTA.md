# IS 402 Schema Evolution & Delta Log (`402-10`)

**Baseline rule (`402-10`):** The IS 402 grading baseline (`IS402_Team4-07_Normalization.xlsx`, `SRCA_ERD.dbml`, and `srca_init.sql`) is intentionally frozen at **migrations `001`–`011`** (`33` domain tables). Application features added after the baseline are tracked here rather than redrawing the assignment ERD or workbook.

---

## 1. Merged Application Migrations (`012`–`016`, `020`, `021` on `main`)

| Migration | PR | Summary of Schema Change |
| --- | --- | --- |
| `012_migration_status_fn.sql` | Merged | Adds `applied_migrations()` `SECURITY DEFINER` function so `srca_app` preflight checks pending/drifted migrations without direct `SELECT` on `schema_migrations`. |
| `013_crm_contacts_notes.sql` | Merged (#20) | Adds `inquiry_contacts` (many-to-many additional contacts per inquiry) and `inquiry_note_revisions` (immutable note-edit history) + note metadata columns. |
| `014_email_outbox.sql` | Merged (#23) | Adds `email_outbox` (durable receipt & owner-alert queue with lease/retry state) and `inquiries.owner_assignment_version`. |
| `015_crm_followups.sql` | Merged (#25) | Adds `crm_followups` (private staff follow-up tasks). Its `request_token` (unique) and `request_fingerprint` columns make a repeated request safe. There is no separate follow-up request table. |
| `016_hybrid_design_additions.sql` | Merged (#87, Spencer; live in production) | Adds `field_entry_versions` (append-only snapshot of each field entry save, with triggers), `countries`, `organizations`, `locations`, `application_members`, `rubric_criteria`, `application_scores`, `funding_milestones`, `progress_reports`, `donor_updates`, `donor_update_figures`, `donor_update_figure_sources` (design tables: no app code reads or writes them yet, see the note below this table). Adds `contacts.organization_id`, `contacts.country_code`, `projects_businesses.location_id` and `projects_businesses.self_sustaining_target_usd`. Adds views `review_queue`, `business_progress`, `application_score_totals`, `public_businesses`, `public_partners`, `public_leadership`, `public_documents`, `public_content`, and the `srca_readonly` role (NOLOGIN) with read access to public views only. |
| `020_reply_draft_versions.sql` | Merged (#69-#71 AI stack) | Adds `inquiries.ai_draft_version`, `ai_draft_approved_version`, `ai_draft_approved_by`, `ai_draft_approved_at` and `ai_draft_financial`. Moves any `approved_sent` draft back to `pending_review`. Approval is for manual use and is not proof of delivery. |
| `021_donor_update_drafts.sql` | Merged (#69-#71 AI stack) | Adds `donor_update_drafts` (period, optional pillar, introduction, source snapshot and hash, version, approval fields and approved snapshot). Staff-only records. |

**Donor update tables in `016` (checked on `main`, Dec 1):** `donor_updates`, `donor_update_figures` and `donor_update_figure_sources` are design tables. No route, service, view or test uses them. The app saves donor update drafts in `donor_update_drafts` (migration `021`) and keeps the sources behind each figure inside its `source_snapshot` JSON column (`app/src/routes/admin/donorUpdates.js`). So per-figure links to field entries exist in the schema but are not populated by the app.

**In production (srca.life):** migrations `001`–`016`, `020` and `021` (18 files). `016` was applied around 6:09 PM MT Dec 1. `020` and `021` were applied at 11:47 PM MT Dec 1, and production has run commit `7baee16` since 11:57 PM MT Dec 1. The ledger checksums match the files on `main`. Record: `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` §11.

**Live schema size** (all 18 migrations on an empty database, Dec 2 re-check in [`SQL_VERIFICATION.md`](SQL_VERIFICATION.md) §7): **51 tables, 13 views**, against the baseline's 34 tables (33 + the ledger) and 5 views.

---

## 2. Not on `main` (open pull requests)

These are in open PRs only. Do not cite them as merged.

| Migration | Open PR | Summary of Proposed Change |
| --- | --- | --- |
| `017_cms_sections_history.sql` | #55 (`feat/admin-cms-sections`) | Adds optimistic `version_number`, draft ordering/visibility, `archived_at`, and full revision snapshots for `cms_sections`. |
| `018_business_profiles_draft_publish.sql` | #56 (`feat/admin-cms-businesses`) | Adds draft/published snapshot separation on `projects_businesses` and `project_business_revisions`. |
| `019_stories_and_result_corrections.sql` | #57 (`feat/admin-cms-stories-results`) | Adds `story_editions`, `story_revisions`, and `field_entry_corrections` (pending reapproval workflow). |

A consent migration (consent coverage, formerly numbered `016` in draft #27) is also in an open PR. The number `016` is now taken on `main` by `016_hybrid_design_additions.sql`, so that migration will get a new number when it is merged.

**Reserved numbers (Dec 2):** `017`, `018`, `019` and `022` are reserved for the admin stack that is still being integrated. None of them is on `main` or in production yet. Until one merges, do not cite it as part of the schema.
