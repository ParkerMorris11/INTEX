#!/bin/bash
# Configuration changes (e.g. a new secret ARN) restart the app without a new
# deploy, so run the same database preflight first.
set -euo pipefail
exec bash "$(dirname "$0")/../../hooks/predeploy/01_db_preflight.sh"
