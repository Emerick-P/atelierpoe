import { gname } from './game';
import { _h, _s, FRA, L as _L, T as _T } from './i18n';
import { useEffect, useState } from 'preact/hooks';
import { call } from './engine';
import { useLab, Lab } from './store';
import * as F from './formulas';
import { TYPES, T5 } from './formulas';
import { FR } from './ui';
/** valeurs d'une démonstration tirées du build. from : ce qui a été pris. na : pourquoi le build ne s'y prête pas. ref : ce que PoB obtient */
export interface Entry { v?: Record<string, number>; from?: string; na?: string; ref?: { label: string; v: number; unit?: string; tol?: number }; why?: string }
export type Rule = { from: T5 | 'All'; to: T5; p: number };
export interface ConvData { base: Record<T5, number>; skill: Rule[]; global: Rule[]; gain: Rule[]; total: number }
export interface BuildValues { name: string; skill: string; e: Record<string, Entry>; conv?: ConvData; def: F.Defence; hit: number; dmg: F.PerType; critEff: number; acc: number; time: number; max: F.PerType; ehp: number; raw: number }
/** arrondi lisible, assez fin pour ne pas changer le résultat */
export const tidy = (v: number) => { if (!Number.isFinite(v)) return 0; const a = Math.abs(v), d = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : 3; const k = 10 ** d; return Math.round(v * k) / k; };
const low = (t: T5) => FR[t].toLowerCase();
const near = (a: number, b: number, t = 0.01) => Math.abs(a - b) <= t * Math.max(Math.abs(a), Math.abs(b), 1e-9);

function rules(m: Record<T5, Record<T5, number>>, carries: (t: T5) => boolean): Rule[] {
  const r: Rule[] = [];
  for (const to of TYPES) { const src = TYPES.filter(t => (m[t]?.[to] || 0) > 0 && (t !== to || m[t][to] > 0)); if (src.length === 5 && src.every(t => m[t][to] === m[src[0]][to])) r.push({ from: 'All', to, p: tidy(m[src[0]][to]) }); else for (const t of src) if (carries(t)) r.push({ from: t, to, p: tidy(m[t][to]) }); }
  return r;
}
export const matrix = (l: Rule[]) => { const m: F.Matrix = {}; for (const r of l) for (const t of r.from === 'All' ? TYPES : [r.from]) { const o = (m[t] ||= {}) as Record<string, number>; o[r.to] = (o[r.to] || 0) + r.p; } return m; };

