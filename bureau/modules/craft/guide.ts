// L'Établi, module Craft : recette lisible par-dessus le moteur POE2HTC (AGPL-3.0, Dboire9/POE2_HTC).
// Le moteur fournit les règles, les probabilités, les prix et le meilleur plan sans contrainte.
// Ce fichier impose un ordre fixe (un affixe visé à la fois) et raconte le plan obtenu.
import './regles.ts'; // en premier : les autres fichiers lisent ces règles au chargement
import { resolveProblem } from '../dboire9/poe2_htc/packages/optimizer/src/markovProblem.ts';
import { buildLattice } from '../dboire9/poe2_htc/packages/optimizer/src/markovLattice.ts';
import { solveLattice } from '../dboire9/poe2_htc/packages/optimizer/src/markovSolve.ts';
import { forEachOutcome } from '../dboire9/poe2_htc/packages/optimizer/src/markovCompile.ts';
import { offerValuer } from '../dboire9/poe2_htc/packages/optimizer/src/markovOffer.ts';
import { solveChain } from '../dboire9/poe2_htc/packages/optimizer/src/markovChain.ts';
import { markovVisits } from '../dboire9/poe2_htc/packages/optimizer/src/markovUses.ts';
import { boneRole } from '../dboire9/poe2_htc/packages/optimizer/src/markovFromItem.ts';
import { decodeState, prefUsed, sufUsed } from '../dboire9/poe2_htc/packages/optimizer/src/markovState.ts';
import { pricedStepOf } from '../dboire9/poe2_htc/packages/optimizer/src/markovActionTypes.ts';
import { actionCostOf } from '../dboire9/poe2_htc/packages/optimizer/src/markovActions.ts';
import { withEssenceTwins } from '../dboire9/poe2_htc/packages/optimizer/src/essenceTwins.ts';
import { indexPrices, pricesForBase, stepCost, stepPriceParts, stepAvailable, essenceLevelOf } from '../dboire9/poe2_htc/packages/optimizer/src/cost.ts';
import { limitsOf } from '../dboire9/poe2_htc/packages/engine/src/item.ts';
import { desecrationBoneFor } from '../dboire9/poe2_htc/packages/engine/src/probability.ts';
import { indexPatch } from '../dboire9/poe2_htc/packages/engine/src/indexPatch.ts';
import { CURRENCY_FLOOR } from '../dboire9/poe2_htc/packages/engine/src/types.ts';
export { indexPrices, indexPatch };

type Any = any;
// Le temps du joueur compte : secondes par orbe utilisé et par base remplacée.
export const ORB_S = 1.5, BASE_S = 30;
// Ce que coûte une base en plus de son prix : le temps, et l'effort d'en trouver une de plus (réglé par `plan` pour rester sous le maximum voulu).
const baseEffort = (cfg: any): number => (cfg.tick ?? 0) * BASE_S + (cfg.hunt ?? 0);
const WHY_NOT = 'Aucun plan possible avec ces réglages.';

// ── 1. Le modèle : états et coups du moteur, mis à plat ────────────────────────────────────────
/* Une Perfect Essence peut donner l'affixe voulu sous un autre nom : « +3 to Level of all Attack Skills » vaut « +3 to Level of all Melee Skills ».
   Même famille, même valeur ou mieux : elle compte comme l'affixe demandé. */
