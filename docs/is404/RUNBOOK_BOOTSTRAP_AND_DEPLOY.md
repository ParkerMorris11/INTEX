# Runbook: one-time `db:bootstrap` (migration 012) + deploy `origin/main` to `srca-prod`

**TL;DR**
- Apply migration `012_migration_status_fn.sql` to RDS `srca-db` as the RDS master, from a **short-lived EC2 runner** (not the web instance). Then deploy the same bundle to EB `srca-prod`.
- Order matters. Since PR #13, the predeploy hook checks the schema as `srca_app` and **fails the deploy if 012 is missing**. So it's snapshot → bootstrap → verify → clean up the runner → deploy → smoke.
- Approved AWS writes (Parker, Dec 1, 11:46 MT): the temporary runner (instance, role and instance profile), one RDS manual snapshot, and `update-environment --version-label`. **Nothing else**: no SG, IAM-on-EB-role, env-property, S3-policy or CloudFormation changes.

Rubric: IS 404 · `404-28` (ops runbook), `404-02` (least privilege), `404-12`/`404-13` (RDS + Secrets Manager), `404-07` (EB deploy).

---

## 0. Facts this runbook depends on (checked read-only, Dec 1, 11:42–12:05 MT)

| Item | Value |
|---|---|
| Profile / region | `srca` / `ap-southeast-2` (IAM user has AdministratorAccess) |
| EB app / env | `srca` / `srca-prod`, AL2023 Node 22, **DeploymentPolicy `AllAtOnce`**, 1 instance (ASG 1–2), command timeout 600 s |
| Live version | `srca-82bc9d3-20261201094639`. Its predeploy **and** confighook run bootstrap with the master secret, which the instance role has been **denied since 10:31 MT** |
| RDS | `srca-db` PG 16.13, private, DeletionProtection on. Master creds are an RDS-managed secret (KMS `alias/aws/secretsmanager`, so no `kms:` permission is needed) |
| VPC | `srca-vpc` 10.20.0.0/16. Public `srca-public-a/b` (IGW). Private `srca-db-a/b` (local route only). **No NAT, no VPC endpoints** |
| SGs | `AppSg` sg-0c927f707bf655a39: in tcp 80 from AlbSg only, out all. `DbSg`: in 5432 **from AppSg only** |
| Migrations | 001–011 applied in prod (09:47 MT bootstrap). 001–011 are unchanged since 82bc9d3, so strict checksums pass. 012 is pending |
| `srca_ops.bootstrap_state` | Exists since 82bc9d3, so a rerun leaves the seed accounts and the `srca_app` password alone unless the secret changed |
| Runtime diff 82bc9d3 → main | Hooks (bootstrap → preflight), `preflight.js`, 012, `loadSecrets.js`, `bootstrap.js` (+1 grant), `migrate.js` export, `package.json` scripts, a comment in `.ebextensions`. No option changes |

## 1. Runner design and why

**Choice: a one-off EC2 `t3.micro` (AL2023 x86_64) in public subnet `srca-public-b`, with security group `AppSg` only and a public IP. Access is SSM Run Command only.**

- **Why not a private subnet:** the private subnets have no route to SSM, Secrets Manager, S3, dnf or npm. Making that work would need 4–5 interface endpoints plus an S3 gateway endpoint, which is a new infra write that isn't approved, and npm still couldn't be reached. Using a public subnet + AppSg is what `app/README.md` ("Bootstrap runs outside the web instance") documents and what the earlier one-off runner did. The runner gets exactly the network posture of the prod web instance.
- **Why not CloudShell VPC:** a CloudShell VPC environment gets no public IP even in a public subnet. Without endpoints it can't reach Secrets Manager or npm, and it is console-only (no CLI or log trail).
- **Why AppSg and not a new SG:** `DbSg` only accepts 5432 from `AppSg`. A new SG would mean editing `DbSg`, which isn't allowed. AppSg's only inbound rule is tcp 80 from the ALB SG. The runner listens on nothing public and isn't in the target group.
- **Why t3.micro and not nano:** the earlier t4g.nano OOM-looped during `dnf`. x86_64 also has a prebuilt `bcrypt` binary, so no compiler is needed. The runner is up for about 15–20 minutes, under US$0.01.
- **Hardening:** no key pair, IMDSv2 required (hop limit 1), encrypted gp3 root volume deleted on termination, `instance-initiated-shutdown-behavior=terminate`, and user-data `shutdown -h +120` as a dead-man switch.
- **Temporary role `srca-temp-bootstrap-012`** (trust: `ec2.amazonaws.com`, `aws:SourceAccount` = this account):
  - managed `AmazonSSMManagedInstanceCore` (Run Command)
  - inline `bootstrap-012`: `secretsmanager:GetSecretValue` on **exactly** the RDS master secret ARN and the `srca/app` ARN, plus `s3:GetObject` on **exactly** the bundle key. Nothing else.
  - **The EB instance role is not touched.** It stays denied the master secret.
