#!/usr/bin/env bash
set -euo pipefail

# Build a clean IS 403 submission ZIP from a committed git ref.
# Default ref is origin/main after a fetch. The archive comes from `git archive`
# (the committed tree), never from the working tree.
# Usage: bash scripts/make-submission-zip.sh [git-ref] [output-zip]

REF="${1:-origin/main}"
OUT="${2:-dist/INTEX-Team-4-07-IS403.zip}"
ROOT="$(git rev-parse --show-toplevel)"
case "$OUT" in /*) OUTPATH="$OUT" ;; *) OUTPATH="$ROOT/$OUT" ;; esac
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

if [ "$REF" = "origin/main" ]; then
  git -C "$ROOT" fetch origin main
fi
SHA="$(git -C "$ROOT" rev-parse --verify "$REF^{commit}")"

# Never append to an old archive: start from nothing.
mkdir -p "$(dirname "$OUTPATH")"
rm -f "$OUTPATH"

git -C "$ROOT" archive --format=tar "$SHA" | tar -x -C "$STAGE"

# Remove local, scratch, runtime and secret material. Keeps .env.example, tests/, docs/ and SQL.
rm -rf "$STAGE/app/node_modules" "$STAGE/app/.localpg" "$STAGE/app/uploads" \
       "$STAGE/dist" "$STAGE/tools/dashboard" \
       "$STAGE/docs/archive" "$STAGE/docs/build-plan" "$STAGE/docs/neon-review"
rm -f "$STAGE/docs/requirements.json" "$STAGE/docs/CHECKLIST.md"
find "$STAGE" -type d \( -name node_modules -o -name .git -o -name .localpg \) -prune -exec rm -rf {} +
find "$STAGE" -type f \( -name ".env" -o \( -name ".env.*" ! -name ".env.example" \) \
       -o -name "*.log" -o -name ".DS_Store" -o -name "*.pem" -o -name "*.key" \) -delete

# Exclusion check before zipping. This checks names only; it does not read file contents.
BAD="$(find "$STAGE" \( -name ".env" -o \( -name ".env.*" ! -name ".env.example" \) \
       -o -name "*.log" -o -name "*.pem" -o -name "*.key" -o -name node_modules \
       -o -name .git -o -name .localpg \) -print)"
for p in tools/dashboard docs/requirements.json docs/CHECKLIST.md; do
  if [ -e "$STAGE/$p" ]; then BAD="$BAD
$STAGE/$p"; fi
done
if [ -n "$BAD" ]; then
  echo "ERROR: excluded files found in staging tree:" >&2
  echo "$BAD" >&2
  exit 1
fi

(cd "$STAGE" && zip -qr "$OUTPATH" .)

# Check the finished archive too.
if unzip -Z1 "$OUTPATH" | grep -v '\.env\.example$' \
   | grep -E '(^|/)(\.env($|\.)|node_modules/|\.git/|\.localpg/|tools/dashboard/)|\.log$|\.pem$|\.key$|^docs/requirements\.json$|^docs/CHECKLIST\.md$' | grep -q .; then
  echo "ERROR: excluded files found in archive; deleting it" >&2
  rm -f "$OUTPATH"
  exit 1
fi

echo "Packaged commit $SHA (ref $REF)"
echo "Created $OUT"
unzip -l "$OUTPATH" | tail -n 3
