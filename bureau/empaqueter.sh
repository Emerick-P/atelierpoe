#!/bin/bash
# Fabrique la version Windows à télécharger, à partir de bureau/app (lancer la construction avant).
#   bash bureau/empaqueter.sh [dossier de sortie]
set -e
ICI="$(cd "$(dirname "$0")" && pwd)"; SORTIE="$(mkdir -p "${1:-$ICI/../tests/electron/sortie}" && cd "${1:-$ICI/../tests/electron/sortie}" && pwd)"
V=$(node -p "require('$ICI/app/package.json').version"); E=$(node -p "require('$ICI/../tests/electron/node_modules/electron/package.json').version")
[ "$V" = "$(node -p "require('$ICI/socle/package.json').version")" ] || { echo "bureau/app n'est pas à jour : reconstruis d'abord." >&2; exit 1; }
ZIP="electron-v$E-win32-x64.zip"; URL="https://github.com/electron/electron/releases/download/v$E"; CACHE="$SORTIE/electron"; mkdir -p "$CACHE"
[ -f "$CACHE/$ZIP" ] || curl -fsSL -o "$CACHE/$ZIP" "$URL/$ZIP"
curl -fsSL "$URL/SHASUMS256.txt" | grep " \*\?$ZIP\$" | (cd "$CACHE" && sha256sum -c -)
cd "$ICI/../tests/electron"; ELECTRON_V="$E" ELECTRON_ZIP="$CACHE" SORTIE="$SORTIE" node pack.mjs
D="$SORTIE/Etabli PoE2-win32-x64"; cp "$ICI/LISEZMOI.txt" "$ICI/LICENCES.txt" "$D/"; chmod -R u+w "$D"
rm -rf "$SORTIE/Etabli-PoE2" "$SORTIE/Etabli-PoE2-$V-windows.zip"; mv "$D" "$SORTIE/Etabli-PoE2"
rm -f "$SORTIE"/maj*; node "$ICI/paquet-maj.mjs" "$ICI/app" "$E" "$SORTIE"
cd "$SORTIE"; zip -qr "Etabli-PoE2-$V-windows.zip" Etabli-PoE2; sha256sum "Etabli-PoE2-$V-windows.zip"; ls -l "Etabli-PoE2-$V-windows.zip"
