#!/usr/bin/env bash
# bootstrap-migrations.sh — parametrized driver for docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md.
# Reuses the proven bootstrap-012.sh pattern for incremental DB migrations + Immutable EB deploy.
# One phase per call; every gate is enforced (non-zero exit = NO-GO). State
# (IDs, labels) persists in $W/state.env so a phase can be re-run or cleaned
# up after a partial failure. Prints no secret values: ARNs/host are compared
# privately, account IDs are masked, runner output is allowlisted on the runner.
#
#   EXPECT_ACCT=<12 digits> APPROVED_SHA=<full sha> \
#     EXPECT_MIGRATIONS=013,014,015 bash docs/is404/bootstrap-migrations.sh <phase>
#   phases: g0 snapshot bundle runner prepare grant precheck bootstrap verify
#           revoke-master appboot cleanup deploy smoke revert-policy
#           rollback status
#
# deploy refuses to run unless every earlier phase left a passed-gate stamp
# bound to this release (label + bundle sha256), see stamp()/need() (AWS-03).
set -euo pipefail
umask 077
export AWS_PROFILE="${AWS_PROFILE:-srca}" AWS_REGION=ap-southeast-2 AWS_DEFAULT_REGION=ap-southeast-2 AWS_PAGER="" TZ=America/Denver
: "${EXPECT_ACCT:?set EXPECT_ACCT (the srca account id)}"
: "${APPROVED_SHA:?set APPROVED_SHA (full origin/main sha approved for this run)}"

RUN_ID=${RUN_ID:-crm-013-015}
EXPECT_MIGRATIONS=${EXPECT_MIGRATIONS:-013,014,015}
EXPECT_BEFORE=${EXPECT_BEFORE:-12}
EXPECT_AFTER=${EXPECT_AFTER:-15}
PREV_LABEL=${PREV_LABEL:-srca-30efa09-20261201120737}
PREV_REF=${PREV_REF:-30efa09}
SNAP_PREFIX=${SNAP_PREFIX:-srca-db-pre-013}
SNAP_PURPOSE=${SNAP_PURPOSE:-pre-migration-013-015}
NEW_TABLES=${NEW_TABLES:-inquiry_contacts,inquiry_note_revisions,email_outbox,crm_followups}
NEW_SEQUENCES=${NEW_SEQUENCES:-inquiry_note_revisions_id_seq,email_outbox_id_seq,crm_followups_id_seq}

W=${W:-$HOME/.srca-work/$RUN_ID}; mkdir -p "$W"; chmod 700 "$W"
LOG=${LOG:-$HOME/.srca-work/status/crm-deploy-log.md}
mkdir -p "$(dirname "$LOG")"
STATE=$W/state.env; touch "$STATE"; chmod 600 "$STATE"
# shellcheck disable=SC1090
source "$STATE"
REPO=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
APP=srca ENV=srca-prod DB=srca-db
ROLE=${ROLE:-srca-temp-$RUN_ID} TAGK=srca-temp TAGV=${TAGV:-$RUN_ID}
SUBNET=subnet-05768f4f818acdc36 APPSG=sg-0c927f707bf655a39 RUNNER_SG=${RUNNER_SG:-sg-08c2a84f86b53a4b6} VPC=vpc-077ce199d817f3709
MASK="s/${EXPECT_ACCT}/<ACCT>/g"   # mask the real account id only (labels/snapshot ids also hold 12+ digit runs)

log(){ printf -- '- %s %s\n' "$(date '+%Y-%m-%d %H:%M:%S %Z')" "$*" | sed -E "$MASK" | tee -a "$LOG"; }
die(){ log "NO-GO [$PHASE]: $*"; exit 1; }
st(){ grep -v "^$1=" "$STATE" > "$STATE.tmp" || true; printf '%s=%q\n' "$1" "$2" >> "$STATE.tmp"; mv "$STATE.tmp" "$STATE"; eval "$1=\$2"; }
q(){ aws "$@" 2>"$W/err" || { sed -E "$MASK" "$W/err" >&2; return 1; }; }
notfound(){ grep -qE 'NoSuchEntity|NotFound|does not exist|404' "$W/err"; }

# Resolve EXPECT_MIGRATIONS (e.g. "013,014,015" or full filenames) into a comma-separated list of filenames in app/src/db/migrations.
resolve_migrations(){
  EXPECT_MIGRATIONS="$EXPECT_MIGRATIONS" python3 - "$REPO/app/src/db/migrations" <<'PY'
import os, sys
mdir = sys.argv[1]
files = sorted(f for f in os.listdir(mdir) if f.endswith('.sql'))
tokens = [t.strip() for t in os.environ['EXPECT_MIGRATIONS'].split(',') if t.strip()]
resolved = []
for t in tokens:
    if t.endswith('.sql'):
        matches = [f for f in files if f == t]
    else:
        matches = [f for f in files if f.startswith(t + '_')]
    if len(matches) != 1:
        sys.stderr.write(f"Could not uniquely resolve migration token '{t}': {matches}\n")
        sys.exit(1)
    resolved.append(matches[0])
print(",".join(resolved))
PY
}
EXPECT_FILES=$(resolve_migrations)
EXPECT_DELTA=$(python3 -c 'import sys; print(len([x for x in sys.argv[1].split(",") if x]))' "$EXPECT_FILES")

# Passed-gate stamps (AWS-03): written only AFTER a phase's assertions pass, bound to
# this release (LABEL + bundle sha256). Re-running a runner-chain phase voids the
# stamps of every later phase in the chain. deploy requires all of them.
STAMPS=$W/stamps; touch "$STAMPS"; chmod 600 "$STAMPS"
CHAIN="runner prepare grant precheck bootstrap verify revoke-master appboot cleanup deploy smoke"
stamp(){
  local p=$1 after=0 x
  for x in $CHAIN; do
    if [ "$after" = 1 ]; then grep -v "^$x " "$STAMPS" > "$STAMPS.tmp" || true; mv "$STAMPS.tmp" "$STAMPS"; fi
    [ "$x" = "$p" ] && after=1
  done
  grep -v "^$p " "$STAMPS" > "$STAMPS.tmp" || true; mv "$STAMPS.tmp" "$STAMPS"
  echo "$p ${LABEL:-pre} ${BUNDLE_SHA256:-pre} $(date +%s)" >> "$STAMPS"
}
need(){  # need <phase...>: each must carry this release's label + sha256 (g0/snapshot: run before the bundle existed)
  local p
  for p in "$@"; do
    case "$p" in g0|snapshot) grep -qE "^$p [^ ]+ [^ ]+ " "$STAMPS" || die "missing passed-gate stamp '$p'";;
      *) grep -q "^$p $LABEL $BUNDLE_SHA256 " "$STAMPS" || die "missing passed-gate stamp '$p' for $LABEL";; esac
  done
}

