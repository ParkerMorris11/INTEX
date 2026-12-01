#!/usr/bin/env bash
# bootstrap-012.sh — driver for docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md.
# One phase per call; every gate is enforced (non-zero exit = NO-GO). State
# (IDs, labels) persists in $W/state.env so a phase can be re-run or cleaned
# up after a partial failure. Prints no secret values: ARNs/host are compared
# privately, account IDs are masked, runner output is allowlisted on the runner.
#
#   EXPECT_ACCT=<12 digits> APPROVED_SHA=<full sha> bash docs/is404/bootstrap-012.sh <phase>
#   phases: g0 snapshot bundle runner prepare grant precheck bootstrap verify
#           revoke-master appboot cleanup deploy smoke rollback status
set -euo pipefail
export AWS_PROFILE="${AWS_PROFILE:-srca}" AWS_REGION=ap-southeast-2 AWS_DEFAULT_REGION=ap-southeast-2 AWS_PAGER="" TZ=America/Denver
: "${EXPECT_ACCT:?set EXPECT_ACCT (the srca account id)}"
: "${APPROVED_SHA:?set APPROVED_SHA (full origin/main sha approved for this run)}"
W=${W:-$HOME/.srca-work/bootstrap-012}; mkdir -p "$W"; chmod 700 "$W"
LOG=${LOG:-$HOME/.srca-work/status/bootstrap-deploy-log.md}
STATE=$W/state.env; touch "$STATE"; chmod 600 "$STATE"
# shellcheck disable=SC1090
source "$STATE"
REPO=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
APP=srca ENV=srca-prod DB=srca-db PREV_LABEL=srca-82bc9d3-20261201094639
ROLE=srca-temp-bootstrap-012 TAGK=srca-temp TAGV=bootstrap-012
SUBNET=subnet-05768f4f818acdc36 APPSG=sg-0c927f707bf655a39 VPC=vpc-077ce199d817f3709
MASK='s/[0-9]{12}/<ACCT>/g'

log(){ printf -- '- %s %s\n' "$(date '+%Y-%m-%d %H:%M:%S %Z')" "$*" | sed -E "$MASK" | tee -a "$LOG"; }
die(){ log "NO-GO [$PHASE]: $*"; exit 1; }
st(){ grep -v "^$1=" "$STATE" > "$STATE.tmp" || true; printf '%s=%q\n' "$1" "$2" >> "$STATE.tmp"; mv "$STATE.tmp" "$STATE"; eval "$1=\$2"; }
q(){ aws "$@" 2>"$W/err" || { sed -E "$MASK" "$W/err" >&2; return 1; }; }
notfound(){ grep -qE 'NoSuchEntity|NotFound|does not exist|404' "$W/err"; }

targets(){  # resolve and pin every production target; values never printed
  local acct; acct=$(q sts get-caller-identity --query Account --output text)
  [ "$acct" = "$EXPECT_ACCT" ] || die "wrong account"
  MASTER_ARN=$(q rds describe-db-instances --db-instance-identifier $DB --query 'DBInstances[0].MasterUserSecret.SecretArn' --output text)
  DB_HOST=$(q rds describe-db-instances --db-instance-identifier $DB --query 'DBInstances[0].Endpoint.Address' --output text)
  APP_ARN=$(q secretsmanager describe-secret --secret-id srca/app --query ARN --output text)
  BUCKET=elasticbeanstalk-ap-southeast-2-$EXPECT_ACCT
}