const COVERS: [RegExp, RegExp][] = [[/Level of all Attack Skills/, /Level of all (Melee|Projectile|Attack) Skills/], [/Level of all Spell Skills/, /Level of all (\w+ )?Spell Skills/]];
export function perfectTwins(data: Any, base: Any, t: Any, cfg: Any, buyable: (id: string, tier: string) => boolean): Any[] {
  const mod = data.mods.get(t.modId); if (mod?.source !== 'normal' || cfg.targets.some((q: Any) => data.mods.get(q.modId)?.source === 'perfect_essence')) return [];
  const want = mod.text.split('\n'), need = mod.tiers[t.minTierIndex].ranges, out: Any[] = []; if (want.length !== 1 || need.length !== 1) return [];
  for (const e of data.mods.values()) {
    if (e.source !== 'perfect_essence' || e.type !== mod.type || e.family !== mod.family || !e.id.startsWith(base.id + '/')) continue;
    const tier = e.tiers[0]; let z = 0, ok = false;
    for (const line of e.text.split('\n')) {
      const fixed = /^\+?(\d+)/.exec(line), same = line.replace(/^(\+?)\d+/, '$1#'), low = line.includes('#') ? tier.ranges[z++]?.[0] : fixed ? +fixed[1]! : NaN;
      if (low >= need[0][0] && (same === want[0] || COVERS.some(([a, b]) => a.test(line) && b.test(want[0]!)))) ok = true;
    }
    if (ok && tier.ilvl <= cfg.ilvl && buyable(e.id, tier.name)) out.push({ modId: e.id, minTierIndex: 0, slot: t.slot });
  }
  return out;
}
export function model(data: Any, rawPrices: Any, cfg: Any): Any {
  const base = data.bases.get(cfg.base), prices = pricesForBase(rawPrices, base);
  const start: Any = { base, level: cfg.ilvl, rarity: 'normal', prefixes: [], suffixes: [] };
  const side = cfg.targets.map((t: Any) => data.mods.get(t.modId).type as 'prefix' | 'suffix');
  const count = (d: string) => side.filter((x: string) => x === d).length, lim = limitsOf(base);
  const excluded = new Set<string>(cfg.excluded ?? []);
  const opts: Any = {
    restartCost: cfg.cost + baseEffort(cfg), solver: 'policy', maxIters: 20_000_000, magicCounts: true, forgemarks: false,
    spare: cfg.clean ? { prefixes: 0, suffixes: 0 } : { prefixes: lim.prefixes - count('prefix'), suffixes: lim.suffixes - count('suffix') }, ...(excluded.size ? { policy: { excluded } } : {}),
  };
  const buyable = (id: string, tier: string) => stepAvailable(rawPrices, opts.policy, { currency: 'essence', add: id, essenceLevel: essenceLevelOf(tier) } as Any);
  const asked = cfg.targets.map((t: Any, slot: number) => ({ ...t, slot }));
  const targets = withEssenceTwins(data, base, [...asked, ...asked.flatMap((t: Any) => perfectTwins(data, base, t, cfg, buyable))], cfg.ilvl, lim.crafted, buyable);
  const refuse: Any = (reason: string) => ({ answer: { reason } });
  const problem: Any = resolveProblem(data, rawPrices, start, targets, opts, boneRole(data, rawPrices, start, targets, opts.policy), refuse);
  if ('answer' in problem) return { error: problem.answer.reason ?? WHY_NOT };
  const lat: Any = buildLattice(problem, opts, refuse);
  if ('answer' in lat) return { error: lat.answer.reason ?? WHY_NOT };

  // Emplacements demandés, dans l'ordre de cfg.targets.
  const slotOf = cfg.targets.map((t: Any) => problem.slotMasks.findIndex((mask: number) => problem.list.some((x: Any, i: number) => (mask >> i & 1) && x.mods.some((m: Any) => m.mod.id === t.modId))));
  const masks: number[] = slotOf.map((s: number) => problem.slotMasks[s]);
  const n = masks.length, N = lat.N, startIdx = lat.idxOfState.get(problem.restartKey);
  const fam = (i: number): string[] => problem.list[i].mods.flatMap((m: Any) => [m.mod.family, ...(m.mod.families ?? [])]);
  const obstacles = problem.list.map((x: Any, i: number) => x.obstacle ? masks.map((mask, s) => problem.list.some((_: Any, j: number) => (mask >> j & 1) && fam(j).some((f) => fam(i).includes(f))) ? s : -1).filter((s) => s >= 0) : []);
  const bones = problem.side;
  const S = lat.allStates.map((k: Any, i: number) => {
    const s: Any = decodeState(k), f = s.forge, brick = !!f && f.fp < 0;
    const t = masks.map((mask, sl) => s.present & mask ? 2 : (s.blocked & mask) || obstacles.some((o: number[], j: number) => (s.present >> j & 1) && o.includes(sl)) ? 1 : 0);
    const cap = s.rarity === 'rare' ? null : s.rarity === 'magic' ? 1 : 0;
    const used = { prefix: prefUsed(s, bones) + (brick || !f ? 0 : f.fjp), suffix: sufUsed(s, bones) + (brick || !f ? 0 : f.fjs) };
    const max = { prefix: cap ?? problem.baseLimits?.prefixes ?? lim.prefixes, suffix: cap ?? problem.baseLimits?.suffixes ?? lim.suffixes };
    const good = f && !brick && f.fp ? masks.findIndex((m) => m & f.fp) : -1;
    return { r: s.rarity === 'normal' ? 0 : s.rarity === 'magic' ? 1 : 2, t, used, max, brick, goal: lat.isGoalIdx[i] === 1,
      fr: !f || brick ? 0 : good >= 0 ? good + 1 : n + 1, junk: { prefix: s.jp, suffix: s.js }, fjp: brick || !f ? 0 : f.fjp, fjs: brick || !f ? 0 : f.fjs,
      flag: s.flagged === 0 ? 0 : s.flagged === 1 ? -1 : s.flagged === 2 ? -2 : 1 + Math.max(0, masks.findIndex((m) => m >> (s.flagged - 3) & 1)) };
  });

  /* Un os sur un côté plein : POE2HTC suppose qu'avec un Omen of Necromancy il remplace un affixe de ce côté même s'il reste de la place
     de l'autre. Aucune source ne le confirme : le jeu dit seulement qu'un affixe part quand l'objet est plein (poe2db, Desecrated Modifiers).
     On ne le conseille donc que sur un objet plein. */
  for (let i = 0; i < lat.N; i++) { const s = S[i], open = (d: string) => s.used[d] < s.max[d]; if (s.r === 2 && open('prefix') !== open('suffix')) lat.compiled[i] = lat.compiled[i].filter((c: Any) => { const a = c.def.action; return a.currency !== 'desecrate' || !a.side || open(a.side); }); }
  const sol: Any = solveLattice(problem, lat, opts, refuse);
  if ('answer' in sol) return { error: sol.answer.reason ?? WHY_NOT };

  const acts: Any[] = [], actIdx = new Map<string, number>();
  const actOf = (a: Any) => { const k = JSON.stringify(a); let i = actIdx.get(k); if (i === undefined) { i = acts.length; actIdx.set(k, i); acts.push(a); } return i; };
  const restart = actOf({ currency: 'restart' });
  const moves: Any[][] = lat.compiled.map((L: Any[], i: number) => L.map((c) => {
    if (c.isRestart) return { a: restart, r: 1, cost: 0, to: [], p: [], c };
    const { currency, ...rest } = c.def.action;
    return { a: actOf({ currency, ...rest }), r: 0, cost: c.cost, to: [] as number[], p: [] as number[], c, thrown: 0, i };
  }));
  // Omen of Whittling : le Chaos retire l'affixe de plus bas niveau. Quand le bon affixe est sorti trop faible, c'est lui (ou un
  // affixe inutile encore plus bas) qui part, jamais un affixe voulu de niveau plus haut.
  const WHITTLE: Any = { currency: 'chaos', whittling: true };
  if (rawPrices.omens?.OmenofWhittling > 0 && stepAvailable(rawPrices, opts.policy, pricedStepOf(WHITTLE)) && !excluded.has('OmenofWhittling')) {
    const lv = cfg.targets.map((t: Any, k: number) => { const T = data.mods.get(t.modId).tiers; return { need: Math.min(...problem.list.filter((x: Any, i: number) => masks[k]! >> i & 1).flatMap((x: Any) => x.mods.map((m: Any) => m.mod.tiers[m.minIndex].ilvl))), low: T.slice(0, t.minTierIndex).filter((x: Any) => x.ilvl <= cfg.ilvl).reduce((a: number, x: Any) => Math.max(a, x.ilvl), 0) }; });
    // Part des affixes ordinaires de ce côté qui sont d'un niveau plus bas que la version trop faible.
    const under = (d: string, L: number) => { let u = 0, w = 0; for (const m of data.mods.values()) if (m.type === d && m.source === 'normal' && m.id.startsWith(base.id + '/')) for (const t of m.tiers) if (t.ilvl <= cfg.ilvl) { w += t.weight || 0; if (t.ilvl < L) u += t.weight || 0; } return w ? u / w : .7; };
    const share = lv.map((v: Any) => ({ prefix: under('prefix', v.low), suffix: under('suffix', v.low) })), cost = actionCostOf(prices, WHITTLE), wa = actOf(WHITTLE), an = actOf({ currency: 'annul' }), ex = actOf({ currency: 'exalt', strength: 'base' });
    const outs = (i: number, a: number) => { const m = moves[i]!.find((m) => m.a === a), L: [number, number][] = []; if (m) forEachOutcome(m.c, i, (j, p) => { if (p > 0) L.push([j, p]); }); return L; };
    for (let i = 0; i < N; i++) {
      const s = S[i], b = s.t.indexOf(1), raw: Any = decodeState(lat.allStates[i]); if (s.r !== 2 || b < 0 || s.t.lastIndexOf(1) !== b || s.flag || s.brick || s.goal || !(raw.blocked & masks[b]!)) continue;
      if (s.t.some((v: number, k: number) => v === 2 && s.fr !== k + 1 && !problem.list.some((x: Any, z: number) => (masks[k]! >> z & 1) && x.fractured) && lv[k].need <= lv[b].low)) continue;
      const gone = outs(i, an).map(([j]) => ({ j, d: S[j].t[b] === 0 ? 'low' : S[j].t.some((v: number, k: number) => v !== s.t[k]) ? '' : S[j].junk.prefix < s.junk.prefix ? 'prefix' : 'suffix' })), at = (d: string) => gone.find((g) => g.d === d)?.j;
      if (at('low') === undefined) continue; const q = share[b], P: Any = { low: 0, prefix: 0, suffix: 0 };
      // Combien d'affixes inutiles sont plus bas : tirage indépendant pour chacun.
      const bin = (k: number, m: number, p: number) => { let c = 1; for (let z = 0; z < k; z++) c = c * (m - z) / (z + 1); return c * p ** k * (1 - p) ** (m - k); };
      for (let x = 0; x <= s.junk.prefix; x++) for (let y = 0; y <= s.junk.suffix; y++) { const p = bin(x, s.junk.prefix, q.prefix) * bin(y, s.junk.suffix, q.suffix); if (x + y) { P.prefix += p * x / (x + y); P.suffix += p * y / (x + y); } else P.low += p; }
      const mix = new Map<number, number>(); let ok = true;
      for (const d of ['low', 'prefix', 'suffix']) { if (!(P[d] > 0)) continue; const j = at(d), L = j === undefined ? [] : outs(j, ex); if (!L.length) { ok = false; break; } for (const [z, p] of L) mix.set(z, (mix.get(z) ?? 0) + P[d] * p); }
      if (ok) moves[i]!.push({ a: wa, r: 0, cost, to: [...mix.keys()], p: [...mix.values()], c: { offer: 1, cost, def: { action: WHITTLE, cost } }, thrown: 0, i });
    }
  }
  /* Omens of Erasure : le Chaos ne retire qu'un préfixe (Sinistral) ou qu'un suffixe (Dextral), puis ajoute un affixe au hasard.
     POE2HTC sait les chiffrer mais ne les joue pas : on les compose, retrait d'un seul côté puis ajout. Essayé dès qu'un affixe
     voulu, non fracturé, est à l'abri de l'autre côté. */
  for (const d of ['prefix', 'suffix']) for (const strength of ['base', 'greater', 'perfect']) {
    const E: Any = { currency: 'chaos', strength, erase: 1, side: d }, id = d === 'prefix' ? 'OmenofSinistralErasure' : 'OmenofDextralErasure', st = pricedOf(E);
    if (!(rawPrices.omens?.[id] > 0) || excluded.has(id) || !stepAvailable(rawPrices, opts.policy, st)) continue;
    const cost = stepCost(prices, st), an = actOf({ currency: 'annul' }), ex = actOf({ currency: 'exalt', strength }); if (!isFinite(cost)) continue;
    let ea = -1; const ix = moves.map((L) => new Map(L.map((m) => [m.a, m]))), memo = new Map<number, [number, number][]>();
    const outs = (i: number, a: number) => { const m = ix[i]!.get(a), L: [number, number][] = []; if (m) forEachOutcome(m.c, i, (j, p) => { if (p > 0) L.push([j, p]); }); return L; };
    const adds = (j: number) => { let L = memo.get(j); if (!L) memo.set(j, L = outs(j, ex)); return L; };
    for (let i = 0; i < N; i++) {
      const s = S[i]; if (s.r !== 2 || s.brick || s.goal || !s.used[d] || !s.t.some((v: number, k: number) => v === 2 && s.fr !== k + 1 && side[k] !== d)) continue;
      const gone = outs(i, an).filter(([j]) => S[j].used[d] < s.used[d]), q = gone.reduce((a, [, p]) => a + p, 0); if (!(q > 0)) continue;
      const mix = new Map<number, number>(); let ok = true;
      for (const [j, p] of gone) { const L = adds(j); if (!L.length) { ok = false; break; } for (const [z, w] of L) mix.set(z, (mix.get(z) ?? 0) + p / q * w); }
      if (ok) { if (ea < 0) ea = actOf(E); moves[i]!.push({ a: ea, r: 0, cost, to: [...mix.keys()], p: [...mix.values()], c: { offer: 1, cost, def: { action: E, cost } }, thrown: 0, i }); }
    }
  }
  const M0: Any = {};
  // Un ossement montre trois affixes : on garde celui qui mène au plus court selon V.
  function reweigh(V: Float64Array) {
    M0.Vkeep = V;
    const val = offerValuer(V, lat.widestOffer), w = new Float64Array(lat.widestOffer);
    for (const L of moves) for (const m of L) {
      if (m.r) continue;
      if (m.c.offer > 1) {
        if (m.c.to.every((j: number) => !isFinite(V[j]))) { m.dead = 1; continue; }
        val.keepWeights(m.c, w, true, true); m.thrown = val.last.throw;
        m.to = []; m.p = []; m.c.to.forEach((j: number, k: number) => { if (w[k] > 0) { m.to.push(j); m.p.push(w[k]); } });
        m.cost = m.c.cost + (m.thrown > 0 ? m.thrown * m.c.rerollCost : 0);
      } else if (!m.to.length) forEachOutcome(m.c, m.i, (j, p) => { if (p > 0) { m.to.push(j); m.p.push(p); } });
      let self = 0; const to: number[] = [], p: number[] = [];
      m.to.forEach((j: number, k: number) => { if (j === m.i) self += m.p[k]; else { to.push(j); p.push(m.p[k]); } });
      m.stuck = self > 1 - 1e-12; const q = 1 - self; m.xto = to; m.xp = Float64Array.from(p, (x) => x / q); m.xreal = m.cost / q; m.xcost = (m.cost + (cfg.tick ?? 0) * ORB_S) / q;
    }
  }
  reweigh(sol.V);
  const wt = cfg.targets.map((t: Any) => data.mods.get(t.modId).tiers.slice(t.minTierIndex).reduce((a: number, x: Any) => a + (x.weight || 0), 0)), srt = wt.slice().sort((a: number, b: number) => b - a);
  M0.weightless = wt.map((w: number) => !w);
  M0.rare = wt.map((w: number) => w ? srt.indexOf(w) : 0);
  return Object.assign(M0, { cfg, data, base, prices, problem, n, side, masks, S, N, acts, moves, start: startIdx, restart, reweigh, Vfree: sol.V, free: sol.V[startIdx] + cfg.cost + baseEffort(cfg), exact: sol.bound === 'exact', keys: lat.allStates, lat });
}

