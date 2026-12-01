# IS 404 + adaptive site: plan for today (Tue Dec 1, 2026)

Grade bucket: **IS 404** (`404-01`–`404-31`) + **IS 403** (adaptive site, CSP) · Written ~11:50 AM MT · Docs only: nothing in this file has been run against AWS.

## 1. TL;DR
- **Live site is healthy** (8/8 public checks passed at 11:29 AM), but it is commit `82bc9d3` and EB/RDS/IAM are **unverified**. Of 16 rubric rows: 4 done, 4 verify, 6 build, 2 PDF-evidence.
- **AWS order (each gate needs Parker's OK):** G1 login + read-only verify → G2 one-off "bootstrap bundle" deploy (applies migration 012) → G3 plain `main` deploy → G4 IAM down to `srca/app` only → G5 remove `DB_SECRET_ARN` (+ optional native EB env secret) → G6 capture evidence. Roughly 1:00–3:00 PM.
- **Code lane (agents, in parallel):** adaptive site A1–A3, CSP S1, canonical host S2, docs D1, CloudFormation reconcile C1, PDF source P1, roles/grants P2. Each is one small PR. They merge in batches, then get **one evening deploy (G8)**.
- **CloudFront: skip it for the apex today.** The risk is high and it earns no IS 404 points. Lite/full still works from browser signals plus the toggle. Media goes in S3 only once a real clip exists.
- **Cost estimate: ~$60–$120/month.** There is no NAT Gateway (that would be the biggest line, ~$43+). The new item both earlier drafts missed is **public IPv4 charges (~$11)**.

## 2. Rubric table

Status meanings: **done** = verified today or recorded from a live read-only check · **verify** = claimed or configured, not checked live today · **build** = work still to do · **PDF-evidence** = exists, but the capture or embed is still needed.

| # | Item (IDs) | Status | Evidence path / command | Gap | Owner |
|---|---|---|---|---|---|
| 1 | Deployed on EB (`404-07`) | verify | `/health` 200 (prod-verify report); `aws elasticbeanstalk describe-environments --environment-names srca-prod` | EB health/version not read; live is `82bc9d3`, main is 28 commits ahead | Parker (G1, G3) |
| 2 | Least privilege everywhere (`404-02`) | build | SGs in `app/infra/cloudformation/srca-vpc.yaml`; `srca_app` grants in `app/src/db/bootstrap.js` `applyGrants` | Instance role can still read the RDS master secret; SG rules not checked live | Parker (G4/G5) |
| 3 | VPC CIDR not in 10.10.0.0/16 (`404-05`) | done | `srca-network` = 10.20.0.0/16 (read-only check Nov 30, `docs/AWS_STATUS_AND_NEXT_STEPS.md`) | Paste `describe-vpcs` output (row 11) | Parker |
| 4 | Load balanced, multi-AZ (`404-08`) | verify | `.ebextensions/01_node.config` (LoadBalanced, ALB, Min 1/Max 1); `describe-configuration-settings` → `aws:ec2:vpc` Subnets/ELBSubnets | Live subnets/AZs of ALB + ASG unconfirmed | Parker (G1) |
| 5 | Custom domain (`404-09`, `404-16`) | done | `https://srca.life` 200, cert CN/SAN srca.life + www (prod-verify report) | www and apex both serve (S2) | — |
| 6 | HTTPS + HTTP→HTTPS (`404-10`, `404-11`) | done | `curl -sI http://srca.life` → 301; ACM cert valid to 2027-06-17 | Location has `:443` (cosmetic, see risk R6) | — |
| 7 | Merged PR feature→main (`404-15`, `404-21`) | done | PR #1, merge `67c656c` | Handoff draft still says "open" (D1/P1) | Parker |
| 8 | PostgreSQL on RDS (`404-12`) | verify | `/health` `db: up`; `DB_HOST` in `.ebextensions` is the RDS endpoint; `aws rds describe-db-instances --db-instance-identifier srca-db` | PubliclyAccessible, encryption, backups, SG not checked | Parker (G1) |
| 9 | DB creds as EB env props, values from Secrets Manager (`404-13`, `404-14`) | verify | `APP_SECRET_ARN` env property; `app/src/config/loadSecrets.js` reads it at boot | See note below; optional native env secret in G5 | Parker (G5) |
| 10 | Extra credit: CloudFormation VPC (`404-31`) | build | `app/infra/cloudformation/srca-vpc.yaml` | **Drift**: live names `srca-db-a/b`, `srca-network-AlbSg/AppSg/DbSg` ≠ repo names (C1) | Agent C1 after G1 |
| 11 | PDF: URL + saved config + CloudShell subnets/VPC + RDS screenshot + PR URL (`404-16`–`404-21`) | PDF-evidence | Slots in `docs/is404/IS404_HANDOFF_DRAFT.md` §8 → P1 | Nothing captured yet | Parker (lane c) |
| 12 | PDF: 2–4 sentence trust summary + security/reliability/scalability bullets (`404-22`–`404-25`) | build | Draft §1, §3 | Written as "target design"; needs a truth pass after G1–G5 | Agent P1 |
| 13 | PDF: labeled architecture diagram + traffic flow (`404-26`, `404-27`) | PDF-evidence | PR #14: `SRCA_architecture.png`, `SRCA_data_flow.png` (AZs, subnets, ALB, EC2, RDS, SGs drawn) | Labels say "pending"/`[CONFIRM]` (deploy, 443, DNS, instance type, RDS AZ). Refresh after G1 | Liam / PR #14 |
| 14 | PDF: health check + troubleshooting (`404-28`) | build | Draft §5 | Add the preflight-fails/bootstrap path, `/var/log/eb-hooks.log`, rollback rule (R7) | Agent P1 |
| 15 | PDF: DB roles & grants (`404-29`) | build | `bootstrap.js` `applyGrants`, `001_rbac.sql`, `012_migration_status_fn.sql` | Generate from a real DB (P2), not by hand | Agent P2 |
| 16 | PDF: monthly cost range + assumptions (`404-30`, `404-01`) | build | §6 below | Plug in the instance type from G1 and check in the Pricing Calculator | Parker / P1 |

**Row 9: does the app match the rubric wording?** Partly.
- **Today:** EB holds `APP_SECRET_ARN` (an ARN, no value). The app reads the secret with the instance role at boot (`loadSecrets.js`). The saved config shows an env property that *references* Secrets Manager. That matches R4's evidence line ("environment properties referencing Secrets Manager"). It is not EB *injecting* the value.
- **Smallest literal fix (config only, 0 code):** EB "environment secrets" can set an env var from a secret. They also accept a single JSON key, using the form `<secret ARN>:<key>`. Add `DB_APP_PASSWORD` → `<srca/app ARN>:DB_APP_PASSWORD` in namespace `aws:elasticbeanstalk:application:environmentsecrets`. The loader already falls back to `env.DB_APP_PASSWORD` (`loadSecrets.js:123`), and it is the same value from the same secret.
- **Conditions:**
  - The platform version must be released on or after **2026-01-13** for the JSON-key form (environment secrets in general need 2025-03-26 or later). G1 checks this.
  - Values are fetched only at instance bootstrap. A rotation needs `RestartAppServer`/`UpdateEnvironment`.
  - IAM `secretsmanager:GetSecretValue` on the secret is already in the G4 policy.
  - The docs don't say whether the saved config shows the ARN or the value, so **check the saved config shows the ARN only before putting it in the PDF**.
  - Sources: <https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/AWSHowTo.secrets.env-vars.html> · <https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/AWSHowTo.secrets.IAM-permissions.html> · <https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/command-options-general.html>.
- Set it by CLI in G5, not in `.ebextensions`, so no account-ID ARN gets committed.

## 3. Timeline: today → tonight

### (a) Code slices (agents; one concern each, ≤300 lines, `npm run check` PASS, one Sol review)

| Slice | Branch | What | Est. | Start |
|---|---|---|---|---|
| **A1** adaptive mode | `feat/adaptive-mode-middleware` | `app/src/middleware/siteMode.js`, mounted after static and before routers. Sets `res.locals.siteMode` (`lite`/`full`/`auto`) in this order: `/field*` → lite; `?lite=1`/`?full=1` → set cookie `srca_mode` (1 yr, HttpOnly, SameSite=Lax, Secure in prod); then cookie; `CloudFront-Viewer-Country: SB` → lite; `Save-Data: on` → lite; else `auto`. Adds `Vary: Save-Data, CloudFront-Viewer-Country, Cookie`. `<html data-site-mode>` in `public-top.ejs`. Unit tests with fake req/res (no DB). The country header is a hint for the default only, never a security input (R11). | 1 h | 12:45 |
| **A2** `enhance.js` + toggle | `feat/adaptive-enhance-js` (stacked on A1) | `app/public/js/enhance.js` (~3 KB, no deps). If mode is `full`, or `auto` with good signals (`navigator.connection` not saveData/2g/3g, downlink ≥ 2, no `prefers-reduced-motion`, `deviceMemory` ≥ 2), swap `data-full-src` → `src` after `load`. Footer "Lite / Full" links (`?lite=1`/`?full=1`) in `public-bottom.ejs`. Loaded as `'self'` so the CSP needs no change. | 1 h | 2:00 |
| **A3** page-weight budget | `feat/page-weight-budget` (after A1) | `app/tests/page-weight.test.js`: first-load bytes (HTML + same-origin CSS/JS/img it references) per public page < **1 MB**, `/field/` < **300 KB**. CDN assets (Leaflet, fonts) are counted at their declared sizes. Also `node scripts/page-weight.js` with `BASE_URL=https://srca.life` for a read-only prod check after G8. | 45 m | 2:00 |
| **S1** CSP tighten | `fix/csp-drop-wide-cdns` | Remove `unpkg.com` + `cdn.jsdelivr.net` from `scriptSrc`/`styleSrc` (no view uses them; Leaflet is cdnjs with SRI). Move the 4 `style=""` attributes to classes, nonce the 1 `<style>` block, then drop `'unsafe-inline'`. Fallback if something breaks: `style-src-attr 'unsafe-inline'` only. Test: header assertions. | 1 h | 12:45 |
| **S2** canonical host | `fix/canonical-apex-redirect` | 301 `www.srca.life` → `https://srca.life` + path. Build every app redirect from the `APP_BASE_URL` host (no port, no client `Host` echo, R12). `/health` exempt. `<link rel="canonical">`. Tests. The `:443` comes from the ALB redirect action, not the app (R6). | 45 m | 12:45 |
| **D1** docs fixes | `docs/predeploy-bootstrap-wording` | `app/README.md:6` ("every deploy runs bootstrap"), `docs/AWS_STATUS_AND_NEXT_STEPS.md` row 7, handoff draft "not deployed"/"PR #1 open" lines. | 20 m | 12:45 |
| **C1** CFN reconcile | `fix/cfn-template-matches-live` | Make `srca-vpc.yaml` match `aws cloudformation get-template --stack-name srca-network` (saved by Parker in G1). Run `aws cloudformation validate-template` (read-only, Parker's session). | 30 m | after G1 |
| **P1** PDF source | `docs/is404-pdf-source` | `docs/is404/IS404_PDF.md`: every `404-16`–`404-30` item in rubric order, with `[PASTE …]`/`[SCREENSHOT …]` slots, trust summary, S/R/S bullets, region/AZ, traffic flow, runbook, cost (§6). `docs/is404/build-pdf.sh`: `npx --no-save marked` → HTML → headless Chrome `--print-to-pdf` (no saved deps). | 1.5 h | 2:00 |
| **P2** roles & grants | `docs/is404-roles-grants` | `app/scripts/dump-grants.js`: after `db:bootstrap` on the **test DB**, query `pg_roles`, `information_schema.role_table_grants`, `role_usage_grants` and function grants → `docs/is404/ROLES_AND_GRANTS.md` (master, `rds_*` memberships, `srca_app`, `PUBLIC`, `srca_ops`). It never points at RDS. | 45 m | 12:45 |

Merge batches (pre-approved once ready): **IS404-plan** (this PR), then **adaptive** (A1→A2→A3), **hardening** (S1, S2), **IS404-docs** (D1, C1, P1, P2). Target: all merged by ~6:30 PM. Then **G8**.

### (b) AWS steps: each needs Parker's explicit OK + his login

All commands use `--region ap-southeast-2` / profile `srca`. Never print secret values. Env commands print **names only**.

**G1 · Login + read-only verify (Parker, ~20 min, 1:00 PM).** Changes nothing.
```bash
aws login --profile srca
export AWS_PROFILE=srca AWS_REGION=ap-southeast-2
aws elasticbeanstalk describe-environments --environment-names srca-prod \
  --query 'Environments[0].{Status:Status,Health:Health,Version:VersionLabel,Platform:PlatformArn}'
aws elasticbeanstalk describe-environment-health --environment-name srca-prod --attribute-names All
aws elasticbeanstalk describe-events --environment-name srca-prod --max-items 20
# env var NAMES only
aws elasticbeanstalk describe-configuration-settings --application-name srca --environment-name srca-prod \
  --query "ConfigurationSettings[0].OptionSettings[?Namespace=='aws:elasticbeanstalk:application:environment'].OptionName"
aws elasticbeanstalk describe-configuration-settings --application-name srca --environment-name srca-prod \
  --query "ConfigurationSettings[0].OptionSettings[?contains(['InstanceType','MinSize','MaxSize','Subnets','ELBSubnets','SecurityGroups','IamInstanceProfile'], OptionName)].[Namespace,OptionName,Value]" --output table
aws elasticbeanstalk describe-environment-resources --environment-name srca-prod \
  --query 'EnvironmentResources.LoadBalancers[0].Name'          # then:
aws elbv2 describe-listeners --load-balancer-arn <that ARN> --query 'Listeners[].{Port:Port,Proto:Protocol,Action:DefaultActions[0].Type}'
aws rds describe-db-instances --db-instance-identifier srca-db --query 'DBInstances[0].{Class:DBInstanceClass,Engine:Engine,Ver:EngineVersion,Status:DBInstanceStatus,Public:PubliclyAccessible,Encrypted:StorageEncrypted,MultiAZ:MultiAZ,AZ:AvailabilityZone,Backups:BackupRetentionPeriod,GB:AllocatedStorage,Type:StorageType,Subnets:DBSubnetGroup.DBSubnetGroupName,SGs:VpcSecurityGroups[].VpcSecurityGroupId}'
aws cloudformation describe-stacks --stack-name srca-network --query 'Stacks[0].Outputs'
aws ec2 describe-security-groups --filters Name=vpc-id,Values=<VpcId> --query 'SecurityGroups[].{Name:GroupName,In:IpPermissions}'
aws iam list-attached-role-policies --role-name aws-elasticbeanstalk-ec2-role
aws iam list-role-policies --role-name aws-elasticbeanstalk-ec2-role     # then get-role-policy for each; save to a local file (rollback copy)
aws iam simulate-principal-policy --policy-source-arn <role ARN> --action-names secretsmanager:GetSecretValue \
  --resource-arns <srca/app ARN> <RDS master secret ARN> --query 'EvaluationResults[].{R:EvalResourceName,D:EvalDecision}'
aws cloudformation get-template --stack-name srca-network --query TemplateBody --output text > ~/.srca-work/live-srca-network.yaml   # for C1
```
**Gate check before G2:**
- `DB_SECRET_ARN` and `APP_SECRET_ARN` are both present (names).
- Simulate shows **allowed** for both secrets (this is what G2 relies on).
- Listeners show 80 = redirect and 443 = forward.
- RDS has `Public: false`.

Same session, the **PDF CloudShell outputs (`404-18`, `404-19`)**. Run them in **CloudShell** (the rubric says CloudShell) and keep the output unedited:
```bash
VPC_ID="<VpcId from the stack outputs>"
aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" \
  --query "Subnets[*].{Name:Tags[?Key=='Name']|[0].Value,SubnetId:SubnetId,AZ:AvailabilityZone,CIDR:CidrBlock,State:State}" --output table
aws ec2 describe-vpcs --vpc-ids "$VPC_ID" \
  --query 'Vpcs[0].{VpcId:VpcId,IsDefault:IsDefault,PrimaryIPv4:CidrBlock,AssociatedIPv4CIDRs:CidrBlockAssociationSet[?CidrBlockState.State==`associated`].CidrBlock}' --output json
```

**G2 · Run `db:bootstrap` once, as a one-off "bootstrap bundle" deploy (~15 min, 1:30 PM).** Fixes risk R1.
- **Runner choice: EB itself.** The instance already has `web-sg` (the only SG RDS accepts), Node 22, `node_modules` installed before predeploy, and a role that can still read the master secret.
- **Why not a CloudShell VPC environment:** it gets no public IP. With no NAT and no Secrets Manager endpoint, it can't reach Secrets Manager or npm. Confirm in <https://docs.aws.amazon.com/cloudshell/latest/userguide/creating-vpc-environment.html> if you prefer it.
- **Fallback runner:** a one-off EC2 (README's path), as sketched below.
  - t3.micro AL2023 in `srca-public-a` with `web-sg` and the EB instance profile.
  - User data: install Node 22, copy the EB app-version zip from the EB S3 bucket, `npm ci --omit=dev`, `npm run db:bootstrap`, log to the console, `shutdown -h now`.
  - Shutdown behavior = terminate.
  - Read the result with `aws ec2 get-console-output`.

Steps for the bootstrap bundle:
1. Start from a clean `origin/main` checkout. It must contain `.elasticbeanstalk/config.yml`, so use the folder `82bc9d3` was deployed from, or run `eb init` there.
2. Add a **not-committed** hook `app/.platform/hooks/predeploy/00_bootstrap_once.sh`:
   - Copy `01_db_preflight.sh`.
   - Replace everything after `eval "$EXPORTS"` with:
   ```bash
   [ -n "${DB_SECRET_ARN:-}" ] || { echo "[bootstrap-once] no DB_SECRET_ARN: skipping"; exit 0; }
   for name in DB_HOST APP_SECRET_ARN; do [ -n "${!name:-}" ] || fail "$name is not set"; done
   echo "[bootstrap-once] running db:bootstrap as the RDS master ..."
   npm run db:bootstrap --silent
   echo "[bootstrap-once] done."
   ```
   - Then `chmod +x`.
   - Hooks run in name order, so `00_` (applies migration 012, grants `applied_migrations()`) runs before `01_db_preflight.sh` (now passes).
   - The uncommitted file still ships: `app/.ebignore` makes `eb deploy` zip the folder (not `git HEAD`), and it doesn't exclude `.platform/`.
3. `cd app && eb deploy srca-prod --label srca-$(git rev-parse --short HEAD)-bootstrap-$(date +%Y%m%d%H%M%S)`
4. Check: `curl -s https://srca.life/health` → `db: up`. Then `eb logs` → `/var/log/eb-hooks.log` shows `[bootstrap-once] done` and `preflight passed`.

- **What it changes:** the DB schema (migration 012 plus re-applied grants; nothing dropped). App code goes to `main`. Short outage: one instance.
- **Rollback:** a failed preflight leaves the old version serving. To undo the code, run `aws elasticbeanstalk update-environment --environment-name srca-prod --version-label <82bc9d3 label>`. Migration 012 only adds a function, so it is safe to leave.

**G3 · Plain `main` deploy + smoke (~15 min, right after G2).**
1. Delete `00_bootstrap_once.sh` from the checkout.
2. Run `eb deploy srca-prod --label srca-$(git rev-parse --short HEAD)-$(date +%Y%m%d%H%M%S)`.
3. Run `cd app && BASE_URL=https://srca.life npm run smoke`. It is read-only: without `SMOKE_EMAIL` it doesn't even try to sign in.

This takes the one-off hook out of the running bundle, so an Auto Scaling instance replacement can never re-run it. It also proves a normal deploy passes the preflight.
**Rollback:** redeploy the G2 label.

**G4 · IAM: instance role → `srca/app` only (~10 min, ~2:10 PM).** Fixes R2.
1. Save the current policy (G1).
2. Write `srca-app-secret-read.json` locally. Never commit it with the account ID:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadSrcaAppSecretOnly",
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:ap-southeast-2:<ACCOUNT_ID>:secret:srca/app-??????"
    }
  ]
}
```
3. Apply it:
```bash
aws iam put-role-policy --role-name aws-elasticbeanstalk-ec2-role --policy-name srca-app-secret-read \
  --policy-document file://srca-app-secret-read.json
