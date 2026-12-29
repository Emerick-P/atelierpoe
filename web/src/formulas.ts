/* Formules de Path of Exile 2 (1.0), transcrites de Path of Building 0.28.1.
   Chaque fonction est comparée automatiquement au moteur PoB (voir tests/). */
export type T5 = 'Physical' | 'Lightning' | 'Cold' | 'Fire' | 'Chaos';
export const TYPES: T5[] = ['Physical', 'Lightning', 'Cold', 'Fire', 'Chaos'];
export const isEle = (t: T5) => t === 'Lightning' || t === 'Cold' || t === 'Fire';
export type PerType = Record<T5, number>;
export const per = (v = 0): PerType => ({ Physical: v, Lightning: v, Cold: v, Fire: v, Chaos: v });

export const K = {
  armourRatio: 10, playerDRCap: 90, enemyDRCap: 75, evadeCap: 95, deflectCap: 95, deflectEffect: 40, blockCap: 90, blockMaxBase: 50,
  resBase: 75, resCap: 90, resFloor: -200, tick: 0.033, critBonusBase: 100, enemyCritBonus: 30,
  bleedPct: 0.30, bleedDur: 8, poisonPct: 0.20, poisonDur: 4, ignitePct: 0.20, igniteDur: 5,
  igniteChanceMult: 20, shockChanceMult: 25, shockMagnitude: 20, shockDur: 8, flammabilityDur: 8, chillMult: 100, chillMin: 30, chillMax: 50,
  esRecharge: 0.125, esDelay: 4, manaRegen: 0.04, wardRegen: 0.05, leechCap: 40000, leechDur: 1, stunMult: 200, stunMin: 15,
  lifePerLevel: 12, manaPerLevel: 4, lifePerStr: 2, manaPerInt: 2, accPerDex: 6, accPerLevel: 6,
};
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const round = (v: number, d = 0) => { const m = 10 ** d; return Math.floor(v * m + 0.5) / m; };

/* ---------- défense ---------- */
export function armourDR(armour: number, hit: number) {
  if (armour === 0 && hit === 0) return 0;
  if (armour < 0) return -((-armour) / (-armour + hit * K.armourRatio)) * 100;
  return armour / (armour + hit * K.armourRatio) * 100;
}
export function monsterHitChance(evasion: number, accuracy: number) {
  if (accuracy < 0) return 5;
  return clamp(round((1 - (0.95 * evasion) / (evasion + 4 * accuracy)) * 100), 5, 100);
}
export const evadeChance = (evasion: number, accuracy: number) => evasion <= 0 ? 0 : clamp(100 - monsterHitChance(evasion, accuracy), 0, K.evadeCap);
export function deflectChance(rating: number, accuracy: number) {
  if (rating < 1) return 0;
  const not = accuracy / (accuracy + rating * 0.12) * 150 - 50;
  return clamp(100 - round(not), 0, K.deflectCap);
}
/* ---------- toucher ---------- */
export function hitChance(evasion: number, accuracy: number) {
  if (accuracy < 0) return 5;
  return clamp(round((accuracy * 1.25) / (accuracy + evasion * 0.3) * 100), 5, 100);
}
/** facteur de précision selon la distance en mètres (100 % à 2 m, 10 % à 9 m) */
export const accuracyFactor = (m: number) => 1 - ((clamp(m * 10, 20, 90) - 20) / 70) * 0.9;
export const penResist = (res: number, pen: number, min = 0) => res > min ? Math.max(res - pen, min) : res;