main_ok(){  # the release is origin/main's app/: APPROVED_SHA must be on main and app/ tree identical (docs-only merges are fine)
  git -C "$REPO" fetch -q origin main
  git -C "$REPO" merge-base --is-ancestor "$APPROVED_SHA" origin/main \
    && [ "$(git -C "$REPO" rev-parse "$APPROVED_SHA:app")" = "$(git -C "$REPO" rev-parse origin/main:app)" ]
}
pin_sha(){  # prevent SHA drift on resume: if state SHA is set and differs from APPROVED_SHA, require identical app/ tree and keep bundle SHA
  if [ -n "${SHA:-}" ] && [ "$SHA" != "$APPROVED_SHA" ]; then
    local t_state t_app
    t_state=$(git -C "$REPO" rev-parse "$SHA:app")
    t_app=$(git -C "$REPO" rev-parse "$APPROVED_SHA:app")
    [ "$t_state" = "$t_app" ] || die "state SHA ${SHA:0:7} app/ tree (${t_state:0:7}) differs from APPROVED_SHA ${APPROVED_SHA:0:7} (${t_app:0:7})"
    log "main ${APPROVED_SHA:0:7} has identical app/ tree ${t_state:0:7}; keeping bundle source SHA ${SHA:0:7}"
  elif [ -z "${SHA:-}" ]; then
    st SHA "$APPROVED_SHA"
  fi
}
no_temp_leftovers(){  # live check: no temp runner instance, role, or instance profile remains
  local n
  n=$(q ec2 describe-instances --filters Name=tag:$TAGK,Values=$TAGV Name=instance-state-name,Values=pending,running,stopping,stopped --query 'length(Reservations)')
  [ "$n" = 0 ] || die "leftover temp instance"
  if aws iam get-role --role-name "$ROLE" >/dev/null 2>"$W/err"; then die "leftover temp role"; else notfound || die "iam error"; fi
  if aws iam get-instance-profile --instance-profile-name "$ROLE" >/dev/null 2>"$W/err"; then die "leftover temp profile"; else notfound || die "iam error"; fi
}
ebext_unchanged(){  # Immutable fails if .ebextensions changes option_settings/Resources relative to live PREV_REF
  local ref=$1
  diff -q <(git -C "$REPO" show "$PREV_REF:app/.ebextensions/01_node.config" | grep -v '^[[:space:]]*#') \
          <(git -C "$REPO" show "$ref:app/.ebextensions/01_node.config" | grep -v '^[[:space:]]*#') >/dev/null
}
s3_verify_zip(){  # verify both self-declared Metadata.sha256 AND actual S3 ETag == local zip MD5 (single-part PUT)
  local key=$1 zip=$2 expect_sha=$3 s3_sha s3_etag local_md5 local_sha
  [ -f "$zip" ] || die "local bundle missing: $zip"
  local_sha=$(shasum -a 256 "$zip" | cut -d' ' -f1)
  [ "$local_sha" = "$expect_sha" ] || die "local zip sha256 mismatch for $zip"
  local_md5=$(md5 -q "$zip")
  read -r s3_sha s3_etag < <(q s3api head-object --bucket "$BUCKET" --key "$key" --query '[Metadata.sha256, ETag]' --output text)
  s3_etag=${s3_etag//\"/}
  [ "$s3_sha" = "$expect_sha" ] || die "S3 metadata sha256 mismatch for $key"
  [ "$s3_etag" = "$local_md5" ] || die "S3 ETag ($s3_etag) != local MD5 ($local_md5) for $key"
}
targets(){  # resolve and pin every production target; values never printed
  local acct; acct=$(q sts get-caller-identity --query Account --output text)
  [ "$acct" = "$EXPECT_ACCT" ] || die "wrong account"
  MASTER_ARN=$(q rds describe-db-instances --db-instance-identifier $DB --query 'DBInstances[0].MasterUserSecret.SecretArn' --output text)
  DB_HOST=$(q rds describe-db-instances --db-instance-identifier $DB --query 'DBInstances[0].Endpoint.Address' --output text)
  APP_ARN=$(q secretsmanager describe-secret --secret-id srca/app --query ARN --output text)
  BUCKET=elasticbeanstalk-ap-southeast-2-$EXPECT_ACCT
}
check_eb_env(){  # assert EB env matches RDS/secrets, DB_SECRET_ARN absent, EMAIL_DISPATCH_ENABLED off
  q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV \
    --query 'ConfigurationSettings[0].OptionSettings[?Namespace==`aws:elasticbeanstalk:application:environment`].[OptionName,Value]' --output json \
  | A="$APP_ARN" H="$DB_HOST" python3 -c '
import json,os,sys
e=dict(json.load(sys.stdin))
ok={
  "DB_HOST": e.get("DB_HOST")==os.environ["H"],
  "DB_NAME": e.get("DB_NAME")=="srca",
  "DB_PORT": e.get("DB_PORT")=="5432",
  "APP_SECRET_ARN": e.get("APP_SECRET_ARN")==os.environ["A"],
  "DB_SECRET_ARN_absent": "DB_SECRET_ARN" not in e,
  "EMAIL_DISPATCH_ENABLED_off": e.get("EMAIL_DISPATCH_ENABLED") != "true",
}
print("EB targets match RDS/secrets (DB_SECRET_ARN absent, email dispatch off):", ok)
sys.exit(0 if all(ok.values()) else 1)' || die "EB env does not match expected DB/secrets/flags"
}

ssm_run(){  # ssm_run <name> <body-file>: run as bash on the runner, allowlisted output, require Success/0
  local name=$1 body=$2 cid st rc i
  python3 - "$body" > "$W/$name.params.json" <<'PY'
import json, sys
allow = r"^(OK |FAIL|PREPARE|PRECHECK|VERIFY|GRANTS|APPBOOT|PROCS|applying |Done\.|Database is up|seeding |--- bootstrap|migrations applied|role srca_app|seed accounts|\[preflight\]|\[bootstrap\] failed|\[db\] connected|\[srca\] listening|bundle\.zip: OK|npm (ERR|error) code)"
body = open(sys.argv[1]).read()
run = ["set -uo pipefail", "main() {", "set -euo pipefail", body, "}",
       "main 2>&1 | grep -E --line-buffered '" + allow + "'", "rc=${PIPESTATUS[0]}", "echo \"EXIT $rc\"", "exit $rc"]
lines = ["cat > /root/srca-step.sh <<'SRCA_EOF'"] + "\n".join(run).splitlines() + ["SRCA_EOF", "exec bash /root/srca-step.sh"]
print(json.dumps({"commands": lines, "executionTimeout": ["1500"]}))
PY
  cid=$(q ssm send-command --instance-ids "$IID" --document-name AWS-RunShellScript --comment "srca $RUN_ID $name" \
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
export EXPECT_FILES="__EXPECT_FILES__" NEW_TABLES="__NEW_TABLES__" NEW_SEQUENCES="__NEW_SEQUENCES__" EXPECT_AFTER="__EXPECT_AFTER__"
MASTER=__MASTER_ARN__
cd /opt/srca/app 2>/dev/null || true'
render(){  # render <name> <<body ; writes $W/<name>.body with placeholders filled (file holds ARNs: 600, deleted in cleanup)
  { printf '%s\n' "$HEADER"; cat; } \
    | sed -e "s|__DB_HOST__|$DB_HOST|g" -e "s|__APP_ARN__|$APP_ARN|g" -e "s|__MASTER_ARN__|$MASTER_ARN|g" \
          -e "s|__BUNDLE_S3__|s3://$BUCKET/$KEY|g" -e "s|__BUNDLE_SHA256__|$BUNDLE_SHA256|g" \
          -e "s|__EXPECT_FILES__|$EXPECT_FILES|g" -e "s|__NEW_TABLES__|$NEW_TABLES|g" \
          -e "s|__NEW_SEQUENCES__|$NEW_SEQUENCES|g" -e "s|__EXPECT_AFTER__|$EXPECT_AFTER|g" > "$W/$1.body"
  chmod 600 "$W/$1.body"
}

# Read-only DB check as the master (node, in memory). Prints booleans/counts only.
PRECHECK_JS='DB_SECRET_ARN="$MASTER" node - <<'"'"'JS'"'"'
const bcrypt = require("bcrypt"); const { Client } = require("pg");
const { masterConfig, readAppSecret } = require("./src/config/loadSecrets");
const expectFiles = process.env.EXPECT_FILES.split(",").filter(Boolean);
(async () => {
  const c = new Client(await masterConfig()); await c.connect();
  const s = await readAppSecret();
  const one = async (sql, p = []) => (await c.query(sql, p)).rows[0];
  const fp = async (k, v) => { const r = await one("SELECT fingerprint FROM srca_ops.bootstrap_state WHERE state_key = $1", [k]); return Boolean(r && v && await bcrypt.compare(String(v), r.fingerprint)); };
  const rows = (await c.query("SELECT filename FROM schema_migrations")).rows.map((x) => x.filename);
  const have = new Set(rows);
  const r = await one(`SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = $1) AS app_role,
      to_regprocedure($2) IS NOT NULL AS fn`, ["srca_app", "public.applied_migrations()"]);
  r.applied = rows.length;
  r.present = expectFiles.filter((f) => have.has(f));
  r.missing = expectFiles.filter((f) => !have.has(f));
  r.app_pw_same = await fp("app_role_password:srca_app", s.DB_APP_PASSWORD);
  r.seed_pw_same = await fp("seed_password", s.SEED_PASSWORD);
  console.log("PRECHECK " + JSON.stringify(r)); await c.end();
})().catch((e) => { console.log("FAIL precheck: " + (e.code || e.name)); process.exit(1); });
JS'

PHASE=${1:?phase}
case "$PHASE" in
g0)
  targets
  main_ok || die "origin/main's app/ differs from APPROVED_SHA (or APPROVED_SHA is not on main)"
  read -r s h hs v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,HealthStatus,VersionLabel]' --output text)
  [ "$s $h $hs $v" = "Ready Green Ok $PREV_LABEL" ] || die "env not Ready/Green/Ok on $PREV_LABEL ($s $h $hs $v)"
  [ "$(q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV --query 'ConfigurationSettings[0].OptionSettings[?OptionName==`DeploymentPolicy`].Value|[0]' --output text)" = AllAtOnce ] || die "deployment policy changed"
  [ "$(q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV --query 'ConfigurationSettings[0].OptionSettings[?OptionName==`HealthCheckPath`].Value|[0]' --output text)" = /health ] || die "HealthCheckPath is not /health"
  check_eb_env
  [ -n "$MASTER_ARN" ] && [ "$MASTER_ARN" != None ] || die "could not resolve RDS MasterUserSecret.SecretArn"
  [ "$(q rds describe-db-instances --db-instance-identifier $DB --query 'DBInstances[0].DBInstanceStatus' --output text)" = available ] || die "RDS not available"
  [ "$(q rds describe-db-instances --db-instance-identifier $DB --query 'DBInstances[0].DBSubnetGroup.VpcId' --output text)" = $VPC ] || die "RDS VPC mismatch"
  [ "$(q ec2 describe-subnets --subnet-ids $SUBNET --query 'Subnets[0].VpcId' --output text)" = $VPC ] || die "subnet VPC mismatch"
  no_temp_leftovers
  q s3api head-bucket --bucket "$BUCKET" >/dev/null || die "EB bucket missing (will not create one)"
  pin_sha; log "G0 PASS: env Ready/Green/Ok $PREV_LABEL, AllAtOnce, /health, DB_SECRET_ARN absent, EMAIL_DISPATCH_ENABLED off, targets pinned, RDS available, no leftovers, sha ${SHA:0:7}"; stamp g0 ;;
snapshot)
  targets; [ -z "${SNAP:-}" ] && st SNAP "$SNAP_PREFIX-$(date +%Y%m%d%H%M)"
  if ! aws rds describe-db-snapshots --db-snapshot-identifier "$SNAP" >/dev/null 2>"$W/err"; then
    notfound || die "rds error"
    q rds create-db-snapshot --db-instance-identifier $DB --db-snapshot-identifier "$SNAP" --tags "Key=purpose,Value=$SNAP_PURPOSE" >/dev/null
    log "snapshot $SNAP creating"
  fi
  for i in 1 2 3 4 5 6; do aws rds wait db-snapshot-available --db-snapshot-identifier "$SNAP" 2>/dev/null && break; done
  [ "$(q rds describe-db-snapshots --db-snapshot-identifier "$SNAP" --query 'DBSnapshots[0].[Status,Encrypted]' --output text)" = "available	True" ] || die "snapshot not available+encrypted"
  log "G1 PASS: snapshot $SNAP available, encrypted"; stamp snapshot ;;
