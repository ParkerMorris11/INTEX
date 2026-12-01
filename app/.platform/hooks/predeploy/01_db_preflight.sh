#!/bin/bash
# Runs on each instance BEFORE the new version goes live: a read-only check, as
# the app role srca_app, that the database is reachable and has every migration
# in this bundle (src/db/preflight.js). It needs only APP_SECRET_ARN, never the
# RDS master secret, so the instance role must not be able to read that secret.
# Migrations/grants/seed logins are npm run db:bootstrap, run outside the web
# instance (README, "Deploy to AWS"). If this fails, the deploy fails and the new
# version is never started.
set -euo pipefail

fail() { echo "[predeploy] FAILED: $*" >&2; exit 1; }

# The app folder that contains this hook. During predeploy the new bundle is in
# /var/app/staging (/var/app/current is still the old version).
APP_DIR="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$APP_DIR"

# Platform hooks don't automatically get the EB environment properties, so load
# them (DB_HOST, APP_SECRET_ARN ...) into this shell. Each step is
# checked on its own: a failing get-config, or output that is not a JSON object,
# stops the deploy here instead of running the check with a half-empty
# environment. Node parses the JSON so values with spaces or quotes are safe.
# (EB_GET_CONFIG only exists so tests can point this at a fake.)
GET_CONFIG="${EB_GET_CONFIG:-/opt/elasticbeanstalk/bin/get-config}"
ENV_JSON="$("$GET_CONFIG" environment)" || fail "get-config environment exited with an error"
EXPORTS="$(printf '%s' "$ENV_JSON" | node -e '
  const q = String.fromCharCode(39); // a single quote, written this way to survive shell quoting
  let s = "";
  process.stdin.on("data", (d) => (s += d)).on("end", () => {
    let vars;
    try { vars = JSON.parse(s); } catch (e) { console.error("environment is not valid JSON"); process.exit(1); }
    if (!vars || typeof vars !== "object" || Array.isArray(vars)) { console.error("environment is not a JSON object"); process.exit(1); }
    for (const [k, v] of Object.entries(vars)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) continue;
      console.log("export " + k + "=" + q + String(v).split(q).join(q + "\\" + q + q) + q);
    }
  });')" || fail "could not read the EB environment properties"
eval "$EXPORTS"

for name in DB_HOST APP_SECRET_ARN; do
  [ -n "${!name:-}" ] || fail "$name is not set in the EB environment properties"
done

# The check never needs the master secret: keep its ARN out of this process.
unset DB_SECRET_ARN

echo "[predeploy] database preflight (app role) in $APP_DIR ..."
npm run db:preflight --silent
echo "[predeploy] database preflight passed."
