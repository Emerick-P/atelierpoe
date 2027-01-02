#!/bin/bash
# Fabrique les fichiers du module Temple tirés de Temple Solver (MPL-2.0) : moteur.js, modeles.bin et les dessins.
#   bash temple/construire.sh            écrit dans bureau/modules/temple
#   bash temple/construire.sh --verifier compare seulement
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"; cd "$R"; M="$R/bureau/modules/temple"; T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
"$R/web/node_modules/.bin/esbuild" "$R/temple/moteur.mjs" --bundle --format=iife --global-name=Temple --charset=utf8 --target=chrome120 --log-level=error --outfile="$T/moteur.js" \
  --banner:js="/* Module Temple de L'Établi. Contient Temple Solver de HonorCodes, licence MPL-2.0. Voir MOTEUR.txt. */" \
  --footer:js='if (typeof module !== "undefined") module.exports = Temple;'
python3 -I "$R/temple/images.py" "$R/temple/temple-solver/images" "$T"
for f in moteur.js modeles.bin; do if [ "$1" = --verifier ]; then cmp "$T/$f" "$M/$f" && echo "$f identique"; else mkdir -p "$M"; cp "$T/$f" "$M/$f"; echo "$f écrit"; fi; done
[ "$1" = --verifier ] || { mkdir -p "$M/images"; cp "$R"/temple/temple-solver/images/*.webp "$M/images/"; }
