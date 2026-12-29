/* bibliothèque "bit" compatible LuaJIT (résultats signés 32 bits) */
#include <stdio.h>
#include "lua.h"
#include "lauxlib.h"
#include <stdint.h>
static int32_t tob(lua_State*L,int i){ double d=luaL_checknumber(L,i); d+=6755399441055744.0; union{double d;int64_t i;}u; u.d=d; return (int32_t)u.i; }
#define PUSH(x) lua_pushnumber(L,(double)(int32_t)(x)); return 1
static int b_tobit(lua_State*L){PUSH(tob(L,1));}
static int b_bnot(lua_State*L){PUSH(~tob(L,1));}
#define NARY(n,op) static int n(lua_State*L){int32_t r=tob(L,1);int k=lua_gettop(L);for(int i=2;i<=k;i++) r=r op tob(L,i);PUSH(r);}
NARY(b_band,&) NARY(b_bor,|) NARY(b_bxor,^)
static int b_lshift(lua_State*L){PUSH((uint32_t)tob(L,1)<<(tob(L,2)&31));}
static int b_rshift(lua_State*L){PUSH((uint32_t)tob(L,1)>>(tob(L,2)&31));}
static int b_arshift(lua_State*L){PUSH(tob(L,1)>>(tob(L,2)&31));}
static int b_rol(lua_State*L){uint32_t v=tob(L,1);int n=tob(L,2)&31;PUSH((v<<n)|(v>>((32-n)&31)));}
static int b_ror(lua_State*L){uint32_t v=tob(L,1);int n=tob(L,2)&31;PUSH((v>>n)|(v<<((32-n)&31)));}
static int b_bswap(lua_State*L){PUSH(__builtin_bswap32((uint32_t)tob(L,1)));}
static int b_tohex(lua_State*L){char b[12];int n=lua_isnoneornil(L,2)?8:tob(L,2);uint32_t v=tob(L,1);const char*f="%08x";if(n<0){n=-n;f="%08X";}if(n>8)n=8;snprintf(b,12,f,v);lua_pushstring(L,b+8-n);return 1;}
#include <stdio.h>
static const luaL_Reg R[]={{"tobit",b_tobit},{"bnot",b_bnot},{"band",b_band},{"bor",b_bor},{"bxor",b_bxor},{"lshift",b_lshift},{"rshift",b_rshift},{"arshift",b_arshift},{"rol",b_rol},{"ror",b_ror},{"bswap",b_bswap},{"tohex",b_tohex},{0,0}};
int luaopen_bit(lua_State*L){luaL_newlib(L,R);return 1;}
