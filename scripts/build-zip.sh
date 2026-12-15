#!/usr/bin/env bash
# Builds dist/views-back-for-x-v<version>.zip for a GitHub Release.
# Needs only bash and zip. The version is read from manifest.json.
set -euo pipefail

cd "$(dirname "$0")/.."

VERSION=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' manifest.json | head -n 1)
NAME="views-back-for-x"
STAGE="dist/$NAME"
OUT="$NAME-v$VERSION.zip"

rm -rf dist
mkdir -p "$STAGE"
cp -R manifest.json src popup welcome icons LICENSE README.md "$STAGE/"

# The zip contains one folder, so "unzip -> Load unpacked -> pick that folder" just works.
(cd dist && zip -qr "$OUT" "$NAME")
rm -rf "$STAGE"

echo "Built dist/$OUT"
