#!/bin/bash
# Runs on each instance BEFORE the new version goes live: prepares the database
# (migrations, the srca_app role and grants, seed logins). See src/db/bootstrap.js.
#
# Why here: RDS has no public access, so this can't be run from a laptop. If it
# fails, the deploy fails and the new version is never started.
set -euo pipefail

# The app folder that contains this hook. During predeploy the new bundle is in
# /var/app/staging (/var/app/current is still the old version).
APP_DIR="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$APP_DIR"

# Platform hooks don't automatically get the EB environment properties, so load
# them (DB_HOST, DB_SECRET_ARN, APP_SECRET_ARN ...) into this shell. Node parses
# the JSON so values with spaces or quotes are handled safely.
eval "$(/opt/elasticbeanstalk/bin/get-config environment | node -e '
  const q = String.fromCharCode(39); // a single quote, written this way to survive shell quoting
  let s = "";
  process.stdin.on("data", (d) => (s += d)).on("end", () => {
    const vars = JSON.parse(s || "{}");
    for (const [k, v] of Object.entries(vars)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) continue;
      console.log("export " + k + "=" + q + String(v).split(q).join(q + "\\" + q + q) + q);
    }
  });')"
echo "[predeploy] database bootstrap in $APP_DIR ..."
npm run db:bootstrap --silent
echo "[predeploy] database bootstrap done."
