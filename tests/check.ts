import * as F from '../web/src/formulas';
import fs from 'fs';
let n=0,bad=0,worst=0; const cmp=(id:string,a:number,b:number,tol=1e-6)=>{ n++; const d=Math.abs(a-b)/Math.max(1,Math.abs(b)); if(!(d<=tol)){bad++; console.log('ÉCART',id,'établi',a,'PoB',b);} else worst=Math.max(worst,d); };
for(const [k,a,b,v] of JSON.parse(fs.readFileSync('/tmp/unit.json','utf8'))) cmp(`${k}(${a},${b})`, k==='armour'?F.armourDR(a,b):k==='mhit'?F.monsterHitChance(a,b):k==='hit'?F.hitChance(a,b):F.deflectChance(a,b), v,1e-9);
console.log('formules unitaires',n,'écarts',bad);
const R=(r:any)=>{const o:any={};for(const t of F.TYPES)o[t]={min:r[t][0],max:r[t][1]};return o;};
const z:any={};for(const t of F.TYPES)z[t]={min:0,max:0};
for(const r of JSON.parse(fs.readFileSync('/tmp/extract.json','utf8'))){
  const o=r.out;
  const x=F.offence({isAttack:r.attack,base:R(r.base),added:z,baseMult:1,skillConv:r.skill,globalConv:r.global,gain:r.gain,inc:r.inc,more:r.more,critBase:r.critBase,critFlat:r.critFlat,critInc:r.critInc,critMore:r.critMore,critBonus:r.critBonus,critBonusInc:r.critBonusInc,accuracy:r.accuracy||0,distance:r.dist||2,rate:r.speed,speedInc:0,speedMore:1,dpsMult:r.dpsMult,enemy:{evasion:r.enemyEva,armour:r.enemyArm,physDR:0,res:r.res,takenInc:r.taken,takenMore:1,threshold:r.threshold},pen:r.pen,minMore:r.minMore,maxMore:r.maxMore,lucky:r.lucky,luckyCrit:r.luckyCrit,bleedChance:o.BleedChanceOnHit,poisonChance:o.PoisonChanceOnHit});
  const id=r.id;
  for(const t of x.types){cmp(id+' min '+t,x.conv.out[t.type]?t.sum.min:0,o[t.type+'SummedMinBase'],1e-6);cmp(id+' HitAvg '+t.type,t.hitAvgFinal,o[t.type+'HitAverage'],1e-6);cmp(id+' CritAvg '+t.type,t.critAvgFinal,o[t.type+'CritAverage'],1e-6);}
  if(r.attack)cmp(id+' HitChance',x.accHit,o.AccuracyHitChance);
  cmp(id+' Crit',x.crit,o.CritChance);cmp(id+' CritMult',x.critMult,o.CritMultiplier);cmp(id+' AverageHit',x.averageHit,o.AverageHit);cmp(id+' DPS',x.dps,o.TotalDPS);
  const g=(A:string,s:any,cH:number,cC:number,p:number)=>{ if(!o[A+'DPS'])return; const a=F.damagingAilment({src:s,critMult:o.CritMultiplier,crit:o.CritChance,hc:o.HitChance,speed:r.speed*r.dpsMult,chanceHit:cH,chanceCrit:cC,pct:p*o[A+'MagnitudeEffect'],duration:o[A+'Duration'],rateMod:r.rate[A],stacksMax:o[A+'StacksMax']||1,eff:o[A+'EffMult']}); cmp(id+' '+A,a.dps,o[A+'DPS'],1e-6);};
  const S=(ts:string[])=>{let a=0,b=0;for(const t of ts){a+=o[t+'StoredHitMin']||0;b+=o[t+'StoredHitMax']||0}return{min:a,max:b}};
  g('Bleed',S(['Physical']),o.BleedChanceOnHit,o.BleedChanceOnCrit,.3);g('Poison',S(['Physical','Chaos']),o.PoisonChanceOnHit,o.PoisonChanceOnCrit,.2);g('Ignite',S(['Fire']),o.IgniteChanceOnHit,o.IgniteChanceOnCrit,.2);
  if(o.IgniteChanceOnHit>0){const f=S(['Fire']);const fl=F.flammability({fire:(f.min+f.max)/2,critMult:o.CritMultiplier,crit:o.CritChance,threshold:r.threshold,flat:0,inc:0,hitRate:o.HitChance/100*r.speed*r.dpsMult});cmp(id+' IgniteChance',fl.onHit,o.IgniteChanceOnHit,1e-6);}
  const d=r.def;const res:any={},dm:any={},by:any={},as:any={},tk:any={},pn:any={};for(const t of F.TYPES){res[t]=d[t+'Resist']||0;dm[t]=d[t+'EnemyDamage'];tk[t]=d[t+'AfterReductionTakenHitMulti'];pn[t]=d[t+'EnemyPen'];by[t]=d[t+'EnergyShieldBypass'];as[t]=d.shiftPhysical[t]||0;}
  const D:F.Defence={life:d.LifeRecoverable,es:d.EnergyShieldRecoveryCap,mana:d.ManaUnreserved,mom:d.sharedMindOverMatter,ward:d.Ward,armour:d.PhysicalEffectiveAppliedArmour||d.Armour,evasion:d.Evasion,deflect:d.DeflectionRating,block:d.EffectiveAverageBlockChance,res,armourToEle:d.appFire,physDR:d.physDR||0,takenInc:0,takenMore:1,deflectEffect:d.DeflectEffect,esBypass:by,takenByType:tk,enemyPen:pn,physAs:as,eternal:!!d.eternal,armourToChaos:(d.appChaos||0)>0?d.ChaosEffectiveAppliedArmour/(d.PhysicalEffectiveAppliedArmour||d.Armour)*100:0};
  const special=F.TYPES.some(t=>(d[t+'takenFlat']||0)!==0)||d.evappPhysical>0||d.evappFire>0||d.appCold!==d.appFire;
  if(special){console.log('  (défense non comparée pour',id,F.TYPES.map(t=>d[t+'AfterReductionTakenHitMulti']).join('/'),'évasion→armure',d.evappPhysical,d.evappFire,'armure→',d.appFire,d.appCold,d.appChaos);continue;}
  const e=F.ehp(D,{dmg:dm,accuracy:d.enemyAcc,critChance:0,critBonus:0,speedMs:700});
  if(d.EvadeChance!==undefined)cmp(id+' Evade',e.evade,d.MeleeEvadeChance);cmp(id+' Deflect',e.deflect,d.DeflectChance);
  for(const t of F.TYPES)cmp(id+' pris '+t,e.mitig.after[t],d[t+'TakenHit'],1e-6);
  cmp(id+' coups',e.hits,d.NumberOfMitigatedDamagingHits,1e-3);
  cmp(id+' EHP',e.totalHits*d.totalEnemyDamageIn,d.TotalEHP,1e-3);
  for(const t of F.TYPES)cmp(id+' maxhit '+t,F.maxHit(D,t),d[t+'MaximumHitTaken'],5e-3);
}
console.log('contrôles',n,'écarts',bad,'pire écart relatif accepté',worst);
