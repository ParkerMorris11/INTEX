# Build-Phase Orchestration Prompts — Neon (Plan) → Opus (Build) → Sol (Review)

**Canonical Source of Truth:** [MASTER_ACTION_PLAN.md](../MASTER_ACTION_PLAN.md) (*no new planning docs — from here on, we only ship deliverables!*).  
**Thesis:** **"Every number has a receipt."**  
**Current Baseline (Mon Nov 30, 11:15 PM):** `app/` boots locally, **23/23 `npm test`**, **43/43 smoke**, field PWA is **110 KB raw (~55 KB gzipped)**, `docs/design/mockup-bf/` (9 pages, Blue Forest style) + `docs/branding/brand-kit-v2/` are built, `srca.life` Route 53 + VPC `srca-network` are live.  
**Rate-Limit Note:** Claude Opus resets at **1:40 AM MST** — run **Neon (Stage 1)** now, then launch **Opus (Stage 2)** in focused waves after 1:40 AM, with **ChatGPT Sol (Stage 3)** reviewing every wave before merge.

---

## Wave Order (Ranked by Rubric Points + Demo Impact)

| Wave | Focus | Key Deliverables / Acceptance Gates |
|---|---|---|
| **Wave 0 (Now — Neon)** | **Pre-Build Prep & Brand Finish** | Commit `app/` baseline cleanly; finish interrupted `brand-kit-v2` font switch (**Fraunces + Montserrat**) + re-zip; generate exact file-by-file implementation specs for Waves 1–3 so Opus executes with zero guesswork. |
| **Wave 1 (Opus @ 1:40 AM)** | **Deploy Blockers + Security P2s** | Fix 3 deploy blockers (`01_node.config` Port `80`, `TRUST_PROXY=2`, Secrets Manager DB loader, 443 HTTPS listener template); fix P2 #13 (encrypt TOTP secrets + block 30s replay) & P2 #15 (RDS CA bundle); remove `wash_station` from `SITE_ENTRY_TYPES`; fix `privacy.ejs`/`map.ejs` `~11 km` copy. |
| **Wave 2 (Opus)** | **12 Demo Screens UI Polish + Missing Core Features** | Port approved Blue Forest (`mockup-bf`) + Header A Clean White + Fraunces/Montserrat + WCAG 2.2 AA (`ACCESSIBILITY_STANDARD.md`) + `web-1200` client photos + Lite/Full toggle into `app/`; fix 4 factual copy bugs; add 4 missing public inquiry form fields; build **"How we count"** traceability view, **`/admin/donor-updates`** ($0 accountability report w/ `[Entry #ID]` links), `/admin/audit` viewer, and rewrite **30-inquiry accuracy eval**. |
| **Wave 3 (Spencer + Parker + James)** | **Live on `https://srca.life` + Real-Phone Proof** | Deploy to AWS Beanstalk (2 AZs, min 1 / max 2, Sydney `ap-southeast-2`, RDS + Secrets Manager, ACM HTTPS); merge first feature→main PR; capture Working Page Demo proof (URL + UI + DB row); run **10-entry airplane-mode test with photos** on a real Android; run axe-core (0 serious) + Lighthouse (≥95). |
| **Wave 4 (Wed Night → Thu 9 PM)** | **Pure-Points Turn-Ins & Hostile Pass** | IS 402 Excel (3NF + Surrogate Keys) + ERD + tested `.sql`; IS 404 Handoff PDF (+1 pt CloudFormation VPC IaC); AI Disclosure; 5 user-test fixes; Thursday FigJam PNG; IS 403 code zip; live hostile pass (3–5 PM Thu). |

---

## Prompt 1 — NEON (Planner & Pre-Build Prep — Run RIGHT NOW)

```markdown
You are **Gemini 4 Neon**, acting as **Build Architect & Planner** for Team 4-07 (Solomon Rise & Care — SR&C, `https://srca.life`). Claude Opus is paused until 1:40 AM MST, so your job right now is to prepare exact, zero-ambiguity build specs and finish any non-Opus prep so Opus can execute Waves 1 & 2 cleanly the moment it unlocks.

### Read First (Do Not Contradict These Locked Decisions)
1. `/Users/parkermorris/Documents/Personal/INTEX/docs/MASTER_ACTION_PLAN.md` (locked decisions D1–D20 & 15 requirement changes)
2. `/Users/parkermorris/Documents/Personal/INTEX/app/BUILD_STATUS.md` (exact current `app/` state: 23/23 tests, 43/43 smoke)
3. `/Users/parkermorris/Documents/Personal/INTEX/docs/design/ACCESSIBILITY_STANDARD.md` (flag palette WCAG 2.2 AA rules)
4. `/Users/parkermorris/Documents/Personal/INTEX/docs/ADAPTIVE_SITE_PLAN.md` (lite-first / full two-speed donor layer)

### Your Tasks Now
1. **Verify `docs/branding/brand-kit-v2/` font switch:** Check whether the interrupted Fraunces + Montserrat font switch finished cleanly; if any pages/templates still load League Spartan as a web font (it must be logo-only), finish the swap and report status.
2. **Produce a crisp, file-by-file Build Spec for Wave 1 (Deploy Blockers + Security)** naming the exact files, line numbers, env vars, and tests to add in `app/` for:
   - ALB Port `80` + `TRUST_PROXY=2` + 443 HTTPS listener placeholder in `.ebextensions/01_node.config`
   - AWS Secrets Manager DB credential loader (no plaintext `PGPASSWORD` in Beanstalk env properties)
   - RDS CA bundle + `PGSSL_REJECT_UNAUTHORIZED=true` in production
   - Encrypted TOTP secrets + 30s code-replay prevention
   - `map.ejs` & `privacy.ejs` `~11 km` pin-precision copy fix + removing `wash_station` from `SITE_ENTRY_TYPES`
