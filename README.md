# SR&C: Solomon Rise & Care platform

**Team 4-07 · INTEX Fall 2026 · live at [srca.life](https://srca.life)**

**TL;DR**
- One Node 22 + Express 4 app with three surfaces: a **public impact site** (`/`), an **admin portal** (`/admin`) and an **offline-first field app** (`/field`). They share one PostgreSQL database. The live look is **forest, leaf, and sand**.
- Every public number is counted live from field entries that staff have approved. No made-up stats.
- A production deploy is code-only and ships the **23 SQL files** already on the database (`001`–`023`). Read [`docs/ops/GOING_LIVE.md`](docs/ops/GOING_LIVE.md) before a deploy. The public router must load contact details from inside `app/`, or `/` and `/about` answer 404.
- It runs on AWS in Sydney (`ap-southeast-2`): Elastic Beanstalk `srca-prod`, RDS PostgreSQL `srca-db`, S3, CloudFront, SES, Secrets Manager and Bedrock.
- Graders: start with [Grade map](#grade-map-where-each-deliverable-lives). Rules for anyone changing the repo: [`AGENTS.md`](AGENTS.md).

| | |
|---|---|
| **Client** | Solomon Rise & Care (SR&C): education, health, water and small-business programs in the Solomon Islands |
| **Team** | Liam Tanaka (Product Owner), Spencer Warren (Scrum Master), James Richardson (Developer), Parker Morris (Developer) |
| **Due** | Thu Dec 3, 2026, 11:59 PM MT |
| **Presentation** | Fri Dec 4, 2026, 3:00–3:45 PM MT, TNRB 1216 (recheck Friday morning) |

"SR&C" is the brand. `srca` is only the domain and code name.

---

## Contents

1. [What it does: three surfaces](#what-it-does-three-surfaces)
2. [Tech stack and architecture](#tech-stack-and-architecture)
3. [Quick start (run it locally)](#quick-start-run-it-locally)
4. [Security, privacy and AI guardrails](#security-privacy-and-ai-guardrails)
5. [Grade map: where each deliverable lives](#grade-map-where-each-deliverable-lives)
6. [Repository tree](#repository-tree)
7. [Docs index](#docs-index)
8. [How we work](#how-we-work)

---

## What it does: three surfaces

One Express app, three route groups. Code for each lives in `app/src/routes/<surface>/` with views in `app/src/views/<surface>/`.

### 1. Public impact site (`/`)

For donors, partners and the public. Server-rendered EJS, plain language, forest / leaf / sand (public pages also use tan). Works on slow connections. A **lite / full** site mode (`?lite=1`, `?full=1`, remembered in a cookie) trims heavy media for low bandwidth.

The public router in `app/src/routes/public/index.js` must `require` office contact details from inside `app/`. A path into `docs/branding/` is outside the Beanstalk zip, the public router does not mount, and `/` and `/about` answer 404. See [`docs/ops/GOING_LIVE.md`](docs/ops/GOING_LIVE.md).

| Route | What it shows |
|---|---|
| `/` | Home: mission, live headline numbers with an "as of" date |
| `/about` | Who SR&C is, team |
| `/our-work/:pillar` | One page per program pillar (`education`, `water-shelter`, `jobs`), each with live numbers |
| `/map` | Interactive impact map of the Solomon Islands (Leaflet + OpenStreetMap tiles + province outlines). Pins come only from approved entries, with rounded locations |
| `/businesses`, `/businesses/:slug` | Small businesses SR&C supports (published profiles only) |
| `/accountability` | Where the money goes, published stories and corrections |
| `/get-involved`, `/get-involved/:path` | Ways to help; each path pre-fills the inquiry type |
| `/give` | Giving demo in Stripe **test mode** only. Answers 404 unless the demo is switched on |
| `/contact` | Inquiry form (rate limited, CSRF protected) |
| `/privacy` | Privacy notice |

Public JSON API: `GET /api/public/stats`, `GET /api/public/map`, `GET /api/public/media/:id` (consented photos only). Inquiries post to `POST /api/inquiries`.

### 2. Admin portal (`/admin`)

For SR&C staff. Sign in at `/login` with password + authenticator app (TOTP MFA). The sign-in page is forest and sand. Every route checks a specific permission on the server. The admin rail is forest.

| Area | Route(s) | What staff do |
|---|---|---|
| Dashboard | `/admin` | Today's work: entries to review, new inquiries, follow-ups due |
| Review queue | `/admin/review`, `/admin/conflicts`, `/admin/corrections` | Approve or return field entries, settle sync conflicts, approve photo publishing, fix published results |
| CRM | `/admin/crm`, `/admin/crm/:id`, `/admin/follow-ups`, `/admin/crm/export.csv` | Inquiries, contacts, notes, tasks, triage, AI draft replies, email, CSV export (audited) |
| Site editor (CMS) | `/admin/site`, `/admin/businesses`, `/admin/stories`, `/admin/team`, `/admin/documents` | Draft, preview, publish, unpublish and roll back site text, business profiles and stories |
| Consent | `/admin/consent`, `/admin/consent/coverage` | Consent records, one-click withdrawal (unpublishes linked media), coverage report |
| Gifts | `/admin/gifts` | Demo gifts from the Stripe test-mode flow |
| Donor updates | `/admin/donor-updates` | Donor update drafts built from approved data, human-edited before use |
| Users and roles | `/admin/users`, `/admin/roles` | Create users, assign roles, reset MFA or password, sign users out |
| AI and triage settings | `/admin/settings/ai`, `/admin/settings/triage` | Turn Bedrock on or off, edit triage rules |
| Governance and audit log | `/admin/governance` | Append-only audit log, sessions, trusted devices |
| Reference data, templates | `/admin/reference-data`, `/admin/email-templates` | Pillars, support types, currency rates, email templates |
| University board | `/admin/university` | Student project challenges and applications |

Admins can **preview as another role** (`/admin/preview/start`) to check what that role can see.

### 3. Offline-first field app (`/field`)

For SR&C field staff on cheap Android phones with patchy signal. Vanilla JS PWA in `app/field-app/`, sign in at `/field/login` (forest / leaf / sand, system font). Tabs are Entries, Notes, and Help. Notes need the `field_notes` table from `024_field_notes.sql`, which a code-only production deploy does not create.

- **Service worker** (`sw.js`) caches the app so it opens with no signal.
- **IndexedDB outbox** (`js/db.js`, `js/sync.js`) saves every entry on the phone first. Sync is idempotent (`client_submission_id`), so a retry never makes a duplicate.
- **Wi-Fi-only sync** switch saves prepaid mobile data.
- **Photo consent**: photos are compressed and EXIF/GPS-stripped on the phone (`js/photos.js`) and need a recorded consent before they can ever be published.
- **Conflicts** (`js/conflicts.js`): if the server copy changed, both versions are kept for a reviewer.
- Field-only users can't open `/admin` (`fieldOnlyGuard` returns 403).

---

## Tech stack and architecture

| Layer | What we use |
|---|---|
| Runtime | Node 22 (`app/.nvmrc`, `engines` in `app/package.json`) |
| Server | Express 4, **plain JavaScript (CommonJS)** |
| Views | EJS, server-rendered; small vanilla JS in `app/public/js/` |
| Field app | Vanilla JS PWA: service worker + IndexedDB |
| Database | PostgreSQL 16 via `pg`, hand-written parameterized SQL. Production deploys are code-only and ship the **23 SQL files** already applied (`001_rbac` … `023_demo_gifts`). `024_field_notes.sql` is on `main` and stays out of that zip |
| Auth | `express-session` + `connect-pg-simple`, `bcrypt`, `otplib` (TOTP), own CSRF middleware |
| Hardening | `helmet` (CSP), `express-rate-limit`, `compression`, `multer` |
| Tests | Node's built-in `node --test` (no extra test framework) |

**Production on AWS (`ap-southeast-2`, Sydney — chosen for low latency to Honiara):**

| Service | Use |
|---|---|
| Elastic Beanstalk `srca-prod` | Runs `app/` (Node 22, AL2023) behind an HTTPS load balancer; `.platform/` hooks run a DB preflight before each deploy |
| RDS PostgreSQL `srca-db` | Private subnets; only the app security group can reach it. The app signs in as least-privilege `srca_app` |
| S3 + CloudFront | Private S3 stores field photos (presigned uploads; consented photos served through `/api/public/media/:id`); CloudFront (`media.srca.life`) serves the full-mode home hero video only |
| SES | Inquiry auto-replies and staff email (outbox with retry) |
| Secrets Manager | All secrets (`APP_SECRET_ARN`, `DB_SECRET_ARN`); nothing secret in git |
| Bedrock | Optional AI triage and reply draft suggestions; off by default, rules always work without it |
| CloudFormation | VPC templates in `app/infra/cloudformation/` (IS 404 extra credit) |

### System & Stack Diagrams

![SR&C System Architecture Overview](docs/is404/diagrams/architecture-overview.png)

![SR&C AWS Infrastructure Stack](docs/is404/diagrams/architecture.png)

![SR&C End-to-End Data Flow](docs/is404/diagrams/data-flow.png)

![SR&C Database ERD](docs/is402/SRCA_ERD.png)

Source HTML/DBML files: [`docs/is404/diagrams/`](docs/is404/diagrams/) and [`docs/is402/SRCA_ERD.dbml`](docs/is402/SRCA_ERD.dbml).

**Data flow in one line:** field entry (offline) → sync to `/api/field` → staff approve in `/admin/review` → public stats and map update live.

---

## Quick start (run it locally)

You need **Node 22** and **PostgreSQL 16**. Full detail: [`app/README.md`](app/README.md) and [`docs/guidelines/TESTING.md`](docs/guidelines/TESTING.md).

```bash
cd app
nvm use                       # Node 22 from .nvmrc
cp .env.example .env          # names only; fill in your own local values
npm ci
createdb srca
npm run migrate               # applies all 23 migrations (safe to re-run)
npm run seed                  # reference data + demo logins
npm run dev                   # http://localhost:3000
```

Then open `http://localhost:3000/health` (should report the DB as up), `/`, `/login` and `/field`.

### Checks (must pass before marking a PR ready)

```bash
cd app
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8
TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test npm run check
```

- `npm run check` runs syntax checks, EJS compile, secret scrub, AI eval gate, rubric JSON check and the full test suite. It must end in **`check: PASS`**.
- Tests only run against a local DB whose name contains `test` (or an approved Neon test host). They refuse to touch RDS.
- `npm run check -- --no-tests` is a quick pass with no DB (`check: PARTIAL`, not enough to merge).

Other useful scripts (`app/package.json`):

| Script | Does |
|---|---|
| `npm run scrub` | Secret scan of tracked and staged files; prints locations only, never the match |
| `npm run smoke` | Hits the main routes of a running app |
| `npm run eval:ai` | Runs the 30-inquiry triage accuracy test ([`docs/ai/AI_ACCURACY_REPORT.md`](docs/ai/AI_ACCURACY_REPORT.md)) |
| `npm run rubric` | Scores progress from [`docs/guidelines/rubric_scorecard.json`](docs/guidelines/rubric_scorecard.json) |
| `npm run db:status`, `db:preflight`, `db:bootstrap` | Migration status, deploy preflight, one-time RDS bootstrap |

Deploying is documented in [`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md). Nobody deploys to `srca-prod` without Parker's explicit OK.

---

## Security, privacy and AI guardrails

Full control map and threat model: [`docs/SECURITY.md`](docs/SECURITY.md).

| Control | How |
|---|---|
| **MFA** | TOTP authenticator app for all staff (never SMS). Secrets encrypted at rest; codes can't be replayed |
| **RBAC** | Roles built from permission keys; every admin route calls `requirePermission()` on the server. Preview-as-role is read-only (`readOnly` middleware). Field-only users get 403 on `/admin` |
| **Sessions and cookies** | Stored in Postgres; `HttpOnly`, `Secure`, `SameSite`. Password change signs out other sessions |
| **CSRF** | Per-session token on every HTML form POST (`middleware/csrf.js`); JSON API writes rely on `Content-Type: application/json`, CORS preflight, and `SameSite` cookies |
| **CSP and headers** | `helmet` with a strict Content-Security-Policy; HTTPS forced in production |
| **Rate limiting** | Login, public forms, inquiries and APIs |
| **SQL** | Parameterized queries only (`$1, $2`); no ORM |
| **Audit log** | Append-only log of changes and exports, viewable in `/admin/governance` |
| **Photo consent** | No photo or face is public without a recorded consent. Withdrawal unpublishes linked media in one click |
| **Secrets** | AWS Secrets Manager only; `.env.example` has names only; `npm run scrub` blocks leaks |

**AI guardrails** ([`docs/ai/AI_PRODUCT_SPEC.md`](docs/ai/AI_PRODUCT_SPEC.md), [`docs/guidelines/EVALS.md`](docs/guidelines/EVALS.md)):
- **Rules first.** Inquiry triage always works from plain rules (`services/triageRules.js`). Bedrock is an admin switch that ships **off**.
- **Strict AI payload guardrails.** For triage, `services/ai/piiScrubber.js` enforces an allowlist of structured categories and counts—never raw message text, names, emails, phones, GPS, or photos. For optional Bedrock reply suggestions (`services/ai/replyDraftModel.js`), only the allowlisted category metadata and the unfilled staff template are sent, with a final gate blocking email/phone patterns and links. Beneficiary data never goes to an AI service.
- **Safe fallback.** If Bedrock is off, slow or fails, the app shows "Unavailable, using rules" and logs `fallback_rules`.
- **Humans decide.** AI only drafts (replies, donor updates); staff edit and send. Every override is logged and reported.
- **Measured.** A labeled 30-inquiry test gates `npm run check`.

---

## Grade map: where each deliverable lives

**Quick grader index (rubric ID → exact file, live URL & check command):** [`docs/GRADING_GUIDE.md`](docs/GRADING_GUIDE.md).

Each bucket is 20% of the grade. Requirement IDs come from [`docs/rubric/`](docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md). Status by requirement: [`docs/REQUIREMENTS_PROGRESS.md`](docs/REQUIREMENTS_PROGRESS.md); headline numbers: [`context.md`](context.md).

| Bucket | Rubric | Key deliverables |
|---|---|---|
| **IS 401** Project management & design | [`R1_is401.md`](docs/rubric/R1_is401.md) | FigJam text [`docs/figjam/01`–`05`](docs/figjam/), Trello backlog [`docs/figjam/TRELLO_PASTE.md`](docs/figjam/TRELLO_PASTE.md), personas and journey map, wireframes and design work [`docs/design/`](docs/design/), brand kit [`docs/branding/`](docs/branding/), daily worklog [`docs/worklog/`](docs/worklog/) |
| **IS 402** Database | [`R2_is402.md`](docs/rubric/R2_is402.md) | Workbook [`docs/is402/IS402_Team4-07_Workbook.xlsx`](docs/is402/IS402_Team4-07_Workbook.xlsx), ERD [`SRCA_ERD.png`/`.dbml`](docs/is402/), file guide [`docs/is402/README.md`](docs/is402/README.md), init SQL [`srca_init.sql`](docs/is402/srca_init.sql), grants [`roles_grants.sql`](docs/is402/roles_grants.sql), migrations [`app/src/db/migrations/`](app/src/db/migrations/), checklist [`docs/is402/SUBMISSION_CHECKLIST.md`](docs/is402/SUBMISSION_CHECKLIST.md) |
| **IS 403** Programming + client list | [`R3_is403.md`](docs/rubric/R3_is403.md) | The app in [`app/`](app/), tests [`app/tests/`](app/tests/), security [`docs/SECURITY.md`](docs/SECURITY.md), AI accuracy [`docs/ai/`](docs/ai/), field proof [`docs/field/`](docs/field/), accessibility [`docs/design/ACCESSIBILITY_AUDIT.md`](docs/design/ACCESSIBILITY_AUDIT.md), [`docs/a11y/`](docs/a11y/), admin guide [`docs/admin/`](docs/admin/), code ZIP via [`scripts/make-submission-zip.sh`](scripts/make-submission-zip.sh) (`403-13`), live URL [srca.life](https://srca.life) (`403-14`) |
| **IS 404** Infrastructure | [`R4_is404.md`](docs/rubric/R4_is404.md) | Hand-in [`docs/is404/IS404_PDF.md`](docs/is404/IS404_PDF.md), diagrams [`docs/is404/diagrams/`](docs/is404/diagrams/), AWS evidence [`docs/is404/evidence/`](docs/is404/evidence/), runbook [`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md), costs and backups [`docs/ops/`](docs/ops/), CloudFormation [`app/infra/cloudformation/`](app/infra/cloudformation/) |
| **Presentation** + cross-cutting | [`R5_presentation_crosscutting.md`](docs/rubric/R5_presentation_crosscutting.md) | Deck outline, demo script and Q&A bank [`docs/presentation/`](docs/presentation/), AI disclosure [`docs/AI_DISCLOSURE_DRAFT.md`](docs/AI_DISCLOSURE_DRAFT.md), strategy [`docs/STRATEGY.md`](docs/STRATEGY.md), submission manifest [`docs/ops/SUBMISSION_MANIFEST.md`](docs/ops/SUBMISSION_MANIFEST.md) |

---

## Repository tree

```
README.md  AGENTS.md  CLAUDE.md  context.md
.github/                  PR template + CI workflow (check on PRs into main)
scripts/
  make-submission-zip.sh  builds the IS 403 code ZIP from a committed ref
brand/                    SR&C brand package (logos svg/png/pdf, favicons, dev-kit, source); lands in /brand/ of the ZIP
app/                      the one Express app (Beanstalk deploys this folder)
  server.js  Procfile  package.json  .nvmrc  .env.example  README.md
  src/
    app.js                express setup, helmet/CSP, sessions, route mounting
    config/               env, db pool, secrets loader, RDS TLS, AWS clients
    middleware/           auth, permissions, csrf, rateLimit, audit, readOnly,
                          fieldOnlyGuard, siteMode, canonicalRedirect
    routes/
      public/             / , /about, /our-work/:pillar, /map, /businesses,
                          /accountability, /get-involved, /contact, /privacy
      give.js             /give (Stripe test-mode demo)
      admin/              /admin: review, CRM, CMS, consent, gifts, users, AI...
      auth/               /login, /field/login, /mfa/*, /logout, /account/password
      api/                field.js (sync), public.js (stats, map, media), inquiries.js
    services/             stats, triageRules, consent, email + outbox, photos,
                          gifts, stripe, cms, CRM follow-ups, ai/ (bedrock, piiScrubber,
                          draftReplies, donorUpdates, overrideReport)
    views/                EJS: public/, admin/, auth/, layouts/
    db/                   migrations/ (production zip: 001–023 only), seeds/,
                          migrate.js, bootstrap.js, preflight.js
  public/                 static CSS, JS, images, map data, icons
  field-app/              offline PWA: index.html, sw.js, manifest, js/, css/, icons/
  tests/                  *.test.js + helpers/ + fixtures/ (see tests/README.md)
  scripts/                check, scrub-check, smoke, eval_rubric,
                          evaluate_ai_triage, a11y-*, dispatch-email
  infra/cloudformation/   VPC template (IS 404 extra credit)
  certs/                  public AWS RDS CA bundle (not a secret)
  .ebextensions/ .platform/   Beanstalk config + deploy hooks
docs/
  rubric/  guidelines/    requirements, self-grading rubric, done, testing, evals
  is402/  is404/          database and infrastructure hand-ins + evidence
  ai/  field/  a11y/  design/   IS 403 evidence and design work
  admin/  ops/            staff guides, runbooks, costs, backups, submission manifest
  figjam/  presentation/  IS 401 board text, deck and demo script
  branding/               brand kit (logos, guide)
  plans/  worklog/        build plans and daily log
  context/                client brief, kickoff notes, research
  specs/ layout/          pre-build specs (check the code first)
  archive/ build-plan/ neon-baseline/ neon-ui/   history only
```

---

## Docs index

| Start here | Why |
|---|---|
| [`docs/ops/GOING_LIVE.md`](docs/ops/GOING_LIVE.md) | Forest / leaf / sand, the three surfaces, sign-in, and the code-only deploy (23 SQL files) |
| [`docs/README.md`](docs/README.md) | Which docs are current, which go into a hand-in, which are history |
| [`docs/STRATEGY.md`](docs/STRATEGY.md) | Mission and strategy on one page |
| [`context.md`](context.md) | Source of truth for progress numbers |
| [`docs/REQUIREMENTS_PROGRESS.md`](docs/REQUIREMENTS_PROGRESS.md) | Status of every graded requirement |
| [`docs/plans/BUILD_ORDER.md`](docs/plans/BUILD_ORDER.md) | Build order and slice status |
| [`docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md`](docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md) | All 266 requirements + self-grading rubric |
| [`docs/INTEX_WEEK_CHECKLIST.md`](docs/INTEX_WEEK_CHECKLIST.md) | Day-by-day due list |
| [`docs/admin/ADMIN_GUIDE.md`](docs/admin/ADMIN_GUIDE.md), [`docs/field/FIELD_STAFF_GUIDE.md`](docs/field/FIELD_STAFF_GUIDE.md) | How SR&C staff use the portal and field app |
| [`docs/context/INTEX_MASTER_SUMMARY.md`](docs/context/INTEX_MASTER_SUMMARY.md) | Client context and class requirements in one brief |

---

## How we work

Full rules: [`AGENTS.md`](AGENTS.md).

- Stay on the stack: Express 4, plain JavaScript, EJS, PostgreSQL, Node 22.
- One concern per branch (`feat/`, `fix/`, `docs/`, `chore/`) off `main`, one PR into `main`, title tagged `[IS 401]`, `[IS 402]`, `[IS 403]`, `[IS 404]` or `[Presentation]`.
- Every PR fills in [`.github/pull_request_template.md`](.github/pull_request_template.md) and names rubric IDs.
- `npm run check` must say `check: PASS` before a PR is ready.
- Never commit secrets. Never deploy without Parker's explicit OK.
