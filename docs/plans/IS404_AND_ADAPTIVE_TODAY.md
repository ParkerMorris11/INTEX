# IS 404 + adaptive site: plan for today (Tue Dec 1, 2026)

Grade bucket: **IS 404** (`404-01`–`404-31`) first, then **IS 403** (CSP, adaptive site).
Written ~12:10 PM MT. This doc changes nothing in AWS.

**Priority (Parker, Dec 1):** AWS / IS 404 first, adaptive site second.

**Sources:**
- Live read-only evidence from 11:42 AM, in `~/.srca-work/is404-evidence/` (cited as `ev:<file>`).
- `~/.srca-work/status/prod-verify-aws-report.md` and `prod-verify-report.md`.
- The ops runbook `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` + its driver `docs/is404/bootstrap-012.sh` (**PR #18**, branch `ops/bootstrap-012-deploy-main`).

**AWS profile `srca` is signed in, but READ-ONLY until Parker approves a write.** Every write in §3(b) needs his explicit OK.
- `~/.srca-work/status/aws-review-report.md` (read-only Sol review of all AWS code/config, `AWS-01`–`AWS-14`): mapped in §5.
- `~/.srca-work/status/aws-cost.md` (real resource counts + Cost Explorer, 12:25 PM): used in §6.

## 1. TL;DR
- **The live site meets almost every graded AWS item.** EB `srca-prod` is Ready/Green. The ALB is in 2 AZs with 443 + 80→301. RDS is private and encrypted with 7-day backups. VPC is 10.20.0.0/16. The IAM role can read **only** `srca/app`. Rubric table (18 rows grouping the 31 IDs): **9 done · 0 verify · 7 build · 2 PDF-evidence.**
- **HIGH risk:** the deployed bundle (`82bc9d3`) runs `db:bootstrap` in its hooks with the master secret, and the role lost access to that secret at 10:31. **Any config change, instance replacement or scale-out (ASG max is 2) now fails.** The fix is the approved ops runbook (bootstrap 012 from a temporary EC2 runner, then deploy `main`). Its Sol round 1 was NO-GO (4 HIGH); the operator fixed those in `add96d7`, and its gates must pass before the deploy.
- **AWS order:** A1 runbook (bootstrap + deploy main; **writes authorized 11:46 AM, Immutable deploy + recovery version authorized 12:05 PM; ops thread executing**; cleared to deploy only at its gates, see A1) → A2 one `update-environment` (remove `DB_SECRET_ARN`, health check `/health`) → A3 detach 2 unneeded managed policies → A4 PDF evidence (CloudShell, saved config, screenshots) → A6 evening deploy. (A0–A6 = AWS steps; AD1–AD3 = adaptive code slices.)
- **Code order:** IS 404 docs (D1, P2, C1, P1), then hardening (S1 CSP, S2 www→apex), **then** adaptive (AD1 is already in progress; AD2 `enhance.js` and AD3 page-weight come last).
- **CloudFront: skip.** **Cost: ≈ $65–75/month at list price, currently $0 out of pocket (course credits)**. No NAT Gateway. Savings and budget/cleanup approvals (C-1…C-3) are in §6.

## 2. Rubric table

**done** = verified live today · **verify** = claimed but not checked · **build** = work still to do · **PDF-evidence** = true, but the capture or embed is still needed.

| # | Item (IDs) | Status | Evidence | Gap | Owner |
|---|---|---|---|---|---|
| 1 | Deployed on EB (`404-07`) | done | `ev:eb-environment.txt` (Ready/Green/Ok, AL2023 6.12.4 Node 22, `srca-82bc9d3-…`), `ev:eb-health.txt` | Live is `82bc9d3`; `main` waits on the runbook (R1) | Ops thread + Parker |
| 2 | Least privilege everywhere (`404-02`) | build | `ev:eb-instance-role.txt`: inline `srca-read-secrets` = `srca/app-*` only, master **implicitDeny**, IMDSv2, no SSH key. `ev:rds-sg-ingress.txt`: 5432 only from AppSg. `bootstrap.js` grants | Unneeded `AWSElasticBeanstalkWorkerTier` + `MulticontainerDocker` (R3); `DB_SECRET_ARN` still an env property (R2) | Parker (A2, A3) |
| 3 | VPC CIDR not 10.10.0.0/16 (`404-05`) | done | `ev:vpc-subnets.txt`: 10.20.0.0/16, not default | CloudShell capture (row 11) | — |
| 4 | Load balanced, multi-AZ (`404-08`) | done | `ev:lb-listeners.txt`: ALB in 2a + 2b; `ev:eb-environment.txt`: ASG 2a + 2b, Min 1 / Max 2 | 1 instance (2b); `.ebextensions` says Max 1 but live is 2 (R13) | — |
| 5 | Custom domain (`404-09`, `404-16`) | done | `https://srca.life` 200; ACM srca.life + www | www and apex both serve (S2) | — |
| 6 | HTTPS + HTTP→HTTPS (`404-10`, `404-11`) | done | `ev:lb-listeners.txt`: 443 TLS13-1-2-2021-06 + ACM; 80 → HTTPS 301 | Location shows `:443` (R8, cosmetic) | — |
| 7 | Merged PR feature→main (`404-15`, `404-21`) | done | PR #1, merge `67c656c` | Handoff draft still says "open" (D1) | — |
| 8 | PostgreSQL on RDS (`404-12`) | done | `ev:rds-srca-db.txt`: PG 16.13 db.t4g.micro, private, encrypted, 7-day backups, deletion protection; app log "connected to srca as srca_app" | Single-AZ (Multi-AZ capable) | — |
| 9 | DB creds as EB env properties, values from Secrets Manager (`404-13`, `404-14`) | done | `ev:eb-env-var-names.txt`: `APP_SECRET_ARN` → `srca/app`, `DB_SECRET_ARN` → RDS-managed master (rotation on); no password-like property names; app boots "configured from secrets" | None (see note) | — |
| 10 | Extra credit: CloudFormation VPC (`404-31`) | build | `app/infra/cloudformation/srca-vpc.yaml`; `ev:vpc-subnets.txt` comparison | The live stack came from an earlier revision: different logical IDs, no S3 endpoint, no IPv6. **Never `update-stack` with the repo file** (it would replace the VPC in use) (R6) | Agent C1 |
| 11 | PDF: URL + saved config + CloudShell subnets/VPC + RDS screenshot + PR URL (`404-16`–`404-21`) | PDF-evidence | Facts are in `ev:*`. The rubric wants the **exact CloudShell commands' output** | Run in CloudShell (A4), save the config, take the RDS screenshot | Parker (A4) |
| 12 | PDF: trust summary + security/reliability/scalability bullets (`404-22`–`404-25`) | build | Draft §1, §3; now provable from `ev:*` (IMDSv2, no SSH, SG chain, encrypted, deletion protection, 7-day PITR) | Truth pass | Agent P1 |
| 13 | PDF: labeled diagram + traffic flow (`404-26`, `404-27`) | PDF-evidence | PR #14 PNGs (AZs, subnets, ALB, EC2, RDS, SGs) | Fix labels: "pending" → live; `Min 1 / Max 1` → **Min 1 / Max 2**; t3.micro in 2b; RDS PG 16.13 in 2b; no S3 endpoint live | Liam / PR #14 |
| 14 | PDF: health check + troubleshooting (`404-28`) | build | Draft §5; `ev:cloudwatch-errors-last-2h.txt` (7 log groups, 7-day retention) | The live target group checks `/`, not `/health` (R4). Add the preflight-fail path and the rollback rule (R7) | Agent P1 |
| 15 | PDF: DB roles & grants (`404-29`) | build | `bootstrap.js` `applyGrants`, migrations 001/012 | Generate from a real DB (P2) | Agent P2 |
| 16 | PDF: monthly cost + assumptions (`404-30`) | build | §6 | Check in the Pricing Calculator | P1 / Parker |
| 17 | Region + AZ choice, subnets in 2+ AZs (`404-03`, `404-04`, `404-06`) | done | `ev:vpc-subnets.txt` (2 public + 2 private, 2a/2b, `available`), `ev:lb-listeners.txt`; rationale in handoff draft §2 | Rationale text goes into P1 | P1 |
| 18 | Team owns AWS charges / billing alert (`404-01`) | build | `aws-cost.md`: budget `aws-course-cost-budget` ($100/mo) exists; Nov net $0 (credits) | Retune it so it alerts at list price (C-1), then capture `aws budgets describe-budgets` | Parker |

**Row 9 note.** EB holds `APP_SECRET_ARN` (an env property that **references** the Secrets Manager secret), and the app reads the value at boot with the instance role (`loadSecrets.js`). That is what `404-14` asks for ("environment properties referencing Secrets Manager").

EB's native "environment secrets" were considered and **dropped**:
- The loader prefers the secret JSON over an injected `DB_APP_PASSWORD`.
- The predeploy hook's `get-config environment` does not return native secrets.
- So it would add a second, unused path, not replace one.

## 3. Timeline: today → tonight (AWS and IS 404 first)

### (b) AWS steps: top priority. Each write needs Parker's explicit OK; region ap-southeast-2, profile `srca`

| Step | When | What / exact command | Changes | Rollback |
|---|---|---|---|---|
| **A0** read-only verify | ✅ done 11:42 | Evidence in `~/.srca-work/is404-evidence/` | nothing | — |
| **A1 = approval #1** bootstrap 012 → deploy `main` → smoke → (A2) remove `DB_SECRET_ARN` | **Authorized** 11:46 AM (writes) + 12:05 PM (Immutable deploy, recovery version); the ops thread is executing. **Cleared to deploy** only when (1) PR #18 records its high/medium findings closed, and (2) the recovery version `srca-82bc9d3-recovery-<ts>` is registered and verified master-free (its hooks run the preflight, not bootstrap). Otherwise Parker records explicit acceptance of fix-forward-only recovery | Runbook: `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` on `ops/bootstrap-012-deploy-main` (**PR #18** (`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` + driver `bootstrap-012.sh`, every gate enforced). Parker approved its writes at 11:46: temp runner + role, one RDS snapshot, deploy `main`. Sequence: snapshot → temporary EC2 runner (public subnet + AppSg; phased role, no secret access during `dnf`/`npm ci`) → read-only precheck → `db:bootstrap` once → verify as `srca_app` → terminate the runner → deploy the **same bundle** → smoke.<br>**Runner choice:**<br>• Not Parker's Mac: RDS has `PubliclyAccessible=false` and `DbSg` admits 5432 only from AppSg (`ev:rds-sg-ingress.txt`).<br>• Not CloudShell VPC: no public IP and no endpoints, so it can't reach Secrets Manager or npm.<br>• Not the web instance: its role is correctly denied the master secret.<br>**Gate:** #18's Sol round 1 was NO-GO; the operator's round-1 fixes are in `add96d7`. Merge only after its high/medium findings are closed (R9). | RDS schema (012 + re-applied grants; the precheck asserts no password/seed change), app version | **App:**<br>• The deploy is **Immutable**: the old instance keeps serving until the new ones pass health, so a failed version never takes traffic.<br>• After cutover, the rollback is the verified recovery version `srca-82bc9d3-recovery-<ts>`. Plain `srca-82bc9d3-20261201094639` can't pass its hooks any more (R7).<br>**DB:** the manual snapshot is **not** an app rollback. Restoring it creates a *new* DB instance and needs a `DB_HOST` cutover. Last resort for data only.<br>**Later:** the A1 label becomes the rollback target for A6 only after A1 passes smoke. |
| **A2** one env update | right after A1 smoke | All calls use `--profile srca --region ap-southeast-2`.<br>**Baseline:** check `describe-environments` = Ready/Green on the **A1 label** (master-free). Record the current `HealthCheckPath` and whether `DB_SECRET_ARN` is present (`describe-configuration-settings`, names/paths only).<br>**Change:** `aws elasticbeanstalk update-environment --environment-name srca-prod --options-to-remove Namespace=aws:elasticbeanstalk:application:environment,OptionName=DB_SECRET_ARN --option-settings Namespace=aws:elasticbeanstalk:environment:process:default,OptionName=HealthCheckPath,Value=/health`<br>**Verify:** `aws elasticbeanstalk wait environment-updated --environment-names srca-prod`, Ready/Green again, `aws elbv2 describe-target-groups --names <tg> --query 'TargetGroups[].HealthCheckPath'` = `/health`, smoke again.<br>**Only after A1:** a config change on `82bc9d3` fails its confighook. | One config restart; the new confighook runs the preflight as `srca_app` | Set `HealthCheckPath` back to the recorded baseline (`/`). **Don't** re-add the master ARN as a routine rollback: nothing on the instance uses it |
| **A3** IAM cleanup | after A2 | First check the role isn't shared: `aws iam list-instance-profiles-for-role --role-name aws-elasticbeanstalk-ec2-role`, and in **each region with EB** (ap-southeast-2, and us-east-1 where an old EB bucket exists) `aws elasticbeanstalk describe-environments --query 'Environments[].EnvironmentName'` + `aws ec2 describe-instances --filters Name=iam-instance-profile.arn,Values=<profile ARN>`. Only `srca-prod` may use it, else NO-GO. Then `aws iam detach-role-policy --role-name aws-elasticbeanstalk-ec2-role --policy-arn arn:aws:iam::aws:policy/AWSElasticBeanstalkWorkerTier` and the same for `.../AWSElasticBeanstalkMulticontainerDocker`. Keep `AWSElasticBeanstalkWebTier` (logs, the EB bucket). Then `aws iam simulate-principal-policy …`: `srca/app` allowed, master implicitDeny. Then `eb health` stays Ok. | Role permissions shrink | `attach-role-policy` with the same ARNs |
| **A4** PDF evidence | ~2:00–2:30 PM | Lane (c) below: CloudShell commands, then `eb config save srca-prod --cfg srca-prod-final` (low-risk write) **after A2**, screenshots | A saved-config object | Delete the saved config |
| **A5** S3 media | only when a real clip exists | Dedicated bucket, public **read** on `media/*` only, SSE-S3, no app writes, never beneficiary photos (OAC needs CloudFront, which we skip).<br>**First** read the account setting: `aws s3control get-public-access-block --account-id <ACCOUNT_ID>`. If the account (or an org SCP) blocks public policies, **stop and use `app/public/media/`**. Never relax account-wide controls.<br>**Else:**<br>1. `aws s3api create-bucket --bucket srca-media-<suffix> --create-bucket-configuration LocationConstraint=ap-southeast-2`<br>2. `aws s3api put-public-access-block --bucket srca-media-<suffix> --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false`. Both policy flags must be off for a public policy to work; the ACL flags stay on.<br>3. `put-bucket-policy`: only `s3:GetObject` on `arn:aws:s3:::srca-media-<suffix>/media/*`.<br>**Verify:** anonymous `curl -sI` of a `media/` object = 200; a non-`media/` key and the bucket listing = 403.<br>Add a CSP `media-src` entry (R11). | New bucket | Delete the policy/bucket |
| **A5b** seed accounts | after A1 | The 5 seed logins (`admin@ editor@ viewer@ field@ reviewer@srca.life`) exist in prod (`ev:cloudwatch-errors-last-2h.txt`: bootstrap reset them). `MFA_ENFORCED=true`, so whoever signs in first with the seed password enrolls MFA. Parker, via `/admin/users`: enroll MFA now on the accounts the demo needs and deactivate the rest. Confirm `SEED_PASSWORD` is long and random (changing it = edit the secret, then bootstrap out of band per README). | App data only | Re-enable the account in `/admin/users` |
| **A6** evening deploy | ~8:00 PM | **Never `eb deploy` from a working tree:** `.ebignore` zips uncommitted files, so the label wouldn't prove what shipped.<br>1. Parker approves an exact `origin/main` SHA.<br>2. Build the bundle from a **clean detached checkout** of that SHA (`git worktree add --detach <dir> <SHA>`; `git status --porcelain` must be empty), the same way PR #18 builds its bundle: label pinned to the SHA, sha256 recorded, upload with no overwrite.<br>3. Check the zip listing.<br>4. Deploy that version (Immutable).<br>5. Smoke the exact label: `BASE_URL=https://srca.life npm run smoke` (no login unless `SMOKE_EMAIL` is set). | App version | Redeploy the A1 label |
| — CloudFront | not today | §4 | — | — |

After A6: `aws logout --profile srca` (the evidence pass left it signed in).

### (a) Code slices: one concern each, ≤300 lines, `npm run check` PASS, one Sol review

**IS 404 docs (first, 12:15–3:30 PM):**

| Slice | Branch | What | Est. |
|---|---|---|---|
| **D1** | `docs/predeploy-bootstrap-wording` | Fix stale lines: `app/README.md:6` ("every deploy runs bootstrap"); `docs/AWS_STATUS_AND_NEXT_STEPS.md` row 7 + "min 2 instances"; handoff draft "not deployed" / "PR #1 open" / Max 1 | 20 m |
| **P2** | `docs/is404-roles-grants` | `app/scripts/dump-grants.js`. On the **test DB** after `db:bootstrap`, read `pg_roles`, `role_table_grants`, `role_usage_grants` and function grants → `docs/is404/ROLES_AND_GRANTS.md`, labeled **"expected grants (from bootstrap code, test DB)"**. It also uses `has_*_privilege` and `pg_default_acl` (default and `PUBLIC` grants). It never points at RDS. **Production inventory** (RDS master, `rds_*` memberships, effective grants) needs separately approved read-only, sanitized evidence, e.g. added to PR #18's read-only verify step. Until then the PDF marks it "expected, not live-verified" | 45 m |
| **N1** | `fix/eb-node-22-pin` | Set `"engines": {"node": "22.x"}` in `app/package.json`. This is a repo constraint: each AL2023 platform version ships one Node, so it may not silence the EB WARN (`ev:eb-events.txt`). After A6, check the real runtime (`web.stdout.log` / `node -v` in the platform notes) | 10 m |
| **C1** | `docs/cfn-template-live-revision` | Either commit the live template body (Parker exports it with `aws cloudformation get-template --stack-name srca-network`, read-only) as `srca-vpc.live.yaml`, or add a header note to `srca-vpc.yaml` saying the live stack is an earlier revision (logical IDs, no S3 endpoint, no IPv6) and must **never** be used for `update-stack`. Parker runs `aws cloudformation validate-template --template-body file://app/infra/cloudformation/srca-vpc.yaml` (read-only) and saves the output for P1. If that can't happen by Thu, mark `404-31` deferred | 30 m |
| **P1** | `docs/is404-pdf-source` | `docs/is404/IS404_PDF.md` in rubric order (`404-16`–`404-30`) with slots, filled from `ev:*`: trust summary, S/R/S bullets, region/AZ, traffic flow, runbook (with `/health` vs `/` and the rollback rule), cost (§6), and an **appendix for `404-31`** with the template text + its `validate-template` output + the drift note. Plus `docs/is404/build-pdf.sh` (`npx --no-save marked` → headless Chrome `--print-to-pdf`). Slots are filled after A4 | 1.5 h |

**Hardening (3:30–5:00 PM):**

| Slice | Branch | What | Est. |
|---|---|---|---|
| **S1** | `fix/csp-drop-wide-cdns` | Remove unpkg + jsDelivr from `scriptSrc`/`styleSrc` (no view uses them; Leaflet is cdnjs with SRI). 4 `style=""` → classes; nonce the 1 `<style>`; drop `'unsafe-inline'` (fallback: `style-src-attr 'unsafe-inline'` only). Header tests | 1 h |
| **S2** | `fix/canonical-apex-redirect` | 301 www → `https://srca.life` + path, built from the `APP_BASE_URL` host (no port, no client `Host` echo, R12); `/health` exempt; `<link rel="canonical">`; tests | 45 m |

**Adaptive site (after all IS 404 work, 5:00–8:00 PM):**

| Slice | Branch | What | Est. |
|---|---|---|---|
| **AD1** mode middleware | `feat/adaptive-a1-mode-…` (**already in progress in another worktree**) | `res.locals.siteMode` (`lite`/`full`/`auto`). Order: `/field*` lite → `?lite=1`/`?full=1` set cookie `srca_mode` (1 yr, HttpOnly, SameSite=Lax, Secure in prod) → cookie → `CloudFront-Viewer-Country: SB` → `Save-Data: on`. `Vary: Save-Data, CloudFront-Viewer-Country, Cookie`. Unit tests. The country header is only a hint (R10) | (in flight) |
| **AD2** `enhance.js` + toggle | `feat/adaptive-enhance-js` (stacked on AD1) | ~3 KB `'self'` script. If `full`, or `auto` with good signals (`navigator.connection` not saveData/2g/3g, downlink ≥ 2, no reduced motion, `deviceMemory` ≥ 2), swap `data-full-src` after `load`. **Cap rule:** the 1 MB in-country budget counts first load **plus automatic post-load requests**. In `auto`, AD2 may only upgrade images, within that budget. The video hero and anything over budget load only on **explicit Full** (`srca_mode=full`), because there is no trusted country signal. Footer Lite/Full links | 1 h |
| **AD3** page-weight budget | `feat/page-weight-budget` | Test: first load **+ the automatic `auto`-mode upgrades** < 1 MB per public page; `/field/` < 300 KB; video is fetched only with `srca_mode=full`. Plus `scripts/page-weight.js` for a read-only prod check after A6 | 45 m |

**Merge batches (pre-approved when ready):**
1. IS404-plan (this PR)
2. IS404-docs (D1, P2, C1, P1)
3. hardening (S1, S2)
4. adaptive (AD1 → AD2 → AD3)

Whatever has merged by ~7:30 PM goes out in A6.

### (c) What Parker personally captures (browser/console, during A4)
1. **CloudShell** (`404-18`, `404-19`), exact rubric commands, output unedited:
```bash
VPC_ID="vpc-077ce199d817f3709"
aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" \
  --query "Subnets[*].{Name:Tags[?Key=='Name']|[0].Value,SubnetId:SubnetId,AZ:AvailabilityZone,CIDR:CidrBlock,State:State}" --output table
aws ec2 describe-vpcs --vpc-ids "$VPC_ID" \
  --query 'Vpcs[0].{VpcId:VpcId,IsDefault:IsDefault,PrimaryIPv4:CidrBlock,AssociatedIPv4CIDRs:CidrBlockAssociationSet[?CidrBlockState.State==`associated`].CidrBlock}' --output json
```
2. **RDS screenshot** (`404-20`): Aurora and RDS → Databases, uncropped, showing identifier, status, role, engine, and Region & AZ.
3. **Saved config full text** (`404-17`): run `eb config save` after A2 so it shows the final state. Decide the redaction rule (R14).
4. **EB environment page** (Health Ok, version, platform) and **Configuration → Instance traffic and scaling** (ALB, 2 AZs, Min 1 / Max 2).
5. **ALB listeners** (443 + ACM, 80 → 301).
6. **PR #1** opened while logged out, `/health` JSON, padlock.
7. Optional: an AWS Pricing Calculator link for §6.

## 4. CloudFront recommendation: skip today

| | CloudFront in front of the apex | No CloudFront (chosen) |
|---|---|---|
| Work | New ACM cert in **us-east-1**. ALB origin: all methods, `CachingDisabled`, forward Host, all cookies, query strings and `CloudFront-Viewer-Country`. `/media/*` → S3 + OAC. Move the apex Route 53 alias. `TRUST_PROXY` 2 → 3. ALB SG limited to the CloudFront prefix list | Nothing new. Media from S3 (A5) or `app/public`. Lite/full from `Save-Data`, `navigator.connection`, reduced-motion, and the toggle |
| Risk | DNS cutover of the graded domain 2 days out. A wrong `TRUST_PROXY` makes everyone share CloudFront IPs, which breaks rate limits and audit IPs. Session/CSRF cookie forwarding mistakes. The prefix list uses ~55 SG rule slots. Diagram, traffic flow and runbook all change. **Zero IS 404 points** | No trusted country signal. The 1 MB rule holds because first load is lite for everyone, `auto` upgrades are capped within the budget, and video needs an explicit Full opt-in (AD2/AD3) |
| Time | 2–3 h + cert/DNS waits | 0 |
| Cost | ~$0–2/mo (always-free 1 TB + 10M requests; <https://aws.amazon.com/cloudfront/pricing/>) | ~$0 (<https://aws.amazon.com/s3/pricing/>) |

If there is spare time Wednesday, a media-only distribution on `media.srca.life` (S3 + OAC) is low risk. It never touches sessions or the graded ALB path.

## 5. Risk register

Labels: **(new)** = found while writing this plan; **(ev)** = from the live evidence or the AWS verify report. Add `AWS-xx` IDs here when `aws-review-report.md` lands.

| ID | Sev | Risk | Fix | Owner |
|---|---|---|---|---|
| R1 | **H** (ev) | The deployed `82bc9d3` hooks run `db:bootstrap` with the master secret, which the role lost at 10:31 (`ev:eb-instance-role.txt`). Any config change, instance replacement or **scale-out (ASG max 2, scale-up alarm exists)** fails its hook. The next `main` deploy also fails without migration 012 | A1 runbook (bootstrap 012 from the temporary runner, then deploy `main`). No env or config change until then | Ops thread + Parker |
| R2 | M→L (ev) | Instance role reading the master secret: **already fixed** (`srca/app-*` only, simulate implicitDeny). `DB_SECRET_ARN` is still an env property | A2 removes it | Parker |
| R3 | L (ev) | `AWSElasticBeanstalkWorkerTier` + `MulticontainerDocker` are attached but not needed | A3 detach | Parker |
| R4 | **M (ev, new)** | The live target group health-checks `/`, not `/health` (`ev:eb-environment.txt`), even though `.ebextensions` sets `/health`. ASG health-check type is `EC2`, so an app that hangs is never replaced | A2 sets `HealthCheckPath=/health`. Optional follow-up: ASG `HealthCheckType: ELB` via `.ebextensions` Resources | Parker / small slice |
| R5 | L | CSP allows all of unpkg + jsDelivr; `style-src 'unsafe-inline'` | S1 | Agent |
| R6 | M (ev) | CloudFormation drift: live `srca-network` ≠ repo template (logical IDs, S3 endpoint, IPv6 ingress). **Do NOT `update-stack` `srca-network` with main's template**: it would replace the VPC, subnets and SGs in use | C1: keep the repo file as reference/IaC evidence, with a drift note (or add the exported live template) | Agent C1 |
| R7 | **M (new)** | There is no code rollback to the plain `82bc9d3` label (or any pre-#13 version): its hook needs the master secret | **Mitigated (12:05 PM):** registered recovery version `srca-82bc9d3-recovery-<ts>` + Immutable deploy. After A1 the rollback target is the A1 label or the recovery version; the P1 runbook says so | Ops / P1 |
| R8 | L | HTTP redirect `Location: https://srca.life:443/` | It comes from the **ALB redirect action** (port 80 never reaches Node). Accept it as cosmetic; keep it, since it is the graded `404-11` evidence | — |
| R9 | **H (ev)** | The ops runbook's Sol round 1 = NO-GO. Findings: (1) writes outside the approved set; (2) no rollback version; (3) bootstrap isn't migration-only (reapplies grants; may reset the app password or seed logins if their fingerprints changed; reinserts demo rows); (4) secret read while npm/dnf run on an internet host; plus 4 MEDIUM | The operator's round-1 fixes are in `add96d7` (phased secrets, read-only precheck, pinning, bounded gates). The residual (no recovery version) was closed at 12:05 PM: a registered recovery version + Immutable deploy. Run A1 only after PR #18 records high/medium closed | Ops thread (PR #18) |
| R10 | L (new) | `CloudFront-Viewer-Country` can be spoofed (no CloudFront; the ALB is public) | Use it only for the lite default | AD1 |
| R11 | L (new) | CSP has no `media-src`, so an S3 video is blocked | Add the bucket host with A5 | S1/AD2 |
| R12 | L (new) | The app's HTTPS redirect echoes the client `Host` (`app.js:56`). Not reachable today because the ALB redirects port 80 first | S2 builds redirects from the `APP_BASE_URL` host | S2 |
| R13 | L (new) | Docs and diagrams say Min 1 / Max 1; live is Max 2 (console wins over `.ebextensions`) | D1 + diagram labels state the live values | D1 / Liam |
| R14 | L (new) | The saved config contains account-ID ARNs and the DB host. AGENTS bans account IDs in PR/chat; the rubric wants the full text | Parker decides: mask only the account ID, labeled `[redacted]`. Never a secret value | Parker |
| R15 | M | Single instance + AllAtOnce: every deploy or config change is a short outage | Do A1/A2/A6 today; none after 6 PM Thu; smoke after each | Parker |
| R16 | **M (ev, AWS-06)** | Demo seed data and 5 seed logins (incl. an admin) share the seed password; with `MFA_ENFORCED`, the first sign-in enrolls MFA. The web role can read `SEED_PASSWORD` because it lives in the `srca/app` JSON, which the runtime doesn't need | A5b (approval): enroll MFA on the needed accounts, deactivate the rest, strong `SEED_PASSWORD`. Slice: move `SEED_PASSWORD` to an operator-only secret; after grading, disable demo accounts and revoke sessions | Parker |
| R17 | L (ev) | EB used the platform default Node, not the `package.json` engines value | N1 pins `22.x`; ships in A6 (approval) | Agent N1 |
| R20 | M (ev) | Single-AZ RDS + one instance: an AZ or instance failure means downtime until replacement or restore | Documented tradeoff in the PDF (cost in §6); the subnet group and ASG are already 2-AZ capable | P1 |
| R18 | L | www and apex both serve 200 with no canonical; stale predeploy docs | S2, D1 | Agents |
| R19 | M (carried, AWS-08) | `parker-intex-user` has AdministratorAccess, its password was shared in chat Nov 30, MFA unknown | Rotate the password + turn on MFA, and confirm it (console, not chat) | Parker |
| R21 | **M (new, AWS-03)** | PR #18's driver marks `BOOTSTRAPPED=done` **before** asserting the bootstrap summary; later gates (verify, master revoke, app boot, cleanup) aren't stamped, so a retry could deploy on a half-passed run | PR #18: write per-phase success stamps only after each check passes, clear them on retry, require all before deploy | Ops thread |
| R22 | **M (new, AWS-09)** | `db:status` can create the migration ledger on an empty DB (not read-only); strict mode checks drift in file order, not before writes; `docs/is402/roles_grants.sql` differs from what bootstrap provisions | Slice: make status read-only and pre-validate all checksums before any write; P2 labels `roles_grants.sql` illustrative | Agent |
| R23 | L (new, AWS-14) | `TRUST_PROXY=2` assumes exactly ALB → nginx; per-IP rate limits are per instance and reset on restart | Keep instance ingress ALB-only; document; revisit if the ASG runs 2+ | P1 |

**AWS review mapping** (`aws-review-report.md` → this plan):

| AWS ID | Sev | Plan item |
|---|---|---|
| AWS-01 | H | R1 → A1 |
| AWS-02 | H | R7 + A1 "cleared to deploy" gate (verified master-free recovery version; never redeploy plain `82bc9d3`) |
| AWS-03 | M | R21 (PR #18) |
| AWS-04 | M | R4, R13 → A2 (`/health`, matcher 200; keep live Max 2) |
| AWS-05 | M | R3 → A3 |
| AWS-06 | M | R16 → A5b + seed-secret slice |
| AWS-07 | M | R6 → C1 |
| AWS-08 | M | D1, P1, R19 |
| AWS-09 | M | R22 + P2 |
| AWS-10 | M | Diagrams: PR #14 labels; plan gates/native injection: already fixed in PR #17 (`4a9d23a`) |
| AWS-11 | L | R8, R12 → S2 |
| AWS-12 | L | R5 → S1 |
| AWS-13 | L | R17, R20 → N1, PDF tradeoffs |
| AWS-14 | L | R23 |



## 6. Cost (keep it low; source for the PDF's `404-30` section)

Real resource counts from `aws-cost.md` (read-only, 12:25 PM). Sydney list prices, 730 h. Confirm in <https://calculator.aws/>.

**For the PDF: "≈ $65–75/month at list price; currently covered by AWS course credits."** Nov 2026: usage $18.33, credits −$18.33, net $0.

### Current monthly cost by service (steady state)

| Service | What's running | ≈ $/month |
|---|---|---:|
| EB EC2 | 1 × t3.micro (2b), ASG Min 1 / Max 2 | ~$9.60 |
| EBS | 1 × 8 GB gp3 (instance root) | ~$0.80 |
| Application Load Balancer | 1 ALB, 2 AZs, ~1 LCU | ~$20–23 |
| Public IPv4 | 3 (2 ALB ENIs + 1 instance), $0.005/h each; no idle EIPs | ~$11 |
| RDS PostgreSQL | db.t4g.micro Single-AZ + 20 GB gp3; 7-day backups (free up to DB size) | ~$23–26 |
| RDS manual snapshot | `srca-db-pre-012-202612011204` (20 GB), delete after INTEX | ~$0–2 |
| Secrets Manager | 2 secrets | ~$0.80 |
| Route 53 | 1 hosted zone | ~$0.50 |
| CloudWatch Logs | 7 EB log groups, 7-day retention | ~$0–1 |
| S3 | EB bucket (Sydney) + unused EB bucket (us-east-1) + CloudFormation templates bucket | < $0.10 |
| Data transfer out | low traffic; first 100 GB/mo free | ~$0 |
| **NAT Gateway** | **none (by design)** | **$0**: one would be ~$40+/mo, the biggest single line. We avoid it with public-subnet web servers whose SG admits only the ALB |
| **Total** | | **≈ $65–75** |

During an Immutable deploy, a second instance (+1 public IPv4) runs for about 10–15 minutes. That costs cents.

### Tradeoffs we chose (state these in the PDF)

| Choice | Saves | Cost of the choice | Upgrade later |
|---|---:|---|---|
| ASG Min 1 (one instance) | ~$13/mo | An instance or AZ failure = a few minutes down until Auto Scaling replaces it; deploys are a short outage | Min 2: ~+$13/mo (EC2 + IPv4) |
| RDS Single-AZ | ~$23/mo | An AZ failure = restore from backup (minutes to an hour; up to ~5 min of data loss with point-in-time restore) | Multi-AZ: RDS ~$46+/mo |
| No NAT Gateway | ~$40+/mo | Web servers need public IPs (inbound still ALB-only) | NAT + private app subnets |
| 7-day log retention | ~$1–3/mo | Older logs are gone | Raise retention |

### Low-risk savings (keep doing these)
- Keep **Min 1** t3.micro, **Single-AZ** db.t4g.micro, **7-day** logs, **no NAT**, no CloudFront, Bedrock off.
- After INTEX grading, delete: old EB application versions (keep the current version and the recovery version), the pre-012 manual snapshot, the temporary runner and its role (the runbook's cleanup), and the unused `elasticbeanstalk-us-east-1-*` bucket. Commands are in C-3.
- Later, not today: Graviton `t4g.micro` for EB is ~20% cheaper, but bcrypt's native module gets rebuilt, so it needs its own test.

### Cost writes: each is a **separate approval** (Parker), exact commands

**C-1 · Retune the existing budget (do today).**
- `aws-course-cost-budget` ($100/mo) already exists.
- Parker's ~$15 idea would fire at once at list price.
- **Proposal:** limit **$80**, a **forecast > 80%** alert, and an **actual > 19% (~$15)** early heads-up.
- **First check whether the budget counts credits.** If credits are subtracted, actual spend stays $0 and no alert ever fires. Set `CostTypes.IncludeCredit=false` so it tracks list spend.
- The Budgets API is global. Use Parker's email; never commit it.
```bash
aws budgets describe-budget --account-id <ACCOUNT_ID> --budget-name aws-course-cost-budget   # note CostTypes + current limit (rollback copy)
aws budgets update-budget --account-id <ACCOUNT_ID> --new-budget '{"BudgetName":"aws-course-cost-budget","BudgetLimit":{"Amount":"80","Unit":"USD"},"TimeUnit":"MONTHLY","BudgetType":"COST","CostTypes":{"IncludeCredit":false,"IncludeRefund":false}}'
aws budgets create-notification --account-id <ACCOUNT_ID> --budget-name aws-course-cost-budget \
  --notification NotificationType=FORECASTED,ComparisonOperator=GREATER_THAN,Threshold=80,ThresholdType=PERCENTAGE \
  --subscribers SubscriptionType=EMAIL,Address=<PARKER_EMAIL>
aws budgets create-notification --account-id <ACCOUNT_ID> --budget-name aws-course-cost-budget \
  --notification NotificationType=ACTUAL,ComparisonOperator=GREATER_THAN,Threshold=19,ThresholdType=PERCENTAGE \
  --subscribers SubscriptionType=EMAIL,Address=<PARKER_EMAIL>
```
- `update-budget` replaces the whole definition, so copy any other fields from the `describe-budget` output into `--new-budget`.
- Undo: `update-budget` with the saved definition, plus `delete-notification` for the two new alerts.
- Pricing: <https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/>.

**C-2 · EB application-version lifecycle (optional, today or after INTEX).**
- Keeps the newest 5 versions and deletes older bundles from S3.
- The A1 label and the recovery version are both new, so they stay.
```bash
aws elasticbeanstalk update-application-resource-lifecycle --application-name srca \
  --resource-lifecycle-config '{"ServiceRole":"arn:aws:iam::<ACCOUNT_ID>:role/aws-elasticbeanstalk-service-role","VersionLifecycleConfig":{"MaxCountRule":{"Enabled":true,"MaxCount":5,"DeleteSourceFromS3":true}}}'
```
- Undo: the same command with `"Enabled":false`.

**C-3 · After INTEX grading (not before Fri Dec 4), cleanup deletes.**
```bash
# list first, then delete only what is clearly old (never the running label or the recovery version)
aws elasticbeanstalk describe-application-versions --application-name srca --query 'ApplicationVersions[].VersionLabel'
aws elasticbeanstalk delete-application-version --application-name srca --version-label <old label> --delete-source-bundle
# temporary manual RDS snapshot taken by the runbook
aws rds describe-db-snapshots --db-instance-identifier srca-db --snapshot-type manual --query 'DBSnapshots[].DBSnapshotIdentifier'
aws rds delete-db-snapshot --db-snapshot-identifier srca-db-pre-012-202612011204
# unused Oct EB bucket in us-east-1: confirm it is empty of anything needed, then remove
aws s3 ls s3://elasticbeanstalk-us-east-1-<ACCOUNT_ID>/ --recursive --summarize | tail -3
aws s3 rb s3://elasticbeanstalk-us-east-1-<ACCOUNT_ID> --force   # only after the listing is reviewed
# runner should already be terminated by the runbook: confirm nothing is left
aws ec2 describe-instances --filters Name=tag:srca-temp,Values=bootstrap-012 Name=instance-state-name,Values=pending,running,stopping,stopped --query 'Reservations[].Instances[].InstanceId'
aws iam list-instance-profiles-for-role --role-name srca-temp-bootstrap-012   # if it still exists, remove it per the runbook's cleanup step
```
- Undo: none. Deletes are permanent, so list before every delete.

Pricing pages:
- [EC2](https://aws.amazon.com/ec2/pricing/on-demand/)
- [ELB](https://aws.amazon.com/elasticloadbalancing/pricing/)
- [RDS PostgreSQL](https://aws.amazon.com/rds/postgresql/pricing/)
- [VPC (NAT + public IPv4)](https://aws.amazon.com/vpc/pricing/)
- [Route 53](https://aws.amazon.com/route53/pricing/)
- [Secrets Manager](https://aws.amazon.com/secrets-manager/pricing/)
- [CloudWatch](https://aws.amazon.com/cloudwatch/pricing/)
- [S3](https://aws.amazon.com/s3/pricing/)
