-- écrit toutes les sorties numériques de PoB pour chaque build (avec et sans mods de labo)
local dk=require("dkjson") local dst="/tmp/par/52/"
for _,b in ipairs{"deadeye","stormweaver","titan","invoker","lich","amazon","gemling"} do
 local f=io.open("/home/claude/poelab/builds/"..b..".xml") local x=f:read("*a") f:close()
 API.load{xml=x,name=b}
 for i,m in ipairs{"","40% increased Damage\n+150 to maximum Life\n10% increased Attack and Cast Speed\n+500 to Armour\nGain 20% of Damage as Extra Fire Damage\n30% increased Critical Hit Chance"} do
  local r=API.quick{mods=m}
  local f=io.open(dst..b..i..".json","w") f:write(dk.encode(r.out)) f:close()
  if i==1 then local p=api('{"cmd":"calcsPage"}') f=io.open(dst..b.."_page.json","w") f:write(p) f:close() end
 end
end
print("fait")