- **Code:** the deploy bundle zip is built locally from the recorded `origin/main` SHA (same layout as the live bundle: `app/` contents without `tests/`). It is uploaded once to the EB storage bucket and its SHA-256 is checked on the runner. **The bytes that are bootstrapped are the bytes that are deployed.** The object stays because it is the EB application version source. No other S3 objects are created.
- **Secrets:** the master password is fetched only inside the Node process on the runner (`masterConfig()` → SDK). It is never put in env, argv, shell, SSM parameters or output. SSM output only carries the bootstrap summary. Locally, account IDs are masked (`sed`) before anything is saved.
- **Tags:** `srca-temp=bootstrap-012` on the instance, volume, role and instance profile. The snapshot and bundle are kept, so they're **not** tagged temp.

## 2. Preconditions (all must be true: go/no-go **G0**)

```bash
export AWS_PROFILE=srca AWS_REGION=ap-southeast-2 AWS_DEFAULT_REGION=ap-southeast-2 AWS_PAGER=""
export TZ=America/Denver
MASK='s/[0-9]{12}/<ACCT>/g'
W=~/.srca-work/bootstrap-012; mkdir -p "$W"; chmod 700 "$W"
LOG=~/.srca-work/status/bootstrap-deploy-log.md
log(){ printf -- '- %s %s\n' "$(date '+%Y-%m-%d %H:%M:%S %Z')" "$*" | sed -E "$MASK" | tee -a "$LOG"; }

ACCT=$(aws sts get-caller-identity --query Account --output text)
PREV_LABEL=srca-82bc9d3-20261201094639
aws elasticbeanstalk describe-environments --environment-names srca-prod \
  --query 'Environments[0].[Status,Health,HealthStatus,VersionLabel]' --output text
#   expect: Ready  Green  Ok  srca-82bc9d3-20261201094639   (anything else: NO-GO)
aws elasticbeanstalk describe-configuration-settings --application-name srca --environment-name srca-prod \
  --query 'ConfigurationSettings[0].OptionSettings[?OptionName==`DeploymentPolicy`].Value' --output text   # AllAtOnce
aws elasticbeanstalk describe-configuration-settings --application-name srca --environment-name srca-prod \
  --query 'ConfigurationSettings[0].OptionSettings[?Namespace==`aws:elasticbeanstalk:application:environment`].OptionName' --output text
#   expect APP_SECRET_ARN and DB_SECRET_ARN among the NAMES (never print values)
aws rds describe-db-instances --db-instance-identifier srca-db \
  --query 'DBInstances[0].[DBInstanceStatus,PendingModifiedValues]' --output json   # "available", {}
aws ec2 describe-instances --filters Name=tag:srca-temp,Values=bootstrap-012 \
  Name=instance-state-name,Values=pending,running,stopping,stopped --query 'length(Reservations)'          # 0
aws iam get-role --role-name srca-temp-bootstrap-012 >/dev/null 2>&1 && echo "LEFTOVER ROLE: NO-GO" || echo "no temp role"

git fetch origin -q && SHA=$(git rev-parse origin/main) && SHA7=${SHA:0:7} && echo "deploying $SHA"
```

## 3. Snapshot (**G1**)

