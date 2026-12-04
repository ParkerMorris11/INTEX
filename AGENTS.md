# AGENTS.md: rules for every human and AI agent in this repo

Team 4-07 · SR&C (srca.life) · INTEX Fall 2026. **Everything due Thu Dec 3, 11:59 PM MT.** Present Fri Dec 4, 3:00–3:45 PM.

This file is the source of truth. `CLAUDE.md` only points here. If a plan, prompt or memory note disagrees with this file, this file wins, unless Parker says otherwise in writing.

## TL;DR (read this if nothing else)

1. **Stay on the stack**: Express 4, plain JavaScript, EJS, PostgreSQL, Node 22. No new frameworks, TypeScript, ORMs or client frameworks.
2. **Stay in scope, in small slices**: branch off `main`, one concern per PR into `main`, aim for under ~300 changed lines (bigger is OK if it's still one concern; say why), title tagged `[IS 403]` etc. Not in the plan? Stop and ask.
3. **Tag every change** with a rubric ID and a grade bucket (IS 401 / 402 / 403 / 404 / Presentation).
4. **Run `npm run check` in `app/`** before you open a PR. It must say `check: PASS`. (A draft claim PR may open earlier; see §8.)
5. **Never print or commit secrets.** Ready PRs merge to `main` in **feature batches** (pre-approved, see §3). **Never deploy without Parker's explicit OK.**

---

## 1. Stack lock

| Layer | Locked to |
|---|---|
| Server | Node 22 (`app/.nvmrc`, `engines` in `app/package.json`), Express 4, **plain JavaScript (CommonJS), no TypeScript** |
| Views | EJS, server-rendered. Small vanilla JS in `app/public/js/` |
| Field app | Vanilla JS PWA in `app/field-app/` (service worker + IndexedDB), served at `/field` |
| Database | PostgreSQL via `pg`, **hand-written parameterized SQL** (`$1, $2`), migrations in `app/src/db/migrations/` |
| Sessions/auth | `express-session` + `connect-pg-simple`, `bcrypt`, `otplib` (TOTP MFA), our own `middleware/csrf.js` |
| Hardening | `helmet`, `express-rate-limit`, `compression`, `multer` (uploads) |
| Other deps | `dotenv`, `qrcode`, and the AWS SDK clients already listed (`client-s3`, `s3-request-presigner`, `client-ses`, `client-secrets-manager`, `client-bedrock-runtime`) |
| Tests | Node's built-in `node --test` and `fetch`. Nothing to install |
| Production | AWS Elastic Beanstalk env **`srca-prod`** + RDS **`srca-db`**, region **`ap-southeast-2`** (Sydney) |
| Secrets | AWS Secrets Manager via `APP_SECRET_ARN` (and `DB_SECRET_ARN` for migrations). Never in git |
| Dev/test DB | Local throwaway Postgres or **Neon (dev/test only, never production)** |

One app, three surfaces: public site `/`, admin `/admin` (login `/login`), offline Field PWA `/field`.

**Banned unless it is already in this repo:** new frameworks; TypeScript; ORMs or query builders (Prisma, Sequelize, Knex, TypeORM, Drizzle...); React, Vue, Svelte, Angular, htmx or any client framework; CSS frameworks (Tailwind, Bootstrap...); new test runners (Jest, Mocha, Vitest, Playwright...); new cloud providers or hosts (Netlify, Supabase, Firebase...); heavy linters or formatters that would force a repo-wide cleanup.

**Adding any runtime dependency** needs Parker's OK in the PR first. Prefer zero new deps; a small Node script is fine. One-off dev tools that are never saved (`npm i --no-save puppeteer-core axe-core` for the a11y scripts) are OK.

## 2. Where things go

Real tree (keep it this way; reconcile `docs/REPO_STRUCTURE.md` against this, not the other way round):

```
AGENTS.md  CLAUDE.md  README.md  context.md
.github/pull_request_template.md  .github/workflows/
scripts/                      make-submission-zip.sh (IS 403 submission ZIP)
brand/                        SR&C brand package for the IS 403 ZIP (logos svg/png/pdf, favicons, dev-kit, source); README inside
app/                          the one Express app (Beanstalk deploys this folder)
  server.js  Procfile  package.json  .nvmrc  .env.example
  certs/                      public AWS RDS CA bundle (rds-ap-southeast-2-bundle.pem)
  src/app.js                  express setup, helmet/CSP, sessions, route mounting
  src/config/                 env.js, db.js (pg Pool), loadSecrets.js, ssl.js, aws.js
  src/middleware/             auth, permissions, csrf, rateLimit, audit, readOnly, fieldOnlyGuard, siteMode, canonicalRedirect
  src/routes/public/          /, /about, /our-work/:pillar, /map, /businesses, /accountability, /get-involved, /contact, /privacy
  src/routes/give.js          /give Stripe test-mode giving demo (off by default)
  src/routes/admin/           /admin dashboard, review queue, CRM, gifts, site editor, consent, users/roles, AI settings
  src/routes/auth/            /login, /field/login, /logout, MFA, password, preview-as-role
  src/routes/api/             field.js (sync), public.js (stats, map), inquiries.js
  src/services/               business logic (stats, triageRules, consent, email, photos, stripe, ai/)
  src/views/{public,admin,auth,layouts}/   EJS templates
  src/db/migrations/  src/db/seeds/  migrate.js  bootstrap.js  preflight.js
  public/                     static css/js/img/data for public + admin
  field-app/                  the offline PWA (index.html, sw.js, js/, manifest)
  tests/                      *.test.js + helpers/ + fixtures/   (see tests/README.md)
  scripts/                    smoke, check, scrub-check, eval_rubric, evaluate_ai_triage, a11y-*
  infra/cloudformation/       VPC templates: srca-vpc.yaml (live) + srca-vpc-next.yaml (IS 404 extra credit)
  .ebextensions/  .platform/  Beanstalk config + deploy hooks (predeploy/01_db_preflight.sh, postdeploy/02_email_dispatch.sh)
docs/
  rubric/                     requirements + self-grading rubric (R1–R5)
  guidelines/                 DEFINITION_OF_DONE, TESTING, EVALS, rubric_scorecard.json
  is402/                      ERD (SRCA_ERD.png/svg/dbml), normalization workbooks, srca_init.sql, verification
  is404/                      IS404_PDF.md, RUNBOOK_BOOTSTRAP_AND_DEPLOY.md, diagrams/ (PNG/HTML), evidence/
  ops/                        COSTS, SES_SETUP, BACKUP_RESTORE, BUILD_VS_BUY, DATA_RETENTION_MATRIX
  admin/  field/  ai/         staff how-tos, Slow-3G/offline evidence, AI product spec & accuracy report
  design/  branding/  figjam/ UI specs, brand kit, IS 401 FigJam text
  plans/                      one file per plan (written on docs/* branches)
  worklog/                    one file per day: what was done (PRs, deploys, open items)
  archive/                    superseded trackers, drafts and history (excluded from submission ZIP)
```

New route? Put it in the matching `src/routes/<surface>/`, its view in `src/views/<surface>/`, its logic in `src/services/`, its test in `app/tests/`.

## 3. Branches, PRs and review

- **Branch names:** `feat/<thing>`, `fix/<thing>`, `docs/<thing>`, `chore/<thing>`. Lowercase, hyphens.
- **Base:** `main` is the integration branch (since Dec 1; `feature/app-scaffold` is retired). Create new branches **off `main`** (`git fetch origin && git switch -c feat/x origin/main`) and open PRs **into `main`**. Only exception: a stacked slice branches from, and targets, the previous slice's branch (see below). Merged `feature` → `main` PRs are IS 404 evidence (`404-15`, `404-21`).
- **Never commit directly** on `main`. Always a branch + PR. To catch up with `main`, merge it into your branch (`git merge origin/main`); don't rebase published branches.
- **Small PR slices (Parker, Dec 1).** Keep it clean:
  - **One PR = one plan slice = one concern.** A bug fix, a route, a doc: not all three.
  - **Aim for under ~300 changed lines**, not counting lockfiles and generated files (e.g. `docs/ai/AI_ACCURACY_REPORT.md`). Check with `git diff --stat origin/main...HEAD -- . ':!**/package-lock.json'`.
  - **Bigger is OK** when it's still one concern and splitting would make it messier (Parker, Dec 1). Say why in the PR. If it's bigger *because* it mixes concerns, split it.
  - **Stacking, when you split:** slice 1 branches from `main`; slice 2 branches from slice 1 and its PR targets slice 1's branch; and so on. Each slice passes `npm run check` on its own. Merge bottom-up.
  - **No drive-by refactors or unrelated formatting.** Not even "while I was there".
  - **PR title starts with the bucket tag:** `[IS 401]`, `[IS 402]`, `[IS 403]`, `[IS 404]` or `[Presentation]` (two tags if it truly serves two). E.g. `[IS 403] Rate-limit the public inquiry form (CL-C10)`.
  - **Small, focused commits:** one idea per commit, message says what and why.
  - **Delete the branch after merge** (GitHub "Delete branch", or `git push origin --delete <branch>`), and remove its worktree.
- **PR description:** fill in [`.github/pull_request_template.md`](.github/pull_request_template.md). Every box.
- **Review:** exactly **one** Codex Sol review per PR: model `codex/gpt-6.2-sol`, `reasoningEffort=medium`. **High and medium findings must be fixed before merge.** Low findings can be left if the PR says why. After fixes, re-run `npm run check`; do not start a second review round unless Parker asks.
- **Merging (feature batches, Parker, Dec 1):**
  - A PR is **ready** when it is one small slice (above), had its one Codex Sol review with high/medium findings fixed, and `npm run check` says `check: PASS`. The flaky `db-bounds` timing test is excepted if it is the only failure (it fails on `main` too).
  - Ready PRs merge to `main` in **feature batches**, grouped by plan number in `docs/plans/BUILD_ORDER.md`: all `01.x` together, all `02.x` together, all `10.x` together, etc.
  - When every PR in a group that is due now is ready, merge the group into `main` through **one T3 thread**, one PR after another, then run `npm run check` on `main`. If only one slice of a group is ready now, it may merge as its own batch.
  - **Feature-batch merges of ready PRs are pre-approved.** Don't wait for a fresh OK per batch.
  - **Deploys to srca.life / `srca-prod` still need Parker's explicit OK** (written in the PR or chat). Never deploy without it.
  - Normal merge only. No force-push. No `--no-verify`.

## 4. Secrets and privacy

- No secrets in code, commits, logs, test output, screenshots, PR text or chat: passwords, `.env` values, DB connection strings, ARNs with account IDs, API keys, TOTP seeds, session secrets.
- **Never print `.env`** or `env`/`printenv` output. To check a value is set, test for it (`[ -n "$DATABASE_URL" ] && echo set`).
- Real values live in AWS Secrets Manager (`APP_SECRET_ARN`) or Beanstalk environment properties. `app/.env.example` has names only.
- `npm run scrub` (part of `npm run check`) scans working-tree files **and staged copies** and prints only `file:line kind [worktree|staged]`, never the match. A FAIL blocks the PR. A false positive gets an `ALLOWED_LINES` entry with a reason (`node scripts/scrub-check.js --key FILE:LINE`), never a weaker pattern.
- Beneficiary data (names, faces, children) never goes to an AI service or a public page without recorded consent. See `docs/guidelines/EVALS.md`.
- Never point tests at RDS or the demo database. Tests refuse an RDS host unless `ALLOW_REMOTE_TEST_DB=1`; don't set it.

## 5. Tag every change to the grade

The grade is five buckets, **20% each**: **IS 401**, **IS 402**, **IS 403**, **IS 404**, **Presentation**. Every PR names:

1. the **bucket(s)**, and
2. the **requirement ID(s)** from `docs/rubric/`:

| Bucket | IDs | File |
|---|---|---|
| IS 401 Project mgmt & design | `401-01` … `401-90` | `docs/rubric/R1_is401.md` |
| IS 402 Database | `402-01` … `402-22` | `docs/rubric/R2_is402.md` |
| IS 403 Programming + client list | `403-01` … `403-14`, `CL-A01` … `CL-F12` | `docs/rubric/R3_is403.md` |
| IS 404 Infrastructure | `404-01` … `404-31` | `docs/rubric/R4_is404.md` |
| Presentation + cross-cutting | `PRES-01` … `PRES-19`, `AI-01` … `AI-07`, `SVC-*`, `XCT-01` … `XCT-09` | `docs/rubric/R5_presentation_crosscutting.md` |

Example: "IS 403 · `CL-C10` rate limiting on the inquiry form". If you can't name an ID, the work probably isn't worth points this week. Ask first.

Score progress with `cd app && npm run rubric` (fills from `docs/guidelines/rubric_scorecard.json`).

## 6. Scope

- Do **only** what the plan says. A plan lives in `docs/plans/` or in the task prompt.
- Found something outside the plan (a bug, a nicer design, a refactor)? **Stop and ask**, or write it under "Out of scope / follow-ups" in the PR. Do not fix it in the same PR.
- No drive-by refactors, renames or reformatting.
- **UI polish is deferred** unless the plan explicitly says UI. Parker's direction: bare, working website first; polish later. Accessibility basics (labels, contrast, keyboard) are not polish; they are required.
- Don't change application behavior in a docs, test or chore PR.

## 7. Running checks (from `app/`)

```bash
cd app
npm ci                                               # once per checkout
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8           # this Mac's Postgres needs it
TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test npm run check
```

- `npm run check` = syntax + EJS compile + secret scrub + AI eval gate + rubric JSON + `npm test`. It must end with **`check: PASS`**.
- Tests only run against an explicit, approved **`TEST_DATABASE_URL`** (a local DB whose name contains `test`, or a Neon test host you name in `CHECK_TEST_DB_HOST`). `DATABASE_URL` is ignored. No approved test DB, any failed/skipped/todo test, or `ALLOW_REMOTE_TEST_DB` set = **FAIL**.
- `npm run check -- --no-tests` for a quick pass without a DB. It can only reach `check: PARTIAL`, which is not enough to merge.
- Details, single-file runs, smoke and the PWA airplane test: [`docs/guidelines/TESTING.md`](docs/guidelines/TESTING.md).
- What "done" means: [`docs/guidelines/DEFINITION_OF_DONE.md`](docs/guidelines/DEFINITION_OF_DONE.md). AI evals: [`docs/guidelines/EVALS.md`](docs/guidelines/EVALS.md).

## 8. Working alongside other agents

- Agents run in **T3 Code** on Parker's Mac so he can watch. Work in your own worktree on your own branch.
- **Never** checkout, reset, rebase, stash-pop or push someone else's branch. Read other branches with `git show <branch>:<path>`.
- Don't start or stop another checkout's Postgres or server. Use your own throwaway DB/port.
- The shared git stash belongs to everyone: no bare `git stash` / `git stash pop`.
- Don't message teammates or professors on anyone's behalf.
- If two plans touch the same file, the later one rebases onto the merged one *in its own branch*, after the first PR merges.

**Three habits, every thread.** They exist because the same work was built two or three times in one day, and finished work sat unpushed when a model ran out of quota.

- **Claim before you start.** Look first: `gh pr list --state all --search "<slice ID or keyword>"` and `git ls-remote --heads origin | grep <keyword>`. If a branch or PR already covers it, stop and ask. If not, push your branch after the first commit and open a **draft PR** titled the normal way, bucket tag first, then the slice ID (for example `[IS 403] 08.4 batch retry tests`). The draft PR is the claim. A draft may be opened before `npm run check` passes (the one exception to TL;DR rule 4); mark it ready only after `check: PASS`.
- **Push before you stop.** Commit and push every time you end a turn, hand off, or get close to a usage limit, even if the work is not finished. Your own branch only; never push secrets or someone else's branch. Nothing lives only in one worktree.
- **Leave a stop note.** When you stop for any reason, comment on your PR with one of `DONE`, `BLOCKED` or `STOPPED`, then why, what is left, and where it is. `STOPPED` means you ended for a reason that is not a blocker, such as a usage limit. No PR (ops work, a review)? Put the same note in your last message; whoever writes the day's file under `docs/worklog/` copies it in. Do not open a PR just for the note.

## 9. Writing style for docs and UI copy

Plain English, short sentences, ~7th-grade reading level for staff/field screens (`CL-B01`). TL;DR first in docs. No invented numbers: every public figure comes from approved field entries (`CL-B02`). "SR&C" is the brand; `srca` is only the domain and code.
