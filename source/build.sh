#!/bin/sh
# Assemble le jeu : index.html (aperçu) et dist/ (appli installable)
cd "$(dirname "$0")"
# (illustrations et sons : ART_V change seulement quand un fichier change)
OUT=${TMPDIR:-/tmp}/crucible-build.js
ARTV=$(cat assets/* sfx/* music/* 2>/dev/null | md5sum | cut -c1-8)
{ printf 'if (typeof window !== "undefined") { window.PAINT_META = '; cat art/paint.json; printf '; window.ART_V = "%s"; window.SFX_LIST = %s; }\n' "$ARTV" "$(ls sfx/*.mp3 2>/dev/null | sed 's#sfx/##;s#\.mp3##' | awk 'BEGIN{printf "["}{printf "%s\"%s\"", (NR>1?",":""), $0}END{printf "]"}')"; cat src/0*.js src/1*.js src/2*.js src/3*.js; } > $OUT && node --check $OUT || exit 1
PWAHEAD='<meta name="theme-color" content="#070504">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Crucible">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png?v=2">
<link rel="icon" type="image/png" href="favicon-64.png?v=2">'
{ echo "$PWAHEAD"; cat src/head.html src/body.html; echo "<script>"; cat $OUT; echo "</script>"; } > index.html
VER=$(md5sum $OUT src/head.html | md5sum | cut -c1-10)
rm -rf dist && mkdir -p dist
{ echo '<!doctype html><html lang="fr"><head><meta charset="utf-8">'
  echo '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">'
  echo "$PWAHEAD"; cat src/head.html; echo '</head><body>'; cat src/body.html
  echo '<script>window.FB_SW = 1;</script><script>'; cat $OUT; echo '</script></body></html>'; } > dist/index.html
cp pwa/manifest.webmanifest pwa/*.png dist/ 2>/dev/null
mkdir -p dist/assets dist/sfx dist/music && cp assets/*.webp dist/assets/ && cp sfx/*.mp3 dist/sfx/ && cp music/*.mp3 dist/music/
sed "s/__VERSION__/$VER/;s/__ART__/$ARTV/" pwa/sw.template.js > dist/sw.js
echo "build ok · $(wc -c < index.html) octets · v$VER"
