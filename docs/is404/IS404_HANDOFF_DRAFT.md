# IS 404 Infrastructure Handoff Documentation — Solomon Rise & Care Association (SR&C)

**Team 4-07** · Liam Tanaka, Spencer Warren, James Richardson, Parker Morris  
**Live Custom DNS URL:** `https://srca.life` — ✅ *live: the SR&C app runs on EB `srca-prod` (version `srca-6fc6643-20261201163725`, Immutable deploy Tue Dec 1, 2026 16:37–16:47 MST, smoke 13/14 — the one miss is the ALB port-80 redirect keeping an explicit `:443`; previous release `srca-1723c91-20261201150445` (CRM))*  
**GitHub PR (`feature → main`):** `https://github.com/ParkerMorris11/INTEX/pull/1` — ✅ merged (Tue Dec 1, 2026)  
**Status:** Draft — paste Spencer's live AWS outputs in the `[PASTE ...]` slots before exporting to PDF by **Thu Dec 3, 9:00 PM**.

> **Truth-pass legend (remove before export once every item is ✅):** ✅ built and verified · 🔧 built or deployed, one check still open · ⏳ planned / in progress. Every claim below must be ✅ with evidence pasted in §8 before this becomes the PDF; anything still ⏳ on Thursday moves to a "Known gaps" line instead of being stated as fact.
>
> | Item | Status (as of Tue Dec 1, 2026 16:55 MST, from `docs/is404/evidence/` and the runbook's Result section; re-check before export) |
> |---|---|
> | Custom VPC `srca-network` 10.20.0.0/16, 2 AZs, public + private subnets | ✅ live (CloudFormation) |
> | Route 53 hosted zone `srca.life` | ✅ live |
> | ACM certificate | ✅ issued (Tue Dec 1, 2026) |
> | ALB 443 listener with that certificate, 80→443 redirect, HSTS | ✅ 443 HTTPS (`ELBSecurityPolicy-TLS13-1-2-2021-06`, ACM cert) and 80 → 301 HTTPS (`lb-listeners.txt`; smoke checks HTTP→HTTPS 301). HSTS header: capture in §8 |
> | DNS `srca.life` → load balancer | ✅ public HTTPS on `https://srca.life` passed (`vpc-subnets.txt`); screenshot the Route 53 alias for §8 |
> | Elastic Beanstalk env `srca-prod` | ✅ Ready/Green on the SR&C app `srca-6fc6643-20261201163725` (Immutable deploy 16:37–16:47 MST, 0 ERROR events, 0 ALB 5xx; built from `main` at `6fc6643`) |
> | RDS PostgreSQL `srca-db` | ✅ available, not publicly accessible, in private subnets `srca-db-a`/`srca-db-b`; 5432 open only to a security group on the EB instance (live: the EB-managed SG since 14:40 MST Dec 1; `rds-sg-ingress.txt` is the 11:42 MST snapshot showing `AppSg`, re-capture before export; `rds-srca-db.txt`). Schema at 15 migrations, applied by the bootstrap runner outside the web instance (runbook) |
> | DB credentials + `SESSION_SECRET` from Secrets Manager | ✅ app reads `srca/app` at boot and connects as `srca_app`; EB properties hold ARNs only; `DB_SECRET_ARN` removed from EB on Dec 1 (`eb-env-var-names.txt`, `post-deploy-hardening.txt`) |
> | `srca_app` runtime role | ✅ live on RDS; exact grants and `db:preflight` as `srca_app` verified by the bootstrap runner (runbook G4/G5) |
> | RDS TLS verified with CA bundle | 🔧 deployed (PR #8: bundle in `app/certs/`, verification on by default in production); `PGSSL_REJECT_UNAUTHORIZED` is set on EB, so confirm its value is not `false` before export |
> | TOTP MFA | 🔧 deployed with the app (encryption at rest + replay guard, PR #4); admin MFA enforcement check is pending (S3, Thu Dec 3 AM, `post-deploy-hardening.txt`) |
> | Automated backups + restore test | ✅ automated backups live: 7-day retention, encrypted snapshots (`rds-srca-db.txt`). Restore tested Dec 2: Available in about 3 to 4 min, data as of the snapshot, all business row counts match (`rds-restore-test-2026-12-02.md`) |
> | CloudWatch log streaming | ✅ live, 7-day retention (`cloudwatch-errors-last-2h.txt`) |
> | GitHub PR merged to `main` | ✅ PR #1 merged (Tue Dec 1, 2026) |

---

## 1. Why SR&C Can Trust This Solution
*(Target design — true once every row in the legend above is ✅.)* Our infrastructure is built on AWS industry-standard isolation and least-privilege controls: the Node.js application runs on one instance in AWS Sydney (`ap-southeast-2`), behind a two-Availability-Zone, HTTPS-enforcing Application Load Balancer, while PostgreSQL lives in private database subnets unreachable from the public internet. All database credentials are stored in AWS Secrets Manager (never in code or plaintext config files), and the running application connects using a restricted `srca_app` role that cannot modify tables or alter the append-only audit log. Automated daily RDS backups (point-in-time restore within the retention window) and a restore test (⏳ to be run and screenshotted Wed) limit how much data SR&C could lose; the restore test will report the measured restore time and how recent the restored data was. Backups reduce data loss; they cannot promise zero data loss.

---

## 2. Hosting Region & Availability Zone Justification
- **Chosen Region:** **`ap-southeast-2` (Sydney, Australia)** — the geographically and network-closest AWS region to the Solomon Islands (subsea/satellite traffic from Honiara routes through Australia), minimizing round-trip latency for SR&C's field officers on slow/intermittent 3G/4G connections while serving US donors quickly via lightweight (<300 KB Lite) pages and static asset caching.
- **Availability Zones:** **2 AZs (`ap-southeast-2a` and `ap-southeast-2b`)** — the Application Load Balancer and subnets span both. To keep cost down Elastic Beanstalk runs **one instance** (`MinSize: 1` / `MaxSize: 1`): if it or its AZ fails, Auto Scaling replaces it and the site is briefly unavailable. Raising `MaxSize`/`MinSize` later adds failover.

---

## 3. Security, Reliability & Scalability Features

### Security
- **HTTPS Everywhere** ✅ *(live, `lb-listeners.txt`)*: ACM TLS certificate on ALB port `443` (`ELBSecurityPolicy-TLS13-1-2-2021-06`) with HTTP (`80`) → HTTPS (`443`) redirect and HSTS; `TRUST_PROXY=2` ensures secure `HttpOnly`/`SameSite` cookies behind ALB + nginx.
- **Network Isolation** ✅ *(live, `rds-sg-ingress.txt`)*: Custom VPC (`10.20.0.0/16`, strictly non-overlapping with IS 404 lab CIDR `10.10.0.0/16`); RDS PostgreSQL sits in private subnets with Security Group ingress on port `5432` allowed **only** from a security group attached to the EB instance (since 14:40 MST Dec 1 the live source is the EB-managed instance SG; the CloudFormation template and the 11:42 MST snapshot `rds-sg-ingress.txt` still show `AppSg`, so re-capture `describe-security-groups` for §8).
- **Secrets Management & Least Privilege** ✅ *(live)*: The app signs in as `srca_app` with a password and `SESSION_SECRET` from **AWS Secrets Manager** via a scoped EC2 IAM instance role that can read the app secret only (the RDS master secret is denied; bootstrap runs outside the web instance); RDS TLS verified with the `ap-southeast-2` CA bundle (🔧 deployed, PR #8; confirm the EB `PGSSL_REJECT_UNAUTHORIZED` value).
- **Application Security:** Staff RBAC (`admin`/`editor`/`viewer`/`field`), mandatory TOTP MFA with revocable 30-day trusted devices (🔧 deployed with encryption at rest + 30 s replay protection, PR #4; admin MFA enforcement check pending Thu Dec 3), CSRF tokens, rate limiting, parameterized SQL (`$1, $2`), and append-only `audit_logs` protected by DB triggers.

### Reliability
- **Load balancer health checks** ✅ *(live: health check path `/health` since Dec 1, `post-deploy-hardening.txt`)*: ALB spans `ap-southeast-2a` and `ap-southeast-2b`; `/health` returns 503 when the database is unreachable; 20-second connection draining (`DeregistrationDelay: 20`). With one instance, a deploy means a short outage.
- **Automated Daily Backups** ✅ *(live, `rds-srca-db.txt`)*: RDS automated daily snapshots (7-day retention, encrypted). **Restore tested ✅ Dec 2** (`rds-restore-test-2026-12-02.md`): tonight's snapshot was restored to a new private, encrypted instance, which was Available in **about 3 to 4 minutes**. Read-only as `srca_app`, every business table's row count and newest id/timestamp matched production. The only differences are migrations 020/021 (run after the snapshot) and pruned login sessions. The copy, the runner and the temporary role were then deleted. The newest automated daily snapshot also restored in the same time.
- **Offline-First Field Resilience** ✅ *(local, tested in `field-sync.test.js`)*: Field PWA stores entries and compressed photos in IndexedDB with idempotent UUIDs and durable conflict resolution (`field_entry_conflicts`) so intermittent connectivity never drops data.
- **Centralized Logging** ✅ *(live, `cloudwatch-errors-last-2h.txt`)*: Elastic Beanstalk streams application and nginx logs to Amazon CloudWatch (7-day retention).

### Scalability
- **Auto Scaling Group** ✅ *(live, ASG spans 2a + 2b, `lb-listeners.txt`)*: min 1, max 2 (`MinSize: 1`, `MaxSize: 2`), replaced automatically if it fails and scales to 2 (Immutable deploys also add a temporary second instance).
- **Stateless Web Tier** ✅ *(code)*: Express sessions persist in PostgreSQL (`session` table via `connect-pg-simple`), allowing seamless horizontal scaling across multiple EC2 instances without sticky-session fragility.
- **Cost-Aware Media & AI:** Compressed WebP/JPEG uploads (S3 presigned or DB fallback) and optional AWS Bedrock AI (shipped OFF at `$0/mo`, capped at 500 calls/mo).

---

## 4. Architecture Diagram & End-to-End Traffic Flow
`[INSERT LABELED ARCHITECTURE DIAGRAM: Internet -> Route 53 (srca.life) -> ALB (443 HTTPS / 80->443 redirect, AZ-a & AZ-b) -> Public Subnets (Beanstalk EC2 + nginx:80 -> Node:8080) -> Private Subnets (RDS PostgreSQL 16:5432) + AWS Secrets Manager + CloudWatch + S3]`

**Traffic Flow (Public Internet → Backend Database):**
1. A donor or field officer requests `https://srca.life`; **Route 53** resolves the Alias record to the **Application Load Balancer (ALB)** in `ap-southeast-2`.
2. Any plain `http://` request on port `80` is redirected (`301`) to `https://` on port `443`, where the ALB terminates TLS using the issued **ACM certificate**.
3. The ALB forwards decrypted HTTP traffic over the VPC to the healthy **Elastic Beanstalk EC2** instance on port `80` (**nginx** reverse proxy), which proxies to **Node.js/Express** on port `8080` (`TRUST_PROXY=2`).
4. On startup, the Node app reads the `srca_app` password from **AWS Secrets Manager** (`APP_SECRET_ARN`) using its scoped IAM instance role; env properties hold only ARNs and non-secret values. ✅ *Live (`eb-env-var-names.txt`).*
5. Express executes parameterized SQL queries over **TLS-verified PostgreSQL (`5432`)** to the **RDS PostgreSQL 16** instance in the private subnet (Security Group restricts `5432` strictly to the EC2 SG) and returns the rendered HTML/JSON response back through nginx and the ALB.

**Separate media host (added Dec 2):** `media.srca.life`: CloudFront in front of a private S3 bucket, serves the home-page video only; the app, load balancer and database path is unchanged. **CloudFront is NOT in front of the main site.** Details, checks and removal steps: `docs/is404/evidence/media-cdn-2026-12-02.md`.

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
- **`srca_ops` schema (bootstrap bookkeeping):** bcrypt fingerprints of the last applied `DB_APP_PASSWORD` / `SEED_PASSWORD`, so a bootstrap run only changes them when the secret changed. Bootstrap runs outside the web instance; a deploy only runs the read-only preflight, so changing a password needs a bootstrap run. No grants: `srca_app` cannot see it.

### Closed risk (B2, Tue Dec 1, 2026): the instance role can no longer read the master secret
Earlier builds ran `npm run db:bootstrap` in the predeploy hook on the web instance, so the EC2 instance role needed `secretsmanager:GetSecretValue` on the RDS master secret. That is now closed in IAM, not just in code:
- **IAM:** the inline policy `srca-read-secrets` on `aws-elasticbeanstalk-ec2-role` allows `GetSecretValue` on `srca/app-*` only. A read-only `iam simulate-principal-policy` returns `implicitDeny` for the RDS master secret, and no secret resource policy grants it another way (`docs/is404/evidence/eb-instance-role.txt`).
- **Code (PR #13):** the predeploy and config-deploy hooks (`01_db_preflight.sh`) need only `DB_HOST` and `APP_SECRET_ARN`, `unset DB_SECRET_ARN`, and run `npm run db:preflight` as `srca_app`, which fails the deploy if any bundled migration is not applied. At boot the app also removes `DB_SECRET_ARN` from its environment and never requests the master secret (tested).
- **Bootstrap** runs as the master **outside** the web instance, from a short-lived runner with its own role (`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`); CodeBuild in the VPC is a possible future replacement (not scheduled).
- **Also done:** `DB_SECRET_ARN` removed from the EB environment, and the unneeded `AWSElasticBeanstalkWorkerTier` and `AWSElasticBeanstalkMulticontainerDocker` policies detached from the instance role (Dec 1, 13:54–13:58 MST, `docs/is404/evidence/post-deploy-hardening.txt`).
- **Still open:** splitting `SEED_PASSWORD` out of the runtime app secret.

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
  - Media host `media.srca.life` (CloudFront + private S3, ~16 MB of video, not in front of the main site): ~$0–0.05/mo estimate, inside CloudFront's always-free tier (1 TB + 10M requests/mo)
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
- File: `app/infra/cloudformation/srca-vpc.yaml`, body byte-identical to the template of the live stack `srca-network` with only a 5-line comment header added (`CREATE_COMPLETE` 2026-11-30; drift detection 2026-12-01: `IN_SYNC`, 13/13 supported resources in sync, 0 drifted — this check predates the 14:40 MST Dec 1 DbSg ingress change; re-run drift detection before export, DbSg is expected to show MODIFIED). `aws cloudformation validate-template` passes. Notes: `app/infra/cloudformation/README.md`. *(Paste the full YAML here as the appendix.)*