export function mapBuild(g: any, name: string): BuildValues {
  const T = g.types as Record<T5, any>, d = g.def, e: Record<string, Entry> = {}, S = gname(g.name);
  const sum = (f: (x: any, t: T5) => number) => TYPES.reduce((s, t) => s + f(T[t], t), 0), mid = (t: T5) => (T[t].smin + T[t].smax) / 2;
  const B = sum((_, t) => mid(t)), H = sum(x => x.hit), St = sum(x => x.stored), hits = g.hits && B > 0 && H > 0;
  const main = TYPES.reduce((a, t) => T[t].hit > T[a].hit ? t : a, 'Physical' as T5);
  const nohit = _s('t206', S);
  const off = (id: string, x: () => Entry) => { e[id] = hits ? x() : { na: nohit }; };
  const I = sum((x, t) => mid(t) * (1 + x.inc / 100)), MO = sum((x, t) => mid(t) * (1 + x.inc / 100) * x.more), inc = (I / B - 1) * 100, more = (MO / I - 1) * 100;
  const cb = (g.critMult - 1) * 100, kinds = TYPES.filter(t => mid(t) > 0).length, all = kinds > 1 ? _s('t1081') : _s('t1082', low(main));

  off('dps', () => { const v = { b: tidy(B), i: tidy(inc), m: tidy(more), c: tidy(g.crit), cb: tidy(cb), r: tidy((1 - H / St) * 100), h: g.hitChance, s: tidy(g.speed), build: 1 } as Record<string, number>; const prod = v.b * (1 + v.i / 100) * (1 + v.m / 100) * (1 + v.c / 100 * v.cb / 100) * (1 - v.r / 100) * v.h / 100 * v.s; const o = g.dps / prod; if (Math.abs(o - 1) > 0.002) v.o = Math.round(o * 1e4) / 1e4; return { v, from: _s('t1083', S, all), ref: { label: _s('t155'), v: g.dps } }; });
  off('increased-more', () => ({ v: { b: tidy(B), i1: tidy(inc), m: tidy(more) }, from: `${S}, ${all}.` }));
  off('lire', () => ({ v: { b: tidy(B), a: 0, i: tidy(inc), m1: tidy(more), m2: 0 }, from: _s('t1084', S, all) }));
  if (!g.attack) e.base = { na: hits ? _s('t1085', S, Math.round(sum(x => x.bmin)), Math.round(sum(x => x.bmax))) : nohit };
  else off('base', () => { const mn = tidy(sum(x => x.wmin || 0)), mx = tidy(sum(x => x.wmax || 0)), m = g.gem, b = sum(x => (x.bmin + x.bmax) / 2); return { v: { mn, mx, a: tidy(b / m - (mn + mx) / 2), g: tidy(m * 100) }, from: _s('t1086', S), ref: { label: _s('t1087'), v: b } }; });
  off('lucky', () => ({ v: { a: tidy(T[main].smin), b: tidy(T[main].smax) }, from: _s('t1088', low(main), S) }));
  off('speed', () => { const md = F.round((1 + g.speedInc / 100) * g.speedMore, 2), cap = g.cooldown > 0 && near(g.speed, 1 / g.cooldown), t = cap ? g.baseTime : md / g.speed; return { v: { t: tidy(t), i: tidy(g.speedInc), m: tidy((g.speedMore - 1) * 100), cd: cap ? tidy(g.cooldown) : 0 }, from: _s('t1089', S) + (!cap && !near(t, g.baseTime, 0.02) ? _s('t1090') : ''), ref: { label: _s('t147'), v: g.speed } }; });
  off('crit', () => ({ v: { b: tidy(g.critBase), i: tidy(g.critInc), cb: tidy(cb), h: g.attack ? g.accHit : 100 }, from: _s('t1091', S), ref: { label: _s('t1092'), v: g.crit, unit: '%' } }));
  if (!g.attack) e.accuracy = { na: hits ? _s('t1093', S) : nohit };
  else off('accuracy', () => ({ v: { a: tidy(g.accuracy), d: tidy(g.dist), e: tidy(g.enemyEva) }, from: _s('t1094', S), ref: { label: _s('t143'), v: g.accHit, unit: '%' } }));
  const np = TYPES.filter(t => t !== 'Physical').reduce((a, t) => T[t].stored > T[a].stored ? t : a, 'Lightning' as T5);
  e['resist-enemy'] = !hits ? { na: nohit } : T[np].stored <= 0 ? { na: _s('t1095', S) } : { v: { r: tidy(T[np].res + T[np].red), d: tidy(T[np].red), p: tidy(T[np].pen) }, from: _s('t1096', low(np), S) };
  e['enemy-armour'] = !hits ? { na: nohit } : T.Physical.stored <= 0 ? { na: _s('t1097', S) } : { v: { h: tidy(T.Physical.stored), a: tidy(g.enemyArm), b: g.broken ? 1 : 0 }, from: _s('t1098', S) };
  off('taken', () => { const x = T[main], tk = 1 + x.taken / 100, eff = x.eff ?? 1, sh = Math.min(x.shock, x.taken); return { v: { r: tidy((1 - eff / tk) * 100), s: tidy(sh), o: tidy(x.taken - sh) }, from: main === 'Physical' ? _s('t1099', S) : _s('t1100', low(main), S), ref: { label: _s('t153'), v: eff } }; });
  { const L = ['Bleed', 'Poison', 'Ignite'], N = [_T('bleed'), 'poison', _T('ignite')], k = L.reduce((a, n, i) => g.ail[n].dps > g.ail[L[a]].dps ? i : a, 0), a = g.ail[L[k]], src: T5[] = [['Physical'], ['Physical', 'Chaos'], ['Fire']][k] as T5[], dur = [8, 4, 5][k];
    e.dot = !hits ? { na: nohit } : !(a.dps > 0) ? { na: _s('t1103', S) } : (() => { const c = g.crit / 100; return { v: { k, mn: tidy(src.reduce((s, t) => s + T[t].storedMin, 0)), mx: tidy(src.reduce((s, t) => s + T[t].storedMax, 0)), c: tidy(g.crit), cm: tidy(cb), ch: tidy(a.onHit * (1 - c) + a.onCrit * c), mg: tidy((a.mag - 1) * 100), sp: tidy(g.speed * g.dpsMult * g.hitChance / 100), n: a.stacks, r: tidy((1 - a.eff) * 100), du: tidy((a.dur * a.rate / dur - 1) * 100), rt: tidy((a.rate - 1) * 100) }, from: _s('t1104', N[k], S) + (k === 0 && a.eff > 1 ? _s('t1105') : ''), ref: { label: 'DPS', v: a.dps } }; })(); }
  const fire = T.Fire.stored, sp = g.speed * g.dpsMult * g.hitChance / 100;
  e.ignite = !hits ? { na: nohit } : fire <= 0 ? { na: _s('t1106', S) } : { v: { d: tidy(fire), t: tidy(g.threshold), i: tidy(((1 + g.igniteInc / 100) * g.igniteMore - 1) * 100), s: tidy(sp), c: tidy(g.crit), cm: tidy(cb), fl: tidy(g.igniteBase) }, from: _s('t1107', S), ref: { label: _s('t1108'), v: g.ail.Ignite.onHit, unit: '%' }, why: g.ail.Ignite.onHit === 0 ? _s('t1109') : undefined };
  const li = T.Lightning.hit;
  e.nondmg = !hits ? { na: nohit } : li <= 0 ? { na: _s('t1110', S) } : { v: { d: tidy(li), t: tidy(g.threshold), i: tidy(((1 + g.shockInc / 100) * g.shockMore - 1) * 100), fl: tidy(g.shockBase) }, from: _s('t1111', S), ref: { label: _s('t166'), v: g.shockOnHit, unit: '%' }, why: g.shockOnHit === 0 ? _s('t1112') : undefined };
  /* personnage */
  e.attributes = { v: { n: d.level, s: d.str, d: d.dex, i: d.int }, from: _s('t1113') };
  e.pools = { v: { n: d.level, f: d.str, a: tidy(d.lifeBase - 16 - 12 * d.level - 2 * d.str), i: tidy(d.lifeInc), mo: tidy((d.lifeMore - 1) * 100) }, from: _s('t1114'), ref: { label: _s('t171'), v: d.Life }, why: d.Life === 1 ? _s('t1115') : undefined };
  e.mana = { v: { v: d.LifeRecoverable, m: tidy(d.ManaUnreserved), x: tidy(d.sharedMindOverMatter) }, from: _s('t1116') };
  const worst = TYPES.filter(t => t !== 'Physical').reduce((a, t) => d[t + 'Resist'] < d[a + 'Resist'] ? t : a, 'Fire' as T5);
  e.resist = { v: { r: d[worst + 'Resist'], p: tidy(d[worst + 'EnemyPen'] || 0) }, from: _s('t1117', worst === 'Lightning' ? 'la' : 'le', low(worst)) };
  e.armour = { v: { a: tidy(d.PhysicalEffectiveAppliedArmour || d.Armour), h: tidy(d.PhysicalEnemyDamage), dr: tidy(d.physDR) }, from: _s('t1118') + (d.PhysicalEffectiveAppliedArmour && !near(d.PhysicalEffectiveAppliedArmour, d.Armour) ? _s('t1119', Math.round(d.Armour).toLocaleString(FRA ? 'fr-FR' : 'en-US'), Math.round(d.PhysicalEffectiveAppliedArmour).toLocaleString(FRA ? 'fr-FR' : 'en-US')) : ''), ref: { label: _s('t1120'), v: d.PhysicalDamageReduction, unit: '%', tol: 0.6 } };
  { const E: T5[] = ['Fire', 'Cold', 'Lightning'], t = E.reduce((a, x) => (d[x + 'EffectiveAppliedArmour'] || 0) > (d[a + 'EffectiveAppliedArmour'] || 0) ? x : a, 'Fire' as T5), ap = d[t + 'EffectiveAppliedArmour'] || 0; e['armour-ele'] = { v: { h: tidy(d[t + 'EnemyDamage']), a: tidy(d.Armour), p: d.Armour > 0 ? tidy(ap / d.Armour * 100) : 0, r: d[t + 'Resist'] }, from: ap > 0 ? _s('t1121', low(t)) : _s('t1122') }; }
  e.evasion = { v: { e: tidy(d.Evasion), p: tidy(d.enemyAcc) }, from: _s('t1123'), ref: { label: _s('t651'), v: d.MeleeEvadeChance ?? d.EvadeChance ?? 0, unit: '%', tol: 0.6 } };
  e.deflection = { v: { e: tidy(d.Evasion), g: d.Evasion > 0 ? tidy((d.DeflectionRating || 0) / d.Evasion * 100) : 0, p: tidy(d.enemyAcc) }, from: d.DeflectionRating > 0 ? _s('t1124') : _s('t1125'), ref: { label: _s('t1126'), v: d.DeflectChance || 0, unit: '%', tol: 0.6 } };
  const bb = d.blockBase + d.blockAdd;
  e.block = { v: { b: tidy(bb * d.blockMore), i: tidy(d.blockInc), m: tidy(d.BlockChanceMax) }, from: bb > 0 ? _s('t1127') : _s('t1128'), ref: { label: _s('t183'), v: d.BlockChance || 0, unit: '%', tol: 0.6 } };
  e.recovery = !hits ? { na: nohit } : { v: { d: tidy(T.Physical.hit), l: tidy(g.leech), r: tidy(g.leechRes), s: tidy(sp) }, from: g.leech > 0 ? _s('t1129', S) : _s('t1130', S) };
  e.stun = { v: { v: d.ci ? d.LifeBeforeChaosInoculation : d.Life, a: tidy(d.stunAdd + Math.floor((d.EnergyShield || 0) * d.stunFromES / 100)), i: tidy(((1 + d.stunInc / 100) * d.stunMore - 1) * 100), d: 500 }, from: (d.ci ? _s('t1131') : _s('t1132')) + _s('t1133'), ref: { label: _s('t711'), v: d.StunThreshold } };
  /* défense complète, pour « le trajet d'un coup » et l'EHP */
  const res = F.per(), by = F.per(), tk = F.per(), pn = F.per(), as = F.per(), dmg = F.per(), max = F.per();
  for (const t of TYPES) { res[t] = d[t + 'Resist'] || 0; by[t] = d[t + 'EnergyShieldBypass'] || 0; tk[t] = d[t + 'AfterReductionTakenHitMulti'] ?? 1; pn[t] = d[t + 'EnemyPen'] || 0; as[t] = d.shift[t] || 0; dmg[t] = (d[t + 'EnemyDamage'] || 0) / (d.EnemyCritEffect || 1); max[t] = d[t + 'MaximumHitTaken'] || 0; }
  const arm = d.PhysicalEffectiveAppliedArmour || d.Armour, ae = Math.max(...(['Fire', 'Cold', 'Lightning'] as T5[]).map(t => d[t + 'EffectiveAppliedArmour'] || 0));
  const def: F.Defence = { life: d.LifeRecoverable, es: d.EnergyShieldRecoveryCap || 0, mana: d.ManaUnreserved || 0, mom: d.sharedMindOverMatter || 0, ward: d.Ward || 0, armour: arm, evasion: d.Evasion, deflect: d.DeflectionRating || 0, block: d.EffectiveAverageBlockChance || 0, res, armourToEle: arm > 0 ? ae / arm * 100 : 0, physDR: d.physDR || 0, takenInc: 0, takenMore: 1, deflectEffect: d.DeflectEffect, esBypass: by, takenByType: tk, enemyPen: pn, physAs: as, eternal: !!d.eternal, chaosDoubleES: !d.chaosSingleES, armourToChaos: arm > 0 ? (d.ChaosEffectiveAppliedArmour || 0) / arm * 100 : 0 };
  let conv: ConvData | undefined;
  if (hits) { const base = F.per(); for (const t of TYPES) base[t] = tidy((T[t].bmin + T[t].bmax) / 2); const reach = (t: T5) => T[t].bmax > 0 || T[t].smax > 0 || TYPES.some(f => T[f].bmax > 0 && ((g.conv.skill[f]?.[t] || 0) > 0 || (g.conv.global[f]?.[t] || 0) > 0)); conv = { base, skill: rules(g.conv.skill, reach), global: rules(g.conv.global, reach), gain: rules(g.conv.gain, reach), total: B }; }
  return { name, skill: S, e, conv, def, hit: tidy(dmg.Physical), dmg, critEff: d.EnemyCritEffect || 1, acc: d.enemyAcc, time: (d.enemySpeed || 0.7) * 1000, max, ehp: d.TotalEHP, raw: d.totalEnemyDamageIn };
}

