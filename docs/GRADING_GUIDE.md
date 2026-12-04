# Grader & Automated Verification Guide — Team 4-07 (SR&C · `srca.life`)

**TL;DR:** This index maps every criterion in [`docs/guidelines/rubric_scorecard.json`](guidelines/rubric_scorecard.json) to the exact file path, live URL, and command that proves it. Every relative path below exists in both Git and the IS 403 submission ZIP.

- **Live production site:** `https://srca.life` (AWS Elastic Beanstalk `srca-prod` + RDS `srca-db`, `ap-southeast-2`)
- **Health endpoint:** `https://srca.life/health` (`200 OK`, `db.status = "up"`)
- **Full automated check:** `cd app && TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test npm run check` → `check: PASS` (syntax, EJS templates, secret scrub, 30-inquiry AI eval, rubric JSON, and the full test suite; 462 tests on Dec 4 against a throwaway local PostgreSQL 16)
- **Clean submission ZIP:** `bash scripts/make-submission-zip.sh` (includes code, `.env.example`, public AWS RDS CA bundle, and curated docs; excludes secrets, transcripts, client drafts, and `docs/archive/`)

---

## IS 401 — Project Management & Design (20%)

| Criterion | Requirement | Exact Proof Path |
|---|---|---|
| `401.1` | Agile process, roles & Trello discipline | [`AGENTS.md`](../AGENTS.md), [`docs/figjam/TRELLO_PASTE.md`](figjam/TRELLO_PASTE.md), [`docs/worklog/`](worklog/) |
| `401.2`–`401.4` | Matrix, personas, journey map, 5 Whys, MoSCoW, wireframes, OKR | [`docs/figjam/`](figjam/) (`01`–`05`, `drafts/`), [`docs/STRATEGY.md`](STRATEGY.md) |
| `401.5` | Tuesday: 3 AI designs, ERD, architecture, data flow | [`docs/branding/`](branding/), [`docs/is402/SRCA_ERD.png`](is402/SRCA_ERD.png), [`docs/is404/diagrams/`](is404/diagrams/) |
| `401.6`–`401.7` | Wednesday: 5-page quality review, user feedback & deployed vertical slice | [`docs/design/ACCESSIBILITY_AUDIT.md`](design/ACCESSIBILITY_AUDIT.md), [`docs/a11y/`](a11y/), `https://srca.life` |
| `401.8`–`401.9` | Thursday: wireframe vs final, scope changes, retro & progress tracking | [`docs/figjam/drafts/`](figjam/drafts/), [`context.md`](../context.md), [`docs/REQUIREMENTS_PROGRESS.md`](REQUIREMENTS_PROGRESS.md) |

---

## IS 402 — Database Design & SQL (20%)

| Criterion | Requirement | Exact Proof Path |
|---|---|---|
| `402.1`–`402.3` | Data discovery, 3NF normalization & separate surrogate-keys tab | [`docs/is402/IS402_Team4-07_Normalization_Hybrid.xlsx`](is402/IS402_Team4-07_Normalization_Hybrid.xlsx) (primary hand-in, refreshed through migration 022) + [`docs/is402/IS402_Team4-07_Normalization.xlsx`](is402/IS402_Team4-07_Normalization.xlsx) |
| `402.4` | ERD: tables, fields, types, cardinality, optionality (33 tables) | [`docs/is402/SRCA_ERD.png`](is402/SRCA_ERD.png), [`docs/is402/SRCA_ERD.dbml`](is402/SRCA_ERD.dbml), [`docs/is402/tools/check-erd-parity.js`](is402/tools/check-erd-parity.js) |
| `402.5` | PostgreSQL script creates and populates the DB | [`docs/is402/srca_init.sql`](is402/srca_init.sql), [`app/src/db/migrations/`](../app/src/db/migrations/) (`001`–`023`), [`docs/is402/SQL_VERIFICATION.md`](is402/SQL_VERIFICATION.md) |
| `402.6`–`402.7` | Parameterized SQL, full CRUD, dedupe, consent, review gating, audit | [`app/src/config/db.js`](../app/src/config/db.js), [`docs/is402/LIVE_CRUD_PROOF.sql`](is402/LIVE_CRUD_PROOF.sql), [`app/tests/live-stats.test.js`](../app/tests/live-stats.test.js), [`app/tests/consent.test.js`](../app/tests/consent.test.js) |
| `402.8` | Least-privilege DB roles & schema change log | [`docs/is402/roles_grants.sql`](is402/roles_grants.sql), [`docs/is402/SCHEMA_DELTA.md`](is402/SCHEMA_DELTA.md), [`docs/ops/BACKUP_RESTORE.md`](ops/BACKUP_RESTORE.md) |

---

## IS 403 — Application Programming, Security & Client Requirements (20%)

