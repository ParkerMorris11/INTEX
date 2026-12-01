#!/bin/bash
# Opt-in EB postdeploy hook for the bounded email outbox dispatcher.
# Installs the cron job ONLY when EMAIL_DISPATCH_ENABLED is explicitly "true"
# in the EB environment properties. Otherwise removes any existing cron file
# (uninstall path) and exits 0.
# Each host uses flock; PostgreSQL leases serialize work across hosts.
set -euo pipefail

fail() { echo "[postdeploy] FAILED: $*" >&2; exit 1; }

GET_CONFIG="${EB_GET_CONFIG:-/opt/elasticbeanstalk/bin/get-config}"
CRON_FILE="${EMAIL_DISPATCH_CRON_FILE:-/etc/cron.d/srca-email-dispatch}"
LOG_FILE="${EMAIL_DISPATCH_LOG_FILE:-/var/log/srca-email-dispatch.log}"
CRON_USER="webapp"

NODE_BIN="$(command -v node)"
[[ "$NODE_BIN" =~ ^/[A-Za-z0-9/_.-]+$ ]] || fail "could not resolve node binary"

ENV_JSON="$("$GET_CONFIG" environment)" || fail "get-config environment exited with an error"
ENABLED="$(printf '%s' "$ENV_JSON" | "$NODE_BIN" -e '
  let s = "";
  process.stdin.on("data", (d) => (s += d)).on("end", () => {
    let vars;
    try { vars = JSON.parse(s); } catch (e) { console.error("environment is not valid JSON"); process.exit(1); }
    if (!vars || typeof vars !== "object" || Array.isArray(vars)) { console.error("environment is not a JSON object"); process.exit(1); }
    process.stdout.write(vars.EMAIL_DISPATCH_ENABLED === "true" ? "true" : "false");
  });')" || fail "could not read EB environment properties"

if [ "$ENABLED" != "true" ]; then
  rm -f "$CRON_FILE"
  exit 0
fi

touch "$LOG_FILE"
if [ "$(id -u)" -eq 0 ]; then
  chown "$CRON_USER:$CRON_USER" "$LOG_FILE"
fi
chmod 0640 "$LOG_FILE"

printf '%s\n' \
  'SHELL=/bin/bash' \
  'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' \
  "* * * * * $CRON_USER /usr/bin/flock -n /tmp/srca-email-dispatch.lock $NODE_BIN /var/app/current/scripts/dispatch-email-eb.js >> $LOG_FILE 2>&1" \
  > "$CRON_FILE"
chmod 0644 "$CRON_FILE"