ssm_run(){  # ssm_run <name> <body-file>: run as bash on the runner, allowlisted output, require Success/0
  local name=$1 body=$2 cid st rc i
  python3 - "$body" > "$W/$name.params.json" <<'PY'
import json, sys
allow = r"^(OK |FAIL|PREPARE|PRECHECK|VERIFY|APPBOOT|PROCS|applying |Done\.|Database is up|seeding |--- bootstrap|migrations applied|role srca_app|seed accounts|\[preflight\]|\[bootstrap\] failed|\[db\] connected|\[srca\] listening|bundle\.zip: OK|npm (ERR|error) code)"
body = open(sys.argv[1]).read()
run = ["set -uo pipefail", "main() {", "set -euo pipefail", body, "}",
       "main 2>&1 | grep -E --line-buffered '" + allow + "'", "rc=${PIPESTATUS[0]}", "echo \"EXIT $rc\"", "exit $rc"]
lines = ["cat > /root/srca-step.sh <<'SRCA_EOF'"] + "\n".join(run).splitlines() + ["SRCA_EOF", "exec bash /root/srca-step.sh"]
print(json.dumps({"commands": lines, "executionTimeout": ["1500"]}))
PY
  cid=$(q ssm send-command --instance-ids "$IID" --document-name AWS-RunShellScript --comment "srca bootstrap-012 $name" \
        --parameters "file://$W/$name.params.json" --query Command.CommandId --output text)
  st=Pending
  for i in $(seq 1 25); do   # bounded: 25 x (<=100 s waiter) ~ 40 min
    if st=$(aws ssm get-command-invocation --command-id "$cid" --instance-id "$IID" --query Status --output text 2>"$W/err"); then :;
    else grep -q InvocationDoesNotExist "$W/err" && st=Pending || die "ssm api error: $(sed -E "$MASK" "$W/err")"; fi
    case "$st" in Success|Failed|Cancelled|TimedOut|Cancelling) break;; esac
    aws ssm wait command-executed --command-id "$cid" --instance-id "$IID" >/dev/null 2>&1 || true
  done
  rc=$(aws ssm get-command-invocation --command-id "$cid" --instance-id "$IID" --query ResponseCode --output text 2>/dev/null || echo ?)
  aws ssm get-command-invocation --command-id "$cid" --instance-id "$IID" --query StandardOutputContent --output text \
    | sed -E "$MASK" > "$W/$name.out"
  cat "$W/$name.out"
  log "ssm $name: status=$st rc=$rc"
  [ "$st" = Success ] && [ "$rc" = 0 ] || die "ssm $name failed (status=$st rc=$rc)"
}

HEADER='export PATH=/opt/n22/bin:$PATH AWS_REGION=ap-southeast-2 AWS_DEFAULT_REGION=ap-southeast-2 NODE_ENV=production
export DB_HOST=__DB_HOST__ DB_NAME=srca DB_PORT=5432 APP_SECRET_ARN=__APP_ARN__
MASTER=__MASTER_ARN__
cd /opt/srca/app 2>/dev/null || true'
render(){  # render <name> <<body ; writes $W/<name>.body with placeholders filled (file holds ARNs: 600, deleted in cleanup)
  { printf '%s\n' "$HEADER"; cat; } | sed -e "s|__DB_HOST__|$DB_HOST|g" -e "s|__APP_ARN__|$APP_ARN|g" -e "s|__MASTER_ARN__|$MASTER_ARN|g" \
    -e "s|__BUNDLE_S3__|s3://$BUCKET/$KEY|g" -e "s|__BUNDLE_SHA256__|$BUNDLE_SHA256|g" > "$W/$1.body"
  chmod 600 "$W/$1.body"
}

# Read-only DB check as the master (node, in memory). Prints booleans/counts only.
PRECHECK_JS='DB_SECRET_ARN="$MASTER" node - <<'"'"'JS'"'"'
const bcrypt = require("bcrypt"); const { Client } = require("pg");
const { masterConfig, readAppSecret } = require("./src/config/loadSecrets");
(async () => {
  const c = new Client(await masterConfig()); await c.connect();
  const s = await readAppSecret();
  const one = async (sql, p = []) => (await c.query(sql, p)).rows[0];
  const fp = async (k, v) => { const r = await one("SELECT fingerprint FROM srca_ops.bootstrap_state WHERE state_key = $1", [k]); return Boolean(r && v && await bcrypt.compare(String(v), r.fingerprint)); };
  const r = await one(`SELECT (SELECT count(*)::int FROM schema_migrations) AS applied,
      EXISTS (SELECT 1 FROM schema_migrations WHERE filename = $1) AS has_012,
      EXISTS (SELECT 1 FROM pg_roles WHERE rolname = $2) AS app_role,
      to_regprocedure($3) IS NOT NULL AS fn`, ["012_migration_status_fn.sql", "srca_app", "public.applied_migrations()"]);
  r.app_pw_same = await fp("app_role_password:srca_app", s.DB_APP_PASSWORD);
  r.seed_pw_same = await fp("seed_password", s.SEED_PASSWORD);
  console.log("PRECHECK " + JSON.stringify(r)); await c.end();
})().catch((e) => { console.log("FAIL precheck: " + (e.code || e.name)); process.exit(1); });
JS'