bundle)
  targets; [ -n "${SHA:-}" ] || die "run g0 first"
  if [ -z "${LABEL:-}" ]; then st LABEL "srca-${SHA:0:7}-$(date +%Y%m%d%H%M%S)"; fi
  st KEY "srca/$LABEL.zip"
  rm -rf "$W/build" && mkdir -p "$W/build/app"
  git -C "$REPO" archive "$SHA:app" | tar -x -C "$W/build/app"; rm -rf "$W/build/app/tests"
  ( cd "$W/build/app" && rm -f "$W/$LABEL.zip" && zip -qrX "$W/$LABEL.zip" . )
  [ -x "$W/build/app/.platform/hooks/predeploy/01_db_preflight.sh" ] || die "predeploy hook not executable"
  [ -x "$W/build/app/.platform/hooks/postdeploy/02_email_dispatch.sh" ] || die "postdeploy hook not executable"
  for mf in $(echo "$EXPECT_FILES" | tr ',' ' '); do
    [ "$(unzip -l "$W/$LABEL.zip" | grep -c "migrations/$mf")" = 1 ] || die "$mf missing from bundle"
  done
  [ "$(ls "$W/build/app/src/db/migrations" | wc -l | tr -d ' ')" = "$EXPECT_AFTER" ] || die "bundle migration count != $EXPECT_AFTER"
  local_sha=$(shasum -a 256 "$W/$LABEL.zip" | cut -d' ' -f1)
  if aws s3api head-object --bucket "$BUCKET" --key "$KEY" >/dev/null 2>"$W/err"; then
    s3_verify_zip "$KEY" "$W/$LABEL.zip" "$local_sha"
  else
    notfound || die "s3 error"
    q s3api put-object --bucket "$BUCKET" --key "$KEY" --body "$W/$LABEL.zip" --if-none-match '*' --metadata "sha256=$local_sha,git-sha=$SHA" >/dev/null
    s3_verify_zip "$KEY" "$W/$LABEL.zip" "$local_sha"
  fi
  st BUNDLE_SHA256 "$local_sha"
  log "bundle $LABEL sha256=$BUNDLE_SHA256 uploaded (non-overwriting) to EB bucket"; stamp bundle ;;
