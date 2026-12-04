# Admin Table-Management & CRUD Coverage Inventory

**Scope:** IS 403 · `403-07`, `CL-B04`, `CL-B10`.

Every table in the `public` schema on `main` is listed below. `app/tests/crud-coverage.test.js` reads the live test database and fails if a table is missing from this page.

All staff changes go through fixed, allowlisted forms and parameterized SQL. **Raw SQL, free table names, open column editing, password hashes, TOTP secrets, session JSON and provider-state rewrites are never shown or editable.** Archive, unlink, revoke and deactivate are listed apart from a real `DELETE`.

Some tables were added for the IS 402 database design (migration 016). They have no admin screen yet. They are marked "IS 402 design table: no admin UI yet".

## Live Schema Table Inventory

| Table | Operations supported | Route / UI | Required permission | Test evidence | Notes / protected exception |
| --- | --- | --- | --- | --- | --- |
| `contacts` | Create, Read, Update (dedupe/canonical) | `/admin/crm`, `/admin/crm/:id/contacts` | `crm:view_general` (+ edit) | `crm-contacts.test.js`, `triage.test.js` | Shared contacts; unlinking a case never deletes the person or other cases. |
| `inquiries` | Create, Read, Update (status/owner/triage), Delete | `/admin/crm`, `/admin/crm/:id`, `/contact` | `crm:view_general` (+ edit; delete `crm:view_financials`) | `rbac.test.js`, `triage.test.js`, `crm-intake.test.js` | Financial `giving_range` masked unless `crm:view_financials`. Reply-draft columns from migration 020 live here. |
| `inquiry_contacts` | Create (link), Read, Update (relationship), Delete (unlink) | `/admin/crm/:id/contacts` | `crm:view_general` (+ edit) | `crm-contacts.test.js` | Optimistic version + link token; unlinking keeps `contacts`. |
| `inquiry_notes` | Create, Read, Update (body), Delete | `/admin/crm/:id`, `/admin/crm/:id/notes/:noteId/edit` | `crm:view_general` (+ edit; financial `crm:view_financials`) | `crm-contacts.test.js`, `rbac.test.js` | `is_financial` notes hidden without `crm:view_financials`. |
| `inquiry_note_revisions` | Create (on edit), Read | `/admin/crm/:id/notes/:noteId/edit` | `crm:view_general` (`crm:view_financials` for financial notes) | `crm-contacts.test.js` | Note-edit history; never edited. |
| `inquiry_pillars` | Create, Read, Update, Delete (with the inquiry) | `/api/inquiries`, `/admin/crm` | Public submit / `crm:view_general` | `triage.test.js`, `crm-intake.test.js` | Saved in the same transaction as the inquiry. |
| `inquiry_support_types` | Create, Read, Update, Delete (with the inquiry) | `/api/inquiries`, `/admin/crm` | Public submit / `crm:view_general` | `triage.test.js`, `crm-intake.test.js` | Saved in the same transaction as the inquiry. |
| `email_outbox` | Create (enqueue), Read (status), Retry | `/admin/crm/:id/email`, `/admin/crm/:id/email/:jobId/retry` | `crm:view_general` (+ edit for retry) | `email-outbox.test.js` | The worker owns sending; staff cannot edit provider results. |
| `crm_followups` | Create, Read, Update, Complete/Reopen/Cancel | `/admin/follow-ups`, `/admin/crm/:id/tasks` | `crm:view_general` (+ edit) | `follow-ups.test.js` | Tasks on financial inquiries hidden without `crm:view_financials`. |
| `pillars` | Read, Update (name, description, order) | `/admin/reference-data` | `roles:manage` | `crud-coverage.test.js` | `slug` is used by code and cannot be changed; no delete. |
| `support_types` | Create, Read, Update, Safe Delete | `/admin/reference-data` | `roles:manage` | `crud-coverage.test.js` | Delete refused (409) if an inquiry uses it. |
| `currency_rates` | Create/Update (dated rate + source), Read | `/admin/reference-data` | `roles:manage` | `crud-coverage.test.js` | Stored receipt amounts in `field_entries` never change. USD figures worked out from them (for example the business health view) use the newest rate. |
| `projects_businesses` | Create (draft), Read, Update (draft), Preview, Publish/Unpublish, Safe Delete | `/admin/businesses`, `/admin/businesses/:id/preview` | `cms:edit` (drafts), `cms:publish` (publish, unpublish, delete a public row) | `cms-businesses.test.js`, `business-draft-leak.test.js` | Migration 018. Base columns are the draft; public pages, the map and `public_businesses` read only `published_*`. Pillar change and delete refused (409) when field entries use the row. |
| `project_business_revisions` | Create (snapshot), Read (paged), Restore (new publish) | `/admin/businesses/:id/history` | `cms:edit` / `cms:publish` (restore) | `cms-businesses.test.js` | Migration 018. History is never edited. |
| `field_entries` | Create (field), Read, Update (resubmit), Approve/Return, Correction | `/field`, `/api/field/entries`, `/admin/review`, `/admin/corrections` | `field:submit_own` / `field:review_all` | `field-sync.test.js`, `stories-corrections.test.js` | Field UUID makes resubmits safe; optimistic `version_number` lock. Approved numbers change only through an approved correction. |
| `field_entry_corrections` | Create (propose), Read, Approve/Reject | `/admin/corrections`, `/admin/review/:entryId/corrections` | `field:review_all` or `cms:edit` (propose); `field:review_all` (approve/reject) | `stories-corrections.test.js` | Migration 019. The approved entry stays live until a reviewer approves the correction. |
| `field_notes` | Create/Update (field, by phone-made id), Read (own in the app; all in admin), Delete (own, soft) | `/field` Notes tab, `/api/field/notes`, `/admin/field-notes` | `field:submit_own` (write); `field:review_all` (admin read-only page) | `field-notes.test.js`, `admin-field-notes.test.js` | Plain-text notes. Not in any public view. A delete blanks the text and keeps a tombstone so a late retry cannot restore it. Viewing the admin page is audit-logged without the text (migration 024). |
| `field_entry_versions` | Create (database trigger), Read | None (trigger on `field_entries`) | N/A | `crud-coverage.test.js` (listed) | Append-only snapshot of each entry change (migration 016). IS 402 design table: no admin UI yet. |
| `field_entry_conflicts` | Create (on 409), Read (both versions), Resolve | `/admin/conflicts`, `/admin/review/:id/conflicts/keep-server` | `field:review_all` | `field-sync.test.js`, `crud-coverage.test.js` | Conflict evidence is kept; no free-form rewrite. |
| `field_entry_photos` | Create (upload), Read (private), Publish/Unpublish | `/api/field`, `/admin/review` | `field:submit_own` / `field:review_all` + publish | `consent.test.js` | Receipts stay private; public bytes only through `publishable_media`. |
| `media_assets` | Create (upload), Read (private or public-gated), Unpublish | `/api/field`, `/admin/review`, `/api/public/media/:id` | `field:submit_own` / `field:review_all` / `consent:manage` | `consent.test.js` | No public-byte bypass; a withdrawn consent returns 404 at once. |
| `consent_records` | Create (field or staff-recorded event), Read (private), Withdraw | `/admin/consent`, `/admin/consent/:id/withdraw`, `/admin/consent/coverage/:kind/:id/record`, `/admin/consent/records/:id` | `consent:manage` | `consent.test.js`, `consent-coverage.test.js` | Corrections are new records; a withdrawn record cannot come back. |
| `consent_items` | Create, Read, Verify coverage (version lock) | `/admin/consent/coverage`, `/admin/consent/coverage/:kind/:id/verify` | `consent:manage` | `consent-coverage.test.js`, `consent-grandfather.test.js` | Migration 022. Photos and stories with no row here keep the older consent rule (grandfathered). |
| `consent_item_subjects` | Create (link person to item), Read | `/admin/consent/coverage/:kind/:id` | `consent:manage` | `consent-coverage.test.js` | Migration 022. One row per covered person. |
| `consent_item_revisions` | Create (snapshot), Read | `/admin/consent/coverage/:kind/:id` | `consent:manage` | `consent-coverage.test.js` | Migration 022. History is never edited. |
| `cms_sections` | Create (supported slots), Read, Preview, Update (draft), Move, Publish/Unpublish, Archive | `/admin/site`, `/admin/site/:key/preview`, `/admin/site/:key/draft`, `/admin/site/:key/publish` | `cms:edit` / `cms:publish` | `cms.test.js` | Migration 017. Only slots the templates use; optimistic version lock. |
| `cms_revisions` | Create (snapshot), Read (paged), Restore (new publish) | `/admin/site/:key/history`, `/admin/site/:key/rollback/:revisionId` | `cms:edit` / `cms:publish` (restore) | `cms.test.js` | History is never edited; a restore re-checks media consent. |
| `story_editions` | Create/Update (draft), Read, Preview, Publish/Unpublish | `/admin/stories`, `/admin/stories/:entryId/preview` | `cms:edit` / `cms:publish` | `stories-corrections.test.js` | Migration 019. Built on an approved story entry; the public page needs approval and verified consent coverage. |
| `story_revisions` | Create (snapshot), Read (paged), Restore | `/admin/stories/:entryId/history` | `cms:edit` / `cms:publish` (restore) | `stories-corrections.test.js` | Migration 019. History is never edited; a restore re-checks approval and consent. |
| `team_and_partners` | Create, Read, Update, Toggle Public, Delete | `/admin/team` | `cms:edit` / `cms:publish` | `crud-coverage.test.js` | Public `/about` shows only `is_public = TRUE`; website must be http(s). |
| `accountability_documents` | Create, Read, Update, Toggle Public, Delete | `/admin/documents` | `cms:edit` / `cms:publish` | `crud-coverage.test.js` | Making public or deleting a public document needs `cms:publish`. |
| `email_templates` | Read, Update (subject/body) | `/admin/email-templates` | `roles:manage` | `crud-coverage.test.js` | Template keys are fixed; only wording changes. |
| `triage_rules` | Create, Read, Update/Deactivate | `/admin/settings/triage` | `roles:manage` | `triage.test.js` | Rule-based routing used when AI is off. |
| `ai_settings` | Read, Update (enable/model/budget) | `/admin/settings/ai` | Master Admin only | `ai-payload.test.js` | AI off by default. |
| `ai_call_logs` | App-owned Create, Redacted Read | `/admin/governance` | `roles:manage` | `ai-payload.test.js`, `crud-coverage.test.js` | Protected history: no staff edit or delete. |
| `donor_update_drafts` | Create (generate), Read, Update (introduction), Approve | `/admin/donor-updates`, `/admin/donor-updates/:id` | `field:review_all` + `crm:view_financials` | `donor-update-routes.test.js` | Migration 021. Local template only; nothing is sent automatically. |
| `demo_gifts` | Create (automatic, on a paid Stripe test gift), Read | `/give/thanks` (saves), `/admin/gifts` (list) | `crm:view_financials` | `give-demo.test.js` | Migration 023. Test-mode demo only: the table refuses live-mode rows. No edit or delete UI; rows are demo records. |
| `university_challenges` | Create, Read, Update, Safe Delete | `/admin/university` | `crm:view_general` (+ edit) | `crud-coverage.test.js` | Delete refused (409) when it has applications. |
| `university_applications` | Read, Update (status, reviewer notes) | `/admin/university` | `crm:view_general` (+ edit) | `crud-coverage.test.js` | Application status workflow. |
| `users` | Create, Read, Update (roles, active, password/MFA reset) | `/admin/users` | `roles:manage` | `rbac.test.js`, `password.test.js` | Deactivate (`is_active`) instead of delete, so history keeps its author; hashes never shown. |
| `roles` | Create/Clone, Read | `/admin/roles` | `roles:manage` | `rbac.test.js` | System roles protected; no privilege escalation. |
| `permissions` | Read | `/admin/roles` | `roles:manage` | `rbac.test.js` | Protected: fixed keys defined in code. |
| `role_permissions` | Create (with role create/clone), Read | `/admin/roles` | `roles:manage` | `rbac.test.js` | Cannot grant more than the admin holds. |
| `user_roles` | Create/Delete (assign/unassign), Read | `/admin/users` | `roles:manage` | `rbac.test.js` | Keeps the last admin; blocks self and Master escalation. |
| `user_sessions` | Read (metadata), Revoke (sign user out) | `/admin/users` | `roles:manage` | `rbac.test.js` | Protected: session JSON and tokens never shown. |
| `session` | App-owned Create, Count Read, Purge Expired | `/admin/governance` | `roles:manage` | `password-revocation.test.js`, `crud-coverage.test.js` | Protected: `connect-pg-simple` store; cookies never shown. |
| `trusted_devices` | App-owned Create, Read (metadata), Revoke | `/admin/governance` | `roles:manage` | `auth-mfa.test.js`, `crud-coverage.test.js` | Protected: device tokens never shown. |
| `audit_logs` | App-owned Append, Paged Read, Filter by action | `/admin/governance` | `roles:manage` | `rbac.test.js`, `crud-coverage.test.js` | Protected history: `bootstrap.js` revokes `UPDATE`, `DELETE` and `TRUNCATE` on it from `srca_app`. |
| `schema_migrations` | Owned by the migration tool (`migrate.js`) | None (`applied_migrations()` preflight) | Migrator only | `bootstrap.test.js` | Protected: `bootstrap.js` revokes all privileges on it from `srca_app`. |
| `srca_ops.bootstrap_state` | Owned by the bootstrap tool (`bootstrap.js`) | None | Migrator only | `bootstrap.test.js` | Protected: the `srca_ops` schema is closed to `srca_app`. |
| `countries` | Read (rows added by migration 016) | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `organizations` | Read (rows added by migration 016) | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `locations` | Read (rows added by migration 016) | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `application_members` | None yet | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `rubric_criteria` | None yet | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `application_scores` | None yet | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `funding_milestones` | None yet | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `progress_reports` | None yet | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `donor_updates` | None yet | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. Not the same as `donor_update_drafts`. |
| `donor_update_figures` | None yet | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
| `donor_update_figure_sources` | None yet | None | N/A | `crud-coverage.test.js` (listed) | IS 402 design table: no admin UI yet. |
