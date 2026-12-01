# SR&C app (Solomon Rise & Care)

**TL;DR**
- One Node.js + Express app serves three products: the public site at `/`, the admin portal at `/admin` (sign in at `/login`) and the offline field app at `/field` (sign in at `/field/login`).
- Run it locally with Node 20+ and PostgreSQL: `npm install`, `npm run migrate`, `npm run seed`, `npm run dev`.
- In AWS it runs on Elastic Beanstalk in Sydney (`ap-southeast-2`) inside the VPC from `infra/cloudformation/srca-vpc.yaml`, with RDS PostgreSQL in private subnets. Migrations run on every deploy. Seeding is never automatic.

---

## Stack
- Node.js ≥ 20, Express 4, EJS server-rendered views, small vanilla JS
- PostgreSQL through `pg` (one shared pool: `src/config/db.js`)
- Sessions: `express-session` + `connect-pg-simple` (table `session`), so both web servers share logins
- Passwords: bcrypt. MFA: TOTP authenticator app (`otplib`), never SMS
- Field PWA: vanilla JS + IndexedDB outbox, service worker, < 300 KB

## Run locally
1. Install Node 20+ and PostgreSQL 16 (`brew install node postgresql@16`, then `brew services start postgresql@16`).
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
4. Check it: open http://localhost:3000/health. It should show `"db":{"status":"up"}`.

**First sign-in:** every staff account sets up an authenticator app once per device (Google Authenticator, Microsoft Authenticator or 2FAS). Tick "Trust this device" to skip the code on that browser for 30 days. For quick local testing only, `MFA_ENFORCED=false` in `.env` skips MFA for accounts that haven't enrolled.

Demo logins come from the seed (`src/db/seeds`). Grader passwords are shared through the submission portal, never in this README.

## npm scripts
| Script | What it does |
|---|---|
| `npm start` | Runs the server (used by Beanstalk) |
| `npm run dev` | Runs with auto-restart (`node --watch`) |
| `npm run migrate` (or `db:migrate`) | Applies new numbered migrations in `src/db/migrations` |
| `npm run seed` (or `db:seed`) | Loads reference + demo data (once, on purpose) |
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
- Login: same error for a wrong email or a wrong password. 5 wrong tries lock the account for 15 minutes (an admin can unlock it). Rate limits apply per IP.
- MFA (TOTP) for every staff role, once per new device. Trusted devices expire after 30 days and can be revoked (`trusted_devices` table, only token hashes are stored).
- The session id is regenerated at sign-in. Every sign-in, failure, lockout and MFA change is written to `audit_logs`, which is append-only.

## Deploy to AWS (Sydney, ap-southeast-2)
1. **Network (once):** create the VPC stack.
   ```bash
   aws cloudformation deploy --region ap-southeast-2 \
     --stack-name srca-vpc --template-file infra/cloudformation/srca-vpc.yaml
   aws cloudformation describe-stacks --region ap-southeast-2 --stack-name srca-vpc \
     --query "Stacks[0].Outputs"
   ```
   It creates VPC `10.20.0.0/16`, 2 public and 2 private subnets across 2 AZs, an Internet Gateway and route tables. It also creates `alb-sg` (80/443 from anywhere), `web-sg` (from the ALB only), `db-sg` (5432 from `web-sg` only) and an RDS subnet group. It has **no NAT Gateway**: web servers get public IPs for outbound calls but accept inbound traffic only from the ALB.
2. **Database:** create RDS PostgreSQL 16 in the `srca-db-subnets` group with security group `db-sg` and *Publicly accessible = No*. Turn on automated backups.
3. **Certificate:** request an ACM certificate for `srca.life` and `www.srca.life` in `ap-southeast-2` and add the DNS validation records.
4. **App environment:**
   ```bash
   eb init srca --platform "Node.js 20" --region ap-southeast-2
   eb create srca-prod --elb-type application \
     --vpc.id <VpcId> --vpc.ec2subnets <PublicSubnets> --vpc.elbsubnets <PublicSubnets> \
     --vpc.securitygroups <WebSecurityGroupId> --vpc.elbpublic --vpc.publicip
   # No passwords in env properties: only the secret's ARN. The app reads
   # username/password (and SESSION_SECRET) from Secrets Manager at start-up
   # via src/config/loadSecrets.js, using the EB instance role.
   eb setenv DB_SECRET_ARN=<arn of the srca_app secret> \
     MIGRATE_SECRET_ARN=<arn of the srca_migrator secret> \
     APP_SECRET_ARN=<arn of the secret holding SESSION_SECRET + TOTP_ENCRYPTION_KEY> \
     PGHOST=<rds endpoint> PGPORT=5432 PGDATABASE=srca \
     PGSSL=true AWS_REGION=ap-southeast-2 S3_BUCKET=<bucket>
   ```
   Give the EB instance profile `secretsmanager:GetSecretValue` on those three secret ARNs only (plus `AmazonSSMManagedInstanceCore` for step 6). Never put `PGPASSWORD`, `DATABASE_URL` with a password, or `SESSION_SECRET` in env properties: the saved configuration text goes into the IS 404 PDF and must show zero plaintext secrets. For local dev, `.env` still works (the loader is skipped when `DB_SECRET_ARN` is unset).
   `.ebextensions/01_node.config` sets the rest: production mode, `PGSSL=true`, the `/health` check, 1–2 instances and log streaming. To turn on HTTPS, uncomment its `443` listener block and paste the certificate ARN.
5. **Deploy:** `eb deploy`. After each deploy, `.platform/hooks/postdeploy/01_migrate.sh` runs `npm run migrate` on the server, inside the VPC where RDS is reachable. A database lock stops two servers from migrating at the same time.
6. **Seed once:** no SSH port is open, so connect to one web server with SSM Session Manager (add `AmazonSSMManagedInstanceCore` to the EB instance profile). Then run `cd /var/app/current && npm run seed -- --yes` with the same `DB_SECRET_ARN`/`PG*` variables the app uses. Then **change all five seeded passwords** (the repo is public, so the default demo password is known) and share grader logins only through the submission portal.
7. **DNS:** point `srca.life` at the environment's load balancer (an ALIAS record). Check with `curl -I http://srca.life`, which should return a 301 to `https://`.

## Troubleshooting
- **`/health` shows `db: down`:** check `DB_SECRET_ARN` (and the instance role can read it), the `PG*` variables, that RDS uses `db-sg`, and that `PGSSL=true` is set.
- **Signed out right after signing in, in AWS:** `TRUST_PROXY` must be `2`, or the Secure cookie is dropped.
- **"This page was out of date":** the CSRF token expired, for example when a phone shows a cached login page. Sign in again.
- **Locked account:** an admin with `roles:manage` can unlock it, or it unlocks itself after 15 minutes.
- **Logs:** `eb logs`, or CloudWatch log group `/aws/elasticbeanstalk/srca-prod/var/log/web.stdout.log`.