/* ---- partage avec les démonstrations ---- */
let mode: 'build' | 'exemple' = 'build'; let cache: { cur: any; v: BuildValues } | null = null, pending: any = null; const subs = new Set<() => void>(); const tell = () => subs.forEach(f => f());
export function setGuideMode(m: typeof mode) { mode = m; tell(); }
function load(lab: Lab) {
  if (cache?.cur === lab.cur || pending === lab.cur) return; const cur = pending = lab.cur;
  call<any>('guide').then(g => { if (pending === cur) { cache = { cur, v: mapBuild(g, lab.name) }; pending = null; tell(); } }).catch(() => { if (pending === cur) { pending = null; cache = null; tell(); } });
}
/** build chargé, valeurs (null si aucune ou en mode exemple) */
export function useBuild() {
  const lab = useLab(), [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); subs.add(g); return () => { subs.delete(g); }; }, []);
  const busy = !!lab?.busy; useEffect(() => { if (lab && !busy) load(lab); }, [lab?.cur, busy]);
  const v = lab && cache?.cur === lab.cur ? cache!.v : null; return { lab, mode, values: mode === 'build' ? v : null, ready: !!v };
}
export const useEntry = (id?: string): Entry | null => { const { values } = useBuild(); return id && values ? values.e[id] || null : null; };