// ── 2. Coût exact d'un plan fixe ───────────────────────────────────────────────────────────────
const NOWHERE: number[] = [], NOPROB = new Float64Array(0), never = () => false;
function evaluate(M: Any, pol: Int32Array, real = false): Any {
  const { N, moves } = M, isTerm = new Uint8Array(N), to = new Array(N), prob = new Array(N), cost = new Float64Array(N), c = new Float64Array(N), q = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const m = pol[i]! < 0 ? undefined : moves[i][pol[i]!];
    if (!m || m.r || m.stuck || m.dead) { isTerm[i] = 1; to[i] = NOWHERE; prob[i] = NOPROB; if (m && m.r) q[i] = 1; else if (!M.S[i].goal) c[i] = Infinity; continue; }
    to[i] = m.xto; prob[i] = m.xp; cost[i] = real ? m.xreal : m.xcost;
  }
  if (!solveChain({ n: N, isTerm, to, prob, cost }, c, q, { tol: 1e-6, sweeps: 1e6, late: never })) return null;
  const s = M.start, R = (M.cfg.cost + (real ? 0 : baseEffort(M.cfg)) + c[s]!) / (1 - q[s]!);
  if (!(isFinite(R) && R > 0)) return null;
  const V = new Float64Array(N); for (let i = 0; i < N; i++) V[i] = c[i]! + q[i]! * R;
  return { pol, V, R };
}
const qOf = (m: Any, V: Float64Array, R: number) => {
  if (m.r) return R; if (m.stuck || m.dead) return Infinity;
  let v = m.xcost; for (let k = 0; k < m.xto.length; k++) v += m.xp[k] * V[m.xto[k]]!; return v;
};
function visits(M: Any, pol: Int32Array): Float64Array {
  const { N, moves } = M, at: Int32Array = M.at ??= new Int32Array(N).fill(-1), L: number[] = [M.start], outStart: number[] = [0], outTo: number[] = [], outProb: number[] = [], act: number[] = [], goal: number[] = []; at[M.start] = 0;
  for (let k = 0; k < L.length; k++) {
    const i = L[k]!, m = pol[i]! < 0 ? undefined : moves[i][pol[i]!]; goal.push(M.S[i].goal ? 1 : 0); act.push(m ? m.r ? 1 : 0 : -1);
    if (m && !m.r && !M.S[i].goal) for (let z = 0; z < m.to.length; z++) { const j = m.to[z]; if (at[j]! < 0) { at[j] = L.length; L.push(j); } outTo.push(at[j]!); outProb.push(m.p[z]); }
    outStart.push(outTo.length);
  }
  for (const i of L) at[i] = -1;
  const v = markovVisits({ keys: L.map((i) => M.keys[i]), act: Int32Array.from(act), actions: [{ currency: 'chaos' }, { currency: 'restart', cost: 0 }], outStart: Int32Array.from(outStart), outTo: Int32Array.from(outTo), outProb: Float64Array.from(outProb), goal: Uint8Array.from(goal), restartIdx: 0 } as Any), x = new Float64Array(N);
  if (v) L.forEach((i, k) => { x[i] = v.visits[k]!; });
  return x;
}

// ── 3. Plan lisible ────────────────────────────────────────────────────────────────────────────
/* Une phase = les bons affixes présents (et lequel est fracturé). Dans une phase, la décision ne dépend
   que de ce qui se voit : rareté, place du bon côté, palier bloquant, affixe désécré, quatre affixes ou non.
   Tant que le premier affixe visé n'est pas là, le reste est ignoré : on ne poursuit qu'une chose. */
