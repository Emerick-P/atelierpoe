-- API JSON entre l'interface et le moteur Path of Building.
-- Ce fichier ne contient AUCUNE formule de jeu : il pilote PoB et lit ses résultats.
local dkjson = require("dkjson")
local t_insert, s_format, floor = table.insert, string.format, math.floor

---------------------------------------------------------------- encodage JSON
local esc = { ['"'] = '\\"', ['\\'] = '\\\\', ['\n'] = '\\n', ['\r'] = '\\r', ['\t'] = '\\t' }
local function str(s) return '"' .. s:gsub('[%c"\\]', function(c) return esc[c] or s_format("\\u%04x", c:byte()) end) .. '"' end
local ARR = {}
local function arr(t) return setmetatable(t or {}, ARR) end
local function enc(v, out)
	local t = type(v)
	if t == "number" then
		if v ~= v then t_insert(out, '"nan"') elseif v == math.huge then t_insert(out, '"inf"') elseif v == -math.huge then t_insert(out, '"-inf"')
		elseif v == floor(v) and math.abs(v) < 1e15 then t_insert(out, s_format("%.0f", v)) else t_insert(out, s_format("%.17g", v)) end
	elseif t == "string" then t_insert(out, str(v))
	elseif t == "boolean" then t_insert(out, tostring(v))
	elseif t == "table" then
		if getmetatable(v) == ARR or #v > 0 then
			t_insert(out, "[")
			for i = 1, #v do if i > 1 then t_insert(out, ",") end enc(v[i], out) end
			t_insert(out, "]")
		else
			t_insert(out, "{")
			local first = true
			for k, x in pairs(v) do
				if x ~= nil and type(x) ~= "function" and type(x) ~= "userdata" then
					if not first then t_insert(out, ",") end
					first = false
					t_insert(out, str(tostring(k))); t_insert(out, ":"); enc(x, out)
				end
			end
			t_insert(out, "}")
		end
	else t_insert(out, "null") end
end
local function json(v) local o = {} enc(v, o) return table.concat(o) end

---------------------------------------------------------------- utilitaires
local A = {}
local calcs, calcEnvUI
local function B() return build end
local function group() return build.skillsTab.socketGroupList[build.mainSocketGroup] end

local function scalars(o)
	local r = {}
	for k, v in pairs(o) do
		local t = type(v)
		if (t == "number" or t == "boolean" or t == "string") then r[k] = v end
	end
	return r
end
-- PoB n'affiche pas de DPS pour certaines compétences (« showAverage ») : il donne un total qui ajoute au coup
-- les altérations entretenues en frappant sans arrêt, sur toute leur durée. On sépare ici les deux questions :
-- les dégâts par seconde en continu, et ce que rapporte en moyenne une utilisation isolée.
local function paced(o, ms, r)
	local avg = ms and ms.skillData and ms.skillData.showAverage or false
	local rate = o.HitSpeed or o.Speed or 0
	local hit = o.AverageDamage or 0
	local mult = (hit > 0 and rate > 0 and (o.TotalDPS or 0) > 0) and o.TotalDPS / (hit * rate) or o.DpsMultiplier or 1
	r.ShowAverage = avg
	if not avg then r.SustainedDPS = o.CombinedDPS
	elseif rate > 0 then
		r.SustainedImpaleDPS = (o.ImpaleDPS or 0) * rate
		local cull = math.max(1, o.CullMultiplier or 1) * (o.ReservationDpsMultiplier or 1)
		local flat = (o.TotalDPS or 0) + r.SustainedImpaleDPS + (o.TotalDotDPS or 0)
		r.SustainedDPS = flat * cull
		r.SustainedCullDPS = flat * (cull - 1)
	end
	if hit > 0 then
		r.UseHit = hit * mult
		r.UseHits = mult
		r.UseDamage = r.UseHit
		for _, a in ipairs({ "Bleed", "Poison", "Ignite" }) do
			if (o[a .. "DPS"] or 0) > 0 and o[a .. "UnmitigatedDamage"] then
				local n = math.min((o.HitChance or 100) / 100 * (o[a .. "ChancePerHit"] or 0) / 100 * mult, o[a .. "StacksMax"] or 1)
				r["Use" .. a .. "Chance"] = n * 100
				r["Use" .. a .. "Full"] = o[a .. "UnmitigatedDamage"] * (o[a .. "EffMult"] or 1)
				r["Use" .. a] = n * r["Use" .. a .. "Full"]
				r.UseDamage = r.UseDamage + r["Use" .. a]
			end
		end
	end
	return r
end
local function playerSkill() return build.calcsTab.mainEnv and build.calcsTab.mainEnv.player.mainSkill end
local function outputs(o, ms)
	local r = paced(o, ms or playerSkill(), scalars(o))
	for _, h in ipairs({ "MainHand", "OffHand" }) do if type(o[h]) == "table" then r[h] = scalars(o[h]) end end
	if type(o.Minion) == "table" then local mn = build.calcsTab.mainEnv and build.calcsTab.mainEnv.minion; r.Minion = paced(o.Minion, mn and mn.mainSkill, scalars(o.Minion)) end
	if type(o.SkillDPS) == "table" then
		r.SkillDPS = arr()
		for _, s in ipairs(o.SkillDPS) do t_insert(r.SkillDPS, { name = s.name, dps = s.dps, count = s.count, trigger = s.trigger, skillPart = s.skillPart, source = s.source }) end
	end
	return r
end
local function deepWarn(e) return tostring(e) end

local function recalc()
	wipeGlobalCache()
	build.configTab:BuildModList()
	build.buildFlag = true
	runCallback("OnFrame")
	if __mainObject__.promptMsg then
		local m = __mainObject__.promptMsg
		__mainObject__.promptMsg = nil
		error(StripEscapes(m), 0)
	end
	calcs = build.calcsTab.calcs
end

