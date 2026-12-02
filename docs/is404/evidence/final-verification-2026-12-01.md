# IS 404 final verification: 2026-12-01 22:55–23:05 MST

**TL;DR**
- 24 of 31 items are met: 14 with live proof, 10 from repo evidence. 5 are partly met, 1 is not met (`404-17`, no saved EB configuration exists yet) and 1 is human-only (`404-20`, RDS screenshot).
- Live drift is confirmed. `DbSg` allows 5432 from the EB-managed instance SG, not `AppSg`. CloudFormation now reports `srca-network` **DRIFTED** (1 resource: `DbSg`).
- Security gaps: the web instance role has had `AmazonSSMManagedInstanceCore` attached since 16:41 MST. From 16:41 to 18:20 MST the role could also read the RDS master secret, which was used to apply migration `016` (it is denied again now). Three admin IAM users have console access and no MFA.
- **Update 23:12–23:35 MST (§5):** with Parker's OK, proposals P1, P2, P3, P4 and P6 were applied. Drift is `IN_SYNC` again, the SSM policy is off the web role, the master secret is rotated, `srca-claude-readonly` is locked, and the EB bucket blocks public access. `/health` stayed 200 with `db up` and EB stayed Green throughout. MFA (P5) was deliberately not touched. Now 26 MET, 3 PARTLY, 1 NOT MET, 1 HUMAN.

Read-only. AWS profile `srca`, `ap-southeast-2`, run from Parker's Mac with the AWS CLI (not CloudShell). Nothing was deployed or changed. Calls were `describe-*`, `get-*`, `list-*`, `lookup-events`, `simulate-principal-policy` and `detect-stack-drift`. One `iam generate-credential-report` call was also made. It writes nothing to the account's resources, but it is not a describe call, so it is listed here. Account IDs are shown as `<ACCT>`. No secret values or environment property values are recorded.

## 1. Rubric items `404-01`–`404-31`

Status key: **MET-live** = checked against AWS or the public site tonight. **MET-repo** = met by the PDF source or repo, with no live check needed. **PARTLY**, **NOT MET**, **HUMAN** = only Parker can do it (console screenshot or CloudShell).

