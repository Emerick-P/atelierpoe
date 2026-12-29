cd /home/claude/ref/pob/src; R=/home/claude/ref; H=/home/claude/poelab/engine
ONLY=$1 LUA_CPATH="$R/luamods/?.so" LUA_PATH="../runtime/lua/?.lua;../runtime/lua/?/init.lua;./?.lua;$R/luajit/src/?.lua" $R/luajit/src/luajit -e 'dofile("'$H'/tmp/pre.lua") dofile("/home/claude/poelab/builds/gen.lua")' > /tmp/gen_$1.txt 2>&1
