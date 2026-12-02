#!/usr/bin/env bash
set -euo pipefail

# Build a clean IS 403 submission ZIP from a named committed git ref (default: main).
# Usage: bash scripts/make-submission-zip.sh [git-ref] [output-zip]

REF="${1:-main}"
OUT="${2:-dist/INTEX-Team-4-07-IS403.zip}"
ROOT="$(git rev-parse --show-toplevel)"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

mkdir -p "$(dirname "$ROOT/$OUT")"
git -C "$ROOT" archive --format=tar "$REF" | tar -x -C "$STAGE"

# Exclude local/scratch/runtime clutter while keeping .env.example, tests/, docs/, and SQL.
rm -rf "$STAGE/app/node_modules" "$STAGE/app/.localpg" "$STAGE/app/uploads" \
       "$STAGE/dist" "$STAGE/tools/dashboard" \
       "$STAGE/docs/archive" "$STAGE/docs/build-plan" "$STAGE/docs/neon-review"
find "$STAGE" -name ".env" -o -name ".env.*" ! -name ".env.example" -delete
find "$STAGE" -name "*.log" -o -name ".DS_Store" -delete

# Secret & exclusion gate before zipping
if find "$STAGE" \( -name ".env" -o -name "node_modules" -o -name ".localpg" \) | grep -q .; then
  echo "ERROR: excluded files or directories found in staging tree" >&2
  exit 1
fi

(cd "$STAGE" && zip -qr "$ROOT/$OUT" .)
echo "Created $OUT from ref $REF ($(git -C "$ROOT" rev-parse --short "$REF"))"
unzip -l "$ROOT/$OUT" | tail -n 5
