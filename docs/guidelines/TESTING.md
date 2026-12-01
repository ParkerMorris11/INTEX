# Testing: what we run, how, and what it proves

**TL;DR**
- One command before every PR: `cd app && TEST_DATABASE_URL=<throwaway db> npm run check` → must end in **`check: PASS`**.
- Tests are Node's built-in `node --test` against a **throwaway** Postgres (local or Neon test). **Never RDS, never the demo DB.**
- Real gaps, stated honestly: no automated XSS-payload test, no SQL-injection-payload test, no 429 test on login or the public form, and the field app's browser side (IndexedDB, service worker) is only checked by hand.

No new test stack. Don't add Jest, Mocha, Vitest, Playwright, Cypress or similar.

---

## 1. Layers

| Layer | Command (from `app/`) | Needs | Proves |
|---|---|---|---|
| Static gate | `npm run check -- --no-tests` | `npm ci` | JS syntax, EJS compiles, no secrets, AI eval floors, rubric JSON valid |
| In-process route tests | `npm test` | throwaway Postgres | Real app on a random port, real sessions/MFA/CSRF/RBAC/SQL. Nothing mocked except email (logged) and photos (stored in Postgres) |
| Full gate | `npm run check` | throwaway Postgres | Static gate + `npm test`. **Required for every PR** |
| AI triage eval | `npm run eval:ai` | `npm ci` only | Rules-engine accuracy on 30 labeled inquiries + PII-leak count. See [EVALS.md](EVALS.md) |
| Live smoke | `npm run smoke` | a running app | `/health` + DB up, key pages, CSP header (HSTS on HTTPS), login reaches MFA |
| Accessibility | `node scripts/a11y-audit.js`, `node scripts/a11y-keyboard.js` | Chrome + `npm i --no-save puppeteer-core axe-core` | axe WCAG 2.2 AA scan of 17 public URLs; keyboard focus visibility |
| PWA offline | manual (section 5) | real Android phone | The 10-entry airplane-mode test `CL-D11` |

## 2. Test database

The suite **writes and approves rows**. Use a database you can throw away.

**Local (this Mac, Homebrew `postgresql@16`):**

```bash
cd app
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8          # Postgres crashes on this Mac without it
PG=/opt/homebrew/opt/postgresql@16/bin
$PG/initdb -D .localpg/data -U postgres -A trust --encoding=UTF8     # first time only
$PG/pg_ctl -D .localpg/data -o "-p 54329 -k /tmp" -l .localpg/pg.log start
$PG/createdb -h /tmp -p 54329 -U postgres srca_test                  # first time only
export TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test
```

**Password auth gotcha.** `bootstrap.test.js` checks that a wrong password for the app role is refused. With `-A trust` for every role, that one test fails ("Missing expected rejection"). Make TCP logins for non-superusers use passwords, then reload:

```
# .localpg/data/pg_hba.conf
local all all              trust
host  all postgres 127.0.0.1/32 trust
host  all all      127.0.0.1/32 scram-sha-256
host  all all      ::1/128      scram-sha-256
```
`$PG/pg_ctl -D .localpg/data reload`

**Another agent's checkout?** Don't start, stop or reuse its cluster. `initdb` your own under a scratch folder on a different port (e.g. `54339`, with `-k /tmp` because the socket path must be under 104 bytes).

**Neon (dev/test only):** a Neon *test* branch works the same way: put its URL in `TEST_DATABASE_URL` from your password manager or secret store. Never paste it into a file, a log or a PR. Neon is never production.

**Never:** RDS (`srca-db`) or the demo DB graders see. The suite refuses any `amazonaws.com` / `.rds.` URL unless `ALLOW_REMOTE_TEST_DB=1`. Don't set that.

`npm test` alone accepts `TEST_DATABASE_URL` or `DATABASE_URL` (`TEST_DATABASE_URL` wins). **`npm run check` is stricter**: it only uses `TEST_DATABASE_URL`, strips `DATABASE_URL` from the test run, and accepts only (a) a local host (`127.0.0.1`, `localhost`, `::1`) with `test` in the database name, or (b) the one remote host named exactly in `CHECK_TEST_DB_HOST` (your Neon test branch), not a prod/demo-looking DB name. It refuses RDS/AWS hosts, `ALLOW_REMOTE_TEST_DB`, and `NODE_ENV=production`, and never prints the URL. The suite migrates the DB and seeds it if it has no roles. You don't have to.

