# INTEX D7 · Security, email + ops handoff

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **403-10, 404-6, Collab-03**. Human owner: **Parker, Spencer (backup restore)**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Make the app's security top notch (Parker, Dec 1) and cover the ops rubric lines with real code, tests and docs. Every AWS or GitHub-settings step is written down for Parker, never run. Due **Wed 9 PM / Thu noon MT**. **Start only after PRs #2–#9 merge**, in a fresh T3 worktree on `d7/security-ops`, based on `feature/app-scaffold`.

## Files you own
`app/src/middleware/security*` (or wherever helmet, rate limit and CSRF are wired; create the files if needed), `app/src/app.js` (only the middleware wiring lines), `app/tests/hostile.test.js`, `app/tests/security*.test.js`, `.gitleaks.toml`, `.githooks/` or the hook installer script, `docs/SECURITY.md`, `docs/ops/`.
**Not yours:** `.ebextensions/` and deploy scripts (Wave 0), `app/src/db/migrations/` (D3; ask under "Blocked / needs" if a grant change needs a migration), public views and CSS (D4), admin views (D3).

## Security tasks (all required)
1. **GitHub secret scanning + push protection:** check the current state read-only (`gh api repos/ParkerMorris11/INTEX --jq .security_and_analysis`). Write the exact steps for Parker to enable both (Settings → Code security) in `docs/SECURITY.md`. Don't change repo settings yourself. Note the open alert on `tools/dashboard/test/util.test.js` (a fake fixture, now built at runtime) for Parker to close as "used in tests".
2. **gitleaks pre-commit hook:** add `.gitleaks.toml` (allowlist only test fixtures that are built at runtime) and a versioned hook (`.githooks/pre-commit`, plus an `npm run hooks:install` that sets `core.hooksPath`). Document the brew install. Run `gitleaks detect` on the full history and record the result (fake fixtures expected, no real secrets).
3. **`npm audit` clean:** 0 high or critical in `app/`. Fix by upgrading. If a fix is impossible, document the exception with its reason.
4. **helmet with strict CSP + HSTS:** `default-src 'self'`, no `unsafe-inline` for scripts (nonce or external files), an explicit allowlist for the fonts and map tiles the app really uses, `frame-ancestors 'none'`, HSTS max-age ≥ 1 year with includeSubDomains (production only), Referrer-Policy and X-Content-Type-Options. Check that the public, admin and field pages still render (no CSP console errors).
5. **Rate limits:** login (for example 5 tries per 15 min per IP + username, with lockout messaging that doesn't reveal whether the account exists), MFA verify, password reset and the public inquiry form (POST). Return 429 with an accessible message.
6. **CSRF protection** on every state-changing form and fetch (session-bound token, double-submit or synchronizer). The field PWA sync API uses the same scheme or a documented equivalent.
7. **Session cookie flags:** `httpOnly`, `secure` in production (trust proxy behind the ALB), `sameSite=lax` or `strict`, a sensible `maxAge` and idle timeout, session ID regenerated at login and MFA, destroyed at logout.
8. **MFA checks:** staff can't reach any admin route before completing MFA, MFA can't be skipped by hitting URLs directly, TOTP brute force is rate-limited, and recovery or reset doesn't bypass MFA. Prove it with tests.
9. **Least-privilege `srca_app`:** prove with a test against the Neon test DB that the app role can't run DDL, can't `DROP` or `TRUNCATE`, and can't read tables it doesn't need. Document the grants. If grants need changing, write the exact SQL under "Blocked / needs" (D3 or Wave 0 applies it).
10. **Input validation:** a server-side validation review of every route that takes input (types, lengths, enums, emails, ids), output encoding in EJS (no unescaped `<%-` with user data) and file-upload limits (type, size) for field photos.
11. **Hostile tests** (`app/tests/hostile.test.js`): bad input, oversized payloads, duplicate email, consent withdrawal, a viewer trying to edit, role escalation, IDOR on ids, SQL injection strings, XSS payloads in every text field, CSRF-missing requests, rate-limit trips and session fixation. Fix each real bug in a small separate commit.
12. **`docs/SECURITY.md`**, mapped to the rubric: a table of control → where it lives (file:line) → test that proves it → rubric line. Cover at least **IS403-02** (login controls staff access), **IS403-04** (cookies), **Admin-01/02/03** (secure login, MFA, 3 roles), **Sec-05** (HTTPS), **Sec-06** (RBAC), **Sec-07** (audit log), **Sec-08** (threat model), **Sec-12/13** (consent, data minimization) and the 403-10 security line. Link the STRIDE-lite threat model in `docs/ops/`.

## Ops tasks (after security)
13. `docs/ops/`: threat model (STRIDE-lite), build-vs-buy (CRM / CMS / email), admin guide, runbook (deploy, roll back, rotate secrets, restore), running-cost list.
14. Email: app code for the inquiry auto-reply + owner notification through an SES-compatible sender, off by default. Write `docs/ops/SES_SETUP.md` with SPF, DKIM and DMARC records for srca.life, for Parker to apply.
15. `docs/ops/BACKUP_RESTORE_TEST.md`: steps + evidence slots for Spencer's RDS restore test.
16. Scoped IAM policy JSON (instance profile limited to the two secret ARNs) as a doc, for Parker to apply.

## Acceptance
- `npm test` passes on Node 22 against the **Neon test DB**, hostile and security tests included. Report exact counts.
- `npm audit --omit=dev` shows 0 high or critical. `gitleaks detect` result recorded. No CSP errors on public, admin or field pages.
- `docs/SECURITY.md` maps every control to code + test + rubric line.
- No AWS command was run, and no GitHub setting was changed. Codex reviewed it (fix every P0/P1), and the PR is open.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.2-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d7/security-ops` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d7/security-ops` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D7` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
