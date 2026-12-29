#!/bin/bash
# Joue les recettes du module Craft sur de vrais objets et compare le coût moyen au coût annoncé. Demande le réseau (POE2HTC).
#   bash tests/craft/rejouer.sh [cas,cas… ou hasard:nombre:graine] [secondes par cas]    attendu : recettes à revoir 0
set -e
R="$(cd "$(dirname "$0")/../.." && pwd)"; C="$R/bureau/modules/craft"; T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
CRAFT_SOURCES="$T" bash "$R/craft/construire.sh" --verifier; mkdir -p "$T/tests"; cp "$R/tests/craft/rejouer.ts" "$T/tests/"
"$R/web/node_modules/.bin/esbuild" "$T/tests/rejouer.ts" --bundle --platform=node --log-level=error --outfile="$T/r.js"
{ echo 'global.self=global;'; cat "$C/donnees.js"; echo; cat "$T/r.js"; } > "$T/tout.cjs"; node "$T/tout.cjs" "$@"