## 3. Running tests

```bash
cd app
npm test                                   # all files, one at a time (live-stats compares totals)
node --test tests/rbac.test.js             # one file (env vars as above)
node --test --test-name-pattern="CSV export" tests/rbac.test.js   # one test by name
KEEP_TEST_DATA=1 npm test                  # keep the rows a test made, to inspect them
```

Last full run on a fresh DB: **94/94 pass** (21 files, Dec 1 2026).

Failure decoder: `Set DATABASE_URL ...` → export the URL · `ECONNREFUSED` → Postgres isn't running · `Role "..." is missing` → use a fresh DB · `Missing expected rejection` in `bootstrap.test.js` → see the pg_hba gotcha above.

## 4. `npm run check`

`app/scripts/check.js`. Runs every step even after a failure, then prints a summary.

| Step | What | Fails when |
|---|---|---|
| `syntax` | `node --check` on every `.js` in `app/` (git-tracked + new) | any parse error |
| `templates` | compiles every `.ejs` with the installed `ejs` | broken `<% %>` tags |
| `scrub` | `scripts/scrub-check.js`: working tree **and** staged copies (prints `file:line kind [worktree/staged]`, **never** the match) | any secret anywhere; personal data in `app/` (docs only WARN). Only whole placeholders (`<...>`, `${VAR}`, `changeme`...) are exempt; synthetic test values are exact line-hash exceptions in `ALLOWED_LINES` |
| `ai-eval` | `evaluate_ai_triage.js` rules engine, no AWS | PII hits > 0, or accuracy below the floors in [EVALS.md](EVALS.md) |
| `rubric` | `eval_rubric.js --validate` | scorecard JSON broken, weights ≠ 100, unknown rubric ID |
| `tests` | `npm test` against an approved `TEST_DATABASE_URL` (above) | no approved test DB; any test fails, is cancelled or todo; any skip not in `EXPECTED_SKIPS` (empty today); counts unreadable. **SKIP** only with `--no-tests` |

`check: PASS` = everything ran and passed, 0 skips. `check: PARTIAL` = only with `--no-tests`; **not** enough for a PR. `check: FAIL` (exit 1) = anything else, including no test DB. Syntax and template errors print only `file:line ErrorClass`; open the file to see the cause.

## 5. Field PWA (offline)

**Automated (server side), `tests/field-sync.test.js`:**
- Same `client_submission_id` sent twice → one row; the repeat answers `200 duplicate` (no duplicates on retry).
- Another user can't claim someone else's `client_submission_id`.
- A `PUT` with an old version → `409` and both copies saved in `field_entry_conflicts`; retries don't add rows.
- The review queue shows the Conflict badge, blocks approval, and "Keep server version" resolves it; "Keep mine" from the phone resolves it as `kept_phone`.
- Field workers can't see or edit each other's entries.
- Plus `live-stats.test.js` (pending entries never count; approve adds, return subtracts) and `consent.test.js` (photo consent, withdrawal → 404).

**Not automated:** the browser outbox (IndexedDB), the service worker cache, photo compression and resumable upload. These need the manual test.

**Manual 10-entry airplane-mode test (`CL-D11`, demo centerpiece):**
1. On a real, cheap Android, open `https://<site>/field`, sign in, install to home screen. Let it load once online.
2. Turn on **airplane mode**. Force-close and reopen the app; it must still open.
3. Record **10 entries, each with a photo** and consent (mix: school-fee receipt, water station, people served).
4. Write down the 10 entries (type + a short note) so you can match them later.
5. Turn airplane mode **off**. Leave the app open until the outbox shows 0 waiting.
6. In `/admin` review queue: **exactly 10 new entries, 10 photos, 0 duplicates, 0 missing.**
7. Approve one; the home page number goes up by exactly that entry's amount.
8. Record it (screen recording or photos) for the IS 401 Thursday PNG and the demo backup.