PHASE=${1:?phase}
case "$PHASE" in
g0)
  targets
  [ "$(git -C "$REPO" rev-parse origin/main)" = "$APPROVED_SHA" ] || die "origin/main moved away from APPROVED_SHA"
  read -r s h hs v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,HealthStatus,VersionLabel]' --output text)
  [ "$s $h $hs $v" = "Ready Green Ok $PREV_LABEL" ] || die "env not Ready/Green/Ok on $PREV_LABEL ($s $h $hs $v)"
  [ "$(q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV --query 'ConfigurationSettings[0].OptionSettings[?OptionName==`DeploymentPolicy`].Value|[0]' --output text)" = AllAtOnce ] || die "deployment policy changed"
  q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV \
    --query 'ConfigurationSettings[0].OptionSettings[?Namespace==`aws:elasticbeanstalk:application:environment`].[OptionName,Value]' --output json \
  | M="$MASTER_ARN" A="$APP_ARN" H="$DB_HOST" python3 -c '
import json,os,sys
e=dict(json.load(sys.stdin)); ok={"DB_HOST":e.get("DB_HOST")==os.environ["H"],"DB_NAME":e.get("DB_NAME")=="srca","DB_PORT":e.get("DB_PORT")=="5432",
 "APP_SECRET_ARN":e.get("APP_SECRET_ARN")==os.environ["A"],"DB_SECRET_ARN":e.get("DB_SECRET_ARN")==os.environ["M"]}
print("EB targets match RDS/secrets:",ok); sys.exit(0 if all(ok.values()) else 1)' || die "EB env does not point at the same DB/secrets"
  [ "$(q rds describe-db-instances --db-instance-identifier $DB --query 'DBInstances[0].DBInstanceStatus' --output text)" = available ] || die "RDS not available"
  [ "$(q rds describe-db-instances --db-instance-identifier $DB --query 'DBInstances[0].DBSubnetGroup.VpcId' --output text)" = $VPC ] || die "RDS VPC mismatch"
  [ "$(q ec2 describe-subnets --subnet-ids $SUBNET --query 'Subnets[0].VpcId' --output text)" = $VPC ] || die "subnet VPC mismatch"
  n=$(q ec2 describe-instances --filters Name=tag:$TAGK,Values=$TAGV Name=instance-state-name,Values=pending,running,stopping,stopped --query 'length(Reservations)')
  [ "$n" = 0 ] || die "leftover temp instance"
  if aws iam get-role --role-name $ROLE >/dev/null 2>"$W/err"; then die "leftover temp role"; else notfound || die "iam error"; fi
  if aws iam get-instance-profile --instance-profile-name $ROLE >/dev/null 2>"$W/err"; then die "leftover temp profile"; else notfound || die "iam error"; fi
  q s3api head-bucket --bucket "$BUCKET" >/dev/null || die "EB bucket missing (will not create one)"
  st SHA "$APPROVED_SHA"; log "G0 PASS: env Ready/Green/Ok $PREV_LABEL, AllAtOnce, targets pinned, RDS available, no leftovers, sha ${SHA:0:7}" ;;
snapshot)
  targets; [ -z "${SNAP:-}" ] && st SNAP "srca-db-pre-012-$(date +%Y%m%d%H%M)"
  if ! aws rds describe-db-snapshots --db-snapshot-identifier "$SNAP" >/dev/null 2>"$W/err"; then
    notfound || die "rds error"
    q rds create-db-snapshot --db-instance-identifier $DB --db-snapshot-identifier "$SNAP" --tags Key=purpose,Value=pre-migration-012 >/dev/null
    log "snapshot $SNAP creating"
  fi
  for i in 1 2 3 4 5 6; do aws rds wait db-snapshot-available --db-snapshot-identifier "$SNAP" 2>/dev/null && break; done
  [ "$(q rds describe-db-snapshots --db-snapshot-identifier "$SNAP" --query 'DBSnapshots[0].[Status,Encrypted]' --output text)" = "available	True" ] || die "snapshot not available+encrypted"
  log "G1 PASS: snapshot $SNAP available, encrypted" ;;