runner)
  targets; [ -n "${KEY:-}" ] || die "run bundle first"
  T="Key=$TAGK,Value=$TAGV"
  printf '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},"Action":"sts:AssumeRole"}]}' > "$W/trust.json"
  printf '{"Version":"2012-10-17","Statement":[{"Sid":"ReadBundle","Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::%s/%s"}]}' "$BUCKET" "$KEY" > "$W/pol-bundle.json"
  aws iam get-role --role-name "$ROLE" >/dev/null 2>&1 || q iam create-role --role-name "$ROLE" --assume-role-policy-document "file://$W/trust.json" --max-session-duration 3600 --tags "$T" >/dev/null
  q iam attach-role-policy --role-name "$ROLE" --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
  q iam put-role-policy --role-name "$ROLE" --policy-name "$RUN_ID" --policy-document "file://$W/pol-bundle.json"
  aws iam get-instance-profile --instance-profile-name "$ROLE" >/dev/null 2>&1 || q iam create-instance-profile --instance-profile-name "$ROLE" --tags "$T" >/dev/null
  [ "$(q iam get-instance-profile --instance-profile-name "$ROLE" --query 'length(InstanceProfile.Roles)')" = 1 ] || q iam add-role-to-instance-profile --instance-profile-name "$ROLE" --role-name "$ROLE"
  log "temp role/profile $ROLE ready (SSM core + bundle read only; NO secrets yet)"
  if [ -z "${IID:-}" ]; then
    [ -n "${CTOKEN:-}" ] || st CTOKEN "srca-$RUN_ID-$(date +%s)"
    AMI=$(q ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)
    for i in 1 2 3 4 5 6; do   # instance profile propagation
      if out=$(aws ec2 run-instances --client-token "$CTOKEN" --image-id "$AMI" --instance-type t3.micro \
        --subnet-id $SUBNET --security-group-ids "$RUNNER_SG" --associate-public-ip-address --iam-instance-profile Name="$ROLE" \
        --metadata-options HttpTokens=required,HttpPutResponseHopLimit=1,HttpEndpoint=enabled \
        --block-device-mappings 'DeviceName=/dev/xvda,Ebs={VolumeSize=8,VolumeType=gp3,Encrypted=true,DeleteOnTermination=true}' \
        --instance-initiated-shutdown-behavior terminate --user-data $'#!/bin/bash\nshutdown -h +120' \
        --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$ROLE},{Key=$TAGK,Value=$TAGV}]" "ResourceType=volume,Tags=[{Key=$TAGK,Value=$TAGV}]" \
        --query 'Instances[0].InstanceId' --output text 2>"$W/err"); then st IID "$out"; break; fi
      grep -q 'Invalid IAM Instance Profile' "$W/err" || die "run-instances: $(sed -E "$MASK" "$W/err")"
      aws iam wait instance-profile-exists --instance-profile-name "$ROLE"; python3 -c 'import time;time.sleep(10)'
    done
    [ -n "${IID:-}" ] || die "run-instances never accepted the profile"
  fi
  log "runner $IID launched (t3.micro, $SUBNET, $RUNNER_SG, IMDSv2, no key)"
  aws ec2 wait instance-running --instance-ids "$IID"
  for i in $(seq 1 30); do
    p=$(aws ssm describe-instance-information --filters Key=InstanceIds,Values="$IID" --query 'InstanceInformationList[0].PingStatus' --output text 2>/dev/null || true)
    [ "$p" = Online ] && break; aws ec2 wait instance-running --instance-ids "$IID"; python3 -c 'import time;time.sleep(20)'
  done
  [ "$p" = Online ] || die "runner not Online in SSM"
  log "G2 PASS: runner Online in SSM"; stamp runner ;;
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
  grep -q '^bundle.zip: OK' "$W/prepare.out" && grep -q "PREPARE OK .*migrations=$EXPECT_AFTER" "$W/prepare.out" || die "prepare output not as expected"
  log "prepare PASS (deps installed with NO secret access; $EXPECT_AFTER migrations in bundle)"; stamp prepare ;;
grant)
  targets
  printf '{"Version":"2012-10-17","Statement":[{"Sid":"ReadBundle","Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::%s/%s"},{"Sid":"ReadTwoSecrets","Effect":"Allow","Action":"secretsmanager:GetSecretValue","Resource":["%s","%s"]}]}' \
    "$BUCKET" "$KEY" "$MASTER_ARN" "$APP_ARN" > "$W/pol-secrets.json"; chmod 600 "$W/pol-secrets.json"
  q iam put-role-policy --role-name "$ROLE" --policy-name "$RUN_ID" --policy-document "file://$W/pol-secrets.json"
  python3 -c 'import time;time.sleep(20)'   # IAM propagation
  log "temp role may now read the master + app secret (only for precheck/bootstrap/verify)"; stamp grant ;;
precheck)
  targets; printf '%s\n' "$PRECHECK_JS" | render precheck
  ssm_run precheck "$W/precheck.body"
  line=$(grep '^PRECHECK ' "$W/precheck.out" | sed 's/^PRECHECK //')
  st PRECHECK_BEFORE "$line"
  EXPECT_BEFORE="$EXPECT_BEFORE" EXPECT_FILES="$EXPECT_FILES" python3 -c '
import json, os, sys
r = json.loads(sys.argv[1])
want_missing = [x for x in os.environ["EXPECT_FILES"].split(",") if x]
ok = (r["applied"] == int(os.environ["EXPECT_BEFORE"])
      and r["present"] == []
      and r["missing"] == want_missing
      and r["app_role"] and r["fn"] and r["app_pw_same"] and r["seed_pw_same"])
sys.exit(0 if ok else 1)' "$line" \
    || die "precheck: DB not in expected state (want $EXPECT_BEFORE applied, $EXPECT_FILES pending, app/seed passwords unchanged) $line"
  log "precheck PASS: $line -> bootstrap will apply only $EXPECT_FILES + grants; app role password and seed accounts untouched"; stamp precheck ;;
bootstrap)
  targets; render bootstrap <<'B'
DB_SECRET_ARN="$MASTER" npm run db:bootstrap --silent
B
  [ -z "${BOOTSTRAPPED:-}" ] || die "bootstrap already ran once in this run (no repeat writes; use verify/precheck)"
  need g0 snapshot bundle prepare grant precheck
  [ -n "${SNAP:-}" ] && [ "$(q rds describe-db-snapshots --db-snapshot-identifier "$SNAP" --query 'DBSnapshots[0].[Status,Encrypted]' --output text)" = $'available\tTrue' ] \
    || die "pre-migration snapshot ${SNAP:-unset} not available+encrypted"
  st BOOTSTRAPPED started; ssm_run bootstrap "$W/bootstrap.body"
  o="$W/bootstrap.out"
  for mf in $(echo "$EXPECT_FILES" | tr ',' ' '); do
    grep -q "^applying $mf" "$o" || die "bootstrap did not log applying $mf (see $o)"
  done
  grep -q "^migrations applied: $EXPECT_DELTA$" "$o" && grep -q '^role srca_app: unchanged$' "$o" \
    && grep -q '^seed accounts: unchanged' "$o" || die "bootstrap summary not as expected (see $o)"
  st BOOTSTRAPPED done; log "G3 PASS: bootstrap applied $EXPECT_FILES ($EXPECT_DELTA migrations) only; role unchanged; seed accounts unchanged"; stamp bootstrap ;;
verify)
  targets; { printf '%s\n' "$PRECHECK_JS"; cat <<'B'; } | render verify
