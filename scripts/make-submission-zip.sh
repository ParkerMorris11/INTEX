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

# Remove local, scratch, runtime, heavy design-research dumps, and secret material.
# Keeps .env.example, tests/, docs/, SQL, and the public AWS RDS CA bundle.
rm -rf "$STAGE/app/node_modules" "$STAGE/app/.localpg" "$STAGE/app/uploads" \
       "$STAGE/dist" \
       "$STAGE/docs/archive" "$STAGE/docs/build-plan" \
       "$STAGE/docs/neon-baseline" "$STAGE/docs/neon-ui" \
       "$STAGE/docs/design/research" "$STAGE/docs/design/mockup-bf/_shots"
# Hero videos are about 170 MB. The live site serves its video from media.srca.life (CloudFront),
# so the hand-in leaves the .mp4 files out to stay small. The poster images stay.
find "$STAGE/site/media" "$STAGE/app/public/media" -type f -name "*.mp4" -delete 2>/dev/null || true

# Client material stays out of a class hand-in: meeting transcripts, the client
# photo catalogue and the text of client documents, and any draft client emails.
# The photos the site itself serves (under app/) are kept, or the app would not run.
rm -rf "$STAGE/docs/client-photos" "$STAGE/docs/client-emails" "$STAGE/docs/updates" \
       "$STAGE/docs/context/PRESENTATION_DECKS_DIGEST.md" \
       "$STAGE/docs/branding/brand-guide-v1/kit/docs/README.md"
find "$STAGE" -type f \( -iname "*transcript*" -o -iname "*client-email*" -o -iname "*client_email*" \) -delete
find "$STAGE" -type d \( -name node_modules -o -name .git -o -name .localpg \) -prune -exec rm -rf {} +
find "$STAGE" -type f \( -name ".env" -o \( -name ".env.*" ! -name ".env.example" \) \
       -o -name "*.log" -o -name ".DS_Store" \
       -o \( -name "*.pem" ! -path "$STAGE/app/certs/rds-ap-southeast-2-bundle.pem" \) \
       -o -name "*.key" \) -delete

# Exclusion check before zipping. This checks names only; it does not read file contents.
BAD="$(find "$STAGE" \( -name ".env" -o \( -name ".env.*" ! -name ".env.example" \) \
       -o -name "*.log" \
       -o \( -name "*.pem" ! -path "$STAGE/app/certs/rds-ap-southeast-2-bundle.pem" \) \
       -o -name "*.key" -o -name node_modules \
       -o -name .git -o -name .localpg \) -print)"
BAD="$BAD$(find "$STAGE" -type f \( -iname "*transcript*" -o -iname "*client-email*" -o -iname "*client_email*" \) -print)"
for p in docs/client-photos docs/client-emails docs/updates docs/context/PRESENTATION_DECKS_DIGEST.md docs/branding/brand-guide-v1/kit/docs/README.md; do
  if [ -e "$STAGE/$p" ]; then BAD="$BAD
$STAGE/$p"; fi
done
if [ -n "$BAD" ]; then
  echo "ERROR: excluded files found in staging tree:" >&2
  echo "$BAD" >&2
  exit 1
fi

# What the rubric line 403-13 asks to be inside: the code, .env.example, public RDS CA cert, and the docs.
# Rubric lines CL-A01 to CL-A05 also expect the brand package at the top level, in /brand/.
for need in app/package.json app/server.js app/.env.example app/certs/rds-ap-southeast-2-bundle.pem README.md AGENTS.md brand/README.md brand/svg brand/png brand/pdf brand/source/mark-master.svg docs/rubric docs/is402 docs/admin; do
  if [ ! -e "$STAGE/$need" ]; then
    echo "ERROR: $need is missing from the staging tree; the ZIP would be incomplete" >&2
    exit 1
  fi
done

(cd "$STAGE" && zip -qr "$OUTPATH" .)

# Check the finished archive too.
if unzip -Z1 "$OUTPATH" | grep -v '\.env\.example$' \
   | grep -v '^app/certs/rds-ap-southeast-2-bundle\.pem$' \
   | grep -E '(^|/)(\.env($|\.)|node_modules/|\.git/|\.localpg/)|\.log$|\.pem$|\.key$|^docs/client-photos/|^docs/client-emails/|^docs/updates/|^docs/context/PRESENTATION_DECKS_DIGEST\.md$|^docs/branding/brand-guide-v1/kit/docs/README\.md$' | grep -q .; then
  echo "ERROR: excluded files found in archive; deleting it" >&2
  rm -f "$OUTPATH"
  exit 1
fi

if ! unzip -Z1 "$OUTPATH" | grep -Fx 'app/certs/rds-ap-southeast-2-bundle.pem' >/dev/null; then
  echo "ERROR: public RDS CA bundle missing from archive; deleting it" >&2
  rm -f "$OUTPATH"
  exit 1
fi

if unzip -Z1 "$OUTPATH" | grep -i -E 'transcript|client[-_]email' | grep -q .; then
  echo "ERROR: a transcript or client email draft is in the archive; deleting it" >&2
  rm -f "$OUTPATH"
  exit 1
fi

echo "Packaged commit $SHA (ref $REF)"
echo "Created $OUT"
unzip -l "$OUTPATH" | tail -n 3
