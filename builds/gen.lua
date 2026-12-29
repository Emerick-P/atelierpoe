-- Fabrique les builds préconstruits : tout passe par PoB (vrais objets, vrais affixes, vrai arbre)
local OUT = "/home/claude/poelab/builds/"
local A = API
local calc, base
local m_log, m_max, m_min = math.log, math.max, math.min
math.randomseed(1)
local function refresh() wipeGlobalCache() build.configTab:BuildModList() build.buildFlag = true runCallback("OnFrame") calc, base = build.calcsTab.calcs.getMiscCalculator(build) end
local function dps(o) return m_max(o.TotalDPS or 0, 0) + (o.TotalDot or 0) + (o.BleedDPS or 0) + (o.PoisonDPS or 0) + (o.IgniteDPS or 0) end
local function score(o, w)
	local s = w * m_log(dps(o) + 1) + (1 - w) * m_log((o.TotalEHP or 1) + 1)
	-- pénalise les résistances non plafonnées et le mana à sec
	for _, r in ipairs{"Fire","Cold","Lightning"} do s = s + 0.004 * m_min(o[r.."Resist"] or 0, 75) end
	s = s + 0.0012 * m_min(o.ChaosResist or 0, 75)
	if (o.EffectiveMovementSpeedMod or 1) > 1 then s = s + 0.25 * m_min(o.EffectiveMovementSpeedMod - 1, 0.3) end
	return s