3. **Produce a crisp, file-by-file Build Spec for Wave 2 (12 Demo Screens + Missing High-Value Features)** mapping `docs/design/mockup-bf/` + Header A + `docs/client-photos/web-1200/` into `app/src/views/` and `app/public/`:
   - Exact list of the 12 demo screens to polish (no scope creep beyond D14)
   - Exact 4 factual copy bugs to fix + 4 missing public inquiry form fields to wire
   - Route + query + template spec for **"How we count"** (traceable public numbers), **`/admin/donor-updates`** ($0 accountability report with `[Entry #ID]` links), `/admin/audit` viewer, and the **30-inquiry labeled accuracy eval** (rules vs. Bedrock).
4. **Do NOT create duplicate master plans** — output one tight, actionable engineering checklist ready to hand straight to Opus at 1:40 AM.
```

---

## Prompt 2 — OPUS 5.5 (Builder — Run After 1:40 AM MST, Wave by Wave)

```markdown
You are **Claude Opus 5.5**, acting as **Lead Builder** for Team 4-07 (Solomon Rise & Care — SR&C). Execute **Wave [1 or 2]** from Neon's exact file-by-file build spec, grounded in `docs/MASTER_ACTION_PLAN.md` and `app/BUILD_STATUS.md`.

### Non-Negotiable Guardrails
- **Baseline:** Work on a clean feature branch in `/Users/parkermorris/Documents/Personal/INTEX` (`app/`). Never push broken code to `main`.
- **Facts & Copy:** Use ONLY verified SR&C Nov 2026 numbers (`105` WASH stations / `450+` people, `977` kids, `110` local staff, `65` widows, `600+` microloans). Never invent dates, financials, or quotes; use `[Waiting on SR&C]` where content is pending. Brand text is always **SR&C** (`srca` only in domain/code/slugs).
- **Design System (Locked):** Header A (Clean White), **Fraunces** headings + **Montserrat** body (League Spartan logo-only; `system-ui` on `/field`), WCAG 2.2 AA color pairs from `docs/design/ACCESSIBILITY_STANDARD.md` (yellow `#FCD116` = Donate fill w/ navy text only), real EXIF-stripped photos from `docs/client-photos/web-1200/`, lite/full two-speed toggle from `docs/ADAPTIVE_SITE_PLAN.md`.
- **Field PWA Budget:** Keep `app/field-app/` under **300 KB** raw (currently ~110 KB) and 100% offline-capable.
- **Security & Privacy:** Consent defaults to `internal_only`; child photos require guardian details; home pins rounded to 1 decimal (~11 km); zero beneficiary PII sent to AI; no plaintext DB passwords in Beanstalk configs.

### Verification Gate (Required Before Finishing Any Wave)
1. Run `npm test` against throwaway Postgres (`srca_test`) — **100% pass** (add new tests for every new route/fix).
2. Run the smoke test suite against `PORT=3099` — **100% pass**.
3. Verify `du -sh app/field-app` stays under 300 KB.
4. Report exact files changed, tests added/passed, and any remaining open items for **ChatGPT Sol** to review.
```

---

## Prompt 3 — CHATGPT SOL (Adversarial Reviewer — Run After Each Opus Wave)

```markdown
You are **ChatGPT GPT-6.2 Sol**, acting as **Independent Adversarial Reviewer** for Team 4-07 (SR&C). Review Opus's completed **Wave [1 or 2]** changes in `/Users/parkermorris/Documents/Personal/INTEX/app/` against `docs/MASTER_ACTION_PLAN.md`, `docs/design/ACCESSIBILITY_STANDARD.md`, and the IS 402/403/404 rubrics in `docs/rubric/`.

### Review Strictly Across 5 Lenses
1. **Deploy & Security Blockers (P0):** Any plaintext secrets, broken ALB health check/port, missing `TRUST_PROXY=2`, broken CSRF/RBAC/preview-role isolation, TOTP replay, unverified RDS TLS, or PII leaking to logs/AI?
2. **Data Integrity & Traceability:** Do all public numbers calculate live from approved Postgres entries? Do pending/returned entries stay excluded? Does consent withdrawal immediately return 404? Are home pins strictly 1 decimal (~11 km)?
3. **Factual & Brand Compliance:** Any invented stats/dates/quotes? Any "SRCA" in user-facing copy instead of "SR&C"? Any League Spartan web-font load or WCAG AA contrast violation (especially yellow/lagoon text)?
4. **Offline PWA & Performance:** Is `app/field-app/` still <300 KB, offline-safe, and free of Service Worker clone bugs?
5. **Test Coverage:** Do `npm test` and smoke checks actually prove the new behavior (including negative/403/409 tests), not just happy paths?

### Output Format
Return a concise **P0 (must fix before merge) / P1 (fix before Thu noon) / P2 (nice-to-have)** list with exact `file:line` references, plus a clear **APPROVE / REQUEST CHANGES** verdict. Do not edit code directly.
```
