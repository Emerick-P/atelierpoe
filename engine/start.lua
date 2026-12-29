dofile("boot.lua")
local realPrint = print
if not VERBOSE then print = function() end end
dofile("HeadlessWrapper.lua")
newBuild()
dofile("api.lua")
print = realPrint