bundle)
  targets; [ -n "${SHA:-}" ] || die "run g0 first"
  if [ -z "${LABEL:-}" ]; then st LABEL "srca-${SHA:0:7}-$(date +%Y%m%d%H%M%S)"; fi
  st KEY "srca/$LABEL.zip"
  rm -rf "$W/build" && mkdir -p "$W/build/app"
  git -C "$REPO" archive "$SHA:app" | tar -x -C "$W/build/app"; rm -rf "$W/build/app/tests"
  ( cd "$W/build/app" && rm -f "$W/$LABEL.zip" && zip -qrX "$W/$LABEL.zip" . )
  [ -x "$W/build/app/.platform/hooks/predeploy/01_db_preflight.sh" ] || die "hook not executable"
  [ "$(unzip -l "$W/$LABEL.zip" | grep -c 'migrations/012_migration_status_fn.sql')" = 1 ] || die "012 missing from bundle"
  st BUNDLE_SHA256 "$(shasum -a 256 "$W/$LABEL.zip" | cut -d' ' -f1)"
  if aws s3api head-object --bucket "$BUCKET" --key "$KEY" >/dev/null 2>"$W/err"; then
    [ "$(aws s3api head-object --bucket "$BUCKET" --key "$KEY" --query 'Metadata.sha256' --output text)" = "$BUNDLE_SHA256" ] || die "bundle key exists with other content"
  else
    notfound || die "s3 error"
    q s3api put-object --bucket "$BUCKET" --key "$KEY" --body "$W/$LABEL.zip" --if-none-match '*' --metadata "sha256=$BUNDLE_SHA256,git-sha=$SHA" >/dev/null
  fi
  log "bundle $LABEL sha256=$BUNDLE_SHA256 uploaded (non-overwriting) to EB bucket" ;;
runner)
  targets; [ -n "${KEY:-}" ] || die "run bundle first"
  T="Key=$TAGK,Value=$TAGV"
  printf '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},"Action":"sts:AssumeRole","Condition":{"StringEquals":{"aws:SourceAccount":"%s"}}}]}' "$EXPECT_ACCT" > "$W/trust.json"
  printf '{"Version":"2012-10-17","Statement":[{"Sid":"ReadBundle","Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::%s/%s"}]}' "$BUCKET" "$KEY" > "$W/pol-bundle.json"
  aws iam get-role --role-name $ROLE >/dev/null 2>&1 || q iam create-role --role-name $ROLE --assume-role-policy-document "file://$W/trust.json" --max-session-duration 3600 --tags "$T" >/dev/null
  q iam attach-role-policy --role-name $ROLE --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
  q iam put-role-policy --role-name $ROLE --policy-name bootstrap-012 --policy-document "file://$W/pol-bundle.json"
  aws iam get-instance-profile --instance-profile-name $ROLE >/dev/null 2>&1 || q iam create-instance-profile --instance-profile-name $ROLE --tags "$T" >/dev/null
  [ "$(q iam get-instance-profile --instance-profile-name $ROLE --query 'length(InstanceProfile.Roles)')" = 1 ] || q iam add-role-to-instance-profile --instance-profile-name $ROLE --role-name $ROLE
  log "temp role/profile $ROLE ready (SSM core + bundle read only; NO secrets yet)"
  if [ -z "${IID:-}" ]; then
    [ -n "${CTOKEN:-}" ] || st CTOKEN "srca-bootstrap-012-$(date +%s)"
    AMI=$(q ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)
    for i in 1 2 3 4 5 6; do   # instance profile propagation
      if out=$(aws ec2 run-instances --client-token "$CTOKEN" --image-id "$AMI" --instance-type t3.micro \
        --subnet-id $SUBNET --security-group-ids $APPSG --associate-public-ip-address --iam-instance-profile Name=$ROLE \
        --metadata-options HttpTokens=required,HttpPutResponseHopLimit=1,HttpEndpoint=enabled \
        --block-device-mappings 'DeviceName=/dev/xvda,Ebs={VolumeSize=8,VolumeType=gp3,Encrypted=true,DeleteOnTermination=true}' \
        --instance-initiated-shutdown-behavior terminate --user-data $'#!/bin/bash\nshutdown -h +120' \
        --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$ROLE},{Key=$TAGK,Value=$TAGV}]" "ResourceType=volume,Tags=[{Key=$TAGK,Value=$TAGV}]" \
        --query 'Instances[0].InstanceId' --output text 2>"$W/err"); then st IID "$out"; break; fi
      grep -q 'Invalid IAM Instance Profile' "$W/err" || die "run-instances: $(sed -E "$MASK" "$W/err")"
      aws iam wait instance-profile-exists --instance-profile-name $ROLE; python3 -c 'import time;time.sleep(10)'
    done
    [ -n "${IID:-}" ] || die "run-instances never accepted the profile"
  fi
  log "runner $IID launched (t3.micro, $SUBNET, AppSg, IMDSv2, no key)"
  aws ec2 wait instance-running --instance-ids "$IID"
  for i in $(seq 1 30); do
    p=$(aws ssm describe-instance-information --filters Key=InstanceIds,Values="$IID" --query 'InstanceInformationList[0].PingStatus' --output text 2>/dev/null || true)
    [ "$p" = Online ] && break; aws ec2 wait instance-running --instance-ids "$IID"; python3 -c 'import time;time.sleep(20)'
  done
  [ "$p" = Online ] || die "runner not Online in SSM"
  log "G2 PASS: runner Online in SSM" ;;
