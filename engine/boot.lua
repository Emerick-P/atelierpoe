-- Démarrage du moteur Path of Building sous Lua 5.2 / WebAssembly
__NILT = setmetatable({}, { __newindex = function() error("écriture interdite") end })
unpack = unpack or table.unpack
loadstring = loadstring or load
math.pow = math.pow or function(a, b) return a ^ b end
math.log10 = math.log10 or function(a) return math.log(a, 10) end
table.maxn = table.maxn or function(t) local m = 0 for k in pairs(t) do if type(k) == "number" and k > m then m = k end end return m end
table.getn = table.getn or function(t) return #t end
jit = { version = "wasm", arch = "x64", os = "Windows", off = function() end, on = function() end, opt = { start = function() end } }
package.preload["jit"] = function() return jit end
package.path = "./lib/?.lua;./lib/?/init.lua;./?.lua"
package.cpath = ""
arg = arg or {}
