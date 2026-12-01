# IS 404 (AWS Infrastructure) Review — Team 4-07 (SRCA)

**Reviewed:** Mon Nov 30, 2026 (repo files only; no AWS calls or git commands run)  
**Scope:** IS 404 IT Infrastructure (20% of INTEX grade; 100-pt team-proposed rubric + 1 pt CloudFormation extra credit)  
**Sources audited:**
- [R4_is404.md](/Users/parkermorris/Documents/Personal/INTEX/docs/rubric/R4_is404.md) & [INTEX_REQUIREMENTS_AND_RUBRIC.md](/Users/parkermorris/Documents/Personal/INTEX/docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md)
- [WEBSITE_BRIEF_ARCHIVE.md](/Users/parkermorris/Documents/Personal/INTEX/docs/WEBSITE_BRIEF_ARCHIVE.md) (§ IS 404)
- [AWS_STATUS_AND_NEXT_STEPS.md](/Users/parkermorris/Documents/Personal/INTEX/docs/AWS_STATUS_AND_NEXT_STEPS.md) & [SPENCER_UPDATE_2026-11-30.md](/Users/parkermorris/Documents/Personal/INTEX/docs/updates/SPENCER_UPDATE_2026-11-30.md)
- [srca-vpc.yaml](/Users/parkermorris/Documents/Personal/INTEX/app/infra/cloudformation/srca-vpc.yaml), [01_node.config](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config), [01_migrate.sh](/Users/parkermorris/Documents/Personal/INTEX/app/.platform/hooks/postdeploy/01_migrate.sh), [.ebignore](/Users/parkermorris/Documents/Personal/INTEX/app/.ebignore), [.env.example](/Users/parkermorris/Documents/Personal/INTEX/app/.env.example)
- [env.js](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/env.js), [db.js](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/db.js), [aws.js](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/aws.js), [app.js](/Users/parkermorris/Documents/Personal/INTEX/app/src/app.js), [migrate.js](/Users/parkermorris/Documents/Personal/INTEX/app/src/db/migrate.js), [package.json](/Users/parkermorris/Documents/Personal/INTEX/app/package.json)

---

## 1. TL;DR

- **Estimated score now:** **~8 / 100 (+0.5 / 1 EC)**. Only the Route 53 hosted zone (`srca.life`) and CloudFormation VPC stack (`srca-network` in `ap-southeast-2`, CIDR `10.20.0.0/16`) exist live. ACM, RDS, Secrets Manager, Elastic Beanstalk, S3, SES, the merged PR, and the IS 404 PDF are not done yet.
- **Estimated score once the plan + fixes below are done:** **96–100 / 100 (+1 / 1 EC)**. The architecture (Sydney `ap-southeast-2`, custom `10.20.0.0/16` VPC, 2 AZs, no NAT Gateway, private RDS, `srca.life`) is smart, cost-conscious, and tailored to SRCA's Solomon Islands field staff.
- **Three deployment-breaking / rubric-failing defects found in the current config and code:**
  1. **Secrets Manager is NOT wired anywhere (`404-13`, `404-14`, `404-17` — 15 pts at risk):** Neither `package.json`, `aws.js`, `env.js`, `db.js`, nor `01_node.config` calls AWS Secrets Manager. Following the current README (`eb setenv PGPASSWORD=...`) will either fail the Secrets Manager requirement or leak plaintext credentials when pasting the full Beanstalk Saved Configuration into the PDF.
  2. **ALB-to-EC2 port mismatch will break the first deploy (`01_node.config:39` vs `srca-vpc.yaml:168`):** `01_node.config` sets the ALB default process target port to `8080`, while `WebSecurityGroup` only permits port `80` (nginx) from the ALB. Every `/health` check will time out until `Port: "8080"` is changed to `Port: "80"`.
  3. **Live CloudFormation stack drift (`srca-network` vs `app/infra/cloudformation/srca-vpc.yaml`):** Live AWS has `srca-db-a/b` and `srca-network-AlbSg/AppSg/DbSg`, whereas the repo template defines `srca-private-a/b` and `srca-alb-sg/web-sg/db-sg`. Export and reconcile the live template before putting it in the PDF for the +1 EC.
- **Immediate security hygiene:** Rotate `parker-intex-user`'s IAM password (shared in chat per [AWS_STATUS_AND_NEXT_STEPS.md:47](/Users/parkermorris/Documents/Personal/INTEX/docs/AWS_STATUS_AND_NEXT_STEPS.md#L47)) and enable MFA on root + all IAM users, plus a $50 AWS Billing Budget alert.

---

## 2. Requirements Status Table (`404-01` – `404-31`)

Status legend: **Done** = live & verified · **Partial** = started/drafted in repo or live AWS, incomplete · **Not Started** = missing · **Blocked/At Risk** = code/config defect will fail grading if unfixed.

