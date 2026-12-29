dofile("boot.lua") local t=os.clock()
dofile("HeadlessWrapper.lua")
print("init",os.clock()-t, collectgarbage("count")/1024)
newBuild()
t=os.clock()
for i=1,10 do build.calcsTab:BuildOutput() end
print("calc",(os.clock()-t)/10)
print(build.calcsTab.mainOutput.Life, build.calcsTab.mainOutput.TotalEHP)