```bash
SNAP=srca-db-pre-012-$(date +%Y%m%d%H%M)
aws rds create-db-snapshot --db-instance-identifier srca-db --db-snapshot-identifier "$SNAP" \
  --tags Key=purpose,Value=pre-migration-012 --query 'DBSnapshot.Status' --output text      # creating
aws rds wait db-snapshot-available --db-snapshot-identifier "$SNAP"                         # repeat if it times out
aws rds describe-db-snapshots --db-snapshot-identifier "$SNAP" --query 'DBSnapshots[0].[Status,Encrypted]' --output text
#   expect: available True. Not available = NO-GO.
```

## 4. Build and upload the bundle

```bash
TS=$(date +%Y%m%d%H%M%S); LABEL=srca-$SHA7-$TS
rm -rf "$W/build" && mkdir -p "$W/build/app"
git archive "$SHA:app" | tar -x -C "$W/build/app" && rm -rf "$W/build/app/tests"
( cd "$W/build/app" && zip -qrX "$W/$LABEL.zip" . )
test -x "$W/build/app/.platform/hooks/predeploy/01_db_preflight.sh"     # hooks must stay executable
unzip -l "$W/$LABEL.zip" | grep -c '012_migration_status_fn.sql'       # 1
BUNDLE_SHA256=$(shasum -a 256 "$W/$LABEL.zip" | cut -d' ' -f1)
BUCKET=$(aws elasticbeanstalk create-storage-location --query S3Bucket --output text)
KEY=srca/$LABEL.zip
aws s3 cp "$W/$LABEL.zip" "s3://$BUCKET/$KEY" --only-show-errors
```

## 5. Temporary role, instance profile and runner (**G2**)

```bash
MASTER_ARN=$(aws rds describe-db-instances --db-instance-identifier srca-db --query 'DBInstances[0].MasterUserSecret.SecretArn' --output text)
APP_ARN=$(aws secretsmanager describe-secret --secret-id srca/app --query ARN --output text)
DB_HOST=$(aws rds describe-db-instances --db-instance-identifier srca-db --query 'DBInstances[0].Endpoint.Address' --output text)
T='Key=srca-temp,Value=bootstrap-012'
cat > "$W/trust.json" <<JSON
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},
 "Action":"sts:AssumeRole","Condition":{"StringEquals":{"aws:SourceAccount":"$ACCT"}}}]}
JSON
cat > "$W/policy.json" <<JSON
{"Version":"2012-10-17","Statement":[
 {"Sid":"ReadTwoSecrets","Effect":"Allow","Action":"secretsmanager:GetSecretValue","Resource":["$MASTER_ARN","$APP_ARN"]},
 {"Sid":"ReadBundle","Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::$BUCKET/$KEY"}]}
JSON
aws iam create-role --role-name srca-temp-bootstrap-012 --assume-role-policy-document "file://$W/trust.json" \
  --max-session-duration 3600 --tags $T --query Role.RoleName --output text
aws iam attach-role-policy --role-name srca-temp-bootstrap-012 --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam put-role-policy --role-name srca-temp-bootstrap-012 --policy-name bootstrap-012 --policy-document "file://$W/policy.json"
aws iam create-instance-profile --instance-profile-name srca-temp-bootstrap-012 --tags $T --query InstanceProfile.InstanceProfileName --output text
aws iam add-role-to-instance-profile --instance-profile-name srca-temp-bootstrap-012 --role-name srca-temp-bootstrap-012
aws iam wait instance-profile-exists --instance-profile-name srca-temp-bootstrap-012
# IAM is eventually consistent: if run-instances says the profile is invalid, wait ~15 s and retry.

AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)
IID=$(aws ec2 run-instances --image-id "$AMI" --instance-type t3.micro \
  --subnet-id subnet-05768f4f818acdc36 --security-group-ids sg-0c927f707bf655a39 --associate-public-ip-address \
  --iam-instance-profile Name=srca-temp-bootstrap-012 \
  --metadata-options HttpTokens=required,HttpPutResponseHopLimit=1,HttpEndpoint=enabled \
  --block-device-mappings 'DeviceName=/dev/xvda,Ebs={VolumeSize=8,VolumeType=gp3,Encrypted=true,DeleteOnTermination=true}' \
  --instance-initiated-shutdown-behavior terminate \
  --user-data $'#!/bin/bash\nshutdown -h +120' \
  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=srca-temp-bootstrap-012},{Key=srca-temp,Value=bootstrap-012}]" \
                       "ResourceType=volume,Tags=[{Key=srca-temp,Value=bootstrap-012}]" \
  --query 'Instances[0].InstanceId' --output text)
aws ec2 wait instance-status-ok --instance-ids "$IID"
aws ssm describe-instance-information --filters Key=InstanceIds,Values="$IID" --query 'InstanceInformationList[0].PingStatus' --output text
#   G2: Online within ~10 min of launch. Otherwise: clean up (section 9), NO-GO.
```

