// Contrôle indépendant du module Craft : joue la recette sur de vrais objets, affixe par affixe, avec des règles
// réécrites ici d'après les textes du jeu (et non celles de POE2HTC), puis compare le coût moyen au coût annoncé.
//   bash tests/craft/rejouer.sh [cas,cas… ou hasard:nombre:graine] [secondes par cas]
import { indexPatch, indexPrices, plan } from '../craft/guide.ts';
import { classifyStart, forgedKey } from '../dboire9/poe2_htc/packages/optimizer/src/markovState.ts';
type Any = any;
declare const process: Any, self: Any;
const D: Any = self.CRAFT_DONNEES, data: Any = indexPatch(D.mods, D.bases), prices = indexPrices(D.sheet);
const MOD = new Map<string, Any>(D.mods.mods.map((m: Any) => [m.id, m]));

// Niveau d'affixe minimum de chaque orbe : poe2db, pages des orbes, jeu 1.0.1. Transmutation et Augmentation : 44 depuis la 0.5.0 (notes officielles de GGG).
const FLOOR: Any = { transmute: [0, 44, 70], augment: [0, 44, 70], regal: [0, 35, 50], exalt: [0, 35, 50], chaos: [0, 35, 50] }, RANK: Any = { base: 0, greater: 1, perfect: 2 };
const TAGS: Any = { life: 'life', mana: 'mana', defences: 'defences', physical: 'physical', fire: 'fire', cold: 'cold', lightning: 'lightning', chaos: 'chaos', attack: 'attack', caster: 'caster', speed: 'speed', attribute: 'attribute', minion: 'minion' };

let geste = '', seed = +(process.env.GRAINE ?? 1); const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const one = <T>(L: T[]): T => L[Math.floor(rnd() * L.length)]!;
const wone = (L: [Any, number][]): Any => { let u = rnd() * L.reduce((a, x) => a + x[1], 0); for (const x of L) if ((u -= x[1]) < 0) return x[0]; return L.at(-1)![0]; };
const fams = (m: Any): string[] => [m.family, ...(m.families ?? [])];