DB_SECRET_ARN="$MASTER" node - <<'JS'
const { Client } = require("pg"); const { masterConfig } = require("./src/config/loadSecrets");
const tables = process.env.NEW_TABLES.split(",").filter(Boolean);
const seqs = process.env.NEW_SEQUENCES.split(",").filter(Boolean);
const expectAfter = Number(process.env.EXPECT_AFTER);
(async () => {
  const c = new Client(await masterConfig()); await c.connect();
  const fnInfo = (await c.query(`SELECT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.applied_migrations()'::regprocedure) AS secdef,
     has_function_privilege('srca_app', 'public.applied_migrations()', 'EXECUTE') AS app_exec,
     has_schema_privilege('srca_app', 'public', 'CREATE') AS can_create_public,
     (SELECT count(*)::int FROM public.applied_migrations()) AS fn_rows`)).rows[0];
  const tblGrants = {};
  let grantsOk = Boolean(fnInfo.secdef && fnInfo.app_exec && !fnInfo.can_create_public && fnInfo.fn_rows === expectAfter);
  for (const t of tables) {
    const owner = (await c.query("SELECT tableowner FROM pg_tables WHERE schemaname = 'public' AND tablename = $1", [t])).rows[0]?.tableowner;
    const privs = (await c.query("SELECT privilege_type FROM information_schema.role_table_grants WHERE grantee = 'srca_app' AND table_schema = 'public' AND table_name = $1 ORDER BY privilege_type", [t])).rows.map(r => r.privilege_type);
    tblGrants[t] = { owner_is_app: owner === "srca_app", privs };
    if (owner === "srca_app" || privs.join(",") !== "DELETE,INSERT,SELECT,UPDATE") grantsOk = false;
  }
  const seqGrants = {};
  for (const s of seqs) {
    const r = (await c.query(`SELECT has_sequence_privilege('srca_app', format('public.%I', $1::text), 'USAGE') AS usage,
      has_sequence_privilege('srca_app', format('public.%I', $1::text), 'SELECT') AS sel,
      has_sequence_privilege('srca_app', format('public.%I', $1::text), 'UPDATE') AS upd`, [s])).rows[0];
    seqGrants[s] = r;
    if (!r.usage || !r.sel || r.upd) grantsOk = false;
  }
  console.log("VERIFY " + JSON.stringify({ ...fnInfo, grantsOk }));
  console.log("GRANTS " + JSON.stringify({ tables: tblGrants, sequences: seqGrants }));
  await c.end();
  process.exit(grantsOk ? 0 : 2);
})().catch((e) => { console.log("FAIL verify: " + (e.code || e.name)); process.exit(1); });
JS
env -u DB_SECRET_ARN npm run db:preflight --silent
B
  ssm_run verify "$W/verify.body"
  line=$(grep '^PRECHECK ' "$W/verify.out" | sed 's/^PRECHECK //')
  gline=$(grep '^GRANTS ' "$W/verify.out" | sed 's/^GRANTS //')
  st GRANTS_SUMMARY "$gline"
  EXPECT_AFTER="$EXPECT_AFTER" EXPECT_FILES="$EXPECT_FILES" python3 -c '
import json, os, sys
r = json.loads(sys.argv[1])
want = [x for x in os.environ["EXPECT_FILES"].split(",") if x]
ok = (r["applied"] == int(os.environ["EXPECT_AFTER"])
      and r["present"] == want
      and r["missing"] == []
      and r["fn"] and r["app_pw_same"] and r["seed_pw_same"])
sys.exit(0 if ok else 1)' "$line" || die "post-state wrong: $line"
  grep -q "schema up to date ($EXPECT_AFTER migrations)" "$W/verify.out" || die "preflight as srca_app did not pass"
  log "G4 PASS: ledger $EXPECT_AFTER incl. $EXPECT_FILES; srca_app grants verified (SELECT/INSERT/UPDATE/DELETE only, no TRUNCATE/DDL/ownership; seq USAGE+SELECT only); preflight as srca_app passes"
  log "G4 GRANTS: $gline"
  log "G5 PASS (idempotency, read-only): 0 pending, role + seed fingerprints match -> a 2nd bootstrap would be a no-op"; stamp verify ;;
revoke-master)
  targets
  printf '{"Version":"2012-10-17","Statement":[{"Sid":"ReadBundle","Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::%s/%s"},{"Sid":"ReadAppSecret","Effect":"Allow","Action":"secretsmanager:GetSecretValue","Resource":"%s"}]}' \
    "$BUCKET" "$KEY" "$APP_ARN" > "$W/pol-app.json"
  q iam put-role-policy --role-name "$ROLE" --policy-name "$RUN_ID" --policy-document "file://$W/pol-app.json"
  python3 -c 'import time;time.sleep(15)'
  render revoke-verify <<'B'
if out=$(aws secretsmanager get-secret-value --secret-id "$MASTER" --query ARN --output text 2>&1); then
  echo "FAIL master-still-readable"
  exit 1
elif printf '%s' "$out" | grep -qiE 'AccessDenied|not authorized'; then
  echo "OK master-denied"
else
  echo "FAIL master-check-unexpected-error"
  exit 1
fi
B
  ssm_run revoke-verify "$W/revoke-verify.body"
  grep -q '^OK master-denied$' "$W/revoke-verify.out" || die "master-secret revocation not verified on runner"
  log "master-secret read removed and verified AccessDenied on runner (app secret only, like the web role)"; stamp revoke-master ;;
appboot)
  targets; render appboot <<'B'
unset MASTER
PORT=8099 TRUST_PROXY=1 MFA_ENFORCED=false FORCE_HTTPS=false node server.js > /tmp/app.log 2>&1 & pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
code=000; for i in $(seq 1 30); do code=$(curl --max-time 15 -s -o /tmp/h.json -w '%{http_code}' http://127.0.0.1:8099/health || true); [ "$code" = 200 ] && break; sleep 1; done
[ "$code" = 200 ] || { echo "APPBOOT health=$code"; exit 1; }
node - <<'JS'
const { readAppSecret } = require("./src/config/loadSecrets");
const base = "http://127.0.0.1:8099";
const cookies = new Map();
async function req(p, { method = "GET", form } = {}) {
  const headers = { "x-forwarded-proto": "https" };
  if (cookies.size) headers.cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  let body;
  if (form) {
    headers["content-type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(form).toString();
  }
  const res = await fetch(base + p, { method, headers, body, redirect: "manual", signal: AbortSignal.timeout(15000) });
  for (const line of res.headers.getSetCookie()) {
    const pair = line.split(";")[0];
    const i = pair.indexOf("=");
    cookies.set(pair.slice(0, i), pair.slice(i + 1));
  }
  return { status: res.status, loc: res.headers.get("location") || "", text: await res.text() };
}
(async () => {
  const uCrm = await req("/admin/crm");
  const uFu = await req("/admin/follow-ups");
  const s = await readAppSecret();
  cookies.clear();
  const lf = await req("/login");
  const csrf = (/name="_csrf" value="([^"]+)"/.exec(lf.text) || [])[1];
  const login = await req("/login", { method: "POST", form: { _csrf: csrf, email: "admin@srca.life", password: String(s.SEED_PASSWORD || "") } });
  const res = {
    unauth_crm: `${uCrm.status}:${uCrm.loc}`,
    unauth_fu: `${uFu.status}:${uFu.loc}`,
    login: `${login.status}:${login.loc}`,
    crm: null, detail: null, contacts: null, email: null, followups: null, logout: null
  };
  if (login.status === 303 && login.loc === "/admin") {
    const crm = await req("/admin/crm");
    res.crm = crm.status;
    const m = /href="\/admin\/crm\/(\d+)"/.exec(crm.text);
    const id = m ? m[1] : null;
    if (id) {
      res.detail = (await req(`/admin/crm/${id}`)).status;
      res.contacts = (await req(`/admin/crm/${id}/contacts`)).status;
      res.email = (await req(`/admin/crm/${id}/email`)).status;
    } else {
      res.detail = "no-rows"; res.contacts = "no-rows"; res.email = "no-rows";
    }
    res.followups = (await req("/admin/follow-ups")).status;
    const logoutCsrf = (/name="_csrf" value="([^"]+)"/.exec(crm.text) || [])[1];
    if (logoutCsrf) res.logout = (await req("/logout", { method: "POST", form: { _csrf: logoutCsrf } })).status;
  }
  console.log("APPBOOT " + JSON.stringify(res));
  const ok = uCrm.status === 302 && uCrm.loc === "/login" && uFu.status === 302 && uFu.loc === "/login"
    && (res.crm === 200 || login.loc.startsWith("/mfa/"))
    && (res.crm !== 200 || (res.followups === 200 && (res.detail === 200 || res.detail === "no-rows") && (res.contacts === 200 || res.contacts === "no-rows") && (res.email === 200 || res.email === "no-rows")));
  process.exit(ok ? 0 : 2);
})().catch((e) => { console.log("FAIL appboot: " + (e.code || e.name)); process.exit(1); });
JS
grep -E '^\[(srca|db)\]' /tmp/app.log | grep -vi pass | head -3 || true
echo "APPBOOT health=$code"
B
  ssm_run appboot "$W/appboot.body"
  grep -q 'APPBOOT health=200' "$W/appboot.out" || die "new release did not boot"
  crm_line=$(grep '^APPBOOT {' "$W/appboot.out" | sed 's/^APPBOOT //')
  st APPBOOT_CRM "$crm_line"
  log "G6 PASS: new release boots as srca_app against prod DB, /health 200, CRM checks: $crm_line"; stamp appboot ;;