Helper to run a script on the runner and save its masked output:

```bash
ssm_run(){  # ssm_run <name> <script-file>; prints status + masked stdout; output saved to $W/<name>.out
  python3 -c 'import json,sys;print(json.dumps({"commands":open(sys.argv[1]).read().splitlines(),"executionTimeout":["1500"]}))' "$2" > "$W/$1.params.json"
  local cid; cid=$(aws ssm send-command --instance-ids "$IID" --document-name AWS-RunShellScript \
    --comment "srca bootstrap-012 $1" --parameters "file://$W/$1.params.json" --query Command.CommandId --output text)
  until aws ssm wait command-executed --command-id "$cid" --instance-id "$IID" 2>/dev/null; do
    st=$(aws ssm get-command-invocation --command-id "$cid" --instance-id "$IID" --query Status --output text 2>/dev/null || echo Pending)
    case "$st" in Pending|InProgress|Delayed) ;; *) break;; esac
  done
  aws ssm get-command-invocation --command-id "$cid" --instance-id "$IID" \
    --query '[Status,ResponseCode,StandardOutputContent,StandardErrorContent]' --output text | sed -E "$MASK" | tee "$W/$1.out"
}
```

## 6. Runner scripts (rendered locally, placeholders filled by `sed`, never printed)

`$W/env.sh` is the common header. It holds only ARNs and the host. **No secret values ever leave Secrets Manager.**

```bash
cat > "$W/env.tpl" <<'SH'
set -euo pipefail
exec 2>&1
export PATH=/opt/n22/bin:$PATH AWS_REGION=ap-southeast-2 AWS_DEFAULT_REGION=ap-southeast-2 NODE_ENV=production
export DB_HOST=__DB_HOST__ DB_NAME=srca DB_PORT=5432 APP_SECRET_ARN=__APP_ARN__
MASTER=__MASTER_ARN__      # only passed inline to the bootstrap/verify commands, never exported
SH
render(){ sed -e "s|__DB_HOST__|$DB_HOST|" -e "s|__APP_ARN__|$APP_ARN|" -e "s|__MASTER_ARN__|$MASTER_ARN|" \
              -e "s|__BUNDLE_S3__|s3://$BUCKET/$KEY|" -e "s|__BUNDLE_SHA256__|$BUNDLE_SHA256|" "$W/env.tpl" "$1" > "$1.sh"; }
```

**6a. prepare:** Node 22, fetch and verify the bundle, `npm ci`.

```bash
cat > "$W/prepare" <<'SH'
dnf install -y -q nodejs22 nodejs22-npm unzip >/dev/null
mkdir -p /opt/n22/bin
for b in node npm npx; do p=$(command -v "$b-22" || true); if [ -n "$p" ]; then ln -sf "$p" "/opt/n22/bin/$b"; fi; done
node --version | grep -q '^v22\.' || { echo "FAIL: node 22 not available"; exit 1; }
rm -rf /opt/srca && mkdir -p /opt/srca && cd /opt/srca
aws s3 cp "__BUNDLE_S3__" bundle.zip --only-show-errors
echo "__BUNDLE_SHA256__  bundle.zip" | sha256sum -c -
unzip -q bundle.zip -d app && cd app
npm ci --omit=dev --no-audit --no-fund --loglevel=error
echo "PREPARE OK node=$(node --version) npm=$(npm --version) migrations=$(ls src/db/migrations | wc -l)"
SH
render "$W/prepare"; ssm_run prepare "$W/prepare.sh"
#   expect: Success 0 ... bundle.zip: OK ... PREPARE OK node=v22.x migrations=12
```

If `nodejs22` is missing from the AL2023 repo, use the official tarball instead. Download `node-v22.x-linux-x64.tar.xz` and `SHASUMS256.txt` from nodejs.org, run `sha256sum -c --ignore-missing`, unpack it into `/opt/n22`, and change nothing else.

