#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

command -v gh >/dev/null || { echo "brew install gh && gh auth login" >&2; exit 1; }

"$ROOT/Scripts/sync-release-manifest.sh"

VERSION="$(python3 -c "import json; print(json.load(open('docs/release.json'))['version'])")"
DMG="$ROOT/build/DiskCheck-${VERSION}.dmg"
TAG="v${VERSION}"
NOTES="$ROOT/docs/RELEASE_NOTES.md"

[[ -f "$NOTES" ]] || NOTES="$(mktemp)"

if gh release view "$TAG" >/dev/null 2>&1; then
  gh release upload "$TAG" "$DMG" "docs/release.json" --clobber
else
  gh release create "$TAG" "$DMG" "docs/release.json" \
    --title "DiskCheck ${VERSION}" \
    --notes-file "$NOTES"
fi

echo "https://github.com/lomanoff/DiskCheck/releases/tag/$TAG"