cleanup)
  if [ -n "${IID:-}" ]; then
    aws ec2 terminate-instances --instance-ids "$IID" >/dev/null 2>"$W/err" || notfound || die "terminate failed"
    aws ec2 wait instance-terminated --instance-ids "$IID" || die "instance not terminated"
  fi
  aws iam remove-role-from-instance-profile --instance-profile-name "$ROLE" --role-name "$ROLE" 2>"$W/err" || notfound || die "iam"
  aws iam delete-instance-profile --instance-profile-name "$ROLE" 2>"$W/err" || notfound || die "iam"
  aws iam detach-role-policy --role-name "$ROLE" --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore 2>"$W/err" || notfound || die "iam"
  aws iam delete-role-policy --role-name "$ROLE" --policy-name "$RUN_ID" 2>"$W/err" || notfound || die "iam"
  aws iam delete-role --role-name "$ROLE" 2>"$W/err" || notfound || die "iam"
  rm -f "$W"/*.body "$W"/*.params.json "$W"/pol-*.json "$W/trust.json"
  aws iam get-role --role-name "$ROLE" >/dev/null 2>"$W/err" && die "role still exists"; notfound || die "iam error"
  aws iam get-instance-profile --instance-profile-name "$ROLE" >/dev/null 2>"$W/err" && die "profile still exists"; notfound || die "iam error"
  [ -z "${IID:-}" ] || [ "$(q ec2 describe-instances --instance-ids "$IID" --query 'Reservations[0].Instances[0].State.Name' --output text)" = terminated ] || die "instance not terminated"
  [ "$(q ec2 describe-volumes --filters Name=tag:$TAGK,Values=$TAGV --query 'length(Volumes)')" = 0 ] || die "temp volume left"
  [ "$(q ec2 describe-instances --filters Name=tag:$TAGK,Values=$TAGV Name=instance-state-name,Values=pending,running,stopping,stopped --query 'length(Reservations)')" = 0 ] || die "temp instance alive"
  left=$(q resourcegroupstaggingapi get-resources --tag-filters Key=$TAGK,Values=$TAGV --query 'ResourceTagMappingList[].ResourceARN' --output text | tr '\t' '\n' | grep -v ":instance/${IID:-none}$" || true)
  for arn in $left; do   # the tag index lags ~1 h: a listed volume/instance that EC2 says is gone/terminated is fine
    case "$arn" in
      *:volume/*) aws ec2 describe-volumes --volume-ids "${arn##*/}" >/dev/null 2>"$W/err" || { grep -q InvalidVolume.NotFound "$W/err" && continue; } ;;
      *:instance/*) [ "$(aws ec2 describe-instances --instance-ids "${arn##*/}" --query 'Reservations[0].Instances[0].State.Name' --output text 2>/dev/null || true)" = terminated ] && continue ;;
    esac
    die "tagged resource remains: $(echo "$arn" | sed -E "$MASK")"
  done
  log "G7 PASS: runner $IID terminated; temp role, policy, profile, volume gone; nothing tagged $TAGK=$TAGV remains (terminated instance may linger in the tag index)"; stamp cleanup ;;
deploy)
  targets
  need g0 snapshot bundle runner prepare grant precheck bootstrap verify revoke-master appboot cleanup
  [ "${BOOTSTRAPPED:-}" = done ] || die "bootstrap not done"
  no_temp_leftovers
  main_ok || die "origin/main's app/ moved away from APPROVED_SHA"
  pin_sha
  ebext_unchanged "$SHA" || die ".ebextensions/01_node.config non-comment content changed since $PREV_REF (blocks Immutable)"
  s3_verify_zip "$KEY" "$W/$LABEL.zip" "$BUNDLE_SHA256"
  # Confirm backup/rollback version (currently live PREV_LABEL) is registered & PROCESSED.
  prev_vs=$(q elasticbeanstalk describe-application-versions --application-name $APP --version-labels "$PREV_LABEL" --query 'ApplicationVersions[0].Status' --output text)
  [ "$prev_vs" = PROCESSED ] || die "backup version $PREV_LABEL not PROCESSED ($prev_vs)"
  log "backup version $PREV_LABEL confirmed registered + PROCESSED (additive migrations $EXPECT_MIGRATIONS are backwards-compatible with it)"
  if ! aws elasticbeanstalk describe-application-versions --application-name $APP --version-labels "$LABEL" --query 'ApplicationVersions[0].VersionLabel' --output text 2>/dev/null | grep -qx "$LABEL"; then
    q elasticbeanstalk create-application-version --application-name $APP --version-label "$LABEL" \
      --description "origin/main ${SHA:0:7} sha256 ${BUNDLE_SHA256:0:16} (migrations $EXPECT_MIGRATIONS applied)" --source-bundle "S3Bucket=$BUCKET,S3Key=$KEY" --process >/dev/null
  fi
  vs=PROCESSING; for i in $(seq 1 40); do
    vs=$(q elasticbeanstalk describe-application-versions --application-name $APP --version-labels "$LABEL" --query 'ApplicationVersions[0].Status' --output text)
    [ "$vs" = PROCESSING ] || break; python3 -c 'import time;time.sleep(5)'; done
  [ "$vs" = PROCESSED ] || die "version $LABEL status $vs"
  cfg=$(q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV --output json)
  python3 -c '
import json,sys
o={(x["Namespace"],x["OptionName"]):x.get("Value") for x in json.load(sys.stdin)["ConfigurationSettings"][0]["OptionSettings"]}
chk={"policy AllAtOnce/Immutable": o.get(("aws:elasticbeanstalk:command","DeploymentPolicy")) in ("AllAtOnce","Immutable"),
 "instance profile": o.get(("aws:autoscaling:launchconfiguration","IamInstanceProfile"))=="aws-elasticbeanstalk-ec2-role",
 "2 instance subnets": len((o.get(("aws:ec2:vpc","Subnets")) or "").split(","))==2,
 "AppSg on instances": "sg-0c927f707bf655a39" in (o.get(("aws:autoscaling:launchconfiguration","SecurityGroups")) or ""),
 "public IP": o.get(("aws:ec2:vpc","AssociatePublicIpAddress"))=="true",
 "health checks honored": o.get(("aws:elasticbeanstalk:command","IgnoreHealthCheck"))=="false",
 "health check /health": o.get(("aws:elasticbeanstalk:environment:process:default","HealthCheckPath"))=="/health",
 "enhanced health": o.get(("aws:elasticbeanstalk:healthreporting:system","SystemType"))=="enhanced"}