| ID | Requirement | Rubric Criterion (Wt) | Status | Evidence | Risk |
|---|---|---|---|---|---|
| `404-01` | Team responsible for AWS costs; budget alert & right-sizing | Cost (8) | **Partial** | Cost range drafted in [SPENCER_UPDATE_2026-11-30.md:34](/Users/parkermorris/Documents/Personal/INTEX/docs/updates/SPENCER_UPDATE_2026-11-30.md#L34); no NAT saves ~$35–45/mo. Budget alert not verified. | **Med:** Surprise charges if NAT or large RDS spun up, or if resources left running post-grading. |
| `404-02` | Least privilege across IAM, SGs, Secrets Manager, PostgreSQL | Security (10) | **At Risk** | 3-tier SGs deployed (`AlbSg`→`AppSg`→`DbSg`); SQL roles drafted in [src/db/README.md:199-216](/Users/parkermorris/Documents/Personal/INTEX/app/src/db/README.md#L199-L216). IAM password leaked in chat; no scoped EB instance profile yet; `01_migrate.sh` conflicts with `srca_app` DML-only role. | **High:** Using master `postgres` user in app or wide-open SGs/IAM loses up to 10 pts. |
| `404-03` | Choose & justify AWS Region (**VERBAL-ONLY** kickoff req) | Region/AZ (5) | **Partial** | `ap-southeast-2` (Sydney) chosen and VPC deployed there; written rationale not yet in IS 404 PDF. | **Med:** Easy 5 pts lost if forgotten because it is not in the written brief. |
| `404-04` | Choose & justify AZ selection & count (2+ AZs) (**VERBAL-ONLY**) | Region/AZ (5) | **Partial** | 2 AZs (`ap-southeast-2a`, `ap-southeast-2b`) deployed; written rationale not yet in PDF. | **Med:** Must explicitly explain why 2 AZs fit SRCA's reliability vs. cost. |
| `404-05` | Custom (non-default) VPC, CIDR not overlapping `10.10.0.0/16` | VPC (15) | **Done (AWS)** | Live VPC `vpc-077ce199d817f3709`, CIDR `10.20.0.0/16` (`IsDefault: false`) per [AWS_STATUS_AND_NEXT_STEPS.md:15](/Users/parkermorris/Documents/Personal/INTEX/docs/AWS_STATUS_AND_NEXT_STEPS.md#L15). | **Low:** Must still capture CloudShell `describe-vpcs` output for PDF. |
| `404-06` | Subnets across 2+ AZs (public ALB/app + isolated DB) | VPC (15) | **Done (AWS)** | Live: `srca-public-a` (`10.20.1.0/24`, 2a), `srca-public-b` (`10.20.2.0/24`, 2b), `srca-db-a` (`10.20.11.0/24`, 2a), `srca-db-b` (`10.20.12.0/24`, 2b). | **Med:** Repo `srca-vpc.yaml` names don't match live `srca-network` names; reconcile before PDF. |
| `404-07` | Live web app deployed to Elastic Beanstalk inside custom VPC | Beanstalk (15) | **Not Started** | No EB app/env in `ap-southeast-2` yet. | **High:** Also blocks IS 401 Wed 11:59 PM vertical-slice URL requirement. |
| `404-08` | Load-balanced EB across >1 AZ (`MinSize >= 1`) | Beanstalk (15) | **Not Started** | Configured in [01_node.config:28-34](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config#L28-L34) (`LoadBalanced`, `MinSize: 1`, `MaxSize: 2`), not deployed. | **High:** Port 8080 bug in `01_node.config:39` will break ALB health checks on deploy. |
| `404-09` | Custom DNS domain (not `*.elasticbeanstalk.com`) | DNS/HTTPS (12) | **Partial** | Route 53 zone `Z0536308IBYS81NOC5A4` for `srca.life` delegated; no ALIAS record yet. | **Med:** Must submit `https://srca.life` in BOTH the portal URL slot and IS 404 PDF. |
| `404-10` | Valid HTTPS TLS certificate on custom domain | DNS/HTTPS (12) | **Not Started** | No ACM cert in `ap-southeast-2`; `443` listener commented out in [01_node.config:58-62](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config#L58-L62). | **High:** Request ACM cert first (DNS validation takes 5–30 min). |
| `404-11` | Automatic HTTP→HTTPS redirect | DNS/HTTPS (12) | **Partial** | Express redirect exists in [app.js:53-59](/Users/parkermorris/Documents/Personal/INTEX/app/src/app.js#L53-L59), but **no ALB port 80→443 redirect rule** is configured. | **Med:** Rubric expects port 80 redirect visible in ALB / Beanstalk Saved Config; `app.js:56` also trusts `Host` header. |
| `404-12` | Managed PostgreSQL (RDS/Aurora) in custom VPC connected to app | RDS/Secrets (15) | **Not Started** | No RDS instance yet. | **High:** Must place in private DB subnet group (`srca-db-a/b`) with `Publicly accessible = No`. |
| `404-13` | DB credentials stored in AWS Secrets Manager (no plaintext in Git) | RDS/Secrets (15) | **Not Started** | No secret in Secrets Manager yet; Git repo clean of live secrets. | **High:** Required for full 15 pts; prevents credential leak in PDF. |
| `404-14` | Beanstalk env properties reference Secrets Manager for DB creds | RDS/Secrets (15) | **At Risk** | **No Secrets Manager client or loader exists in `app/`.** Docs/configs currently assume plaintext `PGPASSWORD` in EB env props. | **Critical:** Plaintext `PGPASSWORD` fails `404-14` AND leaks password in Saved Config PDF (`404-17`). |
| `404-15` | Merged GitHub PR from feature branch → `main` | GitHub PR (5) | **Not Verifiable** | No git commands run per brief; not yet linked in docs. | **Med:** Verify repo is accessible to faculty (public with 0 secrets or grader access) before Thu night. |
| `404-16` | PDF: Custom DNS URL | DNS/HTTPS (12) | **Not Started** | Pending live deploy of `https://srca.life`. | **Low:** Copy into PDF §1 once live. |
| `404-17` | PDF: Full text of Beanstalk Saved Configuration (untruncated) | Beanstalk (15) | **Not Started** | Pending EB env creation + Save Configuration. | **High:** Audit entire text for zero plaintext secrets before pasting! |
| `404-18` | PDF: Complete CloudShell `describe-subnets` table output | VPC (15) | **Not Started** | VPC exists; command can be run right now in `ap-southeast-2` CloudShell. | **Low:** Must use exact command from brief, untruncated. |
| `404-19` | PDF: Complete CloudShell `describe-vpcs` JSON output | VPC (15) | **Not Started** | VPC exists; command can be run right now in `ap-southeast-2` CloudShell. | **Med:** Keep single quotes around `--query` so bash doesn't execute `` `associated` ``. |
| `404-20` | PDF: RDS Databases table screenshot (5 required columns) | RDS/Secrets (15) | **Not Started** | Pending RDS creation. | **Med:** Zoom out console so DB identifier, status, role, engine, **and Region & AZ** are uncropped. |
| `404-21` | PDF: Clickable GitHub URL to merged PR (`feature` → `main`) | GitHub PR (5) | **Not Started** | Pending PR merge. | **Med:** Private repo = 404 for overnight graders. |
| `404-22` | PDF Handoff: 2–4 sentence trust statement | Handoff (15) | **Not Started** | Skeleton provided in §5 below. | **Low:** Keep strictly 2–4 sentences, grounded in SRCA. |
| `404-23` | PDF Handoff: Bulleted list of Security features | Security (10) | **Not Started** | Skeleton provided in §5 below. | **Low:** Must match actual deployed SGs, IAM, TLS, Secrets Manager, app controls. |
| `404-24` | PDF Handoff: Bulleted list of Reliability features | Handoff (15) | **Not Started** | Skeleton provided in §5 below. | **Low:** Cover 2 AZs, ALB health checks, ASG, RDS 7-day backups + tested restore, offline PWA. |
| `404-25` | PDF Handoff: Bulleted list of Scalability features | Handoff (15) | **Not Started** | Skeleton provided in §5 below. | **Low:** Cover ALB + ASG 1→2+, stateless Express + PG session store, S3 presigned uploads, RDS scaling. |
| `404-26` | PDF Handoff: Labeled architecture diagram | Handoff (15) | **Not Started** | Exact contents specified in §5 below (also needed for IS 401 Tue FigJam). | **Med:** Labels must match `describe-subnets` and Saved Config exactly. |
| `404-27` | PDF Handoff: End-to-end traffic flow (internet → DB) | Handoff (15) | **Not Started** | Drafted in §5 below. | **Low:** Must match actual ports (443 → ALB → 80 nginx → 8080 Node → 5432 RDS). |
| `404-28` | PDF Handoff: Health check & troubleshooting instructions | Handoff (15) | **Not Started** | Drafted in §5 below. | **Low:** Include `/health` check, CloudWatch logs, SSM access, common 502/DB triage. |
| `404-29` | PDF Handoff: Bulleted list of ALL DB roles and ALL grants | Security (10) | **Not Started** | SQL drafted in [src/db/README.md:202-215](/Users/parkermorris/Documents/Personal/INTEX/app/src/db/README.md#L202-L215); not yet executed on RDS. | **Med:** Must list master (`postgres`), `srca_migrator`, `srca_app` (and any read-only role) with exact grants. |
| `404-30` | PDF Handoff: Monthly AWS cost estimate **range** + assumptions | Cost (8) | **Not Started** | Rough range in Spencer's update; itemized range + assumptions in §5 below. | **Low:** Must be a range (not single point), USD only, post-Free-Tier reality, every resource included. |
| `404-31` | **Extra Credit (+1 pt):** Functioning CloudFormation VPC IaC template | Extra Credit (+1) | **Partial** | Stack `srca-network` deployed (`CREATE_COMPLETE`); repo has [srca-vpc.yaml](/Users/parkermorris/Documents/Personal/INTEX/app/infra/cloudformation/srca-vpc.yaml) but it has drifted from the live stack. | **Med:** Export live template from `srca-network` so PDF template matches live AWS 1:1. |

---

## 3. Template, Config & Code Problems (`file:line` + Fixes)

### Problem 1 (CRITICAL): App does NOT read DB credentials from AWS Secrets Manager
- **Where:**
  - [app/package.json:21-25](/Users/parkermorris/Documents/Personal/INTEX/app/package.json#L21-L25) — missing `@aws-sdk/client-secrets-manager`
  - [app/src/config/aws.js:27-62](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/aws.js#L27-L62) — only builds S3, SES, Bedrock clients; no Secrets Manager client
  - [app/src/config/env.js:51-61](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/env.js#L51-L61) — reads `SESSION_SECRET` and `DATABASE_URL` directly from `process.env`
  - [app/src/config/db.js:15-27](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/db.js#L15-L27) — constructs `new Pool(config)` synchronously at `require()` time from `env.DATABASE_URL` / `PG*`
  - [app/.ebextensions/01_node.config:3-5](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config#L3-L5) & [app/README.md:102-103](/Users/parkermorris/Documents/Personal/INTEX/app/README.md#L102-L103) & [docs/AWS_STATUS_AND_NEXT_STEPS.md:36](/Users/parkermorris/Documents/Personal/INTEX/docs/AWS_STATUS_AND_NEXT_STEPS.md#L36) — instruct setting plaintext `PGPASSWORD` and `SESSION_SECRET` as EB environment properties
- **Does the current setup meet the brief's wording?**
  - **NO.** The brief ([WEBSITE_BRIEF_ARCHIVE.md:175](/Users/parkermorris/Documents/Personal/INTEX/docs/WEBSITE_BRIEF_ARCHIVE.md#L175)) requires: *"DB credentials stored in AWS Secrets Manager and configured as Beanstalk environment properties."*
  - Putting raw `PGPASSWORD` into Beanstalk environment properties fails `404-14` AND exposes the live password when you paste the full Beanstalk Saved Configuration into the IS 404 PDF (`404-17`).
- **Fix (cleanest AWS + Node pattern that satisfies both `404-14` and `404-17`):**
  1. Store two secrets in AWS Secrets Manager (`ap-southeast-2`):
     - `srca/prod/db-app` → JSON: `{"host":"<rds-endpoint>","port":5432,"dbname":"srca","username":"srca_app","password":"<strong-random>"}`
     - `srca/prod/app-secrets` → JSON: `{"SESSION_SECRET":"<64-hex-chars>"}` (optional, or include `session_secret` in `srca/prod/db-app` to save $0.40/mo)
     - *(RDS-managed master secret stays separate for admin/DDL migrations.)*
  2. In **Elastic Beanstalk Environment Properties**, set **ONLY the Secret ARN(s) / ID(s)** — never plaintext passwords:
     - `DB_SECRET_ARN=arn:aws:secretsmanager:ap-southeast-2:<ACCOUNT_ID>:secret:srca/prod/db-app-XXXXXX`
     - `MIGRATE_SECRET_ARN=arn:aws:secretsmanager:ap-southeast-2:<ACCOUNT_ID>:secret:<rds-or-migrator-secret>` *(if using auto-migrate on deploy; see Problem 4)*
  3. Attach an inline least-privilege policy to the EB EC2 instance profile allowing `secretsmanager:GetSecretValue` **only** on those specific ARN(s).
  4. Install `@aws-sdk/client-secrets-manager` in `app/package.json`, add a tiny async bootstrap (`src/config/loadSecrets.js`) called at the top of `server.js` (and `src/db/migrate.js`) **before** `require('./src/app')` and `require('./src/config/db')`: if `process.env.DB_SECRET_ARN` is set, fetch the secret JSON from Secrets Manager and populate `process.env.PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` (and `SESSION_SECRET` if present) in memory. Local dev (where `DB_SECRET_ARN` is unset) is 100% unaffected!
  5. Result: Beanstalk Saved Configuration shows `DB_SECRET_ARN` (zero plaintext secrets in PDF!), `app/` retrieves live credentials from Secrets Manager at runtime, and you have a crisp Friday Q&A answer. *(Verify against Parker's IS 404 lab notes if the professor expects a specific env var name.)*

### Problem 2 (CRITICAL — BREAKS DEPLOY): ALB Target Port `8080` vs. Security Group Port `80`
- **Where:** [app/.ebextensions/01_node.config:37-40](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config#L37-L40) vs [app/infra/cloudformation/srca-vpc.yaml:166-168](/Users/parkermorris/Documents/Personal/INTEX/app/infra/cloudformation/srca-vpc.yaml#L166-L168)
- **Bug:** `01_node.config:39` sets `aws:elasticbeanstalk:environment:process:default` → `Port: "8080"`, telling the ALB to send HTTP traffic and `/health` probes to EC2 port `8080`. However, `ProxyServer: nginx` listens on EC2 port `80` (forwarding locally to Node on `8080`), and `WebSecurityGroup` (`srca-vpc.yaml:168`) **only allows inbound port `80` from `AlbSecurityGroup`**. Port `8080` is blocked!
- **Impact:** ALB health checks will fail 100% of the time → Environment goes `Severe` → 502/504 Bad Gateway.
- **Fix:** Change `Port: "8080"` to `Port: "80"` in [01_node.config:39](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config#L39). Also confirm in the AWS console that live `srca-network-AppSg` allows TCP `80` from `srca-network-AlbSg`.

### Problem 3 (HIGH): Live CloudFormation Stack Drift (`srca-network` vs. `srca-vpc.yaml`)
- **Where:** [app/infra/cloudformation/srca-vpc.yaml:73,83,149,163,176](/Users/parkermorris/Documents/Personal/INTEX/app/infra/cloudformation/srca-vpc.yaml#L73) vs [docs/AWS_STATUS_AND_NEXT_STEPS.md:16-18](/Users/parkermorris/Documents/Personal/INTEX/docs/AWS_STATUS_AND_NEXT_STEPS.md#L16-L18)
- **Bug:** Live AWS stack `srca-network` has subnets named `srca-db-a` / `srca-db-b` and security groups named `srca-network-AlbSg`, `srca-network-AppSg`, `srca-network-DbSg`. The repo file `srca-vpc.yaml` has `srca-private-a` / `srca-private-b` and `srca-alb-sg` / `srca-web-sg` / `srca-db-sg`.
- **Impact:** Faculty cross-check CloudShell `describe-subnets` against the CloudFormation template (+1 EC) and architecture diagram. Mismatched names look sloppy or unverified.
- **Fix:** Run `aws cloudformation get-template --region ap-southeast-2 --stack-name srca-network --query TemplateBody --output text > app/infra/cloudformation/srca-vpc.yaml` (or update the repo file to match the exact deployed template) and verify whether the live stack includes the S3 Gateway Endpoint and `DbSubnetGroup`.

### Problem 4 (HIGH): `01_migrate.sh` Conflicts with Least-Privilege `srca_app` DB Role
- **Where:** [app/.platform/hooks/postdeploy/01_migrate.sh:29](/Users/parkermorris/Documents/Personal/INTEX/app/.platform/hooks/postdeploy/01_migrate.sh#L29) & [app/src/db/migrate.js:36-45](/Users/parkermorris/Documents/Personal/INTEX/app/src/db/migrate.js#L36-L45) & [app/src/db/README.md:203-216](/Users/parkermorris/Documents/Personal/INTEX/app/src/db/README.md#L203-L216)
- **Bug:** On every deploy, `01_migrate.sh` runs `npm run migrate`. If the app connects as least-privilege `srca_app` (which has `REVOKE INSERT, UPDATE, DELETE ON schema_migrations` and no `CREATE TABLE`), `migrate.js` will **fail and abort the deploy** unless `MIGRATE_DATABASE_URL` (or `MIGRATE_SECRET_ARN`) is configured for `srca_migrator`.
- **Fix:** Either (a) have `migrate.js` load `MIGRATE_SECRET_ARN` from Secrets Manager (preferred so `srca_app` stays strictly DML-only and zero passwords sit in EB env props), or (b) run `npm run migrate` once via SSM Session Manager using the migrator credentials and make `01_migrate.sh` skip when `RUN_MIGRATIONS_ON_DEPLOY !== 'true'`.

### Problem 5 (HIGH): HTTPS Listener Commented Out + Missing ALB-Level HTTP→HTTPS Redirect
- **Where:** [app/.ebextensions/01_node.config:55-62](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config#L55-L62) & [app/src/app.js:53-59](/Users/parkermorris/Documents/Personal/INTEX/app/src/app.js#L53-L59)
- **Bug:**
  1. `aws:elbv2:listener:443` is commented out (expected until ACM cert is issued, must be uncommented once issued).
  2. There is **no ALB port 80 → 443 redirect rule**; redirect relies only on Express `app.js:53-59`. The rubric (`404-11`) says graders inspect *"port 80 redirect rule visible in Beanstalk Saved Config"* and test `curl -I http://srca.life`. Also, `app.js:56` interpolates `req.get('host')` directly into the redirect URL (minor Host-header injection surface).
- **Fix:** Configure an ALB port 80 listener rule redirecting `HTTP:80 → HTTPS:443 (301)` (in EC2 → Load Balancers → Listeners, or via an `.ebextensions` CloudFormation resource override on `AWSEBV2LoadBalancerListener`). Keep `FORCE_HTTPS=true` in `app.js` as defense-in-depth, and prefer redirecting to `env.APP_BASE_URL` host if desired. Note: ALB health checks talk directly to the target group on port 80, so an ALB port 80→443 listener redirect will **not** break `/health`.

### Problem 6 (MEDIUM): `TRUST_PROXY=1` vs `TRUST_PROXY=2` Doc Conflict
- **Where:** [docs/AWS_STATUS_AND_NEXT_STEPS.md:36](/Users/parkermorris/Documents/Personal/INTEX/docs/AWS_STATUS_AND_NEXT_STEPS.md#L36) vs [app/.ebextensions/01_node.config:16](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config#L16) & [app/src/config/env.js:69](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/env.js#L69)
- **Bug:** `AWS_STATUS_AND_NEXT_STEPS.md:36` tells Spencer to set `TRUST_PROXY=1`, while `01_node.config:16` and `app/README.md:112` rightly require `TRUST_PROXY=2` (ALB + nginx = 2 proxy hops).
- **Impact:** Setting `TRUST_PROXY=1` in EB console overrides `01_node.config` and can break `Secure` session cookies (instant logout loop) and cause `express-rate-limit` to rate-limit the ALB IP instead of individual clients.
- **Fix:** Do **not** set `TRUST_PROXY=1` in EB console; leave `TRUST_PROXY=2` from `01_node.config`.

### Problem 7 (MEDIUM): `MinSize: 1` vs `min 2 instances` Doc Conflict
- **Where:** [app/.ebextensions/01_node.config:33](/Users/parkermorris/Documents/Personal/INTEX/app/.ebextensions/01_node.config#L33) (`MinSize: 1, MaxSize: 2`) vs [docs/AWS_STATUS_AND_NEXT_STEPS.md:35](/Users/parkermorris/Documents/Personal/INTEX/docs/AWS_STATUS_AND_NEXT_STEPS.md#L35) (`min 2 instances`)
- **Fix:** The IS 404 brief explicitly allows `min capacity may be 1` ([WEBSITE_BRIEF_ARCHIVE.md:174](/Users/parkermorris/Documents/Personal/INTEX/docs/WEBSITE_BRIEF_ARCHIVE.md#L174)). Use `MinSize: 1, MaxSize: 2` across both public subnets (2 AZs) to save ~$8–15/mo on EC2 while remaining fully compliant (ALB + ASG both span 2 AZs).

### Problem 8 (LOW–MEDIUM): Public Subnets Without a NAT Gateway — Architectural Verdict
- **Where:** [app/infra/cloudformation/srca-vpc.yaml:9-12,45-64,160-172](/Users/parkermorris/Documents/Personal/INTEX/app/infra/cloudformation/srca-vpc.yaml#L9-L12)
- **Assessment:** **VALID and SMART for SRCA** — provided three guardrails hold:
  1. **EC2 inbound locked strictly to ALB:** `AppSg`/`WebSecurityGroup` allows **only** TCP `80` from `AlbSg` (no `0.0.0.0/0`, no SSH port `22`). Because AWS Security Groups are stateful, unsolicited inbound traffic to the EC2 public IP is dropped at the ENI.
  2. **RDS strictly private:** RDS sits in `srca-db-a` + `srca-db-b` (private route table with no IGW/NAT route), `Publicly accessible = No`, and `DbSg` accepts TCP `5432` **only** from `AppSg`.
  3. **EB `AssociatePublicIpAddress` MUST be `true` (`--vpc.publicip`):** Without a NAT Gateway, if Beanstalk launches EC2 instances without a public IP, they cannot reach `npm`, Secrets Manager, SES, or SSM and deployment will hang.
- **Why this wins points instead of losing them:** A NAT Gateway in `ap-southeast-2` costs ~$33+/mo per AZ (~$66/mo for 2 AZs) before data charges—nearly doubling a small Solomon Islands non-profit's AWS bill. Documenting this explicit cost-vs-security tradeoff (plus the free S3 Gateway Endpoint) in the IS 404 PDF and Q&A shows real cloud engineering judgment. For the +1 CloudFormation EC (`IGW/NAT Gateway`), the IGW satisfies the requirement; note the deliberate NAT omission in the template header and PDF.

### Problem 9 (LOW): Minor Config Polish Items
- **`PGSSL_REJECT_UNAUTHORIZED=false`** ([db.js:20](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/db.js#L20), [env.js:60](/Users/parkermorris/Documents/Personal/INTEX/app/src/config/env.js#L60)): Encrypts RDS traffic in transit, but skips server cert verification. Acceptable for INTEX if documented honestly; optional 10-min upgrade: download `global-bundle.pem` for `ap-southeast-2` into `app/certs/` and pass `ca` with `rejectUnauthorized: true`.
- **`.ebignore` ([app/.ebignore:1-10](/Users/parkermorris/Documents/Personal/INTEX/app/.ebignore#L1-L10)):** Add `infra/` and `*.md` to keep deploy zips small. Always zip from *inside* `app/` so `.ebextensions/`, `.platform/`, and `package.json` are at zip root, and ensure `01_migrate.sh` keeps `+x`.
- **Old `elasticbeanstalk-us-east-1` S3 bucket** ([AWS_STATUS_AND_NEXT_STEPS.md:24](/Users/parkermorris/Documents/Personal/INTEX/docs/AWS_STATUS_AND_NEXT_STEPS.md#L24)): Ignore during INTEX; clean up after grading.
- **Naming:** Update remaining "SR&C" comments in templates/PDF to **SRCA** (per [BIG_PICTURE_DIRECTION.md:3](/Users/parkermorris/Documents/Personal/INTEX/docs/BIG_PICTURE_DIRECTION.md#L3)).

---

## 4. Exact Click / CLI Order for Spencer (Region: `ap-southeast-2` Sydney)

> **Always verify the AWS Console top-right region selector says `Asia Pacific (Sydney) ap-southeast-2` before clicking Create!**

### Phase A — Account Security & Template Reconciliation (15 min)
1. **IAM Hygiene (Console → IAM):**
   - Rotate password for `parker-intex-user` (was shared in chat) and enable MFA.
   - Confirm Root MFA is enabled and create individual IAM users (or verify existing) for teammates.
2. **Billing Budget Alert (Console → Billing → Budgets):**
   - Create a zero-spend / monthly cost budget of **$50 USD** with email alerts at 50% ($25) and 80% ($40) (`404-01`).
3. **Export & Verify Live VPC Template (CloudShell in `ap-southeast-2`):**
   ```bash
   aws cloudformation get-template --region ap-southeast-2 --stack-name srca-network \
     --query TemplateBody --output text > srca-vpc-live.yaml
   ```
   - Verify `srca-network-AppSg` allows inbound TCP **80** from `srca-network-AlbSg` (and nothing from `0.0.0.0/0`), and `srca-network-DbSg` allows inbound TCP **5432** from `srca-network-AppSg` only.
   - Commit `srca-vpc-live.yaml` over `app/infra/cloudformation/srca-vpc.yaml` so repo, live AWS, and PDF match 1:1.
4. **Capture CloudShell VPC & Subnet Proof NOW (`404-18`, `404-19`):**
   ```bash
   VPC_ID="vpc-077ce199d817f3709"
   aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" \
     --query "Subnets[*].{Name:Tags[?Key=='Name']|[0].Value,SubnetId:SubnetId,AZ:AvailabilityZone,CIDR:CidrBlock,State:State}" \
     --output table

   aws ec2 describe-vpcs \
     --vpc-ids "$VPC_ID" \
     --query 'Vpcs[0].{VpcId:VpcId,IsDefault:IsDefault,PrimaryIPv4:CidrBlock,AssociatedIPv4CIDRs:CidrBlockAssociationSet[?CidrBlockState.State==`associated`].CidrBlock}' \
     --output json
   ```
   Save both outputs verbatim for the IS 404 PDF.

### Phase B — TLS Certificate, RDS, S3 & Secrets Manager (30–45 min)
5. **Request ACM Certificate (Console → Certificate Manager, `ap-southeast-2`):**
   - Request public certificate for `srca.life` and `www.srca.life`.
   - Validation method: **DNS validation**.
   - Click **"Create records in Route 53"** (one click into zone `Z0536308IBYS81NOC5A4`). Wait until Status = **`Issued`** (5–30 min; continue to steps 6–8 while waiting).
6. **Create RDS DB Subnet Group (if not already created by `srca-network`):**
   - Console → RDS → Subnet groups → Create `srca-db-subnets` in `vpc-077ce199d817f3709` with `srca-db-a` (`2a`) and `srca-db-b` (`2b`).
7. **Create RDS PostgreSQL 16 (Console → RDS → Create database, `ap-southeast-2`):**
   - Engine: **PostgreSQL 16.x**, Template: **Free tier / Dev-Test** (Single-AZ for cost).
   - DB identifier: `srca-prod-db`.
   - Credentials: Master username `srca_admin` (or `postgres`), check **"Manage master credentials in AWS Secrets Manager"** (auto-creates master secret).
   - Instance class: **`db.t4g.micro`**, Storage: **20 GB gp3** (storage autoscaling max 50 GB), Encryption: **Enabled**.
   - Connectivity: VPC `vpc-077ce199d817f3709`, DB subnet group `srca-db-subnets`, **Public access: No**, VPC security group: **`srca-network-DbSg`** (remove default SG).
   - Additional configuration: Initial database name **`srca`**, Automated backups: **7 days**, Backup window: off-peak UTC.
   - Wait for status **`Available`**. Take the **RDS Databases table screenshot** (`404-20`) — zoom out so **DB identifier, Status, Role, Engine, and Region & AZ** are all uncropped!
8. **Create S3 Photo Bucket (Console → S3, `ap-southeast-2`):**
   - Name: `srca-photos-prod-<random>` (globally unique), **Block all public access: ON**, SSE-S3 encryption ON.
   - Permissions → CORS: allow `PUT`, `GET`, `HEAD` from `https://srca.life` and `https://www.srca.life` (for presigned uploads).
9. **Create Secrets Manager Secrets (`ap-southeast-2` → Secrets Manager):**
   - Generate two strong random passwords + a 64-char hex `SESSION_SECRET` (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
   - Create secret **`srca/prod/db-app`** (Other type of secret → Key/value JSON):
     - `host`: `<rds-endpoint>`, `port`: `5432`, `dbname`: `srca`, `username`: `srca_app`, `password`: `<app-pw>`, `SESSION_SECRET`: `<64-hex>`
   - Create secret **`srca/prod/db-migrator`**:
     - `host`: `<rds-endpoint>`, `port`: `5432`, `dbname`: `srca`, `username`: `srca_migrator`, `password`: `<migrator-pw>`
   - Record both ARNs.

### Phase C — IAM Instance Profile & Code Fix Before First Deploy (20–30 min)
10. **Create Least-Privilege EB EC2 Instance Role (`srca-eb-ec2-role`, Console → IAM):**
    - Trusted entity: EC2.
    - Attach AWS managed policies: `AWSElasticBeanstalkWebTier`, `AmazonSSMManagedInstanceCore` (for keyless SSM Session Manager access—no SSH port needed).
    - Attach inline policy `srca-eb-least-privilege` allowing ONLY:
      - `secretsmanager:GetSecretValue` on `srca/prod/db-app` ARN (and `srca/prod/db-migrator` ARN if auto-migrating)
      - `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` on `arn:aws:s3:::srca-photos-prod-<random>/*`
      - `ses:SendEmail`, `ses:SendRawEmail` on `arn:aws:ses:ap-southeast-2:<ACCOUNT_ID>:identity/srca.life`
      - *(Optional if AI enabled later)* `bedrock:InvokeModel` on the specific Bedrock model ARN.
11. **Fix `app/` Config & Secrets Loader (on a feature branch → PR to `main` for `404-15`!):**
    - Fix `Port: "8080"` → `Port: "80"` in `app/.ebextensions/01_node.config:39`.
    - Uncomment `aws:elbv2:listener:443` in `01_node.config:58-62` and paste the **Issued** ACM Certificate ARN.
    - Add `@aws-sdk/client-secrets-manager` + `src/config/loadSecrets.js` so `server.js` reads `DB_SECRET_ARN` and `migrate.js` reads `MIGRATE_SECRET_ARN` from Secrets Manager at startup.
    - Open a Pull Request from `feature/aws-secrets-and-eb-config` → `main` on GitHub, review, and **merge** (`404-15`, `404-21`). Save the PR URL!

### Phase D — Elastic Beanstalk, DB Roles, HTTPS Redirect & DNS (30–45 min)
12. **Create Elastic Beanstalk Environment (Console → Elastic Beanstalk, `ap-southeast-2`):**
    - Application: `srca`, Environment: `srca-prod` (Web server environment).
    - Platform: **Node.js 20 (or 22) running on 64bit Amazon Linux 2023**.
    - Service access: Service role `aws-elasticbeanstalk-service-role`, EC2 instance profile **`srca-eb-ec2-role`**, EC2 key pair: **None** (use SSM).
    - Networking:
      - VPC: `vpc-077ce199d817f3709`
      - Load balancer visibility: **Public**, LB subnets: **`srca-public-a` + `srca-public-b`**
      - Instance settings: **Public IP address: CHECKED (`true`)** *(critical without NAT!)*, Instance subnets: **`srca-public-a` + `srca-public-b`**
      - Instance security groups: **`srca-network-AppSg`**
    - Instance traffic & scaling:
      - Load balanced (`Application Load Balancer`), **Min 1, Max 2**, Instance type `t3.small` (or `t3.micro`), Capacity across **Any 2 AZs**
      - Load balancer security group: **`srca-network-AlbSg`**
      - Listeners: Port `443` HTTPS with ACM cert `srca.life` (`ELBSecurityPolicy-TLS13-1-2-2021-06`); Port `80` HTTP (will add redirect rule in step 15).
    - Environment properties (NO plaintext passwords!):
      - `NODE_ENV=production`
      - `AWS_REGION=ap-southeast-2`
      - `DB_SECRET_ARN=<arn of srca/prod/db-app>`
      - `MIGRATE_SECRET_ARN=<arn of srca/prod/db-migrator>`
      - `PGSSL=true`
      - `TRUST_PROXY=2` *(NOT 1!)*
      - `FORCE_HTTPS=true`
      - `MFA_ENFORCED=true`
      - `APP_BASE_URL=https://srca.life`
      - `S3_BUCKET=srca-photos-prod-<random>`
      - `SES_FROM_EMAIL=hello@srca.life`
13. **Bootstrap Least-Privilege PostgreSQL Roles & Seed (via SSM Session Manager on the EB EC2 instance):**
    - Console → EC2 → select the `srca-prod` instance → Connect → **Session Manager**.
    - Connect to RDS with `psql` using the RDS master secret (`srca_admin`) and run the role creation + grants SQL (see §5.6 below) to create `srca_migrator` and `srca_app` with the passwords stored in Secrets Manager.
    - Verify `srca_migrator` owns/can migrate `public` schema, and `srca_app` has DML-only grants + `REVOKE` on `audit_logs` and `schema_migrations`.
14. **Deploy `app/` to Elastic Beanstalk:**
    - Zip from **inside** `app/` (excluding `node_modules/`, `.localpg/`, `.env`, `tests/`, `infra/`) and upload to `srca-prod` (or `eb deploy`).
    - Confirm `01_migrate.sh` succeeds and environment health turns **Green**.
    - Via SSM Session Manager, run `cd /var/app/current` → load env + `MIGRATE_SECRET_ARN` → `npm run seed -- --yes` **once**.
15. **Add ALB HTTP:80 → HTTPS:443 Permanent Redirect Rule (`404-11`):**
    - Console → EC2 → Load Balancers → select `srca-prod` ALB → Listeners → **HTTP:80** → Edit default rule → Action: **Redirect to URL** → Protocol `HTTPS`, Port `443`, Status code **`301`**.
16. **Create Route 53 Alias Records (`404-09`):**
    - Console → Route 53 → Hosted zone `srca.life` → Create record:
      - `srca.life` (A, Alias → Application Load Balancer → `ap-southeast-2` → `srca-prod` ALB)
      - `www.srca.life` (A, Alias → same ALB)
    - Verify from terminal:
      - `curl -I http://srca.life` → must return **`301`** to `https://srca.life/`
      - `curl -I https://srca.life/health` → must return **`200`** with `{"status":"ok","db":{"status":"up",...}}`
17. **Configure SES (`srca.life`, `ap-southeast-2`):**
    - Console → SES → Create identity → Domain `srca.life` → publish Easy DKIM CNAMEs to Route 53.
    - Add SPF TXT (`v=spf1 include:amazonses.com ~all`) and DMARC TXT (`_dmarc.srca.life` → `v=DMARC1; p=quarantine; rua=mailto:hello@srca.life`) in Route 53.
    - Request SES production access (do this Tuesday morning—approval can take 24h).

### Phase E — Verification, Restore Test & IS 404 PDF Evidence (30 min, Wed/Thu)
18. **Save Beanstalk Configuration (`404-17`):**
    - Console → Elastic Beanstalk → `srca-prod` → Saved configurations → **Save configuration** (`srca-prod-final`).
    - Download the YAML from S3 (`elasticbeanstalk-ap-southeast-2-<acct>/resources/templates/srca/srca-prod-final.cfg.yml`), **visually audit for ZERO plaintext passwords**, and paste untruncated into the IS 404 PDF.
19. **Tested RDS Backup Restore (Client Wishlist + Q&A proof):**
    - Console → RDS → `srca-prod-db` → Snapshots → Take manual snapshot → Restore to temporary `srca-restore-test` (`db.t4g.micro`) → verify row count → screenshot proof → **delete `srca-restore-test`** so it doesn't incur ongoing charges.
20. **Do NOT tear down AWS until faculty confirm grading is complete after Friday Dec 4!**

---

## 5. Fill-in-the-Blanks Skeleton for the IS 404 PDF

Copy this structure into Google Docs / Notion / Markdown-to-PDF and replace every `[FILL: ...]` placeholder with live values before Thursday 11:59 PM MST.

```markdown
# IS 404 IT Infrastructure Handoff Document
**Team:** Group 4-07 (Parker Morris, Spencer Warren, Liam Tanaka, James [FILL: Last Name])  
**Client:** Solomon Rise & Care Association (SRCA)  
**Date:** December 3, 2026  

---

## 1. Live Application & Repository Links
- **Custom DNS URL:** https://srca.life (also https://www.srca.life; HTTP redirects 301 → HTTPS)
- **Merged GitHub PR (`feature` → `main`):** [FILL: https://github.com/<org>/<repo>/pull/<number>]
- **AWS Region:** Asia Pacific (Sydney) — `ap-southeast-2`
- **Availability Zones:** `ap-southeast-2a`, `ap-southeast-2b`

---

## 2. AWS Region & Availability Zone Justification
- **Why `ap-southeast-2` (Sydney)?** SRCA's daily operational bottleneck is field staff in Honiara and the provinces of the Solomon Islands logging WASH and education updates over slow, expensive mobile data (~17% national electricity access). Sydney (`ap-southeast-2`) is the geographically closest AWS Region to Honiara (~3,100 km, ~45–65 ms RTT vs. ~180–230 ms to US regions), cutting round-trip latency for low-bandwidth Android PWA syncs and presigned S3 photo uploads while remaining fast (<200 ms) for US donors and board members. All required services (VPC, Elastic Beanstalk, RDS PostgreSQL 16, Secrets Manager, ACM, S3, SES) are natively available in `ap-southeast-2`.
- **Why 2 Availability Zones (`ap-southeast-2a`, `ap-southeast-2b`)?** Two AZs satisfy the multi-AZ requirement for the Application Load Balancer, Elastic Beanstalk Auto Scaling Group, and RDS DB Subnet Group. If one AZ experiences an outage, the ALB stops routing to unhealthy targets and Auto Scaling launches a replacement EC2 instance in the surviving AZ—delivering high availability without paying for a 3-AZ footprint unnecessary for SRCA's staff size (~115 employees per brief / 110 local staff per client deck).

---

## 3. Infrastructure Evidence

### 3.1 VPC Verification (`aws ec2 describe-vpcs`)
```json
[FILL: Paste complete, untruncated CloudShell JSON output for vpc-077ce199d817f3709]
```
*(Confirms `IsDefault: false` and CIDR `10.20.0.0/16`, non-overlapping with `10.10.0.0/16`.)*

### 3.2 Multi-AZ Subnets (`aws ec2 describe-subnets`)
```text
[FILL: Paste complete, untruncated CloudShell table output for vpc-077ce199d817f3709]
```

### 3.3 AWS Aurora & RDS Databases Console Screenshot
[FILL: Insert uncropped, legible screenshot showing all 5 required columns:
DB identifier | Status | Role | Engine | Region & AZ]

### 3.4 Elastic Beanstalk Saved Configuration (Full Text)
*(Audited: zero plaintext passwords; DB credentials referenced via `DB_SECRET_ARN` in AWS Secrets Manager.)*
```yaml
[FILL: Paste complete, untruncated Saved Configuration YAML from Elastic Beanstalk]
```

---

## 4. Client Handoff Documentation

### 4.1 Why SRCA Can Trust This Infrastructure (2–4 Sentences)
SRCA can trust this infrastructure because every layer is built on managed, industry-standard AWS services in the Sydney region (`ap-southeast-2`), keeping field syncs fast for Solomon Islands staff while isolating donor and beneficiary data inside a private, non-default VPC. Database credentials never touch source code or configuration files—they live in AWS Secrets Manager and are accessed by a least-privilege application role over TLS, while the PostgreSQL database itself has zero public internet access. Automated 7-day RDS backups (with a verified restore test), multi-AZ load balancing, and an offline-first field app ensure SRCA's WASH and school-fee records are never lost to power or connectivity drops. Finally, the entire stack is documented, reproducible via CloudFormation, and sized to fit a small non-profit's monthly budget with SRCA owning all accounts and the `srca.life` domain.

### 4.2 Security Features
- **End-to-End Encryption in Transit & at Rest:** ACM-managed TLS 1.2/1.3 certificate on the ALB (`https://srca.life`), automatic ALB HTTP:80 → HTTPS:443 (301) redirect, HSTS headers, RDS TLS (`PGSSL=true`), RDS storage encryption, and S3 SSE-S3 encryption.
- **Network Isolation & Strict Security Groups:** Custom VPC (`10.20.0.0/16`) with 3-tier chained security groups: `AlbSg` (80/443 from internet) → `AppSg` (port 80 from `AlbSg` only; zero SSH port 22 open) → `DbSg` (port 5432 from `AppSg` only). RDS sits in private subnets (`10.20.11.0/24`, `10.20.12.0/24`) with no internet route and `Publicly accessible = No`.
- **Secrets Management:** Database passwords and `SESSION_SECRET` are stored in AWS Secrets Manager (`srca/prod/db-app`), referenced only by ARN in Elastic Beanstalk environment properties, and fetched in memory at boot via IAM instance profile.
- **Least Privilege (IAM & DB):** EC2 instance profile is scoped to exact Secrets Manager ARNs, the single S3 photo bucket, and the `srca.life` SES identity; management access uses AWS SSM Session Manager (no SSH keys or open port 22). PostgreSQL uses a dedicated non-superuser `srca_app` role (cannot DROP/ALTER tables or modify `audit_logs`).
- **Application & Email Security:** TOTP MFA for all staff roles, bcrypt password hashing, `HttpOnly`/`Secure`/`SameSite=Lax` session cookies stored in PostgreSQL, CSRF tokens, Helmet CSP nonces, rate limiting, parameterized SQL (`pg`), and SES SPF/DKIM/DMARC records on `srca.life`.

### 4.3 Reliability Features
- **Multi-AZ Network & Load Balancing:** ALB and Elastic Beanstalk Auto Scaling span two Availability Zones (`ap-southeast-2a`, `ap-southeast-2b`).
- **Automated Health Checks & Self-Healing:** ALB probes `GET /health` (returns HTTP 200 with DB ping latency) and drains/replaces unhealthy EC2 instances automatically (`DeregistrationDelay: 20s`, graceful `SIGTERM` shutdown).
- **Managed Database Backups & Verified Restore:** RDS PostgreSQL 16 runs automated daily backups (7-day retention); a snapshot restore was tested on [FILL: Date] into a temporary instance and verified against row counts.
- **Idempotent Deploys & Offline Resilience:** Post-deploy migrations (`01_migrate.sh`) use a PostgreSQL advisory lock so concurrent instances cannot collide. Field staff use an offline-first PWA (IndexedDB outbox + UUID idempotency) so connectivity dropouts never lose entries.
- **Centralized Logging:** Elastic Beanstalk streams stdout/nginx logs to CloudWatch Logs (7-day retention) with Enhanced Health monitoring enabled.

### 4.4 Scalability Features
- **Horizontal Web Scaling:** Elastic Beanstalk Auto Scaling (`MinSize: 1`, `MaxSize: 2`, expandable without redesign) automatically adds instances across both AZs under CPU/request load.
- **Stateless Compute Tier:** Sessions live in PostgreSQL (`connect-pg-simple`), and photos upload directly from phones to S3 via presigned URLs—keeping web servers stateless and preventing media traffic from bottlenecking Node.js.
- **Database & Storage Headroom:** RDS gp3 storage autoscales from 20 GB up to 50 GB, and vertical scaling (`db.t4g.micro` → `db.t4g.small` or Multi-AZ) requires zero application code changes.
- **Low-Bandwidth Efficiency:** gzip compression, 7-day static asset caching, client-side photo compression (<300 KB), and an S3 VPC Gateway Endpoint keep bandwidth overhead minimal.

### 4.5 Architecture Diagram (Required Elements to Draw)
[FILL: Embed high-resolution PNG of the labeled architecture diagram]

**Diagram Checklist (must match live AWS IDs & names exactly):**
- **Outer boundary:** AWS Cloud — Region `ap-southeast-2` (Sydney)
- **External services (outside VPC):**
  - Users: Solomon Islands Field Staff (Android PWA) + US Donors / Partners / Board (Browser)
  - Route 53 Hosted Zone (`srca.life`, `www.srca.life`) + ACM TLS Certificate
  - AWS Secrets Manager (`srca/prod/db-app`, `srca/prod/db-migrator`)
  - Amazon S3 (`srca-photos-prod-...`, Block Public Access ON, presigned URLs)
  - Amazon SES (`hello@srca.life`, DKIM/SPF/DMARC) + CloudWatch Logs + SSM Session Manager
- **VPC boundary:** `srca-vpc` (`vpc-077ce199d817f3709`, CIDR `10.20.0.0/16`, Internet Gateway `srca-igw`, S3 Gateway Endpoint)
- **Two AZ columns:** `ap-southeast-2a` and `ap-southeast-2b`
  - **Public Subnets:** `srca-public-a` (`10.20.1.0/24`) & `srca-public-b` (`10.20.2.0/24`)
    - Application Load Balancer (`AlbSg`: 80→443 redirect, 443 TLS) spanning both public subnets
    - Elastic Beanstalk Auto Scaling Group (`Min 1, Max 2`, `AppSg`: port 80 from `AlbSg` only, nginx:80 → Node:8080)
  - **Private DB Subnets:** `srca-db-a` (`10.20.11.0/24`) & `srca-db-b` (`10.20.12.0/24`) — *No NAT / No IGW route*
    - RDS PostgreSQL 16 (`srca-prod-db`, `db.t4g.micro`, `DbSg`: port 5432 from `AppSg` only, Single-AZ in [FILL: 2a or 2b], 7-day backups)

### 4.6 End-to-End Traffic Flow (Public Internet → Database)
1. **DNS Resolution:** A donor or field worker requests `https://srca.life` (or `http://srca.life`). Amazon Route 53 resolves the ALIAS record to the Application Load Balancer (ALB) in `ap-southeast-2`.
2. **TLS Termination & Redirect:** Traffic enters the VPC through the Internet Gateway (`srca-igw`) and hits the ALB (`AlbSg`). Requests on port `80` receive an immediate HTTP `301` redirect to `https://srca.life`. Requests on port `443` terminate TLS using the ACM certificate.
3. **Load Balancing to Web Tier:** The ALB forwards decrypted HTTP traffic (with `X-Forwarded-For` and `X-Forwarded-Proto: https`) over port `80` to a healthy Elastic Beanstalk EC2 instance in `srca-public-a` or `srca-public-b` (`AppSg` permits inbound port `80` **only** from `AlbSg`).
4. **Reverse Proxy to Node.js:** On the EC2 instance, Beanstalk's `nginx` reverse proxy receives port `80` and proxies locally to the Express app listening on `127.0.0.1:8080` (`TRUST_PROXY=2` preserves the true client IP and HTTPS scheme).
5. **Secrets & Database Query:** At startup, the Node.js app authenticates via its IAM instance profile (`srca-eb-ec2-role`) to AWS Secrets Manager (`DB_SECRET_ARN`) to load `srca_app` credentials into memory. Express queries RDS PostgreSQL (`srca-prod-db`) in the private DB subnet (`10.20.11.0/24` or `10.20.12.0/24`) over TLS on port `5432` (`DbSg` permits port `5432` **only** from `AppSg`).
6. **Photos & Email (Side Paths):** For field photo uploads, Express generates a short-lived S3 presigned URL; the Android phone uploads the compressed image directly to S3 over HTTPS. For inquiry auto-replies and staff alerts, Express calls Amazon SES in `ap-southeast-2`.

### 4.7 Database Roles & Grants (PostgreSQL 16)
*All application runtime queries execute as `srca_app`, never as the RDS master user.*

- **`srca_admin` (RDS Master User — `rds_superuser`, emergency/DBA setup only; credentials in RDS-managed Secrets Manager secret):**
  - Full administrative privileges on database `srca` (used once to create `srca_migrator` and `srca_app`, and for emergency recovery). Not used by the web app.
- **`srca_migrator` (Schema Migration Role — credentials in `srca/prod/db-migrator`):**
  - `CONNECT`, `CREATE` on database `srca`
  - `USAGE`, `CREATE` on schema `public`
  - Owner of all application tables, views, sequences, functions, and `schema_migrations` (runs numbered migrations via `npm run migrate` only)
- **`srca_app` (Least-Privilege Runtime Application Role — credentials in `srca/prod/db-app`):**
  - `GRANT CONNECT ON DATABASE srca TO srca_app;`
  - `GRANT USAGE ON SCHEMA public TO srca_app;`
  - `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO srca_app;` *(plus `ALTER DEFAULT PRIVILEGES FOR ROLE srca_migrator`)*
  - `GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO srca_app;`
  - `REVOKE UPDATE, DELETE, TRUNCATE ON audit_logs FROM srca_app;` *(enforces append-only audit trail at both DB privilege and trigger levels)*
  - `REVOKE INSERT, UPDATE, DELETE ON schema_migrations FROM srca_app;`
  - **Explicitly denied:** `SUPERUSER`, `CREATEDB`, `CREATEROLE`, `CREATE`/`ALTER`/`DROP` on schema `public`.

### 4.8 Monthly AWS Cost Estimate (Range + Assumptions, USD)
**Estimated Monthly Total (Post-Free-Tier Production): $52 – $95 / month USD**  
*(With AWS Free Tier during initial 12 months: ~$22 – $45 / month USD.)*

| AWS Service | Configuration | Low (1× `t3.micro`, light traffic) | High (avg 1.5–2× `t3.small`, growth) | Notes / Assumptions (`ap-southeast-2` Sydney) |
|---|---|---:|---:|---|
| **Elastic Beanstalk (EC2)** | 1–2× `t3.micro` / `t3.small` (AL2023) | $9.50 | $38.00 | 730 hrs/mo; `MinSize: 1, MaxSize: 2`; Free Tier covers 1× `t3.micro` yr 1 |
| **Application Load Balancer** | 1× ALB + 1–2 LCUs | $18.50 | $24.00 | ~$0.0252/hr in Sydney + minimal LCU usage |
| **RDS PostgreSQL 16** | `db.t4g.micro`, Single-AZ, 20–30 GB gp3 | $17.50 | $22.00 | ~$0.019/hr + $0.138/GB-mo gp3; 7-day automated backups (≤20 GB free) |
| **NAT Gateway** | **Omitted ($0)** | $0.00 | $0.00 | Deliberately avoided (saves ~$35–70/mo); EC2 in public subnets w/ ALB-only SG |
| **Route 53** | 1 hosted zone (`srca.life`) + queries | $0.50 | $1.00 | $0.50/zone/mo + negligible query volume |
| **AWS Secrets Manager** | 2–3 secrets (`db-app`, `db-migrator`, master) | $0.80 | $1.20 | $0.40/secret/mo + ~$0.05/10k API calls |
| **Amazon S3 (Photos)** | 5–25 GB Standard + requests | $0.25 | $1.50 | Compressed <300 KB photos; free S3 Gateway Endpoint |
| **Amazon SES + CloudWatch** | <2,000 emails/mo, 7-day log retention | $0.50 | $2.50 | SES ~$0.10/1k emails; CloudWatch ingestion/storage |
| **Data Transfer Out** | 10–40 GB/mo (Sydney internet egress) | $1.15 | $4.50 | ~$0.114/GB after 100 GB free tier (budgeted conservatively) |
| **ACM TLS Certificate** | Public cert for `srca.life` | $0.00 | $0.00 | Free with AWS ALB |
| **Total (Post-Free-Tier)** | | **~$49 – $52/mo** | **~$95/mo** | *Domain renewal (~$15–30/yr) billed separately at registrar* |

**Key Assumptions:** Post-Free-Tier on-demand pricing in `ap-southeast-2` (Sydney); Single-AZ RDS (upgrading to Multi-AZ adds ~$17/mo); AI Bedrock feature ships **OFF** by default (enabling Bedrock adds ~$1–10/mo depending on inquiry volume); team maintains a $50/mo AWS Billing Budget alert during INTEX.

### 4.9 Application Health Check & Troubleshooting Runbook
- **Health Check Endpoint:** `GET https://srca.life/health`
  - **Healthy response (HTTP 200):** `{"status":"ok","app":"srca","env":"production","uptimeSec":...,"db":{"status":"up","latencyMs":4}}`
  - **Degraded response (HTTP 200, `db.status: "down"`):** Web server is up, but PostgreSQL is unreachable (intentionally returns 200 so transient DB blips do not cause Auto Scaling thrash).
- **Viewing Logs & Shell Access (No SSH Needed):**
  - **CloudWatch Logs:** Log group `/aws/elasticbeanstalk/srca-prod/var/log/web.stdout.log` (Node.js) and `nginx/error.log`.
  - **Beanstalk Console:** Environments → `srca-prod` → Logs → Request Last 100 Lines.
  - **Interactive Shell:** EC2 Console → select instance → Connect → **SSM Session Manager** (uses `AmazonSSMManagedInstanceCore`, zero SSH ports open).
- **Common Failure Modes & Triage:**
  1. **`502 Bad Gateway` / `504 Gateway Timeout` / EB Health `Severe`:**
     - Check ALB Target Group health (`EC2 → Target Groups`). Confirm target port is **`80`** (matching nginx and `AppSg` inbound rule from `AlbSg`).
     - Check `web.stdout.log` for startup crashes (most common: missing `DB_SECRET_ARN` IAM permission or `SESSION_SECRET` < 32 chars).
  2. **`/health` shows `"db": {"status": "down"}`:**
     - Verify RDS `srca-prod-db` status is `Available`.
     - Verify `DbSg` allows TCP `5432` from `AppSg`, `PGSSL=true` is set, and `srca/prod/db-app` secret has the current RDS endpoint and `srca_app` password.
  3. **Instant Logout Loop After Login:**
     - Confirm `TRUST_PROXY=2` (ALB + nginx = 2 hops) and `APP_BASE_URL=https://srca.life` in Beanstalk Environment Properties; if `TRUST_PROXY` is `0` or `1`, Express drops `Secure` cookies.
  4. **Deploy Fails in `01_migrate.sh`:**
     - Check `/var/log/eb-hooks.log`. Confirm `MIGRATE_SECRET_ARN` is set and the EB instance role has `secretsmanager:GetSecretValue` for it (since `srca_app` cannot run DDL).
  5. **Restoring RDS from Backup:**
     - RDS Console → `srca-prod-db` → Automated backups / Snapshots → **Restore to point in time** (or snapshot) into `srca-db-subnets` with `DbSg` and `Public access: No` → update `host` in `srca/prod/db-app` Secrets Manager secret → restart EB app servers.

---

## Appendix A (Extra Credit +1 pt): CloudFormation VPC IaC Template
*(Validated via `aws cloudformation validate-template` and deployed as stack `srca-network` in `ap-southeast-2`.)*
```yaml
[FILL: Paste the exact reconciled YAML from app/infra/cloudformation/srca-vpc.yaml]
```
```
