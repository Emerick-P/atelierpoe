local dk=require("dkjson") local res={}
local T={"Physical","Lightning","Cold","Fire","Chaos"} local ELE={Fire=true,Cold=true,Lightning=true}
local mods={"","60% increased Damage\n40% increased Critical Hit Chance\n+30% to Critical Damage Bonus\n12% increased Attack and Cast Speed\nGain 25% of Damage as Extra Chaos Damage\n30% chance to Poison on Hit\n30% chance to inflict Bleeding on Hit\n25% increased Magnitude of Ailments you inflict\n50% of Physical Damage Converted to Fire Damage","20% more Damage\n+800 to Armour\n+900 to Evasion Rating\n+400 to maximum Energy Shield\n+300 to maximum Life\n30% of Damage is taken from Mana before Life\n+10% to Chaos Resistance\n20% of Physical Damage from Hits taken as Fire Damage\n100% of Fire Damage Converted to Cold Damage\n40% of Armour also applies to Elemental Damage\n-20% to Cold Resistance"}
for _,b in ipairs{"deadeye","stormweaver","titan","invoker","lich","amazon","gemling"} do
 local f=io.open("/home/claude/poelab/builds/"..b..".xml") local x=f:read("*a") f:close() API.load{xml=x,name=b}
 for mi,m in ipairs(mods) do
  API.quick{mods=m}
  local env=build.calcsTab.mainEnv local p=env.player local o,ms=p.output,p.mainSkill local e=p.enemy.modDB local db=p.modDB
  local h=o.MainHand and o.MainHand.AverageHit and o.MainHand or o
  local cfg=h~=o and ms.weapon1Cfg or ms.skillCfg cfg.skillCond.CriticalStrike=false
  local L=ms.skillModList local r={id=b.."#"..mi,attack=h~=o,base={},inc={},more={},skill={},global={},gain={},pen={},res={},taken={},takenMore={}}
  for _,t in ipairs(T) do local n={"Damage",t.."Damage"} if ELE[t] then n[3]="ElementalDamage" end
   r.base[t]={h[t.."MinBase"] or 0,h[t.."MaxBase"] or 0} r.inc[t]=L:Sum("INC",cfg,unpack(n)) r.more[t]=L:More(cfg,unpack(n))
   r.skill[t]={} r.global[t]={} r.gain[t]={}
   for _,u in ipairs(T) do r.skill[t][u]=L:Sum("BASE",cfg,"SkillDamageConvertTo"..u,"Skill"..t.."DamageConvertTo"..u)
    local g={"DamageConvertTo"..u,t.."DamageConvertTo"..u} if ELE[t] then g[#g+1]="ElementalDamageConvertTo"..u end if t~="Chaos" then g[#g+1]="NonChaosDamageConvertTo"..u end
    r.global[t][u]=L:Sum("BASE",cfg,unpack(g)) r.gain[t][u]=(ms.gainTable[t][u] or 0)*100 end
   r.pen[t]=t=="Physical" and 0 or L:Sum("BASE",cfg,t.."Penetration",ELE[t] and "ElementalPenetration" or nil)
   r.res[t]=t=="Physical" and 0 or math.min(e:Sum("BASE",cfg,t.."Resist",ELE[t] and "ElementalResist" or nil),75)
   r.taken[t]=e:Sum("INC",cfg,"DamageTaken",t.."DamageTaken",ELE[t] and "ElementalDamageTaken" or nil)
   r.minMore=r.minMore or {} r.maxMore=r.maxMore or {} r.lucky=r.lucky or {} r.luckyCrit=r.luckyCrit or {} r.minMore[t]=L:More(cfg,"Min"..t.."Damage") r.maxMore[t]=L:More(cfg,"Max"..t.."Damage") local all=L:Flag(cfg,"LuckyHits") or (ELE[t] and L:Flag(cfg,"ElementalLuckHits")) local lc=L:Sum("BASE",cfg,t.."LuckyHitsChance","LuckyHitsChance") r.lucky[t]=(all or (t=="Lightning" and L:Flag(cfg,"LightningNoCritLucky"))) and 100 or lc r.luckyCrit[t]=(all or L:Flag(cfg,"CritLucky")) and 100 or lc
   r.takenMore[t]=e:More(cfg,"DamageTaken",t.."DamageTaken") end
  local src=h~=o and (p.weaponData1) or ms.activeEffect.grantedEffectLevel
  r.critBase=(h~=o and p.weaponData1.CritChance or ms.skillData.CritChance or 0) r.critFlat=L:Sum("BASE",cfg,"CritChance") r.critInc=L:Sum("INC",cfg,"CritChance") r.critMore=L:More(cfg,"CritChance")
  cfg.skillCond.CriticalStrike=true r.critBonus=L:Sum("BASE",cfg,"CritMultiplier") r.critBonusInc=L:Sum("INC",cfg,"CritMultiplier") cfg.skillCond.CriticalStrike=false
  r.accuracy=h.Accuracy r.enemyEva=e:Sum("BASE",nil,"Evasion") r.enemyArm=e:Sum("BASE",nil,"Armour") r.dist=db:Sum("BASE",nil,"Multiplier:enemyDistance")/10
  r.threshold=o.EnemyAilmentThreshold r.speed=o.HitSpeed or h.Speed or o.Speed r.dpsMult=h.DpsMultiplier
  r.rate={} for _,a in ipairs{"Bleed","Poison","Ignite"} do r.rate[a]=calcLib.mod(L,cfg,a.."Faster")+e:Sum("INC",nil,"Self"..a.."Faster")/100 end
  r.out={} for k,v in pairs(h) do if type(v)=="number" then r.out[k]=v end end
  for _,k in ipairs{"TotalDPS","BleedDPS","PoisonDPS","IgniteDPS","BleedDuration","PoisonDuration","IgniteDuration","BleedMagnitudeEffect","PoisonMagnitudeEffect","IgniteMagnitudeEffect","BleedEffMult","PoisonEffMult","IgniteEffMult","PoisonStacksMax","BleedStacksMax"} do r.out[k]=h[k] or o[k] end
  local ds={} for _,k in ipairs{"Life","LifeRecoverable","EnergyShield","EnergyShieldRecoveryCap","ManaUnreserved","sharedMindOverMatter","Ward","Armour","Evasion","DeflectionRating","DeflectChance","DeflectEffect","EvadeChance","MeleeEvadeChance","EffectiveBlockChance","EffectiveAverageBlockChance","TotalEHP","NumberOfMitigatedDamagingHits","TotalNumberOfHits","ConfiguredNotHitChance","EnemyCritEffect","totalEnemyDamageIn","PhysicalMaximumHitTaken","FireMaximumHitTaken","ColdMaximumHitTaken","LightningMaximumHitTaken","ChaosMaximumHitTaken","EHPSurvivalTime","StunThreshold"} do ds[k]=o[k] end
  for _,t in ipairs(T) do for _,k in ipairs{"Resist","EnemyDamage","TakenHit","TakenHitMult","EnergyShieldBypass","EffectiveAppliedArmour","MindOverMatter","EnemyPen","takenFlat","AfterReductionTakenHitMulti"} do ds[t..k]=o[t..k] end ds["shift"..t]={} for _,u in ipairs(T) do ds["shift"..t][u]=p.damageShiftTable[t][u] end ds["app"..t]=db:Sum("BASE",nil,"ArmourAppliesTo"..t.."DamageTaken") ds["evapp"..t]=db:Sum("BASE",nil,"EvasionAppliesTo"..t.."DamageTaken") end
  ds.enemyAcc=e:Sum("BASE",nil,"Accuracy") ds.physDR=o.BasePhysicalDamageReductionWhenHit
  ds.eternal=db:Flag(nil,'EternalLife') or false r.def=ds res[#res+1]=r
 end end
local f=io.open("/tmp/extract.json","w") f:write(dk.encode(res)) f:close() print("ok",#res)