---------------------------------------------------------------- chargement / résumé
local function itemInfo(item)
	local function lines(l)
		local r = arr()
		for _, m in ipairs(l or {}) do
			t_insert(r, { line = itemLib and itemLib.formatModLine and StripEscapes(itemLib.formatModLine(m) or m.line) or m.line, raw = m.line, range = m.range, extra = m.extra, crafted = m.crafted, fractured = m.fractured, custom = m.custom })
		end
		return r
	end
	return { id = item.id, name = item.name, base = item.baseName, type = item.type, rarity = item.rarity, title = item.title, quality = item.quality, itemLevel = item.itemLevel,
		implicit = lines(item.implicitModLines), explicit = lines(item.explicitModLines), enchant = lines(item.enchantModLines), rune = lines(item.runeModLines),
		armour = item.armourData and scalars(item.armourData), weapon = item.weaponData and item.weaponData[1] and scalars(item.weaponData[1]) }
end

function A.summary()
	local s = { level = build.characterLevel, class = build.spec.curClassName, ascend = build.spec.curAscendClassName, name = build.buildName, mainGroup = build.mainSocketGroup, tree = build.spec.treeVersion }
	s.groups = arr()
	for i, g in ipairs(build.skillsTab.socketGroupList) do
		local gems = arr()
		for _, gem in ipairs(g.gemList) do
			local ge = gem.gemData and gem.gemData.grantedEffect or gem.grantedEffect
			t_insert(gems, { name = gem.nameSpec, level = gem.level, quality = gem.quality, enabled = gem.enabled, support = ge and ge.support or false, err = gem.errMsg, color = ge and ge.color })
		end
		local actives = arr()
		for _, sk in ipairs(g.displaySkillList or {}) do
			local ae = sk.activeEffect
			local sets = arr()
			if ae.grantedEffect.statSets and #ae.grantedEffect.statSets > 1 then
				for si, ss in ipairs(ae.grantedEffect.statSets) do t_insert(sets, ss.label or ("Mode " .. si)) end
			end
			local cur = ae.srcInstance and ae.srcInstance.statSet and ae.srcInstance.statSet[ae.grantedEffect.id] or 1
			local parts = arr()
			for _, p in ipairs(ae.grantedEffect.parts or {}) do t_insert(parts, p.name) end
			t_insert(actives, { name = ae.grantedEffect.name, id = ae.grantedEffect.id, sets = sets, set = cur, parts = parts, part = ae.srcInstance and ae.srcInstance.skillPart or 1 })
		end
		t_insert(s.groups, { index = i, label = StripEscapes(g.displayLabel or g.label or "?"), enabled = g.enabled, slot = g.slot, gems = gems, actives = actives, main = g.mainActiveSkill or 1, fullDPS = g.includeInFullDPS or false, source = g.source and true or false, sets = { g.set1 ~= false, g.set2 ~= false, g.set3 ~= false } })
	end
	local it, env = build.itemsTab, build.calcsTab.mainEnv
	s.weaponSets = { count = it:GetWeaponSetCount(env and env.modDB), used = env and env.weaponSet or it.activeItemSet.weaponSet }
	-- variantes du build : arbres, objets, compétences et réglages de PoB
	s.variants = { tree = { active = build.treeTab.activeSpec, list = arr() }, items = { active = it.activeItemSetId, list = arr() }, skills = { active = build.skillsTab.activeSkillSetId, list = arr() }, config = { active = build.configTab.activeConfigSetId, list = arr() } }
	for i, sp in ipairs(build.treeTab.specList) do t_insert(s.variants.tree.list, { id = i, title = StripEscapes(sp.title or "Default") }) end
	for _, id in ipairs(it.itemSetOrderList) do t_insert(s.variants.items.list, { id = id, title = StripEscapes(it.itemSets[id].title or "Default") }) end
	for _, id in ipairs(build.skillsTab.skillSetOrderList) do t_insert(s.variants.skills.list, { id = id, title = StripEscapes(build.skillsTab.skillSets[id].title or "Default") }) end
	for _, id in ipairs(build.configTab.configSetOrderList) do t_insert(s.variants.config.list, { id = id, title = StripEscapes(build.configTab.configSets[id].title or "Default") }) end
	s.items = arr()
	for _, slot in ipairs(build.itemsTab.orderedSlots) do
		local item = build.itemsTab.items[slot.selItemId]
		if slot.weaponSet and slot.weaponSet > s.weaponSets.count then item = nil end
		if item and not slot.nodeId then t_insert(s.items, { slot = slot.slotName, set = slot.weaponSet, item = itemInfo(item), modified = A.orig and A.orig[slot.slotName] ~= slot.selItemId or false })
		elseif not slot.nodeId and not slot.slotName:find("Socket") and not slot.slotName:find("Swap") and not slot.slotName:find("Weapon 3") and not slot.slotName:find("Rune") then t_insert(s.items, { slot = slot.slotName }) end
	end
	s.jewels = arr()
	for nodeId, itemId in pairs(build.spec.jewels) do
		local item = build.itemsTab.items[itemId]
		if item and build.spec.allocNodes[nodeId] then t_insert(s.jewels, itemInfo(item)) end
	end
	s.notables = arr()
	for id, node in pairs(build.spec.allocNodes) do
		if node.type == "Notable" or node.type == "Keystone" then
			local sd = arr()
			for _, l in ipairs(node.sd or {}) do t_insert(sd, l) end
			t_insert(s.notables, { id = id, name = node.dn, type = node.type, asc = node.ascendancyName, sd = sd })
		end
	end
	table.sort(s.notables, function(a, b) return a.name < b.name end)
	local n = 0
	for _, node in pairs(build.spec.allocNodes) do if node.type ~= "ClassStart" and node.type ~= "AscendClassStart" and not node.ascendancyName then n = n + 1 end end
	s.points = n
	s.customMods = ""
	local cs = build.configTab.configSets[build.configTab.activeConfigSetId]
	for _, b in ipairs(cs.customModsList or {}) do if b.title ~= "Labo" and b.enabled ~= false and b.text and b.text ~= "" then s.customMods = s.customMods .. b.text .. "\n" end end
	return s
end

-- objets d'origine de chaque liste d'objets, pour pouvoir y revenir
local function keepOrig()
	local id = build.itemsTab.activeItemSetId
	if not A.origs[id] then
		A.origs[id] = {}
		for n, slot in pairs(build.itemsTab.slots) do if not slot.nodeId then A.origs[id][n] = slot.selItemId end end
	end
	A.orig = A.origs[id]
