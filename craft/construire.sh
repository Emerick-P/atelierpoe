#!/bin/bash
# Reconstruit bureau/modules/craft/moteur.js à partir de guide.ts, regles.ts et du moteur POE2HTC (AGPL-3.0).
#   bash craft/construire.sh            écrit moteur.js
#   bash craft/construire.sh --verifier compare seulement avec le moteur.js présent
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"; C="$R/bureau/modules/craft"; T="${CRAFT_SOURCES:-$(mktemp -d)}"; [ -n "$CRAFT_SOURCES" ] || trap 'rm -rf "$T"' EXIT
P="$T/dboire9/poe2_htc"; mkdir -p "$P" "$T/craft"; git init -q "$P"; git -C "$P" remote add origin https://github.com/Dboire9/POE2_HTC
git -C "$P" fetch -q --depth 1 origin 5268259a4c71beac64317bdf3e8c52d13d53f5da; git -C "$P" checkout -q FETCH_HEAD
cp "$C/guide.ts" "$C/regles.ts" "$R/craft/worker.ts" "$T/craft/"; cd "$T/craft"
"$R/web/node_modules/.bin/esbuild" worker.ts --bundle --format=iife --log-level=error --outfile=moteur.js \
  --banner:js="/* Assistant de craft de L'Établi. Contient le moteur POE2HTC de Dboire9, licence AGPL-3.0-only. Voir MOTEUR.txt. */"
if [ "$1" = --verifier ]; then diff moteur.js "$C/moteur.js" > "$T/d" && echo "moteur.js identique" || { head -20 "$T/d"; echo "différences : $(wc -l < "$T/d") lignes"; }
else cp moteur.js "$C/moteur.js"; echo "moteur.js écrit"; fi