function frame(M: Any, ords: number[][], fine = false): Any {
  const main = ords[0]!; // les ordres suivants ne servent que si leur premier affixe tombe avant celui du principal
  const { N, S, n, side } = M, of = new Int32Array(N).fill(-1), info: Any[] = [], keys = new Map<string, number>();
  for (let i = 0; i < N; i++) {
    const s = S[i]; if (s.goal || s.brick) continue;
    const ord = ords.find((o) => s.fr === o[0]! + 1) ?? ords.find((o) => s.t[o[0]!] === 2) ?? main, on = s.t[ord[0]!] === 2 || s.fr >= 1 && s.fr <= n;
    const have: number[] = on ? ord.filter((t) => s.t[t] === 2) : [], aim = ord.find((t) => !have.includes(t)) ?? -1, d = (aim < 0 ? s.junk.suffix ? 'suffix' : 'prefix' : side[aim]) as 'prefix' | 'suffix';
    const low = s.t[aim] === 1, c = s.used.prefix + s.used.suffix, room = s.used[d] < s.max[d], four = s.r === 2 && !s.fr && c >= 4;
    const ph = have.slice().sort().join('') + '/' + s.fr;
    // Places à laisser vides : après la fracture, un seul affixe inutile suffit au Chaos, les autres sont à retirer.
    const many = !!M.cfg.clean && s.r === 2 && s.fr > 0 && s.fr <= n && s.junk.prefix + s.junk.suffix + s.t.filter((v: number) => v === 1).length >= 2;
    const two = fine && s.r === 2 && s.max[d] - s.used[d] >= 2; // vue fine : reste-t-il au moins deux places du bon côté ?
    const oj = s.r === 2 && s.junk[d === 'prefix' ? 'suffix' : 'prefix'] > 0; // un affixe inutile de l'autre côté
    const o = d === 'prefix' ? 'suffix' : 'prefix', cap = s.r === 2 && !room && s.used[o] >= s.max[o]; // objet plein : un os y remplace un affixe
    const cell = [s.r, room ? 1 : 0, low ? 1 : 0, s.flag ? 1 : 0, s.r === 1 ? c : four ? 1 : 0, s.r === 2 && !room && s.junk[d] ? 1 : 0, two ? 1 : 0, many ? 1 : 0, oj ? 1 : 0, aim < 0 ? (s.junk.prefix ? 2 : 0) + (s.junk.suffix ? 1 : 0) : 0, cap ? 1 : 0].join('|');
    const k = ph + '#' + cell; let g = keys.get(k);
    if (g === undefined) { g = info.length; keys.set(k, g); info.push({ k, ph, cell, have, aim, r: s.r, room, low, four, two, many, oj, cap, c, flag: !!s.flag, fc: s.fr, st: [] }); }
    of[i] = g; info[g].st.push(i);
  }
  // Quand l'autre côté est plein, le moteur n'offre plus l'orbe avec l'omen de côté : l'orbe nu fait la même chose.
  const twins: number[][] = M.twins ??= M.acts.flatMap((a: Any, i: number) => { if (!a.side || !['exalt', 'desecrate'].includes(a.currency)) return []; const k = JSON.stringify({ ...a, side: undefined }), j = M.acts.findIndex((b: Any) => !b.side && JSON.stringify(b) === k); return j < 0 ? [] : [[i, j]]; });
  const table = M.table ??= M.moves.map((L: Any[], i: number) => { const t = new Map<number, number>(), s = S[i]; L.forEach((v, j) => { if (!t.has(v.a)) t.set(v.a, j); });
    for (const [a, b] of twins) { const d = M.acts[a!].side as 'prefix' | 'suffix', o = d === 'prefix' ? 'suffix' : 'prefix'; if (!t.has(a!) && t.has(b!) && s.r === 2 && s.used[d] < s.max[d] && s.used[o] >= s.max[o]) t.set(a!, t.get(b!)!); }
    return t; });
  for (const g of info) { const c = new Map<number, number>(); for (const i of g.st) for (const a of table[i].keys()) c.set(a, (c.get(a) ?? 0) + 1); g.opts = [...c].filter(([a, x]) => (x >= g.st.length * .5 || M.acts[a].light) && (g.have.length || !slotAim(M, a) || slotAim(M, a) === g.aim + 1)).map(([a]) => a); g.era = g.opts.filter((a: number) => M.acts[a].erase); g.opts = g.opts.filter((a: number) => !M.acts[a].erase); if (!g.opts.length) g.opts = [M.restart]; }
  return { ords, ord: main, of, info, table, keys };
}
/* 1 + l'affixe voulu que garantit une essence, sinon 0. */
const slotAim = (M: Any, a: number): number => (M.slotAim ??= M.acts.map((x: Any) => x.target ? 1 + M.masks.findIndex((m: number) => M.problem.list.some((t: Any, i: number) => (m >> i & 1) && t.mods.some((y: Any) => y.mod.id === x.target))) : 0))[a];
function step1(M: Any, F: Any, ch: number[], i: number): number {
  if (M.S[i].goal || !M.moves[i].length) return -1; const t = F.table[i], c = F.of[i] >= 0 ? ch[F.of[i]]! : -1;
  return t.get(c) ?? (c >= 0 && M.acts[c].light ? t.get(M.plainAnnul ??= M.acts.findIndex((a: Any) => a.currency === 'annul' && !a.light && !a.side)) : undefined) ?? t.get(M.restart) ?? 0;
}
function policy(M: Any, F: Any, ch: number[]): Int32Array { const pol = new Int32Array(M.N).fill(-1); for (let i = 0; i < M.N; i++) pol[i] = step1(M, F, ch, i); return pol; }
/* Prix d'une recette en ne regardant que les situations qu'elle traverse vraiment. Le détail partout (`V`, `pol`) n'est calculé que si on le demande. */
function quick(M: Any, F: Any, ch: number[]): number | null {
  const at: Int32Array = M.at ??= new Int32Array(M.N).fill(-1), L = [M.start], to: Any[] = [], prob: Any[] = [], cost: number[] = [], term: number[] = [], q0: number[] = [], bad: number[] = []; at[M.start] = 0;
  for (let k = 0; k < L.length; k++) {
    const i = L[k]!, a = step1(M, F, ch, i), m = a < 0 ? undefined : M.moves[i][a];
    if (!m || m.r || m.stuck || m.dead) { term.push(1); to.push(NOWHERE); prob.push(NOPROB); cost.push(0); q0.push(m?.r ? 1 : 0); bad.push(!m?.r && !M.S[i].goal ? 1 : 0); continue; }
    const T = new Int32Array(m.xto.length); for (let z = 0; z < T.length; z++) { const j = m.xto[z]; if (at[j]! < 0) { at[j] = L.length; L.push(j); } T[z] = at[j]!; }
    term.push(0); to.push(T); prob.push(m.xp); cost.push(m.xcost); q0.push(0); bad.push(0);
  }
  for (const i of L) at[i] = -1;
  const n = L.length, c = Float64Array.from(bad, (b) => b ? Infinity : 0), q = Float64Array.from(q0);
  if (!solveChain({ n, isTerm: Uint8Array.from(term), to, prob, cost: Float64Array.from(cost) }, c, q, { tol: 1e-6, sweeps: 1e6, late: never })) return null;
  const R = (M.cfg.cost + baseEffort(M.cfg) + c[0]!) / (1 - q[0]!); return isFinite(R) && R > 0 ? R : null;
}
const evalChoice = (M: Any, F: Any, ch: number[]): Any => { const R = quick(M, F, ch); return R === null ? null : lazy(M, F, ch, R); };
const lazy = (M: Any, F: Any, ch: number[], R: number): Any => { let p: Any, V: Any; const o: Any = { ch, F, R }; const pol = () => p ??= policy(M, F, ch); Object.defineProperty(o, 'pol', { enumerable: true, get: pol }); Object.defineProperty(o, 'V', { enumerable: true, get: () => V ??= evaluate(M, pol())!.V }); return o; };
const also = (o: Any, x: Any): Any => { const z: Any = lazyCopy(o); return Object.assign(z, x); };
const lazyCopy = (o: Any): Any => Object.create(Object.getPrototypeOf(o), Object.getOwnPropertyDescriptors(o));
const qAt = (M: Any, F: Any, i: number, a: number, V: Float64Array, R: number) => { const j = F.table[i].get(a); return j === undefined ? R : Math.min(1e13, qOf(M.moves[i][j], V, R)); };
function freePolicy(M: Any): Int32Array {
  const pol = new Int32Array(M.N).fill(-1);
  for (let i = 0; i < M.N; i++) { if (M.S[i].goal) continue; let bv = Infinity; M.moves[i].forEach((m: Any, j: number) => { const v = qOf(m, M.Vfree, M.free); if (v < bv) { bv = v; pol[i] = j; } }); }
  return pol;
}
/* Départ : ce que préfère le meilleur plan sans contrainte, en moyenne sur les états qui se ressemblent. */
function seed(M: Any, ords: number[][]): Any {
  const F = frame(M, ords);
  const pickOn = (states: (g: Any) => number[], w?: Float64Array) => F.info.map((g: Any) => { let b = g.opts[0], bv = Infinity; for (const a of g.opts) { let v = 0; for (const i of states(g)) v += (w ? w[i]! : 1) * qAt(M, F, i, a, M.Vfree, M.free); if (v < bv) { bv = v; b = a; } } return b; });
  const ch = pickOn((g) => g.st); let e = evalChoice(M, F, ch);
  // Les gestes que le plan libre fait le plus souvent dans chaque case : presque toujours un meilleur départ.
  { const w = M.freeVisits ??= visits(M, freePolicy(M)), on = F.info.map((g: Any) => g.st.some((i: number) => w[i] > 0)), c2 = pickOn((g) => g.st.filter((i: number) => w[i] > 0), w), e2 = evalChoice(M, F, F.info.map((_: Any, q: number) => on[q] ? c2[q] : ch[q])); if (e2 && (!e || e2.R < e.R)) e = e2; }
  for (const list of e ? [] : [['transmute', 'augment', 'essence', 'regal', 'desecrate', 'exalt'], ['alchemy', 'perfect-essence', 'desecrate', 'exalt', 'chaos'], ['alchemy', 'desecrate', 'exalt', 'chaos'], ['transmute', 'essence', 'regal', 'perfect-essence', 'desecrate', 'exalt', 'chaos']]) {
    const strict = list[0] === 'transmute';
    e = evalChoice(M, F, F.info.map((g: Any) => { if (strict && g.r === 1 && !g.have.length && !g.room) return M.restart; for (const k of list) { if (k === 'exalt' && !g.room) continue; const L = g.opts.filter((x: number) => M.acts[x].currency === k), a = L.find((x: number) => M.acts[x].side === M.side[g.aim]) ?? L[0]; if (a !== undefined) return a; } return M.restart; }));
    if (e) break;
  }
  return e;
}
function improve(M: Any, cur: Any, rounds: number): Any {
  const F = cur.F;
  for (let it = 0; it < rounds; it++) {
    const x = visits(M, cur.pol), cand: Any[] = [];
    F.info.forEach((g: Any, q: number) => {
      const w0 = g.st.map((i: number) => x[i]!), any = w0.some((v: number) => v > 1e-12); if (!any && it % 3) return; // cases non visitées : revues de temps en temps
      const st = any ? g.st.filter((_: number, z: number) => w0[z]! > 1e-12) : g.st, w = any ? w0.filter((v: number) => v > 1e-12) : w0; let now = 0, b: Any = null;
      st.forEach((i: number, z: number) => { const p = any ? w[z] : 1; if (p) now += p * Math.min(1e13, cur.V[i]); });
      for (const a of g.opts) { if (a === cur.ch[q]) continue; let v = 0; st.forEach((i: number, z: number) => { const p = any ? w[z] : 1; if (p) v += p * qAt(M, F, i, a, cur.V, cur.R); }); if (v < now - 1e-6 * (1 + now) && (!b || v < b.v)) b = { v, a, q, d: any ? now - v : 0 }; }
      if (b) cand.push(b);
    });
    if (!cand.length) break;
    const all = cur.ch.slice(); cand.forEach((b) => { all[b.q] = b.a; });
    let nx = evalChoice(M, F, all);
    if (!nx || nx.R >= cur.R * (1 - 1e-7)) {
      nx = null; const idle = cand.filter((b) => !b.d);
      for (const b of cand.filter((c) => c.d).sort((p, q) => q.d - p.d).slice(0, 6)) { const one = cur.ch.slice(); idle.forEach((c) => { one[c.q] = c.a; }); one[b.q] = b.a; const e = evalChoice(M, F, one); if (e && e.R < cur.R * (1 - 1e-7)) { nx = e; break; } }
    }
    if (!nx) break; cur = nx;
  }
  return cur;
}
/* Rangement : on retire des gestes un par un (cas rares abandonnés, coups de chance ignorés, orbes
   d'appoint remplacés par celui qu'on utilise déjà) tant que la recette ne coûte presque pas plus cher. */
