# IS 404 + adaptive site: plan for today (Tue Dec 1, 2026)

Grade bucket: **IS 404** (`404-01`–`404-31`) first, then **IS 403** (CSP, adaptive site).
Written ~12:10 PM MT; updated 21:55 MT (A1–A3 + A6 DONE; PRs #18, #19, #21, #24, #26, #31–#33, #40, #47–#50, #53, #60–#61, #63, #90 merged). This doc changes nothing in AWS.

**Priority (Parker, Dec 1):** AWS / IS 404 first, adaptive site second.

**Sources:**
- Live read-only evidence from 11:42 AM, in `~/.srca-work/is404-evidence/` (cited as `ev:<file>`).
- `~/.srca-work/status/prod-verify-aws-report.md` and `prod-verify-report.md`.
- The ops runbook `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` + its driver `docs/is404/bootstrap-012.sh` (**PR #18**, branch `ops/bootstrap-012-deploy-main`).

**AWS profile `srca` is signed in, but READ-ONLY until Parker approves a write.** Every write in §3(b) needs his explicit OK.
- `~/.srca-work/status/aws-review-report.md` (read-only Sol review of all AWS code/config, `AWS-01`–`AWS-14`): mapped in §5.
- `~/.srca-work/status/aws-cost.md` (real resource counts + Cost Explorer, 12:25 PM): used in §6.

## 1. TL;DR
- **The live site meets almost every graded AWS item.** EB `srca-prod` is Ready/Green on **`srca-6fc6643-20261201163725`** (deployed 16:47 MT via Immutable, 13/14 smoke — only miss is ALB `:443`, EC2 currently in `ap-southeast-2a`; see `docs/is404/evidence/prod-verify-2026-12-01-1635.md`). The ALB is in 2 AZs with 443 + 80→301. RDS is private and encrypted with 7-day backups. VPC is 10.20.0.0/16 (`srca-network` canonicalized in PR #21; drift re-check pending after 14:40 MT DbSg update). The IAM role can read **only** `srca/app`.
- **A1 deploy DONE (13:45 MT):** migration `012_migration_status_fn.sql` bootstrapped from temporary EC2 runner (cleaned up), recovery version `srca-82bc9d3-recovery-202612011330` registered, `srca-30efa09-20261201120737` deployed via `DeploymentPolicy=Immutable` (`policy-honored:y`, smoke 12/12, policy reverted to `AllAtOnce`). PR #18 (runbook + driver) merged. `srca-prod` now runs master-free preflight hooks (`schema up to date (12 migrations)`), closing R1/AWS-01.
- **AWS order:** A1 runbook (**DONE 13:45 MT**) → A2 `update-environment` (**DONE 13:54–13:57 MT**: `DB_SECRET_ARN` removed, `HealthCheckPath=/health`) → A3 detach 2 unneeded managed policies (**DONE 13:58 MT**) → A4 PDF evidence (CloudShell, saved config, screenshots — pending Parker console captures) → A5b demo/MFA lockdown (Thu Dec 3 AM). (A0–A6 = AWS steps; AD1–AD3 = adaptive code slices.)
- **Code order:** IS 404 docs & diagrams (**DONE**: C1 #21, diagrams #26, evidence #31, PDF #32/#33/#61/#63, handoff #53/#60), hardening (**DONE**: S2 redirects #40, S1 CSP #47, AWS-09 migrate safety #48), adaptive (**AD1 DONE**: #19 + bracket-key fix #49; AD2 `enhance.js` and AD3 page-weight next).
- **CloudFront: skip.** **Cost: ≈ $65–75/month at list price, currently $0 out of pocket (course credits); existing $100 budget (`aws-course-cost-budget`)**. No NAT Gateway. Savings and budget/cleanup approvals (C-1…C-3) are in §6.

## 2. Rubric table

**done** = verified live today · **verify** = claimed but not checked · **build** = work still to do · **PDF-evidence** = true, but the capture or embed is still needed.

| # | Item (IDs) | Status | Evidence | Gap | Owner |
|---|---|---|---|---|---|
| 1 | Deployed on EB (`404-07`) | done | `docs/is404/evidence/prod-verify-2026-12-01-1635.md`: Ready/Green/Ok, AL2023 6.12.4 Node 22, **`srca-6fc6643-20261201163725`** deployed 16:47 MT via Immutable (13/14 smoke; EC2 in `2a`) | None (A1 + A6 DONE) | — |
| 2 | Least privilege everywhere (`404-02`) | done (S3 Thu) | `ev:eb-instance-role.txt` + `post-deploy-hardening.txt` + `prod-verify-2026-12-01-1635.md`: only `AWSElasticBeanstalkWebTier` + inline `srca-read-secrets` (`srca/app-*`), master **implicitDeny**, `DB_SECRET_ARN` removed (A2/S1), WorkerTier + MulticontainerDocker detached (A3/S2), IMDSv2, no SSH key, DbSg 5432 from the EB instance SG only (changed 14:40 MT; see `prod-verify-2026-12-01-1635.md`) | Demo/MFA lockdown scheduled Thu Dec 3 AM (A5b) | Parker (Thu) |
| 3 | VPC CIDR not 10.10.0.0/16 (`404-05`) | done | `ev:vpc-subnets.txt`: 10.20.0.0/16, not default | CloudShell capture (row 11) | — |
| 4 | Load balanced, multi-AZ (`404-08`) | done | `ev:lb-listeners.txt`: ALB in 2a + 2b; `ev:eb-environment.txt`: ASG 2a + 2b, Min 1 / Max 2 | 1 active instance; `.ebextensions` alignment (#30) held for Thu lockdown (reverted in #86) | — |
| 5 | Custom domain (`404-09`, `404-16`) | done | `https://srca.life` 200; ACM srca.life + www; www→apex canonical 301 merged (PR #40) | None | — |
| 6 | HTTPS + HTTP→HTTPS (`404-10`, `404-11`) | done | `ev:lb-listeners.txt`: 443 TLS13-1-2-2021-06 + ACM; 80 → HTTPS 301 | Location shows `:443` from ALB rule (R8, cosmetic) | — |
| 7 | Merged PR feature→main (`404-15`, `404-21`) | done | PR #1, merge `67c656c` (plus IS 404 PRs #18, #21, #24, #26, #31–#33, #40, #47–#48, #53, #60–#61, #63) | None (handoff refreshed in PR #53) | — |
| 8 | PostgreSQL on RDS (`404-12`) | done | `ev:rds-srca-db.txt`: PG 16.13 db.t4g.micro, private, encrypted, 7-day backups, deletion protection; app log "connected to srca as srca_app" | Single-AZ (Multi-AZ capable) | — |
| 9 | DB creds as EB env properties, values from Secrets Manager (`404-13`, `404-14`) | done | `docs/is404/evidence/post-deploy-hardening.txt`: `APP_SECRET_ARN` → `srca/app` only (`DB_SECRET_ARN` removed in A2/S1); no password-like property names; app boots "configured from secrets" | None (see note) | — |
| 10 | Extra credit: CloudFormation VPC (`404-31`) | done | `app/infra/cloudformation/srca-vpc.yaml` (canonicalized in PR #21; body byte-identical to original `srca-network`; 12:08 MT baseline drift `IN_SYNC` 13/13) | Drift re-check pending (DbSg source changed 14:40 MT); paste YAML appendix into PDF | — |
| 11 | PDF: URL + saved config + CloudShell subnets/VPC + RDS screenshot + PR URL (`404-16`–`404-21`) | PDF-evidence | Facts are in `docs/is404/evidence/`. The rubric wants the **exact CloudShell commands' output** | Run in CloudShell (A4), save the config, take the RDS screenshot | Parker (A4) |
| 12 | PDF: trust summary + security/reliability/scalability bullets (`404-22`–`404-25`) | done | `docs/is404/IS404_PDF.md` §2 (PRs #32, #33, #61, #63) | None | — |
| 13 | PDF: labeled diagram + traffic flow (`404-26`, `404-27`) | done | `docs/is404/diagrams/architecture.png` + `data-flow.png` updated to live labels in PR #26 (plus overview diagram PR #60 and EC2 AZ caveat PR #63) | None | — |
| 14 | PDF: health check + troubleshooting (`404-28`) | done | `docs/is404/IS404_PDF.md` §4; live target group checks `/health` (200) since A2/S1 (13:54–13:57 MT); preflight-fail + rollback documented | None | — |
| 15 | PDF: DB roles & grants (`404-29`) | done | `docs/is404/IS404_PDF.md` §5 (covers `001`–`015` grants from `bootstrap.js` `applyGrants`) | None | — |
| 16 | PDF: monthly cost + assumptions (`404-30`) | done | `docs/is404/IS404_PDF.md` §6 (≈ $65–75/mo list, $0 net credits) | Optional Pricing Calculator link | — |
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
| **A1 = approval #1** bootstrap 012 → deploy `main` → smoke | **✅ DONE 13:45 MT** (PR #18 merged; log: `~/.srca-work/status/bootstrap-deploy-log.md`). Snapshot `srca-db-pre-012-202612011204` created; migration `012` applied from temporary EC2 runner (cleaned up); recovery version `srca-82bc9d3-recovery-202612011330` registered; `srca-30efa09-20261201120737` deployed via Immutable (`policy-honored:y`, smoke 12/12, 0 ALB 5xx, policy reverted to `AllAtOnce`) | Runbook: `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` + driver `docs/is404/bootstrap-012.sh` (**PR #18**, merged). All gates G0–G9 passed. | RDS schema (012 + re-applied grants; no password/seed change), app version `srca-30efa09-20261201120737` | Recovery version `srca-82bc9d3-recovery-202612011330` registered (`PROCESSED`, master-free hooks); `srca-30efa09-20261201120737` is the rollback target for A6. |
| **A2** one env update | **✅ DONE 13:54–13:57 MT** (`docs/is404/evidence/post-deploy-hardening.txt`, S1) | `DB_SECRET_ARN` removed and `HealthCheckPath=/health` (200) applied via `update-environment`; confighook passed (`schema up to date (12 migrations)`), EB Ready/Green, smoke PASS. | `HealthCheckPath=/health`, `DB_SECRET_ARN` removed | Set `HealthCheckPath` back to `/` only if needed; never re-add `DB_SECRET_ARN` |
| **A3** IAM cleanup | **✅ DONE 13:58 MT** (`docs/is404/evidence/post-deploy-hardening.txt`, S2) | Detached `AWSElasticBeanstalkWorkerTier` and `AWSElasticBeanstalkMulticontainerDocker` from `aws-elasticbeanstalk-ec2-role`; only `AWSElasticBeanstalkWebTier` + inline `srca-read-secrets` (`srca/app-*`) remain; CloudWatch logs verified shipping. | Role permissions shrunk to WebTier + `srca/app-*` | `attach-role-policy` with the same ARNs |
| **A4** PDF evidence | pending Parker captures | Lane (c) below: CloudShell commands, then `eb config save srca-prod --cfg srca-prod-final` (low-risk write) **after A2**, screenshots | A saved-config object | Delete the saved config |
| **A5** S3 media | only when a real clip exists | Dedicated bucket, public **read** on `media/*` only, SSE-S3, no app writes, never beneficiary photos (OAC needs CloudFront, which we skip).<br>**First** read the account setting: `aws s3control get-public-access-block --account-id <ACCOUNT_ID>`. If the account (or an org SCP) blocks public policies, **stop and use `app/public/media/`**. Never relax account-wide controls.<br>**Else:**<br>1. `aws s3api create-bucket --bucket srca-media-<suffix> --create-bucket-configuration LocationConstraint=ap-southeast-2`<br>2. `aws s3api put-public-access-block --bucket srca-media-<suffix> --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false`. Both policy flags must be off for a public policy to work; the ACL flags stay on.<br>3. `put-bucket-policy`: only `s3:GetObject` on `arn:aws:s3:::srca-media-<suffix>/media/*`.<br>**Verify:** anonymous `curl -sI` of a `media/` object = 200; a non-`media/` key and the bucket listing = 403.<br>Add a CSP `media-src` entry (R11). | New bucket | Delete the policy/bucket |
| **A5b** seed accounts | after A1 | The 5 seed logins (`admin@ editor@ viewer@ field@ reviewer@srca.life`) exist in prod (`ev:cloudwatch-errors-last-2h.txt`: bootstrap reset them). If `MFA_ENFORCED` is on (EB records the property name only; value not captured), whoever signs in first with the seed password enrolls MFA. Parker, via `/admin/users`: enroll MFA now on the accounts the demo needs and deactivate the rest. Confirm `SEED_PASSWORD` is long and random (changing it = edit the secret, then bootstrap out of band per README). | App data only | Re-enable the account in `/admin/users` |
| **A6** evening deploy | **✅ DONE 16:47 MT** (`docs/is404/evidence/prod-verify-2026-12-01-1635.md`) | Deployed `srca-6fc6643-20261201163725` via Immutable (13/14 smoke; only miss is ALB `:443`; EC2 in `ap-southeast-2a`). | App version `srca-6fc6643-20261201163725` | Redeploy `srca-30efa09-20261201120737` or recovery `srca-82bc9d3-recovery-202612011330` |
| — CloudFront | not today | §4 | — | — |

After A6: `aws logout --profile srca` (the evidence pass left it signed in).

### (a) Code slices: one concern each, ≤300 lines, `npm run check` PASS, one Sol review

**IS 404 docs (first, 12:15–3:30 PM):**

| Slice | Branch | What | Est. |
|---|---|---|---|
| **D1** | `docs/predeploy-bootstrap-wording` | Fix stale lines: `app/README.md:6` ("every deploy runs bootstrap"); `docs/AWS_STATUS_AND_NEXT_STEPS.md` row 7 + "min 2 instances"; handoff draft "not deployed" / "PR #1 open" / Max 1 | 20 m |
| **P2** | `docs/is404-roles-grants` | `app/scripts/dump-grants.js`. On the **test DB** after `db:bootstrap`, read `pg_roles`, `role_table_grants`, `role_usage_grants` and function grants → `docs/is404/ROLES_AND_GRANTS.md`, labeled **"expected grants (from bootstrap code, test DB)"**. It also uses `has_*_privilege` and `pg_default_acl` (default and `PUBLIC` grants). It never points at RDS. **Production inventory** (RDS master, `rds_*` memberships, effective grants) needs separately approved read-only, sanitized evidence, e.g. added to PR #18's read-only verify step. Until then the PDF marks it "expected, not live-verified" | 45 m |
| **N1** | `fix/eb-node-22-pin` | Set `"engines": {"node": "22.x"}` in `app/package.json`. This is a repo constraint: each AL2023 platform version ships one Node, so it may not silence the EB WARN (`ev:eb-events.txt`). After A6, check the real runtime (`web.stdout.log` / `node -v` in the platform notes) | 10 m |
| **C1** | `infra/c1-cfn-vpc-canonical` | **DONE (PR #21 merged):** `app/infra/cloudformation/srca-vpc.yaml` holds the canonical deployed `srca-network` template (drift `IN_SYNC`, 13/13 supported resources in sync, 0 drifted; `validate-template` + `cfn-lint` pass); proposed revision moved to `srca-vpc-next.yaml` (never `update-stack`) | done |
| **P1** | `docs/is404-pdf` | **DONE (PRs #32, #33, #61, #63 merged):** `docs/is404/IS404_PDF.md` covers `404-01`–`404-31` with live facts; console capture slots (`404-17`–`404-20`) ready for Parker's A4 captures | done |

**Hardening (3:30–5:00 PM):**

| Slice | Branch | What | Est. |
|---|---|---|---|
| **S1** | `fix/aws-12-csp` | **DONE (PR #47 merged):** removed unpkg + jsDelivr from `scriptSrc` (kept cdnjs Leaflet with SRI), inventoried inline styles, added `tests/csp.test.js` | done |
| **S2** | `fix/aws-11-redirects` | **DONE (PR #40 merged):** canonical HTTPS origin without `:443` and `www`→apex 301/308 from `APP_BASE_URL` (never client `Host`), `/health` exempt, tests | done |

**Adaptive site (after all IS 404 work, 5:00–8:00 PM):**

| Slice | Branch | What | Est. |
|---|---|---|---|
| **AD1** mode middleware | `feat/adaptive-a1-mode-middleware` | **DONE (PR #19 + bracket-key fix PR #49 merged):** `res.locals.siteMode` (`lite`/`full`/`auto`), `srca_mode` cookie, `Vary`, and unit tests | done |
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

Labels: **(new)** = found while writing this plan; **(ev)** = from the live evidence or the AWS verify report. `AWS-xx` IDs from `aws-review-report.md` are mapped below.

| ID | Sev | Risk | Fix | Owner |
|---|---|---|---|---|
| R1 | **CLOSED** (ev) | ~~Deployed `82bc9d3` hooks ran `db:bootstrap` with denied master secret.~~ **Closed 13:45 MT:** A1 bootstrapped 012 and deployed `srca-30efa09-20261201120737` (master-free preflight hooks, smoke 12/12) | Done (A1, PR #18 merged) | — |
| R2 | **CLOSED** (ev) | ~~`DB_SECRET_ARN` still an EB env property.~~ **Closed 13:57 MT (A2/S1):** `DB_SECRET_ARN` removed; only `APP_SECRET_ARN` remains (`srca/app-*` only, master `implicitDeny`) | Done (A2/S1) | — |
| R3 | **CLOSED** (ev) | ~~`AWSElasticBeanstalkWorkerTier` + `MulticontainerDocker` attached.~~ **Closed 13:58 MT (A3/S2):** both detached; only `AWSElasticBeanstalkWebTier` remains | Done (A3/S2) | — |
| R4 | **Mitigated** (ev) | ~~Live target group checked `/`.~~ **Updated 13:57 MT (A2/S1):** live target group now checks `/health` (200). ASG health-check type remains `EC2` (documented tradeoff in PDF §2) | Done (A2/S1; documented in PDF) | — |
| R5 | **CLOSED (`script-src`)** | ~~CSP allowed unpkg + jsDelivr in `script-src`.~~ **Closed (PR #47):** unused CDNs dropped from `script-src`, inline styles inventoried, `tests/csp.test.js` added (`style-src 'unsafe-inline'` deferred) | Done (PR #47) | — |
| R6 | **Mitigated** (ev) | ~~CloudFormation drift: live `srca-network` ≠ repo template.~~ PR #21 replaced `srca-vpc.yaml` with the canonical deployed template (12:08 MT baseline `IN_SYNC` 13/13; proposed revision in `srca-vpc-next.yaml`). **Caveat:** drift re-check pending after the 14:40 MT DbSg source change (`prod-verify-2026-12-01-1635.md`) | Done (PR #21; re-check pending) | — |
| R7 | **Mitigated** (new) | There is no code rollback to the plain `82bc9d3` label (or any pre-#13 version): its hook needs the master secret | **Mitigated (13:30–13:45 MT):** registered recovery version `srca-82bc9d3-recovery-202612011330` (`PROCESSED`, master-free hooks) + `srca-30efa09-20261201120737` now live as the rollback target for A6; P1 runbook documents this | P1 |
| R8 | L | HTTP redirect `Location: https://srca.life:443/` | It comes from the **ALB redirect action** (port 80 never reaches Node). Accept it as cosmetic; keep it, since it is the graded `404-11` evidence | — |
| R9 | **CLOSED** (ev) | ~~Ops runbook Sol round 1 = NO-GO.~~ **Closed:** round-1 + round-2 fixes landed in PR #18, Claude r2b verdict GO, A1 executed cleanly (13:45 MT), PR #18 merged | Done (PR #18 merged) | — |
| R10 | L (new) | `CloudFront-Viewer-Country` can be spoofed (no CloudFront; the ALB is public) | Use it only for the lite default | AD1 |
| R11 | L (new) | CSP has no `media-src`, so an S3 video is blocked | Add the bucket host with A5 | S1/AD2 |
| R12 | **CLOSED** (new) | ~~App HTTPS redirect echoed client `Host`.~~ **Closed (PR #40):** `canonicalRedirect` builds redirects from `APP_BASE_URL` without `:443` and 301/308s `www`→apex | Done (PR #40) | — |
| R13 | **CLOSED** (new) | ~~Docs and diagrams said Min 1 / Max 1; live is Max 2.~~ **Closed (PRs #26, #32, #63):** diagrams and PDF state live Min 1 / Max 2 | Done (PRs #26, #63) | — |
| R14 | L (new) | The saved config contains account-ID ARNs and the DB host. AGENTS bans account IDs in PR/chat; the rubric wants the full text | Parker decides: mask only the account ID, labeled `[redacted]`. Never a secret value | Parker |
| R15 | M | Single instance + AllAtOnce: every deploy or config change is a short outage | Do A1/A2/A6 today; none after 6 PM Thu; smoke after each | Parker |
| R16 | **M (ev, AWS-06)** | Demo seed data and 5 seed logins (incl. an admin) share the seed password; with `MFA_ENFORCED`, the first sign-in enrolls MFA. The web role can read `SEED_PASSWORD` because it lives in the `srca/app` JSON, which the runtime doesn't need | A5b (approval): enroll MFA on the needed accounts, deactivate the rest, strong `SEED_PASSWORD`. Slice: move `SEED_PASSWORD` to an operator-only secret; after grading, disable demo accounts and revoke sessions | Parker |
| R17 | L (ev) | EB used the platform default Node, not the `package.json` engines value | N1 pins `22.x`; ships in A6 (approval) | Agent N1 |
| R20 | M (ev) | Single-AZ RDS + one instance: an AZ or instance failure means downtime until replacement or restore | Documented tradeoff in the PDF (cost in §6); the subnet group and ASG are already 2-AZ capable | P1 |
| R18 | **CLOSED** (L) | ~~www and apex both serve 200 with no canonical; stale predeploy docs.~~ **Closed:** canonical redirects in PR #40; stale docs cleaned in PRs #50, #53 | Done (PRs #40, #50, #53) | — |
| R19 | M (carried, AWS-08) | `parker-intex-user` has AdministratorAccess, its password was shared in chat Nov 30, MFA unknown | Rotate the password + turn on MFA, and confirm it (console, not chat) | Parker |
| R21 | **CLOSED** (new, AWS-03) | ~~PR #18's driver wrote stamps before assertions.~~ **Closed:** per-phase post-assertion stamps added in PR #18 (`ae45ac9`, merged) | Done (PR #18 merged) | — |
| R22 | **CLOSED** (new, AWS-09) | ~~`db:status` could create the migration ledger on an empty DB; strict mode checked drift in file order.~~ **Closed (PR #48):** `db:status` is read-only and strict mode pre-validates all applied checksums before writes | Done (PR #48) | — |
| R23 | L (new, AWS-14) | `TRUST_PROXY=2` assumes exactly ALB → nginx; per-IP rate limits are per instance and reset on restart | Keep instance ingress ALB-only; document; revisit if the ASG runs 2+ | P1 |

**AWS review mapping** (`aws-review-report.md` → this plan):

| AWS ID | Sev | Plan item |
|---|---|---|
| AWS-01 | H | R1 → A1 |
| AWS-02 | H | R7 — satisfied (master-free recovery version `srca-82bc9d3-recovery-202612011330` registered 13:30 before the 13:45 deploy; never redeploy plain `82bc9d3`) |
| AWS-03 | M | R21 (PR #18) |
| AWS-04 | M | R4, R13 → A2 DONE (`/health`, matcher 200; live Max 2); PR #30 held/reverted (#86) for Thu lockdown |
| AWS-05 | M | R3 → A3 DONE (WorkerTier + MulticontainerDocker detached) |
| AWS-06 | M | R16 → A5b (demo/MFA lockdown held for Thu Dec 3 AM) |
| AWS-07 | M | R6 → C1 DONE (PR #21) |
| AWS-08 | M | D1/P1 DONE (PRs #31–#33, #50, #53, #60–#61, #63, #90); R19 (IAM check) on Parker |
| AWS-09 | M | R22 DONE (PR #48) |
| AWS-10 | M | Diagrams DONE (PR #26 + overview #60 + caveat #63); plan updated to post-A1–A3 live facts (this PR) |
| AWS-11 | L | R8, R12 → S2 DONE (PR #40) |
| AWS-12 | L | R5 → S1 DONE (PR #47) |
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
- **Proposal:** limit **$80**, a **forecast > 100%** ($80) overrun alert (so normal $65–75 steady state does not fire monthly), and an **actual > 19% (~$15)** early heads-up (expected around day 7 each month).
- **First check whether the budget counts credits.** If credits are subtracted, actual spend stays $0 and no alert ever fires. Set `CostTypes.IncludeCredit=false` so it tracks list spend.
- The Budgets API is global. Use Parker's email; never commit it.
```bash
aws budgets describe-budget --account-id <ACCOUNT_ID> --budget-name aws-course-cost-budget   # note CostTypes + current limit (rollback copy)
aws budgets update-budget --account-id <ACCOUNT_ID> --new-budget '{"BudgetName":"aws-course-cost-budget","BudgetLimit":{"Amount":"80","Unit":"USD"},"TimeUnit":"MONTHLY","BudgetType":"COST","CostTypes":{"IncludeCredit":false,"IncludeRefund":false}}'
aws budgets create-notification --account-id <ACCOUNT_ID> --budget-name aws-course-cost-budget \
  --notification NotificationType=FORECASTED,ComparisonOperator=GREATER_THAN,Threshold=100,ThresholdType=PERCENTAGE \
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
