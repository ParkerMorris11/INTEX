# Admin Table-Management & CRUD Coverage Inventory

**Scope:** IS 403 · `403-07`, `403-08`, `CL-C02`, `CL-C05`, `CL-C13`, `CL-C14`, `CL-C18`.

All staff operations use purpose-built, allowlisted forms and parameterized SQL. **Raw SQL, arbitrary table names, unrestricted column editing, password hashes, TOTP secrets, session JSON, and provider-state rewrites are intentionally never exposed.** Archive/unlink/revoke/deactivate operations are distinguished from literal `DELETE` below.

## Live Schema Table Inventory

| Table | Operations supported | Route / UI | Required permission | Test evidence | Notes / protected exception |
| --- | --- | --- | --- | --- | --- |
| `contacts` | Create, Read, Update (dedupe/canonical) | `/admin/crm`, `/admin/crm/:id/contacts` | `crm:view_general` (+ edit) | `crm-contacts.test.js`, `triage.test.js` | Shared canonical contacts; unlinking a case never deletes the person or unrelated cases. |
| `inquiries` | Create, Read, Update (status/owner/triage), Delete | `/admin/crm`, `/admin/crm/:id`, `/contact` | `crm:view_general` (+ edit; delete `crm:view_financials`) | `rbac.test.js`, `triage.test.js`, `crm-intake.test.js` | Financial `giving_range` masked unless `crm:view_financials`. |
| `inquiry_contacts` | Create (link), Read, Update (relationship), Delete (unlink) | `/admin/crm/:id/contacts` | `crm:view_general` (+ edit) | `crm-contacts.test.js` | Optimistic version + link token; unlinking preserves `contacts`. |
| `inquiry_notes` | Create, Read, Update (body), Delete | `/admin/crm/:id`, `/admin/crm/:id/notes/:noteId/edit` | `crm:view_general` (+ edit; financial `crm:view_financials`) | `crm-contacts.test.js`, `rbac.test.js` | `is_financial` notes redacted without `crm:view_financials`. |
| `inquiry_note_revisions` | Create (on edit), Read | `/admin/crm/:id/notes/:noteId/edit` | `crm:view_general` (`crm:view_financials` for financial notes) | `crm-contacts.test.js` | Immutable note-edit history. |
| `inquiry_pillars` | Create, Read, Update, Delete (via inquiry) | `/api/inquiries`, `/admin/crm` | Public submit / `crm:view_general` | `triage.test.js`, `crm-intake.test.js` | Transactional parent-form association. |
| `inquiry_support_types` | Create, Read, Update, Delete (via inquiry) | `/api/inquiries`, `/admin/crm` | Public submit / `crm:view_general` | `triage.test.js`, `crm-intake.test.js` | Transactional parent-form association. |
| `email_outbox` | Create (enqueue), Read (status), Retry | `/admin/crm/:id/email`, `/admin/crm/:id/email/:jobId/retry` | `crm:view_general` (+ edit for retry) | `email-outbox.test.js` | Worker-owned lease/send; no arbitrary provider acceptance edits. |
| `crm_followups` | Create, Read, Update, Complete/Reopen/Cancel | `/admin/follow-ups`, `/admin/crm/:id/tasks` | `crm:view_general` (+ edit) | `follow-ups.test.js` | Financial inquiry tasks hidden without `crm:view_financials`. |
| `inquiry_followup_requests` | Create, Read (idempotency ledger) | `/admin/crm/:id/tasks` | `crm:view_general` (+ edit) | `follow-ups.test.js` | Application-owned idempotency key ledger; no manual edit/delete. |
| `pillars` | Read, Update (name, description, order) | `/admin/reference-data` | `roles:manage` | `crud-coverage.test.js` | Code-dependent `slug` protected; no literal delete when referenced. |
| `support_types` | Create, Read, Update, Safe Delete | `/admin/reference-data` | `roles:manage` | `crud-coverage.test.js` | Refuses delete (409) if referenced by `inquiry_support_types`. |
| `currency_rates` | Create/Update (dated rate + source), Read | `/admin/reference-data` | `roles:manage` | `crud-coverage.test.js` | Preserves historic `field_entries` receipt amounts. |
| `projects_businesses` | Create (draft), Read, Update (draft), Publish/Unpublish, Safe Delete | `/admin/businesses` | `cms:edit` (drafts), `cms:publish` (publish/unpublish/public delete) | `cms-businesses.test.js` | Protects `pillar_id` and blocks delete (409) when referenced by `field_entries`. |
| `project_business_revisions` | Create (snapshot), Read, Restore (new event) | `/admin/businesses/:id/history` | `cms:edit` / `cms:publish` | `cms-businesses.test.js` | Immutable revision history. |
| `field_entries` | Create (field), Read, Update, Approve/Return, Correction | `/field`, `/admin/review`, `/admin/corrections` | `field:submit_own` / `field:review_all` | `field-sync.test.js`, `stories-corrections.test.js` | Field UUID idempotency; corrections require `field:review_all`. |
| `field_entry_corrections` | Create (propose), Read, Approve/Reject | `/admin/corrections` | `field:review_all` / `cms:edit` (propose); `field:review_all` (approve/reject) | `stories-corrections.test.js` | Keeps prior approved entry live until `field:review_all` approves. |
| `field_entry_conflicts` | Create (on 409), Read (both versions), Resolve | `/admin/conflicts`, `/admin/review/:id/conflicts/keep-server` | `field:review_all` | `field-sync.test.js`, `crud-coverage.test.js` | Preserves conflict evidence; no free-form rewriting. |
| `field_entry_photos` | Create (upload), Read (private), Publish/Unpublish | `/api/field`, `/admin/review` | `field:submit_own` / `field:review_all` + `cms:publish` | `consent.test.js`, `consent-coverage.test.js` | Receipts stay private; public bytes gated by `publishable_media`. |
| `media_assets` | Create (upload), Read (private/public-gated), Unpublish | `/api/field`, `/admin/review`, `/api/public/media/:id` | `field:submit_own` / `field:review_all` / `consent:manage` | `consent.test.js`, `consent-coverage.test.js` | No public-byte bypass; withdrawal immediately returns 404. |
| `consent_records` | Create (field/staff), Read (private), Withdraw | `/admin/consent`, `/admin/consent/coverage` | `consent:manage` | `consent.test.js`, `consent-coverage.test.js` | Corrections are new records; withdrawn records cannot reactivate. |
| `consent_items` | Create, Read, Verify coverage, Version lock | `/admin/consent/coverage` | `consent:manage` | `consent-coverage.test.js` | Per-item coverage attestation. |
| `consent_item_subjects` | Create (link subject), Read | `/admin/consent/coverage` | `consent:manage` | `consent-coverage.test.js` | Normalized per-person coverage links. |
| `consent_item_revisions` | Create (snapshot), Read | `/admin/consent/coverage` | `consent:manage` | `consent-coverage.test.js` | Immutable coverage audit trail. |
| `cms_sections` | Create (supported slots), Read, Preview, Update (draft), Publish/Unpublish, Archive | `/admin/site` | `cms:edit` / `cms:publish` | `cms.test.js` | Only template-consumed slots allowed; optimistic version lock. |
| `cms_revisions` | Create (snapshot), Read (paginated), Restore (new event) | `/admin/site/:key/history` | `cms:edit` / `cms:publish` | `cms.test.js` | Immutable history; restore revalidates media consent. |
| `story_editions` | Create/Update (draft), Read, Preview, Publish/Unpublish | `/admin/stories` | `cms:edit` / `cms:publish` | `stories-corrections.test.js` | Reuses `field_entries`; public render gated by approval + consent. |
| `story_revisions` | Create (snapshot), Read (paginated), Restore | `/admin/stories/:entryId/history` | `cms:edit` / `cms:publish` | `stories-corrections.test.js` | Immutable history; restore revalidates approval + consent. |
| `team_and_partners` | Create, Read, Update, Toggle Public, Delete | `/admin/team` | `cms:edit` / `cms:publish` | `crud-coverage.test.js` | Public `/about` renders only `is_public = TRUE`; safe URL check. |
| `accountability_documents` | Create, Read, Update, Toggle Public, Delete | `/admin/documents` | `cms:edit` / `cms:publish` | `crud-coverage.test.js` | Public visibility & deleting public docs require `cms:publish`. |
| `email_templates` | Read, Update (subject/body) | `/admin/email-templates` | `roles:manage` | `crud-coverage.test.js` | Preserves fixed staff-approved receipt policy. |
| `triage_rules` | Create, Read, Update/Deactivate | `/admin/settings/triage` | `roles:manage` | `triage.test.js` | Deterministic fallback routing rules. |
| `ai_settings` | Read, Update (enable/model/budget) | `/admin/settings/ai` | Master Admin only | `ai-payload.test.js` | AI disabled by default; Master Admin restricted. |
| `ai_call_logs` | Application-owned Create, Redacted Read | `/admin/governance` | `roles:manage` | `ai-payload.test.js`, `crud-coverage.test.js` | Protected history: no staff edit/delete. |
| `university_challenges` | Create, Read, Update, Safe Delete | `/admin/university` | `crm:view_general` (+ edit) | `crud-coverage.test.js` | Refuses delete (409) when referenced by applications. |
| `university_applications` | Read, Update (status, reviewer notes) | `/admin/university` | `crm:view_general` (+ edit) | `crud-coverage.test.js` | Application status workflow. |
| `users` | Create, Read, Update (roles, active, password/MFA reset) | `/admin/users` | `roles:manage` | `rbac.test.js`, `password.test.js` | Soft deactivation (`is_active`) preserves FK attribution; never exposes password/TOTP hashes. |
| `roles` | Create/Clone, Read | `/admin/roles` | `roles:manage` | `rbac.test.js` | System roles & no privilege escalation enforced. |
| `permissions` | Read | `/admin/roles` | `roles:manage` | `rbac.test.js` | Protected system exception: immutable code-defined keys. |
| `role_permissions` | Create/Update (via role creation/clone), Read | `/admin/roles` | `roles:manage` | `rbac.test.js` | Enforces no Master Admin escalation. |
| `user_roles` | Create/Delete (assign/unassign role), Read | `/admin/users` | `roles:manage` | `rbac.test.js` | Preserves last-admin access & blocks self/Master escalation. |
| `user_sessions` | Read (metadata), Revoke (via user sign-out) | `/admin/users`, `/admin/governance` | `roles:manage` | `rbac.test.js` | Protected system exception: never displays session JSON/tokens. |
| `session` | Application-owned Create, Count Read, Purge Expired | `/admin/governance` | `roles:manage` | `password-revocation.test.js`, `crud-coverage.test.js` | Protected system exception: `connect-pg-simple` store; never displays session JSON/cookies. |
| `trusted_devices` | Application-owned Create, Read (metadata), Revoke | `/admin/governance` | `roles:manage` | `auth-mfa.test.js`, `crud-coverage.test.js` | Protected system exception: revocable, never displays device tokens. |
| `audit_logs` | Application-owned Append, Paginated Redacted Read | `/admin/governance` | `roles:manage` | `rbac.test.js`, `crud-coverage.test.js` | Protected history exception: `srca_app` has `UPDATE/DELETE/TRUNCATE` revoked in DB. |
| `schema_migrations` | Migration-tool ownership (`migrate.js`) | N/A (`applied_migrations()` preflight) | Master/migrator only | `bootstrap.test.js` | Protected system exception: no browser read/mutation (`srca_app` has all privileges revoked). |
| `srca_ops.bootstrap_state` | Bootstrap-tool ownership (`bootstrap.js`) | N/A | Master only | `bootstrap.test.js` | Protected system exception: secret fingerprints out of reach of `srca_app`. |