const TOL = ((globalThis as Any).TOL ?? [.003, .008, .015]) as number[], CAP = (globalThis as Any).CAP ?? 1.05;
function tidy(M: Any, cur: Any): Any {
  const F = cur.F, cap = cur.R * CAP, alias = new Map<string, string>(), alch = M.acts.findIndex((a: Any) => a.currency === 'alchemy');
  const look = (c: Any) => { const x = visits(M, c.pol), P = new Map<string, Any>(); let k = 0; F.info.forEach((g: Any, q: number) => { const u = g.st.reduce((a: number, i: number) => a + x[i]!, 0); let p = P.get(g.ph); if (!p) P.set(g.ph, p = { ph: g.ph, have: g.have, fc: g.fc, aim: g.aim, u: 0, L: [], A: new Map() }); if (u > 0 && c.ch[q] !== M.restart) { p.u += u; p.A.set(c.ch[q], (p.A.get(c.ch[q]) ?? 0) + u); } p.L.push([q, u, g]); }); for (const p of P.values()) { const c = P.get(alias.get(p.ph) ?? '')?.A; for (const a of p.A.keys()) if (!c?.has(a)) k++; } return { P, k }; };
  let now = look(cur);
  const take = (ch: number[], tol: number, link?: [string, string]) => {
    if (link) { if (alias.get(link[0]) === link[1]) return false; } else if (ch.every((a, i) => a === cur.ch[i])) return false;
    const e = evalChoice(M, F, ch); if (!e || e.R > Math.min(cap, cur.R * (1 + tol))) return false;
    const old = link && alias.get(link[0]); if (link) alias.set(link[0], link[1]); const l = look(e);
    const win = 1 - e.R / cur.R; if (l.k > now.k + (win > .008 ? 1 : 0) || l.k === now.k && win < 1e-6) { if (link) { if (old) alias.set(link[0], old); else alias.delete(link[0]); } return false; }
    cur = e; now = l; return true; };
  const swap = (f: (g: Any, a: number) => number | undefined) => cur.ch.map((a: number, q: number) => { const g = F.info[q], b = f(g, a); return b !== undefined && (b === M.restart || g.opts.includes(b)) ? b : a; });
  const copy = (from: string, to: string) => cur.ch.map((a: number, q: number) => { const g = F.info[q]; if (g.ph !== from) return a; const j = F.keys.get(to + '#' + g.cell); return j !== undefined && g.opts.includes(cur.ch[j]) ? cur.ch[j] : a; });
  for (const tol of TOL) for (let pass = 0; pass < 2; pass++) {
    const was = now.k;
    // Mauvais affixe fracturé : nouvelle base.
    take(swap((g) => g.fc && !F.ords.some((o: number[]) => g.fc === o[0]! + 1) ? M.restart : undefined), tol * 1.5);
    take(swap((g) => g.fc > M.n ? M.restart : undefined), tol * 1.5);
    if (alch >= 0) take(swap((g) => g.r === 0 ? alch : undefined), tol);
    // Un bon affixe tombé en avance : même geste que sans lui.
    for (const p of [...now.P.values()].filter((p: Any) => p.u > 0 && p.have.length > 1 && !alias.has(p.ph)).sort((a: Any, b: Any) => a.u - b.u)) for (const q of [...now.P.values()].filter((q: Any) => q.u > 0 && q.ph !== p.ph && !alias.has(q.ph) && q.fc === p.fc && q.aim === p.aim && q.have.length && q.have.length < p.have.length && q.have.every((t: number) => p.have.includes(t)) && p.have.every((t: number) => q.have.includes(t) || !M.weightless[t])).sort((a: Any, b: Any) => a.have.length - b.have.length)) if (take(copy(p.ph, q.ph), tol, [p.ph, q.ph])) break;
    const heirs = (ph: string) => [ph, ...[...alias].filter(([, b]) => b === ph).map(([a]) => a)];
    for (const p of [...now.P.values()].filter((p: Any) => p.u > 0 && !alias.has(p.ph)).sort((a: Any, b: Any) => a.u - b.u)) {
      const H = heirs(p.ph), U = new Map<number, number>(); for (const h of H) for (const [a, u] of now.P.get(h).A) U.set(a, (U.get(a) ?? 0) + u); const A = [...U].sort((a, b) => a[1] - b[1]).map((z) => z[0]);
      if (p.have.length && !(F.ords.some((o: number[]) => p.have.includes(o[0]!)) && p.have.length === 1) && p.u < 1 && take(swap((g) => H.includes(g.ph) ? M.restart : undefined), tol)) continue;
      if (A.length > 1) for (const from of A) for (const to of [...A.slice().reverse(), M.restart]) if (from !== to && take(swap((g, a) => H.includes(g.ph) && a === from ? to : undefined), tol)) break;
    }
    if (now.k === was) break;
  }
  for (const [a, b] of alias) if (alias.has(b)) alias.set(a, alias.get(b)!);
  for (const [a, b] of alias) if (F.info.some((g: Any, q: number) => { const j = g.ph === a ? F.keys.get(b + '#' + g.cell) : undefined; return j !== undefined && cur.ch[j] !== cur.ch[q]; })) alias.delete(a);
  return also(cur, { alias, k: now.k });
}
/* Suites de gestes qu'une amélioration case par case ne trouve pas, car elles ne paient qu'ensemble :
   ossement sur la place libre, Omen of Light pour retirer le raté, et on recommence sans toucher au reste. */
function combos(M: Any, cur: Any): Any {
  const F = cur.F, A = M.acts, find = (f: (a: Any) => boolean) => A.map((a: Any, i: number) => f(a) ? i : -1).filter((i: number) => i >= 0), light = find((a) => a.currency === 'annul' && a.light)[0];
  if (light === undefined) return cur;
  for (let pass = 0; pass < 2; pass++) {
    const x = visits(M, cur.pol), use = new Map<string, number>(); F.info.forEach((g: Any, q: number) => { const h = cur.alias.get(g.ph) ?? g.ph; use.set(h, (use.get(h) ?? 0) + g.st.reduce((a: number, i: number) => a + x[i]!, 0)); });
    let top = cur;
    for (const [ph, u] of use) { const g0 = F.info.find((g: Any) => g.ph === ph); if (!(u > .05) || !g0.have.length || g0.aim < 0) continue; const d = M.side[g0.aim], mine = (g: Any) => g.r === 2 && (g.ph === ph || cur.alias.get(g.ph) === ph);
      const clean = find((a) => a.currency === 'annul' && !a.light && (!a.side || a.side === d));
      for (const bone of find((a) => a.currency === 'desecrate' && !a.boss && (!a.side || a.side === d))) for (const off of [-1, ...clean]) {
        const ch = cur.ch.map((c: number, q: number) => { const g = F.info[q]; if (!mine(g)) return c; const w = g.flag ? light : g.room && !g.low ? bone : off; return w >= 0 && g.opts.includes(w) ? w : c; });
        const e = evalChoice(M, F, ch); if (e && e.R < top.R * .998) top = also(e, { alias: cur.alias, k: cur.k }); } }
    if (top === cur) break; cur = top;
  }
  return cur;
}
/* Fin de recette, quand il reste deux places : un exalt d'abord (peu cher), et la dernière place gardée pour la boucle
   ossement + Omen of Light. Si l'affixe sort trop faible, l'Omen of Whittling le retire sans toucher aux autres. */
function finish(M: Any, cur: Any): Any {
  const A = M.acts, O = cur.F, F = frame(M, O.ords, true), find = (f: (a: Any) => boolean) => A.map((a: Any, i: number) => f(a) ? i : -1).filter((i: number) => i >= 0), light = find((a) => a.currency === 'annul' && a.light)[0], wh = find((a) => a.whittling)[0];
  const e0 = evalChoice(M, F, F.info.map((g: Any) => { const c = cur.ch[O.of[g.st[0]]]; return c === M.restart || g.opts.includes(c) ? c : M.restart; })); if (!e0) return cur;
  const start = also(e0, { alias: cur.alias, k: cur.k }); let top = start;
  const x = visits(M, top.pol), use = new Map<string, number>(); F.info.forEach((g: Any) => { const h = cur.alias.get(g.ph) ?? g.ph; use.set(h, (use.get(h) ?? 0) + g.st.reduce((a: number, i: number) => a + x[i]!, 0)); });
  for (const [ph, u] of use) {
    const g0 = F.info.find((g: Any) => g.ph === ph); if (!(u > .02) || g0.have.length < 2 || g0.aim < 0) continue;
    const d = M.side[g0.aim], mine = (g: Any) => g.r === 2 && (g.ph === ph || cur.alias.get(g.ph) === ph), ok = (a: Any) => !a.side || a.side === d;
    const put = (f: (g: Any) => number | undefined, from: Any) => { const ch = from.ch.map((c: number, q: number) => { const g = F.info[q], w = mine(g) ? f(g) : undefined; return w !== undefined && w >= 0 && g.opts.includes(w) ? w : c; }); if (ch.every((c: number, q: number) => c === from.ch[q])) return; const e = evalChoice(M, F, ch); if (e && e.R < top.R * .9998) top = also(e, { alias: cur.alias, k: cur.k }); };
    if (wh !== undefined) put((g) => g.low && !g.flag ? wh : undefined, top);
    if (light === undefined) continue;
    // Un réglage à la fois : l'exalt avec l'ossement le plus courant, puis les autres ossements, puis sans Whittling.
    const bones = find((a) => a.currency === 'desecrate' && !a.boss && ok(a)), exs = find((a) => a.currency === 'exalt' && ok(a) && a.strength !== 'base'); if (!bones.length) continue;
    const go = (bone: number, ex: number, lo: number) => { const ch = start.ch.map((c: number, q: number) => { const g = F.info[q], w = !mine(g) ? -1 : g.flag ? light : g.low ? lo : g.two && ex >= 0 ? ex : g.room ? bone : -1; return w >= 0 && g.opts.includes(w) ? w : c; }), e = evalChoice(M, F, ch); return e ? { e: also(e, { alias: cur.alias, k: cur.k }), bone, ex, lo } : null; };
    const pick = (L: Any[]) => L.filter(Boolean).sort((a, b) => a.e.R - b.e.R)[0], lo0 = wh ?? -1;
    let b = pick(bones.map((z) => go(z, -1, lo0))); if (b) b = pick([b, ...exs.map((z) => go(b.bone, z, lo0))]); if (b && b.ex >= 0) b = pick([b, ...bones.filter((z) => z !== b.bone).map((z) => go(z, b.ex, lo0))]);
    if (b && b.e.R < top.R * .9998) top = b.e;
    // Plus de place : à prix égal, on retire un raté plutôt que de jeter l'objet.
    for (const a of find((a) => a.currency === 'annul' && !a.light && ok(a))) { const ch = top.ch.map((c: number, q: number) => { const g = F.info[q]; return mine(g) && !g.room && !g.flag && !g.low && c === M.restart && g.opts.includes(a) ? a : c; }), e = ch.some((c: number, q: number) => c !== top.ch[q]) && evalChoice(M, F, ch); if (e && e.R < top.R * 1.0005) top = also(e, { alias: cur.alias, k: cur.k }); }
  }
  return top;
}
/* Protéger ce qu'on a déjà : un Chaos avec un Omen of Erasure, qui ne touche qu'à l'autre côté. Essayé à la fin, sur la recette déjà
   réglée, et gardé seulement s'il la rend moins chère : elle ne peut donc jamais coûter plus cher à cause de lui. */