end
function A.load(p)
	loadBuildFromXML(p.xml, p.name or "Build")
	if __mainObject__.promptMsg then
		local m = __mainObject__.promptMsg
		__mainObject__.promptMsg = nil
		error(StripEscapes(m), 0)
	end
	calcs = build.calcsTab.calcs
	-- choisit une compétence offensive si le build n'en désigne pas
	if not group() then build.mainSocketGroup = 1 end
	recalc()
	A.origs = {}
	keepOrig()
	return { summary = A.summary(), out = outputs(build.calcsTab.mainOutput), flags = A.flags() }
end
function A.flags()
	local ms = build.calcsTab.mainEnv.player.mainSkill
	local ss = ms.activeEffect.statSet or ms.activeEffect.statSetCalcs or ms.activeEffect
	local f = {}
	for k, v in pairs(ss.skillFlags or ms.skillFlags or {}) do if v then f[k] = true end end
	return { flags = f, showAverage = ms.skillData and ms.skillData.showAverage or false, name = ms.activeEffect.grantedEffect.name, info = ms.infoMessage and StripEscapes(ms.infoMessage), disable = ms.disableReason }
end

---------------------------------------------------------------- modifications
local laboBlock, laboText
function laboBlock(text)
	local cs = build.configTab.configSets[build.configTab.activeConfigSetId]
	cs.customModsList = cs.customModsList or {}
	for _, b in ipairs(cs.customModsList) do if b.title == "Labo" then b.text = text; b.enabled = true; return end end
	t_insert(cs.customModsList, { title = "Labo", enabled = true, text = text })
end
function A.set(p)
	if p.weaponSet then build.itemsTab.activeItemSet.weaponSet = p.weaponSet end
	if p.variant then
		local v = p.variant
		local labo = laboText().text
		if v.kind == "tree" then build.treeTab:SetActiveSpec(v.id)
		elseif v.kind == "items" then build.itemsTab:SetActiveItemSet(v.id); keepOrig()
		elseif v.kind == "skills" then build.skillsTab:SetActiveSkillSet(v.id)
		elseif v.kind == "config" then laboText().text = ""; build.configTab:SetActiveConfigSet(v.id); laboBlock(labo) end
		recalc()
		if not group() then build.mainSocketGroup = 1 end
	end
	if p.group then build.mainSocketGroup = p.group end
	local g = group()
	if p.active and g then g.mainActiveSkill = p.active; g.mainActiveSkillCalcs = p.active end
	if p.statSet and g then
		local sk = g.displaySkillList[g.mainActiveSkill or 1]
		local src = sk.activeEffect.srcInstance
		src.statSet = src.statSet or {}; src.statSetCalcs = src.statSetCalcs or {}
		src.statSet[sk.activeEffect.grantedEffect.id] = p.statSet; src.statSetCalcs[sk.activeEffect.grantedEffect.id] = p.statSet
	end
	if p.part and g then
		local src = g.displaySkillList[g.mainActiveSkill or 1].activeEffect.srcInstance
		src.skillPart = p.part; src.skillPartCalcs = p.part
	end
	if p.gem then
		local gem = build.skillsTab.socketGroupList[p.gem.group].gemList[p.gem.index]
		if p.gem.level then gem.level = p.gem.level end
		if p.gem.quality then gem.quality = p.gem.quality end
		if p.gem.enabled ~= nil then gem.enabled = p.gem.enabled end
		build.skillsTab:ProcessSocketGroup(build.skillsTab.socketGroupList[p.gem.group])
	end
	if p.level then build.characterLevel = p.level; build.characterLevelAutoMode = false end
	if p.config then
		local input = build.configTab.configSets[build.configTab.activeConfigSetId].input
		for _, c in ipairs(p.config) do
			if c.value == "__nil" or c.value == nil then input[c.var] = nil else input[c.var] = c.value end
		end
	end
	if p.mods then laboBlock(p.mods) end
	build.calcsTab.input.skill_number = build.mainSocketGroup
	build.calcsTab.input.misc_buffMode = "EFFECTIVE"
	if g then g.mainActiveSkillCalcs = g.mainActiveSkill end
	if p.nocalc then return true end
	recalc()
	local r = { out = outputs(build.calcsTab.mainOutput), flags = A.flags() }
	if p.withSummary then r.summary = A.summary() end
	return r
end
-- calcul léger pour les curseurs : une seule passe MAIN, sans reconstruire l'interface de PoB
function A.quick(p)
	laboBlock(p.mods or "")
	wipeGlobalCache()
	build.configTab:BuildModList()
	build.calcsTab.mainEnv = calcs.buildOutput(build, "MAIN")
	build.calcsTab.mainOutput = build.calcsTab.mainEnv.player.output
	A.dirty = true
	return { out = outputs(build.calcsTab.mainOutput) }
end
-- dégâts de chaque compétence du build, sans changer la sélection
function A.skillsDps()
	local blk = laboText()
	local text, main0, env0, out0 = blk.text, build.mainSocketGroup, build.calcsTab.mainEnv, build.calcsTab.mainOutput
	blk.text = ""
	build.configTab:BuildModList()
	local r = arr()
	for i, g in ipairs(build.skillsTab.socketGroupList) do
		local act0 = g.mainActiveSkill
		if g.enabled ~= false then
			for a = 1, #(g.displaySkillList or {}) do
				build.mainSocketGroup, g.mainActiveSkill = i, a
				wipeGlobalCache()
				local ok, env = pcall(calcs.buildOutput, build, "MAIN")
				if ok then
					build.calcsTab.mainEnv = env
					local o, f = env.player.output, A.flags()
					t_insert(r, { group = i, active = a, name = f.name, average = f.showAverage and not paced(o, env.player.mainSkill, {}).SustainedDPS, out = paced(o, env.player.mainSkill, { CombinedDPS = o.CombinedDPS, CombinedAvg = o.CombinedAvg, MinionCombinedDPS = o.Minion and (paced(o.Minion, env.minion and env.minion.mainSkill, {}).SustainedDPS or o.Minion.CombinedDPS) }) })
				end
			end
		end
		g.mainActiveSkill = act0
	end
	build.mainSocketGroup, blk.text = main0, text
	build.calcsTab.mainEnv, build.calcsTab.mainOutput = env0, out0
	wipeGlobalCache()
	build.configTab:BuildModList()
	A.dirty = true
	return r