**6b. bootstrap** (first run, **G3**):

```bash
cat > "$W/bootstrap" <<'SH'
cd /opt/srca/app
DB_SECRET_ARN="$MASTER" npm run db:bootstrap --silent
SH
render "$W/bootstrap"; ssm_run bootstrap1 "$W/bootstrap.sh"
#   G3 expect: Success 0, "applying 012_migration_status_fn.sql", "migrations applied: 1",
#   "role srca_app: unchanged", "seed accounts: unchanged (SEED_PASSWORD same as last run)".
#   "[bootstrap] failed: ..." or non-zero: NO-GO. Go to section 10 (bootstrap failed).
```

**6c. verify** (**G4**): ledger + function + grant as the master, then the exact predeploy check as `srca_app`.

```bash
cat > "$W/verify" <<'SH'
cd /opt/srca/app
DB_SECRET_ARN="$MASTER" node - <<'JS'
const { Client } = require('pg');
const { masterConfig } = require('./src/config/loadSecrets');
(async () => {
  const c = new Client(await masterConfig()); await c.connect();
  const r = (await c.query(`SELECT
     (SELECT count(*)::int FROM schema_migrations) AS applied,
     EXISTS (SELECT 1 FROM schema_migrations WHERE filename = '012_migration_status_fn.sql') AS has_012,
     (SELECT prosecdef FROM pg_proc WHERE oid = 'public.applied_migrations()'::regprocedure) AS secdef,
     has_function_privilege('srca_app', 'public.applied_migrations()', 'EXECUTE') AS app_exec,
     (SELECT count(*)::int FROM public.applied_migrations()) AS fn_rows`)).rows[0];
  console.log('VERIFY', JSON.stringify(r)); await c.end();
  process.exit(r.has_012 && r.secdef && r.app_exec && r.applied === 12 && r.fn_rows === 12 ? 0 : 2);
})().catch((e) => { console.error('VERIFY failed:', e.message); process.exit(1); });
JS
env -u DB_SECRET_ARN npm run db:preflight --silent
SH
render "$W/verify"; ssm_run verify "$W/verify.sh"
#   G4 expect: VERIFY {"applied":12,"has_012":true,"secdef":true,"app_exec":true,"fn_rows":12}
#              [preflight] connected to srca as srca_app
#              [preflight] srca_app: schema up to date (12 migrations).
```

**6d. idempotency** (**G5**): run 6b again. Expect `Database is up to date.`, `migrations applied: 0`, role and seed `unchanged`.

```bash
ssm_run bootstrap2 "$W/bootstrap.sh"
```