export function rejouer(cfg: Any, secondes: number): Any {
  const keep: Any = {}, t0 = Date.now(), r = plan(data, prices, { ...cfg, keep }); if (r.error) return { error: r.error };
  const calc = (Date.now() - t0) / 1000, { M, sol } = keep, P = M.problem, base = D.bases.items.find((b: Any) => b.id === cfg.base), ilvl = cfg.ilvl;
  const pool = (src: string, d: string) => base.pools[src][d === 'prefix' ? 'prefixes' : 'suffixes'].map((id: string) => MOD.get(id));
  const side = (it: Any, d: string) => it.L.filter((x: Any) => x.m.type === d), cap = (r: number) => r === 2 ? 3 : r;
  const room = (it: Any, d: string, r = it.r) => side(it, d).length < cap(r), taken = (it: Any) => new Set(it.L.flatMap((x: Any) => fams(x.m)));
  // Paliers possibles : sous le niveau de l'objet, au-dessus du minimum de l'orbe, sauf si l'affixe entier disparaissait (il garde alors son meilleur palier).
  const paliers = (m: Any, f: number): [Any, number][] => { const ok = m.tiers.map((t: Any, i: number) => [i, t]).filter(([, t]: Any) => t.ilvl <= ilvl && t.weight > 0), hi = ok.filter(([, t]: Any) => t.ilvl >= f); return (hi.length ? hi : ok.slice(-1)).map(([i, t]: Any) => [{ m, i }, t.weight]); };
  const tirer = (it: Any, f: number, d?: string, tag?: string) => { const no = taken(it), L: [Any, number][] = []; for (const s of ['prefix', 'suffix']) if ((!d || d === s) && room(it, s)) for (const m of pool('normal', s)) if (!fams(m).some((x) => no.has(x))) for (const [x, w] of paliers(m, f)) L.push([x, w * (tag && m.tags.includes(tag) ? 4 : 1)]); if (L.length) it.L.push({ ...wone(L) }); };
  const oter = (it: Any, L: Any[]) => { L = L.filter((x) => !x.f); if (!L.length) throw Error('rien à retirer : ' + geste + ' sur ' + it.L.map((x: Any) => x.m.id + '#' + x.i + (x.d ? 'd' : '') + (x.f ? 'f' : ''))); const x = one(L); it.L = it.L.filter((y: Any) => y !== x); };
  const etat = (it: Any): number => {
    const pm = (d: string) => side(it, d).map((x: Any) => ({ modId: x.m.id, tierName: x.m.tiers[x.i].name, ...(x.f ? { fractured: true } : {}), ...(x.d ? { desecrated: true } : {}) }));
    const s: Any = classifyStart(data, { base: M.base, level: ilvl, rarity: ['normal', 'magic', 'rare'][it.r], prefixes: pm('prefix'), suffixes: pm('suffix') } as Any, P.list, P.idxOf, P.siblings.blocks, true);
    if (s.forge?.fp < 0) return M.S.findIndex((z: Any) => z.brick);
    const k = P.encode(s.present, s.blocked, s.jp, s.js, s.flagged, s.rarity), i = M.lat.idxOfState.get(s.forge ? forgedKey(k, s.forge) : k);
    if (i === undefined) throw Error('état inconnu ' + k + JSON.stringify(s)); return i;
  };
  const V = M.Vkeep, copie = (it: Any) => ({ r: it.r, L: [...it.L] });
  // Un ossement : côté tiré d'abord, un affixe désécré garanti s'il en existe, 8 % pour chacun des deux autres, jamais deux fois le même. Avec un présage de seigneur : trois tirages dans ses affixes.
  const montre = (it: Any, a: Any, d0?: string): Any[] => {
    const f = a.ancient ? 40 : 0, no = taken(it), libre = (m: Any) => !fams(m).some((x) => no.has(x)), S = ['prefix', 'suffix'].filter((d) => (!a.side || a.side === d) && (!d0 || d0 === d) && room(it, d));
    const met = (x: Any) => { const n = copie(it); n.L.push({ ...x, d: 1 }); return { d: x.m.type, n, v: V[etat(n)] }; };
    const TAG: Any = { blackblooded: 'kurgal_mod', liege: 'amanamu_mod', sovereign: 'ulaman_mod' };
    const des = (d: string) => pool('desecrated', d).filter((m: Any) => libre(m) && m.tiers[0].ilvl <= ilvl);
    if (a.boss) { const L = S.flatMap(des).filter((m: Any) => m.tags.includes(TAG[a.boss])); return [0, 1, 2].map(() => met({ m: one(L), i: 0 })); }
    const S2 = S.filter((d) => des(d).length || pool('normal', d).some(libre)), d = one(S2), C = des(d); let O: [Any, number][] = pool('normal', d).filter(libre).flatMap((m: Any) => paliers(m, f)); const H: Any[] = [];
    for (let k = 0; k < 3; k++) if (C.length && (!k || rnd() < .08)) H.push(met({ m: C.splice(Math.floor(rnd() * C.length), 1)[0], i: 0 })); else if (O.length) { const x = wone(O); O = O.filter(([y]) => y.m !== x.m); H.push(met(x)); }
    return H;
  };
  const ligne = new Map<string, number>(), best = (H: Any[]) => H.reduce((a, b) => b.v < a.v ? b : a), prixEcho = prices.omens.OmenofAbyssalEchoes;
  const os = (it: Any, a: Any, i: number): [Any, number] => {
    if (a.side && !room(it, a.side) && room(it, a.side === 'prefix' ? 'suffix' : 'prefix')) throw Error('os sur un côté plein, alors que l’objet ne l’est pas');
    if (a.side ? !room(it, a.side) : !room(it, 'prefix') && !room(it, 'suffix')) oter(it, a.side ? side(it, a.side) : it.L);
    const h = best(montre(it, a)); if (!a.echoes) return [h.n, 0];
    // Relancer si le meilleur des trois vaut moins qu'un nouveau tirage, présage compris (moyenne estimée une fois par situation).
    const k = i + '|' + JSON.stringify(a) + (a.boss ? '' : h.d); if (!ligne.has(k)) { let s = 0; for (let z = 0; z < 1500; z++) s += best(montre(it, a, a.boss ? undefined : h.d)).v; ligne.set(k, s / 1500 + prixEcho); }
    return h.v > ligne.get(k)! ? [best(montre(it, a, a.boss ? undefined : h.d)).n, prixEcho] : [h.n, 0];
  };
  const jouer = (it: Any, a: Any, i: number): [Any, number] => {
    const f = FLOOR[a.currency]?.[RANK[a.strength ?? 'base']] ?? 0, c = a.currency; if (f > ilvl) throw Error(c + ' ' + a.strength + ' interdit sur un objet de niveau ' + ilvl);
    if (c === 'transmute') { it.r = 1; tirer(it, f); } else if (c === 'augment') tirer(it, f); else if (c === 'regal') { it.r = 2; tirer(it, f); }
    else if (c === 'exalt') tirer(it, f, a.side, a.catalyst && TAGS[a.catalyst]);
    else if (c === 'alchemy') { it.r = 2; it.L = []; for (let k = 0; k < 4; k++) tirer(it, 0); }
    else if (c === 'annul') oter(it, a.light ? it.L.filter((x: Any) => x.d) : a.side ? side(it, a.side) : it.L);
    else if (c === 'chaos') { let L = it.L.filter((x: Any) => !x.f); if (a.whittling) { const lv = (x: Any) => x.m.tiers[x.i].ilvl, lo = Math.min(...L.map(lv)); L = L.filter((x: Any) => lv(x) === lo); } if (a.erase) L = L.filter((x: Any) => x.m.type === a.side); oter(it, L); tirer(it, f); }
    else if (c === 'fracture') { const L = it.L.filter((x: Any) => !x.d); if (it.r !== 2 || L.length < 4 || it.L.some((x: Any) => x.f)) throw Error('fracture interdite'); const x = one(L) as Any; it.L = it.L.map((y: Any) => y === x ? { ...y, f: 1 } : y); }
    else if (c === 'essence' || c === 'perfect-essence') {
      const m = MOD.get(a.target), p = c === 'perfect-essence'; if (it.r !== (p ? 2 : 1)) throw Error(c + ' sur mauvaise rareté');
      if (taken(it).has(m.family)) throw Error('famille déjà prise : ' + a.target + ' sur ' + it.L.map((x: Any) => x.m.id + '#' + x.i)); if (it.L.some((x: Any) => /essence/.test(x.m.source))) throw Error('deux affixes fabriqués');
      if (p && it.L.length) oter(it, a.side ? side(it, a.side) : room(it, m.type) ? it.L : side(it, m.type)); it.r = 2; if (!room(it, m.type)) throw Error('plus de place');
      // « of the Infinite » : l'attribut est tiré au sort parmi ceux que la base peut avoir et que l'objet n'a pas déjà.
      const nomE = m.tiers[p ? 0 : a.tierIndex].name, no = taken(it), choix = / of the Infinite$/.test(nomE) ? pool(m.source, m.type).filter((x: Any) => !no.has(x.family) && x.tiers.some((t: Any) => t.name === nomE)) : [m], x = one(choix) as Any;
      it.L.push({ m: x, i: x.tiers.findIndex((t: Any) => t.name === nomE) });
    } else if (c === 'desecrate') { if (it.r !== 2 || it.L.some((x: Any) => x.d)) throw Error('ossement interdit'); return os(it, a, i); }
    else throw Error('geste inconnu ' + c);
    return [it, 0];
  };
  let n = 0, s = 0, s2 = 0, tps = 0; const vus = new Map<string, number>(), fin = Date.now() + secondes * 1000;
  while (Date.now() < fin || n < 200 && Date.now() < fin + secondes * 3000) {
    let it: Any = { r: 0, L: [] }, c = cfg.cost, i = etat(it), garde = 0; tps += 30;
    while (!M.S[i].goal) {
      const m = M.moves[i][sol.pol[i]]; if (m.r) { c += cfg.cost; tps += 30; it = { r: 0, L: [] }; i = etat(it); continue; }
      const a = M.acts[m.a]; geste = JSON.stringify(a) + ' état ' + M.lat.allStates[i]; const [x, plus] = jouer(copie(it), a, i); vus.set(JSON.stringify(a), (vus.get(JSON.stringify(a)) ?? 0) + 1); it = x; tps += 1.5; c += m.c.cost + plus; i = etat(it); if (++garde > 1e6) throw Error('sans fin : ' + JSON.stringify(a) + ' sur ' + it.L.map((x: Any) => x.m.id + '#' + x.i + (x.d ? 'd' : '') + (x.f ? 'f' : '')) + ' état ' + M.lat.allStates[i]);
    }
    // L'objet fini a bien tout ce qui est demandé, au palier demandé, et respecte 3 + 3, une famille une fois.
    for (const t of cfg.targets) { const w = MOD.get(t.modId); if (!it.L.some((x: Any) => x.m.type === w.type && x.m.family === w.family && (x.m.id === w.id ? x.i >= t.minTierIndex : /essence/.test(x.m.source)))) throw Error('objet fini sans ' + t.modId); }
    if (side(it, 'prefix').length > 3 || side(it, 'suffix').length > 3 || taken(it).size < it.L.length || cfg.clean && it.L.length > cfg.targets.length) throw Error('objet fini impossible');
    n++; s += c; s2 += c * c;
  }
  const m = s / n, se = Math.sqrt((s2 / n - m * m) / n);
  return { joueT: (s + tps * (cfg.tick ?? 0)) / n, libre: r.best, temps: r.withTime, bases: r.bases, annonce: r.total, joue: m, ecart: m / r.total - 1, bruit: se / m, n, calc, gestes: [...vus].map(([k]) => { const a = JSON.parse(k); return [a.strength !== 'base' && a.strength, a.ancient && 'ancient', a.currency, a.side, a.boss, a.light && 'light', a.whittling && 'whittling', a.erase && 'erasure', a.echoes && 'echoes', a.catalyst].filter(Boolean).join(' '); }) };
}