| Criterion | Requirement | Exact Proof Path / Live URL |
|---|---|---|
| `403.1` | Node 22 / Express 4 / EJS stack, comments & clean submission ZIP | [`app/server.js`](../app/server.js), [`app/src/app.js`](../app/src/app.js), [`scripts/make-submission-zip.sh`](../scripts/make-submission-zip.sh) |
| `403.2` | Public site, brand kit & live DB-backed numbers with as-of dates | `https://srca.life/`, [`app/src/routes/public/index.js`](../app/src/routes/public/index.js), [`app/tests/live-stats.test.js`](../app/tests/live-stats.test.js) |
| `403.3` | External Map API: interactive Solomon Islands impact map | `https://srca.life/map`, [`app/public/js/map.js`](../app/public/js/map.js), [`app/tests/public-map-brand.test.js`](../app/tests/public-map-brand.test.js) |
| `403.4` | Auth: login, cookies, TOTP MFA, RBAC (8 keys), CSRF, CSP, rate limits | [`docs/SECURITY.md`](SECURITY.md), [`app/src/middleware/`](../app/src/middleware/), [`app/tests/rbac.test.js`](../app/tests/rbac.test.js), [`app/tests/auth-mfa.test.js`](../app/tests/auth-mfa.test.js), [`app/tests/csp.test.js`](../app/tests/csp.test.js) |
| `403.5` | Admin live metrics, full CRUD, Lite CRM & demo gifts | `https://srca.life/admin`, [`app/src/routes/admin/`](../app/src/routes/admin/), [`app/src/routes/give.js`](../app/src/routes/give.js) |
| `403.6` | CMS draft/publish/rollback, field review queue, photo consent & withdrawal | [`app/src/routes/admin/index.js`](../app/src/routes/admin/index.js), [`app/tests/cms.test.js`](../app/tests/cms.test.js), [`app/tests/consent.test.js`](../app/tests/consent.test.js) |
| `403.7` | Offline-first Field PWA (< 300 KB, IndexedDB outbox, 10-entry test, conflicts, Slow 3G) | `https://srca.life/field/`, [`app/field-app/`](../app/field-app/), [`docs/field/ANDROID_ACCEPTANCE_TEST.md`](field/ANDROID_ACCEPTANCE_TEST.md), [`docs/field/FIELD_PERFORMANCE_REPORT.md`](field/FIELD_PERFORMANCE_REPORT.md), [`app/tests/field-sync.test.js`](../app/tests/field-sync.test.js) |
| `403.8` | AI triage & reply drafts (off by default, PII scrubber, rules fallback, 30-inquiry eval) | [`docs/ai/AI_PRODUCT_SPEC.md`](ai/AI_PRODUCT_SPEC.md), [`docs/ai/AI_ACCURACY_REPORT.md`](ai/AI_ACCURACY_REPORT.md), [`app/src/services/ai/piiScrubber.js`](../app/src/services/ai/piiScrubber.js), [`app/src/services/triageRules.js`](../app/src/services/triageRules.js) |
| `403.9` | WCAG 2.2 AA basics, adaptive Lite/Full mode & responsive design | [`app/src/middleware/siteMode.js`](../app/src/middleware/siteMode.js), [`app/public/js/enhance.js`](../app/public/js/enhance.js), [`docs/design/ACCESSIBILITY_AUDIT.md`](design/ACCESSIBILITY_AUDIT.md) |
| `403.10` | Ops: privacy, backups & restore test, SES email, build-vs-buy, costs, handoff | [`docs/ops/`](ops/), [`docs/admin/`](admin/), `https://srca.life/privacy` |

---

## IS 404 — Cloud Infrastructure & Security (20%)

| Criterion | Requirement | Exact Proof Path |
|---|---|---|
| `404.1`–`404.4` | Custom VPC (`10.20.0.0/16`), Sydney (`ap-southeast-2`), multi-AZ EB, HTTPS & DNS | [`docs/is404/IS404_PDF.md`](is404/IS404_PDF.md), [`docs/is404/evidence/`](is404/evidence/), `https://srca.life` |
| `404.5`–`404.6` | Private RDS PostgreSQL, Secrets Manager, TLS CA verification & least-privilege IAM/DB roles | [`app/src/config/loadSecrets.js`](../app/src/config/loadSecrets.js), [`app/src/config/ssl.js`](../app/src/config/ssl.js), [`app/certs/rds-ap-southeast-2-bundle.pem`](../app/certs/rds-ap-southeast-2-bundle.pem), [`docs/is402/roles_grants.sql`](is402/roles_grants.sql) |
| `404.7`–`404.9` | Merged feature→`main` PRs, Immutable deploy runbook, diagrams & monthly cost estimate | [`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md), [`docs/is404/diagrams/`](is404/diagrams/), [`docs/ops/COSTS.md`](ops/COSTS.md) |
| `404.EC` | Extra credit: CloudFormation VPC templates | [`app/infra/cloudformation/`](../app/infra/cloudformation/) |

---

## Presentation & Cross-Cutting (20%)

| Criterion | Requirement | Exact Proof Path |
|---|---|---|
| `PRES.1`–`PRES.7` | Pitch deck outline, live demo script, Q&A bank, handoff & costs | [`docs/presentation/`](presentation/), [`docs/STRATEGY.md`](STRATEGY.md), [`docs/ops/COSTS.md`](ops/COSTS.md) |
| `PRES.8` | Team AI disclosure statement (`AI-03`–`AI-07`), retention matrix & submission manifest | [`docs/AI_DISCLOSURE_DRAFT.md`](AI_DISCLOSURE_DRAFT.md), [`docs/ops/DATA_RETENTION_MATRIX.md`](ops/DATA_RETENTION_MATRIX.md), [`docs/ops/SUBMISSION_MANIFEST.md`](ops/SUBMISSION_MANIFEST.md) |