prepare)
  targets; render prepare <<'B'
dnf install -y -q nodejs22 nodejs22-npm unzip >/dev/null
mkdir -p /opt/n22/bin
[ -x /usr/bin/node-22 ] && [ -x /usr/bin/npm-22 ] || { echo "FAIL node-22/npm-22 not installed"; exit 1; }
ln -sf /usr/bin/node-22 /opt/n22/bin/node; ln -sf /usr/bin/npm-22 /opt/n22/bin/npm
node --version | grep -q '^v22\.' || { echo "FAIL node is not v22"; exit 1; }
rm -rf /opt/srca && mkdir -p /opt/srca && cd /opt/srca
aws s3 cp "__BUNDLE_S3__" bundle.zip --only-show-errors
echo "__BUNDLE_SHA256__  bundle.zip" | sha256sum -c -
unzip -q bundle.zip -d app && cd app
npm ci --omit=dev --no-audit --no-fund --loglevel=error >/dev/null
echo "PROCS node-left-running=$(pgrep -c -x 'node|node-22' || true)"
[ "$(pgrep -c -x 'node|node-22' || true)" = 0 ] || { echo "FAIL stray node process after npm ci"; exit 1; }
echo "PREPARE OK node=$(node --version) npm=$(npm --version) migrations=$(ls src/db/migrations | wc -l)"
B
  ssm_run prepare "$W/prepare.body"
  grep -q '^bundle.zip: OK' "$W/prepare.out" && grep -q 'PREPARE OK .*migrations=12' "$W/prepare.out" || die "prepare output not as expected"
  log "prepare PASS (deps installed with NO secret access)" ;;
grant)
  targets
  printf '{"Version":"2012-10-17","Statement":[{"Sid":"ReadBundle","Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::%s/%s"},{"Sid":"ReadTwoSecrets","Effect":"Allow","Action":"secretsmanager:GetSecretValue","Resource":["%s","%s"]}]}' \
    "$BUCKET" "$KEY" "$MASTER_ARN" "$APP_ARN" > "$W/pol-secrets.json"; chmod 600 "$W/pol-secrets.json"
  q iam put-role-policy --role-name $ROLE --policy-name bootstrap-012 --policy-document "file://$W/pol-secrets.json"
  python3 -c 'import time;time.sleep(20)'   # IAM propagation
  log "temp role may now read the master + app secret (only for precheck/bootstrap/verify)" ;;
precheck)
  targets; printf '%s\n' "$PRECHECK_JS" | render precheck
  ssm_run precheck "$W/precheck.body"   # AccessDenied right after grant = IAM lag: re-run this phase
  line=$(grep '^PRECHECK ' "$W/precheck.out" | sed 's/^PRECHECK //')
  st PRECHECK_BEFORE "$line"
  python3 -c 'import json,sys;r=json.loads(sys.argv[1]);sys.exit(0 if (r["applied"]==11 and not r["has_012"] and r["app_role"] and r["app_pw_same"] and r["seed_pw_same"]) else 1)' "$line" \
    || die "precheck: DB not in the expected state (want 11 applied, no 012, app/seed passwords unchanged) $line"
  log "precheck PASS: $line -> bootstrap will apply only 012 + grants; app role password and seed accounts untouched" ;;
bootstrap)
  targets; render bootstrap <<'B'
DB_SECRET_ARN="$MASTER" npm run db:bootstrap --silent
B
  [ -z "${BOOTSTRAPPED:-}" ] || die "bootstrap already ran once in this run (no repeat writes; use verify/precheck)"
  st BOOTSTRAPPED started; ssm_run bootstrap "$W/bootstrap.body"; st BOOTSTRAPPED done
  o="$W/bootstrap.out"
  grep -q '^applying 012_migration_status_fn.sql' "$o" && grep -q '^migrations applied: 1$' "$o" && grep -q '^role srca_app: unchanged$' "$o" \
    && grep -q '^seed accounts: unchanged' "$o" || die "bootstrap summary not as expected (see $o)"
  log "G3 PASS: bootstrap applied 012 only; role unchanged; seed accounts unchanged" ;;
