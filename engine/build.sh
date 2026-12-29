#!/bin/bash
# Compile l'interpréteur Lua 5.2 en WebAssembly
cd "$(dirname "$0")"
emcc -O3 -DLUA_COMPAT_ALL -DLUA_USE_LONGLONG '-Dluai_makeseed()=0' -Ilua52 $(cat sources.txt) -o build/engine.js -sMODULARIZE=1 -sEXPORT_NAME=createEngine -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=268435456 -sTOTAL_STACK=8388608 -sFORCE_FILESYSTEM=1 -sEXPORTED_FUNCTIONS=_eng_init,_eng_dofile,_eng_call,_malloc,_free -sEXPORTED_RUNTIME_METHODS=FS,ccall -sENVIRONMENT=web,worker,node -sMAXIMUM_MEMORY=2147483648 2>&1 | grep -v "warning\|^$"
