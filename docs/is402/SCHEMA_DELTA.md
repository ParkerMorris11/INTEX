# IS 402 Schema Evolution & Delta Log (`402-10`)

**Baseline rule (`402-10`):** The IS 402 grading baseline (`IS402_Team4-07_Normalization.xlsx`, `SRCA_ERD.dbml`, and `srca_init.sql`) is intentionally frozen at **migrations `001`–`011`** (`33` domain tables). Application features added after the baseline are tracked here rather than redrawing the assignment ERD or workbook.

---

## 1. Merged Application Migrations (`012`–`022` on `main`)

| Migration | PR | Summary of Schema Change |
| --- | --- | --- |
| `012_migration_status_fn.sql` | Merged | Adds `applied_migrations()` `SECURITY DEFINER` function so `srca_app` preflight checks pending/drifted migrations without direct `SELECT` on `schema_migrations`. |
| `013_crm_contacts_notes.sql` | Merged (#20) | Adds `inquiry_contacts` (many-to-many additional contacts per inquiry) and `inquiry_note_revisions` (immutable note-edit history) + note metadata columns. |
| `014_email_outbox.sql` | Merged (#23) | Adds `email_outbox` (durable receipt & owner-alert queue with lease/retry state) and `inquiries.owner_assignment_version`. |
| `015_crm_followups.sql` | Merged (#25) | Adds `crm_followups` (private staff follow-up tasks). Its `request_token` (unique) and `request_fingerprint` columns make a repeated request safe. There is no separate follow-up request table. |
| `016_hybrid_design_additions.sql` | Merged (#87, Spencer; live in production) | Adds `field_entry_versions` (append-only snapshot of each field entry save, with triggers), `countries`, `organizations`, `locations`, `application_members`, `rubric_criteria`, `application_scores`, `funding_milestones`, `progress_reports`, `donor_updates`, `donor_update_figures`, `donor_update_figure_sources` (design tables: no app code reads or writes them yet, see the note below this table). Adds `contacts.organization_id`, `contacts.country_code`, `projects_businesses.location_id` and `projects_businesses.self_sustaining_target_usd`. Adds views `review_queue`, `business_progress`, `application_score_totals`, `public_businesses`, `public_partners`, `public_leadership`, `public_documents`, `public_content`, and the `srca_readonly` role (NOLOGIN) with read access to public views only. |
| `017_cms_sections_history.sql` | Merged (#114 admin stack) | Adds `cms_sections.version_number`, `is_archived`, `draft_display_order` and `draft_is_visible`, and `cms_revisions.section_version`, so a page section keeps a draft and a full version history. |
| `018_business_profiles_draft_publish.sql` | Merged (#114 admin stack) | Adds separate draft and published copies of the public profile fields on `projects_businesses` (18 columns) and the history table `project_business_revisions`. |
| `019_stories_and_result_corrections.sql` | Merged (#114 admin stack) | Adds `story_editions`, `story_revisions` and `field_entry_corrections` (a correction to an approved result is proposed, reviewed and kept). |
| `020_reply_draft_versions.sql` | Merged (#69-#71 AI stack) | Adds `inquiries.ai_draft_version`, `ai_draft_approved_version`, `ai_draft_approved_by`, `ai_draft_approved_at` and `ai_draft_financial`. Moves any `approved_sent` draft back to `pending_review`. Approval is for manual use and is not proof of delivery. |
| `021_donor_update_drafts.sql` | Merged (#69-#71 AI stack) | Adds `donor_update_drafts` (period, optional pillar, introduction, source snapshot and hash, version, approval fields and approved snapshot). Staff-only records. |
| `022_consent_coverage.sql` | Merged (#114 admin stack) | Adds `consent_items`, `consent_item_subjects` and `consent_item_revisions` (consent coverage per photo or entry), and five columns on `consent_records` (when and how consent was given, guardian permission, repeat-save key). |
| `023_demo_gifts.sql` | Open PR (giving demo) | Adds `demo_gifts`: Stripe test-mode gifts from the `/give` demo (session id, amount, monthly flag, fund label). A check refuses live-mode rows. No card, name or email. |

**Donor update tables in `016` (checked on `main`, Dec 1):** `donor_updates`, `donor_update_figures` and `donor_update_figure_sources` are design tables. No route, service, view or test uses them. The app saves donor update drafts in `donor_update_drafts` (migration `021`) and keeps the sources behind each figure inside its `source_snapshot` JSON column (`app/src/routes/admin/donorUpdates.js`). So per-figure links to field entries exist in the schema but are not populated by the app.

**In production (srca.life):** all 22 migrations, `001`–`022`. `016` was applied around 6:09 PM MT Dec 1; `020` and `021` at 11:47 PM MT Dec 1; `017`, `018`, `019` and `022` on Dec 2 with the deploy of commit `b344ab7`, live at 12:25 PM MT. The ledger checksums match the files on `main`. Record: `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` §11 and §12.

**Live schema size** (all 22 migrations on an empty local PostgreSQL 16 database, Dec 2 afternoon): **58 tables, 13 views, 120 foreign keys**, against the baseline's 34 tables (33 + the ledger) and 5 views. The 18-migration re-check (51 tables) is in [`SQL_VERIFICATION.md`](SQL_VERIFICATION.md) §7.

**Column-level record of the live schema:** [`IS402_Team4-07_Normalization_Hybrid.xlsx`](IS402_Team4-07_Normalization_Hybrid.xlsx). It is Spencer's hybrid workbook with tabs 6, 7 and 9 refreshed from that 22-migration database (58 tables, 594 columns, 120 relationships; everything added after `016` is labelled with its migration). It is supporting evidence for this log. The graded workbook is still the 5-tab baseline.

---

## 2. Not on `main` (open pull requests)

None as of Dec 2, 4 PM MT. Migrations `017`, `018`, `019` and `022` merged with the admin stack (PR #114) and are in production.
