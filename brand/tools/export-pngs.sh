#!/usr/bin/env bash
# export-pngs.sh — regenerate the official logo exports from the masters.
#   standard: logo-master.svg (radial pop) → favicon, avatars, TikTok 1024
#   alternates: logo-vaporwave / logo-goldfoil / logo-gameboy @ 1024
# Never hand-edit exports/ — tune the masters, then re-run this.
#
# Usage:  ./brand/tools/export-pngs.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
EXPORTS="$DIR/exports"
INK="inkscape"
mkdir -p "$EXPORTS"

render() { # src out width height
  "$INK" "$1" --export-type=png --export-width="${3}" --export-height="${4:-$3}" --export-filename="$2"
}

# standard (radial pop) — transparent
render "$DIR/logo-master.svg"  "$EXPORTS/favicon-16.png"  16
render "$DIR/logo-master.svg"  "$EXPORTS/favicon-32.png"  32
render "$DIR/logo-master.svg"  "$EXPORTS/avatar-256.png"  256
render "$DIR/logo-master.svg"  "$EXPORTS/avatar-512.png"  512

# tiktok 1024: opaque composite on deep space (platforms want opaque icons)
"$INK" "$DIR/logo-master.svg" --export-type=png --export-width=1024 --export-height=1024 \
  --export-filename="$EXPORTS/_tiktok-alpha.png"
magick "$EXPORTS/_tiktok-alpha.png" -background '#0F0E17' -flatten "$EXPORTS/tiktok-1024.png"
rm -f "$EXPORTS/_tiktok-alpha.png"

# alternates @1024
for alt in vaporwave goldfoil gameboy; do
  render "$DIR/logo-$alt.svg" "$EXPORTS/logo-$alt-1024.png" 1024
done

echo "exports regenerated in $EXPORTS:"
ls "$EXPORTS"