function protect(M: Any, cur: Any): Any {
  const F = cur.F, x = visits(M, cur.pol), use = new Map<string, number>(); F.info.forEach((g: Any) => { const h = cur.alias.get(g.ph) ?? g.ph; use.set(h, (use.get(h) ?? 0) + g.st.reduce((a: number, i: number) => a + x[i]!, 0)); });
  let top = cur;
  for (const [ph, u] of use) {
    const mine = F.info.map((g: Any) => g.r === 2 && g.have.length > 0 && g.aim >= 0 && (g.ph === ph || cur.alias.get(g.ph) === ph)), eras = new Set<number>(F.info.flatMap((g: Any, q: number) => mine[q] ? g.era : [])); if (!(u > .02)) continue;
    const from = top;
    for (const a of eras) for (const f of [(g: Any) => !g.room && !g.flag, (g: Any) => !g.room, (g: Any) => !g.flag, (g: Any, c: number) => M.acts[c].currency === 'chaos', () => true]) {
      const ch = from.ch.map((c: number, q: number) => mine[q] && F.info[q].era.includes(a) && f(F.info[q], c) ? a : c), e = ch.some((c: number, q: number) => c !== from.ch[q]) && evalChoice(M, F, ch); if (e && e.R < top.R * .998) top = also(e, { alias: cur.alias, k: cur.k }); }
  }
  if (top === cur) return cur;
  F.info.forEach((g: Any) => { g.opts = [...g.opts, ...g.era]; }); // les réglages suivants peuvent s'en servir
  const fine = tidy(M, improve(M, top, 8)); return fine.R < top.R ? fine : top;
}
/* Part des bases jetées juste après y avoir mis un affixe garanti : une recette qui fait ça marche mal pour un joueur. */
function waste(M: Any, cur: Any): number {
  const x = visits(M, cur.pol); let w = 0;
  for (let i = 0; i < M.N; i++) { const a = F0(cur, i); if (!(x[i]! > 0) || !a) continue; const m = M.moves[i][cur.pol[i]]; if (m.r || !slotAim(M, m.a)) continue; m.to.forEach((j: number, z: number) => { if (!M.S[j].goal && M.moves[j][cur.pol[j]]?.r) w += x[i]! * m.p[z]; }); }
  return w / x[M.start]!;
}
/* Les mêmes gestes, rangés dans un autre ordre de recherche. */
function recast(M: Any, cur: Any, ords: number[][]): Any {
  const F = frame(M, ords), x = visits(M, cur.pol);
  return evalChoice(M, F, F.info.map((g: Any) => { const w = new Map<number, number>(); for (const i of g.st) { const q = cur.F.of[i], a = q >= 0 ? cur.ch[q] : M.restart; w.set(a, (w.get(a) ?? 0) + x[i]! + 1e-9); } return [...w].sort((a, b) => b[1] - a[1]).map(([a]) => a).find((a) => a === M.restart || g.opts.includes(a)) ?? M.restart; }));
}
/* Combien de fois par craft on perd un affixe déjà obtenu : chercher le facile avant le rare fait tourner en rond. */
function undo(M: Any, cur: Any): number {
  const x = visits(M, cur.pol), have = (g: Any) => { const h = cur.alias?.get(g.ph); return h ? cur.F.info.find((z: Any) => z.ph === h).have : g.have; }; let w = 0;
  for (let i = 0; i < M.N; i++) { const a = F0(cur, i); if (!(x[i]! > 0) || !a || !have(a).length) continue; const m = M.moves[i][cur.pol[i]]; if (m.r) continue; m.to.forEach((j: number, z: number) => { const b = F0(cur, j); if (b && !M.moves[j][cur.pol[j]]?.r && have(a).some((t: number) => !have(b).includes(t))) w += x[i]! * m.p[z]; }); }
  return w;
}
const perms = (a: number[]): number[][] => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
const F0 = (cur: Any, i: number) => cur.F.of[i] >= 0 ? cur.F.info[cur.F.of[i]] : null;

export function choose(M: Any, tell: (f: number) => void = () => {}): Any {
  const T0 = Date.now(), lap = (n: string, L: Any[] = []) => (globalThis as Any).DBG && console.log('   ', n, Date.now() - T0, L.map((z) => z.o.join('') + ' ' + (z.r.R / 1000).toFixed(1) + (z.r.k ? 'k' + z.r.k : '')).join(', '));
  const all = perms([...Array(M.n).keys()]).map((o, i, P) => { const r = seed(M, [o]); tell(.45 * (i + 1) / P.length); return r && { o, r }; }).filter(Boolean) as Any[];
  if (!all.length) return null;
  const by = () => all.sort((a, b) => a.r.R - b.r.R), starts = new Map<number, Any>(); by(); for (const z of all) if (!starts.has(z.o[0])) starts.set(z.o[0], z);
  lap('seed', all.slice(0, 5)); const deep = [...new Set([...all.slice(0, 5), ...starts.values()])]; deep.forEach((z, i) => { z.r = improve(M, z.r, 6); z.bad = waste(M, z.r) > .1 ? 1.5 : 1; tell(.45 + .3 * (i + 1) / deep.length); });
  deep.sort((a, b) => a.r.R * a.bad - b.r.R * b.bad);
  lap('deep', deep.slice(0, 5));
  // À prix voisin, la recette la plus courte, puis celle qui vise d'abord l'affixe le plus rare.
  const near = deep.filter((z) => z.r.R * z.bad <= deep[0]!.r.R * deep[0]!.bad * 1.08).slice(0, 4), rare = (o: number[]) => o.reduce((a, t, i) => a + (M.rare?.[t] ?? 0) * (M.n - i), 0);
  // On compare aussi la même recette avec les affixes les plus rares cherchés d'abord : chercher le facile avant le rare, c'est risquer de le reperdre.
  { const lead = near[0]!, tail = lead.o.slice(1), sure = (t: number) => !(M.rare?.[t] > 0) && M.cfg.targets[t] && M.weightless?.[t], o2 = [lead.o[0], ...tail.filter(sure), ...tail.filter((t: number) => !sure(t)).sort((a: number, b: number) => M.rare[b] - M.rare[a])], k = o2.join(), z = all.find((z) => z.o.join() === k);
    if (z && z !== lead) { if (!z.bad) { z.r = improve(M, z.r, 12); z.bad = waste(M, z.r) > .1 ? 1.5 : 1; } const w = improve(M, recast(M, lead.r, [z.o]) ?? z.r, 12); if (w.R < z.r.R) z.r = w; near.splice(0, near.length, lead, ...(z.r.R < lead.r.R * 1.12 ? [z] : [])); } }
  lap('ordre', near);
  // Un autre bon départ peut tomber avant celui qu'on vise : on le garde si ça rapporte assez pour mériter un chemin de plus.
  near.slice(0, 2).forEach((z) => {
    for (let g = 0; g < 2; g++) {
      const tr: Any[] = [];
      for (const t of starts.keys()) { if (z.r.F.ords.some((o: number[]) => o[0] === t)) continue;
        // Mêmes gestes que chacune des deux recettes prises à part, puis on améliore les deux meilleurs mélanges.
        const mix = all.filter((q) => q.o[0] === t).map((q) => { const F = frame(M, [...z.r.F.ords, q.o]); return evalChoice(M, F, F.info.map((c: Any) => { const mine = !c.have.length || z.r.F.ords.some((o: number[]) => c.have.includes(o[0]!)) && c.fc !== t + 1, i = (mine ? z.r : q.r).F.keys.get(c.k), v = i === undefined ? M.restart : (mine ? z.r : q.r).ch[i]; return v === M.restart || c.opts.includes(v) ? v : M.restart; })); }).filter(Boolean).sort((a: Any, b: Any) => a.R - b.R).slice(0, 2);
        for (const e of mix) tr.push(improve(M, e, 8)); }
      tr.sort((a, b) => a.R - b.R);
      if (!tr.length || tr[0].R > z.r.R * (g ? .85 : .93)) break; z.r = tr[0];
    } });
  near.splice(2); lap('départs', near);
  near.forEach((z, i) => { z.r = tidy(M, z.r); lap('tidy', [z]); z.r = combos(M, z.r); lap('combos', [z]); z.r = tidy(M, z.r); lap('tidy', [z]); z.r = combos(M, z.r); lap('combos', [z]); z.r = protect(M, finish(M, z.r)); lap('finish', [z]); z.score = z.r.R * (1 + .012 * z.r.k) * (1 - .015 * rare(z.o)) * (waste(M, z.r) > .1 ? 1.5 : 1) * (undo(M, z.r) > 4 ? 1.1 : 1); tell(.75 + .15 * (i + 1) / near.length); });
  lap('rangement'); near.sort((a, b) => a.score - b.score); let cur = near[0]!.r;
  if (cur.F.ords.length > 1) {
    const x = visits(M, cur.pol), hit = new Map<number, number>();
    for (let i = 0; i < M.N; i++) { const g = F0(cur, i); if (!(x[i]! > 0) || !g || g.have.length || g.fc) continue; const m = M.moves[i][cur.pol[i]]; if (m.r) continue; m.to.forEach((j: number, k: number) => { const h = F0(cur, j); if (h?.have.length) { const o = cur.F.ords.find((o: number[]) => h.have.includes(o[0]!)); if (o) hit.set(o[0], (hit.get(o[0]) ?? 0) + x[i]! * m.p[k]); } }); }
    cur.lead = [...hit].sort((a, b) => b[1] - a[1])[0]?.[0];
  }
  const lead = cur.lead;
  // Le choix parmi les trois affixes d'un ossement doit suivre CE plan, pas le meilleur plan libre.
  const V0 = cur.V.map((v: number) => isFinite(v) ? v : 1e13); M.reweigh(V0); let again = evalChoice(M, cur.F, cur.ch);
  if (again && again.R <= cur.R * 1.001) cur = also(again, { alias: cur.alias }); else { M.reweigh(M.Vfree); cur = also(evalChoice(M, cur.F, cur.ch), { alias: cur.alias }); }
  const best1 = new Map<number, number>(); for (const z of deep) best1.set(z.o[0], Math.min(best1.get(z.o[0]) ?? Infinity, z.r.R));
  return { sol: cur, lead: lead ?? cur.F.ord[0], starts: [...best1].map(([t, R]) => ({ t, R })) };
}

