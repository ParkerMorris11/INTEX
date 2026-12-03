# Cross-Training Q&A Bank (`PRES-18`)

Every teammate should be able to answer questions across all layers. Files and routes named here were checked against `main` and live production (`b344ab7`) on Dec 2 afternoon. The integrated admin CMS/stories/consent stack (PR #114, incorporating #27 and #55–#59) and optional model-written reply drafts (PR #119) are merged on `main` and live in production.

## 1. IS 401 & Scope
- **Why build vs. buy CRM/CMS?** The built-in CRM and CMS (`app/src/routes/admin/`) avoid per-seat SaaS costs, mask financial fields behind `crm:view_financials`, and tie public stats to approved `field_entries`.
- **Why 3 pillars?** The site shows Education, Clean Water & Shelter, and Job Creation (`pillars` table).
- **Why no online donations?** SR&C has no online payment processor today. `/get-involved/donor` creates a CRM inquiry with a giving range and clear no-payment wording.

## 2. IS 402 & Database
- **How is 3NF shown?** `docs/is402/IS402_Team4-07_Normalization.xlsx` walks UNF to 3NF to surrogate keys. The graded baseline is 33 tables.
- **What about later migrations?** The baseline stays frozen. Later changes are migration files in `app/src/db/migrations/` (`012`–`022`, 22 total applied live on `b344ab7`), with notes in `docs/is402/SCHEMA_DELTA.md` and `docs/is402/HYBRID_SCHEMA_WORKLOG.md`.
- **How is `srca_app` locked down?** `docs/is402/roles_grants.sql` and `bootstrap.js` allow data changes on app tables but deny DDL, `TRUNCATE`, changes to `audit_logs` rows, and `schema_migrations` access (tested in `app/tests/security-roles.test.js`).

## 3. IS 403 & Security
- **How are SQLi, XSS and CSRF handled?** Parameterized `$1, $2` queries, EJS `<%= %>` escaping (the views use `<%-` only for `include(...)` and one font-name string in `layouts/public-top.ejs`), Helmet CSP with script nonces, and `middleware/csrf.js`. Tests: `app/tests/hostile.test.js`. Honest gap: the CSP still allows `style-src 'unsafe-inline'`.
- **How does Preview-as-Role stay safe?** While previewing, every write returns `403` (`middleware/readOnly.js`), and `roles:manage` alone cannot hand out Master Admin (`app/tests/rbac.test.js`).
- **How does consent withdrawal work?** Withdrawing sets `is_public` to false and `/api/public/media/:id` returns `404` (`app/tests/consent.test.js`).

## 4. AI & Guardrails
- **What goes to Bedrock?** Only fixed categories and counts, never message text (`app/src/services/ai/piiScrubber.js`, `bedrock.js`). It is off by default and has never been run against Bedrock. Rules triage scores `19/30` all-4-right (`docs/ai/AI_ACCURACY_REPORT.md`).
- **Do reply drafts or donor updates call an AI?** Donor updates are local templates only (`docs/ai/DONOR_UPDATES.md`). Reply drafts default to local templates, with an optional Bedrock model-written draft mode (PR #119, off by default, scrubbed payload, manual approval required — never auto-sent; `docs/ai/REPLY_DRAFTS.md`).
- **Who wrote the code?** Mostly AI agents under the team's direction and review. See `docs/AI_DISCLOSURE_DRAFT.md`.

## 5. IS 404 & Ops
- **Where do secrets live?** AWS Secrets Manager, never in Git. EB holds `APP_SECRET_ARN` only (`DB_SECRET_ARN` was removed from EB; the RDS master secret is used only out-of-band by a temporary migration runner). `npm run scrub` checks for leaks.
- **What does `/health` do?** `200` when Postgres answers, `503` when it does not (`app/src/app.js`).
- **What is live?** Production runs commit `b344ab7` (`srca-b344ab7-20261202120739`, `DeploymentPolicy=Immutable`) with all 22 migrations (`001`–`022`). Email dispatch is enabled (`EMAIL_DISPATCH_ENABLED=true`, SPF/DKIM/DMARC configured in Route 53), while SES remains in sandbox (verified inboxes only).
- **How many tests?** Full check passed **340/340 tests** on `b344ab7` (local PostgreSQL 16). Run `npm run check` for the current number.
