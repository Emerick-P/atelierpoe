local rp=print; print=function() end
dofile("HeadlessWrapper.lua"); newBuild(); do local d=dofile; dofile=function(f) if f=="families.lua" then f="/home/claude/poelab/engine/families.lua" end return d(f) end end dofile("/home/claude/poelab/engine/api.lua"); print=rp
