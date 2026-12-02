# SR&C Application Security Control Map & Threat Model

**TL;DR:** Every application-layer security control in `app/` maps to a concrete route/middleware file, an automated test in `app/tests/`, and an IS 403/404 rubric ID. Infrastructure controls (AWS VPC, ALB/TLS termination, RDS encryption/backups, IAM, Route 53, and SES DNS) are owned externally and documented in `docs/is404/`.

---

## 1. Control-to-Evidence Map

| Threat / Control | File / Route | Automated Test / Evidence | Rubric ID | Known Limitation |
| --- | --- | --- | --- | --- |
| SQL injection | Parameterized `$1, $2` queries across `app/src/routes/**`, `app/src/services/**` | `app/tests/hostile.test.js` (SQLi in public inquiry + CRM filters) | `403-04`, `403-14` | Dynamic `WHERE` clauses join fixed strings only (`crmFilters()`). |
| Stored / reflected XSS | EJS `<%= %>` escaping across all views; `app/src/app.js` Helmet CSP with per-response `cspNonce` | `app/tests/hostile.test.js` (script/img payload escaping); `app/tests/csp.test.js` | `403-04`, `403-14` | `style-src` keeps `'unsafe-inline'` for legacy inline `style=""` attributes (tracked separately). |
| CSRF protection | `app/src/middleware/csrf.js` (`_csrf` form field + `X-CSRF-Token` header) | `app/tests/hostile.test.js` (`403` on missing `_csrf`), `app/tests/rbac.test.js` | `403-04` | Relies on session cookie `SameSite=Lax` + CSRF token. |
| Authentication & MFA | `app/src/routes/auth/index.js`, `app/src/services/totpCrypto.js` (AES-256-GCM TOTP secrets, replay guard `009`), `011_credential_version.sql` | `app/tests/auth-mfa.test.js`, `app/tests/password.test.js`, `app/tests/hostile.test.js` (MFA-pending redirect) | `403-04`, `CL-F01` | Local dev/test disables MFA only if `MFA_ENFORCED=false`. |
| RBAC & role isolation | `app/src/middleware/permissions.js`, `fieldOnlyGuard.js`, `readOnly.js` (Preview-as-Role) | `app/tests/rbac.test.js`, `app/tests/crm-parity.test.js` | `403-04`, `CL-F01` | Custom roles cannot escalate to Master Admin (`roles:manage` guard). |
| Donor / financial privacy | `maskRow()` & `requirePermission('crm:view_financials')` in `app/src/routes/admin/index.js` | `app/tests/rbac.test.js`, `app/tests/crm-parity.test.js`, `app/tests/follow-ups.test.js` | `403-04`, `CL-C07` | Server-side redaction prevents `giving_range` and financial notes from reaching Viewer/general CRM browsers. |
| CSV formula injection | `cell()` prefixing `= + - @ \t \r` with `'` in `GET /admin/crm/export.csv` (`app/src/routes/admin/index.js`) | `app/tests/crm-parity.test.js` (`'=CMD\|calc`) | `403-04`, `CL-C07` | Applied to all exported columns. |
| IDOR & numeric ID bounds | `toId()` / `crmStaff.id()` positive-integer validation; field ownership checks in `app/src/routes/api/field.js` | `app/tests/hostile.test.js` (`404` on non-numeric/missing IDs), `app/tests/field-sync.test.js` | `403-04` | Sequential integer IDs exist in admin URLs; server enforces role/ownership on every lookup. |
| Public draft & media gating | `cmsSections.js`, `publishable_media` view, `GET /api/public/media/:id` | `app/tests/consent.test.js`, `app/tests/hostile.test.js` (`404` on unconsented media) | `CL-C15`–`CL-C17` | Previously downloaded copies cannot be recalled after consent withdrawal. |
| Rate limiting & payload bounds | `app/src/middleware/rateLimit.js` (`publicFormLimiter` 5/10m, `loginLimiter` 30/15m), `express.json({ limit: '20kb' })` on `/api/inquiries` | `app/tests/hostile.test.js` (`413`/`429` on oversized/burst requests) | `403-04`, `CL-C10` | Rate limiter uses in-memory store per Node process (account lockout is DB-backed). |
| Least-privilege DB role | `app/src/db/bootstrap.js` (`applyGrants`), `docs/is402/roles_grants.sql` | `app/tests/security-roles.test.js`, `app/tests/bootstrap.test.js` | `404-06`, `402-08` | Runtime `srca_app` has no DDL, `TRUNCATE`, `audit_logs` `UPDATE/DELETE`, or `schema_migrations` access. |
| Append-only audit trail | `app/src/middleware/audit.js` + DB trigger/grants on `audit_logs` | `app/tests/rbac.test.js`, `app/tests/crm-contacts.test.js`, `app/tests/security-roles.test.js` | `403-04`, `CL-F03` | Log viewer (`/admin/governance`) is in open PR #58 (not yet merged to `main`). |

