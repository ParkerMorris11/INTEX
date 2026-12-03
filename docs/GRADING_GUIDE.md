# Grader & Automated Verification Guide — Team 4-07 (SR&C · `srca.life`)

**TL;DR:** This index maps every INTEX rubric bucket and key requirement ID to the exact file path, live URL, and command that proves it. Every path below exists on `main`.

- **Live production site:** `https://srca.life` (AWS Elastic Beanstalk `srca-prod` + RDS `srca-db`, `ap-southeast-2`)
- **Health endpoint:** `https://srca.life/health` (`200 OK`, `db.status = "up"`)
- **Full automated check:** `cd app && TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test npm run check` → `check: PASS` (syntax, EJS templates, secret scrub, 30-inquiry AI eval, rubric JSON, 379 tests)
- **Clean submission ZIP:** `bash scripts/make-submission-zip.sh` (includes code, `.env.example`, public AWS RDS CA bundle, and curated docs; excludes secrets, transcripts, client drafts, and `docs/archive/`)

---

## IS 401 — Project Management & Design (20%)

| Rubric IDs | Requirement | Exact Proof Path |
|---|---|---|
| `401-01`–`401-14` | Backlog, sprint tracking, team rules, daily worklogs | [`AGENTS.md`](../AGENTS.md), [`docs/figjam/TRELLO_PASTE.md`](figjam/TRELLO_PASTE.md), [`docs/worklog/`](worklog/) |
| `401-20`–`401-45` | FigJam artefacts (matrix, personas, MoSCoW, OKR, wireframes, retro) | [`docs/figjam/`](figjam/) (`01`–`05`, `drafts/`), [`docs/STRATEGY.md`](STRATEGY.md) |
| `401-50`–`401-80` | UI/UX design system, brand kit, accessibility & user testing | [`docs/branding/`](branding/), [`docs/design/ACCESSIBILITY_AUDIT.md`](design/ACCESSIBILITY_AUDIT.md), [`docs/a11y/`](a11y/) |
| `401-90` | Progress tracking, documentation & repository handoff | [`README.md`](../README.md), [`context.md`](../context.md), [`docs/REQUIREMENTS_PROGRESS.md`](REQUIREMENTS_PROGRESS.md) |

---

## IS 402 — Database Design & SQL (20%)

| Rubric IDs | Requirement | Exact Proof Path |
|---|---|---|
| `402-01`–`402-07` | 3NF normalization & hybrid surrogate-key workbook | [`docs/is402/IS402_Team4-07_Normalization_Hybrid.xlsx`](is402/IS402_Team4-07_Normalization_Hybrid.xlsx) (primary hand-in, refreshed to migration 022) + [`docs/is402/IS402_Team4-07_Normalization.xlsx`](is402/IS402_Team4-07_Normalization.xlsx) |
| `402-08`–`402-13` | ERD (33 tables, parity-checked against live SQL) | [`docs/is402/SRCA_ERD.png`](is402/SRCA_ERD.png), [`docs/is402/SRCA_ERD.dbml`](is402/SRCA_ERD.dbml), [`docs/is402/tools/check-erd-parity.js`](is402/tools/check-erd-parity.js) |
| `402-14`–`402-18` | From-scratch SQL init, 23 migrations, least-privilege grants | [`docs/is402/srca_init.sql`](is402/srca_init.sql), [`docs/is402/roles_grants.sql`](is402/roles_grants.sql), [`app/src/db/migrations/`](../app/src/db/migrations/) (`001`–`023`) |
| `402-19`–`402-22` | Verification, live CRUD proof, and tested RDS restore | [`docs/is402/SQL_VERIFICATION.md`](is402/SQL_VERIFICATION.md), [`docs/is402/LIVE_CRUD_PROOF.sql`](is402/LIVE_CRUD_PROOF.sql), [`docs/ops/BACKUP_RESTORE.md`](ops/BACKUP_RESTORE.md) |

---

## IS 403 — Application Programming, Security & Client Requirements (20%)