print("immutable preconditions:",chk); sys.exit(0 if all(chk.values()) else 1)' <<<"$cfg" || die "immutable preconditions not met"
  cur_policy=$(python3 -c 'import json,sys; o={(x["Namespace"],x["OptionName"]):x.get("Value") for x in json.load(sys.stdin)["ConfigurationSettings"][0]["OptionSettings"]}; print(o.get(("aws:elasticbeanstalk:command","DeploymentPolicy"),""))' <<<"$cfg")
  [ "$(q elasticbeanstalk validate-configuration-settings --application-name $APP --environment-name $ENV \
      --option-settings Namespace=aws:elasticbeanstalk:command,OptionName=DeploymentPolicy,Value=Immutable --query 'length(Messages[?Severity==`error`])')" = 0 ] || die "Immutable rejected by validate-configuration-settings"
  tg=$(q elasticbeanstalk describe-environment-resources --environment-name $ENV --query 'EnvironmentResources.LoadBalancers[0].Name' --output text)
  [ "$(q elbv2 describe-target-groups --load-balancer-arn "$tg" --query 'length(TargetGroups)')" -ge 1 ] || die "no target group on the env ALB"
  read -r s h v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,VersionLabel]' --output text)
  [ "$s $h $v" = "Ready Green $PREV_LABEL" ] || die "env changed since G0 ($s $h $v)"
  check_eb_env
  old_ids=$(q elasticbeanstalk describe-environment-resources --environment-name $ENV --query 'EnvironmentResources.Instances[].Id' --output text | tr '\t' ' ')
  [ -n "$old_ids" ] || die "could not resolve current EB instance ID"
  st OLD_INSTANCE_IDS "$old_ids"
  [ -n "${PRIOR_POLICY:-}" ] || st PRIOR_POLICY "$cur_policy"
  st DEPLOY_START "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  q elasticbeanstalk update-environment --environment-name $ENV --version-label "$LABEL" \
    --option-settings Namespace=aws:elasticbeanstalk:command,OptionName=DeploymentPolicy,Value=Immutable --query '[Status,VersionLabel]' --output text \
    || die "update-environment rejected; nothing changed"
  st POLICY_SET Immutable
  st POLICY_HONORED unknown
  log "update-environment -> $LABEL with DeploymentPolicy=Immutable (old instance=$OLD_INSTANCE_IDS; waiting for policy event)"
  for i in $(seq 1 24); do
    ev=$(q elasticbeanstalk describe-events --environment-name $ENV --start-time "$DEPLOY_START" --query 'Events[].Message' --output text)
    if printf '%s\n' "$ev" | grep -qi 'Immutable deployment policy enabled'; then
      st POLICY_HONORED y
      log "EB confirmed: Immutable deployment policy enabled (POLICY_HONORED=y)"
      break
    elif printf '%s\n' "$ev" | grep -qiE 'All at Once|Deploying new version to instance|Environment update completed'; then
      st POLICY_HONORED n
      log "POLICY_HONORED n (in-place AllAtOnce of main); keeping wait (do not abort mid-deploy)"
      break
    fi
    python3 -c 'import time;time.sleep(10)'
  done
  for i in 1 2 3; do aws elasticbeanstalk wait environment-updated --environment-names $ENV && break; done
  read -r s h hs v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,HealthStatus,VersionLabel]' --output text)
  q elasticbeanstalk describe-events --environment-name $ENV --start-time "$DEPLOY_START" --query 'Events[].[EventDate,Severity,Message]' --output text \
    | sort | sed -E "$MASK" | tee "$W/deploy-events.txt"
  st DEPLOY_END "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  if [ "${POLICY_HONORED:-unknown}" != y ] && grep -qi 'Immutable deployment policy enabled' "$W/deploy-events.txt"; then
    st POLICY_HONORED y
  elif [ "${POLICY_HONORED:-unknown}" != y ]; then
    st POLICY_HONORED n
    log "POLICY_HONORED n (in-place AllAtOnce of main; Immutable event not observed)"
  fi
  grep -qE $'\t(ERROR|FATAL)\t' "$W/deploy-events.txt" && die "ERROR events during deploy (run: rollback)"
  grep -Fq 'Environment update completed successfully.' "$W/deploy-events.txt" || die "missing 'Environment update completed successfully.' event (run: rollback)"
  [ "$s $h $v" = "Ready Green $LABEL" ] || die "env after deploy: $s $h $hs $v (run: rollback)"
  new_ids=$(q elasticbeanstalk describe-environment-resources --environment-name $ENV --query 'EnvironmentResources.Instances[].Id' --output text | tr '\t' ' ')
  st NEW_INSTANCE_IDS "$new_ids"
  inst_count=$(wc -w <<<"$new_ids" | tr -d ' ')
  if [ "$POLICY_HONORED" = y ]; then
    [ "$inst_count" = 1 ] && [ "$new_ids" != "$OLD_INSTANCE_IDS" ] || { st POLICY_HONORED n; die "Immutable event logged but instance ID did not replace cleanly (old=$OLD_INSTANCE_IDS new=$new_ids)"; }
    log "G8 PASS: srca-prod Ready/Green/$hs on $LABEL via Immutable (policy-honored:y; instance $OLD_INSTANCE_IDS -> $NEW_INSTANCE_IDS); no ERROR events"
  else
    log "G8 PASS: srca-prod Ready/Green/$hs on $LABEL (policy-honored:n, in-place AllAtOnce; instance $OLD_INSTANCE_IDS -> $NEW_INSTANCE_IDS); no ERROR events"
  fi
  stamp deploy ;;
revert-policy)
  targets
  need deploy smoke
  [ "${POLICY_SET:-}" = Immutable ] || die "policy was not changed by this run"
  read -r s h v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,VersionLabel]' --output text)
  [ "$s $h $v" = "Ready Green $LABEL" ] || die "new version not Green ($s $h $v); not reverting"
  cur_pol=$(q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV --query 'ConfigurationSettings[0].OptionSettings[?OptionName==`DeploymentPolicy`].Value|[0]' --output text)
  if [ "$cur_pol" = "${PRIOR_POLICY:-AllAtOnce}" ]; then
    st POLICY_REVERTED n
    log "DeploymentPolicy already ${PRIOR_POLICY:-AllAtOnce} (did not stick at env level); env Ready/Green on $LABEL"
    exit 0
  fi
  t0=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  q elasticbeanstalk update-environment --environment-name $ENV \
    --option-settings Namespace=aws:elasticbeanstalk:command,OptionName=DeploymentPolicy,Value="${PRIOR_POLICY:-AllAtOnce}" --query 'Status' --output text \
    || die "update-environment rejected during policy revert"
  for i in 1 2 3; do aws elasticbeanstalk wait environment-updated --environment-names $ENV && break; done
  q elasticbeanstalk describe-events --environment-name $ENV --start-time "$t0" --query 'Events[].[EventDate,Severity,Message]' --output text | sort | sed -E "$MASK" | tee "$W/revert-events.txt"
  grep -qE $'\t(ERROR|FATAL)\t' "$W/revert-events.txt" && die "ERROR events during policy revert"
  [ "$(q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV --query 'ConfigurationSettings[0].OptionSettings[?OptionName==`DeploymentPolicy`].Value|[0]' --output text)" = "${PRIOR_POLICY:-AllAtOnce}" ] || die "policy not reverted"
  read -r s h v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,VersionLabel]' --output text)
  [ "$s $h $v" = "Ready Green $LABEL" ] || die "env after revert: $s $h $v"
  st POLICY_REVERTED y; log "DeploymentPolicy reverted to ${PRIOR_POLICY:-AllAtOnce}; env Ready/Green on $LABEL" ;;