aws iam delete-role-policy --role-name aws-elasticbeanstalk-ec2-role --policy-name <old policy that lists the master secret>
#   (or detach-role-policy if it is a customer-managed policy)
aws iam simulate-principal-policy ... (same as G1)   # expect: srca/app allowed, master secret implicitDeny
```
- Add `kms:Decrypt` only if `srca/app` uses a customer-managed KMS key. It is not needed with the default `aws/secretsmanager` key.
- If G7 runs later, S3 permissions go in a separate statement.
- **Rollback:** `put-role-policy` with the saved old document.
- **Note:** after this, **no version older than #13 can deploy** (R7).

**G5 · EB env: remove `DB_SECRET_ARN` (+ optional native env secret) (~10 min).** It is one update, so there is one restart. The confighook runs the preflight as `srca_app`.
```bash
aws elasticbeanstalk update-environment --environment-name srca-prod \
  --options-to-remove Namespace=aws:elasticbeanstalk:application:environment,OptionName=DB_SECRET_ARN \
  --option-settings Namespace=aws:elasticbeanstalk:application:environmentsecrets,OptionName=DB_APP_PASSWORD,Value=<srca/app full ARN>:DB_APP_PASSWORD
```
- Drop the `--option-settings` line if G1 showed a platform older than 2026-01-13.
- Check: health returns to Ok, `/health` 200, smoke passes.
- **Rollback:** re-add `DB_SECRET_ARN` with `--option-settings`, and remove the env secret with `--options-to-remove`.

**G6 · Saved configuration (low-risk write, ~5 min).** Run this **after G5**, so the PDF shows the final state. Save the config, download it, and check it holds zero plaintext secrets:
```bash
cd app && eb config save srca-prod --cfg srca-prod-final
# writes .elasticbeanstalk/saved_configs/srca-prod-final.cfg.yml (gitignored)
```
Console alternative: EB → srca-prod → Actions → Save configuration.

**G7 · S3 media bucket (~20 min). Only once a real hero clip or large photos exist.** Until then the Ken Burns photo hero covers full mode.
- **Pick: a dedicated public-media bucket.** Public read on the `media/*` prefix only. No list, no writes from the app, SSE-S3, Object Ownership enforced.
- **Why:**
  - OAC needs CloudFront, which we skip (§4).
  - This content is public marketing media anyway.
  - Beneficiary or consent-gated photos **never** go here. They stay in the private photo path (presigned or DB).
```bash
aws s3api create-bucket --bucket srca-media-<suffix> --create-bucket-configuration LocationConstraint=ap-southeast-2
aws s3api put-public-access-block --bucket srca-media-<suffix> --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false
aws s3api put-bucket-policy --bucket srca-media-<suffix> --policy file://media-policy.json
#  {"Version":"2012-10-17","Statement":[{"Sid":"PublicReadMediaPrefix","Effect":"Allow","Principal":"*",
#    "Action":"s3:GetObject","Resource":"arn:aws:s3:::srca-media-<suffix>/media/*"}]}
aws s3 cp hero.mp4 s3://srca-media-<suffix>/media/hero.mp4 --content-type video/mp4 \
  --cache-control "public, max-age=31536000, immutable"
```
- The account-level Block Public Access may refuse the policy. Check first with `aws s3control get-public-access-block --account-id <id>`.
- The app needs a `media-src` CSP entry for the bucket host (R10). It is one line, in the A2 or S1 PR.
- **Fallback with zero AWS changes:** put the compressed clip in `app/public/media/` (nginx/Express, 7-day cache).
- **Rollback:** `delete-bucket-policy`, or empty the bucket and delete it.

**G8 · Evening deploy of merged slices (~8:00 PM).**
1. `eb deploy` as in G3.
2. Run smoke, then `BASE_URL=https://srca.life node scripts/page-weight.js`.
3. Check www→apex.
4. Re-run G6 if any env changed.
- **Rollback:** redeploy the G3 label.

**G9 · CloudFront: not recommended today** (§4).

After G8: `aws logout --profile srca`.

### (c) What Parker personally captures (his browser/console)
1. **RDS screenshot** (`404-20`): Aurora and RDS → Databases. Uncropped, with DB identifier, Status, Role, Engine and Region & AZ visible.
2. **CloudShell outputs** (`404-18`, `404-19`): the two commands in G1. Paste the text unedited, plus one screenshot showing the region.
3. **Saved config full text** (`404-17`): from G6. Decide the redaction policy (R13).
4. **EB environment page screenshot**: Health Ok, the version label, platform. Also the Configuration → Instance traffic and scaling page (LB type, AZs, Min/Max).
5. **ALB listeners screenshot**: 80 → redirect 301 and 443 → ACM cert.
6. **Merged PR URL** (`404-21`): open PR #1 while logged out, to prove it is public.
7. **`/health` JSON + padlock screenshot** for the runbook.
8. **Pricing Calculator** link for the §6 numbers (optional but strong).

## 4. CloudFront recommendation

| | CloudFront in front of the apex | No CloudFront (recommended today) |
|---|---|---|
| Work | New ACM cert in **us-east-1**. Distribution with ALB origin: all methods, `CachingDisabled`, origin request policy forwarding Host, all cookies, query strings and `CloudFront-Viewer-Country`. `/media/*` behavior to S3 + OAC. Route 53 apex alias moves from ALB to CloudFront. `TRUST_PROXY` 2 → 3. ALB SG limited to the CloudFront prefix list. | Nothing new. S3 media (G7) or `app/public`. Lite/full from `Save-Data`, `navigator.connection`, reduced-motion, and the toggle cookie. |
| Risks today | DNS cutover of the graded domain 2 days before grading. A wrong `TRUST_PROXY` makes every user share CloudFront IPs, so **rate limits and audit IPs break**. Session/CSRF cookies are mis-forwarded if a policy is wrong. The CloudFront prefix list costs ~55 SG rule slots (SG quota). The handoff diagram, traffic flow and runbook all change. Zero IS 404 rubric points. | No Solomon Islands country signal, so an SB visitor on good broadband gets `auto` → maybe full. The first load is lite for everyone anyway, so the 1 MB in-country rule still holds. |
| Time | 2–3 h + DNS/cert waits + retest | 0 |
| Cost (estimate) | ~$0–2/mo. The always-free tier covers 1 TB out + 10M requests/mo; ACM is free (<https://aws.amazon.com/cloudfront/pricing/>) | $0; S3 media is cents (<https://aws.amazon.com/s3/pricing/>) |

**Call: skip CloudFront for the apex.** If there is spare time Wednesday, a **media-only** distribution on `media.srca.life` (S3 + OAC, us-east-1 cert) is low risk: it never touches sessions or the graded ALB path. Even then it gives no country header to the app.

## 5. Risk register

| ID | Sev | Risk | Fix | Owner |
|---|---|---|---|---|
| R1 | **H** | The next deploy fails the preflight until `db:bootstrap` applies migration 012 (`applied_migrations()`) | G2 bootstrap bundle, then G3. Keep `DB_SECRET_ARN` until G3 succeeds | Parker |
| R2 | M | The instance role can read the RDS master secret (live `82bc9d3` hook needs it) | G4 policy (above) + G5 remove `DB_SECRET_ARN`; prove with `simulate-principal-policy` | Parker |
| R3 | L | CSP allows all of unpkg + jsDelivr; `style-src 'unsafe-inline'` | S1: drop both CDNs (unused); 4 `style=""` → classes, nonce the 1 `<style>`; drop `'unsafe-inline'` | Agent S1 |
| R4 | L | www and apex both serve 200, no canonical | S2: 301 www → apex + `rel=canonical` | Agent S2 |
| R5 | L | Stale docs say predeploy runs `db:bootstrap` | D1 | Agent D1 |
| R6 | L | HTTP redirect `Location: https://srca.life:443/` | Source is the **ALB redirect action** (it writes the port), not the app, since port 80 never reaches Node. Accept as cosmetic and RFC-valid; keep the ALB rule because it is graded `404-11` evidence. S2 keeps app redirects port-free | Agent S2 (docs note) |
| R7 | **M (new)** | After G4, rolling back to any pre-#13 version (e.g. `82bc9d3`) fails: its hook needs the master secret | Rollback target = G3 label only; say so in the runbook (P1) | Parker / P1 |
| R8 | **M (new)** | CFN template drift: repo names ≠ live `srca-network`, which threatens +1 EC and PDF consistency | C1 after G1 `get-template` | Agent C1 |
| R9 | **M (new)** | Handoff draft + diagrams understate or overstate (say "not deployed", "PR open", `[CONFIRM]`) | D1 + P1 truth pass; refresh PR #14 labels from G1 facts | P1 / Liam |
| R10 | **L (new)** | CSP has no `media-src`, so an S3 video is blocked by `default-src 'self'` | Add the bucket host to `media-src` with G7 | A2/S1 |
| R11 | **L (new)** | `CloudFront-Viewer-Country` is client-spoofable (no CloudFront, and the ALB is reachable directly) | Use it only to pick the lite default; never for access or logging decisions | A1 |
| R12 | **L (new)** | App HTTPS redirect echoes the client `Host` header (`app.js:56`). Not reachable today because the ALB redirects port 80 first | S2 builds redirects from the `APP_BASE_URL` host | S2 |
| R13 | **L (new)** | Saved config contains account-ID ARNs and the DB host. AGENTS bans account-ID ARNs in PR/chat; the rubric wants the "full text" | Parker decides: mask only the 12-digit account ID, labeled `[redacted]`, or keep. Never any secret value | Parker |
| R14 | **M (new)** | One instance (Min 1/Max 1): every deploy or restart (G2, G3, G5, G8) is a short outage | Do them this afternoon/evening, **none Thu after 6 PM**; smoke after each | Parker |
| R15 | **L (new)** | Cost drafts miss public IPv4 charges (~$11/mo) | Included in §6 | P1 |
| R16 | **M (carried)** | `parker-intex-user` has AdministratorAccess; its password was shared in chat Nov 30; MFA status unknown | Rotate the password + MFA on (console, Parker), check in G1 | Parker |

## 6. Monthly cost (draft estimate, ap-southeast-2, on-demand, 730 h)

**Range: ~$60–$120 / month** (estimate; confirm in <https://calculator.aws/> with G1's instance type).

| Item | Low | High | Assumption |
|---|---:|---:|---|
| EC2 (EB) | ~$10 (1× t3.micro) | ~$39 (2× t3.small if MaxSize raised) | Live type **unverified** (G1); `.ebextensions` sets Min 1/Max 1 |
| Application Load Balancer | ~$19 | ~$25 | ~$0.025/h + 0.1–1 LCU |
| RDS PostgreSQL `db.t4g.micro` Single-AZ | ~$18 | ~$21 | Class from `docs/AWS_STATUS_AND_NEXT_STEPS.md` (verify G1); Multi-AZ would roughly double it |
| RDS storage 20 GB gp3 + backups | ~$3 | ~$4 | 7-day backups ≤ DB size are free |
| **Public IPv4 addresses** | ~$11 (3) | ~$15 (4) | $0.005/h each: ALB ×2 AZ + EC2 public IP(s) |
| NAT Gateway | **$0** | **$0** | None in the template. One would be ~$43/mo + $/GB, **the biggest single line**. We avoid it with public-subnet web servers whose SG only admits the ALB |
| Route 53 | ~$0.50 | ~$1 | 1 hosted zone + queries (domain renewal is yearly, not here) |
| Secrets Manager | ~$0.80 | ~$1.20 | `srca/app` + the RDS-managed master secret, $0.40 each |
| CloudWatch Logs | ~$0.50 | ~$3 | 7-day retention |
| Data transfer out | $0 | ~$5 | First 100 GB/mo free, then ~$0.11/GB |
| S3 media | ~$0 | ~$1 | <1 GB, public `media/*` |
| CloudFront (if ever) | $0 | ~$2 | Always-free 1 TB/10M requests |
| **Total** | **~$63** | **~$117** | Bedrock off ($0); SES cents |

Assumptions:
- Prices are approximate Sydney list prices. Free-tier credits are ignored.
- Low traffic (≪100 GB out per month).

Pricing pages:
- [EC2](https://aws.amazon.com/ec2/pricing/on-demand/)
- [ELB](https://aws.amazon.com/elasticloadbalancing/pricing/)
- [RDS PostgreSQL](https://aws.amazon.com/rds/postgresql/pricing/)
- [VPC (NAT + public IPv4)](https://aws.amazon.com/vpc/pricing/)
- [Route 53](https://aws.amazon.com/route53/pricing/)
- [Secrets Manager](https://aws.amazon.com/secrets-manager/pricing/)
- [CloudWatch](https://aws.amazon.com/cloudwatch/pricing/)
- [S3](https://aws.amazon.com/s3/pricing/)
- [CloudFront](https://aws.amazon.com/cloudfront/pricing/)
