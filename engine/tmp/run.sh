#!/bin/bash
# run.sh lj|52 script.lua  : exécute un script avec l'API sur LuaJIT (PoB d'origine) ou Lua 5.2 (version embarquée)
R=/home/claude/ref; H=/home/claude/poelab/engine
if [ "$1" = lj ]; then cd $R/pob/src; echo 'dofile("'$H'/tmp/pre.lua")' > /tmp/s.lua; echo "dofile('$2')" >> /tmp/s.lua
LUA_CPATH="$R/luamods/?.so" LUA_PATH="../runtime/lua/?.lua;../runtime/lua/?/init.lua;./?.lua;$R/luajit/src/?.lua" $R/luajit/src/luajit /tmp/s.lua
else cp $H/*.lua $H/build/pob/; cd $H/build/pob; echo 'dofile("start.lua")' > s.lua; echo "dofile('$2')" >> s.lua; ../enginenative s.lua; fi
