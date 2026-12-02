# SR&C Application Security Control Map & Threat Model

**TL;DR:** Every application-layer security control in `app/` maps to a concrete route/middleware file, an automated test in `app/tests/`, and a rubric ID from `docs/rubric/`. Infrastructure controls (AWS VPC, ALB/TLS termination, RDS encryption/backups, IAM, Route 53, and SES DNS) are owned externally and documented in `docs/is404/`.

---

## 1. Control-to-Evidence Map

| Threat / Control | File / Route | Automated Test / Evidence | Rubric ID | Known Limitation |
| --- | --- | --- | --- | --- |
| SQL injection | Parameterized `$1, $2` queries across `app/src/routes/**`, `app/src/services/**` | `app/tests/hostile.test.js` (SQLi in public inquiry + CRM filters) | `403-08` | Dynamic `WHERE` clauses join fixed strings only (`crmFilters()`). |
| Stored / reflected XSS | EJS `<%= %>` escaping across all views; `app/src/app.js` Helmet CSP with per-response `cspNonce` | `app/tests/hostile.test.js` (script/img payload escaping); `app/tests/csp.test.js` | `403-08` | `style-src` still contains `'unsafe-inline'` today, for inline `style=""` attributes. Scripts use nonces. |
| CSRF protection | `app/src/middleware/csrf.js` (`_csrf` form field + `X-CSRF-Token` header) | `app/tests/hostile.test.js` (`403` on missing `_csrf`), `app/tests/rbac.test.js` | `403-08` | Relies on session cookie `SameSite=Lax` + CSRF token. |
| Authentication & MFA | `app/src/routes/auth/index.js`, `app/src/services/totpCrypto.js` (AES-256-GCM TOTP secrets, replay guard `009`), `011_credential_version.sql` | `app/tests/auth-mfa.test.js`, `app/tests/password.test.js`, `app/tests/hostile.test.js` (MFA-pending redirect) | `403-03`, `403-05`, `CL-C01` | MFA is on for staff accounts: `MFA_ENFORCED` defaults to `true` in `app/src/config/env.js`. It is skipped only when set to `false`, and then only for a user with no MFA set up. The production value of `MFA_ENFORCED` is not captured in the evidence in this repo. |
| RBAC & role isolation | `app/src/middleware/permissions.js`, `fieldOnlyGuard.js`, `readOnly.js` (Preview-as-Role) | `app/tests/rbac.test.js`, `app/tests/crm-parity.test.js` | `CL-C02`, `403-08` | Custom roles cannot escalate to Master Admin (`roles:manage` guard). |
| Donor / financial privacy | `maskRow()` & `requirePermission('crm:view_financials')` in `app/src/routes/admin/index.js` | `app/tests/rbac.test.js`, `app/tests/crm-parity.test.js` | `CL-C07`, `CL-C02` | Server-side redaction prevents `giving_range` and financial notes from reaching Viewer/general CRM browsers. |
| CSV formula injection | `cell()` prefixing `= + - @ \t \r` with `'` in `GET /admin/crm/export.csv` (`app/src/routes/admin/index.js`) | `app/tests/crm-parity.test.js` (`'=CMD\|calc`) | `CL-C07`, `CL-F03` | Applied to all exported columns. |
| IDOR & numeric ID bounds | `toId()` / `crmStaff.id()` positive-integer validation; field ownership checks in `app/src/routes/api/field.js` | `app/tests/hostile.test.js` (`404` on non-numeric/missing IDs), `app/tests/field-sync.test.js` | `403-08` | Sequential integer IDs exist in admin URLs; server enforces role/ownership on every lookup. |
| Public draft & media gating | `cmsSections()` in `app/src/routes/public/index.js`, `publishable_media` view (migrations 003, 008), `GET /api/public/media/:id` in `app/src/routes/api/public.js` | `app/tests/consent.test.js`, `app/tests/hostile.test.js` (`404` on unconsented media) | `CL-C15`–`CL-C17` | Previously downloaded copies cannot be recalled after consent withdrawal. |
| Rate limiting & payload bounds | `app/src/middleware/rateLimit.js` (`publicFormLimiter` 5/10m, `loginLimiter` 30/15m), global body parsers in `app/src/app.js` (200 KB forms, 1 MB JSON); per-field truncation in `app/src/routes/api/inquiries.js` (message 4000 chars, name 150) | `app/tests/hostile.test.js` (`4xx` on a 1.5 MB payload, `429` on burst requests) | `CL-C10`, `403-08` | Rate limiter uses in-memory store per Node process (account lockout is DB-backed). |
| Least-privilege DB role | `app/src/db/bootstrap.js` (`applyGrants`), `docs/is402/roles_grants.sql` | `app/tests/security-roles.test.js`, `app/tests/bootstrap.test.js` | `404-29`, `404-23` | Runtime `srca_app` has no DDL, `TRUNCATE`, `audit_logs` `UPDATE/DELETE`, or `schema_migrations` access. |
| Append-only audit trail | `app/src/middleware/audit.js` + DB trigger/grants on `audit_logs` | `app/tests/rbac.test.js`, `app/tests/crm-contacts.test.js`, `app/tests/security-roles.test.js` | `CL-F03` | Log viewer (`/admin/governance`) is in open PR #58 (not yet merged to `main`). |

---

## 2. Application Threat Model (Concise)

