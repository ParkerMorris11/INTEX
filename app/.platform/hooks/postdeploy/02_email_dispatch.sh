#!/bin/bash
# Install only during an explicitly authorized deployment, after DB preflight.
# Each host uses flock; PostgreSQL leases serialize work across hosts.
set -euo pipefail
NODE_BIN="$(command -v node)"
[[ "$NODE_BIN" =~ ^/[A-Za-z0-9/_.-]+$ ]] || exit 1
printf '%s\n' \
  'SHELL=/bin/bash' \
  'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' \
  "* * * * * root /usr/bin/flock -n /var/lock/srca-email-dispatch.lock $NODE_BIN /var/app/current/scripts/dispatch-email-eb.js >> /var/log/srca-email-dispatch.log 2>&1" \
  > /etc/cron.d/srca-email-dispatch
chmod 0644 /etc/cron.d/srca-email-dispatch
