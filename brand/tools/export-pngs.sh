#!/usr/bin/env bash
# Export the brand PNGs from the SVG masters. Never hand-edit exports/.
#   ./brand/tools/export-pngs.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$DIR/exports"

# full lockup (the master)
for size in 1024 512 256; do
  inkscape "$DIR/logo-master.svg" --export-type=png \
    --export-filename="$DIR/exports/logo-${size}.png" -w "$size" -h "$size" >/dev/null 2>&1
  echo "exports/logo-${size}.png"
done

# favicon variant (orb + coast only)
for size in 32 16; do
  inkscape "$DIR/favicon.svg" --export-type=png \
    --export-filename="$DIR/exports/favicon-${size}.png" -w "$size" -h "$size" >/dev/null 2>&1
  echo "exports/favicon-${size}.png"
done

# tiktok app icon (1024 square, medium variant — master crop or dedicated file)
inkscape "$DIR/logo-master.svg" --export-type=png \
  --export-filename="$DIR/exports/tiktok-icon-1024.png" -w 1024 -h 1024 >/dev/null 2>&1
echo "exports/tiktok-icon-1024.png"

echo "done — files in brand/exports/"
