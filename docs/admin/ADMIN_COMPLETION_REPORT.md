# Admin Feature Completion Report

**TL;DR:** The admin rows below are on `main` once the integrated admin-stack PR merges. Nothing here is deployed by that PR; deploying needs Parker's OK and migrations 017, 018, 019 and 022 applied first (`ADMIN_RUNBOOK.md`). Manual walkthroughs are still pending.

Test names are the evidence. Results come from `npm run check` on the PR, not from this file.

| Admin row | Where it lives | Automated evidence | Manual / outside status |
| --- | --- | --- | --- |
| Notes, extra contacts and owner (`CL-C05`) | PR #20: `crmContacts.js`, migration 013 | `crm-contacts.test.js` | Manual walkthrough pending |
| Submitter receipt and owner email (`CL-C08`, `CL-C09`) | PR #23: `crmEmail.js`, `emailOutbox.js`, migration 014 | `email-outbox.test.js` | Sending is off; SES identity, sandbox exit, SPF/DKIM/DMARC and a live inbox test are outside steps |
| Follow-ups (`CL-F12`) | PR #25: `followUps.js`, migration 015 | `follow-ups.test.js` | Manual walkthrough pending |
| CRUD on all tables (`403-07`, `CL-B04`, `CL-B10`) | PR #100 (trimmed from #58 and #74): `crudTables.js`, `CRUD_COVERAGE.md` | `crud-coverage.test.js` (checks every live table is listed) | Manual walkthrough pending |
| Drafts, publishing and history for page sections, businesses and stories (`CL-C13`, `CL-C14`, `CL-B07`) | Integrated admin-stack PR (from #55, #56, #57): `cmsSections.js`, `cmsBusinesses.js`, `storiesCorrections.js`, migrations 017, 018, 019 | `cms.test.js`, `cms-businesses.test.js`, `business-draft-leak.test.js`, `stories-corrections.test.js` | Manual walkthrough pending |
| Result corrections keep approved numbers live (`CL-C18`) | Integrated admin-stack PR (from #57): `/admin/corrections`, migration 019 | `stories-corrections.test.js` | Manual walkthrough pending |
| Consent: who, when, guardian, withdrawal (`CL-C15`, `CL-C16`, `CL-C17`) | Integrated admin-stack PR (from #27): `consentCoverage.js`, migration 022 | `consent-coverage.test.js`, `consent.test.js`, `consent-grandfather.test.js` | Manual offline photo walkthrough pending |

## Known limits

- No backfill of consent coverage. Old photos and stories keep the older rule until staff record coverage for them (grandfather rule, `CONSENT_COVERAGE.md`).
- The field app has no Story entry type (plan 08.3 keeps it out of scope). Story entries reach `/admin/stories` only from earlier data or the field API.
- Email dispatch is off and SES is in the sandbox.
- Before a deploy, list what production has applied (`npm run db:status` as the migrator) instead of assuming; 017, 018, 019 and 022 must be applied before this code goes live.
