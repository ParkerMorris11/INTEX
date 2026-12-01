# Admin Feature Completion Report

**Status:** Reviewable PR stack (not merged to `main`, not deployed).

## 6-Row Completion Summary

| Original admin row | Implemented routes / files | Automated evidence | Manual / external status |
| --- | --- | --- | --- |
| Notes, extra contacts and owner (`CL-C05`) | Merged in PR #20 (`feat/admin-crm-contacts-notes`): `crmContacts.js`, `013_crm_contacts_notes.sql` | `crm-contacts.test.js` passes in full suite | Manual MFA/keyboard/360px walkthrough pending |
| Submitter receipt and owner email (`CL-C08`, `CL-C09`) | Merged in PR #23 (`feat/admin-email-outbox`): `crmEmail.js`, `emailOutbox.js`, `014_email_outbox.sql` | `email-outbox.test.js` DB/worker/retry tests pass (1 Linux `.sh` executable-bit check fails on Windows) | Live SES identity, sandbox exit, SPF/DKIM/DMARC, and inbox test are external prerequisites |
| CRUD on all tables (`403-07`, `CL-B04`, `CL-B10`) | `feat/admin-crud-coverage`: `crudTables.js`, `docs/admin/CRUD_COVERAGE.md`, `/admin/team`, `/admin/reference-data`, `/admin/email-templates`, `/admin/university`, `/admin/governance`, `/admin/conflicts` | `crud-coverage.test.js` (3/3 pass, including live `pg_tables` completeness check) | Manual UI walkthrough pending |
| Staff editing, drafts, publishing and history (`CL-C13`, `CL-C14`, `CL-C18`) | `feat/admin-cms-sections` (`017`), `feat/admin-cms-businesses` (`018`), `feat/admin-cms-stories-results` (`019`) | `cms.test.js` (2/2), `cms-businesses.test.js` (1/1), `stories-corrections.test.js` (2/2) pass | Manual UI walkthrough & Slow-3G measurement pending |
| Consent: who and when for every story/photo (`CL-C15`–`CL-C17`) | Open Draft PR #27 (`feat/admin-consent-coverage`, `016_consent_coverage.sql`) | `consent-coverage.test.js` & `consent.test.js` pass | Manual 10-entry offline/photo walkthrough & Slow-3G measurement pending |
| Extra mile (`CL-F12`) | Merged in PR #25 (`feat/admin-crm-follow-ups`): `followUps.js`, `015_crm_followups.sql` | `follow-ups.test.js` passes in full suite | Manual UI walkthrough pending |

## PR Stack

1. **PR #27** (`feat/admin-consent-coverage`, open draft): Consent events, per-item coverage, withdrawal.
2. **Slice 1** (`feat/admin-cms-sections` -> `feat/admin-consent-coverage`): Page sections, preview, history, media restore, concurrency.
3. **Slice 2** (`feat/admin-cms-businesses` -> `feat/admin-cms-sections`): Business profiles draft/publish/history/detail/map.
4. **Slice 3** (`feat/admin-cms-stories-results` -> `feat/admin-cms-businesses`): Stories editorial workflow and result corrections.
5. **Slice 4** (`feat/admin-crud-coverage` -> `feat/admin-cms-stories-results`): Missing table CRUD + `CRUD_COVERAGE.md`.
6. **Slice 5** (`docs/admin-completion-handoff` -> `feat/admin-crud-coverage`): Admin guide, technical runbook, and completion report.
