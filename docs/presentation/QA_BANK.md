# Cross-Training Q&A Bank (`PRES-18`)

Every teammate should be able to answer questions across all layers. Files, counts, and routes below were verified against `main` and live production (`b571037`, **379/379 tests passing**) on Dec 2 night.

## 1. IS 401 & Scope
- **Why build vs. buy CRM/CMS?** The built-in CRM and CMS (`app/src/routes/admin/`) avoid per-seat SaaS costs, mask financial fields behind `crm:view_financials`, and tie public stats directly to approved `field_entries`. See `docs/ops/BUILD_VS_BUY.md`.
- **Why PWA instead of native iOS/Android apps?** Field staff install `https://srca.life/field/` once on office Wi-Fi ("Add to Home Screen"), work offline all day in IndexedDB, and receive automatic app updates over Wi-Fi when `sw.js` bumps—no App Store/Play Store fees or review delays.
- **Why 3 pillars?** The site shows Education (`education`), Water & Shelter (`water-shelter`), and Job Creation (`jobs`).
- **What about online donations?** SR&C has no live merchant processor yet, so `/get-involved/donor` routes donors into the Lite CRM. We also built an optional **Stripe test-mode** `/give` demo + `/admin/gifts` table (`023_demo_gifts.sql`) that ships **off by default** (`DONATION_DEMO_ENABLED=true` + a `sk_test_…` key) and explicitly rejects live keys; real payment processing is separate future work once SR&C sets up a merchant account.

## 2. IS 402 & Database
- **How is 3NF shown?** `docs/is402/IS402_Team4-07_Normalization_Hybrid.xlsx` (refreshed through migration 022) and `IS402_Team4-07_Normalization.xlsx` walk UNF → 3NF → surrogate keys. The ERD (`docs/is402/SRCA_ERD.png`) covers 33 tables.
- **How many migrations are live?** **23 migrations** (`001_rbac.sql` through `023_demo_gifts.sql`) applied live on `srca-db`, tracked in `schema_migrations` and checked on every deploy by `npm run db:preflight`.
- **How is `srca_app` locked down?** `docs/is402/roles_grants.sql` and `bootstrap.js` grant `SELECT, INSERT, UPDATE, DELETE` on app tables and `USAGE, SELECT` on sequences, while denying DDL, `TRUNCATE`, updates/deletes on `audit_logs`, and reads on `schema_migrations` (`app/tests/security-roles.test.js`).
- **Have you tested a database restore?** Yes — live RDS snapshot restore tested on Dec 2 with verified row counts across business tables and audit logs (`docs/ops/BACKUP_RESTORE.md`).

## 3. IS 403 & Security
- **How are SQLi, XSS, and CSRF handled?** Parameterized `$1, $2` queries (`pg`), EJS `<%= %>` escaping, Helmet CSP with script nonces, per-session CSRF tokens on every HTML form POST (`middleware/csrf.js`), and `Content-Type: application/json` + CORS preflight + `SameSite` cookies on JSON API writes. Tests: `app/tests/hostile.test.js`, `app/tests/csp.test.js`. Honest gap: `style-src` still allows `'unsafe-inline'`.
- **How does Preview-as-Role stay safe?** While previewing, every write returns `403` (`middleware/readOnly.js`), and `roles:manage` cannot escalate to Master Admin (`app/tests/rbac.test.js`).
- **How does shared-phone safety work on `/field/`?** Drafts are keyed per signed-in worker (`srca-field-draft-${userId}`), open forms dismiss immediately on sign-out or account switch, sign-out always prompts, and `sw.js` never caches `/admin`, `/field/login`, or entry lists.
- **How does consent withdrawal work?** Withdrawing consent in `/admin/consent` sets `is_public = false` and `/api/public/media/:id` immediately returns `404` (`app/tests/consent.test.js`).

## 4. AI & Guardrails
- **What goes to Bedrock?** For inquiry triage, `app/src/services/ai/piiScrubber.js` enforces an allowlist of structured categories and counts—never raw message text, names, emails, phones, GPS, or photos. For optional Bedrock reply suggestions (`replyDraftModel.js`), only the allowlisted category metadata and the unfilled staff template are sent, with a final gate blocking email/phone patterns and links. Beneficiary data never goes to an AI service.
- **What if Bedrock is off, slow, or fails?** Bedrock ships **off by default**. Rules triage (`triageRules.js`, `19/30` all-4-right on the labeled eval in `docs/ai/AI_ACCURACY_REPORT.md`) runs immediately and logs fallback statuses (`timeout`, `error`, `limit_reached`) on timeout, error, bad output, or monthly call cap (`app/tests/ai-fallback.test.js`).
- **Do reply drafts or donor updates auto-send?** Never. Donor updates are local templates only; reply drafts default to local templates (optional Bedrock draft mode is off by default), and staff must always edit and send manually.
- **Who wrote the code?** AI agents under the team's direction, rules (`AGENTS.md`), and human/Codex review. See `docs/AI_DISCLOSURE_DRAFT.md`.

## 5. IS 404, Architecture & Costs
- **Where do secrets live?** AWS Secrets Manager only, never in Git. EB holds `APP_SECRET_ARN` only (`DB_SECRET_ARN` is absent from EB; the RDS master secret is used only out-of-band by a short-lived migration runner). `npm run scrub` enforces zero leaks.
- **What is the monthly cost?** **~$65–75/month** at Sydney list prices (`t3.micro` + `db.t4g.micro` Single-AZ, intentionally skipping a ~$40+/mo NAT Gateway) — **$0/month net to date** under course AWS credits. AWS Nonprofit Credits (TechSoup) are a potential future offset pending SR&C eligibility/application. Moving to Multi-AZ HA is a configuration change once uptime needs justify the extra cost (`docs/ops/COSTS.md`).
- **What is live right now?** Production runs commit `b571037` (`srca-b571037-20261202221804`, `DeploymentPolicy=Immutable`, 0 downtime, 0 5xx) with all **23 migrations** (`001`–`023`), 1440p CloudFront hero video (`media.srca.life`), OpenStreetMap impact map, and SES email dispatch enabled (SPF/DKIM/DMARC configured; SES in sandbox for verified inboxes).
- **How many automated tests pass?** **379/379 tests** (`npm run check` → `check: PASS` on `b571037`).
