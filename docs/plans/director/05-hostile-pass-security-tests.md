# 05 · Hostile-pass test suite + security control map

**Goal:** Automate the attacks faculty will try on the live site overnight Thursday, fix anything that fails, and publish one table that maps each control to code, test and rubric line.

**Serves:** IS 403 · IS 404 · Presentation
**Rubric lines:** 403-4 (auth, cookies, MFA, RBAC, app security; CL-C01, CL-C02, CL-F04 inputs) · 403-1 ("zero unhandled crashes on bad input", 403-14) · 403-5 (CL-C07 CSV admin-only, CL-C10 spam + 429, CL-C11 dedupe) · 403-6 (CL-C17 consent withdrawal) · 404-6 (least privilege) · P-6 (every teammate can explain the security layer)

**Type:** Code build (tests first; fixes only where a test fails), about 3–4 hours · **Suggested owner:** Parker (code owner) with a builder thread
**Timing:** Test file PR by **Wed 2 PM MT**. Fixes by **Thu noon**. Whole-team manual hostile pass on live **Thu 3–5 PM** uses `docs/SECURITY.md` as its checklist.

---

## Why it matters
- Trap #11 in the rubric: faculty will try bad input, duplicate emails, consent withdrawal, viewer edits and SQL injection on the live site. One crash or one viewer write is visible to every grader.
- The controls exist (CSRF, rate limits, RBAC, MFA, parameterized SQL, read-only preview), spread over about 20 test files. There is no single place that proves "we tried the attacks", and nothing for a judge to read.

