-- corrige les prérequis d'attributs des builds préconstruits (affixes d'attribut des anneaux, puis nœuds d'attribut)
local N={Str="Strength",Dex="Dexterity",Int="Intelligence"}
for _,b in ipairs{"deadeye","stormweaver","titan","invoker","lich","amazon","gemling"} do
 local p="/home/claude/poelab/builds/"..b..".xml" local f=io.open(p) local x=f:read("*a") f:close() API.load{xml=x,name=b}
 local function missing() local o=build.calcsTab.mainOutput local r={} for k in pairs(N) do local need=(o["Req"..k] or 0)-(o[k] or 0) if need>0 then r[#r+1]={k,need} end end table.sort(r,function(a,b) return a[2]>b[2] end) return r end
 local function spare(k) local o=build.calcsTab.mainOutput return (o[k] or 0)-(o["Req"..k] or 0) end
 local guard=0
 while #missing()>0 and guard<40 do guard=guard+1 local k=missing()[1][1] local done=false
  for _,slot in ipairs{"Ring 1","Ring 2"} do if not done then local it=build.itemsTab.items[build.itemsTab.slots[slot].selItemId]
   for a,n in pairs(N) do local v=not done and it and a~=k and spare(a)>=26 and it:BuildRaw():match("%+(%d+) to "..n.."\n") or (not done and it and a~=k and spare(a)>=26 and it:BuildRaw():match("%+(%d+) to "..n.."$")) if v then local raw=it:BuildRaw():gsub("%+"..v.." to "..n,"+"..v.." to "..N[k]) API.equip{slot=slot,raw=raw} done=true end end end end
  if not done then for _,slot in ipairs{"Ring 1","Ring 2","Amulet","Belt","Gloves","Helmet"} do local it=not done and build.itemsTab.items[build.itemsTab.slots[slot].selItemId] if it then local raw=it:BuildRaw() local r2,c
   for _,pat in ipairs{"%+%d+ to all Attributes","%+%d+ to Stun Threshold","%+%d+ to Accuracy Rating","%+%d+ to Strength"} do if not done and not raw:find("to "..N[k]) and (slot:match("Ring") or slot=="Amulet") then r2,c=raw:gsub(pat,"+26 to "..N[k],1) if c>0 then local a=pat:match("Strength") and spare("Str")<26 if not a then API.equip{slot=slot,raw=r2} done=true end end end end end end end
  if not done then for id,node in pairs(build.spec.allocNodes) do if not done and node.isAttribute and node.dn~=N[k] then local from for a,n in pairs(N) do if n==node.dn then from=a end end if from and spare(from)>=5 then build.spec:SwitchAttributeNode(id,build.spec:GetAttributeIndexForNodeId(id,N[k])) local nn=build.spec.nodes[id] build.spec:BuildAllDependsAndPaths() API.set{withSummary=false} done=true end end end end
  if not done then print(b,"bloqué",k) break end
 end
 local o=build.calcsTab.mainOutput local m=missing() print(b,guard,#m,o.Str,o.ReqStr,o.Dex,o.ReqDex,o.Int,o.ReqInt,o.CombinedDPS,o.TotalEHP)
 -- retire les objets inutilisés
 local used={} for _,s in pairs(build.itemsTab.slots) do if s.selItemId then used[s.selItemId]=true end end
 for i=#build.itemsTab.itemOrderList,1,-1 do local id=build.itemsTab.itemOrderList[i] if not used[id] then table.remove(build.itemsTab.itemOrderList,i) build.itemsTab.items[id]=nil end end
 f=io.open(p,"w") f:write(build:SaveDB("code")) f:close()
end