**6e. boot the new release on the runner as `srca_app`** (**G6**: catches a crash before EB, where rollback isn't clean, see section 10).

```bash
cat > "$W/appboot" <<'SH'
cd /opt/srca/app
PORT=8099 node server.js > /tmp/app.log 2>&1 & pid=$!
code=000; for i in $(seq 1 30); do code=$(curl -s -o /tmp/h.json -w '%{http_code}' http://127.0.0.1:8099/health || true); [ "$code" = 200 ] && break; sleep 1; done
echo "APPBOOT health=$code body=$(head -c 120 /tmp/h.json 2>/dev/null)"
kill "$pid" || true
grep -E '^\[(srca|db)\]' /tmp/app.log | head -5
[ "$code" = 200 ]
SH
render "$W/appboot"; ssm_run appboot "$W/appboot.sh"
#   G6 expect: Success 0, APPBOOT health=200, "[db] connected to srca as srca_app"
```

`DB_SECRET_ARN` is not in this process (the header never exports it). `FORCE_HTTPS` and `TRUST_PROXY` are unset because there's no proxy here. The app has no background jobs, so a 30-second boot writes at most a session-store check.

## 7. Clean up the runner right away (**G7**: before deploying)

```bash
aws ec2 terminate-instances --instance-ids "$IID" --query 'TerminatingInstances[0].CurrentState.Name' --output text
aws ec2 wait instance-terminated --instance-ids "$IID"
aws iam remove-role-from-instance-profile --instance-profile-name srca-temp-bootstrap-012 --role-name srca-temp-bootstrap-012
aws iam delete-instance-profile --instance-profile-name srca-temp-bootstrap-012
aws iam detach-role-policy --role-name srca-temp-bootstrap-012 --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam delete-role-policy --role-name srca-temp-bootstrap-012 --policy-name bootstrap-012
aws iam delete-role --role-name srca-temp-bootstrap-012
rm -f "$W"/*.sh "$W"/*.params.json "$W/policy.json"     # rendered files held ARNs
# verify (G7):
aws ec2 describe-instances --instance-ids "$IID" --query 'Reservations[0].Instances[0].State.Name' --output text   # terminated
aws ec2 describe-volumes --filters Name=tag:srca-temp,Values=bootstrap-012 --query 'length(Volumes)'                # 0
aws iam get-role --role-name srca-temp-bootstrap-012 2>&1 | grep -q NoSuchEntity && echo "role gone"
aws iam get-instance-profile --instance-profile-name srca-temp-bootstrap-012 2>&1 | grep -q NoSuchEntity && echo "profile gone"
aws resourcegroupstaggingapi get-resources --tag-filters Key=srca-temp,Values=bootstrap-012 --query 'ResourceTagMappingList[].ResourceARN' --output text
#   only the terminated instance may still be listed (the tagging index lags about 1 h). Anything else = clean it up.
```

No SG, S3 policy or EB-role change was made, so there's nothing else to revert. The bundle object is the EB version source and stays.

## 8. Deploy (**G8**) and smoke (**G9**)

```bash
aws elasticbeanstalk create-application-version --application-name srca --version-label "$LABEL" \
  --description "origin/main $SHA7 (bootstrap 012 applied)" --source-bundle "S3Bucket=$BUCKET,S3Key=$KEY" \
  --process --query 'ApplicationVersion.Status' --output text
until [ "$(aws elasticbeanstalk describe-application-versions --application-name srca --version-labels "$LABEL" \
  --query 'ApplicationVersions[0].Status' --output text)" != PROCESSING ]; do :; done   # expect PROCESSED; FAILED = stop
START=$(date -u +%Y-%m-%dT%H:%M:%SZ); START_MS=$(( $(date +%s) * 1000 ))
aws elasticbeanstalk update-environment --environment-name srca-prod --version-label "$LABEL" \
  --query '[Status,VersionLabel]' --output text            # ONLY the version label: no --option-settings
aws elasticbeanstalk wait environment-updated --environment-names srca-prod
aws elasticbeanstalk describe-environments --environment-names srca-prod --query 'Environments[0].[Status,Health,HealthStatus,VersionLabel]' --output text
aws elasticbeanstalk describe-events --environment-name srca-prod --start-time "$START" \
  --query 'Events[].[EventDate,Severity,Message]' --output text | sort | sed -E "$MASK"
#   G8 expect: Ready Green Ok $LABEL; "Instance deployment completed successfully"; no ERROR and no "hook" failure.
#   (The WARN about the Node.js version in package.json is known and harmless.)
```

Smoke (G9, every line must pass):

```bash
for p in /health / /login /field; do printf '%s %s\n' "$p" "$(curl -s -o /dev/null -w '%{http_code}' https://srca.life$p)"; done   # all 200
curl -s -o /dev/null -w '/admin %{http_code} -> %{redirect_url}\n' https://srca.life/admin          # 302 -> /login (login page is 200 above)
curl -s -o /dev/null -w 'http %{http_code} -> %{redirect_url}\n' http://srca.life/                   # 301 -> https://srca.life:443/
(cd app && BASE_URL=https://srca.life npm run smoke)                                                 # read-only; no SMOKE_EMAIL
aws logs filter-log-events --log-group-name /aws/elasticbeanstalk/srca-prod/var/log/eb-hooks.log \
  --start-time "$START_MS" --filter-pattern '"[preflight]"' --query 'events[].message' --output text                        # "schema up to date (12 migrations)"
aws logs filter-log-events --log-group-name /aws/elasticbeanstalk/srca-prod/var/log/web.stdout.log \
  --start-time "$START_MS" --filter-pattern '?ERROR ?Error ?FATAL' --query 'length(events)'               # 0
LB=$(aws elasticbeanstalk describe-environment-resources --environment-name srca-prod --query 'EnvironmentResources.LoadBalancers[0].Name' --output text)
LBDIM=${LB#*:loadbalancer/}
for m in HTTPCode_ELB_5XX_Count HTTPCode_Target_5XX_Count; do
  aws cloudwatch get-metric-statistics --namespace AWS/ApplicationELB --metric-name $m --dimensions Name=LoadBalancer,Value=$LBDIM \
    --start-time "$START" --end-time "$(date -u +%Y-%m-%dT%H:%M:%SZ)" --period 60 --statistics Sum --query 'sum(Datapoints[].Sum)' --output text
done                                                                                                  # 0 / 0 (None = no datapoints = 0)
```

An AllAtOnce deploy to one instance has a short restart window. A 502 during that window is reported honestly as it happens, not hidden.

## 9. Go/no-go summary

| Gate | Pass condition | If it fails |
|---|---|---|
| G0 | Env Ready/Green on `$PREV_LABEL`; RDS available; both ARN names present; no leftovers | Stop. No writes made |
| G1 | Snapshot `available`, encrypted | Stop. Delete nothing; report |
| G2 | Runner Online in SSM | Clean up (section 7); stop |
| G3 | Bootstrap exit 0, `migrations applied: 1` | Section 10, "Bootstrap failed" |
| G4 | VERIFY JSON all true, 12/12; preflight as `srca_app` passes | Clean up; **don't deploy** |
| G5 | Second run `migrations applied: 0` | Clean up; don't deploy; report |
| G6 | New release boots on the runner, `/health` 200 | Clean up; don't deploy; report |
| G7 | Instance terminated; role and profile gone | Finish the cleanup before deploying |
| G8 | Env Green on `$LABEL`, no ERROR events | Section 10, "Deploy failed" |
| G9 | All smoke lines pass, 5xx = 0 after the restart window | Section 10, "Deploy failed" |

## 10. Rollback (be honest about the limits)

**Bootstrap failed (G3–G6):** stop and clean up the runner (section 7). **Don't deploy.** Prod is unaffected: 82bc9d3 doesn't use 012, and every migration runs in its own transaction, so a failed 012 leaves nothing half-applied. A succeeded 012 is harmless to 82bc9d3: it only adds a read-only function. Restoring the DB from `$SNAP` creates a **new** instance and needs a DB_HOST change, so it is only done with Parker's OK.

**Deploy failed or smoke failed (G8/G9):** run this right away:

```bash
aws elasticbeanstalk update-environment --environment-name srca-prod --version-label srca-82bc9d3-20261201094639
aws elasticbeanstalk wait environment-updated --environment-names srca-prod
```

What to expect, given `AllAtOnce` + 1 instance and the master-secret deny:

- **New version failed its predeploy (preflight):** EB never promotes the staging dir, so **82bc9d3 keeps serving**. The rollback above runs 82bc9d3's own predeploy, which **will fail** (`GetSecretValue` on the master secret is implicitDeny). That also leaves the running 82bc9d3 untouched. Result: the site stays up on 82bc9d3, and the env shows a failed deploy / Degraded. Report that, don't fix it.
- **New version passed predeploy but the app is unhealthy:** the old code is gone from `/var/app/current`. The rollback to 82bc9d3 **will fail its hook**, so it **cannot** restore the old app. G6 exists to make this case unlikely. The only clean ways out are (a) a fix-forward bundle that uses the new preflight hook, or (b) temporarily re-granting the master secret to the instance role. **Neither is approved. Stop and ask Parker.** Never re-grant it as the operator.
- **DB:** snapshot `$SNAP` is the DB rollback. Restore only with Parker's OK.

## 11. Follow-ups (each needs a separate OK; NOT part of this run)

- Remove `DB_SECRET_ARN` from the EB env properties. This is only safe **after** main is live, because the 82bc9d3 confighook would fail.
- Detach `AWSElasticBeanstalkWorkerTier` and `AWSElasticBeanstalkMulticontainerDocker` from `aws-elasticbeanstalk-ec2-role`.
- Pin Node 22 via `engines` (EB warns that it used the platform default).
- Replace this manual runner with a CodeBuild project in the VPC (README "planned replacement").
- Delete old manual snapshots once the presentation is graded.