## Current state (verified)
- Middleware: `app/src/middleware/{auth,csrf,permissions,rateLimit,readOnly,fieldOnlyGuard,audit}.js`. `/field` has a stricter CSP in `app/src/app.js`. HTTPS redirect is in `app.js` (`FORCE_HTTPS`, `/health` exempt). `/health` returns **503** when the DB is down (fixed in PR #9).
- Tests (`app/tests/`): rbac, auth-mfa, mfa-setup-race, password, password-revocation, consent, crm-intake, inquiry-form, inquiry-rules, triage, field-sync, live-stats, db-bounds, secrets, scram, bootstrap, predeploy-hook, ai-payload, ai-eval, pii-scrubber. Command center: 60/60 on Neon (Tue 8:15 AM).
- **Missing:** a hostile test sweep over every route; XSS checks on staff pages that render visitor text; oversized-body checks; a recorded `npm audit`; `docs/SECURITY.md`.
- Wider security hardening (helmet CSP everywhere, gitleaks hook, GitHub secret scanning) is in the D7 prompt on `docs/command-center-domains`. If a D7 thread is running, give it this plan as its first task instead of starting a second thread.

## Files to touch
- `app/tests/hostile.test.js` (new)
- `docs/SECURITY.md` (new)
- Fix-only edits in the one route or middleware file a failing test points at (each fix its own commit, with the test)

## Steps
1. **Route inventory:** generate the list of every `router.get/post/put/delete` in `app/src/routes/**` (grep) into a fixture so a new route without a hostile case fails a test ("route not covered").
2. **hostile.test.js** cases:
   - Signed out: every `/admin/*` → 302 to login; every `/api/field/*` → 401; password-only session (MFA not finished) can't reach `/admin`.
   - Viewer: every state-changing admin POST → 403 and the row is unchanged; CSV export → 403. Editor CSV → 403. Field worker → 403 on `/admin`, 403 on another worker's entry (IDOR).
   - Injection: `' OR 1=1 --`, `1; DROP TABLE users`, unicode and very long strings in every text field and id param (inquiry form, CRM notes, CMS draft, triage rule, user create, field entry) → 4xx or stored literally; DB still intact.
   - XSS: `<script>`/`<img onerror>` payloads in inquiry name/message, CRM note, field entry note → rendered escaped on CRM detail, review queue and public pages. Also grep for `<%-` with request or DB data and assert none outside known-safe includes.
   - Size: JSON and form bodies over the limit → 413, no crash; photo over the size/type limit → 400.
   - Spam/abuse: missing CSRF → 403; honeypot filled → no CRM row; inquiry and login rate limits → 429 with an accessible message (reset the limiter between tests).
   - Data: duplicate email → one contact; consent withdrawn → photo 404 and gone from `/api/public` map data; returned entry leaves public totals.
   - Errors: production-mode error page shows no stack trace; `/health` body has no DB host or error text.
3. Run `npm audit --omit=dev` in `app/`; record counts in `SECURITY.md`. Fix high/critical by upgrading; document any exception.
4. Fix each failing case in the smallest place, with the test in the same commit.
5. **`docs/SECURITY.md`:** table of control → file:line → test name → rubric line (403-4, 403-5, 403-6, 404-6, CL-F03, CL-F04). Short "known limits" list (rate limits per instance, single-AZ DB, AI off). This file is also the Q&A crib sheet for plan 13.

## Tests (Neon test DB only; the suite refuses `NODE_ENV=production` and RDS hosts)
- `npm test` green including `hostile.test.js`, run twice on a fresh test DB.
- Report exact test counts in the PR body.

## Acceptance criteria
- [ ] Every route in the inventory has at least one hostile case; the coverage check passes.
- [ ] No case produces a 500, a stack trace, an unescaped payload, or a write by an unauthorized role.
- [ ] `npm audit --omit=dev`: 0 high/critical, or a documented exception.
- [ ] `docs/SECURITY.md` maps every control to code + test + rubric line.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Route inventory + auth/RBAC hostile cases** · branch `plan05/s1-hostile-auth-rbac` · ~250 lines, tests only
- Goal: Inventory every route; coverage check; signed-out, password-only, viewer, editor-CSV, field-worker and IDOR cases.
- Files: `app/tests/hostile.test.js` (+ small fixture)
- Tests: Suite runs; failing cases are marked `todo` with an issue note rather than fixed here.
- Done when: Every route has at least one case; no app files changed.

**Slice 2 — Injection, XSS and size cases** · branch `plan05/s2-hostile-input` · ~250 lines, tests only
- Goal: SQLi/unicode/long strings in every text field and id; XSS payloads rendered escaped; 413 on oversized bodies; `<%-` audit.
- Files: `app/tests/hostile.test.js`
- Tests: As above.
- Done when: Input cases cover all write routes.

**Slice 3 — Abuse, data and error cases** · branch `plan05/s3-hostile-abuse-data` · ~200 lines, tests only
- Goal: CSRF missing, honeypot, 429 limits (isolated), dedupe, consent withdrawal, returned entry, prod error page, `/health` body.
- Files: `app/tests/hostile.test.js`
- Tests: Rate-limit tests isolated and stable over 3 runs.
- Done when: Abuse and data cases in place.

**Slice 4…n — One fix per failing case** · branch `plan05/s4-fix-<case>` · each ≤ ~100 lines
- Goal: Smallest fix for one failing case, removing its `todo`.
- Files: The single route/middleware file named by the test + `hostile.test.js`
- Tests: The case passes; full suite green.
- Done when: One defect closed per PR. Rebase after plan 01 if touching `admin/index.js`.

**Slice last — Security control map + audit record** · branch `plan05/s-last-security-md` · docs, ~150 lines
- Goal: `docs/SECURITY.md`: control → file:line → test → rubric; `npm audit --omit=dev` counts; known limits.
- Files: `docs/SECURITY.md`
- Tests: Every row's test name exists in the suite.
- Done when: Doc is usable as the Thursday hostile-pass checklist.

## Risks / conflicts
- Fixes may land in `admin/index.js`, shared with plans 01–03. Land the **test file first** (no app edits), then make fixes as tiny commits rebased after plan 01.
- Rate-limit tests can be flaky with the in-memory store; isolate them.
- Live hostile checks happen only in the Thursday manual pass, with labeled test data cleaned up through the UI.

## Out of scope
- AWS WAF, IAM or security-group changes (human AWS steps, listed in plan 12); GitHub settings; UI polish; merging the PR stack.
