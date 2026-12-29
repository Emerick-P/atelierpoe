#!/bin/bash
# Met en place l'environnement de travail de L'Établi (Linux, Debian/Ubuntu).
#   bash installer.sh            interface, tests navigateur et Electron
#   bash installer.sh --moteur   en plus : Path of Building d'origine et LuaJIT, pour les tests de parité
# Les scripts utilisent des chemins fixes (/home/claude/poelab, /tmp/x_*.xml…) : ce script crée les liens.
set -e
ICI="$(cd "$(dirname "$0")" && pwd)"; mkdir -p /home/claude/ref /tmp/par/lj /tmp/par/52
lien() { if [ -e "$2" ] && [ ! -L "$2" ]; then echo "$2 existe déjà et n'est pas un lien : déplace-le d'abord." >&2; exit 1; fi; ln -sfn "$1" "$2"; }
lien "$ICI" /home/claude/poelab; lien "$ICI/tests/navigateur" /home/claude/e2e; lien "$ICI/tests/electron" /home/claude/eltest
cp "$ICI"/tests/builds-essai/*.xml "$ICI"/tests/parite/*.lua "$ICI"/tests/parite/cmp.py /tmp/
chmod +x "$ICI"/engine/build/enginenative "$ICI"/engine/*.sh "$ICI"/engine/tmp/run.sh
for d in web tests/navigateur tests/electron; do (cd "$ICI/$d" && npm ci --no-audit --no-fund); done
(cd "$ICI/tests/electron" && node node_modules/electron/install.js)  # npm peut bloquer ce téléchargement
(cd "$ICI/web" && npx tsc -p . && node build.mjs)
if [ "$1" = --moteur ]; then
  cd /home/claude/ref
  prend() { [ -d "$1/.git" ] || { git init -q "$1"; git -C "$1" remote add origin "$2"; }; git -C "$1" fetch -q --depth 1 origin "$3"; git -C "$1" checkout -q FETCH_HEAD; }
  prend pob https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2 60e8e7c4b761f12421c6b883e17cf6fa7a94ab65
  prend luajit https://github.com/LuaJIT/LuaJIT 2460b3ff93a1c955de3d62cfc825de7d68dc272e
  prend luautf8 https://github.com/starwing/luautf8 6edea8425e5a0f87256c17c941ce4e8085b13ec3
  make -s -C luajit XCFLAGS=-DLUAJIT_ENABLE_LUA52COMPAT
  mkdir -p luamods; gcc -O2 -shared -fPIC -Iluajit/src luautf8/lutf8lib.c -o luamods/lua-utf8.so
fi
echo "Prêt."
