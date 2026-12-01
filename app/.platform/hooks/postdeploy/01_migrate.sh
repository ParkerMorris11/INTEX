#!/bin/bash
# Runs after every deploy on each instance: applies any NEW database migrations.
#
# Why here: RDS sits in private subnets with no public access, so we can't run
# migrations from a laptop. The web server is inside the VPC and can reach it.
#
# Safe to run on 2 instances at once: migrate.js takes a Postgres advisory lock
# and only applies numbered migrations that haven't run yet. It never loads seed
# data (seeding is done once, by hand, with `npm run seed`).
set -euo pipefail

APP_DIR=/var/app/current
cd "$APP_DIR"

# Platform hooks don't automatically get the EB environment properties, so load
# them (DATABASE_URL / PG* / PGSSL ...) into this shell. Node parses the JSON so
# values with spaces or quotes are handled safely.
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
echo "[postdeploy] running database migrations..."
npm run migrate --silent
echo "[postdeploy] migrations done."