verify)
  targets; { printf '%s\n' "$PRECHECK_JS"; cat <<'B'; } | render verify
DB_SECRET_ARN="$MASTER" node - <<'JS'
const { Client } = require("pg"); const { masterConfig } = require("./src/config/loadSecrets");
(async () => {
  const c = new Client(await masterConfig()); await c.connect();
  const r = (await c.query(`SELECT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.applied_migrations()'::regprocedure) AS secdef,
     has_function_privilege('srca_app', 'public.applied_migrations()', 'EXECUTE') AS app_exec,
     (SELECT count(*)::int FROM public.applied_migrations()) AS fn_rows`)).rows[0];
  console.log("VERIFY " + JSON.stringify(r)); await c.end();
  process.exit(r.secdef && r.app_exec && r.fn_rows === 12 ? 0 : 2);
})().catch((e) => { console.log("FAIL verify: " + (e.code || e.name)); process.exit(1); });
JS
env -u DB_SECRET_ARN npm run db:preflight --silent
B
  ssm_run verify "$W/verify.body"
  line=$(grep '^PRECHECK ' "$W/verify.out" | sed 's/^PRECHECK //')
  python3 -c 'import json,sys;r=json.loads(sys.argv[1]);sys.exit(0 if (r["applied"]==12 and r["has_012"] and r["fn"] and r["app_pw_same"] and r["seed_pw_same"]) else 1)' "$line" || die "post-state wrong: $line"
  grep -q 'schema up to date (12 migrations)' "$W/verify.out" || die "preflight as srca_app did not pass"
  log "G4 PASS: ledger 12 incl. 012, SECURITY DEFINER fn, srca_app EXECUTE, preflight as srca_app passes"
  log "G5 PASS (idempotency, read-only): 0 pending, role + seed fingerprints match -> a 2nd bootstrap would be a no-op" ;;
revoke-master)
  targets
  printf '{"Version":"2012-10-17","Statement":[{"Sid":"ReadBundle","Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::%s/%s"},{"Sid":"ReadAppSecret","Effect":"Allow","Action":"secretsmanager:GetSecretValue","Resource":"%s"}]}' \
    "$BUCKET" "$KEY" "$APP_ARN" > "$W/pol-app.json"
  q iam put-role-policy --role-name $ROLE --policy-name bootstrap-012 --policy-document "file://$W/pol-app.json"
  log "master-secret read removed from temp role (app secret only, like the web role)" ;;
appboot)
  targets; render appboot <<'B'