// ── 4. Mots et résultat ────────────────────────────────────────────────────────────────────────
const G: Any = { base: '', greater: 'Greater ', perfect: 'Perfect ' }, SD: Any = { prefix: 'Sinistral', suffix: 'Dextral' };
const BOSS: Any = { blackblooded: 'Omen of the Blackblooded', liege: 'Omen of the Liege', sovereign: 'Omen of the Sovereign' };
const OMEN = (id: string) => id.replace(/^Omen(of)?(the)?/, (_, o, t) => 'Omen ' + (o ? 'of ' : '') + (t ? 'the ' : '')).replace(/([a-z])([A-Z])/g, '$1 $2');
const CAT: Any = { life: 'Flesh', mana: 'Neural', defences: 'Carapace', physical: "Uul-Netol's", fire: "Xoph's", cold: "Tul's", lightning: "Esh's", chaos: "Chayula's", attack: 'Reaver', caster: 'Sibilant', speed: 'Skittering', attribute: 'Adaptive', minion: 'Necrotic' };
// Un Chaos avec un Omen of Erasure n'existe pas chez POE2HTC : son prix se demande directement.
function pricedOf(a: Any): Any { return a.erase ? { currency: 'chaos', tier: a.strength, omen: a.side === 'prefix' ? 'sinistral' : 'dextral' } : pricedStepOf(a); }
function describe(M: Any, a: Any): Any {
  const { data, prices } = M, bone = desecrationBoneFor(M.base.category), B = bone ? bone[0]!.toUpperCase() + bone.slice(1) : 'Bone';
  if (a.currency === 'restart') return { kind: 'restart', use: [] };
  const orb: Any = { transmute: 'Orb of Transmutation', augment: 'Orb of Augmentation', regal: 'Regal Orb', exalt: 'Exalted Orb', chaos: 'Chaos Orb', annul: 'Orb of Annulment', alchemy: 'Orb of Alchemy', fracture: 'Fracturing Orb' };
  const mod = a.target ? data.mods.get(a.target) : null;
  const main = a.currency === 'essence' ? mod.tiers[a.tierIndex].name : a.currency === 'perfect-essence' ? mod.tiers[0].name : a.currency === 'desecrate' ? (a.ancient ? 'Ancient ' : 'Preserved ') + B : (G[a.strength ?? 'base'] ?? '') + orb[a.currency];
  const parts = stepPriceParts(prices, pricedOf(a));
  const use = parts.map((p: Any) => ({ id: p.key, n: p.count ?? 1, price: p.price, name: p.kind === 'omen' ? OMEN(p.key) : p.key.startsWith('catalyst_') ? CAT[p.key.slice(9)] + ' Catalyst' : main }));
  use.sort((x: Any, y: Any) => (x.name === main ? 1 : 0) - (y.name === main ? 1 : 0));
  if (a.echoes) use.unshift({ id: 'OmenofAbyssalEchoes', n: -1, price: prices.omens.OmenofAbyssalEchoes, name: 'Omen of Abyssal Echoes' });
  const kind: Any = { transmute: 'trans', augment: 'aug', essence: 'ess', 'perfect-essence': 'pess', desecrate: 'bone', fracture: 'frac', alchemy: 'alch' };
  const lv = a.currency === 'desecrate' ? (a.ancient ? 40 : 0) : (CURRENCY_FLOOR as Any)[a.currency === 'chaos' ? 'exalt' : a.currency]?.[a.strength ?? 'base'] ?? 0; // le niveau affiché est celui du calcul
  const slot = a.target ? M.masks.findIndex((m: number) => M.problem.list.some((t: Any, i: number) => (m >> i & 1) && t.mods.some((x: Any) => x.mod.id === a.target))) : -1;
  return { kind: kind[a.currency] ?? a.currency, side: a.side ?? '', use, lv: lv ?? 0, light: !!a.light, whittle: !!a.whittling, erase: !!a.erase, echoes: !!a.echoes, boss: !!a.boss, catalyst: a.catalyst ?? '', target: slot };
}
function rng(s: number) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function luck(M: Any, pol: Int32Array, per: number): number[] {
  const r = rng(7), out: number[] = [], runs = Math.max(150, Math.min(3000, Math.floor(2.5e7 / per)));
  for (let k = 0; k < runs; k++) {
    let i = M.start, c = M.cfg.cost;
    while (!M.S[i].goal) { const m = M.moves[i][pol[i]!]; if (m.r) { c += M.cfg.cost; i = M.start; continue; } c += m.cost; let u = r(), j = 0; while (j < m.p.length - 1 && (u -= m.p[j]) > 0) j++; i = m.to[j]; }
    out.push(c);
  }
  return out.sort((a, b) => a - b);
}

