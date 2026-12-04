# SR&C app (Solomon Rise & Care)

**TL;DR**
- One Node.js + Express app serves three products: the public site at `/`, the admin portal at `/admin` (sign in at `/login`) and the offline field app at `/field` (sign in at `/field/login`).
- Run it locally with Node 22.x (`.nvmrc` = `22`) and PostgreSQL: `npm install`, `npm run migrate`, `npm run seed`, `npm run dev`.
- In AWS it runs on Elastic Beanstalk in Sydney (`ap-southeast-2`) inside the VPC from `infra/cloudformation/srca-vpc.yaml`, with RDS PostgreSQL in private subnets. Each deploy first runs `npm run db:preflight` as `srca_app`: it fails if a migration in the bundle is not applied yet. `npm run db:bootstrap` (migrations, the `srca_app` role and grants, seed) runs **outside** EB as the RDS master, before deploying new migrations. The running app signs in as `srca_app`, never as the RDS master.
- Live status & deploy runbook: see [`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](../docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) and [`docs/is404/IS404_PDF.md`](../docs/is404/IS404_PDF.md).

---

## Stack
- Node.js 22.x (`package.json` `engines.node = "22.x"`, `.nvmrc = 22`), Express 4, EJS server-rendered views, small vanilla JS
- PostgreSQL through `pg` (one shared pool: `src/config/db.js`)
- Sessions: `express-session` + `connect-pg-simple` (table `session`), so both web servers share logins
- Passwords: bcrypt. MFA: TOTP authenticator app (`otplib`), never SMS
- Field PWA: vanilla JS + IndexedDB outbox, service worker, < 300 KB

## Run locally
1. Install Node 22.x (e.g. `nvm use` from `app/`, or `brew install node@22 && brew link --overwrite node@22`) and PostgreSQL 16 (`brew install postgresql@16`, then `brew services start postgresql@16`).
2. Create a database: `createdb srca`
3. Set up the app:
   ```bash
   cd app
   cp .env.example .env        # edit DATABASE_URL if yours differs
   npm install
   npm run migrate             # creates all tables (safe to re-run)
   npm run seed                # reference data + demo logins (run once)
   npm run dev                 # http://localhost:3000, restarts when files change
   ```
4. Check it: open http://localhost:3000/health. It should show `"db":{"status":"up"}` (it answers 503 with `"status":"down"` when the database is unreachable).

**First sign-in:** every staff account sets up an authenticator app once per device (Google Authenticator, Microsoft Authenticator or 2FAS). Tick "Trust this device" to skip the code on that browser for 30 days. For quick local testing only, `MFA_ENFORCED=false` in `.env` skips MFA for accounts that haven't enrolled.

Demo logins come from the seed (`src/db/seeds`). Grader passwords are shared through the submission portal, never in this README.

## npm scripts
| Script | What it does |
|---|---|
| `npm start` | Runs the server (used by Beanstalk) |
| `npm run dev` | Runs with auto-restart (`node --watch`) |
| `npm run migrate` (or `db:migrate`) | Applies new numbered migrations in `src/db/migrations` |
| `npm run seed` (or `db:seed`) | Loads reference + demo data (once, on purpose) |
| `npm run db:bootstrap` | Production database setup (see Deploy). Needs a master connection |
| `npm run smoke` | Checks a running site: `BASE_URL`, optional `SMOKE_EMAIL` + `SMOKE_PASSWORD` |
| `npm test` | Runs `tests/*.test.js` (Node's built-in runner) against a throwaway local Postgres. Needs `DATABASE_URL` or `TEST_DATABASE_URL`; see `tests/README.md` |

### Full CRUD (for graders)
- **CRM inquiries** (`/admin/crm`): Create ("Log an inquiry"), Read (list + detail), Update (status, owner, contact details, notes), Delete (Master Admin only, confirm box, audited without PII).
- **Accountability documents** (`/admin/documents`): create, list, edit and delete; changes show on the public `/accountability` page.

## How the code is organized
```
server.js                 starts the app (graceful shutdown on SIGTERM)
src/app.js                middleware order, security headers, sessions, route mounting, 404/500
src/config/               env.js (all env vars), db.js (pg pool), aws.js (S3/SES/Bedrock clients, lazy)
src/middleware/
  auth.js                 loads req.user + permissions from the DB on each request
  permissions.js          requireLogin, requirePermission('<key>'), requireAnyAdmin
  fieldOnlyGuard.js       field-only accounts get 403 on /admin
  csrf.js                 per-session token for forms (hidden _csrf field)
  audit.js                logAudit(req, action, entityType, entityId, details)
  rateLimit.js            login, public form and API limits
src/routes/auth/          /login, /field/login, /mfa/setup, /mfa/verify, /logout, /api/auth/*
src/routes/{public,admin,api}/   the other lanes' routes (mounted with a safe loader)
src/views/                EJS: layouts/*-top.ejs + *-bottom.ejs, then pages per area
public/                   CSS, images and JS for the public site and admin
field-app/                the PWA served at /field
```

### Rules every route follows
- **SQL:** always parameterized (`db.query('... WHERE id = $1', [id])`), never string-built.
- **Access:** protect each route on the server with `requirePermission('<key>')`. Hiding a button is not security.
- **Forms:** every POST form includes `<input type="hidden" name="_csrf" value="<%= csrfToken %>">`. JSON `fetch()` calls are accepted without it (a cross-site page can't send JSON to us).
- **Inline scripts:** blocked by the Content-Security-Policy unless they carry the nonce: `<script nonce="<%= cspNonce %>">`. Prefer files in `public/js`.
- **Audit:** sensitive actions call `logAudit(req, 'ACTION_NAME', 'table', id, { details })`.

### The 8 permission keys
`field:submit_own`, `field:review_all`, `cms:edit`, `cms:publish`, `consent:manage`, `crm:view_general`, `crm:view_financials`, `roles:manage`. Anyone with only `field:submit_own` is a field-only account: `/login` sends them to `/field` and `/admin` answers 403.

## Security summary
- HTTPS only in AWS: the ALB ends TLS, and the app redirects `http://` using `X-Forwarded-Proto`. It also sends HSTS.
- Cookies are `HttpOnly`, `Secure` (production) and `SameSite=Lax`. `trust proxy` is set to 2 hops (ALB + nginx).
- Helmet security headers with a strict CSP. Google Fonts are allowed for the public and admin pages. The field app and login pages use system fonts.
- Passwords: staff change their own at `/account/password`; an admin with `roles:manage` can set a temporary one on the Users page. MFA is unaffected.
- Login: same error for a wrong email or a wrong password. 5 wrong tries lock the account for 15 minutes (an admin can unlock it). Rate limits apply per IP.
- MFA (TOTP) for every staff role, once per new device. Trusted devices expire after 30 days and can be revoked (`trusted_devices` table, only token hashes are stored).
- The session id is regenerated at sign-in. Every sign-in, failure, lockout and MFA change is written to `audit_logs`, which is append-only.

## Deploy to AWS (Sydney, ap-southeast-2)
1. **Network (once):** see [`infra/cloudformation/README.md`](infra/cloudformation/README.md). The live VPC stack is `srca-network` (`infra/cloudformation/srca-vpc.yaml`):
   ```bash
   aws cloudformation create-stack --region ap-southeast-2 \
     --stack-name srca-network --template-body file://infra/cloudformation/srca-vpc.yaml
   aws cloudformation describe-stacks --region ap-southeast-2 --stack-name srca-network \
     --query "Stacks[0].Outputs"
   ```
   It creates VPC `srca-vpc` (`10.20.0.0/16`), 2 public and 2 private subnets across 2 AZs, an Internet Gateway and route tables. It also creates `AlbSg` (80/443 from anywhere), `AppSg` (80 from `AlbSg` only), `DbSg` (5432 from `AppSg` only) and an auto-named RDS subnet group (`DbSubnetGroupName`). It has **no NAT Gateway**: web servers get public IPs for outbound calls and `AppSg` only accepts inbound traffic from `AlbSg`.
2. **Database:** create RDS PostgreSQL 16 in the `DbSubnetGroupName` output group with security group `DbSgId` (`DbSg`) and *Publicly accessible = No*. Turn on automated backups.
3. **Certificate:** request an ACM certificate for `srca.life` and `www.srca.life` in `ap-southeast-2` and add the DNS validation records.
4. **App secret (once):** in Secrets Manager create one JSON secret with exactly these keys:

   | Key | Value |
   |---|---|
   | `SESSION_SECRET` | 64 hex characters |
   | `TOTP_ENCRYPTION_KEY` | 64 hex characters |
   | `DB_APP_PASSWORD` | the password for the app's database role `srca_app` |
   | `SEED_PASSWORD` | the password of the five seed staff accounts, 12+ characters |

   The database master login is the secret RDS creates itself (*Manage master credentials in Secrets Manager*; keys `username`, `password`).
5. **App environment:**
   ```bash
   eb init srca --platform "Node.js 22" --region ap-southeast-2
   eb create srca-prod --elb-type application \
     --vpc.id <VpcId> --vpc.ec2subnets <PublicSubnets> --vpc.elbsubnets <PublicSubnets> \
     --vpc.securitygroups <AppSgId> --vpc.elbpublic --vpc.publicip
   eb setenv APP_SECRET_ARN=<arn of the app secret> \
     DB_HOST=<rds endpoint> DB_NAME=srca DB_PORT=5432 \
     NODE_ENV=production S3_BUCKET=<bucket>
   ```
   (`srca-prod` already exists: only the `eb setenv` step is needed.) Without a bucket, set `PHOTO_STORAGE=db`, or photo uploads are refused in production. Do **not** set `DB_SECRET_ARN` on EB: it was removed from `srca-prod` on Dec 1, 2026, and nothing on the instance reads it.

   `.ebextensions/01_node.config` sets the other non-secret values: `NODE_ENV=production`, `AWS_REGION`, `DB_HOST` (check it matches your RDS endpoint), `DB_NAME`, `DB_PORT`, `PGSSL`, `PGSSL_REJECT_UNAUTHORIZED`, `TRUST_PROXY=2`, `FORCE_HTTPS`, `MFA_ENFORCED`, `SESSION_TABLE`, `APP_BASE_URL`; plus the `/health` check, instance counts, HTTP → HTTPS 301 and log streaming. Settings made on the live environment win over this file. Live on Dec 1, 2026: target group health check `/health` (matcher 200), one running instance, Auto Scaling max 2. To recreate HTTPS from the file, uncomment its `443` listener block and paste the certificate ARN.

   **IAM:** the EC2 instance role needs `secretsmanager:GetSecretValue` on the **app secret only**, and nothing broader. It must **not** be able to read the RDS master secret: nothing on the web instance uses it (the predeploy hook runs as `srca_app`, below). Live on Dec 1, 2026, `aws-elasticbeanstalk-ec2-role` has `AWSElasticBeanstalkWebTier` plus that scoped secret read; the unused `AWSElasticBeanstalkWorkerTier` and `AWSElasticBeanstalkMulticontainerDocker` policies were detached.

   **Bootstrap runs outside the web instance**, as the RDS master: before deploying a version that adds a migration, and after rotating `DB_APP_PASSWORD` or `SEED_PASSWORD`. Run `npm run db:bootstrap` with `DB_SECRET_ARN`, `APP_SECRET_ARN` and `DB_HOST` set from a short-lived instance in a public subnet with the security group that `DbSg` accepts on 5432 (currently the EB instance SG `AWSEBSecurityGroup`; see `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`) and its own role (separate from the EB instance role) that may read both secrets, then terminate it. A CodeBuild job in the VPC with its own role is the planned replacement. Splitting `SEED_PASSWORD` out of the runtime secret is tracked in `docs/is404/IS404_PDF.md`.

   Never put `PGPASSWORD`, `DATABASE_URL`, `SESSION_SECRET`, `DB_APP_PASSWORD` or `SEED_PASSWORD` in env properties: the saved configuration goes into the IS 404 PDF and must show zero plaintext secrets.
6. **Deploy:** `eb deploy`. Before the new version starts, `.platform/hooks/predeploy/01_db_preflight.sh` runs `npm run db:preflight` on the instance as `srca_app` (app secret only): it signs in the way the app will and fails if any migration in the bundle is not applied yet. Configuration changes run the same check from `.platform/confighooks/predeploy`. If it fails, the deploy fails; read `/var/log/eb-hooks.log`, run bootstrap (above), and deploy again.

   The preflight checks the migration ledger through `public.applied_migrations()` (names and checksums only), so `srca_app` needs no read access to `schema_migrations`.

   **Code-only production deploys ship 23 SQL files.** The live database already has `001_rbac.sql` through `023_demo_gifts.sql` (preflight on `b571037` logged 23 migrations). Preflight does not apply SQL. It fails the deploy when the zip contains a file the database lacks, including `024_field_notes.sql` on current `main`. Leave 024 out of a code-only zip. The public router must `require` contact details from inside `app/`. A path to `docs/branding/org-public-contact.js` is outside this zip, the public site does not mount, and `/` and `/about` answer 404. See [`docs/ops/GOING_LIVE.md`](../docs/ops/GOING_LIVE.md). Do not deploy without Parker's explicit OK.

   Bootstrap (`npm run db:bootstrap`, run outside EB) signs in as the RDS master and, each time it runs (nothing is dropped):
   - applies pending migrations;
   - creates `srca_app`, or sets its password **only when `DB_APP_PASSWORD` changed** (fingerprint in `srca_ops.bootstrap_state`). The password goes to RDS as a client-side SCRAM-SHA-256 verifier, never as plain text, so it cannot land in PostgreSQL statement/error logs; errors from that statement are reduced to the SQLSTATE. It then signs in as `srca_app` to prove the app will be able to (a hand-changed role password is repaired once). Neon, used only for dev/tests, refuses pre-hashed passwords, so there it falls back to plain text over TLS and says so in the log;
   - re-applies least-privilege grants (no schema changes; `audit_logs` can't be updated or deleted);
   - **only when `SEED_PASSWORD` changed since the last run** (compared with a bcrypt fingerprint in `srca_ops.bootstrap_state`, a schema `srca_app` cannot see): resets the five seed accounts (`admin@`, `editor@`, `viewer@`, `field@`, `reviewer@srca.life`) to it, clears their lockouts and restores their roles. An ordinary redeploy leaves them alone, so a password a staff member changed, a lockout and a revoked role all survive. MFA is never touched;
   - loads the reference and demo seed. Existing rows are not overwritten, but a demo row that someone deleted comes back.

   To change `DB_APP_PASSWORD` or `SEED_PASSWORD`, in this order: (1) edit the app secret; (2) run `npm run db:bootstrap` out of band, from the release you are about to deploy, and check it succeeded; (3) then deploy or restart the app server. Deploying first fails the preflight (it signs in with the new `DB_APP_PASSWORD`, which the database doesn't have yet); a new `SEED_PASSWORD` is not applied by a deploy at all.

   Share grader logins only through the submission portal. Demo account, password and admin MFA lockdown on production is queued for Thu Dec 3, 2026 (AM) and has not run yet. After deploying, run `BASE_URL=https://srca.life npm run smoke`.
7. **DNS:** point `srca.life` at the environment's load balancer (an ALIAS record). Check with `curl -I http://srca.life`, which should return a 301 to `https://`.

### Runtime pin, patch policy and topology tradeoffs
- **Node.js pin and EB platform:** `app/package.json` pins `"engines": { "node": "22.x" }` and `app/.nvmrc` pins `22` so local dev, CI, and Elastic Beanstalk stay on the same Node 22 major line without silently jumping to a newer major release. Live `srca-prod` runs on `64bit Amazon Linux 2023 v6.12.4 running Node.js 22` (the EB platform supplies the exact Node 22.x minor/patch build).
- **Platform patch policy:** Elastic Beanstalk managed platform updates are disabled on `srca-prod` so unscheduled restarts cannot disrupt live traffic or grading. Operators apply EB minor/patch platform updates deliberately during a planned window (after confirming a fresh RDS snapshot). On RDS (`srca-db`, PostgreSQL 16.13), `AutoMinorVersionUpgrade` is enabled during the weekly maintenance window (`mon:19:30–20:00 UTC`, which can cause a brief DB outage in that window).
- **Single-instance and single-AZ RDS tradeoff:** Both the EB Auto Scaling group (min 1, max 2, desired 1 `t3.micro` — live setting; `.ebextensions/01_node.config` says `MaxSize: 1` and the live EB override takes precedence) and the RDS subnet group (`db.t4g.micro`, `MultiAZ=false` in `ap-southeast-2b`) span `ap-southeast-2a` and `ap-southeast-2b`. That makes the deployment **multi-AZ capable, not high-availability**: with one active EC2 instance and a single-AZ database, an AZ outage, `AllAtOnce` deploy restart, or DB reboot/minor upgrade/restore causes brief downtime (7-day automated RDS backups support recovery; Immutable deploys avoid in-place app restarts). Staying at desired 1 and Single-AZ is a deliberate cost tradeoff for a small nonprofit budget; moving to HA (ASG min 2 + RDS Multi-AZ) is a configuration change once uptime requirements justify the extra monthly cost.

## Troubleshooting
- **`/health` answers 503 with `db: down`:** check `DB_HOST`, `APP_SECRET_ARN` (and that the instance role can read it), that RDS uses `DbSg` (inbound 5432 from the EB instance SG), and that `srca_app` can sign in. The ALB health check uses `/health` (matcher 200), so a database outage marks the target unhealthy.
- **Deploy fails in predeploy:** read `/var/log/eb-hooks.log`. "migration(s) not applied" means bootstrap has not run for this release: run `npm run db:bootstrap` outside EB as the RDS master, then deploy again. Never grant the instance role the master secret to fix it.
- **Signed out right after signing in, in AWS:** `TRUST_PROXY` must be `2`, or the Secure cookie is dropped.
- **"This page was out of date":** the CSRF token expired, for example when a phone shows a cached login page. Sign in again.
- **Locked account:** an admin with `roles:manage` can unlock it, or it unlocks itself after 15 minutes.
- **Logs:** `eb logs`, or CloudWatch log group `/aws/elasticbeanstalk/srca-prod/var/log/web.stdout.log`.