smoke)
  targets; need deploy
  pass=0; total=0; failed_checks=""
  chk(){ total=$((total+1)); if [ "$2" = "$3" ]; then pass=$((pass+1)); log "smoke PASS $1 ($2)"; else failed_checks="${failed_checks:+$failed_checks, }$1"; log "smoke FAIL $1 (got $2, want $3)"; fi; }
  for p in /health / /login /field/; do chk "GET $p" "$(curl --max-time 15 -s -o /dev/null -w '%{http_code}' "https://srca.life$p" || echo 000)" 200; done
  for ap in /admin /admin/crm /admin/follow-ups; do
    chk "GET $ap (unauthenticated -> login)" "$(curl --max-time 15 -s -o /dev/null -w '%{http_code} %{redirect_url}' "https://srca.life$ap" | sed -E 's#https://srca.life##' || echo err)" "302 /login"
  done
  chk "http -> https" "$(curl --max-time 15 -s -o /dev/null -w '%{http_code} %{redirect_url}' http://srca.life/ || echo err)" "301 https://srca.life:443/"
  chk "EB Ready/Green + label" "$(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,VersionLabel]' --output text)" "Ready	Green	$LABEL"
  env_flags=$(q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV \
    --query 'ConfigurationSettings[0].OptionSettings[?Namespace==`aws:elasticbeanstalk:application:environment`].[OptionName,Value]' --output json \
    | python3 -c 'import json,sys; e=dict(json.load(sys.stdin)); print("ok" if ("DB_SECRET_ARN" not in e and e.get("EMAIL_DISPATCH_ENABLED") != "true") else "bad")')
  chk "EB env: DB_SECRET_ARN absent & EMAIL_DISPATCH_ENABLED off" "$env_flags" ok
  ( cd "$REPO/app" && env -u SMOKE_EMAIL -u SMOKE_PASSWORD BASE_URL=https://srca.life npm run smoke --silent ) > "$W/smoke.txt" 2>&1 && r=ok || r=fail
  chk "npm run smoke (no sign-in; may create a CSRF session row)" "$r" ok
  ms(){ python3 -c 'import sys,datetime;print(int(datetime.datetime.strptime(sys.argv[1],"%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc).timestamp()*1000))' "$1"; }
  hooks=$(q logs filter-log-events --log-group-name /aws/elasticbeanstalk/$ENV/var/log/eb-hooks.log --start-time "$(ms "$DEPLOY_START")" --filter-pattern "\"schema up to date ($EXPECT_AFTER migrations)\"" --query 'length(events)')
  chk "eb-hooks: preflight 'schema up to date ($EXPECT_AFTER migrations)'" "$([ "$hooks" -ge 1 ] && echo yes || echo no)" yes
  errs=$(q logs filter-log-events --log-group-name /aws/elasticbeanstalk/$ENV/var/log/web.stdout.log --start-time "$(ms "$DEPLOY_START")" --filter-pattern '?ERROR ?FATAL ?Unhandled' --query 'length(events)')
  chk "web.stdout ERROR lines since deploy" "$errs" 0
  lbname=$(q elasticbeanstalk describe-environment-resources --environment-name $ENV --query 'EnvironmentResources.LoadBalancers[0].Name' --output text)
  lbarn=$(q elbv2 describe-load-balancers --load-balancer-arns "$lbname" --query 'LoadBalancers[0].LoadBalancerArn' --output text 2>/dev/null || q elbv2 describe-load-balancers --names "$lbname" --query 'LoadBalancers[0].LoadBalancerArn' --output text)
  dim=${lbarn#*:loadbalancer/}
  metric(){ q cloudwatch get-metric-statistics --namespace AWS/ApplicationELB --metric-name "$1" --dimensions Name=LoadBalancer,Value="$dim" \
     --start-time "$2" --end-time "$3" --period 60 --statistics Sum --query 'sum(Datapoints[].Sum)' --output text | sed 's/None/0/;s/\.0$//'; }
  reqs=0; now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  for i in $(seq 1 10); do
    now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
    reqs=$(metric RequestCount "$DEPLOY_END" "$now")
    [ "${reqs:-0}" -gt 0 ] && break
    if [ "$i" -lt 10 ]; then
      curl --max-time 15 -s -o /dev/null https://srca.life/health || true
      python3 -c 'import time;time.sleep(30)'
    fi
  done
  st SMOKE_REQS "${reqs:-0}"
  e5=$(( $(metric HTTPCode_ELB_5XX_Count "$DEPLOY_END" "$now") + $(metric HTTPCode_Target_5XX_Count "$DEPLOY_END" "$now") ))
  w5=$(( $(metric HTTPCode_ELB_5XX_Count "$DEPLOY_START" "$now") + $(metric HTTPCode_Target_5XX_Count "$DEPLOY_START" "$now") ))
  chk "ALB requests seen after deploy (metrics are live)" "$([ "${SMOKE_REQS:-0}" -gt 0 ] && echo yes || echo no)" yes
  chk "ALB 5xx after deploy finished" "$e5" 0
  st FIVEXX_AFTER "$e5"; st FIVEXX_WINDOW "$w5"; st SMOKE "$pass/$total"; st FAILED_SMOKE "$failed_checks"
  log "5xx during the deploy window (Immutable: no restart expected): $w5 (reported, not hidden); after: $e5; requests after: $SMOKE_REQS"
  log "smoke $pass/$total"
  [ "$pass" = "$total" ] || die "smoke failed ($failed_checks)"
  stamp smoke ;;
rollback)
  targets
  for i in 1 2 3; do aws elasticbeanstalk wait environment-updated --environment-names $ENV && break; done
  read -r s h v < <(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Status,Health,VersionLabel]' --output text)
  cur_pol=$(q elasticbeanstalk describe-configuration-settings --application-name $APP --environment-name $ENV --query 'ConfigurationSettings[0].OptionSettings[?OptionName==`DeploymentPolicy`].Value|[0]' --output text)
  hc=$(curl --max-time 15 -s -o /dev/null -w '%{http_code}' https://srca.life/health || echo 000)
  log "rollback check: env $s/$h version $v, DeploymentPolicy=$cur_pol, https://srca.life/health $hc"
  if [ "$v" = "$PREV_LABEL" ] && [ "$hc" = 200 ] && { [ "$h" = Green ] || [ "$h" = Yellow ]; }; then
    log "Immutable deploy failed and discarded new instances; previous $PREV_LABEL still serving healthy. NOT redeploying."
    exit 0
  fi
  if [ "$v" = "${LABEL:-}" ] && [ "$hc" = 200 ] && { [ "$h" = Green ] || [ "$h" = Yellow ]; }; then
    if grep -q "^smoke $LABEL $BUNDLE_SHA256 " "$STAMPS"; then
      log "healthy new version $LABEL serving with passing smoke: NOT redeploying."; exit 0
    fi
    log "NEW VERSION LIVE, SMOKE FAILED (${FAILED_SMOKE:-unknown checks})"
  fi
  if [ "${ROLLBACK_TO_PREV:-0}" != 1 ]; then
    log "STOP and ask Parker before deploying $PREV_LABEL (set ROLLBACK_TO_PREV=1 once approved)"
    exit 1
  fi
  q elasticbeanstalk update-environment --environment-name $ENV --version-label "$PREV_LABEL" \
    --option-settings Namespace=aws:elasticbeanstalk:command,OptionName=DeploymentPolicy,Value=Immutable --query '[Status,VersionLabel]' --output text \
    || die "update-environment rejected during rollback to $PREV_LABEL"
  log "rollback issued -> $PREV_LABEL with Immutable"
  for i in 1 2 3; do aws elasticbeanstalk wait environment-updated --environment-names $ENV && break; done
  q elasticbeanstalk describe-events --environment-name $ENV --max-items 20 --query 'Events[].[EventDate,Severity,Message]' --output text | sed -E "$MASK" | tee -a "$W/rollback-events.txt"
  log "after rollback: $(q elasticbeanstalk describe-environments --environment-names $ENV --query 'Environments[0].[Health,VersionLabel]' --output text) /health $(curl --max-time 15 -s -o /dev/null -w '%{http_code}' https://srca.life/health || echo 000); STOP and report to Parker" ;;
status) sed -E "$MASK" "$STATE" ;;
*) die "unknown phase" ;;
esac
