# Cross-Training Q&A Bank (`PRES-18`)

Every teammate should be able to answer questions across all 6 layers:

## 1. IS 401 & Scope
- **Why build vs. buy CRM/CMS?** Built-in CRM/CMS (`app/src/routes/admin/`) avoids per-seat SaaS costs, enforces `crm:view_financials` masking, and ties public stats directly to approved `field_entries`.
- **Why 3 pillars instead of 4?** PR #16 was cancelled by scope decision; the site keeps Education, Clean Water & Shelter, and Job Creation (`pillars` table).
- **Why no online donations?** Per Devin Lindley, SR&C has no online payment processor yet; `/get-involved/donor` routes to CRM with `giving_range` and explicit no-payment wording.

## 2. IS 402 & Database
- **How is 3NF proven?** `IS402_Team4-07_Normalization.xlsx` walks `UNF → 1NF → 2NF → 3NF → Surrogate Keys` (5 tabs), isolating surrogate PKs to Tab 5 and resolving transitive deps (`contacts`, `projects_businesses`, `currency_rates`, `media_assets`).
- **Why isn't the ERD redrawn for `012`–`019`?** Per `402-10`, the grading baseline (`001`–`011`, 33 tables) stays frozen; later migrations are documented in `docs/is402/SCHEMA_DELTA.md`.
- **How is `srca_app` locked down?** `roles_grants.sql` and `bootstrap.js` grant DML on app tables while denying DDL, `TRUNCATE`, `audit_logs` `UPDATE/DELETE`, and `schema_migrations` (`app/tests/security-roles.test.js`).

## 3. IS 403 & Security
- **How are SQLi, XSS, and CSRF prevented?** Parameterized `$1, $2` queries, `<%= %>` EJS escaping (100% of `<%-` are static `include(...)`), Helmet CSP nonces, and `middleware/csrf.js` (`app/tests/hostile.test.js`).
- **How does Preview-as-Role stay safe?** `middleware/readOnly.js` blocks all writes (`403`) during preview, and `roles:manage` cannot preview or grant Master Admin (`app/tests/rbac.test.js`).
- **How does consent withdrawal work?** Setting `withdrawn_at` immediately flips `is_public = FALSE` and makes `/api/public/media/:id` return `404` (`app/tests/consent.test.js`).

## 4. AI & Guardrails
- **What data goes to Bedrock?** Only allowlisted categories and counts (`piiScrubber.js`, `bedrock.js`), never free-text message bodies. AI is **off by default**; rules triage scores `19/30` all-4-right (`docs/ai/AI_ACCURACY_REPORT.md`).

## 5. IS 404 & Ops
- **Where do secrets live?** AWS Secrets Manager (`APP_SECRET_ARN`, `DB_SECRET_ARN`), never in Git or `.ebextensions`. `npm run scrub` enforces 0 FAIL.
- **How do we handle `/health`?** Returns `200` when Postgres responds within timeout and `503` when DB is unreachable (`app/src/app.js`).
