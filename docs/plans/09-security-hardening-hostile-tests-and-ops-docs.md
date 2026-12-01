# Plan 09 — Security Hardening, Hostile Tests, Admin A11y & Complete Ops Handoff Pack

**One-line goal:** Add the hostile security test suite (`hostile.test.js`), gitleaks/npm-audit hygiene, admin axe accessibility check, `docs/SECURITY.md` rubric map, and complete standalone `docs/ops/` handoff pack (threat model, build-vs-buy, admin guide, runbook, costs, SES & backup-restore runbooks).  
**Serves:** IS 403 | IS 404 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-4` (Auth, MFA, RBAC, App Security, 12 pts), `403-9` (WCAG 2.2 AA across admin & field, 7 pts), `403-10` (Ops: build-vs-buy, costs, backups/restore, email auth, threat model, handoff docs, 7 pts), `CL-F01`–`CL-F05`, `CL-F08`–`CL-F10`
- **IS 404:** `404-6` (Least privilege & DB roles/grants, 10 pts)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** Faculty actively probe the live site overnight Thursday (`403-14`, `AI-02`) with SQLi, XSS, duplicate emails, viewer-role writes, CSRF-less POSTs, and consent withdrawal. Meanwhile, **zero standalone ops docs currently exist** (`SECURITY.md`, `THREAT_MODEL.md`, `BUILD_VS_BUY.md`, `ADMIN_GUIDE.md`, `RUNBOOK.md`, `COSTS.md` are all missing), and PR #7 only audited public pages with axe (admin pages are untested).
- **Suggested Timing:** **Wed PM / Thu AM** (after PRs #2–#9 and Plan 03 land).

## Current State (Verified on `feat/eb-runtime-config`)
- **Already shipped in PRs #4, #7, #8, #9:**
  - Encrypted TOTP + replay guard (`009`), `credential_version` session revocation (`011`), Secrets Manager boot loader (`loadSecrets.js`), RDS TLS CA verification (`ssl.js`), **`/health` returning 200 up / 503 down (`app/src/app.js:112-127` — already fixed; verify live only!)**, Helmet CSP with nonces + stricter `/field` CSP, CSRF middleware, rate limits, and axe-clean public pages (`docs/design/ACCESSIBILITY_AUDIT.md`).
- **Verified Gaps:**
  1. No `app/tests/hostile.test.js` covering SQLi strings, XSS payloads across text fields, IDOR on numeric IDs, CSRF-missing requests, rate-limit `429` bursts, session fixation, and `srca_app` least-privilege DDL/TRUNCATE denial on Neon.
  2. No `.gitleaks.toml` or `.githooks/pre-commit` hook; no recorded `npm audit --omit=dev` check.
  3. Admin pages (`/admin`, `/admin/crm`, `/admin/review`, `/admin/site`, `/admin/consent`, `/admin/users`) have **not** been audited with axe-core.
  4. **Missing standalone docs:** `docs/SECURITY.md`, `docs/ops/THREAT_MODEL.md`, `docs/ops/BUILD_VS_BUY.md`, `docs/ops/ADMIN_GUIDE.md`, `docs/ops/RUNBOOK.md`, `docs/ops/COSTS.md`, `docs/ops/SES_SETUP.md`, `docs/ops/BACKUP_RESTORE_TEST.md`, and scoped IAM policy JSON doc for Parker.

## Files to Touch
- `app/tests/hostile.test.js` (new — hostile overnight-faculty-simulation test suite)
- `app/tests/security-roles.test.js` (new — verifies `srca_app` role cannot run DDL/`DROP`/`TRUNCATE` or modify `audit_logs`/`schema_migrations` on Neon)
- `.gitleaks.toml` + `.githooks/pre-commit` (new — secret-scanning hygiene)
- `app/scripts/a11y-admin-audit.js` (new — Playwright + axe-core pass over authenticated admin pages) + `docs/a11y/ADMIN_A11Y_REPORT.md`
- `docs/SECURITY.md` (new — control → `file:line` → test → rubric-line map, plus GitHub secret scanning steps for Parker)
- `docs/ops/THREAT_MODEL.md` (new — STRIDE-lite threat model mapped to real controls)
- `docs/ops/BUILD_VS_BUY.md` (new — CRM, CMS, Email build-vs-buy comparison & SR&C recommendation)
- `docs/ops/ADMIN_GUIDE.md` (new — plain-English guide for non-dev SR&C staff: publish CMS update, approve field entry, withdraw consent, work CRM, export CSV)
- `docs/ops/RUNBOOK.md` (new — deploy, rollback, secret rotation, MFA reset, `/health` 503 triage, log inspection)
- `docs/ops/COSTS.md` (new — itemized monthly running costs: AWS range + domain + email + AI + maps + SR&C account ownership transfer checklist)
- `docs/ops/SES_SETUP.md` (new — exact SPF, DKIM, DMARC DNS records for `srca.life` for Parker to apply in Route 53/SES)
- `docs/ops/BACKUP_RESTORE_TEST.md` (new — step-by-step RDS snapshot restore test + evidence slots for Spencer)
- `docs/ops/IAM_INSTANCE_POLICY.json` (new — least-privilege EC2 instance profile policy scoped to the two Secrets Manager ARNs, for Parker to apply)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — Hostile Overnight-Probing Test Suite + `srca_app` Least-Privilege Test (`~280 lines`)**
  - **Goal:** Simulate faculty's overnight Thursday attack sweep (SQLi, XSS, IDOR, missing CSRF, rate-limit `429`, oversized payloads, MFA bypass, Viewer `403`, `/health` 503 check, `srca_app` DDL/TRUNCATE denial) and fix any real failure in a separate minimal commit.
  - **Files:** `app/tests/hostile.test.js`, `app/tests/security-roles.test.js` (plus any surgical fix in the route/middleware a failing test exposes).
  - **Tests:** `TEST_DATABASE_URL=... npm test` run twice on fresh Neon test DB.
  - **Acceptance:** 100% pass on Neon with zero unhandled 500s, zero leaked stack traces, and zero unescaped `<%-` on user input.

- **Slice 2 — `docs/SECURITY.md` Control Map, Gitleaks/Audit Hygiene & Admin Axe Pass (`~250 lines`)**
  - **Goal:** Map every security control to `file:line`, test, and rubric line in `docs/SECURITY.md`; add `.gitleaks.toml` + `.githooks/pre-commit`; record `npm audit --omit=dev`; run axe-core on authenticated admin pages.
  - **Files:** `docs/SECURITY.md`, `.gitleaks.toml`, `.githooks/pre-commit`, `app/scripts/a11y-admin-audit.js`, `docs/a11y/ADMIN_A11Y_REPORT.md`.
  - **Tests:** `cd app && npm audit --omit=dev` (0 high/critical), `node app/scripts/a11y-admin-audit.js` (0 serious/critical).
  - **Acceptance:** `docs/SECURITY.md` complete; admin a11y report committed; zero secrets in repo.

- **Slice 3 — Standalone `docs/ops/` Client Handoff Pack (`~280 lines`)**
  - **Goal:** Deliver all required client ops docs without touching AWS: threat model, build-vs-buy, admin guide, operational runbook, itemized running costs, SES DNS setup, RDS restore runbook, and scoped IAM JSON.
  - **Files:** `docs/ops/THREAT_MODEL.md`, `BUILD_VS_BUY.md`, `ADMIN_GUIDE.md`, `RUNBOOK.md`, `COSTS.md`, `SES_SETUP.md`, `BACKUP_RESTORE_TEST.md`, `IAM_INSTANCE_POLICY.json`.
  - **Tests:** Cross-check zero secrets/credentials and valid JSON (`node -e "JSON.parse(...)"` on `IAM_INSTANCE_POLICY.json`).
  - **Acceptance:** All 8 `docs/ops/` files exist, match deployed reality, and cover `CL-F01`–`CL-F10`.

## Steps
1. Rebase onto merged `feature/app-scaffold` (after Plan 03 so `/admin/audit` is included).
2. Run `cd app && npm audit --omit=dev` and fix any high/critical vulnerabilities (or document any unfixable dev-only exception in `docs/SECURITY.md`).
3. Add `.gitleaks.toml` and `.githooks/pre-commit` (with `npm run hooks:install` note in `docs/SECURITY.md`); run `gitleaks detect` if installed locally and record result.
4. Audit EJS templates (`grep -rn "<%-" app/src/views/`) to confirm zero unescaped `<%-` on user-controlled data; verify Helmet HSTS (`maxAge >= 31536000`, `includeSubDomains` in production) and `frame-ancestors 'none'` in `app/src/app.js`. Fix any real bugs found in small, clean commits.
5. Write `app/tests/hostile.test.js` testing:
   - SQL injection strings in inquiry, CRM filter, and field entry inputs (assert safe handling, no 500, no leaked DB errors).
   - Stored/reflected XSS payloads (`<script>`, `<img onerror=...>`) in inquiry name/message, CRM notes, and field notes (assert escaped in rendered HTML).
   - IDOR attempts (field worker accessing another worker's entry; viewer attempting every admin POST and CSV export; unauthenticated access to `/admin/*` and `/api/field/*`).
   - Missing CSRF token on state-changing POSTs (assert `403`).
   - Oversized payload rejection and rate-limit `429` response.
   - MFA bypass attempts (hitting `/admin` directly before `/mfa/verify`).
   - `/health` returns `503` when DB ping fails (unit/integration verification confirming PR #9's fix).
6. Run `app/scripts/a11y-admin-audit.js` against authenticated admin routes locally, fix any serious/critical axe findings (e.g., missing `<label>` or contrast on existing markup without redesigning), and commit `docs/a11y/ADMIN_A11Y_REPORT.md`.
7. Author `docs/SECURITY.md` and the complete `docs/ops/` suite (`THREAT_MODEL.md`, `BUILD_VS_BUY.md`, `ADMIN_GUIDE.md`, `RUNBOOK.md`, `COSTS.md`, `SES_SETUP.md`, `BACKUP_RESTORE_TEST.md`, `IAM_INSTANCE_POLICY.json`), pulling verified facts from `app/` and `docs/neon-review/CLIENT_AI_SECURITY_REVIEW.md` without inventing any SR&C details.

## Tests
- Run `TEST_DATABASE_URL=... npm test` (including `hostile.test.js` and `security-roles.test.js`) on **Neon test DB** (never RDS/production).
- Run `cd app && npm audit --omit=dev` (target: 0 high/critical).
- Run `node app/scripts/a11y-admin-audit.js` locally against Neon test DB (target: 0 serious/critical).

## Acceptance Criteria
- `hostile.test.js` passes 100% on Neon test DB with zero unhandled 500s or leaked stack traces.
- `npm audit --omit=dev` has 0 high/critical issues.
- Zero unescaped `<%-` on user input in EJS views.
- `docs/SECURITY.md` and all 8 `docs/ops/` files exist, are accurate to deployed reality, and contain zero secrets.

## Risks & Conflicts
- **Human/AWS-only steps:** Parker must enable GitHub secret scanning/push protection, apply `IAM_INSTANCE_POLICY.json` if needed, rotate `parker-intex-user` password + enable MFA, and publish SPF/DKIM/DMARC records in Route 53. Spencer must run the live RDS snapshot restore test (`BACKUP_RESTORE_TEST.md`) and verify `COSTS.md` against the AWS Pricing Calculator.
- **Branch coordination:** Keep `app/src/app.js` changes minimal so they don't conflict with Wave 0 / deploy fixes.

## Out of Scope
- Running AWS CLI commands, modifying AWS IAM/RDS/Route 53/SES, or changing GitHub repo settings.
- Visual/UI redesign of admin or public pages.
- Fixing `/health` to return 503 (already fixed in PR #9; only verified here).