unset MASTER
PORT=8099 node server.js > /tmp/app.log 2>&1 & pid=$!
code=000; for i in $(seq 1 30); do code=$(curl -s -o /tmp/h.json -w '%{http_code}' http://127.0.0.1:8099/health || true); [ "$code" = 200 ] && break; sleep 1; done
kill "$pid" || true
grep -E '^\[(srca|db)\]' /tmp/app.log | grep -vi pass | head -3 || true
echo "APPBOOT health=$code"
[ "$code" = 200 ]
B
  ssm_run appboot "$W/appboot.body"
  grep -q 'APPBOOT health=200' "$W/appboot.out" || die "new release did not boot"
  log "G6 PASS: new release boots as srca_app against prod DB, /health 200" ;;
cleanup)
  if [ -n "${IID:-}" ]; then
    aws ec2 terminate-instances --instance-ids "$IID" >/dev/null 2>"$W/err" || notfound || die "terminate failed"
    aws ec2 wait instance-terminated --instance-ids "$IID" || die "instance not terminated"
  fi
  aws iam remove-role-from-instance-profile --instance-profile-name $ROLE --role-name $ROLE 2>"$W/err" || notfound || die "iam"
  aws iam delete-instance-profile --instance-profile-name $ROLE 2>"$W/err" || notfound || die "iam"
  aws iam detach-role-policy --role-name $ROLE --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore 2>"$W/err" || notfound || die "iam"
  aws iam delete-role-policy --role-name $ROLE --policy-name bootstrap-012 2>"$W/err" || notfound || die "iam"
  aws iam delete-role --role-name $ROLE 2>"$W/err" || notfound || die "iam"
  rm -f "$W"/*.body "$W"/*.params.json "$W"/pol-*.json "$W/trust.json"
  aws iam get-role --role-name $ROLE >/dev/null 2>"$W/err" && die "role still exists"; notfound || die "iam error"
  aws iam get-instance-profile --instance-profile-name $ROLE >/dev/null 2>"$W/err" && die "profile still exists"; notfound || die "iam error"
  [ -z "${IID:-}" ] || [ "$(q ec2 describe-instances --instance-ids "$IID" --query 'Reservations[0].Instances[0].State.Name' --output text)" = terminated ] || die "instance not terminated"
  [ "$(q ec2 describe-volumes --filters Name=tag:$TAGK,Values=$TAGV --query 'length(Volumes)')" = 0 ] || die "temp volume left"
  [ "$(q ec2 describe-instances --filters Name=tag:$TAGK,Values=$TAGV Name=instance-state-name,Values=pending,running,stopping,stopped --query 'length(Reservations)')" = 0 ] || die "temp instance alive"
  left=$(q resourcegroupstaggingapi get-resources --tag-filters Key=$TAGK,Values=$TAGV --query 'ResourceTagMappingList[].ResourceARN' --output text | tr '\t' '\n' | grep -v ":instance/${IID:-none}$" || true)
  [ -z "$left" ] || die "tagged resources remain: $(echo "$left" | sed -E "$MASK")"
  log "G7 PASS: runner $IID terminated; temp role, policy, profile, volume gone; nothing tagged $TAGK=$TAGV remains (terminated instance may linger in the tag index)" ;;
deploy)
  targets; [ "${BOOTSTRAPPED:-}" = done ] || die "bootstrap not done"
  [ "$(git -C "$REPO" rev-parse origin/main)" = "$APPROVED_SHA" ] || die "origin/main moved"
  if ! aws elasticbeanstalk describe-application-versions --application-name $APP --version-labels "$LABEL" --query 'ApplicationVersions[0].VersionLabel' --output text 2>/dev/null | grep -qx "$LABEL"; then
    q elasticbeanstalk create-application-version --application-name $APP --version-label "$LABEL" \
      --description "origin/main ${SHA:0:7} sha256 ${BUNDLE_SHA256:0:16} (bootstrap 012 applied)" --source-bundle "S3Bucket=$BUCKET,S3Key=$KEY" --process >/dev/null
  fi
  vs=PROCESSING; for i in $(seq 1 40); do
    vs=$(q elasticbeanstalk describe-application-versions --application-name $APP --version-labels "$LABEL" --query 'ApplicationVersions[0].Status' --output text)
    [ "$vs" = PROCESSING ] || break; python3 -c 'import time;time.sleep(5)'; done
  [ "$vs" = PROCESSED ] || die "version $LABEL status $vs"
  read -r s h v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,VersionLabel]' --output text)
  [ "$s $h $v" = "Ready Green $PREV_LABEL" ] || die "env changed since G0 ($s $h $v)"
  st DEPLOY_START "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  q elasticbeanstalk update-environment --environment-name $ENV --version-label "$LABEL" --query '[Status,VersionLabel]' --output text
  log "update-environment -> $LABEL (version label only, no option settings)"
  aws elasticbeanstalk wait environment-updated --environment-names $ENV || aws elasticbeanstalk wait environment-updated --environment-names $ENV || true
  read -r s h hs v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,HealthStatus,VersionLabel]' --output text)
  q elasticbeanstalk describe-events --environment-name $ENV --start-time "$DEPLOY_START" --query 'Events[].[EventDate,Severity,Message]' --output text \
    | sort | sed -E "$MASK" | tee "$W/deploy-events.txt"
  st DEPLOY_END "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  grep -qE '	(ERROR|FATAL)	' "$W/deploy-events.txt" && die "ERROR events during deploy"
  grep -q 'Instance deployment completed successfully' "$W/deploy-events.txt" || die "no successful instance deployment event"
  [ "$s $h $v" = "Ready Green $LABEL" ] || die "env after deploy: $s $h $hs $v"
  log "G8 PASS: srca-prod Ready/Green/$hs on $LABEL; no ERROR events" ;;
smoke)
  targets; pass=0; total=0
  chk(){ total=$((total+1)); if [ "$2" = "$3" ]; then pass=$((pass+1)); log "smoke PASS $1 ($2)"; else log "smoke FAIL $1 (got $2, want $3)"; fi; }
  for p in /health / /login /field; do chk "GET $p" "$(curl -s -o /dev/null -w '%{http_code}' "https://srca.life$p")" 200; done
  chk "GET /admin (unauthenticated -> login)" "$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' https://srca.life/admin | sed -E 's#https://srca.life##')" "302 /login"
  chk "http -> https" "$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' http://srca.life/)" "301 https://srca.life:443/"
  chk "EB health" "$(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Health,VersionLabel]' --output text)" "Green	$LABEL"
  ( cd "$REPO/app" && env -u SMOKE_EMAIL -u SMOKE_PASSWORD BASE_URL=https://srca.life npm run smoke --silent ) > "$W/smoke.txt" 2>&1 && r=ok || r=fail
  chk "npm run smoke (no sign-in; may create a CSRF session row)" "$r" ok
  ms(){ python3 -c 'import sys,datetime;print(int(datetime.datetime.strptime(sys.argv[1],"%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc).timestamp()*1000))' "$1"; }
  hooks=$(q logs filter-log-events --log-group-name /aws/elasticbeanstalk/$ENV/var/log/eb-hooks.log --start-time "$(ms "$DEPLOY_START")" --filter-pattern '"schema up to date"' --query 'length(events)')
  chk "eb-hooks: preflight 'schema up to date (12 migrations)'" "$([ "$hooks" -ge 1 ] && echo yes || echo no)" yes
  errs=$(q logs filter-log-events --log-group-name /aws/elasticbeanstalk/$ENV/var/log/web.stdout.log --start-time "$(ms "$DEPLOY_START")" --filter-pattern '?ERROR ?FATAL ?Unhandled' --query 'length(events)')
  chk "web.stdout ERROR lines since deploy" "$errs" 0
  lbname=$(q elasticbeanstalk describe-environment-resources --environment-name $ENV --query 'EnvironmentResources.LoadBalancers[0].Name' --output text)
  lbarn=$(q elbv2 describe-load-balancers --load-balancer-arns "$lbname" --query 'LoadBalancers[0].LoadBalancerArn' --output text 2>/dev/null || q elbv2 describe-load-balancers --names "$lbname" --query 'LoadBalancers[0].LoadBalancerArn' --output text)
  dim=${lbarn#*:loadbalancer/}; now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  metric(){ q cloudwatch get-metric-statistics --namespace AWS/ApplicationELB --metric-name "$1" --dimensions Name=LoadBalancer,Value="$dim" \
     --start-time "$2" --end-time "$now" --period 60 --statistics Sum --query 'sum(Datapoints[].Sum)' --output text | sed 's/None/0/;s/\.0$//'; }
  st SMOKE_REQS "$(metric RequestCount "$DEPLOY_END")"
  e5=$(( $(metric HTTPCode_ELB_5XX_Count "$DEPLOY_END") + $(metric HTTPCode_Target_5XX_Count "$DEPLOY_END") ))
  w5=$(( $(metric HTTPCode_ELB_5XX_Count "$DEPLOY_START") + $(metric HTTPCode_Target_5XX_Count "$DEPLOY_START") ))
  chk "ALB requests seen after deploy (metrics are live)" "$([ "${SMOKE_REQS:-0}" -gt 0 ] && echo yes || echo no)" yes
  chk "ALB 5xx after deploy finished" "$e5" 0
  st FIVEXX_AFTER "$e5"; st FIVEXX_WINDOW "$w5"; st SMOKE "$pass/$total"
  log "5xx during the deploy window incl. restart: $w5 (reported, not hidden); after: $e5; requests after: $SMOKE_REQS (metrics can lag ~1-3 min)"
  log "smoke $pass/$total"; [ "$pass" = "$total" ] || die "smoke failed" ;;
rollback)
  for i in 1 2 3; do aws elasticbeanstalk wait environment-updated --environment-names $ENV && break; done   # reach a terminal state first
  q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,VersionLabel]' --output text | sed -E "$MASK"
  log "serving before rollback: /health $(curl -s -o /dev/null -w '%{http_code}' https://srca.life/health)"
  q elasticbeanstalk update-environment --environment-name $ENV --version-label $PREV_LABEL --query '[Status,VersionLabel]' --output text
  log "rollback issued -> $PREV_LABEL (its predeploy needs the master secret: expected to FAIL; old code keeps serving only if it was still current)"
  aws elasticbeanstalk wait environment-updated --environment-names $ENV || true
  q elasticbeanstalk describe-events --environment-name $ENV --max-items 15 --query 'Events[].[EventDate,Severity,Message]' --output text | sed -E "$MASK" | tee -a "$W/rollback-events.txt"
  log "after rollback: /health $(curl -s -o /dev/null -w '%{http_code}' https://srca.life/health); STOP and report to Parker" ;;
status) sed -E "$MASK" "$STATE" ;;
*) die "unknown phase" ;;
esac