| Rubric IDs | Requirement | Exact Proof Path / Live URL |
|---|---|---|
| `403-01`–`403-05` | Express 4 + EJS + PostgreSQL `pg` (parameterized SQL, no ORM) | [`app/server.js`](../app/server.js), [`app/src/app.js`](../app/src/app.js), [`app/src/config/db.js`](../app/src/config/db.js) |
| `403-06`, `CL-B02`, `CL-B06` | Live-calculated public stats & Solomon Islands impact map | `https://srca.life/`, `https://srca.life/map`, [`app/src/routes/public/index.js`](../app/src/routes/public/index.js), [`app/public/js/map.js`](../app/public/js/map.js), [`app/tests/live-stats.test.js`](../app/tests/live-stats.test.js) |
| `403-07`, `CL-C01`–`CL-C18` | Admin review queue, CRM full CRUD, CMS editor, consent withdrawal, gifts | `https://srca.life/admin`, [`app/src/routes/admin/`](../app/src/routes/admin/), [`app/src/routes/give.js`](../app/src/routes/give.js), [`app/tests/cms.test.js`](../app/tests/cms.test.js), [`app/tests/consent.test.js`](../app/tests/consent.test.js) |
| `403-08`, `CL-F04` | MFA (TOTP), RBAC (8 keys), CSRF, Helmet CSP, rate limits, append-only audit log | [`docs/SECURITY.md`](SECURITY.md), [`app/src/middleware/`](../app/src/middleware/), [`app/tests/rbac.test.js`](../app/tests/rbac.test.js), [`app/tests/auth-mfa.test.js`](../app/tests/auth-mfa.test.js), [`app/tests/csp.test.js`](../app/tests/csp.test.js) |
| `403-09`–`403-10`, `CL-B01`, `CL-D02` | Adaptive Lite/Full mode, cache busting, WCAG AA basics | [`app/src/middleware/siteMode.js`](../app/src/middleware/siteMode.js), [`app/public/js/enhance.js`](../app/public/js/enhance.js), [`app/public/css/public.css`](../app/public/css/public.css) |
| `CL-D01`–`CL-D11` | Offline-first Field PWA (< 300 KB, IndexedDB outbox, photo consent, conflict resolution) | `https://srca.life/field/`, [`app/field-app/`](../app/field-app/), [`docs/field/ANDROID_ACCEPTANCE_TEST.md`](field/ANDROID_ACCEPTANCE_TEST.md), [`docs/field/FIELD_PERFORMANCE_REPORT.md`](field/FIELD_PERFORMANCE_REPORT.md), [`app/tests/field-sync.test.js`](../app/tests/field-sync.test.js) |
| `AI-01`–`AI-07`, `CL-E01`–`CL-E07` | Bedrock triage & reply drafts (off by default, PII allowlist scrubber, rules fallback, 30-case eval) | [`docs/ai/AI_PRODUCT_SPEC.md`](ai/AI_PRODUCT_SPEC.md), [`docs/ai/AI_ACCURACY_REPORT.md`](ai/AI_ACCURACY_REPORT.md), [`app/src/services/ai/piiScrubber.js`](../app/src/services/ai/piiScrubber.js), [`app/src/services/triageRules.js`](../app/src/services/triageRules.js) |
| `403-12`–`403-14` | Commented security code, clean submission ZIP, live URL | [`scripts/make-submission-zip.sh`](../scripts/make-submission-zip.sh), `https://srca.life` |

---

## IS 404 — Cloud Infrastructure & Security (20%)

| Rubric IDs | Requirement | Exact Proof Path |
|---|---|---|
| `404-01`–`404-31` | Complete IS 404 handoff PDF source, AWS CLI captures & rubric table | [`docs/is404/IS404_PDF.md`](is404/IS404_PDF.md), [`docs/is404/evidence/`](is404/evidence/) |
| `404-02`, `404-12`–`404-14` | Least-privilege IAM, Secrets Manager, private RDS, TLS CA verification | [`app/src/config/loadSecrets.js`](../app/src/config/loadSecrets.js), [`app/src/config/ssl.js`](../app/src/config/ssl.js), [`app/certs/rds-ap-southeast-2-bundle.pem`](../app/certs/rds-ap-southeast-2-bundle.pem) |
| `404-07`, `404-20`, `404-28` | Immutable EB deploys, predeploy preflight, deploy runbook | [`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md), [`app/.platform/`](../app/.platform/), [`app/.ebextensions/`](../app/.ebextensions/) |
| Extra credit | CloudFormation VPC templates + architecture/data-flow diagrams | [`app/infra/cloudformation/`](../app/infra/cloudformation/), [`docs/is404/diagrams/`](is404/diagrams/) |

---

## Presentation & Cross-Cutting (20%)

| Rubric IDs | Requirement | Exact Proof Path |
|---|---|---|
| `PRES-01`–`PRES-19` | Pitch deck outline, live demo script, Q&A bank, cost & ops handoff | [`docs/presentation/`](presentation/), [`docs/ops/COSTS.md`](ops/COSTS.md), [`docs/ops/BUILD_VS_BUY.md`](ops/BUILD_VS_BUY.md) |
| `XCT-01`–`XCT-09` | AI disclosure, data retention matrix, submission manifest | [`docs/AI_DISCLOSURE_DRAFT.md`](AI_DISCLOSURE_DRAFT.md), [`docs/ops/DATA_RETENTION_MATRIX.md`](ops/DATA_RETENTION_MATRIX.md), [`docs/ops/SUBMISSION_MANIFEST.md`](ops/SUBMISSION_MANIFEST.md) |