1. **Public inquiry abuse & spam:** Attackers or bots flood `POST /api/inquiries` or inject formulas/scripts. **Controls:** Honeypot fields (`website`, `company_website`), `publicFormLimiter` (5/10m per IP), global body limits (200 KB forms, 1 MB JSON, set in `app/src/app.js`) with per-field truncation, parameterized SQL, HTML escaping in admin views, and CSV formula prefixing.
2. **Staff privilege misuse & session hijacking:** Compromised staff account, Viewer attempting writes, or Field Worker accessing `/admin`. **Controls:** `bcrypt` passwords, AES-256-GCM TOTP MFA with replay guard, `credential_version` session invalidation on password/MFA reset, `fieldOnlyGuard`, `requirePermission(...)`, and `readOnly` Preview-as-Role guard.
3. **Donor & financial data exposure:** Non-financial staff viewing `giving_range`, financial notes, or exporting CRM CSVs. **Controls:** Server-side `maskRow()` redaction and `requirePermission('crm:view_financials')` on `/admin/crm/export.csv` and financial notes.
4. **Unauthorized publication & consent withdrawal:** Unapproved field entries, unconsented photos, or withdrawn consent appearing publicly. **Controls:** `publishable_media` SQL view, the `consent_withdrawn_unpublish()` trigger (migration 003), and immediate `is_public = FALSE` + `404` on `/api/public/media/:id` upon withdrawal (PR #27 expands per-item coverage).
5. **Stale approvals & concurrent writes:** Two staff members overwriting each other's edits or approving stale conflict versions. **Controls:** Optimistic `version_number` / `contact_version` / `expected_owner_id` checks returning `409 Conflict` (`field_entry_conflicts` blocks approval until resolved).
6. **Stored scripts (XSS):** Untrusted text rendered unescaped. **Controls:** 100% of `<%-` tags in `app/src/views/` are static `include(...)` calls; all dynamic values use `<%= %>` plus Helmet CSP nonces.
7. **Infrastructure boundary (externally owned):** VPC isolation, ALB HTTPS/TLS termination, RDS encryption/backups, IAM instance roles, Route 53 DNS, and SES domain verification are owned by infrastructure/ops (`docs/is404/`).
8. **Lost or stolen field phone:** A field worker's phone holds entries, photos and consent names that have not synced yet, in the browser's IndexedDB (`app/field-app/js/db.js`). The field session lasts 14 days so that staff can work offline for days. **Controls:** the Field Worker role reaches `/field` and its own entries only (`fieldOnlyGuard`), never `/admin`, donor data or other workers' entries; an admin can deactivate the account or reset its password or MFA in Admin, Users, which ends the session on the next request (`credential_version`); signing out clears the cached identity. **Known limits:** unsynced data on the phone is not encrypted by the app and is never wiped automatically (a deliberate choice, so that no field entry is lost), and there is no remote wipe. The phone's own screen lock and storage encryption are the protection for that data, so staff should set a screen lock and report a lost phone the same day (this advice still has to go into the admin guide).
9. **Data leaking to an AI service:** Inquiry text could carry names, contact details or details about beneficiaries to a model provider. **Controls:** AI ships OFF (`ai_settings.ai_enabled` is false by default), so no model call is made today. When an admin turns triage on, the model sees only the allowlisted payload from `sanitizeInquiryForAI()` (`app/src/services/ai/piiScrubber.js`): no names, emails, phone numbers or links. A second check (`containsPII()` in `app/src/services/ai/bedrock.js`) blocks the call if anything personal is still in the payload, and the inquiry falls back to the rules. Field entries, beneficiary records and photos are never sent to a model; reply drafts and donor updates on `main` are built from templates and approved database rows. Calls go to Amazon Bedrock through the server's own AWS role, so there is no API key to leak, and nothing a model writes is sent or published without a staff member approving it. The payload is categories and counts only, so the visitor's free-text message is not sent. **Known limit:** model-written reply drafts (open PR #119, off by default) would add a second path and must keep the same allowlist.

---

## 3. Secret Scrub & Dependency Audit Evidence

- **Secret scrub (`npm run scrub`):** Run by James on `2026-12-01` against an earlier `origin/main` (`39bf5fe`); raw output not committed — **0 FAIL**, 12 WARN (all pre-existing synthetic placeholder phone/email strings in `docs/`). Zero real credentials, tokens, or `.env` files in Git.
- **Dependency audit (`cd app && npm audit --omit=dev`):** Run by James on `2026-12-01`, raw output not committed (Node `v24.19.0`, npm `11.17.0`, Windows, not the Node 22 the app uses):
  - **2 vulnerabilities reported (1 high, 1 critical):** `tar <=7.5.20` via `@mapbox/node-pre-gyp <=1.0.11` (install-time native addon helper for `bcrypt`).
  - **Risk assessment:** `tar` is an install-time transitive dependency (used during `npm ci` / native build, which also runs on the server at deploy time), **not** invoked at runtime by the Express app on untrusted archives. No runtime HTTP/DB/auth package (`express`, `pg`, `helmet`, `bcrypt`, `otplib`, `multer`, `express-session`) had open advisories. Left pinned in `package-lock.json` rather than running `npm audit fix --force` to avoid breaking native `bcrypt` builds before freeze.

---

## 4. Honest Status

- Email dispatch is OFF in production and SES is in sandbox, so no email is sent from production today.
- `style-src` in the CSP still contains `'unsafe-inline'`.
- MFA is on for staff accounts by default (`MFA_ENFORCED=true`). The production setting was not verified here.
- The audit log viewer is not on `main` yet (open PR #58).