export function plan(data: Any, prices: Any, cfg: Any, tell: (f: number) => void = () => {}): Any {
  let M = model(data, prices, cfg); if (M.error) return { error: M.error };
  tell(.05);
  // Trop de bases à acheter une par une : on renchérit la base jusqu'à passer sous le maximum voulu. Le plan libre, rapide à calculer, sert de sonde.
  const max = cfg.maxBases > 0 ? Math.max(1, cfg.maxBases) : Infinity, probe = (m: Any) => { const p = freePolicy(m), e = evaluate(m, p, true); return { hunt: m.cfg.hunt ?? 0, bases: visits(m, p)[m.start]!, total: e ? e.R : Infinity, m }; };
  let offers: Any[] = []; const p0 = max < Infinity ? probe(M) : null;
  if (p0 && p0.bases > max * 1.1) {
    const seen = [p0], at = (hunt: number) => { const p = probe(model(data, prices, { ...cfg, hunt })); seen.push(p); return p; };
    let lo = p0, hi = at(p0.total / max); for (let i = 0; i < 4 && hi.bases > max * 1.1; i++) { lo = hi; hi = at(hi.hunt * 4); tell(.06 + .01 * i); }
    for (let i = 0; i < 6 && hi.bases <= max * 1.1; i++) { const h = lo.hunt ? Math.sqrt(lo.hunt * hi.hunt) : hi.hunt / 12; if (h > hi.hunt * .8) break; const p = at(h); if (p.bases > max * 1.1) lo = p; else hi = p; tell(.1 + .01 * i); }
    M = hi.m; cfg = M.cfg;
    seen.sort((a, b) => b.bases - a.bases); for (const p of seen) if (p.bases > max * 1.15 && (!offers.length || p.bases < offers.at(-1).bases * .6)) offers.push({ bases: p.bases, total: p.total });
  }
  tell(.15);
  // Une recette lisible ne prend pas le même nombre de bases que la sonde : on juge donc de vraies recettes, et on garde la moins chère qui respecte le maximum.
  const tried: Any[] = [], few = M.n <= 3 ? 4 : 2, trial = (hunt: number, m?: Any): Any => {
    const Q = m ?? model(data, prices, { ...cfg, hunt }), p = choose(Q, (f) => tell(tried.length ? .8 + .03 * tried.length : .15 + .65 * f)); if (!p) return null;
    const bases = visits(Q, p.sol.pol)[Q.start]!, t = { M: Q, pick: p, hunt, bases, cost: p.sol.R - hunt * bases, total: evaluate(Q, p.sol.pol, true)!.R, ok: bases <= max * 1.3 }; tried.push(t); return t; };
  const one = trial(cfg.hunt ?? 0, M); if (!one) return { error: WHY_NOT };
  if (one.ok && one.bases > 8 && M.n <= 3) trial(one.hunt + one.cost / one.bases / 12); // renchérir un peu la base mène parfois à une recette meilleure
  let lo = one.ok ? 0 : one.hunt, hi = one.ok ? one.hunt : 0;
  if (!one.ok || one.hunt && one.bases < max * .6) for (let k = 0; k < few; k++) {
    const h = hi && lo ? Math.sqrt(lo * hi) : hi ? hi / 6 : Math.max(lo * 4, one.cost / max / (k ? 1 : 8)); if (hi && lo && hi < lo * 1.3) break;
    const t = trial(h); if (!t) break; if (t.ok) hi = h; else lo = h;
  }
  const fit = tried.filter((t) => t.ok), top = (fit.length ? fit : tried).reduce((a, b) => (fit.length ? b.cost < a.cost && b.total <= a.total : b.bases < a.bases) ? b : a), pick = top.pick; M = top.M; cfg = M.cfg;
  const { sol } = pick, { pol, F, alias } = sol, x = visits(M, pol), n = M.n, S = M.S, desc = M.acts.map((a: Any) => describe(M, a));
  const real = evaluate(M, pol, true)!, canon = new Map<string, Any>(F.info.map((g: Any) => [g.ph, g]));
  const phase = (i: number) => { const g = F.info[F.of[i]]; return canon.get(alias.get(g.ph) ?? g.ph); };
  // Un geste = (phase, action). Les gestes qui s'enchaînent en boucle forment une seule étape.
  const twinOf = (a: number) => M.twins.find((z: number[]) => z[0] === a)?.[1];
  const rows = new Map<string, Any>(), rowOf = new Map<number, Any>(); let per = 0; for (const v of x) per += v;
  for (let i = 0; i < M.N; i++) {
    if (!(x[i]! > 0) || S[i].goal) continue; const m = M.moves[i][pol[i]!]; if (m.r) continue;
    const ca = sol.ch[F.of[i]], act = M.acts[ca]?.side && twinOf(ca) === m.a ? ca : m.a, g = phase(i), k = g.ph + '|' + act; let r = rows.get(k); if (!r) rows.set(k, r = { k, g, a: act, st: [], uses: 0, spend: 0, thrown: 0, id: rows.size });
    r.st.push(i); r.uses += x[i]!; r.spend += x[i]! * m.cost; r.thrown += x[i]! * (m.thrown || 0); rowOf.set(i, r);
  }
  const R = [...rows.values()], first = rowOf.get(M.start), link = R.map(() => new Set<number>());
  for (const r of R) for (const i of r.st) for (const j of M.moves[i][pol[i]!].to) { const q = rowOf.get(j); if (q && q.g === r.g) link[r.id]!.add(q.id); else if (!q && !S[j].goal && !r.g.have.length && !r.g.fc) link[r.id]!.add(first.id); }
  const reach = link.map((_, i) => { const seen = new Set<number>([i]), st = [i]; while (st.length) for (const j of link[st.pop()!]!) if (!seen.has(j)) { seen.add(j); st.push(j); } return seen; });
  const steps: Any[] = []; for (const r of R) { let s = steps.find((s) => s.g === r.g && (r.g.fc > 0 && r.g.have.length > 1 || reach[r.id]!.has(s.rows[0].id) && reach[s.rows[0].id]!.has(r.id))); if (!s) steps.push(s = { g: r.g, rows: [] }); s.rows.push(r); r.step = s; }
  const flow = (s: Any) => {
    const out = new Map<string, Any>(), H: number[] = s.g.have; s.uses = s.spend = s.back = 0; let stay = 0;
    for (const r of s.rows) { s.uses += r.uses; s.spend += r.spend; r.hit = 0; r.stay = 0; r.out = new Map<string, Any>();
      for (const i of r.st) { const m = M.moves[i][pol[i]!]; m.to.forEach((j: number, z: number) => {
        const w = x[i]! * m.p[z], t = S[j], q = rowOf.get(j), end = t.goal; if (!(w > 0)) return;
        const to = end ? 'done' : q ? q.step : 'restart', H2: number[] = end ? M.side.map((_: Any, k: number) => k) : q ? q.g.have : [];
        if (to === s || to === 'restart' && s.rows.includes(first)) { stay += w; r.stay += w; if (to === 'restart') s.back += w; return; }
        const gain = H2.filter((k) => !H.includes(k)), gone = end ? [] : H.filter((k) => t.t[k] !== 2), loss = gone.length || end ? gone : H.filter((k) => q && !H2.includes(k)), fr = !s.g.fc && t.fr ? t.fr : 0;
        // L'objet tel qu'il arrive à l'étape suivante : rareté, affixes sans intérêt de chaque côté, et lequel vient des abysses.
        if (to !== 'restart') { const E = end ? s.endM ??= new Map() : to.inM ??= new Map(), extra = (d: string) => Math.max(0, t.used[d] - H2.filter((k) => M.side[k] === d).length), ab = t.flag || (M.acts[m.a].currency === 'desecrate' && gain.length === 1 ? gain[0]! + 1 : 0), key = [t.r, extra('prefix'), extra('suffix'), ab].join(); E.set(key, (E.get(key) ?? 0) + w); }
        if (gain.length || end) r.hit += w; const gg0 = !end && F.of[j] >= 0 ? F.info[F.of[j]] : null;
        const k = [end ? 'done' : to === 'restart' ? 'restart' : steps.indexOf(to), gain.join(), loss.join(), fr].join('|');
        const mineO = r.out.get(k); if (mineO) mineO.p += w; else r.out.set(k, { to, gain, loss, fr, p: w, low: gg0?.low ? 1 : 0, full: gg0 && !gg0.room ? 1 : 0, four: gg0?.four ? 1 : 0 });
        let o = out.get(k); if (!o) out.set(k, o = { to, gain, loss, fr, p: 0, low: 0, full: 0, four: 0 }); o.p += w; const gg = !end && F.of[j] >= 0 ? F.info[F.of[j]] : null; if (gg) { if (gg.low) o.low += w; if (!gg.room) o.full += w; if (gg.four) o.four += w; } }); } }
    s.out = [...out.values()].map((o) => ({ ...o, low: o.low / o.p, full: o.full / o.p, four: o.four / o.p, p: o.p / s.uses })).sort((a, b) => b.p - a.p); s.stay = stay / s.uses;
  };
  steps.forEach(flow);
  const usual = (E: Any) => { const k = E ? [...E].sort((a: Any, b: Any) => b[1] - a[1])[0][0].split(',').map(Number) : [0, 0, 0, 0]; return { r: k[0], p: k[1], s: k[2], ab: k[3] }; };
  // Chemin principal : la sortie la plus fréquente qui fait avancer ; le reste vient après.
  const line: Any[] = [], good = (o: Any) => o.to === 'done' ? 1 : o.to === 'restart' || line.includes(o.to) || o.loss.length || o.fr > n ? 0 : 1;
  for (let s = first.step; s && s !== 'done';) { line.push(s); s = s.out.filter(good).sort((a: Any, b: Any) => (b.p - a.p))[0]?.to; }
  const rest = steps.filter((s) => !line.includes(s)).sort((a, b) => a.g.have.length - b.g.have.length || b.uses - a.uses), order = [...line, ...rest], no = (t: Any) => typeof t === 'object' ? order.indexOf(t) : t;
  const cellText = (r: Any) => { const c = new Map<string, number>(); for (const i of r.st) { const g = F.info[F.of[i]], k = [g.r, +g.room, +g.low, +g.four, +g.flag, +!!g.two, +!!g.many, +!!g.oj, +!!g.cap, g.r === 1 ? g.c : 0].join(''); c.set(k, (c.get(k) ?? 0) + x[i]!); } return [...c].filter(([, v]) => v > r.uses * .002).map(([k, v]) => ({ p: v / r.uses, r: +k[0]!, room: +k[1]!, low: +k[2]!, four: +k[3]!, flag: +k[4]!, two: +k[5]!, many: +k[6]!, oj: +k[7]!, cap: +k[8]!, c: +k[9]! })); };
  const outSteps = order.map((s, no0) => {
    const sweep = (r: Any) => M.acts[r.a].currency === 'annul' && !M.acts[r.a].light && s.g.aim >= 0 && r.st.every((i: number) => F.info[F.of[i]].many), two = (r: Any) => sweep(r) || s.g.fc && r.st.every((i: number) => F.info[F.of[i]].two) ? 0 : 1, rw = s.rows.sort((a: Any, b: Any) => S[a.st[0]].r - S[b.st[0]].r || two(a) - two(b) || b.uses - a.uses).map((r: Any) => { const d = desc[r.a], thr = r.thrown / r.uses; return { ...d, sweep: sweep(r), use: d.use.map((u: Any) => u.n < 0 ? { ...u, n: thr } : u), cost: r.spend / r.uses, uses: r.uses, spend: r.spend, hit: r.hit / r.uses, when: cellText(r), stay: r.stay / r.uses, out: [...r.out.values()].map((o: Any) => ({ ...o, to: no(o.to), p: o.p / r.uses })) }; });
    const all = s.rows.flatMap((r: Any) => r.st) as number[], rep = all.reduce((a, b) => x[b]! > x[a]! ? b : a), u = s.uses, avg = (V: Float64Array) => all.reduce((a, i) => a + x[i]! * V[i]!, 0) / u;
    return { rows: rw, have: s.g.have, aim: s.g.have.length ? s.g.aim : pick.lead, f: s.g.fc, r: Math.min(...all.map((i) => S[i].r)), r2: Math.max(...all.map((i) => S[i].r)), start: s === first.step, main: no0 < line.length, uses: u, spend: s.spend, stay: s.stay, back: s.back / s.uses, left: avg(real.V), worth: Math.max(0, real.R - avg(real.V)), arr: s === first.step ? usual(null) : usual(s.inM), end: usual(s.endM), rep,
      free: { p: all.some((i) => S[i].used.prefix < S[i].max.prefix), s: all.some((i) => S[i].used.suffix < S[i].max.suffix) }, out: s.out.map((o: Any) => ({ ...o, to: no(o.to) })) };
  });
  const buy = new Map<string, Any>(); for (const s of outSteps) for (const r of s.rows) for (const u of r.use) { const b = buy.get(u.name) ?? { name: u.name, id: u.id, n: 0, ex: 0 }; b.n += r.uses * u.n; b.ex += r.uses * u.n * u.price; buy.set(u.name, b); }
  if (cfg.keep) cfg.keep.tried = tried, cfg.keep.M = M, cfg.keep.sol = sol;
  const clicks = outSteps.reduce((a, s) => a + s.uses, 0);
  // Les sondes viennent du plan libre, toujours un peu moins cher que la recette lisible : même écart que celui constaté ici.
  if (offers.length) { const e = evaluate(M, freePolicy(M), true), k = Math.min(1.4, Math.max(1, e ? real.R / e.R : 1.15), 1.4); offers = offers.map((o) => ({ ...o, total: o.total * Math.max(1.1, k) })); }
  // Une vraie recette au-dessus du maximum vaut mieux qu'une estimation voisine.
  const over = tried.filter((t) => !t.ok).map((t) => ({ bases: t.bases, total: t.total })).sort((a, b) => a.total - b.total).filter((t, i, L) => !L.slice(0, i).some((u) => u.bases <= t.bases * 1.5));
  offers = [...offers.filter((o) => !over.some((t) => t.bases < o.bases * 2 && o.bases < t.bases * 2)), ...over].sort((a, b) => a.bases - b.bases).reduce((L: Any[], o) => L.length && o.total > L.at(-1).total * .95 ? L : [...L, o], []).reverse(); // plus de bases doit valoir le coup
  return { total: real.R, withTime: sol.R, best: Math.min(M.free, sol.R), bases: x[M.start], offers, limited: (cfg.hunt ?? 0) > 0, clicks, hours: (clicks * ORB_S + x[M.start]! * BASE_S) / 3600, steps: outSteps, order: F.ords.find((o: number[]) => o[0] === pick.lead), alts: F.ords.map((o: number[]) => o[0]).filter((t: number) => t !== pick.lead), starts: pick.starts, buy: [...buy.values()], luck: luck(M, pol, per), sides: M.side, count: M.N };
}