/* ---------- conversion ---------- */
export type Matrix = Partial<Record<T5, Partial<PerType>>>;
function capRow(row: Partial<PerType> = {}) {
  let tot = 0; for (const t of TYPES) tot += Math.max(row[t] || 0, 0);
  const f = tot > 100 ? 100 / tot : 1; const r = per();
  for (const t of TYPES) r[t] = Math.max(row[t] || 0, 0) / 100 * f;
  return { r, total: Math.min(tot, 100) };
}
export function conversionTable(skill: Matrix, global: Matrix) {
  const out = {} as Record<T5, { conv: PerType; mult: number }>;
  for (const from of TYPES) {
    const s = capRow(skill[from]); const conv = { ...s.r }; let mult = 1 - s.total / 100;
    const add = per(); const set: Partial<PerType> = {}; let newMult = mult;
    if (mult > 0) { const g = capRow(global[from]); if (g.total > 0) { newMult = mult * (1 - g.total / 100); for (const t of TYPES) add[t] += mult * g.r[t]; } }
    for (const to of TYPES) if (conv[to] > 0) { const g = capRow(global[to]); if (g.total > 0) { set[to] = conv[to] * (1 - g.total / 100); for (const t of TYPES) add[t] += conv[to] * g.r[t]; } }
    let tot = 0;
    for (const t of TYPES) { const v = round(((set[t] ?? conv[t]) + add[t]) * 100); conv[t] = v / 100; tot += v; }
    void newMult; mult = 1 - Math.min(tot / 100, 1);
    out[from] = { conv, mult };
  }
  return out;
}
export type Range = { min: number; max: number };
export type Ranges = Record<T5, Range>;
export function convertAll(base: Ranges, skill: Matrix, global: Matrix, gain: Matrix) {
  const tab = conversionTable(skill, global);
  const conv = {} as Ranges, out = {} as Ranges, flows: { from: T5; to: T5; kind: 'reste' | 'conversion' | 'gain'; avg: number }[] = [];
  const avg = (r: Range) => (r.min + r.max) / 2;
  for (const t of TYPES) {
    conv[t] = { min: base[t].min * tab[t].mult, max: base[t].max * tab[t].mult };
    if (avg(conv[t]) > 0) flows.push({ from: t, to: t, kind: 'reste', avg: avg(conv[t]) });
    for (const f of TYPES) if (tab[f].conv[t] > 0) {
      conv[t].min += base[f].min * tab[f].conv[t]; conv[t].max += base[f].max * tab[f].conv[t];
      const a = avg(base[f]) * tab[f].conv[t]; if (a > 0) flows.push({ from: f, to: t, kind: 'conversion', avg: a });
    }
  }
  for (const t of TYPES) {
    out[t] = { ...conv[t] };
    for (const f of TYPES) { const g = (gain[f]?.[t] || 0) / 100; if (g > 0) { out[t].min += conv[f].min * g; out[t].max += conv[f].max * g; if (avg(conv[f]) > 0) flows.push({ from: f, to: t, kind: 'gain', avg: avg(conv[f]) * g }); } }
  }
  return { out, tab, flows };
}

