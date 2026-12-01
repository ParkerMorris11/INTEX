# Opus 5.5 Execution Package — Reconciled Neon Build Specs + ChatGPT Sol Review

**Status:** Ready for Opus 5.5 at **1:40 AM MST** (after Claude's 5-hour rate limit resets).  
**Source Reports Synthesized:**
1. **Wave 1 (Deploy Blockers, Security, IS 402/404):** [DEPLOY_SECURITY_IS402_404_SPEC.md](lanes/DEPLOY_SECURITY_IS402_404_SPEC.md)
2. **Wave 2 — Lanes 1–3 (Brand, Adaptive, Public Core, Map, "How We Count", Inquiries):** [LANES_1_2_3_PUBLIC_SPEC.md](lanes/LANES_1_2_3_PUBLIC_SPEC.md)
3. **Wave 2 — Lanes 4–5 (Admin Portal, Donor Report, Audit, Field PWA, 30-Inquiry Eval):** [LANES_4_5_ADMIN_FIELD_SPEC.md](lanes/LANES_4_5_ADMIN_FIELD_SPEC.md)
4. **Adversarial Pre-Build Audit (9 P0/P1 Amendments):** [SOL_BUILD_PLAN_R2_REVIEW.md](SOL_BUILD_PLAN_R2_REVIEW.md)

**Baseline:** PR #1 (`https://github.com/ParkerMorris11/INTEX/pull/1`, `feature/app-scaffold → main`), **23/23 tests**, **43/43 smoke**, ALB `Port: "80"` & `TRUST_PROXY: "2"` already fixed in `.ebextensions/01_node.config`.

---

## 1. Mandatory Reconciliations (Sol Amendments Applied to Neon Specs)

Opus MUST apply these **6 binding overrides** across the three lane specs so there are zero cross-lane collisions:

1. **Migration Numbering (P0):**
   - Wave 1 owns **`009_totp_hardening.sql`** (`totp_secret TEXT`, `totp_last_used_step BIGINT`).
   - Lane 4's migration MUST be named **`010_r2_updates.sql`** (NOT `009_r2_updates.sql`), with matching idempotent inserts in `01_reference.sql` so both fresh (`empty → migrate → seed`) and upgraded (`pre-R2 → migrate` without reseed) DBs succeed.
2. **CSS Token Compatibility (P0):**
   - Lane 1's `tokens.css` MUST preserve legacy aliases (`--focus-halo`, `--green-2`, `--max-width`, `--shadow`, and existing `--space-4: 1.5rem` — use `--sp-*` for any new 4px spacing scale) until all legacy views are migrated.
3. **`/how-we-count` Reconciliation & Privacy Contract (P0):**
   - Do **NOT** cap `/how-we-count` at `LIMIT 50` without pagination/lookup — support paginated receipts **plus** direct entry lookup (`?entry=<id>`) so every `[Entry #ID]` link from `/admin/donor-updates` resolves even past page 1.
   - Use one shared contributor query matching `public_impact_stats` (WASH units + people paired; staff explicitly labeled as **latest approved snapshot per project**, not a sum; explicit `widows` → `#metric-food` anchor mapping).
   - Keep household row details/notes/costs/photos private in public evidence; gate any SBD→USD monetary column in `/admin/donor-updates` behind `crm:view_financials` (default report is read-only, non-financial, print-friendly).
4. **Inquiry Form Field Names & Redirect Allowlist (P0):**
   - Use **plain repeated field names** `pillars` and `support_types` (NOT bracketed `support_types[]`) so HTML forms match the existing server handler and tests.
   - Allowlist `backTo` redirect paths strictly to `/get-involved/...` and `/contact`; never put PII in query strings on validation errors.
5. **Tuesday Deploy Gate & 12-Screen Cap (P1):**
   - **Ship Wave 1 (known-good baseline + deploy blockers + MFA/privacy fixes) to `https://srca.life` FIRST on Tuesday** — never block Tuesday's live HTTPS URL on Wave 2's full UI redesign!
   - **Cut order if behind Tuesday 6 PM:** Cut Swiper/Lenis/GSAP animations → cut `/admin/projects` CRUD → cut non-demo page restyles **before** cutting evidence (`GET /how-we-count`, `/admin/donor-updates`, 10-entry real-Android airplane-mode test, 30-inquiry rules-vs-Bedrock eval, IS 402 workbook/ERD/SQL, IS 404 PDF).
   - **Photo Consent Rule:** Ship **only** cleared/non-identifying static photos on the public site — never ship unconsented faces behind a `<!-- consent pending -->` comment.
6. **Parallel Test Isolation (P0):**
   - Every wave/lane runs `npm test` against its own throwaway Postgres DB & port (`srca_test_w1`, `srca_test_l1`, etc.); the integrator runs the full `npm test` + 43-check smoke suite after every merge boundary.

---

## 2. Exact Execution Order (Starting 1:40 AM MST)

### Stage A — Wave 1: Deploy Blockers + Security + Privacy (Run FIRST, Merge → Deploy to `https://srca.life`)
Follow [DEPLOY_SECURITY_IS402_404_SPEC.md](lanes/DEPLOY_SECURITY_IS402_404_SPEC.md) + WASH privacy fix:
1. Add `app/src/config/loadSecrets.js` (`@aws-sdk/client-secrets-manager`) bootstrapped before `env.js`/`db.js` in `server.js`, `migrate.js`, and `seed.js` (`DB_SECRET_ARN` + `MIGRATE_SECRET_ARN`; zero plaintext `PGPASSWORD` in EB config; disable runtime-credential fallback for prod DDL).
2. Bundle `app/certs/rds-ap-southeast-2-bundle.pem` and share `buildSslConfig()` across `db.js`, `migrate.js`, and `seed.js` (`PGSSL_REJECT_UNAUTHORIZED` defaults to `isProduction`).
3. Add `infra/` and `*.md` to `app/.ebignore`; keep `01_node.config` `Port: "80"` & `TRUST_PROXY: "2"`; ready 443 HTTPS listener block for ACM ARN.
4. Implement **`009_totp_hardening.sql`** + `app/src/services/totpCrypto.js` (AES-256-GCM) + atomic `totp_last_used_step` replay guard in `routes/auth/index.js` + `resetMfa()` clear + updated `tests/auth-mfa.test.js`.
5. Ship WASH map privacy fix in Wave 1: remove `'wash_station'` from `SITE_ENTRY_TYPES` in `stats.js`, drop `people_served` from individual pin popups, and update `map.ejs`/`privacy.ejs` to `~11 km` household / `~1 km` business copy.
6. **Gate:** `npm test` 100% pass → **ChatGPT Sol reviews Wave 1 diff** → merge to `main` → **Spencer & Parker deploy Wave 1 to `https://srca.life`** (Tuesday 6 PM target / 11:59 PM hard gate).

### Stage B — Wave 2: 5 Disjoint Feature & UI Lanes (Branch Off Clean Wave 1 `main`)
Run **Lane 1** first to freeze shared CSS/layout/token contracts, then fan out **Lanes 2, 3, 4, 5** in parallel:
- **Lane 1 (Foundation, Brand, Adaptive, Auth):** Follow [LANES_1_2_3_PUBLIC_SPEC.md](lanes/LANES_1_2_3_PUBLIC_SPEC.md) §1 (with legacy CSS token aliases + consent-safe static photos only).
- **Lane 2 (Public Core & Map):** Follow [LANES_1_2_3_PUBLIC_SPEC.md](lanes/LANES_1_2_3_PUBLIC_SPEC.md) §2 (calm 70/20/8/2 palette, `GET /our-work`, `GET /how-we-count` reconciled service, accessible Leaflet + HTML table twin).
- **Lane 3 ("How We Count", Accountability, About, Businesses, Privacy, Inquiries):** Follow [LANES_1_2_3_PUBLIC_SPEC.md](lanes/LANES_1_2_3_PUBLIC_SPEC.md) §3 (plain `pillars`/`support_types` names, allowlisted `backTo`, 4 copy fixes + 4 form fields).
- **Lane 4 (Admin Restyle, Donor Fact Sheet, Audit Log, Preview UI):** Follow [LANES_4_5_ADMIN_FIELD_SPEC.md](lanes/LANES_4_5_ADMIN_FIELD_SPEC.md) §§1–2 using **`010_r2_updates.sql`** (defer `/admin/projects` CRUD if behind Tuesday 6 PM).
- **Lane 5 (Field PWA Polish + 30-Inquiry Eval):** Follow [LANES_4_5_ADMIN_FIELD_SPEC.md](lanes/LANES_4_5_ADMIN_FIELD_SPEC.md) §§3–4 (keep `app/field-app/` strictly `< 300 KB`, bump `sw.js` to `srca-field-v3`, build `inquiries_30_labeled.json` + `evaluate_ai_triage.js`).
- **Gate:** Integrator runs full `npm test` (23 original + `public-r2.test.js` + `r2-admin-field-ai.test.js`) + smoke suite + `du -sh app/field-app` → **ChatGPT Sol reviews Wave 2 diff** → merge & redeploy to `https://srca.life`.

### Stage C — Wave 3 & 4: Live Evidence & Pure-Points Turn-Ins (Wed–Thu 9 PM)
- **Wed 2 PM:** Real-Android **10-entry airplane-mode test with photos** against `https://srca.life` + backup video + Working Page Demo proof (URL + UI + DB row).
- **Wed–Thu Noon:** 1 real user feedback test + 5 fixes; axe-core (`0` serious/critical) + Lighthouse (`≥95` A11y) + Slow 3G raw-byte evidence.
- **Thu 3–5 PM:** Live hostile pass → 6 PM last fix → **9 PM target submission** (IS 402 Excel/ERD/`srca_init.sql`, IS 403 zip + URL, IS 404 PDF + CloudFormation VPC IaC +1 pt, AI Disclosure, Thursday FigJam PNG).