Also check on that phone: first load of `/field` **< 1 MB** transferred and readable **< 5 s on Slow 3G** (desktop DevTools throttling is fine for the numbers).

## 6. Live smoke

```bash
cd app
npm run smoke                                   # default BASE_URL=http://localhost:3000
BASE_URL=https://srca.life npm run smoke        # live; read-only apart from one sign-in attempt
SMOKE_EMAIL=... SMOKE_PASSWORD=... BASE_URL=https://srca.life npm run smoke   # also checks login reaches MFA
```
The password is never printed. Run live smoke only after a deploy Parker approved.

## 7. Coverage map: security and correctness

| Area | Covered by (file → test) | Gap (honest) |
|---|---|---|
| **Authentication / MFA** | `auth-mfa.test.js` (setup, trusted vs new browser, same answer for wrong password and unknown email, code replay refused, TOTP secret encryption); `mfa-setup-race.test.js`; `password.test.js`; `password-revocation.test.js` (old sessions die) | none known |
| **Authorization / RBAC** | `rbac.test.js` (Viewer 403 on all 8 CRM POSTs, CSV admin-only, Field Worker 403 on `/admin`, no Master escalation 5 ways, Preview-as-Role blocks writes and can't read up, MFA reset/deactivate end sessions); `field-sync.test.js` (cross-worker 403); `password.test.js` (reset can't escalate) | New routes must add their own 403 case. Nothing enforces that automatically |
| **Input validation** | `inquiry-rules.test.js` (consent required in HTTP and in the DB, org/giving range/program rules); `inquiry-form.test.js`; `crm-intake.test.js`; `triage.test.js` (missing consent/email → refused, honeypot); `consent.test.js` (child photo needs guardian) | No fuzzing of IDs/query params for 500s (`403-14`); manual probe with bad IDs before Thursday night |
| **SQL injection** | Prevention, not tests: all queries use `pg` placeholders (`$1`). Dynamic filters (`crmFilters()` in `src/routes/admin/index.js`) only join fixed SQL strings and push values to `params` | **No test sends an injection payload.** Reviewers must reject any `${userInput}` inside SQL. Grep before PR: `grep -rn 'query(\`' app/src` and read each template |
| **CSRF** | Every test posts a real token (`helpers/client.js`); `password.test.js:56` proves a POST **without** a token → 403 | Only one explicit no-token test. Not every route has its own |
| **XSS** | EJS `<%= %>` escapes output; no raw `<%- %>` outside `include()` in `src/views` today; `helmet` CSP (smoke checks the header); `cms.test.js` compares escaped output | **No test submits `<script>` (e.g. in an inquiry) and checks the CRM page escapes it.** Good first test to add |
| **Rate limits** | `password.test.js` (change password → 429, lockout); limiters in `src/middleware/rateLimit.js` (login 30/15 min, public form 5/10 min, API) | **No 429 test for login or the public form.** Tests deliberately spread fake IPs to avoid the limits |
| **Sessions / cookies** | `password-revocation.test.js` (old sessions refused); `rbac.test.js` (reset/deactivate end sessions); smoke checks CSP + HSTS | **No automated check of `HttpOnly`/`Secure`/`SameSite` on the session cookie** (`403-05`). Check in DevTools on the live site |
| **Secrets loading** | `secrets.test.js` (Secrets Manager path, fail-fast, TLS to RDS, nothing in EB config); `bootstrap.test.js` (never prints a secret); `npm run scrub` | none known |
| **Public numbers** | `live-stats.test.js`; `consent.test.js` | none known |
| **AI** | `ai-payload.test.js`, `pii-scrubber.test.js`, `ai-eval.test.js`, `npm run eval:ai` | Bedrock itself never runs in tests (AI ships off). See [EVALS.md](EVALS.md) |
| **Accessibility** | `scripts/a11y-audit.js`, `scripts/a11y-keyboard.js` (manual, need Chrome) | Not in `npm test`; `/admin` pages aren't in the default axe list |

Closing a gap is its own small PR with its own rubric tag (most are IS 403 `403-08` / `403-14`). Don't fold them into feature PRs.