const T = (id: string, t: number) => ({ modId: id, minTierIndex: Math.max(0, MOD.get(id).tiers.length - t) }), nom = (b: string, r: RegExp, src = 'normal') => { const m = D.mods.mods.find((m: Any) => m.id.startsWith(b + '/') && m.source === src && !m.id.includes('Rune_') && r.test(m.text)); if (!m) throw Error('affixe introuvable ' + b + r); return m.id; };
const cas: Any = {
  epee: () => ['TwoHand_Swords', 82, 5, [[/^#% increased Physical Damage$/, 3], [/^Adds # to # Physical/, 3], [/Attack Speed/, 3]]],
  amulette: () => ['Amulets', 82, 1, [[/all Melee Skills/, 1], [/to Spirit/, 1], [/maximum Life$/, 3], [/Lightning Resistance/, 3]]],
  robe: () => ['Body_Armours_int', 82, 20, [[/to Spirit/, 2], [/^#% increased Energy Shield$/, 2], [/^\+# to maximum Energy Shield/, 2]]],
  bottes: () => ['Boots_dex', 82, 3, [[/Movement Speed/, 1], [/maximum Life$/, 3], [/Cold Resistance/, 3]]],
  bottes65: () => ['Boots_dex', 65, 1, [[/Movement Speed/, 2], [/Fire Resistance/, 3]]],
  anneau: () => ['Rings', 80, 2, [[/maximum Life$/, 3], [/Fire Resistance/, 3], [/Cold Resistance/, 3]]],
  arc: () => ['Bows', 82, 5, [[/^#% increased Physical Damage$/, 2], [/Critical Hit Chance/, 2]]],
  baguette: () => ['Wands', 81, 5, [[/Spell Damage/, 2], [/Cast Speed/, 2]]],
  dague: () => ['Daggers', 82, 5, [[/^#% increased Physical Damage$/, 1], [/Critical Hit Chance/, 1]]],
  ceinture: () => ['Belts', 80, 2, [[/maximum Life$/, 2], [/Strength$/, 2]], { clean: true }],
  casque: () => ['Helmets_int', 50, 1, [[/maximum Life$/, 7], [/Intelligence$/, 5]]],
  bas: () => ['Gloves_str', 40, 1, [[/maximum Life$/, 8], [/Fire Resistance/, 6]]],
  desecre: () => ['Amulets', 82, 2, [[/all Elemental Resistances/, 3], [/./, 1, 'desecrated']]],
  // Demande de Liargo, 30/12/2026 : « +4 » Minion Skills, Spirit T2, vitesse des alliés T3, 20 bases au plus.
  sceptre: () => ['Sceptres', 82, 5, [[/all Minion Skills/, 1], [/increased Spirit$/, 2], [/Presence have #% increased Attack Speed/, 3]], { maxBases: 20 }],
  // Même objet avec 40 bases : la recette doit s'en servir (72 div, et non 91).
  sceptre40: () => ['Sceptres', 82, 5, [[/all Minion Skills/, 1], [/increased Spirit$/, 2], [/Presence have #% increased Attack Speed/, 3]], { maxBases: 40 }],
  // Même objet, omens of Erasure vingt fois moins chers : la recette doit s'en servir, et le jeu simulé doit retrouver son prix.
  erasure: () => ['Sceptres', 82, 5, [[/all Minion Skills/, 1], [/increased Spirit$/, 2], [/Presence have #% increased Attack Speed/, 3]], { maxBases: 20, erase: .05 }],
  parfaite: () => ['Rings', 82, 2, [[/maximum Life$/, 3], [/./, 1, 'perfect_essence']]],
};
// « hasard:12:3 » : douze objectifs tirés au sort à partir de la graine 3.
function hasard(k: number, g: number): void {
  let z = g * 7919; const r = () => { z = (z * 1103515245 + 12345) & 0x7fffffff; return z / 0x7fffffff; }, de = <X>(L: X[]): X => L[Math.floor(r() * L.length)]!, B = D.bases.items.filter((b: Any) => b.pools.normal.prefixes.length && !/^Tablets/.test(b.id));
  for (let i = 0; i < k; i++) {
    const b = de(B) as Any, ilvl = de([45, 60, 68, 75, 82, 82, 82]), L: Any[] = [], n = de([1, 2, 2, 3]);
    for (let e = 0; e < 60 && L.length < n; e++) {
      const src = de(['normal', 'normal', 'normal', 'normal', 'desecrated', 'essence']), P = [...b.pools[src].prefixes, ...b.pools[src].suffixes].map((id: string) => MOD.get(id)).filter((m: Any) => !m.id.includes('Rune_') && m.source !== 'essence'), m = P.length ? de(P) as Any : null;
      const ok = m?.tiers.map((t: Any, j: number) => j).filter((j: number) => m.tiers[j].ilvl <= ilvl); if (!ok?.length || L.some((x) => fams(MOD.get(x.modId)).some((f) => fams(m).includes(f)) || src !== 'normal' && MOD.get(x.modId).source === m.source)) continue;
      L.push({ modId: m.id, minTierIndex: ok[Math.max(0, ok.length - 1 - Math.floor(r() * 4))] });
    }
    cas['h' + g + '.' + i] = () => [b.id, ilvl, 3, L, { clean: r() < .15 }];
  }
}
const quoi = (process.argv[2] || '').split(',').filter(Boolean), sec = +process.argv[3] || 6; let ko = 0;
if (quoi[0]?.startsWith('hasard')) { const [, k, g] = quoi.splice(0)[0]!.split(':'); for (const c in cas) delete cas[c]; hasard(+k!, +g!); }
for (const c of quoi.length ? quoi : Object.keys(cas)) {
  const [base, ilvl, cost, L, plus] = cas[c](), cfg = { base, ilvl, cost, tick: 5 * D.sheet.prices.divine / 3600, maxBases: 0, clean: false, targets: L.map((x: Any) => x.modId ? x : T(nom(base, x[0], x[2]), x[1])), ...plus };
  for (const k of ['OmenofSinistralErasure', 'OmenofDextralErasure']) prices.omens[k] = D.sheet.omens[k] * (cfg.erase ?? 1);
  try { const r = rejouer(cfg, sec); if (r.error) { console.log('sans  ', c, base, ilvl, cfg.targets.map((t: Any) => t.modId + '#' + t.minTierIndex).join(' '), ':', r.error); continue; }
    /* 5 % : le moteur regroupe les affixes inutiles, d'où jusqu'à 4 % d'écart sur quelques bases */ const mal = Math.abs(r.ecart) > Math.max(.05, 3 * r.bruit); if (mal) ko++;
    console.log(`${mal ? 'ÉCART ' : 'ok    '}${c}${c[0] === 'h' && c.includes('.') ? ' ' + base + ' ' + ilvl + ' ' + cfg.targets.map((t: Any) => t.modId.split('/')[1] + '#' + t.minTierIndex).join(' ') : ''} : annoncé ${r.annonce.toFixed(1)} ex, joué ${r.joue.toFixed(1)} ex (${(100 * r.ecart).toFixed(1)} %, bruit ${(100 * r.bruit).toFixed(1)} %, ${r.n} objets, calcul ${r.calc.toFixed(0)} s, ${r.bases.toFixed(1)} bases ; temps compté : ${r.temps.toFixed(1)}, joué ${r.joueT.toFixed(1)}, plan sans contrainte ${r.libre.toFixed(1)}) | ${r.gestes.join(', ')}`);
  } catch (e: Any) { ko++; console.log('ERREUR', c, base, ilvl, JSON.stringify(cfg.targets), e.message, process.env.PILE ? e.stack : ''); }
}
console.log('recettes à revoir', ko); process.exit(ko ? 1 : 0);
