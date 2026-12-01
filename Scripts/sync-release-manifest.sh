#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MANIFEST="$ROOT/docs/release.json"
VERSION="$(awk -F'= ' '/MARKETING_VERSION/ {gsub(/;/, "", $2); print $2; exit}' "$ROOT/DiskCheck.xcodeproj/project.pbxproj" | tr -d ' "')"
BUILD="$(awk -F'= ' '/CURRENT_PROJECT_VERSION/ {gsub(/;/, "", $2); print $2; exit}' "$ROOT/DiskCheck.xcodeproj/project.pbxproj" | tr -d ' "')"
DMG="$ROOT/build/DiskCheck-${VERSION}.dmg"

if [[ ! -f "$DMG" ]]; then
  echo "DMG not found: $DMG" >&2
  exit 1
fi

SHA="$(shasum -a 256 "$DMG" | awk '{print $1}')"
DATE="$(date +%Y-%m-%d)"
FILENAME="$(basename "$DMG")"

python3 - "$MANIFEST" <<PY
import json, sys
path = sys.argv[1]
with open(path, encoding="utf-8") as f:
    data = json.load(f)
data["version"] = "$VERSION"
data["build"] = int("$BUILD")
data["released"] = "$DATE"
data["filename"] = "$FILENAME"
data["releaseAssetName"] = "$FILENAME"
data["sha256"] = "$SHA"
with open(path, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
    f.write("\n")
PY

echo "Updated $MANIFEST"