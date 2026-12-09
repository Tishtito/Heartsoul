#!/usr/bin/env bash
# Build og-image.png (the picture shown when a link to any of the apps is shared) from the client's logo PDF.
# The square artwork is scaled to 630 px tall, centred on a 1200 x 630 card in the artwork's grey,
# with its left/right edges faded so the gold ribbons don't stop at a hard line.
# Usage: tools/og-image.sh path/to/logo.pdf [out.png]     (needs pdftoppm and ImageMagick 7)
set -euo pipefail
pdf="$1"; out="${2:-$(dirname "$0")/../og-image.png}"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
pdftoppm -r 300 -png -singlefile "$pdf" "$tmp/art"
magick "$tmp/art.png" -resize 630x630 "$tmp/sq.png"
magick -size 630x630 xc: -fx "min(min(i,629-i)/90,1)" "$tmp/mask.png"
magick "$tmp/sq.png" "$tmp/mask.png" -alpha off -compose CopyOpacity -composite "$tmp/sqa.png"
magick -size 1200x630 xc:'#DBDBDB' "$tmp/sqa.png" -gravity center -compose over -composite \
  -strip -depth 8 -define png:compression-level=9 "$out"
echo "wrote $out"
