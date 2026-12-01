# IS 404 Infrastructure Handoff Documentation — Solomon Rise & Care Association (SR&C)

**Team 4-07** · Liam Tanaka, Spencer Warren, James Richardson, Parker Morris  
**Live Custom DNS URL:** `https://srca.life` — ⏳ *not live yet: as of Tue Dec 1, 2026 the ACM certificate is issued and EB `srca-prod` is running the AWS sample app, but the SR&C app is NOT deployed*  
**GitHub PR (`feature → main`):** `https://github.com/ParkerMorris11/INTEX/pull/1` — ✅ merged (Tue Dec 1, 2026)  
**Status:** Draft — paste Spencer's live AWS outputs in the `[PASTE ...]` slots before exporting to PDF by **Thu Dec 3, 9:00 PM**.

> **Truth-pass legend (remove before export once every item is ✅):** ✅ built and verified · 🔧 code done, not live on AWS yet · ⏳ planned / in progress. Every claim below must be ✅ with evidence pasted in §8 before this becomes the PDF; anything still ⏳ on Thursday moves to a "Known gaps" line instead of being stated as fact.
>
> | Item | Status (as of Tue Dec 1, 2026, from Parker's AWS console check; re-check before export) |
> |---|---|
> | Custom VPC `srca-network` 10.20.0.0/16, 2 AZs, public + private subnets | ✅ live (CloudFormation) |
> | Route 53 hosted zone `srca.life` | ✅ live |
> | ACM certificate | ✅ issued (Tue Dec 1, 2026) |
> | ALB 443 listener with that certificate, 80→443 redirect, HSTS | ⏳ not verified: the redirect and HSTS ship with the app deploy (`.ebextensions/01_node.config`); confirm the 443 listener exists BEFORE deploying, or port 80 will redirect to nothing |
> | DNS `srca.life` → load balancer | ⏳ not verified |
> | Elastic Beanstalk env `srca-prod` | 🔧 running the AWS sample app (Tue Dec 1, 2026); **SR&C app not deployed yet** |
> | RDS PostgreSQL `srca-db` | 🔧 available (Tue Dec 1, 2026); private subnets / SG rule to be evidenced in §8; schema not created yet (bootstrap runs on first deploy) |
> | DB credentials + `SESSION_SECRET` from Secrets Manager | 🔧 loader code done (overnight PR #4); secrets not created in AWS yet |
> | `srca_app` runtime role | 🔧 created by `npm run db:bootstrap` (verified on a test database), not yet run on RDS |
> | RDS TLS verified with CA bundle | 🔧 code done (overnight PR #8: bundle in `app/certs/`, verification on by default in production); not live |
> | TOTP MFA | 🔧 works locally; encryption at rest (AES-256-GCM) + replay guard done in overnight PR #4, not live |
> | Automated backups + restore test | ⏳ RDS exists; backup retention to be evidenced; restore test not done (report measured restore time and data recency) |
> | CloudWatch log streaming | 🔧 configured in `.ebextensions`, not live |
> | GitHub PR merged to `main` | ✅ PR #1 merged (Tue Dec 1, 2026) |

---

## 1. Why SR&C Can Trust This Solution
*(Target design — true once every row in the legend above is ✅.)* Our infrastructure is built on AWS industry-standard isolation and least-privilege controls: the Node.js application runs on one instance in AWS Sydney (`ap-southeast-2`), behind a two-Availability-Zone, HTTPS-enforcing Application Load Balancer, while PostgreSQL lives in private database subnets unreachable from the public internet. All database credentials are stored in AWS Secrets Manager (never in code or plaintext config files), and the running application connects using a restricted `srca_app` role that cannot modify tables or alter the append-only audit log. Automated daily RDS backups (point-in-time restore within the retention window) and a restore test (⏳ to be run and screenshotted Wed) limit how much data SR&C could lose; the restore test will report the measured restore time and how recent the restored data was. Backups reduce data loss; they cannot promise zero data loss.

---

## 2. Hosting Region & Availability Zone Justification
- **Chosen Region:** **`ap-southeast-2` (Sydney, Australia)** — the geographically and network-closest AWS region to the Solomon Islands (subsea/satellite traffic from Honiara routes through Australia), minimizing round-trip latency for SR&C's field officers on slow/intermittent 3G/4G connections while serving US donors quickly via lightweight (<300 KB Lite) pages and static asset caching.
- **Availability Zones:** **2 AZs (`ap-southeast-2a` and `ap-southeast-2b`)** — the Application Load Balancer and subnets span both. To keep cost down Elastic Beanstalk runs **min 1, max 2** (`MinSize: 1` / `MaxSize: 2`; scales to 2 and Immutable deploys add a temporary second instance). If the single steady-state instance or its AZ fails, Auto Scaling replaces it; raising `MinSize` to 2 adds continuous multi-AZ failover.

---

## 3. Security, Reliability & Scalability Features

### Security
- **HTTPS Everywhere** ⏳ *(planned)*: ACM TLS certificate on ALB port `443` (`ELBSecurityPolicy-TLS13-1-2-2021-06`) with HTTP (`80`) → HTTPS (`443`) redirect and HSTS; `TRUST_PROXY=2` ensures secure `HttpOnly`/`SameSite` cookies behind ALB + nginx.
- **Network Isolation** ✅ VPC live / ⏳ RDS not created: Custom VPC (`10.20.0.0/16`, strictly non-overlapping with IS 404 lab CIDR `10.10.0.0/16`); RDS PostgreSQL sits in private subnets with Security Group ingress allowed **only** from the Beanstalk EC2 Security Group on port `5432`.
- **Secrets Management & Least Privilege** ⏳ *(in progress)*: The app signs in as `srca_app` with a password and `SESSION_SECRET` from **AWS Secrets Manager** via a scoped EC2 IAM instance role that can read the app secret only (the RDS master secret is denied; bootstrap runs outside the web instance); RDS TLS verified with the `ap-southeast-2` CA bundle (🔧 code done, PR #8; confirm live).
- **Application Security:** Staff RBAC (`admin`/`editor`/`viewer`/`field`), mandatory TOTP MFA with revocable 30-day trusted devices (✅ local; 🔧 encryption at rest + 30 s replay protection done in PR #4, not live), CSRF tokens, rate limiting, parameterized SQL (`$1, $2`), and append-only `audit_logs` protected by DB triggers.

### Reliability
- **Load balancer health checks** ⏳ *(planned)*: ALB spans `ap-southeast-2a` and `ap-southeast-2b`; `/health` returns 503 when the database is unreachable; 20-second connection draining (`DeregistrationDelay: 20`). With one instance, a deploy means a short outage.
- **Automated Daily Backups** ⏳ *(planned)*: RDS automated daily snapshots (7-day retention). Restore test **not done yet** — run it Wed (restore snapshot to a temp instance, query a row, screenshot, delete the temp instance) and paste the evidence here.
- **Offline-First Field Resilience** ✅ *(local, tested in `field-sync.test.js`)*: Field PWA stores entries and compressed photos in IndexedDB with idempotent UUIDs and durable conflict resolution (`field_entry_conflicts`) so intermittent connectivity never drops data.
- **Centralized Logging** 🔧 *(configured, not live)*: Elastic Beanstalk streams application and nginx logs to Amazon CloudWatch (7-day retention).

### Scalability
- **Auto Scaling Group** ⏳ *(planned)*: min 1, max 2 (`MinSize: 1`, `MaxSize: 2`), replaced automatically if it fails and scales to 2 (Immutable deploys also add a temporary second instance).
- **Stateless Web Tier** ✅ *(code)*: Express sessions persist in PostgreSQL (`session` table via `connect-pg-simple`), allowing seamless horizontal scaling across multiple EC2 instances without sticky-session fragility.
- **Cost-Aware Media & AI:** Compressed WebP/JPEG uploads (S3 presigned or DB fallback) and optional AWS Bedrock AI (shipped OFF at `$0/mo`, capped at 500 calls/mo).

---

## 4. Architecture Diagram & End-to-End Traffic Flow
`[INSERT LABELED ARCHITECTURE DIAGRAM: Internet -> Route 53 (srca.life) -> ALB (443 HTTPS / 80->443 redirect, AZ-a & AZ-b) -> Public Subnets (Beanstalk EC2 + nginx:80 -> Node:8080) -> Private Subnets (RDS PostgreSQL 16:5432) + AWS Secrets Manager + CloudWatch + S3]`

**Traffic Flow (Public Internet → Backend Database):**
1. A donor or field officer requests `https://srca.life`; **Route 53** resolves the Alias record to the **Application Load Balancer (ALB)** in `ap-southeast-2`.
2. Any plain `http://` request on port `80` is redirected (`301`) to `https://` on port `443`, where the ALB terminates TLS using the issued **ACM certificate**.
3. The ALB forwards decrypted HTTP traffic over the VPC to the healthy **Elastic Beanstalk EC2** instance on port `80` (**nginx** reverse proxy), which proxies to **Node.js/Express** on port `8080` (`TRUST_PROXY=2`).
4. On startup, the Node app reads the `srca_app` password from **AWS Secrets Manager** (`APP_SECRET_ARN`) using its scoped IAM instance role; env properties hold only ARNs and non-secret values. 🔧 *Code done, not live.*
5. Express executes parameterized SQL queries over **TLS-verified PostgreSQL (`5432`)** to the **RDS PostgreSQL 16** instance in the private subnet (Security Group restricts `5432` strictly to the EC2 SG) and returns the rendered HTML/JSON response back through nginx and the ALB.

---

## 5. Application Health Checks & Troubleshooting Guide
- **Quick Health Check:** Visit `https://srca.life/health` — healthy response returns HTTP `200` with JSON `{"status":"ok","db":{"status":"up","latencyMs":...}}`; if the database ping fails it returns `503` with `{"status":"degraded","db":{"status":"down"}}`.
- **Beanstalk Console:** Open *Elastic Beanstalk → Environments → srca-prod*; confirm **Health = Ok (Green)** and review *Events* for recent deploys or scaling actions.
- **Logs:** Open *CloudWatch → Log groups* (or *Beanstalk → Logs → Request Last 100 Lines*) to inspect `web.stdout.log` (Node/Express errors) and `nginx/error.log`.
- **Common Troubleshooting:**
  - *HTTP 502/503:* Check `web.stdout.log` for startup errors (usually missing Secrets Manager permission or DB Security Group rule).
  - *`/health` shows `db.status: down`:* Verify RDS instance status is `Available`, confirm EC2 SG is allowed on RDS SG port `5432`, and check `rds-ap-southeast-2-bundle.pem` path.
  - *Staff locked out of MFA:* Any Master Admin can reset a staff user's MFA or revoke a lost phone's trusted device under `/admin/users`.

---

## 6. Database Roles & Grants (Least Privilege)
*(Full runnable SQL in `docs/is402/roles_grants.sql`)*
- **RDS master (bootstrap and migrations only, run outside the web instance):** owns the schema; its password is the RDS-managed secret. Neither the running app nor the web instance's IAM role can read it (see the closed risk below).
- **`srca_app` (Runtime Application Role — used by Node/Express in production):**
  - `USAGE` on schema `public` (NO `CREATE` on schema)
  - `SELECT, INSERT, UPDATE, DELETE` on all tables in schema `public`
  - `USAGE, SELECT` on all sequences in schema `public`
  - **Explicitly REVOKED:** `UPDATE, DELETE, TRUNCATE` on `audit_logs` (append-only security)
- **`PUBLIC`:** `CREATE` revoked on schema `public`.
- **`srca_ops` schema (bootstrap bookkeeping):** bcrypt fingerprints of the last applied `DB_APP_PASSWORD` / `SEED_PASSWORD`, so redeploys only change them when the secret changed. No grants: `srca_app` cannot see it.

### Closed risk (B2, Tue Dec 1, 2026): the instance role can no longer read the master secret
Earlier builds ran `npm run db:bootstrap` in the predeploy hook on the web instance, so the EC2 instance role needed `secretsmanager:GetSecretValue` on the RDS master secret. That is now closed in IAM, not just in code:
- **IAM:** the inline policy `srca-read-secrets` on `aws-elasticbeanstalk-ec2-role` allows `GetSecretValue` on `srca/app-*` only. A read-only `iam simulate-principal-policy` returns `implicitDeny` for the RDS master secret, and no secret resource policy grants it another way (`docs/is404/evidence/eb-instance-role.txt`).
- **Code (PR #13):** the predeploy and config-deploy hooks (`01_db_preflight.sh`) need only `DB_HOST` and `APP_SECRET_ARN`, `unset DB_SECRET_ARN`, and run `npm run db:preflight` as `srca_app`, which fails the deploy if any bundled migration is not applied. At boot the app also removes `DB_SECRET_ARN` from its environment and never requests the master secret (tested).
- **Bootstrap** runs as the master **outside** the web instance, from a short-lived runner with its own role (`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`); CodeBuild in the VPC is the planned replacement.
- **Still open:** splitting `SEED_PASSWORD` out of the runtime app secret, and detaching the two unneeded managed policies (`AWSElasticBeanstalkWorkerTier`, `AWSElasticBeanstalkMulticontainerDocker`) from the instance role.

---

## 7. Monthly AWS Cost Estimate (Range & Assumptions)
- **Estimated Monthly Range:** **`$55 – $100 / month`** *(update with exact AWS Pricing Calculator export for `ap-southeast-2` on Wednesday)*
- **Assumptions:**
  - Elastic Beanstalk EC2: 1 × `t3.small` (or `t4g.small`) in `ap-southeast-2` (`Min 1 / Max 1`): ~$17/mo
  - Application Load Balancer (1 ALB, low LCU traffic): ~$18–$22/mo
  - RDS PostgreSQL 16 (`db.t4g.micro`, 20 GB gp3 storage, 7-day automated backups, Single-AZ): ~$15–$22/mo
  - VPC: **No NAT Gateway** (saves ~$35/mo; EC2 instances sit in public subnets with SG locked to ALB-only ingress)
  - Route 53 hosted zone (`srca.life`): ~$0.50/mo + ~$12/yr domain registration
  - AWS Secrets Manager (2–3 secrets): ~$1.20/mo
  - S3 + CloudWatch Logs (7-day retention) + SES transactional email: ~$1–$5/mo
  - AWS Bedrock AI Helper: **`$0/mo` (shipped OFF)**; `<$1/mo` if enabled at <500 calls/mo.

---

## 8. Live AWS Evidence Slots (Paste Before Exporting PDF)

### A. Elastic Beanstalk Saved Configuration (Full Text)
```yaml
[PASTE FULL SAVED CONFIGURATION TEXT — VERIFY ZERO PLAINTEXT PASSWORDS]
```

### B. AWS CloudShell `describe-subnets` & `describe-vpcs` Output
```text
[PASTE EXACT CLOUDSHELL OUTPUT FOR srca-network VPC]
```

### C. AWS Aurora & RDS Database Table Screenshot
`[INSERT SCREENSHOT SHOWING: DB identifier | Status | Role | Engine | Region & AZ]`

### D. Optional Extra Credit (+1 pt): CloudFormation VPC Template
- File: `app/infra/cloudformation/srca-vpc.yaml`, body byte-identical to the template of the live stack `srca-network` with only a 5-line comment header added (`CREATE_COMPLETE` 2026-11-30; drift detection 2026-12-01: `IN_SYNC`, 13/13 supported resources in sync, 0 drifted). `aws cloudformation validate-template` passes. Notes: `app/infra/cloudformation/README.md`. *(Paste the full YAML here as the appendix.)*