---

## 2. Application Threat Model (Concise)

1. **Public inquiry abuse & spam:** Attackers or bots flood `POST /api/inquiries` or inject formulas/scripts. **Controls:** Honeypot fields (`website`, `company_website`), `publicFormLimiter` (5/10m per IP), `20kb` JSON/urlencoded cap, parameterized SQL, HTML escaping in admin views, and CSV formula prefixing.
2. **Staff privilege misuse & session hijacking:** Compromised staff account, Viewer attempting writes, or Field Worker accessing `/admin`. **Controls:** `bcrypt` passwords, AES-256-GCM TOTP MFA with replay guard, `credential_version` session invalidation on password/MFA reset, `fieldOnlyGuard`, `requirePermission(...)`, and `readOnly` Preview-as-Role guard.
3. **Donor & financial data exposure:** Non-financial staff viewing `giving_range`, financial notes, or exporting CRM CSVs. **Controls:** Server-side `maskRow()` redaction and `requirePermission('crm:view_financials')` on `/admin/crm/export.csv` and financial notes.
4. **Unauthorized publication & consent withdrawal:** Unapproved field entries, unconsented photos, or withdrawn consent appearing publicly. **Controls:** `publishable_media` SQL view, `consent_website_ready()`, and immediate `is_public = FALSE` + `404` on `/api/public/media/:id` upon withdrawal (PR #27 expands per-item coverage).
5. **Stale approvals & concurrent writes:** Two staff members overwriting each other's edits or approving stale conflict versions. **Controls:** Optimistic `version_number` / `contact_version` / `expected_owner_id` checks returning `409 Conflict` (`field_entry_conflicts` blocks approval until resolved).
6. **Stored scripts (XSS):** Untrusted text rendered unescaped. **Controls:** 100% of `<%-` tags in `app/src/views/` are static `include(...)` calls; all dynamic values use `<%= %>` plus Helmet CSP nonces.
7. **Infrastructure boundary (externally owned):** VPC isolation, ALB HTTPS/TLS termination, RDS encryption/backups, IAM instance roles, Route 53 DNS, and SES domain verification are owned by infrastructure/ops (`docs/is404/`).

---

## 3. Secret Scrub & Dependency Audit Evidence

- **Secret scrub (`npm run scrub`):** Executed on `2026-12-01` against `origin/main` (`39bf5fe`) — **0 FAIL**, 12 WARN (all pre-existing synthetic placeholder phone/email strings in `docs/`). Zero real credentials, tokens, or `.env` files in Git.
- **Dependency audit (`cd app && npm audit --omit=dev`):** Executed on `2026-12-01` (Node `v24.19.0`, npm `11.17.0`, Windows):
  - **2 vulnerabilities reported (1 high, 1 critical):** `tar <=7.5.20` via `@mapbox/node-pre-gyp <=1.0.11` (install-time native addon helper for `bcrypt`).
  - **Risk assessment:** `tar` is an install-time transitive dependency used only during `npm ci` / native build, **not** invoked at runtime by the Express app on untrusted archives. No runtime HTTP/DB/auth package (`express`, `pg`, `helmet`, `bcrypt`, `otplib`, `multer`, `express-session`) had open advisories. Left pinned in `package-lock.json` rather than running `npm audit fix --force` to avoid breaking native `bcrypt` builds before freeze.