end
local function mid(line) return (line:gsub("%((%-?[%d%.]+)%-(%-?[%d%.]+)%)", function(a, b) a, b = tonumber(a), tonumber(b) local v = (a + b) / 2 if a == math.floor(a) and b == math.floor(b) then v = math.floor(v + 0.5) else v = math.floor(v * 100 + .5) / 100 end return tostring(v) end)) end
local function raw(def, lines)
	local b = data.itemBasesByName and (function() for _, x in pairs(data.itemBases) do if x.name == def.base then return x end end end)()
	assert(b, def.base)
	local imp = {}
	for l in (b.implicit or ""):gmatch("[^\n]+") do imp[#imp + 1] = mid(l) end
	local t = { "Rarity: RARE", def.name, def.base, "Item Level: 82", "Quality: " .. ((b.weapon or b.armour) and 20 or 0), "Implicits: " .. #imp }
	for _, l in ipairs(imp) do t[#t + 1] = l end
	for _, l in ipairs(lines) do t[#t + 1] = l end
	return table.concat(t, "\n")
end
local function equip(slot, text)
	local s = build.itemsTab.slots[slot]
	local it = new("Item"):Item(text)
	assert(it.base, text)
	local old = build.itemsTab.items[s.selItemId]
	build.itemsTab:AddItem(it, true)
	s:SetSelItemId(it.id)
	if old then build.itemsTab.items[old.id] = nil for i, id in ipairs(build.itemsTab.itemOrderList) do if id == old.id then table.remove(build.itemsTab.itemOrderList, i) break end end end
	build.itemsTab:PopulateSlots()
	refresh()
end
local function craft(def, w)
	local lines, used, np, ns = {}, {}, 0, 0
	equip(def.slot, raw(def, lines))
	local tierPick = def.tier or 3
	for n = 1, 6 do
		local aff = A.affixes({ slot = def.slot })
		local best, bs = nil, score(calc({}), w) + 0.0005
		for _, g in ipairs(aff.groups) do
			if not used[g.group] and ((g.type == "Prefix" and np < 3) or (g.type == "Suffix" and ns < 3)) then
				local eligible = {}
				for _, t in ipairs(g.tiers) do if t.level <= 82 then eligible[#eligible + 1] = t end end
				local t = eligible[m_min(tierPick, #eligible)]
				if t then
					local add = {} for i, l in ipairs(t.lines) do for x in l:gmatch("[^\n]+") do add[#add + 1] = mid(x) end end
					local all = {} for _, l in ipairs(lines) do all[#all + 1] = l end for _, l in ipairs(add) do all[#all + 1] = l end
					local ok, it = pcall(function() return new("Item"):Item(raw(def, all)) end)
					if ok and it.base then
						local o = calc({ repSlotName = def.slot, repItem = it })
						local s = score(o, w)
						if s > bs then bs = s best = { g = g, add = add } end
					end
				end
			end
		end
		if not best then break end
		used[best.g.group] = true
		if best.g.type == "Prefix" then np = np + 1 else ns = ns + 1 end
		for _, l in ipairs(best.add) do lines[#lines + 1] = l end
		equip(def.slot, raw(def, lines))
	end
	print("  ", def.slot, table.concat(lines, " | "))
end
local function supports(gi, n, w, ban)
	local g = build.skillsTab.socketGroupList[gi]
	local cand = {}
	for id, gem in pairs(data.gems) do
		local ge = gem.grantedEffect
		if ge and ge.support and not gem.tags.lineage and not (gem.gemType or ""):find("Lineage") and not (ge.isLineage) and not (gem.gemFamily == "Lineage") and gem.name then cand[#cand + 1] = gem end
	end
	table.sort(cand, function(a, b) return a.name < b.name end)
	local fam = {}
	for k = 1, n do
		local bs, best = score(base, w) + 0.002, nil
		for _, gem in ipairs(cand) do
			local f = gem.gemFamily or gem.name:gsub(" [IVX]+$", "")
			if not fam[f] and not (ban and ban[f]) then
				local inst = { nameSpec = gem.name, level = 1, quality = 0, enabled = true, count = 1, corrupted = false, corruptLevel = 0, enableGlobal1 = true, enableGlobal2 = true, gemId = gem.id }
				table.insert(g.gemList, inst)
				build.skillsTab:ProcessSocketGroup(g)
				local ok, o = pcall(calc, {}, true)
				if ok then local s = score(o, w) if s > bs then bs = s best = { gem, inst, f } end end
				table.remove(g.gemList)
			end
		end
		if not best then break end
		fam[best[3]] = true
		table.insert(g.gemList, best[2])
		build.skillsTab:ProcessSocketGroup(g)
		refresh()
		print("   +support", best[1].name)
	end
end
local function tree(points, asc, w, maxDist)
	local spec = build.spec
	local function used() local n, a = 0, 0 for _, nd in pairs(spec.allocNodes) do if nd.type ~= "ClassStart" and nd.type ~= "AscendClassStart" then if nd.ascendancyName then a = a + 1 else n = n + 1 end end end return n, a end
	while true do
		local n, a = used()
		if n >= points and a >= asc then break end
		local bestS, best = 0, nil
		local s0 = score(base, w)
		for id, node in pairs(spec.nodes) do
			local isAsc = node.ascendancyName ~= nil
			if not node.alloc and node.path and (node.type == "Notable" or node.type == "Normal" and node.pathDist == 1) and #(node.intuitiveLeapLikesAffecting or {}) == 0 and not node.isMultipleChoiceOption and not node.isMultipleChoice and not node.isOnlyWeaponSet
				and (not isAsc or node.ascendancyName == spec.curAscendClassName) then
				local d = node.pathDist
				local room = isAsc and asc - a or points - n
				if d <= m_min(room, isAsc and 4 or maxDist) and d > 0 then
					local add = {} for _, pn in ipairs(node.path) do add[pn] = true end
					local ok, o = pcall(calc, { addNodes = add })
					if ok then
						local s = (score(o, w) - s0) / d
						if s > bestS then bestS = s best = node end
					end
				end
			end
		end
		if not best and a < asc then
			-- plus de gain chiffrable : on complète l'ascendance avec les notables les plus proches
			for id, node in pairs(spec.nodes) do
				if node.ascendancyName == spec.curAscendClassName and not node.alloc and node.path and node.type == "Notable" and not node.isMultipleChoice and not node.isMultipleChoiceOption and not node.isOnlyWeaponSet and node.pathDist <= asc - a and (not best or node.pathDist < best.pathDist or (node.pathDist == best.pathDist and id < best.id)) then best = node end
			end
		end
		if not best then break end
		spec:AllocNode(best)
		refresh()
	end
	local n, a = used() print("   tree", n, a)
end
local defs = dofile(OUT .. "defs.lua")
local only = os.getenv("ONLY")
for _, d in ipairs(defs) do if not only or only == d.id then
	print("== " .. d.title)
	newBuild()
	build.characterLevel = 90 build.characterLevelAutoMode = false
	local cid for id, c in pairs(build.spec.tree.classes) do if c.name == d.class then cid = id for k, v in pairs(c.classes) do if type(k) == "number" and v.name == d.ascend then d.aid = k end end end end
	build.spec:SelectClass(cid) build.spec:SelectAscendClass(d.aid)
	build.spec.attributeIndex = d.attr
	build.skillsTab:PasteSocketGroup(d.skill .. " " .. (d.gemLevel or 19) .. "/20  1")
	for _, x in ipairs(d.extra or {}) do build.skillsTab:PasteSocketGroup(x) end
	build.mainSocketGroup = 1 build.calcsTab.input.skill_number = 1 build.calcsTab.input.misc_buffMode = "EFFECTIVE"
	for k, v in pairs(d.config or {}) do build.configTab.input[k] = v end
	refresh()
	for _, i in ipairs(d.items) do craft(i, i.w or d.w or 0.5) end
	supports(1, 3, 1, d.ban)
	tree(math.floor((d.points or 112) / 2), 8, d.w or 0.5, 7)
	for _, i in ipairs(d.items) do craft(i, i.w or d.w or 0.5) end
	local g = build.skillsTab.socketGroupList[1] while #g.gemList > 1 do table.remove(g.gemList) end build.skillsTab:ProcessSocketGroup(g) refresh()
	supports(1, 5, 1, d.ban)
	tree(d.points or 112, 8, d.w or 0.5, 7)
	for _, i in ipairs(d.items) do craft(i, i.w or d.w or 0.5) end
	local o = build.calcsTab.mainOutput
	print(string.format("DPS %.0f dot %.0f | EHP %.0f life %d es %d ar %d ev %d | res %d/%d/%d/%d crit %.1f speed %.2f mana %d cost %s", o.TotalDPS or 0, dps(o) - (o.TotalDPS or 0), o.TotalEHP, o.Life, o.EnergyShield, o.Armour, o.Evasion, o.FireResist, o.ColdResist, o.LightningResist, o.ChaosResist, o.CritChance or 0, o.Speed or 0, o.Mana, tostring(o.ManaCost)))
	local f = io.open(OUT .. d.id .. ".xml", "w") f:write(build:SaveDB("code")) f:close()
end end
