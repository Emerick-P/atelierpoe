/* Hôte minimal : expose un état Lua 5.2 à JavaScript */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "lua.h"
#include "lauxlib.h"
#include "lualib.h"
int luaopen_bit(lua_State*); int luaopen_utf8(lua_State*);
static lua_State*L=0;
static int tb(lua_State*l){const char*m=lua_tostring(l,1);luaL_traceback(l,l,m?m:"erreur",1);return 1;}
int eng_init(void){
  L=luaL_newstate(); luaL_openlibs(L);
  luaL_requiref(L,"bit",luaopen_bit,1); lua_pop(L,1);
  luaL_requiref(L,"lua-utf8",luaopen_utf8,0); lua_pop(L,1);
  return L?0:1;
}
/* exécute un chunk ; renvoie "" ou le message d'erreur */
static char*last=0;
static const char*keep(const char*s,size_t n){free(last);last=malloc(n+1);memcpy(last,s,n);last[n]=0;return last;}
const char* eng_dofile(const char*path){
  lua_settop(L,0); lua_pushcfunction(L,tb);
  if(luaL_loadfile(L,path)||lua_pcall(L,0,0,1)){size_t n;const char*s=lua_tolstring(L,-1,&n);return keep(s?s:"?",s?n:1);}
  return "";
}
/* appelle la fonction globale f(arg) ; résultat "+..." (ok) ou "-..." (erreur) */
const char* eng_call(const char*f,const char*arg){
  lua_settop(L,0); lua_pushcfunction(L,tb); lua_getglobal(L,f); lua_pushstring(L,arg);
  int e=lua_pcall(L,1,1,1); size_t n;const char*s=lua_tolstring(L,-1,&n); if(!s){s="";n=0;}
  free(last);last=malloc(n+2);last[0]=e?'-':'+';memcpy(last+1,s,n);last[n+1]=0;return last;
}
#ifndef __EMSCRIPTEN__
int main(int c,char**v){eng_init();const char*r=eng_dofile(v[1]);if(*r){fprintf(stderr,"%s\n",r);return 1;}return 0;}
#endif
