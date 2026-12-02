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
| `projects_businesses` | Read | `/field` (project list), `/admin/review`, public `/businesses` | `field:submit_own` / `field:review_all` / public | `field-sync.test.js`, `public-content.test.js` | Rows come from the seed data. No admin edit screen on `main` yet. |
| `field_entries` | Create (field), Read, Update (resubmit), Approve/Return | `/field`, `/api/field/entries`, `/admin/review` | `field:submit_own` / `field:review_all` | `field-sync.test.js` | Field UUID makes resubmits safe; optimistic `version_number` lock. |
| `field_entry_versions` | Create (database trigger), Read | None (trigger on `field_entries`) | N/A | `crud-coverage.test.js` (listed) | Append-only snapshot of each entry change (migration 016). IS 402 design table: no admin UI yet. |
| `field_entry_conflicts` | Create (on 409), Read (both versions), Resolve | `/admin/conflicts`, `/admin/review/:id/conflicts/keep-server` | `field:review_all` | `field-sync.test.js`, `crud-coverage.test.js` | Conflict evidence is kept; no free-form rewrite. |
| `field_entry_photos` | Create (upload), Read (private), Publish/Unpublish | `/api/field`, `/admin/review` | `field:submit_own` / `field:review_all` + publish | `consent.test.js` | Receipts stay private; public bytes only through `publishable_media`. |
| `media_assets` | Create (upload), Read (private or public-gated), Unpublish | `/api/field`, `/admin/review`, `/api/public/media/:id` | `field:submit_own` / `field:review_all` / `consent:manage` | `consent.test.js` | No public-byte bypass; a withdrawn consent returns 404 at once. |
| `consent_records` | Create (field), Read (private), Withdraw | `/admin/consent`, `/admin/consent/:id/withdraw` | `consent:manage` | `consent.test.js` | Corrections are new records; a withdrawn record cannot come back. |
| `cms_sections` | Read, Update (draft), Publish | `/admin/site`, `/admin/site/:key/draft`, `/admin/site/:key/publish` | `cms:edit` / `cms:publish` | `cms.test.js` | Only slots the templates use exist (from the seed). |
| `cms_revisions` | Create (snapshot on publish), Read, Restore | `/admin/site`, `/admin/site/:key/rollback/:revisionId` | `cms:publish` | `cms.test.js` | Publish history; a restore is a new publish. |
| `team_and_partners` | Create, Read, Update, Toggle Public, Delete | `/admin/team` | `cms:edit` / `cms:publish` | `crud-coverage.test.js` | Public `/about` shows only `is_public = TRUE`; website must be http(s). |
| `accountability_documents` | Create, Read, Update, Toggle Public, Delete | `/admin/documents` | `cms:edit` / `cms:publish` | `crud-coverage.test.js` | Making public or deleting a public document needs `cms:publish`. |
| `email_templates` | Read, Update (subject/body) | `/admin/email-templates` | `roles:manage` | `crud-coverage.test.js` | Template keys are fixed; only wording changes. |
| `triage_rules` | Create, Read, Update/Deactivate | `/admin/settings/triage` | `roles:manage` | `triage.test.js` | Rule-based routing used when AI is off. |
| `ai_settings` | Read, Update (enable/model/budget) | `/admin/settings/ai` | Master Admin only | `ai-payload.test.js` | AI off by default. |
| `ai_call_logs` | App-owned Create, Redacted Read | `/admin/governance` | `roles:manage` | `ai-payload.test.js`, `crud-coverage.test.js` | Protected history: no staff edit or delete. |
| `donor_update_drafts` | Create (generate), Read, Update (introduction), Approve | `/admin/donor-updates`, `/admin/donor-updates/:id` | `field:review_all` + `crm:view_financials` | `donor-update-routes.test.js` | Migration 021. Local template only; nothing is sent automatically. |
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

## Not on `main` yet

The editors for businesses, stories, result corrections and per-item consent coverage are in James's held admin stack (#27, #55, #56, #57). Their tables and routes are not on `main`, so they are not listed here. Add their rows when those PRs land.