end
function A.checkMods(p)
	local r = arr()
	for line in (p.mods .. "\n"):gmatch("([^\n]*)\n") do
		local l = line:match("^%s*(.-)%s*$")
		if l ~= "" then
			local mods, extra = modLib.parseMod(l)
			t_insert(r, { line = l, ok = mods and not extra and #mods > 0 or false, extra = extra })
		end
	end
	return r
end

---------------------------------------------------------------- comparaisons (calculatrice PoB)
local calcFunc, calcBase
local function calculator()
	wipeGlobalCache()
	build.configTab:BuildModList()
	calcFunc, calcBase = calcs.getMiscCalculator(build)
end
function A.levBase() calculator() return { out = outputs(calcBase) } end
local pick = { "FullDPS", "CombinedDPS", "CombinedAvg", "TotalDPS", "AverageDamage", "TotalDot", "BleedDPS", "PoisonDPS", "IgniteDPS", "WithBleedDPS", "WithPoisonDPS", "WithIgniteDPS", "WithDotDPS", "TotalEHP", "Life", "Mana", "EnergyShield", "Ward", "Armour", "Evasion", "EvadeChance", "BlockChance", "DeflectChance", "SecondMinimalMaximumHitTaken",
	"PhysicalMaximumHitTaken", "FireMaximumHitTaken", "ColdMaximumHitTaken", "LightningMaximumHitTaken", "ChaosMaximumHitTaken", "CritChance", "CritMultiplier", "Speed", "HitSpeed", "HitChance", "LifeRegenRecovery", "Spirit", "Str", "Dex", "Int", "FireResistTotal", "ColdResistTotal", "LightningResistTotal", "ChaosResistTotal", "FireResist", "ColdResist", "LightningResist", "ChaosResist", "StunThreshold", "AilmentThreshold", "EffectiveMovementSpeedMod" }
local function picked(o)
	local r = {}
	for _, k in ipairs(pick) do r[k] = o[k] end
	paced(o, playerSkill(), r)
	if o.Minion then local mn = build.calcsTab.mainEnv and build.calcsTab.mainEnv.minion; r.MinionCombinedDPS = paced(o.Minion, mn and mn.mainSkill, {}).SustainedDPS or o.Minion.CombinedDPS end
	return r
end
-- Un levier = des modificateurs personnalisés ajoutés au bloc « Labo », comme dans l'onglet Configuration de PoB.
-- (Ne pas passer par un passif virtuel : certaines ascendances amplifient l'effet des passifs.)
function laboText()
	for _, b in ipairs(build.configTab.configSets[build.configTab.activeConfigSetId].customModsList or {}) do if b.title == "Labo" then return b end end
	laboBlock("")
	return laboText()
end
function A.lever(p)
	local bad = arr()
	for _, r in ipairs(A.checkMods(p)) do if not r.ok then t_insert(bad, r.line) end end
	if #bad > 0 then return { bad = bad } end
	local blk = laboText()
	local before = blk.text or ""
	blk.text = before .. "\n" .. p.mods
	wipeGlobalCache()
	build.configTab:BuildModList()
	local env = calcs.initEnv(build, "CALCULATOR")
	calcs.perform(env)
	local r = picked(env.player.output)
	blk.text = before
	wipeGlobalCache()
	build.configTab:BuildModList()
	return r
end
function A.dropNode(p)
	if not calcFunc then calculator() end
	local node = build.spec.allocNodes[p.id]
	if not node then return false end
	return picked(calcFunc({ removeNodes = { [node] = true } }))
end

---------------------------------------------------------------- objets et tiers
local function slotItem(slotName)
	local slot = build.itemsTab.slots[slotName]
	return slot, slot and build.itemsTab.items[slot.selItemId]
end
local FAM = dofile("families.lua")
local function modKey(line) return (line:gsub("%([%d%.%-]+%)", "#"):gsub("[%d%.]+", "#")) end
local function modLines(m)
	local lines = arr()
	for i = 1, #m do for l in m[i]:gmatch("[^\n]+") do t_insert(lines, l) end end
	return lines
end
-- valeur affichée d'une ligne, sans l'effet d'un catalyseur (PoB l'applique lui-même)
local function plain(m) return StripEscapes(itemLib.applyRange(m.line, m.range or 1, 1, m.corruptedRange)) end
-- vrai si PoB ne tire aucun effet de cette ligne
local function unread(m) return m.extra ~= nil and (not m.modList or #m.modList == 0) end
local essByMod
-- objet équipé, ses lignes, et les affixes possibles sur sa base
function A.itemMods(p)
	local slot, item = slotItem(p.slot)
	if not item then return { groups = arr(), known = arr() } end
	if not essByMod then
		essByMod = {}
		for _, e in pairs(data.essences or {}) do
			for base, id in pairs(e.mods) do essByMod[base] = essByMod[base] or {}; local x = essByMod[base][id]; if not x or (e.tierLevel or 0) < x.lvl then essByMod[base][id] = { name = e.name, lvl = e.tierLevel or 0 } end end
		end
	end
	local keys, lines = {}, arr()
	for i, m in ipairs(item.explicitModLines) do
		local l = plain(m)
		for sub in l:gmatch("[^\n]+") do keys[modKey(sub)] = true end
		t_insert(lines, { line = l, fractured = m.fractured, desecrated = m.desecrated, prefix = m.prefix, suffix = m.suffix, extra = m.extra, dead = unread(m) or nil })
	end
	local ess = essByMod[item.base.type] or {}
	local pool, byKey, groups, known = {}, {}, arr(), arr()
	local function visit(list, src)
		for id, m in pairs(list or {}) do
			if (m.type == "Prefix" or m.type == "Suffix") and FAM[id] then
				local w, ml = item:GetModSpawnWeight(m), modLines(m)
				local from = w > 0 and src or (src == "normal" and ess[id]) and "essence" or nil
				local e = { id = id, affix = m.affix, type = m.type, level = m.level, lines = ml, fam = arr(FAM[id]), src = from or "autre", essence = from == "essence" and ess[id].name or nil }
				if from then
					local ks = {}
					for _, l in ipairs(ml) do t_insert(ks, modKey(l)) end
					local key = from .. ":" .. m.type .. ":" .. table.concat(FAM[id], "+") .. ":" .. table.concat(ks, "|")
					if not byKey[key] then byKey[key] = { key = key, type = m.type, src = from, tiers = arr() }; t_insert(groups, byKey[key]) end
					t_insert(byKey[key].tiers, e)
				end
				local all = #ml > 0
				for _, l in ipairs(ml) do if not keys[modKey(l)] then all = false end end
				if all then t_insert(known, e) end
			end
		end
	end
	visit(itemLib.getAffixPool(item.base), "normal")
	visit(data.itemMods.Desecrated, "profane")
	for _, g in ipairs(groups) do table.sort(g.tiers, function(a, b) if a.level == b.level then return a.id > b.id end return a.level > b.level end) end
	table.sort(groups, function(a, b) return a.key < b.key end)
	table.sort(known, function(a, b) return a.id < b.id end)
	local n = item.rarity == "RARE" and (item.type == "Jewel" and 2 or 3) or item.rarity == "MAGIC" and 1 or 0
	local lim = { Prefix = n, Suffix = n }
	if n > 0 then
		for _, l in ipairs({ item.implicitModLines, item.explicitModLines, item.enchantModLines }) do
			for _, m in ipairs(l) do local d, t = m.line:match("([+-]%d+) (%a+) [Mm]odifiers? allowed"); if d and lim[t] then lim[t] = math.max(lim[t] + tonumber(d), 0) end end
		end
	end
	return { groups = groups, known = known, lines = lines, limits = lim, rarity = item.rarity, corrupted = item.corrupted or false, mirrored = item.mirrored or false, itemLevel = item.itemLevel, item = itemInfo(item), raw = item:BuildRaw(), modified = A.orig and A.orig[p.slot] ~= item.id or false }
end
-- p.lines : lignes explicites complètes du nouvel objet, { keep = n } reprend la ligne n telle quelle
local function variantItem(item, p)
	local it = new("Item"):Item(item:BuildRaw())
	local out = {}
	for _, l in ipairs(p.lines) do
		if l.keep then t_insert(out, it.explicitModLines[l.keep]) else t_insert(out, { line = l.line, desecrated = l.desecrated or nil, modTags = {} }) end
	end
	it.explicitModLines = out
	-- les listes d'affixes doivent suivre les lignes modifiées, sinon PoB recrée les anciennes
	it.crafted = false
	it.prefixes, it.suffixes = {}, {}
	it:BuildAndParseRaw()
	return it
end
local function origItem(slotName) local id = A.orig and A.orig[slotName]; return id and build.itemsTab.items[id] end
function A.tryItem(p)
	if not calcFunc then calculator() end
	local slot, item = slotItem(p.slot)
	local it = p.orig and origItem(p.slot) or variantItem(item, p)
	local bad = arr()
	-- seules les lignes ajoutées comptent : une ligne non gérée déjà sur l'objet ne change rien à la comparaison
	for i, l in ipairs(p.lines or {}) do local m = l.line and it.explicitModLines[i]; if m and unread(m) then t_insert(bad, m.line) end end
	local r = picked(calcFunc({ repSlotName = p.slot, repItem = it }))
	r.bad = bad
	return r
end
function A.noItem(p)
	if not calcFunc then calculator() end
	return picked(calcFunc({ repSlotName = p.slot, repItem = nil }))
end
local function swapItem(slotName, id)
	local slot, old = slotItem(slotName)
	slot:SetSelItemId(id)
	-- les essais intermédiaires ne restent pas dans le build exporté
	if old and old.id ~= id and old.id ~= (A.orig or {})[slotName] then
		local used = false
		for n, s in pairs(build.itemsTab.slots) do if s.selItemId == old.id or (A.orig or {})[n] == old.id then used = true end end
		if not used then build.itemsTab:DeleteItem(old, true) end
	end
end
function A.equip(p)
	if p.reset then
		for n, id in pairs(A.orig or {}) do if (p.reset == "all" or n == p.slot) and build.itemsTab.slots[n].selItemId ~= id then swapItem(n, id) end end
	else
		local slot, item = slotItem(p.slot)
		local it
		if p.raw then it = new("Item"):Item(p.raw) else it = variantItem(item, p) end
		if not it.base then error("Objet non reconnu (base inconnue).", 0) end
		it.id = nil
		build.itemsTab:AddItem(it, true)
		swapItem(p.slot, it.id)
	end
	build.itemsTab:PopulateSlots()
	recalc()
	return { summary = A.summary(), out = outputs(build.calcsTab.mainOutput), flags = A.flags() }
end

---------------------------------------------------------------- configuration
function A.config()
	local tab = build.configTab
	local set = tab.configSets[tab.activeConfigSetId]
	local r, section = arr(), ""
	for _, v in ipairs(require("Modules.ConfigOptions")) do
		if v.section then section = v.section
		elseif v.var and tab.varControls[v.var] and v.var ~= "customMods" then
			local c = tab.varControls[v.var]
			local ok, shown = pcall(function() return c:IsShown() end)
			if type(c.shown) == "function" then ok, shown = pcall(c.shown) end
			if ok and shown then
				local e = { var = v.var, type = v.type, label = StripEscapes(v.label or v.var), section = section, value = set.input[v.var], placeholder = set.placeholder[v.var] }
				if type(v.tooltip) == "string" then e.tooltip = StripEscapes(v.tooltip) end
				if v.list then
					e.list = arr()
					for i, l in ipairs(v.list) do t_insert(e.list, { val = l.val, label = StripEscapes(l.label or tostring(l.val)) }) end
					if e.value == nil and v.defaultIndex then e.default = v.list[v.defaultIndex].val end
				end
				t_insert(r, e)
			end
		end
	end
	return r
end

---------------------------------------------------------------- page "Calcs"
local rowIndex
local function cellText(sec, colData, actor)
	if not colData.format then return "" end
	local ok, s = pcall(formatCalcStr, colData.format, actor, colData)
	if not ok then return "?" end
	-- valeur illimitée (chaos avec Chaos Inoculation, par exemple)
	if type(s) == "number" then s = (s == math.huge) and "∞" or tostring(s) end
	return (s:gsub("%f[%a]inf%f[%A]", "∞"))
end
local function sideActor(minion)
	local env = build.calcsTab.calcsEnv
	return minion and env.minion or env.player
end
function A.calcsPage(p)
	local ct = build.calcsTab
	if A.dirty then recalc(); A.dirty = false end
	ct.input.showMinion = p and p.minion or false
	if ct.input.showMinion and not ct.calcsEnv.minion then ct.input.showMinion = false end
	local actor = sideActor(ct.input.showMinion)
	rowIndex = {}
	local res = arr()
	for si, sec in ipairs(ct.sectionList) do
		if sec.id ~= "SkillSelect" and ct:CheckFlag(sec) then
			local s = { id = sec.id, subs = arr() }
			for _, sub in ipairs(sec.subSection) do
				if ct:CheckFlag(sub.data) then
				local ss = { label = StripEscapes(sub.label), rows = arr(), extra = sub.data.extra and StripEscapes(cellText(sec, { format = sub.data.extra }, actor)) }
				for _, row in ipairs(sub.data) do
					if ct:CheckFlag(row) then
						local rr = { label = row.label and StripEscapes(row.label) or "", cells = arr() }
						for _, col in ipairs(row) do
							if not col.control then
								local id = #rowIndex + 1
								rowIndex[id] = col
								local has = false
								for _, e in ipairs(col) do if e.breakdown or e.modName then has = true end end
								t_insert(rr.cells, { id = id, text = cellText(sec, col, actor), more = has, fmt = col.format })
							end
						end
						t_insert(ss.rows, rr)
					end
				end
				if #ss.rows > 0 then t_insert(s.subs, ss) end
				end
			end
			if #s.subs > 0 then t_insert(res, s) end
		end
	end
	return { sections = res, hasMinion = ct.calcsEnv.minion and true or false, skill = A.flags() }
end
function A.breakdown(p)
	local ctl = build.calcsTab.controls.breakdown
	ctl.sourceData = nil
	ctl:SetBreakdownData(rowIndex[p.id], true)
	local r = arr()
	for _, s in ipairs(ctl.sectionList or {}) do
		if s.type == "TEXT" then
			local l = arr()
			for _, x in ipairs(s.lines) do t_insert(l, x) end
			t_insert(r, { type = "text", lines = l })
		elseif s.type == "TABLE" then
			local cols, rows = arr(), arr()
			local used = {}
			for _, row in ipairs(s.rowList) do
				local o = {}
				for _, c in ipairs(s.colList) do
					local v = row[c.key]
					if v ~= nil and v ~= false and v ~= "" then o[c.key] = tostring(v); used[c.key] = true end
				end
				t_insert(rows, o)
			end
			for _, c in ipairs(s.colList) do if used[c.key] then t_insert(cols, { key = c.key, label = c.label }) end end
			t_insert(r, { type = "table", label = s.label, footer = s.footer, cols = cols, rows = rows })
		end
	end
	return r
end

---------------------------------------------------------------- export et données
function A.export() return { xml = build:SaveDB("code") } end
function A.tables()
	return { armour = data.monsterArmourTable, evasion = data.monsterEvasionTable, accuracy = data.monsterAccuracyTable, life = data.monsterLifeTable, damage = data.monsterDamageTable, ailment = data.monsterAilmentThresholdTable, poise = data.monsterPoiseThresholdTable,
		boss = { pinnArm = data.bossStats.PinnacleArmourMean, pinnEva = data.bossStats.PinnacleEvasionMean }, misc = scalars(data.misc), constants = data.gameConstants }
end
function A.newBuild() newBuild() calcs = build.calcsTab.calcs return true end
function A.ping() return { mem = collectgarbage("count") / 1024, version = "0.28.1" } end

function api(arg)
	local p = dkjson.decode(arg)
	local f = A[p.cmd]
	if not f then error("commande inconnue " .. tostring(p.cmd), 0) end
	if p.cmd ~= "lever" and p.cmd ~= "tryItem" and p.cmd ~= "noItem" and p.cmd ~= "dropNode" and p.cmd ~= "itemMods" and p.cmd ~= "ping" then calcFunc, calcBase = nil, nil end
	return json(f(p))
end
API = A

---------------------------------------------------------------- chaîne de dégâts (décomposition exacte du DPS calculé par PoB)
local TYPES = { "Physical", "Lightning", "Cold", "Fire", "Chaos" }
local ELE = { Fire = true, Cold = true, Lightning = true }
-- entrées du calcul en cours, pour rejouer les démonstrations du guide avec le build
function A.guide()
	if A.dirty then recalc(); A.dirty = false end
	local env = build.calcsTab.mainEnv
	local p = env.player
	local o, ms, e, db = p.output, p.mainSkill, p.enemy.modDB, p.modDB
	local L = ms.skillModList
	local h = o.MainHand and o.MainHand.AverageHit and o.MainHand or o.OffHand and o.OffHand.AverageHit and o.OffHand or o
	local attack = h ~= o
	local w = h == o.OffHand and p.weaponData2 or p.weaponData1
	local cfg = attack and (h == o.OffHand and ms.weapon2Cfg or ms.weapon1Cfg) or ms.skillCfg
	cfg.skillCond = cfg.skillCond or {}
	cfg.skillCond.CriticalStrike = false
	local function sum(d, k, c, ...) return d:Sum(k, c, ...) end
	local r = { attack = attack, name = ms.activeEffect.grantedEffect.name, hand = h == o.OffHand and 2 or 1, hits = (o.AverageHit or h.AverageHit or 0) > 0, types = {}, conv = { skill = {}, global = {}, gain = {} } }
	local mult = ms.activeEffect.grantedEffectLevel.baseMultiplier or ms.skillData.baseMultiplier or 1
	r.gem = mult
	for _, t in ipairs(TYPES) do
		local n = { "Damage", t .. "Damage" }
		if ELE[t] then n[3] = "ElementalDamage" end
		local x = { bmin = h[t .. "MinBase"] or 0, bmax = h[t .. "MaxBase"] or 0, smin = h[t .. "SummedMinBase"] or 0, smax = h[t .. "SummedMaxBase"] or 0, inc = sum(L, "INC", cfg, unpack(n)), more = L:More(cfg, unpack(n)), stored = h[t .. "StoredHitAvg"] or 0, storedMin = h[t .. "StoredHitMin"] or 0, storedMax = h[t .. "StoredHitMax"] or 0, hit = h[t .. "HitAverage"] or 0, crit = h[t .. "CritAverage"] or 0, eff = h[t .. "EffMult"] }
		if attack and w then x.wmin = (w[t .. "Min"] or 0) + (w[t .. "BonusMin"] or 0); x.wmax = (w[t .. "Max"] or 0) + (w[t .. "BonusMax"] or 0) end
		if t ~= "Physical" then
			x.pen = sum(L, "BASE", cfg, t .. "Penetration", ELE[t] and "ElementalPenetration" or nil)
			x.res = math.min(sum(e, "BASE", cfg, t .. "Resist", ELE[t] and "ElementalResist" or nil), 75)
			local red = 0
			for _, m in ipairs(e:Tabulate("BASE", cfg, t .. "Resist", ELE[t] and "ElementalResist" or nil)) do if type(m.value) == "number" and m.value < 0 then red = red - m.value end end
			x.red = red
		end
		x.taken = sum(e, "INC", cfg, "DamageTaken", t .. "DamageTaken", ELE[t] and "ElementalDamageTaken" or nil)
		x.shock = 0
		for _, m in ipairs(e:Tabulate("INC", cfg, "DamageTaken", t .. "DamageTaken", ELE[t] and "ElementalDamageTaken" or nil)) do if m.mod.source and tostring(m.mod.source):find("Shock") then x.shock = x.shock + m.value end end
		r.types[t] = x
		local sk, gl, ga = {}, {}, {}
		for _, u in ipairs(TYPES) do
			sk[u] = sum(L, "BASE", cfg, "SkillDamageConvertTo" .. u, "Skill" .. t .. "DamageConvertTo" .. u)
			local g = { "DamageConvertTo" .. u, t .. "DamageConvertTo" .. u }
			if ELE[t] then g[#g + 1] = "ElementalDamageConvertTo" .. u end
			if t ~= "Chaos" then g[#g + 1] = "NonChaosDamageConvertTo" .. u end
			gl[u] = sum(L, "BASE", cfg, unpack(g))
			ga[u] = (ms.gainTable and ms.gainTable[t] and ms.gainTable[t][u] or 0) * 100
		end
		r.conv.skill[t], r.conv.global[t], r.conv.gain[t] = sk, gl, ga
	end
	-- cadence
	r.speed = o.HitSpeed or h.Speed or o.Speed
	r.speedInc, r.speedMore = sum(L, "INC", cfg, "Speed"), L:More(cfg, "Speed")
	r.cooldown = not L:Flag(cfg, "CooldownDoesNotLimitSkillSpeed") and o.Cooldown or 0
	r.baseTime = attack and w and w.AttackRate and w.AttackRate > 0 and 1 / w.AttackRate or ms.skillData.castTimeOverride or ms.activeEffect.grantedEffect.castTime or 1
	r.dpsMult = h.DpsMultiplier or 1
	r.dps, r.averageHit = h.TotalDPS or o.TotalDPS, h.AverageHit
	-- critiques, précision
	r.critBase = ((attack and w and w.CritChance or ms.skillData.CritChance or 0) + sum(L, "BASE", cfg, "CritChance")) * L:More(cfg, "CritChance")
	r.critInc, r.crit, r.critPre, r.critMult = sum(L, "INC", cfg, "CritChance"), h.CritChance, h.PreEffectiveCritChance, h.CritMultiplier
	r.accuracy, r.accHit, r.hitChance = h.Accuracy, h.AccuracyHitChance, h.HitChance
	r.enemyEva, r.enemyArm, r.dist = math.max(sum(e, "BASE", nil, "Evasion"), 0), sum(e, "BASE", nil, "Armour"), sum(db, "BASE", nil, "Multiplier:enemyDistance") / 10
	r.broken = e:Flag(nil, "Condition:ArmourFullyBroken") or false
	-- altérations
	r.threshold = o.EnemyAilmentThreshold or h.EnemyAilmentThreshold
	r.ail = {}
	for _, a in ipairs { "Bleed", "Poison", "Ignite" } do
		local dps = h[a .. "DPS"] or o[a .. "DPS"] or 0
		r.ail[a] = { dps = dps, onHit = h[a .. "ChanceOnHit"] or 0, onCrit = h[a .. "ChanceOnCrit"] or 0, dur = h[a .. "Duration"] or o[a .. "Duration"], mag = h[a .. "MagnitudeEffect"] or o[a .. "MagnitudeEffect"], eff = h[a .. "EffMult"] or o[a .. "EffMult"], stacks = h[a .. "StacksMax"] or o[a .. "StacksMax"] or 1, rate = calcLib.mod(L, cfg, a .. "Faster") + sum(e, "INC", nil, "Self" .. a .. "Faster") / 100 }
	end
	r.igniteInc = sum(L, "INC", cfg, "EnemyIgniteChance", "AilmentChance") + sum(e, "INC", nil, "SelfIgniteChance")
	r.shockInc = sum(L, "INC", cfg, "EnemyShockChance", "AilmentChance") + sum(e, "INC", nil, "SelfShockChance")
	r.shockOnHit = h.ShockChanceOnHit
	r.igniteBase = sum(L, "BASE", cfg, "EnemyIgniteChance", "AilmentChance") + sum(e, "BASE", nil, "SelfIgniteChance")
	r.shockBase = sum(L, "BASE", cfg, "EnemyShockChance", "AilmentChance") + sum(e, "BASE", nil, "SelfShockChance")
	r.igniteMore = L:More(cfg, "EnemyIgniteChance", "AilmentChance") * e:More(nil, "SelfIgniteChance")
	r.shockMore = L:More(cfg, "EnemyShockChance", "AilmentChance") * e:More(nil, "SelfShockChance")
	-- vol de vie
	r.leech, r.leechRes, r.leechRate = h.LifeLeechFromPhysical or 0, 0, o.LifeLeechRateTotal or o.LifeLeechRate or 0
	r.leechRes = data.monsterLeechResistanceTable[env.enemyLevel] / 100
	-- personnage
	local d = { level = build.characterLevel, str = o.Str, dex = o.Dex, int = o.Int, lifeBase = sum(db, "BASE", nil, "Life"), lifeInc = sum(db, "INC", nil, "Life"), lifeMore = db:More(nil, "Life"), manaTotal = o.Mana, blockBase = o.ShieldBlockChance or 0, blockAdd = sum(db, "BASE", nil, "BlockChance"), blockInc = sum(db, "INC", nil, "BlockChance"), blockMore = db:More(nil, "BlockChance"), stunAdd = sum(db, "BASE", nil, "StunThreshold"), stunInc = sum(db, "INC", nil, "StunThreshold"), stunMore = db:More(nil, "StunThreshold"), stunFromES = sum(db, "BASE", nil, "StunThresholdFromEnergyShield"), physDR = o.BasePhysicalDamageReductionWhenHit or 0, enemyAcc = sum(e, "BASE", nil, "Accuracy"), enemySpeed = o.enemySkillTime, shift = {} }
	for _, k in ipairs { "Life", "LifeRecoverable", "EnergyShield", "EnergyShieldRecoveryCap", "Mana", "ManaUnreserved", "sharedMindOverMatter", "Ward", "Armour", "Evasion", "DeflectionRating", "DeflectChance", "DeflectEffect", "EvadeChance", "MeleeEvadeChance", "BlockChance", "BlockChanceMax", "EffectiveAverageBlockChance", "TotalEHP", "totalEnemyDamageIn", "EnemyCritEffect", "StunThreshold", "Accuracy", "LifeBeforeChaosInoculation" } do d[k] = o[k] end
	for _, t in ipairs(TYPES) do
		for _, k in ipairs { "Resist", "EnemyDamage", "EnergyShieldBypass", "EffectiveAppliedArmour", "EnemyPen", "takenFlat", "AfterReductionTakenHitMulti", "MaximumHitTaken", "DamageReduction" } do d[t .. k] = o[t .. k] end
		d["app" .. t] = sum(db, "BASE", nil, "ArmourAppliesTo" .. t .. "DamageTaken")
		d.shift[t] = p.damageShiftTable and p.damageShiftTable.Physical and p.damageShiftTable.Physical[t] or 0
	end
	d.eternal = db:Flag(nil, "EternalLife") or false
	d.chaosSingleES = db:Flag(nil, "ChaosNotDoubleESDamage") or false
	d.ci = o.ChaosInoculation and true or false
	r.def = d
	return r
end
-- chaîne des dégâts d'un acteur (joueur ou sbire)
local function chainOf(env, actor)
	local o, ms = actor.output, actor.mainSkill
	local res = { passes = arr(), showAverage = ms.skillData.showAverage or false }
	local passes = {}
	if o.MainHand and o.MainHand.AverageHit then t_insert(passes, { "Main droite", o.MainHand, ms.weapon1Cfg or ms.skillCfg }) end
	if o.OffHand and o.OffHand.AverageHit then t_insert(passes, { "Main gauche", o.OffHand, ms.weapon2Cfg or ms.skillCfg }) end
	if #passes == 0 then t_insert(passes, { "Compétence", o, ms.skillCfg }) end
	for _, p in ipairs(passes) do
		local out, cfg = p[2], p[3]
		local r = { label = p[1], types = arr(), critChance = out.CritChance, critMult = out.CritMultiplier, critEffect = out.CritEffect, hitChance = out.HitChance, averageHit = out.AverageHit, averageDamage = out.AverageDamage, speed = o.HitSpeed or out.Speed or o.Speed, dpsMult = out.DpsMultiplier, dps = out.TotalDPS, allMult = out.allMult }
		local was = cfg and cfg.skillCond["CriticalStrike"]
		if cfg then cfg.skillCond["CriticalStrike"] = false end
		for _, t in ipairs(TYPES) do
			local a, b = out[t .. "SummedMinBase"], out[t .. "SummedMaxBase"]
			if a and b and (a > 0 or b > 0) then
				local names = { "Damage", t .. "Damage" }
				if ELE[t] then t_insert(names, "ElementalDamage") end
				local e = env.enemy.modDB
				local res, pen
				if t ~= "Physical" then
					res = e:Override(cfg, t .. "Resist") or e:Sum("BASE", cfg, t .. "Resist", ELE[t] and "ElementalResist" or nil)
					pen = ms.skillModList:Sum("BASE", cfg, t .. "Penetration", ELE[t] and "ElementalPenetration" or nil)
				end
				t_insert(r.types, { type = t, res = res, pen = pen, baseMin = out[t .. "MinBase"], baseMax = out[t .. "MaxBase"], sumMin = a, sumMax = b,
					inc = ms.skillModList:Sum("INC", cfg, unpack(names)), more = ms.skillModList:More(cfg, unpack(names)),
					stored = out[t .. "StoredHitAvg"], hit = out[t .. "HitAverage"], crit = out[t .. "CritAverage"], eff = out[t .. "EffMult"] or 1 })
			end
		end
		if cfg then cfg.skillCond["CriticalStrike"] = was end
		t_insert(res.passes, r)
	end
	res.conv = {}
	for _, f in ipairs(TYPES) do
		if ms.conversionTable and ms.conversionTable[f] then
			res.conv[f] = { conv = {}, gain = {} , mult = ms.conversionTable[f].mult }
			for _, t in ipairs(TYPES) do
				if (ms.conversionTable[f][t] or 0) > 0 then res.conv[f].conv[t] = ms.conversionTable[f][t] end
				if ms.gainTable and (ms.gainTable[f][t] or 0) > 0 then res.conv[f].gain[t] = ms.gainTable[f][t] end
			end
		end
	end
	return res
end
function A.chain()
	if A.dirty then recalc(); A.dirty = false end
	return chainOf(build.calcsTab.mainEnv, build.calcsTab.mainEnv.player)
end
-- tout ce qu'il faut pour dessiner la carte des calculs : mêmes valeurs que la page Calcs affichée
function A.flow(p)
	local page = A.calcsPage(p)
	local env = build.calcsTab.calcsEnv
	local minion = build.calcsTab.input.showMinion and env.minion or nil
	local actor = minion or env.player
	local shift = {}
	for _, f in ipairs(TYPES) do
		local s = actor.damageShiftTable and actor.damageShiftTable[f]
		if s then shift[f] = {} for _, to in ipairs(TYPES) do if (s[to] or 0) ~= 0 then shift[f][to] = s[to] / 100 end end end
	end
	return { page = page, chain = chainOf(env, actor), out = outputs(actor.output, actor.mainSkill), shift = shift, minion = minion and true or false }
end