/* ---------- attaque complète ---------- */
export interface Offence {
  isAttack: boolean; base: Ranges; added: Ranges; baseMult: number; addedMult?: number;
  skillConv: Matrix; globalConv: Matrix; gain: Matrix;
  inc: PerType; more: PerType;
  critBase: number; critFlat: number; critInc: number; critMore: number; critBonus: number; critBonusInc: number;
  accuracy: number; distance: number; cannotBeEvaded?: boolean;
  rate: number; speedInc: number; speedMore: number; repeats?: number;
  enemy: { evasion: number; armour: number; physDR: number; res: PerType; takenInc: PerType; takenMore: number; threshold: number; block?: number };
  pen: PerType; dpsMult: number;
  bleedChance?: number; poisonChance?: number; igniteChanceInc?: number; igniteChanceFlat?: number; shockChanceInc?: number;
  /** « plus » appliqué au seul minimum / maximum d'un type, et chance (0-100) de dégâts chanceux */
  minMore?: Partial<PerType>; maxMore?: Partial<PerType>; lucky?: Partial<PerType>; luckyCrit?: Partial<PerType>;
  magnitudeInc?: number; durationInc?: number; faster?: number; poisonStacks?: number; aggravated?: boolean; dotTakenInc?: number;
}
export interface TypeResult { type: T5; sum: Range; hit: Range; hitAvg: number; critAvg: number; eff: number; resist: number; hitAvgFinal: number; critAvgFinal: number }
export function offence(o: Offence) {
  const based = {} as Ranges;
  for (const t of TYPES) based[t] = { min: (o.base[t].min + o.added[t].min * (o.addedMult ?? 1)) * o.baseMult, max: (o.base[t].max + o.added[t].max * (o.addedMult ?? 1)) * o.baseMult };
  const conv = convertAll(based, o.skillConv, o.globalConv, o.gain);
  const accAt = Math.floor(Math.max(0, Math.floor(o.accuracy)) * accuracyFactor(o.distance));
  const accHit = !o.isAttack || o.cannotBeEvaded ? 100 : hitChance(Math.max(round(o.enemy.evasion), 0), accAt);
  const hc = accHit * (1 - (o.enemy.block || 0) / 100);
  const critRaw = Math.min(round((o.critBase + o.critFlat) * (1 + o.critInc / 100) * o.critMore * 100) / 100, 100);
  const crit = critRaw * accHit / 100;
  const critMult = 1 + Math.max(0, round(o.critBonus / 100 * (1 + o.critBonusInc / 100), 2));
  const types: TypeResult[] = []; let hitAvg = 0, critAvg = 0;
  for (const t of TYPES) {
    const s = conv.out[t]; if (!(s.min || s.max)) continue;
    const m = (1 + o.inc[t] / 100) * o.more[t];
    const hit = { min: round(s.min * m * (o.minMore?.[t] ?? 1)), max: round(s.max * m * (o.maxMore?.[t] ?? 1)) };
    const roll = (l: number) => { const p = clamp(l, 0, 100) / 100; return (hit.min + hit.max) / 2 * (1 - p) + (hit.min + 2 * hit.max) / 3 * p; };
    const a = roll(o.lucky?.[t] || 0); const c = roll(o.luckyCrit?.[t] ?? o.lucky?.[t] ?? 0) * critMult;
    const eff = (x: number) => {
      const taken = (1 + o.enemy.takenInc[t] / 100) * o.enemy.takenMore;
      const r = t === 'Physical' ? clamp(o.enemy.physDR + armourDR(o.enemy.armour, x), -100, K.enemyDRCap) : penResist(clamp(o.enemy.res[t], K.resFloor, K.resCap), o.pen[t]);
      return { m: taken * (1 - r / 100), r };
    };
    const eh = eff(a), ec = eff(c);
    types.push({ type: t, sum: s, hit, hitAvg: a, critAvg: c, eff: eh.m, resist: eh.r, hitAvgFinal: a * eh.m, critAvgFinal: c * ec.m });
    hitAvg += a * eh.m; critAvg += c * ec.m;
  }
  const averageHit = hitAvg * (1 - crit / 100) + critAvg * crit / 100;
  const averageDamage = averageHit * hc / 100;
  const speedMod = round((1 + o.speedInc / 100) * o.speedMore, 2);
  const speed = Math.min(o.rate * speedMod, 1 / K.tick * (o.repeats || 1));
  const dps = averageDamage * speed * o.dpsMult;
  const get = (t: T5) => types.find(x => x.type === t);
  const src = (ts: T5[]) => { let a = 0, b = 0; for (const t of ts) { const r = get(t); if (r) { a += r.hit.min; b += r.hit.max; } } return { min: a, max: b }; };
  const mag = 1 + (o.magnitudeInc || 0) / 100, dur = 1 + (o.durationInc || 0) / 100, rateMod = 1 + (o.faster || 0) / 100;
  const ail = (s: Range, cH: number, cC: number, pct: number, base: number, stacksMax: number, eff: number) => damagingAilment({ src: s, critMult, crit, hc, speed: speed * o.dpsMult, chanceHit: cH, chanceCrit: cC, pct: pct * mag, duration: base * dur / rateMod, rateMod, stacksMax, eff });
  const dt = 1 + (o.dotTakenInc || 0) / 100;
  const resMul = (t: T5) => 1 - clamp(o.enemy.res[t], K.resFloor, K.resCap) / 100;
  const phys = src(['Physical']), pois = src(['Physical', 'Chaos']), fire = src(['Fire']);
  const flam = flammability({ fire: (fire.min + fire.max) / 2, critMult, crit, threshold: o.enemy.threshold, flat: o.igniteChanceFlat || 0, inc: o.igniteChanceInc || 0, hitRate: hc / 100 * speed * o.dpsMult });
  const bleed = ail(phys, Math.min(o.bleedChance || 0, 100), Math.min(o.bleedChance || 0, 100), K.bleedPct * (o.aggravated ? 2 : 1), K.bleedDur, 1, dt * (1 + o.enemy.takenInc.Physical / 100) * o.enemy.takenMore);
  const poison = ail(pois, Math.min(o.poisonChance || 0, 100), Math.min(o.poisonChance || 0, 100), K.poisonPct, K.poisonDur, o.poisonStacks || 1, dt * resMul('Chaos') * (1 + o.enemy.takenInc.Chaos / 100) * o.enemy.takenMore);
  const ignite = ail(fire, flam.onHit, flam.onCrit, K.ignitePct, K.igniteDur, 1, dt * resMul('Fire') * (1 + o.enemy.takenInc.Fire / 100) * o.enemy.takenMore);
  const li = get('Lightning');
  const shockChance = li ? clamp((li.hitAvg * li.eff * (1 - crit / 100) + li.critAvg * li.eff * crit / 100) / o.enemy.threshold * K.shockChanceMult * (1 + (o.shockChanceInc || 0) / 100), 0, 100) : 0;
  return { based, conv, types, accAt, accHit, hc, critRaw, crit, critMult, critEffect: 1 - crit / 100 + crit / 100 * critMult, hitAvg, critAvg, averageHit, averageDamage, speedMod, speed, dps, bleed, poison, ignite, flam, shockChance, total: dps + bleed.dps + poison.dps + ignite.dps };
}
export function flammability(a: { fire: number; critMult: number; crit: number; threshold: number; flat: number; inc: number; hitRate: number }) {
  const one = (d: number) => (d / a.threshold * K.igniteChanceMult + a.flat) * (1 + a.inc / 100);
  const h = one(a.fire), c = one(a.fire * a.critMult);
  const avg = h * (1 - a.crit / 100) + c * a.crit / 100;
  const other = avg * Math.max(a.hitRate * K.flammabilityDur - 1, 0);
  return { perHit: avg, other, onHit: Math.min(100, h + other), onCrit: Math.min(100, c + other) };
}
export function damagingAilment(a: { src: Range; critMult: number; crit: number; hc: number; speed: number; chanceHit: number; chanceCrit: number; pct: number; duration: number; rateMod: number; stacksMax: number; eff: number }) {
  const c = a.crit / 100;
  const chance = a.chanceHit / 100 * (1 - c) + a.chanceCrit / 100 * c;
  const stacks = a.hc / 100 * chance * a.duration * a.speed;
  const pot = stacks / a.stacksMax;
  const roll = pot > 1 ? (stacks - (a.stacksMax - 1) / 2) / (stacks + 1) : 0.5;
  const hit = a.src.min + (a.src.max - a.src.min) * roll, crit = hit * a.critMult;
  const cc = 1 - Math.pow(1 - c, Math.max(pot, 1));
  const h = a.chanceHit * (1 - cc), k = a.chanceCrit * cc;
  const source = h + k > 0 ? (hit * h + crit * k) / (h + k) : 0;
  const active = Math.min(stacks, a.stacksMax);
  const one = source * a.pct * a.rateMod * a.eff;
  return { chance: chance * 100, stacks, pot, roll, source, active, one, dps: one * active, duration: a.duration };
}
export const shockDamageToEffect = 0;

