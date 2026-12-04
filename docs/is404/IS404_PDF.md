# IS 404 Production Cloud Deployment — Solomon Rise & Care (SR&C)

**Team 4-07 · INTEX Fall 2026 · Region: `ap-southeast-2` (Sydney) · Live URL: <https://srca.life>**

> All live AWS facts below come from read-only verification on Tue Dec 1–Wed Dec 2, 2026 (baseline 11:42 MST Dec 1; Immutable deploys `30efa09`, `1723c91`, `6fc6643`, and `7baee16`; final read-only verification of all 31 items at 22:55–23:05 MST Dec 1 in [`final-verification-2026-12-01.md`](evidence/final-verification-2026-12-01.md); email switch-on + `MFA_EXEMPT_EMAILS` hotfix `99824cb` at 10:10–10:52 MST Dec 2; and sixth deploy: migrations `017`–`019`, `022` + Immutable deploy `srca-b344ab7-20261202120739` (`b344ab7`) verified at 12:26 MST Dec 2, see [`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) §12; migrations `023`–`025` and the later deploys of Dec 2–3, ending with `srca-d609a08-20261203233619`, are covered in the **Final production status** box below). Sanitized evidence files live in [`docs/is404/evidence/`](evidence/README.md) with account IDs masked and zero secret values.

---

## Final production status (final deploy: Dec 3, 2026, 11:42–11:52 PM MT)

| Item | Final value (source) |
|---|---|
| Live release label | `srca-d609a08-20261203233619` (`main` commit `d609a08`), `Ready / Green / Ok`, deployed with `DeploymentPolicy=Immutable` (new instance `i-0eb95ce55cd4a2e0e` replaced `i-09b1e07d7497d50bd`), 0 ALB 5xx during the window, 15/15 post-deploy smoke checks passed (deploy log of Dec 3, 11:52 PM MT, step G8). The release before it was `srca-7d72eaf-20261203213423`. |
| Migrations applied in production | `001`–`025` (25 files). `024_field_notes.sql` (field app Notes tab, table `field_notes`) and `025_business_days_utc.sql` (`business_days_between()` normalised to UTC calendar dates) were applied out of band on Dec 3 at 11:39 PM MT; the ledger check read `25 migrations`, `srca_app` holds only `SELECT, INSERT, UPDATE, DELETE` on `field_notes` (sequence `USAGE, SELECT`), and a second bootstrap run would be a no-op. Snapshot taken first: `srca-db-pre-024-202612032330`. Earlier migrations: [`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) §12 and §14. |
| Migrations in the repo (`main`) | **25** files, `001`–`025`, identical to production. No schema gap. |
| Public giving demo | `/give` returns 404 in production (donations switched off). |
| Grader demo account and MFA exemption | The grader account is exempt from MFA via `MFA_EXEMPT_EMAILS` (set in the saved configuration since Dec 2) so graders can sign in with email and password only; every other app account keeps TOTP MFA. The demo password is not printed in this PDF; it is supplied separately in the submission. The exemption has **not** been removed. |

**Schema note.** The earlier gap (repo at 24 migrations, production at 23) is closed: `024` and `025` were applied before this deploy, so the repo's `srca_init.sql`, ERD and `app/src/db/migrations/` match the live database.

---

## 0. IS 404 Rubric Coverage Table (`404-01`–`404-31`)

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| `404-01` | Team owns AWS charges / billing alert | §6 cost breakdown (~$65–75/mo list, $0 net credits); budget `aws-course-cost-budget` ($100/mo) | **Done** |
| `404-02` | Least privilege (IAM, SGs, Secrets Manager, DB) | §2 Security, §5 DB Grants; [`eb-instance-role.txt`](evidence/eb-instance-role.txt), [`rds-sg-ingress.txt`](evidence/rds-sg-ingress.txt) (11:42; 5432 from `AppSg` only, true again since 23:29 MST), [`post-deploy-hardening.txt`](evidence/post-deploy-hardening.txt); 23:15 MST live: `WebTier` + `srca/app` read only (SSM policy detached 23:14), master secret `implicitDeny` and rotated 23:17, `srca-claude-readonly` key inactive, EB bucket Block Public Access on ([`final-verification-2026-12-01.md`](evidence/final-verification-2026-12-01.md) §5) | **Partly** *(three IAM admin users have no MFA device, a conscious choice by Parker as last recorded; grader demo account is MFA-exempt until after grading; see Final production status box)* |
| `404-03` | Justify AWS Region (Solomon Islands vs. US) | §2 Region & AZ Selection (`ap-southeast-2` Sydney) | **Done** |
| `404-04` | Justify AZ selection & count (2+ AZs) | §2 Region & AZ Selection (`ap-southeast-2a` & `2b`); [`vpc-subnets.txt`](evidence/vpc-subnets.txt) | **Done** |
| `404-05` | Custom VPC, CIDR non-overlapping `10.10.0.0/16` | `srca-vpc` (`10.20.0.0/16`, `IsDefault: false`); [`vpc-subnets.txt`](evidence/vpc-subnets.txt) | **Done** *(CloudShell capture in §1.2)* |
| `404-06` | Subnets across 2+ AZs (public + private DB) | `srca-public-a/b`, `srca-db-a/b` across `2a`/`2b`; [`vpc-subnets.txt`](evidence/vpc-subnets.txt) | **Done** *(CloudShell capture in §1.2)* |
| `404-07` | Live web app deployed to EB in custom VPC | <https://srca.life>, EB `srca-prod` Ready/Green; [`eb-environment.txt`](evidence/eb-environment.txt), [`post-deploy-hardening.txt`](evidence/post-deploy-hardening.txt) | **Done** |
| `404-08` | Load-balanced EB across 2+ AZs (Min ≥ 1) | ALB in `2a`+`2b`, ASG Min 1 / Max 2 in `2a`+`2b`; [`lb-listeners.txt`](evidence/lb-listeners.txt), [`eb-environment.txt`](evidence/eb-environment.txt) | **Done** |
| `404-09` | Custom DNS domain (not `*.elasticbeanstalk.com`) | Route 53 `srca.life` + `www.srca.life` → ALB | **Done** |
| `404-10` | HTTPS with valid TLS certificate | ACM cert (`srca.life` + `www`), TLS 1.3/1.2 on ALB 443; [`lb-listeners.txt`](evidence/lb-listeners.txt) | **Done** |
| `404-11` | Automatic HTTP → HTTPS redirect | ALB port 80 → 301 HTTPS (path + query kept); Express also 301s `www.srca.life` → `https://srca.life` (PR #40); verified live 16:47 MST post-deploy smoke; listener config in [`lb-listeners.txt`](evidence/lb-listeners.txt) | **Done** |
| `404-12` | Managed PostgreSQL on RDS in custom VPC | `srca-db` PG 16.13 `db.t4g.micro`, private, encrypted; [`rds-srca-db.txt`](evidence/rds-srca-db.txt) | **Done** *(screenshot in §1.3)* |
| `404-13` | DB credentials in Secrets Manager (zero plaintext) | `srca/app` + RDS master in Secrets Manager; `npm run scrub` 0 FAIL | **Done** |
| `404-14` | EB env properties reference Secrets Manager | `APP_SECRET_ARN` only (`DB_SECRET_ARN` removed in S1); [`post-deploy-hardening.txt`](evidence/post-deploy-hardening.txt) | **Done** |
| `404-15` | Merged `feature` → `main` GitHub PR | PR #1 (`67c656c`), plus #18, #19, #21, #24, #26, #31, #32, #33, #40, #47, #48, #49, #51, #54, #60, #61 | **Done** *(screenshot in §1)* |
| `404-16` | PDF: clickable live custom URL | §1 (<https://srca.life>) | **Done** |
| `404-17` | PDF: full EB Saved Configuration text | §1.1: saved configuration `is404-final`, saved 2026-12-02 11:01 MST (pre-noon-deploy; option settings unchanged by `b344ab7`), full text pasted with account IDs masked | **Done** |
| `404-18` | PDF: complete CloudShell `describe-subnets` output | §1.2: output text plus CloudShell screenshot taken 2026-12-02 in `ap-southeast-2` | **Done** |
| `404-19` | PDF: complete CloudShell `describe-vpcs` output | §1.2: output text plus CloudShell screenshot taken 2026-12-02 in `ap-southeast-2` | **Done** |
| `404-20` | PDF: RDS Databases table screenshot (5 columns) | §1.3: `rds-databases-table-2026-12-02.png`, cropped RDS console table captured 2026-12-02 in `ap-southeast-2` (no account number in frame; committed under `evidence/`). The five required columns DB identifier, Status, Role, Engine and Region & AZ are all fully visible and legible in the source image (1568 px wide); extra columns `Upgrade…` and `Size` are cut off at the right edge, which does not affect the five required ones | **Done** *(legibility re-check in the exported PDF is listed in the PR)* |
| `404-21` | PDF: clickable merged PR URL | §1 (<https://github.com/ParkerMorris11/INTEX/pull/1>) | **Done** |
| `404-22` | PDF: 2–4 sentence customer trust summary | §2 Trust Summary | **Done** |
| `404-23` | PDF: Security bulleted list | §2 Security | **Done** |
| `404-24` | PDF: Reliability bulleted list | §2 Reliability | **Done** |
| `404-25` | PDF: Scalability bulleted list | §2 Scalability | **Done** |
| `404-26` | PDF: labeled architecture diagram | §3 (`docs/is404/diagrams/architecture.png` + `data-flow.png`) | **Done** |
| `404-27` | PDF: end-to-end traffic flow explanation | §3 Traffic Flow Explanation | **Done** |
| `404-28` | PDF: health check & troubleshooting runbook | §4 Health Check, Monitoring & Troubleshooting | **Done** |
| `404-29` | PDF: all DB roles & all grants per role | §5 DB Roles & Grants (all 25 migrations applied in production (`001`–`025`), incl. CRM `013`–`015`, `srca_readonly` `016`, CMS/stories/consent `017`–`019`, `022`, AI drafts `020`–`021`, demo gifts `023`, field notes `024`, and UTC business-days function `025`) | **Done** |
| `404-30` | PDF: monthly cost range + assumptions | §6 Monthly Cost Estimate & Assumptions | **Done** |
| `404-31` | Extra credit (+1 pt): CloudFormation VPC IaC | §7 (`app/infra/cloudformation/srca-vpc.yaml`, `srca-network`; drift re-run 23:32 MST: `IN_SYNC`, 13/13, after `DbSg` was put back to `AppSg`) | **Done** *(full YAML in Appendix B)* |

> The console captures in section 1 were taken on 2026-12-02 from the AWS console in `ap-southeast-2`.

---

## 1. Required Submission Links & Captures (`404-16`–`404-21`)

- **Live Production URL (`404-07`, `404-09`, `404-10`, `404-11`, `404-16`):** <https://srca.life> — deployed on AWS Elastic Beanstalk (`srca-prod`, Node.js 22 on Amazon Linux 2023, release `srca-d609a08-20261203233619` (`Ready / Green / Ok`, Dec 3, 11:52 PM MT; see the Final production status box), with `DeploymentPolicy=Immutable` retained, `EMAIL_DISPATCH_ENABLED=true`, `SES_FROM_EMAIL` configured, and migrations `001`–`025` applied (see the box above). The Dec 2 12:26 PM MT verification of release `srca-b344ab7-20261202120739` (migrations `001`–`022`) is in [`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) §12), HTTPS via ACM certificate for `srca.life` + `www.srca.life`, TLS 1.3/1.2 `ELBSecurityPolicy-TLS13-1-2-2021-06`, ALB port 80 → 301 HTTPS redirect, `www` → apex 301 in Express (evidence: [`eb-environment.txt`](evidence/eb-environment.txt), [`lb-listeners.txt`](evidence/lb-listeners.txt), [`post-deploy-hardening.txt`](evidence/post-deploy-hardening.txt)).
- **Merged Feature → Main Pull Request (`404-15`, `404-21`):** <https://github.com/ParkerMorris11/INTEX/pull/1> (merged `67c656c`). Additional PRs merged to `main` (IS 404 + supporting): #18 (bootstrap + deploy runbook), #19 (adaptive site mode), #21 (canonical CloudFormation VPC), #24 (AWS review + cost plan), #26 (live architecture & data-flow diagrams), #31 (sanitized evidence), #32/#33 (PDF source), #40 (canonical redirects), #47 (CSP hardening), #48 (migration-runner safety), #49 (adaptive-mode query key), #51 (inquiry-form follow-ups, in the deployed release), #54 (`npm run check` on Node 22; tooling only, merged after the deploy), #60 (16:35 production verification), #61 (this PDF's final facts).

![Merged PR #1](/Users/parkermorris/.srca-work/is404-evidence/pr1-merged.png)

### 1.1 Saved Elastic Beanstalk Configuration (`404-17`)
*Full saved configuration `is404-final`, saved **pre-noon-deploy** on 2026-12-02 at 11:01 MST from the live `srca-prod` environment (after the 10:10–10:52 MST email switch-on and `MFA_EXEMPT_EMAILS` hotfix; the subsequent 12:16–12:25 MST `b344ab7` deploy kept the same option settings and `DeploymentPolicy: Immutable`). Account IDs are masked as `[redacted]`. It holds no plaintext secrets. It shows `EnvironmentType: LoadBalanced`, `HealthCheckPath: /health`, two subnets in two AZs, the HTTPS listener on 443 with its certificate, `EMAIL_DISPATCH_ENABLED: true`, `SES_FROM_EMAIL`, `MFA_EXEMPT_EMAILS` (graders' demo account signs in without an authenticator; every other account keeps MFA), and `APP_SECRET_ARN` (a reference to Secrets Manager) with no `DB_SECRET_ARN`.*

```text
EnvironmentConfigurationMetadata:
  DateCreated: '1796234487000'
  DateModified: '1796234487000'
Platform:
  PlatformArn: arn:aws:elasticbeanstalk:ap-southeast-2::platform/Node.js 22 running
    on 64bit Amazon Linux 2023/6.12.4
OptionSettings:
  aws:elasticbeanstalk:command:
    DeploymentPolicy: Immutable
  aws:ec2:instances:
    InstanceTypes: t3.micro
  aws:elasticbeanstalk:application:environment:
    PHOTO_STORAGE: db
    APP_SECRET_ARN: arn:aws:secretsmanager:ap-southeast-2:[redacted]:secret:srca/app-S9PmcO
    AWS_REGION: ap-southeast-2
    MFA_EXEMPT_EMAILS: grader@srca.life
    NODE_ENV: production
    EMAIL_DISPATCH_ENABLED: true
    SES_FROM_EMAIL: no-reply@srca.life
    DB_HOST: srca-db.cjm8cok4k7jn.ap-southeast-2.rds.amazonaws.com
  aws:elasticbeanstalk:environment:
    ServiceRole: aws-elasticbeanstalk-service-role
    EnvironmentType: LoadBalanced
    LoadBalancerType: application
  aws:elasticbeanstalk:healthreporting:system:
    SystemType: enhanced
  aws:ec2:vpc:
    Subnets: subnet-0bc4dd43f9447baaa,subnet-05768f4f818acdc36
    VPCId: vpc-077ce199d817f3709
    ELBSubnets: subnet-0bc4dd43f9447baaa,subnet-05768f4f818acdc36
    ELBScheme: public
    AssociatePublicIpAddress: true
  aws:elbv2:loadbalancer:
    ManagedSecurityGroup: sg-0a9ee7698337a4d61
    SecurityGroups: sg-0a9ee7698337a4d61
  aws:elbv2:listener:443:
    SSLPolicy: ELBSecurityPolicy-TLS13-1-2-2021-06
    SSLCertificateArns: arn:aws:acm:ap-southeast-2:[redacted]:certificate/5a776fe6-d9a8-45b8-95dc-eff459deac8f
    Protocol: HTTPS
  aws:autoscaling:launchconfiguration:
    SecurityGroups: sg-0c927f707bf655a39
    DisableIMDSv1: true
    IamInstanceProfile: aws-elasticbeanstalk-ec2-role
  aws:elasticbeanstalk:environment:process:default:
    MatcherHTTPCode: '200'
    HealthCheckPath: /health
  aws:autoscaling:asg:
    MinSize: '1'
    MaxSize: '2'
EnvironmentTier:
  Type: Standard
  Name: WebServer
AWSConfigurationTemplateVersion: 1.1.0.0
Tags:
  project: intex
```

*The port 80 to HTTPS redirect is a load balancer listener rule, so it does not appear in the saved configuration; it is recorded in [`lb-listeners.txt`](evidence/lb-listeners.txt). The live option settings from before the configuration was saved are kept in [`eb-config-settings-2026-12-01.json`](evidence/eb-config-settings-2026-12-01.json).*

### 1.2 AWS CloudShell Subnet & VPC Outputs (`404-18`, `404-19`, `404-05`, `404-06`)
*Complete, unedited CloudShell output of the two rubric-exact commands (Appendix A.1) in `ap-southeast-2`; expected: 4 `available` subnets (`srca-public-a` `10.20.1.0/24` 2a, `srca-public-b` `10.20.2.0/24` 2b, `srca-db-a` `10.20.11.0/24` 2a, `srca-db-b` `10.20.12.0/24` 2b) and VPC `vpc-077ce199d817f3709` `10.20.0.0/16`, `IsDefault: false` (re-verified read-only 16:45 MST; baseline in [`vpc-subnets.txt`](evidence/vpc-subnets.txt)).*

**`404-18` — `describe-subnets`:**

*Output of the exact rubric commands, run in AWS CloudShell in `ap-southeast-2` on 2026-12-02. The screenshots below show the same commands and output. The text matches a run from the AWS CLI on 2026-12-01.*

```text
------------------------------------------------------------------------------------------------
|                                        DescribeSubnets                                       |
+-----------------+----------------+----------------+------------+-----------------------------+
|       AZ        |     CIDR       |     Name       |   State    |          SubnetId           |
+-----------------+----------------+----------------+------------+-----------------------------+
|  ap-southeast-2a|  10.20.1.0/24  |  srca-public-a |  available |  subnet-0bc4dd43f9447baaa   |
|  ap-southeast-2b|  10.20.12.0/24 |  srca-db-b     |  available |  subnet-06c7bce7599e88797   |
|  ap-southeast-2b|  10.20.2.0/24  |  srca-public-b |  available |  subnet-05768f4f818acdc36   |
|  ap-southeast-2a|  10.20.11.0/24 |  srca-db-a     |  available |  subnet-01fde570403d3238d   |
+-----------------+----------------+----------------+------------+-----------------------------+
```

![CloudShell describe-subnets](/Users/parkermorris/.srca-work/is404-evidence/cloudshell-rubric-subnets.png)

**`404-19` — `describe-vpcs`:**

```json
{
    "VpcId": "vpc-077ce199d817f3709",
    "IsDefault": false,
    "PrimaryIPv4": "10.20.0.0/16",
    "AssociatedIPv4CIDRs": [
        "10.20.0.0/16"
    ]
}
```

![CloudShell describe-vpcs](/Users/parkermorris/.srca-work/is404-evidence/cloudshell-rubric-vpcs.png)

*Supplemental tag-filter checks:*

![CloudShell VPC Output](/Users/parkermorris/.srca-work/is404-evidence/cloudshell-vpc.png)

![CloudShell Subnets Output](/Users/parkermorris/.srca-work/is404-evidence/cloudshell-subnets.png)

### 1.3 AWS Aurora & RDS Console Screenshots (`404-20`, `404-12`)
*Uncropped console screenshots (Appendix A.3): `srca-db`, `Available`, `Instance`, `PostgreSQL 16.13`, `ap-southeast-2b`; private (`Publicly accessible: No`), `db.t4g.micro`, Single-AZ, encrypted (verified in [`rds-srca-db.txt`](evidence/rds-srca-db.txt) and [`rds-instances-2026-12-02.txt`](evidence/rds-instances-2026-12-02.txt)). The PNGs below are cropped so that no AWS account number is in frame, and they are committed in `docs/is404/evidence/` so that the relative image paths render when the PDF is exported.*

![RDS Databases table: DB identifier, Status, Role, Engine, Region & AZ](evidence/rds-databases-table-2026-12-02.png)

*Captured 2026-12-02 16:54 MST from the RDS console in `ap-southeast-2`, cropped to the table (no account ID in frame). All five required columns are readable: `srca-db`, `Available`, `Instance`, `PostgreSQL`, `ap-southeast-2b`.*

![RDS security group rules: inbound only from the app security group](evidence/rds-connectivity-2026-12-02.png)

*Captured 2026-12-02 17:03 MST. Inbound is allowed only from the app's EC2 security group; the instance sits in `ap-southeast-2b`. The console also shows Internet access gateway: Disabled.*

![RDS configuration: PostgreSQL 16.13, db.t4g.micro, encrypted storage](evidence/rds-configuration-2026-12-02.png)

*Captured 2026-12-02 17:03 MST. Automated backups are enabled with 7-day retention (Maintenance & backups tab, same time).*

---

## 2. Executive Trust Summary & Architecture Qualities (`404-22`–`404-25`, `404-02`–`404-08`)

### Trust Summary (`404-22`)
Solomon Rise & Care (`srca.life`) runs on AWS Elastic Beanstalk (Node.js 22 on Amazon Linux 2023) and Amazon RDS PostgreSQL 16.13 in Sydney (`ap-southeast-2`), chosen for low latency to Solomon Islands users (~2,900 km vs. >10,000 km to US regions). Every public request is encrypted with TLS 1.3/1.2 at an Application Load Balancer spanning two Availability Zones, while the database sits in private subnets with no internet route, encrypted at rest, and reachable only from a security group attached to the application instance. Runtime credentials are loaded at boot from AWS Secrets Manager under an IAM role scoped to read only the `srca/app` secret, which cannot read the RDS master secret, and database migrations run out of band rather than on the web instance.

### Region & Availability Zone Selection (`404-03`, `404-04`)
- **Region (`ap-southeast-2`, Sydney):** Chosen over US regions (`us-west-2` / `us-east-1`) because SR&C's field workers operate in the Solomon Islands (~2,900 km from Sydney vs. >10,000 km to the US) over high-latency, constrained mobile links. US donors and board members have fast broadband and absorb ~160–200 ms cross-Pacific RTT easily on lightweight server-rendered HTML, whereas Solomon Islands field syncs and low-bandwidth visitors benefit directly from the nearest AWS region.
- **Availability Zones (`ap-southeast-2a` and `ap-southeast-2b`):** Two AZs satisfy ALB and RDS DB subnet group multi-AZ requirements and allow the Auto Scaling group (Min 1 / Max 2) and RDS (Multi-AZ capable) to spread across independent fault domains without paying for a third AZ's subnets or cross-AZ overhead.

### Security (`404-23`, `404-02`, `404-13`, `404-14`)
- **Network isolation & 3-tier security-group chain:** Custom VPC `srca-vpc` (`10.20.0.0/16`, non-overlapping with `10.10.0.0/16`) with 2 public subnets (`srca-public-a/b`) and 2 private subnets (`srca-db-a/b`, local-only route table, zero internet route). `AlbSg` accepts 80/443 from the internet → `AppSg` accepts port 80 only from `AlbSg` (no SSH) → `DbSg` accepts PostgreSQL 5432 from `AppSg` only, as in the CloudFormation template and `architecture.png`. From 14:40 MST Dec 1 to 23:29 MST Dec 1 the live source was the EB-managed instance SG (`AWSEBSecurityGroup`, attached only to the EB instance alongside `AppSg`); exposure was the same (no CIDR source on 5432). With Parker's OK the rule was put back to `AppSg` at 23:27–23:29 MST (add first, then revoke; `/health` stayed 200 with `db up`), and drift detection is `IN_SYNC` again ([`final-verification-2026-12-01.md`](evidence/final-verification-2026-12-01.md) §5).
- **Compute hardening:** IMDSv2 required (`HttpTokens=required`; hop limit 2, the EB launch-template value on the live instance) and no EC2 SSH key pair attached. No security group has a port 22 rule ([`eb-environment.txt`](evidence/eb-environment.txt), [`final-verification-2026-12-01.md`](evidence/final-verification-2026-12-01.md)).
- **Least-privilege IAM & Secrets Manager:** `aws-elasticbeanstalk-ec2-role` holds `AWSElasticBeanstalkWebTier` (`AWSElasticBeanstalkWorkerTier` and `AWSElasticBeanstalkMulticontainerDocker` detached in S2) plus inline policy `srca-read-secrets`, which allows `secretsmanager:GetSecretValue` on the exact `srca/app` secret ARN only. The RDS master secret is `implicitDeny` (`simulate-principal-policy`, re-checked 23:15 MST). `DB_SECRET_ARN` was **removed** from EB environment properties in S1 (`APP_SECRET_ARN` only; [`eb-instance-role.txt`](evidence/eb-instance-role.txt), [`post-deploy-hardening.txt`](evidence/post-deploy-hardening.txt)). Zero plaintext secrets exist in EB environment properties.
  - **Exception (Dec 1):** from 16:41 to 18:20 MST the role also held an inline master-secret read policy, used to apply migration `016` through SSM on the web instance. The policy was deleted at 18:20 MST, and a read at 18:21 MST was denied. Because the master password was readable on the web instance in that window, it was **rotated** at 23:17 MST (RDS-managed rotation; the app signs in as `srca_app` and was unaffected).
  - `AmazonSSMManagedInstanceCore` (attached 16:41 MST) was **detached** at 23:14 MST. The web role now holds only `AWSElasticBeanstalkWebTier` and `srca-read-secrets`.
  - The helper IAM user `srca-claude-readonly` (used for the `016` SSM run) had its access key set **Inactive** and its console login removed at 23:32 MST. The EB S3 bucket has all four **Block Public Access** settings on (23:12 MST). Details and reversal steps: [`final-verification-2026-12-01.md`](evidence/final-verification-2026-12-01.md) §5.
- **Data & transport security:** RDS `srca-db` has `PubliclyAccessible=false`, KMS encryption at rest, and the app connects over TLS (`PGSSL`); production code verifies the RDS CA unless disabled (`app/src/config/ssl.js`; evidence records env property names only, not values). ALB enforces HTTP→HTTPS 301 and ACM TLS 1.3/1.2; Express 301s `www.srca.life` to the canonical `https://srca.life` origin (fixed from `APP_BASE_URL`, never from the Host header; `/health` exempt; PR #40) and sets a Helmet CSP whose `script-src` trusts only `'self'`, a per-request nonce and `cdnjs.cloudflare.com` (unpkg/jsDelivr removed, PR #47), HSTS, `HttpOnly`/`Secure`/`SameSite=Lax` cookies, CSRF tokens, rate limiting, and TOTP MFA.
- **Human-account MFA and demo account (status as last recorded):** the app enforces TOTP MFA for every staff account except `grader@srca.life`, which is listed in `MFA_EXEMPT_EMAILS` so graders can sign in with a password only (the exemption stays in place for grading; the demo password is not recorded in this PDF). At the last AWS check (Dec 1, 22:55 MST) three IAM users with `AdministratorAccess` and console access (`parker-intex-user`, `liam-intex-user`, `james-intex-user`) had no MFA device; Parker chose to leave this as is, and each person would need to enrol their own device. The `student-admin` user has MFA on. The grader password is intentionally not written here.

### Reliability (`404-24`)
- **Automated backups & deletion protection:** RDS has 7-day automated backups (point-in-time recovery) and `DeletionProtection=true` ([`rds-srca-db.txt`](evidence/rds-srca-db.txt)).
- **Restore tested (Dec 2):** a snapshot was restored to a new private, encrypted instance. It was Available in **about 3 to 4 minutes** (measured). Read-only as `srca_app`, all business row counts matched production, and the copy was then deleted ([`rds-restore-test-2026-12-02.md`](evidence/rds-restore-test-2026-12-02.md)).
- **Safe deployments & recovery:** Production releases use `DeploymentPolicy=Immutable` (retained as the live environment default since Dec 2, matching `eb-saved-config.yml`). Six production deploys ran on Dec 1–2 before the later ones listed below (the first, `srca-82bc9d3-20261201094639` at 09:46 MST Dec 1, predates this process); the five Immutable releases each passed `/health` on a new instance before cutover with 0 ALB 5xx: `30efa09`, `1723c91` (CRM `013`–`015`), `6fc6643`, `7baee16` (migrations `020`–`021`) plus hotfix `99824cb` (`MFA_EXEMPT_EMAILS`), and `srca-b344ab7-20261202120739` (`b344ab7`, migrations `017`–`019` and `022`, email dispatch enabled with `SES_FROM_EMAIL`, verified Dec 2 at 12:26 PM MT, smoke 15/15; see [`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) §12). Later deploys (Dec 2 night: migration `023` with release `b571037`, runbook §14; Dec 3: `srca-a05b98d-20261203211703`, `srca-7d72eaf-20261203213423`, then the final **`srca-d609a08-20261203233619`** with migrations `024`–`025` applied first after snapshot `srca-db-pre-024-202612032330`, Immutable, 15/15 smoke checks) are not covered by the Dec 1–2 read-only verification. The final release label is `srca-d609a08-20261203233619`. A master-free recovery version (`srca-82bc9d3-recovery-202612011330`) remains registered in EB as a last resort only; see the rollback procedure in §4 ([`post-deploy-hardening.txt`](evidence/post-deploy-hardening.txt)).
- **Health monitoring & logs:** ALB target group checks `/health` (200 JSON, updated in S1) and EB streams 7 log groups to CloudWatch with 7-day retention ([`cloudwatch-errors-last-2h.txt`](evidence/cloudwatch-errors-last-2h.txt)).
- **Honest tradeoff:** Production runs **1 EC2 instance (`t3.micro`, currently in `2a` after the 16:47 MST Immutable deploy; Auto Scaling may place it in `2a` or `2b`) and Single-AZ RDS (`db.t4g.micro` in `2b`)** to keep costs within student credits. An EC2 hardware/status-check failure triggers Auto Scaling replacement (minutes; ASG health-check type is `EC2`), and an AZ failure requires restoring RDS from backup (minutes to ~1 hour, up to ~5 min RPO).

### Scalability (`404-25`, `404-08`)
- **Multi-AZ ready:** ALB operates in both `ap-southeast-2a` and `ap-southeast-2b`; the Auto Scaling group spans both AZs (`Min 1 / Max 2`), and the RDS DB subnet group spans both private subnets (`srca-db-a`, `srca-db-b`), enabling Multi-AZ promotion without network changes.
- **Stateless application tier:** Express stores sessions in PostgreSQL (`connect-pg-simple`), so horizontal scale-out to 2+ instances requires no sticky-session state on local disk.
- **Bandwidth-conscious design:** The public site serves lite-first HTML (<1 MB) for slow Solomon Islands connections, and the offline-first Field PWA (`/field/`) syncs batched entries over intermittent links.

---

## 3. Labeled Architecture Diagram & Traffic Flow (`404-26`, `404-27`)

![SR&C AWS Architecture Diagram](diagrams/architecture.png)

*Diagram note: drawn from the 14:03 MST Dec 1 snapshot. Since then: (1) the final live release is `srca-d609a08-20261203233619` (Dec 3 deploy log; see the Final production status box), not `srca-30efa09-…`; the diagram also predates the media host and SES; (2) the single EC2 instance is placed by Auto Scaling in either `2a` or `2b`; (3) the `DbSg` label "5432 from AppSg only" matches live (restored at 23:29 MST Dec 1, see §2 Security); (4) the footer's `IN_SYNC 13/13` matches the 23:32 MST drift re-run (see §7).*

![SR&C Data Flow Diagram](diagrams/data-flow.png)

### Traffic Flow Explanation (`404-27`)
1. **DNS & TLS edge:** A visitor or field worker requests `https://srca.life` (or `http://`, which the ALB immediately 301-redirects to HTTPS). Route 53 resolves `srca.life` / `www.srca.life` to the internet-facing ALB in public subnets `srca-public-a` and `srca-public-b`.
2. **Load balancing & reverse proxy:** The ALB terminates TLS 1.3/1.2 (`AlbSg`) and forwards HTTP traffic over port 80 to the healthy EC2 instance (`AppSg` + EB-managed SG, `t3.micro`, currently in `srca-public-a`). On the instance, nginx proxies port 80 to Node.js 22 / Express on port 8080 (the app trusts 2 proxy hops, ALB + nginx; `TRUST_PROXY` is set in EB, value not captured in evidence).
3. **Secrets & database access:** At boot, `app/src/config/loadSecrets.js` fetches `srca/app` from AWS Secrets Manager over HTTPS (using the instance's public IP—no NAT Gateway is needed, while the instance's security groups admit only ALB traffic). Express connects over TLS port 5432 as `srca_app` to RDS `srca-db` (`DbSg`, which admits only `AppSg`) in private subnet `srca-db-b`.
4. **Observability:** EB streams nginx, Node stdout, and hook logs to 7 CloudWatch log groups (7-day retention).
5. **Media host (added Dec 2, separate from the path above):** `media.srca.life`: CloudFront in front of a private S3 bucket, serves the home-page video only; the app, load balancer and database path is unchanged. **CloudFront is NOT in front of the main site**: `srca.life` and `www` still resolve straight to the ALB. The bucket blocks all public access and only this distribution can read it (Origin Access Control). Not yet in the diagrams above ([`media-cdn-2026-12-02.md`](evidence/media-cdn-2026-12-02.md)).

---

## 4. Health Check, Monitoring & Troubleshooting (`404-28`)

- **Health endpoint:** `GET /health` returns HTTP `200` JSON (`{ ok: true, ... }`) without authentication or redirects. The ALB target group polls `/health` (updated in S1; [`post-deploy-hardening.txt`](evidence/post-deploy-hardening.txt)), and EB Enhanced Health (`eb health`) reports environment status (`Ready / Green / Ok`).
- **Log inspection:** Check CloudWatch log groups `/aws/elasticbeanstalk/srca-prod/var/log/web.stdout.log` (app boot, DB connection, errors), `/var/log/eb-hooks.log` (predeploy preflight), and `/var/log/nginx/error.log`.
- **Preflight-fail troubleshooting path:** Every deploy and config change runs `.platform/hooks/predeploy/01_db_preflight.sh` (`npm run db:preflight` as `srca_app`, calling `public.applied_migrations()`). If a new migration has not been applied yet, preflight exits non-zero and **aborts the deploy cleanly before restarting the app**. Remediation: read `/var/log/eb-hooks.log`, run the out-of-band bootstrap runbook ([`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) via a short-lived SSM-only EC2 runner), verify `schema up to date`, and redeploy.
- **Rollback procedure (approval-gated, per [`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) §12):** Never redeploy pre-PR #13 bundles (their hooks required the denied master secret). If rollback is ever needed (with Parker's OK), roll back to `srca-7baee16-hotfix-99824cb-20261202105229` (`99824cb`) using `DeploymentPolicy=Immutable`. **Warning:** `99824cb` predates migrations `017`–`025`, and migration `017` replaces a column on `cms_sections`, so test the site editor against the post-`017` schema before relying on it (for full data rollback, restore pre-migration snapshot `srca-db-pre-017-202612021202`):

```bash
aws elasticbeanstalk update-environment --region ap-southeast-2 \
  --environment-name srca-prod \
  --version-label srca-7baee16-hotfix-99824cb-20261202105229 \
  --option-settings Namespace=aws:elasticbeanstalk:command,OptionName=DeploymentPolicy,Value=Immutable
```

---

## 5. Database Roles & Least-Privilege Grants (`404-29`)

Provisioned by `app/src/db/bootstrap.js` (`applyGrants`) (no passwords recorded; passwords live only in Secrets Manager). All **25 migrations (`001`–`025`)** are applied on production (`001`–`023` verified Dec 2 at about 10:30 PM MT, `RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` §12 and §14; `024`–`025` applied Dec 3 at 11:39 PM MT after snapshot `srca-db-pre-024-202612032330`, ledger `25 migrations`, `srca_app` grants re-verified; see the Final production status box). Applied so far: `001`–`012` baseline + `applied_migrations()`, `013`–`015` CRM tables (`inquiry_contacts`, `inquiry_note_revisions`, `email_outbox`, `crm_followups`), `016` hybrid additions + `srca_readonly` (PR #87), `020`–`021` AI reply draft versions & `donor_update_drafts`, and `017`–`019` + `022` CMS sections/history, business draft/publish, stories/corrections, and consent coverage, `023` `demo_gifts` (giving demo table, `SELECT, INSERT, UPDATE, DELETE` for `srca_app` only), `024` `field_notes` (private field-worker notes, `SELECT, INSERT, UPDATE, DELETE` for `srca_app`, sequence `USAGE, SELECT`), and `025` `business_days_between()` (UTC calendar dates; no new table). `applyGrants` and `ALTER DEFAULT PRIVILEGES` grant `srca_app` exactly `SELECT, INSERT, UPDATE, DELETE` on all `public` tables (and `USAGE, SELECT` on sequences) with no `TRUNCATE` and no DDL, verified after every migration run. Email dispatch (`EMAIL_DISPATCH_ENABLED=true`, `SES_FROM_EMAIL`) is enabled in production via the scoped `srca-ses-send` inline policy (SES remains in sandbox).

**CRM deploy, verified live (Dec 1, 15:00–15:30 MST):** manual encrypted snapshot `srca-db-pre-013-202612011500` first; a short-lived SSM-only runner (no SSH, terminated and cleaned up after) applied exactly `013`–`015` (ledger now 15); the RDS master secret was then revoked from the runner (verified `AccessDenied`). Grants verified as `srca_app`: **4 tables** (`inquiry_contacts`, `inquiry_note_revisions`, `email_outbox`, `crm_followups`) = `SELECT, INSERT, UPDATE, DELETE` only — no `TRUNCATE`, no DDL, not owner; **3 sequences** (`inquiry_note_revisions_id_seq`, `email_outbox_id_seq`, `crm_followups_id_seq`) = `USAGE, SELECT` only (no `UPDATE`). `srca_app` password and seed accounts unchanged; email dispatch stays off.


| Role | Purpose & Where Used | Privileges Granted | Explicitly Revoked / Restricted |
|---|---|---|---|
| RDS master (`rds!db-…` secret) | Out-of-band schema migrations & bootstrap only (temporary SSM runner; **denied** to EB web role, except 16:41–18:20 MST Dec 1 for migration `016`; password rotated 23:17 MST Dec 1) | Owns schema `public`, `schema_migrations`, `srca_ops`; creates/alters tables (`001`–`025`, incl. CRM `013`–`015`, hybrid `016`, CMS/stories/consent `017`–`019` & `022`, and AI drafts `020`–`021`), functions, and roles | Never used by Express or EB hooks; `DB_SECRET_ARN` removed from EB; `implicitDeny` on web IAM role |
| `srca_app` (`srca/app` secret) | Express web app & `db:preflight` hook | `CONNECT` on `srca`; `USAGE` on `public`; `SELECT, INSERT, UPDATE, DELETE` on all `public` tables (including `inquiry_contacts`, `inquiry_note_revisions`, `email_outbox`, `crm_followups`, plus `ALTER DEFAULT PRIVILEGES` for future tables); `USAGE, SELECT` on all `public` sequences; `EXECUTE` on `SECURITY DEFINER` function `public.applied_migrations()` (migration `012`) | `REVOKE CREATE ON SCHEMA public`; `REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs` (append-only); `REVOKE TRUNCATE` on all `public` tables (incl. CRM `013`–`015` tables); `REVOKE ALL` on `schema_migrations` and `srca_ops` |
| `srca_readonly` (migration `016`) | Reserved read-only role for public reporting; `NOLOGIN`, so nothing signs in as it today | `CONNECT` on the database; `USAGE` on `public`; `SELECT` on the 9 public views only (`public_impact_stats`, `public_pillar_stats`, `public_map_pins`, `publishable_media`, `public_businesses`, `public_partners`, `public_leadership`, `public_documents`, `public_content`) | `REVOKE ALL ON ALL TABLES IN SCHEMA public`; no table access, no writes, no password |
| `PUBLIC` | Default Postgres pseudo-role | None beyond defaults | `REVOKE CREATE ON SCHEMA public FROM PUBLIC`; `REVOKE ALL ON SCHEMA srca_ops FROM PUBLIC`; `REVOKE ALL ON FUNCTION public.applied_migrations() FROM PUBLIC` |

---

## 6. Monthly Cost Estimate & Assumptions (`404-30`, `404-01`)

**Steady-state estimate: ≈ $65–75/month at Sydney (`ap-southeast-2`) on-demand list prices (730 h/mo); $0.00 net out-of-pocket today (covered by AWS course credits).**
Actuals (Cost Explorer console, not captured in `evidence/`): Nov 2026 usage $18.33 (partial month), credits −$18.33 → **$0.00 net**. Existing billing alert: AWS Budget `aws-course-cost-budget` ($100/mo).

| Service | Live Configuration (Steady State) | Est. $/mo (List) |
|---|---|---:|
| EC2 (EB) | 1 × `t3.micro` (currently `ap-southeast-2a`), ASG Min 1 / Max 2 | ~$9.60 |
| EBS | 1 × 8 GB `gp3` root volume | ~$0.80 |
| Application Load Balancer | 1 internet-facing ALB, 2 AZs, low traffic (~1 LCU) | ~$20–23 |
| Public IPv4 | 3 steady (2 ALB ENIs + 1 EC2 instance) @ $0.005/hr; 0 idle EIPs | ~$11.00 |
| RDS PostgreSQL | `db.t4g.micro` Single-AZ, 20 GB `gp3`, 7-day backups (free ≤ DB size) | ~$23–26 |
| RDS manual snapshots | `srca-db-pre-012-202612011204` + `srca-db-pre-013-202612011500` (20 GB each; delete after INTEX) | ~$0–4 |
| Secrets Manager | 2 secrets (`srca/app`, RDS master) | ~$0.80 |
| Route 53 | 1 hosted zone (`srca.life`, 10 record sets incl. NS/SOA) | ~$0.50 |
| CloudWatch Logs & S3 | 7 log groups (7-day retention) + EB/CFN S3 buckets; data transfer <100 GB free | ~$0–1.10 |
| Media host (added Dec 2) | `media.srca.life`: CloudFront in front of a private S3 bucket (~16 MB, home-page video only); not in front of the main site. Inside CloudFront's always-free tier (1 TB + 10M requests/mo); ACM cert free ([`media-cdn-2026-12-02.md`](evidence/media-cdn-2026-12-02.md) §5) | ~$0–0.05 |
| NAT Gateway | **None (by design)** — saves ~$40+/mo in Sydney | **$0.00** |
| **Total (list price)** | | **≈ $65–75/mo** |

**Key cost tradeoffs:** Single-AZ RDS saves ~$23/mo (Multi-AZ ≈ $46+/mo); ASG Min 1 saves ~$13/mo (EC2 + IPv4); no NAT Gateway saves ~$40+/mo; 7-day log retention keeps log storage minimal. Immutable deploys add a second `t3.micro` for ~10 minutes (<$0.01/deploy). Source: read-only cost review 2026-12-01 (resource counts + Cost Explorer + published Sydney list prices).

---

## 7. Extra Credit: CloudFormation VPC Infrastructure as Code (`404-31`)

- **Stack:** `srca-network` in `ap-southeast-2` (`CREATE_COMPLETE` 2026-11-30 23:00 UTC, 18 resources: VPC `10.20.0.0/16`, 2 public + 2 private subnets across 2 AZs, IGW, route tables, `AlbSg`/`AppSg`/`DbSg`, and RDS DB subnet group; [`cfn-stack.txt`](evidence/cfn-stack.txt)).
- **Canonical repo template:** [`app/infra/cloudformation/srca-vpc.yaml`](../../app/infra/cloudformation/srca-vpc.yaml) — body is byte-identical to the deployed stack (`get-template --template-stage Original`), with only a 5-line comment header added. Both `aws cloudformation validate-template` and `cfn-lint` pass with 0 findings.
- **Live drift detection (2026-12-01 12:08 MST):** **`IN_SYNC`** — 13 of 13 supported resources in sync, 0 drifted ([`cfn-drift.txt`](evidence/cfn-drift.txt)). **Re-run 2026-12-01 22:59 MST: `DRIFTED`.** 12 resources are `IN_SYNC`. `DbSg` is `MODIFIED`: `/SecurityGroupIngress/0/SourceSecurityGroupId` is expected `AppSg` and is actually the EB-managed instance SG, after the 14:40 MST change outside CloudFormation (see §2 Security). **Fixed 23:27–23:29 MST** (with Parker's OK): `AppSg` rule added, EB-SG rule revoked. **Re-run 2026-12-01 23:32 MST: `IN_SYNC`**, 13 of 13 resources in sync, 0 drifted ([`final-verification-2026-12-01.md`](evidence/final-verification-2026-12-01.md) §5).
- **Full template text:** [Appendix B](#appendix-b-full-cloudformation-template-404-31) below, copied from `app/infra/cloudformation/srca-vpc.yaml`.

---

## Appendix A: How the Section 1 Captures Were Taken

### A.1 CloudShell VPC & Subnet Outputs (`404-18`, `404-19`) → Paste into **Section 1.2**
1. Open **AWS CloudShell** and confirm the top-right Region selector is **`ap-southeast-2` (Sydney)**.
2. Run both **exact required rubric commands** below (screenshot both outputs AND paste the complete, unedited output into **Section 1.2**):

```bash
VPC_ID="vpc-077ce199d817f3709"

# Required 404-18 exact rubric command (includes Name, SubnetId, AZ, CIDR, State):
aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" \
  --query "Subnets[*].{Name:Tags[?Key=='Name']|[0].Value,SubnetId:SubnetId,AZ:AvailabilityZone,CIDR:CidrBlock,State:State}" \
  --output table

# Required 404-19 exact rubric command (JSON showing IsDefault: false + non-overlapping CIDRs):
aws ec2 describe-vpcs --vpc-ids "$VPC_ID" \
  --query 'Vpcs[0].{VpcId:VpcId,IsDefault:IsDefault,PrimaryIPv4:CidrBlock,AssociatedIPv4CIDRs:CidrBlockAssociationSet[?CidrBlockState.State==`associated`].CidrBlock}' \
  --output json
```

3. *(Optional supplemental checks — do not replace the required outputs above):*
```bash
aws ec2 describe-vpcs --filters Name=tag:Name,Values=srca-vpc \
  --query 'Vpcs[].[VpcId,CidrBlock,IsDefault]' --output table
aws ec2 describe-subnets --filters Name=vpc-id,Values="$VPC_ID" \
  --query 'Subnets[].[SubnetId,CidrBlock,AvailabilityZone,MapPublicIpOnLaunch,Tags[?Key==`Name`]|[0].Value]' \
  --output table
```

### A.2 Elastic Beanstalk Saved Configuration (`404-17`) → Paste into **Section 1.1**
1. **Console + S3 download (recommended):** Go to **Elastic Beanstalk → Environments → `srca-prod` → Actions → Save configuration** and save as `is404-final` (after the final deploy, so it shows the live release). Then download the full YAML from **Applications → `srca` → Saved configurations → `is404-final`**, or from the EB S3 bucket at `resources/templates/srca/is404-final`, or via `eb config get is404-final`.
2. **Local EB CLI shortcut** (run in local `app/`, not CloudShell where `eb` is not preinstalled):
   ```bash
   eb config save srca-prod --cfg is404-final
   # reads from .elasticbeanstalk/saved_configs/is404-final.cfg.yml
   ```
3. *(Fallback reference only — returns live JSON option settings, not the saved config YAML):*
   ```bash
   aws elasticbeanstalk describe-configuration-settings \
     --application-name srca --environment-name srca-prod --region ap-southeast-2
   ```
4. **Audit before pasting into Section 1.1:** Confirm `EnvironmentType: LoadBalanced`, `APP_SECRET_ARN` is present, `DB_SECRET_ARN` is absent, `HealthCheckPath` is `/health`, the port-80 listener redirect to HTTPS is visible (`404-11`; if it is not in the saved config, say so and point to [`lb-listeners.txt`](evidence/lb-listeners.txt)), zero plaintext passwords appear, and 12-digit AWS account IDs are masked as `[redacted]`.

### A.3 AWS RDS Console Screenshots (`404-20`) → Paste into **Section 1.3**
1. **Required (`404-20`):** Open **Amazon RDS → Databases** (`ap-southeast-2`) and take an uncropped screenshot of the Databases table showing all 5 required columns: **DB identifier (`srca-db`), Status (`Available`), Role, Engine (`PostgreSQL 16.13`), and Region & AZ (`ap-southeast-2b`)**.
2. Click **`srca-db`** and capture:
   - **Connectivity & security** tab — showing `Publicly accessible: No`, VPC (`srca-vpc`), DB subnet group / subnet IDs, and the CloudFormation-generated DB security group.
   - **Configuration** tab — showing DB engine/version (`16.13`), instance class (`db.t4g.micro`), Multi-AZ (`No`), and encryption (`Enabled`).
3. Paste all screenshots into **Section 1.3**.

---

## Appendix B: Full CloudFormation Template (`404-31`)

Full text of `app/infra/cloudformation/srca-vpc.yaml` (stack `srca-network`, `ap-southeast-2`). It creates the VPC, subnets, internet gateway, route tables and security groups. The database and Elastic Beanstalk resources are not part of it.

```yaml
# srca-vpc.yaml: the template DEPLOYED as CloudFormation stack `srca-network`
# (ap-southeast-2, CREATE_COMPLETE 2026-11-30). Everything below this header is
# byte-identical to `aws cloudformation get-template --stack-name srca-network`
# (checked 2026-12-01; drift detection: IN_SYNC). Keep it that way: edit the
# proposed next revision in srca-vpc-next.yaml instead. See README.md.

AWSTemplateFormatVersion: '2010-09-09'
Description: SRCA foundational network (VPC, subnets, routing, security groups)

Resources:
  # The VPC. 10.20.0.0/16 does NOT overlap the IS404 lab range 10.10.0.0/16.
  Vpc:
    Type: AWS::EC2::VPC
    Properties:
      CidrBlock: 10.20.0.0/16
      EnableDnsSupport: true
      EnableDnsHostnames: true
      Tags: [{Key: Name, Value: srca-vpc}]

  # Internet Gateway = the VPC's door to the public internet
  Igw:
    Type: AWS::EC2::InternetGateway
    Properties:
      Tags: [{Key: Name, Value: srca-igw}]
  IgwAttach:
    Type: AWS::EC2::VPCGatewayAttachment
    Properties: {VpcId: !Ref Vpc, InternetGatewayId: !Ref Igw}

  # Public subnets (load balancer + web servers), one per AZ
  PublicA:
    Type: AWS::EC2::Subnet
    Properties:
      VpcId: !Ref Vpc
      CidrBlock: 10.20.1.0/24
      AvailabilityZone: !Select [0, !GetAZs '']
      MapPublicIpOnLaunch: true
      Tags: [{Key: Name, Value: srca-public-a}]
  PublicB:
    Type: AWS::EC2::Subnet
    Properties:
      VpcId: !Ref Vpc
      CidrBlock: 10.20.2.0/24
      AvailabilityZone: !Select [1, !GetAZs '']
      MapPublicIpOnLaunch: true
      Tags: [{Key: Name, Value: srca-public-b}]

  # Private subnets (database only), one per AZ. RDS requires two AZs.
  DbA:
    Type: AWS::EC2::Subnet
    Properties:
      VpcId: !Ref Vpc
      CidrBlock: 10.20.11.0/24
      AvailabilityZone: !Select [0, !GetAZs '']
      Tags: [{Key: Name, Value: srca-db-a}]
  DbB:
    Type: AWS::EC2::Subnet
    Properties:
      VpcId: !Ref Vpc
      CidrBlock: 10.20.12.0/24
      AvailabilityZone: !Select [1, !GetAZs '']
      Tags: [{Key: Name, Value: srca-db-b}]

  # Public route table: send internet-bound traffic out the IGW
  PublicRt:
    Type: AWS::EC2::RouteTable
    Properties:
      VpcId: !Ref Vpc
      Tags: [{Key: Name, Value: srca-public-rt}]
  PublicDefaultRoute:
    Type: AWS::EC2::Route
    DependsOn: IgwAttach
    Properties:
      RouteTableId: !Ref PublicRt
      DestinationCidrBlock: 0.0.0.0/0
      GatewayId: !Ref Igw
  PublicARt:
    Type: AWS::EC2::SubnetRouteTableAssociation
    Properties: {SubnetId: !Ref PublicA, RouteTableId: !Ref PublicRt}
  PublicBRt:
    Type: AWS::EC2::SubnetRouteTableAssociation
    Properties: {SubnetId: !Ref PublicB, RouteTableId: !Ref PublicRt}

  # Private route table: deliberately has NO internet route
  PrivateRt:
    Type: AWS::EC2::RouteTable
    Properties:
      VpcId: !Ref Vpc
      Tags: [{Key: Name, Value: srca-private-rt}]
  DbARt:
    Type: AWS::EC2::SubnetRouteTableAssociation
    Properties: {SubnetId: !Ref DbA, RouteTableId: !Ref PrivateRt}
  DbBRt:
    Type: AWS::EC2::SubnetRouteTableAssociation
    Properties: {SubnetId: !Ref DbB, RouteTableId: !Ref PrivateRt}

  # Security groups = firewalls. Each one only trusts the layer in front of it.
  AlbSg:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: Load balancer - HTTP/HTTPS from the internet
      VpcId: !Ref Vpc
      SecurityGroupIngress:
        - {IpProtocol: tcp, FromPort: 80, ToPort: 80, CidrIp: 0.0.0.0/0}
        - {IpProtocol: tcp, FromPort: 443, ToPort: 443, CidrIp: 0.0.0.0/0}
      Tags: [{Key: Name, Value: srca-alb-sg}]
  AppSg:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: Web servers - only accept traffic from the load balancer
      VpcId: !Ref Vpc
      SecurityGroupIngress:
        - {IpProtocol: tcp, FromPort: 80, ToPort: 80, SourceSecurityGroupId: !Ref AlbSg}
      Tags: [{Key: Name, Value: srca-app-sg}]
  DbSg:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: Database - only accept PostgreSQL from the web servers
      VpcId: !Ref Vpc
      SecurityGroupIngress:
        - {IpProtocol: tcp, FromPort: 5432, ToPort: 5432, SourceSecurityGroupId: !Ref AppSg}
      Tags: [{Key: Name, Value: srca-db-sg}]

  DbSubnetGroup:
    Type: AWS::RDS::DBSubnetGroup
    Properties:
      DBSubnetGroupDescription: SRCA database subnets
      SubnetIds: [!Ref DbA, !Ref DbB]

Outputs:
  VpcId: {Value: !Ref Vpc}
  PublicSubnets: {Value: !Join [',', [!Ref PublicA, !Ref PublicB]]}
  AlbSgId: {Value: !Ref AlbSg}
  AppSgId: {Value: !Ref AppSg}
  DbSgId: {Value: !Ref DbSg}
  DbSubnetGroupName: {Value: !Ref DbSubnetGroup}
```