| ID | Status | Proof (tonight) | What is left | Who |
|---|---|---|---|---|
| 404-01 | MET-live | Budget `aws-course-cost-budget` $100/mo with alerts at 85% and 100% actual and 100% forecast. Dec spend so far $0.94, forecast $37.52. §6 cost range | None | — |
| 404-02 | PARTLY | SGs are correct (§2.4): `DbSg` 5432 from `AppSg` only (since 23:29 MST), no SSH rule, `0.0.0.0/0` only on ALB 80/443. The instance role holds only `AWSElasticBeanstalkWebTier` + `srca-read-secrets`: `srca/app` allowed, master secret `implicitDeny` (re-simulated 23:15 MST). **Fixed 23:12–23:32 MST (§5):** SSM policy detached, master secret rotated, `srca-claude-readonly` key inactive and console login removed, EB bucket Block Public Access on. It held `srca-read-master-secret` from 16:41 to 18:20 MST (now rotated). Three admin users have console access and no MFA (kept by Parker's choice) | Admin MFA (Parker chose to leave it as is) | Parker |
| 404-03 | MET-live | Every resource is in `ap-southeast-2`. Rationale is in PDF §2 | None | — |
| 404-04 | MET-live | Subnets in `2a`+`2b`. ALB in `2a`+`2b`. ASG `Availability Zones: Any` over both public subnets. DB subnet group covers `2a`+`2b` | None | — |
| 404-05 | MET-live | `describe-vpcs`: `vpc-077ce199d817f3709`, `10.20.0.0/16`, `IsDefault: false`. The default VPC (`172.31.0.0/16`) is unused | CloudShell screenshot (see 404-19) | Parker |
| 404-06 | MET-live | 4 subnets `available`: 2 public (IGW route), 2 private (local route only), across `2a`/`2b`. No NAT | CloudShell screenshot (see 404-18) | Parker |
| 404-07 | MET-live | `srca-prod` Ready / Green / Ok. Version `srca-6fc6643-20261201163725`. Node.js 22 on AL2023 6.12.4. `VPCId` is the custom VPC | None | — |
| 404-08 | MET-live | `EnvironmentType: LoadBalanced`, ALB internet-facing in `2a`+`2b`, `MinSize 1 / MaxSize 2`, instance subnets in both AZs | None | — |
| 404-09 | MET-live | Route 53 `srca.life` A-alias and `www.srca.life` A-alias both point to the ALB. No doc links to `*.elasticbeanstalk.com` (the EB CNAME appears only as a recorded fact in two evidence files) | None | — |
| 404-10 | MET-live | ACM `srca.life` + `www.srca.life`, `ISSUED`, `AMAZON_ISSUED`, renewal-eligible, valid to 2027-06-17. Listener 443 uses `ELBSecurityPolicy-TLS13-1-2-2021-06`. `curl https://srca.life/health` returns 200, cert verified | None | — |
| 404-11 | MET-live | Listener 80 redirects with `HTTP_301` to HTTPS. `curl -I http://srca.life` returns 301 `Location: https://srca.life:443/` | None (`:443` in `Location` is cosmetic and is how ALB writes redirects) | — |
| 404-12 | MET-live | `srca-db` available, postgres 16.13, `db.t4g.micro`, `PubliclyAccessible false`, encrypted, 7-day backups, deletion protection, Single-AZ in `2b`. `/health` reports `db up` | Screenshot (see 404-20) | Parker |
| 404-13 | MET-live | Secrets `srca/app` and RDS-managed `rds!db-…` (rotation on). No credential env property. `npm run scrub` 0 FAIL (see the PR) | None | — |
| 404-14 | MET-live | EB env property `APP_SECRET_ARN` holds the secret's ARN, and the app reads it at boot with the instance role. `DB_SECRET_ARN` is absent. Caveat: EB's native `aws:elasticbeanstalk:application:environmentsecrets` namespace is not used. If the grader expects that form, see rubric note `[VERIFY]` | Confirm the expected pattern with the IS 404 lab if unsure | Parker |
| 404-15 | MET-live | PR #1 `feature/app-scaffold` → `main` is MERGED. The repo is **PUBLIC** | None | — |
| 404-16 | MET-repo | PDF §1 links <https://srca.life> | None | — |
| 404-17 | **NOT MET** | `describe-applications` shows **no saved configuration** (`ConfigurationTemplates: []`). The live option settings are captured as interim evidence in [`eb-config-settings-2026-12-01.json`](eb-config-settings-2026-12-01.json), with env values masked | Save `is404-final` in the console, download it, mask `<ACCT>`, paste it into PDF §1.1 (steps in §4 below) | Parker (console) |
| 404-18 | PARTLY | The exact rubric command was run and its output pasted into PDF §1.2 (§2.1 below) | Re-run in **CloudShell** and screenshot it | Parker (CloudShell) |
| 404-19 | PARTLY | The exact rubric command was run and its output pasted into PDF §1.2 (§2.1 below) | Re-run in **CloudShell** and screenshot it | Parker (CloudShell) |
| 404-20 | HUMAN | Live values are known (§2.5). The screenshot is missing | RDS console screenshot with all 5 columns | Parker (console) |
| 404-21 | MET-repo | PDF §1 links PR #1, which is MERGED, in a PUBLIC repo | Add the `pr1-merged.png` screenshot (optional) | Parker |
| 404-22 | MET-repo | PDF §2 Trust Summary. Its claims match live tonight | None | — |
| 404-23 | MET-repo | PDF §2 Security, corrected in this PR (SSM policy, hop limit, master-secret window) | None after merge | — |
| 404-24 | MET-repo | PDF §2 Reliability. Backups, deletion protection and `/health` were confirmed live | None | — |
| 404-25 | MET-repo | PDF §2 Scalability. ASG 1–2 over 2 AZs was confirmed live | None | — |
| 404-26 | MET-live | `architecture.png` `DbSg` label "5432 from AppSg only" matches live again since 23:29 MST (§5, fix 4). The PDF caption was updated | None | — |
| 404-27 | MET-repo | PDF §3 Traffic Flow matches live (ALB 443 → target group port 80 → nginx → Node 8080 → RDS 5432) | None | — |
| 404-28 | MET-repo | PDF §4 runbook. Health check path `/health` was confirmed on the target group | None | — |
| 404-29 | MET-repo (after this PR) | PDF §5 lacked `srca_readonly` (migration `016`, applied to RDS around 18:09 MST per PR #87). This PR adds it | None after merge | — |
| 404-30 | MET-repo | PDF §6 resources match live: 1 `t3.micro`, 1 × 8 GB gp3, 1 ALB, 3 public IPv4 (2 on ALB ENIs, 1 on the instance; 0 idle EIPs), `db.t4g.micro` with 20 GB gp3, 2 manual snapshots, 2 secrets, 1 hosted zone (10 record sets), no NAT, 5 EB app versions. Cost Explorer was not called | None | — |
| 404-31 | MET-live | Template and stack exist (`CREATE_COMPLETE`). The 22:59 MST re-run was **DRIFTED** (`DbSg` source was the EB SG `sg-08c2a84f86b53a4b6`, template says `AppSg` `sg-0c927f707bf655a39`). After fix 4 (§5) the **23:32 MST re-run is `IN_SYNC`**, 13/13 resources, 0 drifted | None | — |

**Counts (after §5):** MET-live 16 · MET-repo 10 · PARTLY 3 · NOT MET 1 · HUMAN 1. (Before §5: MET-live 14 · MET-repo 10 · PARTLY 5 · NOT MET 1 · HUMAN 1.)

## 2. Captured outputs (masked)

### 2.1 Rubric commands `404-18` / `404-19` (AWS CLI, profile `srca`, `ap-southeast-2`)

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

Route tables: `srca-public-rt` (both public subnets): `10.20.0.0/16 local`, `0.0.0.0/0 → igw-0e2922dd30d42ebd8`. `srca-private-rt` (both DB subnets): `10.20.0.0/16 local` only. Main route table: local only, no subnets. NAT gateways: none. VPC endpoints: none.

### 2.2 Elastic Beanstalk `srca-prod`

| Setting | Live |
|---|---|
| Status / health | Ready / Green / Ok, 1 of 1 instances Ok. A 2-minute `Severe` (100% 4xx) at 21:59 MST cleared at 22:01 MST |
| Platform | Node.js 22 on 64bit Amazon Linux 2023 v6.12.4 |
| Version label | `srca-6fc6643-20261201163725` (environment last updated 16:48 MST) |
| App versions | 5 registered (`82bc9d3`, `82bc9d3-recovery`, `30efa09`, `1723c91`, `6fc6643`) |
| Load balancer | ALB, internet-facing, `2a` (`subnet-0bc4dd43f9447baaa`) + `2b` (`subnet-05768f4f818acdc36`), SG `AlbSg` |
| Capacity | `MinSize 1`, `MaxSize 2`, `Availability Zones: Any`, `t3.micro`, `ELBSubnets` = `Subnets` = both public subnets |
| Instance | `i-0ce33a9a3085ef834`, `2a`, SGs `AppSg` + `AWSEBSecurityGroup`, no key pair, IMDSv2 required, **hop limit 2**, public IPv4 |
| Deployment policy | `AllAtOnce` default (Immutable is set per deploy), `RollbackLaunchOnFailure false` |
| Health check | Target group HTTP:80 `/health`, matcher 200, interval 15 s. Enhanced health |
| Managed updates | **Off** (`ManagedActionsEnabled false`) |
| SSH | `EC2KeyName` empty. `SSHSourceRestriction` default is `0.0.0.0/0`, but **no port 22 rule exists** on any SG |
| Saved configurations | **None** |
| Env property names | `APP_BASE_URL APP_SECRET_ARN AWS_REGION DB_HOST DB_NAME DB_PORT FORCE_HTTPS MFA_ENFORCED NODE_ENV PGSSL PGSSL_REJECT_UNAUTHORIZED PHOTO_STORAGE SESSION_TABLE TRUST_PROXY`. No password, user or key names. `DB_SECRET_ARN` absent |

Full option settings: [`eb-config-settings-2026-12-01.json`](eb-config-settings-2026-12-01.json). This is `describe-configuration-settings` output, not the saved-config YAML. All 14 env values are replaced with `<masked>` in both namespaces they appear in.

### 2.3 HTTPS, redirect and DNS (public, from Parker's Mac)

```text
curl -sI http://srca.life                → 301, Location: https://srca.life:443/   (Server: awselb/2.0)
curl -sI http://www.srca.life/health     → 301, Location: https://www.srca.life:443/health
curl -s  https://srca.life/health        → 200 {"status":"ok","env":"production","db":{"status":"up"}}  ssl_verify=0
curl -sI https://www.srca.life           → 301, location: https://srca.life/
curl -sI https://srca.life               → 200, CSP + HSTS max-age=15552000; includeSubDomains
openssl s_client                         → CN=srca.life, issuer Amazon RSA 2048 S18, notAfter Jun 17 2027
```

Listeners: 443 HTTPS → forward to the EB target group, ACM cert `…certificate/5a776fe6-…` (account masked). 80 HTTP → redirect `HTTPS:443`, `#{host}/#{path}?#{query}`, `HTTP_301`.
Route 53 `srca.life` record sets: apex A-alias → ALB, `www` A-alias → ALB, 2 ACM validation CNAMEs, 3 SES DKIM CNAMEs, NS and SOA.

### 2.4 Security groups (inbound)

| SG | Inbound |
|---|---|
| `srca-network-AlbSg` `sg-0a9ee7698337a4d61` | tcp 80 and 443 from `0.0.0.0/0` |
| `srca-network-AppSg` `sg-0c927f707bf655a39` | tcp 80 from `AlbSg` |
| EB `AWSEBSecurityGroup` `sg-08c2a84f86b53a4b6` | tcp 80 from `AlbSg` |
| `srca-network-DbSg` `sg-0aea5f6db16840eb8` | tcp 5432 from **`sg-08c2a84f86b53a4b6` (EB SG)** only |
| `default` (VPC) | all from itself (unused) |

**The truth on the `DbSg` question:** the live rule is the EB SG, not `AppSg`. Student-admin changed it at 14:40 MST (`ModifySecurityGroupRules`, CloudTrail). A dry-run `AuthorizeSecurityGroupIngress` at 16:57 MST changed nothing. `srca-vpc.yaml`, `rds-sg-ingress.txt`, `cfn-drift.txt` and the `architecture.png` label still say `AppSg`. Exposure is the same either way: both SGs are attached only to the EB instance, and no CIDR source is on 5432. All egress rules are the default allow-all.

### 2.5 RDS `srca-db`

`available` · postgres `16.13` · `db.t4g.micro` · Single-AZ, `ap-southeast-2b` · `PubliclyAccessible false` · `StorageEncrypted true` · 20 GB gp3 · backups 7 days · `DeletionProtection true` · auto minor upgrade on · IAM DB auth off · Performance Insights off · CA `rds-ca-rsa2048-g1` · master password managed by Secrets Manager · SG `DbSg` · subnet group `srca-network-dbsubnetgroup-…` = `srca-db-b` (`2b`) + `srca-db-a` (`2a`).
Snapshots: 2 automated, 2 manual (`srca-db-pre-012-202612011204`, `srca-db-pre-013-202612011500`, encrypted). There is no manual snapshot before `016`.

### 2.6 IAM (names only, account masked)

- **`aws-elasticbeanstalk-ec2-role`** (instance profile of the same name):
  - Managed policies: `AWSElasticBeanstalkWebTier` and **`AmazonSSMManagedInstanceCore`** (student-admin attached it at 16:41 MST; it is not in the PDF).
  - Inline `srca-read-secrets`: `secretsmanager:GetSecretValue` on the **exact** `srca/app` secret ARN, not a `srca/app-*` wildcard.
  - `simulate-principal-policy`: `srca/app` **allowed**, RDS master secret **implicitDeny**.
  - Wildcards inside the AWS-managed policies:
    - WebTier: `s3:Get*`/`List*`/`PutObject` on `elasticbeanstalk-*` buckets, X-Ray on `*`, `bedrock:InvokeModel` on Claude and Nova models, `aws-marketplace:Subscribe` on `*`.
    - SSM Core: `ssm:*`-style agent actions and `ssm:GetParameter(s)` on `*`.
  - A web tier needs neither the SSM policy nor the Marketplace action.
- **CloudTrail, today (inline policy on the web role):**
  - 16:41 MST: student-admin `PutRolePolicy` `srca-read-master-secret`.
  - 17:01–18:10 MST: the web role read the RDS master secret 10 times. The reads line up with `ssm:SendCommand` calls from IAM user `srca-claude-readonly` (17:03–18:21 MST) and with migration `016` being applied around 18:09 MST (PR #87).
  - 18:20 MST: the inline policy was deleted.
  - 18:21 MST: a read attempt got `AccessDenied`.
  - So the PDF's claim "cannot read the RDS master secret" is **true now**, but was false for about 1 h 40 min tonight.
- **`aws-elasticbeanstalk-service-role`:** `AWSElasticBeanstalkEnhancedHealth` and `AWSElasticBeanstalkManagedUpdatesCustomerRolePolicy`.
- **IAM users:**

  | User | Console | MFA | Access keys | Policies |
  |---|---|---|---|---|
  | `parker-intex-user` | yes | **no** | 0 | `AdministratorAccess` |
  | `liam-intex-user` | yes | **no** | 0 | `AdministratorAccess` |
  | `james-intex-user` | yes | **no** | 0 | `AdministratorAccess` |
  | `student-admin` | yes | yes | 0 | `AdministratorAccess` |
  | `srca-claude-readonly` | yes | **no** | 1 active (created 16:52 MST today) | `srca-claude-operator` |

  Despite its name, `srca-claude-readonly` can make changes:
  - `iam:PutRolePolicy` on the EB instance role.
  - `ssm:SendCommand` on the `srca-prod` instances.
  - Ingress add and revoke on `DbSg`.
  - Create and write secrets under `srca/*`.

  Together, the first two let it run any command as the web role and grant that role new permissions, so it is effectively an escalation path. No key is older than one day.
- **S3:**
  - `elasticbeanstalk-ap-southeast-2-<ACCT>`: Block Public Access **all off**. Policy status is not public, the ACL is owner-only, SSE is AES256, and it holds a `db-scripts/` folder (no literal passwords found).
  - `elasticbeanstalk-us-east-1-<ACCT>`: Block Public Access off (unused).
  - `cf-templates-…`: Block Public Access on.

### 2.7 Secrets (names only)

| Name | Owner | Rotation |
|---|---|---|
| `srca/app` | customer | off |
| `rds!db-c57572f6-…` | RDS-managed | on |

### 2.8 Repo facts that differ from live

- `app/.ebextensions/01_node.config` on `main` is the **pre-#30 file**, because #86 reverted #30. It still says `MaxSize: 1` and mentions `DB_SECRET_ARN` in comments. Live has `MaxSize 2` and no `DB_SECRET_ARN`, because settings made directly on the environment win. This is code, so it is not changed here. It stays on hold for the Thursday lockdown (#86).
- `main` contains migrations `020_reply_draft_versions.sql` and `021_donor_update_drafts.sql`. Whether they are applied to RDS was not checked (no DB access in this pass). If they are not, the predeploy preflight will block the next deploy of `main` cleanly, as PDF §4 describes.
- The 16:37 deploy logged `WARN … used the default Node.js version for your platform version instead of the Node.js version included in package.json`. #65 (merged after the deploy) pins `engines.node` to `22.x`.

## 3. Proposed AWS changes (not made; each needs Parker's OK)

> **Status 23:35 MST:** P1, P2, P3, P4 and P6 were applied with Parker's OK (see §5). P5 (MFA) was not done, by Parker's choice. §2 above is the 22:55 MST snapshot and is left as it was.

| # | Change | Command (run as an admin, `--region ap-southeast-2`) | Risk |
|---|---|---|---|
| P1 | Point `DbSg` back to `AppSg` (clears drift for 404-26 and 404-31) | `aws ec2 authorize-security-group-ingress --group-id sg-0aea5f6db16840eb8 --ip-permissions 'IpProtocol=tcp,FromPort=5432,ToPort=5432,UserIdGroupPairs=[{GroupId=sg-0c927f707bf655a39,Description="srca app"}]'` then `aws ec2 revoke-security-group-ingress --group-id sg-0aea5f6db16840eb8 --ip-permissions 'IpProtocol=tcp,FromPort=5432,ToPort=5432,UserIdGroupPairs=[{GroupId=sg-08c2a84f86b53a4b6}]'` then `aws cloudformation detect-stack-drift --stack-name srca-network` | Add before revoking, or the app loses the DB. `AppSg` is already on the instance |
| P2 | Detach SSM from the web role | `aws iam detach-role-policy --role-name aws-elasticbeanstalk-ec2-role --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore` | Ends SSM Run Command on the web instance. Bootstrap uses its own temporary runner role |
| P3 | Rotate the RDS master secret (it was read on the web instance tonight) | `aws secretsmanager rotate-secret --secret-id 'rds!db-c57572f6-f7a8-464a-937d-984c5a173875'` | RDS-managed rotation. The app uses `srca/app`, so it is unaffected. Any runner still holding the old password breaks |
| P4 | Lock down `srca-claude-readonly` | `aws iam update-access-key --user-name srca-claude-readonly --access-key-id <KEY_ID> --status Inactive` and `aws iam delete-login-profile --user-name srca-claude-readonly` | Stops whatever agent uses it. Re-create it as truly read-only if still needed |
| P5 | MFA for admin users | Console: IAM → Users → each `*-intex-user` → Security credentials → Assign MFA | None. Each person must enrol their own device |
| P6 | Block public access on the EB bucket | `aws s3api put-public-access-block --bucket elasticbeanstalk-ap-southeast-2-<ACCT> --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true` | Low. EB reads it with IAM, not public access. Test one deploy afterwards |
| P7 | None: `:443` in the redirect `Location` | No change proposed. ALB redirect actions always write the port, and browsers treat `https://srca.life:443/` as `https://srca.life/` | None |

## 4. Captures only Parker can do

1. **`404-18` / `404-19` (CloudShell):** open CloudShell, set the Region to **Asia Pacific (Sydney) `ap-southeast-2`**, and paste these commands exactly:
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
   Screenshot the whole CloudShell window, with the Region selector visible and both outputs on screen. The text should match §2.1 exactly.
2. **`404-17` (console):**
   1. Open Elastic Beanstalk → `srca-prod` → Actions → **Save configuration**, and name it `is404-final`.
   2. Get the YAML. Either run `eb config get is404-final` in `app/`, or download `resources/templates/srca/is404-final` from the EB S3 bucket.
   3. Replace the account ID with `<ACCT>`.
   4. Check that there are no plaintext secrets: env values here are names, the region, the DB host and flags. Only `APP_SECRET_ARN` holds an ARN, so mask its account ID.
   5. Paste the YAML into PDF §1.1.
3. **`404-20` (console):** open RDS → Databases (Sydney). Zoom out until **DB identifier, Status, Role, Engine, Region & AZ** all show in one uncropped screenshot. Expect `srca-db`, `Available`, `Instance`, `PostgreSQL`, `ap-southeast-2b`. Optionally also capture the `srca-db` Connectivity & security and Configuration tabs.
4. **`404-21` (optional):** take a screenshot of <https://github.com/ParkerMorris11/INTEX/pull/1> showing "Merged".

## 5. Security fixes applied, Wed Dec 2 (UTC; Tue Dec 1, 23:12–23:35 MST)

Approved by Parker in chat just before this run ("do all the AWS stuff"; his message was stamped about 00:15 MT Dec 2, while this Mac's clock read Dec 1 23:xx MST, the times used below). Run as IAM user `parker-intex-user` (AWS CLI profile `srca`, `ap-southeast-2`) from Parker's Mac. No deploy, no database commands, no DNS change, no MFA change. Account IDs are `<ACCT>`, key IDs show the last 4 characters only.

**Baseline 23:11 MST:** `curl https://srca.life/health` → 200, `db up` (latency 2 ms). `srca-prod` Ready / Green / Ok, version `srca-6fc6643-20261201163725` (unchanged at the end).

**Health method after each fix:** `/health` and `describe-environments` 7 times over 2 minutes (every ~21 s). Every check in every window was `HTTP 200`, `db=up`, `Ready Green Ok`. Nothing had to be reversed.

| # | Time (MST) | What changed | Before | After | Health after | How to reverse |
|---|---|---|---|---|---|---|
| 1 (P6) | 23:12 | Block Public Access on the EB bucket `elasticbeanstalk-ap-southeast-2-<ACCT>` | All four settings `false`. Bucket policy is EB's own: `Allow` the EB instance role to list and get under `resources/environments/*`, plus `Deny s3:DeleteBucket` to everyone. Policy status not public, ACL owner-only, ownership `ObjectWriter`. No account-level block. Nothing relied on public access | All four `true`. Policy status still not public; EB's role-based policy unchanged | 23:12–23:14: 7/7 green | `aws s3api delete-public-access-block --bucket elasticbeanstalk-ap-southeast-2-<ACCT>` |
| 2 (P2) | 23:14 | Detached `AmazonSSMManagedInstanceCore` from `aws-elasticbeanstalk-ec2-role` | Managed: `AWSElasticBeanstalkWebTier`, `AmazonSSMManagedInstanceCore`. Inline: `srca-read-secrets` (`GetSecretValue` on the exact `srca/app` ARN) | Managed: `AWSElasticBeanstalkWebTier`. Inline: `srca-read-secrets` unchanged. `simulate-principal-policy` 23:15: `srca/app` **allowed**, RDS master secret **implicitDeny** | 23:14–23:16: 7/7 green | `aws iam attach-role-policy --role-name aws-elasticbeanstalk-ec2-role --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore` |
| 3 (P3) | 23:17 | Rotated the RDS-managed master secret `rds!db-c57572f6-…` (user `srca_admin`) | `LastRotatedDate` 2026-12-01 00:01 MST, one version `511b…` `AWSCURRENT`. Pre-check: the running bundle (`6fc6643`) `loadSecrets.js` deletes `DB_SECRET_ARN` and signs in as `srca_app` from `srca/app`; EB property names have no `DB_SECRET_ARN`, `DATABASE_URL`, user or password; the web role cannot read the master secret | `LastRotatedDate` 2026-12-01 23:18:13 MST. New version `3025…` is `AWSCURRENT` (RDS-managed rotation also leaves `AWSPENDING` on that same version; there is no separate stuck pending version); old `511b…` is `AWSPREVIOUS`. RDS went `resetting-master-credentials` 23:17–23:18, then `available`. Next automatic rotation still on (7 days) | 23:17–23:27: 35/35 checks `db up` 200 (including during the reset); EB Ready Green Ok at 23:27 | Not reversible to the old password, and should not be. If a runner fails to sign in as master, it simply reads the new `AWSCURRENT` value at run time |
| 4 (P1) | 23:27 add, 23:29 revoke | `DbSg` `sg-0aea5f6db16840eb8` 5432 source changed from the EB SG to `AppSg` | Inbound: tcp 5432 from `sg-08c2a84f86b53a4b6` (EB `AWSEBSecurityGroup`) only, rule `sgr-0d34…`. Drift `DRIFTED` (`DbSg`). Checked first: running instance `i-0ce33a9a3085ef834`, ASG launch template `lt-0b4b537ab01b33dc3` v1 (the ASG's version, also `$Default`/`$Latest`) and the EB option `aws:autoscaling:launchconfiguration SecurityGroups` **all carry both** `AppSg` `sg-0c927f707bf655a39` and the EB SG, so path (b) was safe | Inbound: tcp 5432 from `AppSg` only, rule `sgr-0b09…`. `detect-stack-drift` 23:32: **`IN_SYNC`**, 13/13 resources, 0 drifted | After add 23:27–23:29: 7/7 green. After revoke 23:29–23:32: 7/7 green | `aws ec2 authorize-security-group-ingress --group-id sg-0aea5f6db16840eb8 --ip-permissions 'IpProtocol=tcp,FromPort=5432,ToPort=5432,UserIdGroupPairs=[{GroupId=sg-08c2a84f86b53a4b6}]'` (add back before revoking anything) |
| 5 (P4) | 23:32 | Locked IAM user `srca-claude-readonly` | 1 access key `…NZ6Q` **Active** (created 16:52 MST). Console login profile present (created 16:51 MST). No MFA device | Key `…NZ6Q` **Inactive** (not deleted). Login profile **deleted** (`NoSuchEntity`). User, policy `srca-claude-operator` and key kept. No other user touched | 23:32–23:34: 7/7 green | `aws iam update-access-key --user-name srca-claude-readonly --access-key-id <KEY_ID> --status Active`; console login needs `aws iam create-login-profile` with a new password |

**Note on fix 4:** pooled database connections opened before the revoke could in theory survive it, so the 2-minute check alone does not prove new connections work. The proof is structural: the instance ENI carries `AppSg`, and `DbSg` now admits `AppSg`, so any new connection from the instance matches. Any future instance launched from launch template v1 or the EB option settings also carries `AppSg`.

**Runbook impact:** the temp migration runner had been launched with the EB SG only (`RUNNER_SG=sg-08c2a84f86b53a4b6`), which no longer reaches 5432. `bootstrap-migrations.sh` now defaults `RUNNER_SG` to `AppSg`, and `RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` ("Changes since the 012 run") says so. SSM Run Command on the **web** instance no longer works (fix 2); the runner uses its own temp role with SSM core, so it is unaffected. The rotated master password is read from the secret at run time, so no runbook change is needed for fix 3.

**Not changed (still open for Parker):** admin-user MFA (P5, by choice); the `AWSElasticBeanstalkWebTier` wildcards (AWS-managed policy); `srca-claude-readonly`'s policy `srca-claude-operator` is still attached (harmless while it has no active key or login; delete the user or the key after INTEX if it is not needed); the unused `elasticbeanstalk-us-east-1-<ACCT>` bucket still has Block Public Access off (not in the approved list).