/* ---------- défense complète ---------- */
export interface Defence {
  life: number; es: number; mana: number; mom: number; ward: number;
  armour: number; evasion: number; deflect: number; block: number; res: PerType; armourToEle: number; physDR: number;
  takenInc: number; takenMore: number; deflectEffect?: number; chaosDoubleES?: boolean; esBypass?: PerType; physAs?: Partial<PerType>; takenByType?: Partial<PerType>; enemyPen?: Partial<PerType>;
  /** part de l'armure appliquée au chaos */ armourToChaos?: number; /** Eternal Life : la vie ne bouge pas tant qu'il reste du bouclier */ eternal?: boolean;
}
export interface HitStep { type: T5; raw: number; dr: number; res: number; taken: number }
/** roundDR : PoB arrondit la réduction à l'entier pour les dégâts moyens (EHP), pas pour le coup maximal */
export function mitigate(d: Defence, dmg: PerType, roundDR = false) {
  const shifted = { ...dmg }; let out = 0;
  if (d.physAs) for (const t of TYPES) if (t !== 'Physical' && d.physAs[t]) { const v = dmg.Physical * d.physAs[t]! / 100; shifted[t] += v; out += v; }
  shifted.Physical = Math.max(dmg.Physical - out, 0);
  const steps: HitStep[] = []; const after = per();
  for (const t of TYPES) if (shifted[t] > 0) {
    const arm = t === 'Physical' ? d.armour : isEle(t) ? d.armour * d.armourToEle / 100 : d.armour * (d.armourToChaos || 0) / 100;
    const ar = armourDR(arm, shifted[t]);
    const dr = clamp((roundDR ? round(ar) : ar) + (t === 'Physical' ? d.physDR : 0), 0, K.playerDRCap);
    const res = penResist(d.res[t], d.enemyPen?.[t] || 0);
    const taken = shifted[t] * (1 - dr / 100) * (1 - res / 100) * Math.max((1 + d.takenInc / 100) * d.takenMore, 0) * (d.takenByType?.[t] ?? 1);
    after[t] = taken; steps.push({ type: t, raw: shifted[t], dr, res, taken });
  }
  return { shifted, after, steps, total: TYPES.reduce((s, t) => s + after[t], 0) };
}
export interface Pools { es: number; mana: number; life: number; ward: number }
export const fullPools = (d: Defence): Pools => ({ es: d.es, mana: d.mana, life: d.life, ward: d.ward });
/** applique des dégâts déjà réduits aux réserves, dans l'ordre du jeu : ES, puis mana (Mind over Matter), vie jusqu'à 1, Ward, dernier point de vie */
export function drain(d: Defence, p: Pools, after: PerType) {
  const q = { ...p }; const lost = { es: 0, mana: 0, life: 0, ward: 0 }; let over = 0;
  for (const t of ['Chaos', 'Fire', 'Cold', 'Lightning', 'Physical'] as T5[]) {
    let r = after[t]; if (!r) continue;
    const mult = t === 'Chaos' && d.chaosDoubleES !== false ? 2 : 1, by = (d.esBypass?.[t] || 0) / 100;
    const mom = d.mom / 100;
    const momPool = mom < 1 ? Math.min(q.life / (1 - mom) - q.life, q.mana) : q.mana;
    if (q.es > 0 && d.eternal && by < 1) { const x = Math.min(r, q.es / (1 - by) / mult); const e = x * (1 - by) * mult; q.es -= e; lost.es += e; if (q.es < 1e-6) q.es = 0; r -= x; }
    else if (q.es > 0 && by < 1) { const pool = by > 0 ? Math.min((momPool + q.life) / by * mult - (momPool + q.life), q.es) : q.es; const x = Math.min(r * (1 - by), pool / mult); q.es -= x * mult; lost.es += x * mult; r -= x; }
    if (mom > 0 && q.mana > 0) { const x = Math.min(r * mom, momPool); q.mana -= x; lost.mana += x; r -= x; }
    if (q.life > 0) {
      let x = Math.min(r, q.life - 1); q.life -= x; lost.life += x; r -= x;
      if (q.ward > 0) { x = Math.min(r, q.ward); q.ward -= x; lost.ward += x; r -= x; }
      if (r > 0) { x = Math.min(r, q.life); q.life -= x; lost.life += x; r -= x; }
    }
    over += r;
  }
  return { pools: q, lost, over };
}
export function hitsToDie(d: Defence, after: PerType, max = 20000) {
  const tot = TYPES.reduce((s, t) => s + after[t], 0); if (tot <= 0) return Infinity;
  let p = fullPools(d), n = 0;
  while (p.life > 0 && n < max) { const r = drain(d, p, after); p = r.pools; n++; if (p.life <= 0) return n - r.over / tot; }
  return n;
}
export function maxHit(d: Defence, t: T5) {
  let lo = 0, hi = 1000; const dies = (h: number) => { const x = per(); x[t] = h; return drain(d, fullPools(d), mitigate(d, x).after).over > 1e-9; };
  while (!dies(hi) && hi < 1e9) hi *= 2;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (dies(m)) hi = m; else lo = m; }
  return lo;
}
export interface Enemy { dmg: PerType; accuracy: number; critChance: number; critBonus: number; speedMs: number }
export function ehp(d: Defence, e: Enemy) {
  const critEff = 1 + e.critChance / 100 * e.critBonus / 100;
  const inc = per(); let raw = 0; for (const t of TYPES) { inc[t] = e.dmg[t] * critEff; raw += e.dmg[t]; }
  const m = mitigate(d, inc, true);
  const ev = evadeChance(d.evasion, e.accuracy), df = deflectChance(d.deflect, e.accuracy);
  const blockF = 1 - d.block / 100, deflF = 1 - df / 100 * (d.deflectEffect ?? K.deflectEffect) / 100;
  const avg = per(); for (const t of TYPES) avg[t] = m.after[t] * blockF * deflF;
  const hits = hitsToDie(d, avg); const total = hits / (1 - ev / 100);
  return { evade: ev, deflect: df, critEff, mitig: m, avg, hits, totalHits: total, ehp: total * raw, time: total * e.speedMs / 1000, raw };
}
/** part d'un coup physique qui étourdit : 200 % × dégâts / seuil, ignorée sous 15 % */
export const stunChance = (dmg: number, threshold: number) => { const c = Math.min(K.stunMult * dmg / threshold, 100); return c >= K.stunMin ? c : 0; };
export const shockChanceFrom = (dmg: number, th: number) => clamp(dmg / th * K.shockChanceMult, 0, 100);
