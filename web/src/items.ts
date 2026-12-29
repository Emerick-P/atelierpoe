/* Règles des objets : retrouver les affixes d'un objet, savoir ce qu'on peut légalement y mettre. */
export type Side = 'Prefix' | 'Suffix';
export interface Mod { id: string; affix: string; type: Side; level: number; lines: string[]; fam: string[]; src: 'normal' | 'essence' | 'profane' | 'autre'; essence?: string }
export interface Line { line: string; fractured?: boolean; desecrated?: boolean; prefix?: boolean; suffix?: boolean; extra?: string; /** PoB n'en tire aucun effet */ dead?: boolean }
export interface Group { key: string; type: Side; src: Mod['src']; tiers: Mod[] }
export interface ItemData { groups: Group[]; known: Mod[]; lines: Line[]; limits: Record<Side, number>; rarity: string; corrupted: boolean; mirrored: boolean; itemLevel?: number; item: any; raw: string; modified: boolean }
/** un affixe présent sur l'objet. parts : ce qu'il apporte à chaque ligne de l'objet (unit = numéro de ligne, 0 pour une ligne neuve) */
export interface Affix { mod: Mod | null; type: Side | null; parts: { unit: number; line: string }[]; locked: boolean; approx?: boolean }
export type NewLine = { keep: number } | { line: string; desecrated?: boolean };

const RANGE = /\((-?[\d.]+)-(-?[\d.]+)\)|\d+(?:\.\d+)?/g;
export const keyOf = (l: string) => l.replace(/\([\d.\-]+\)/g, '#').replace(/[\d.]+/g, '#');
const vals = (l: string) => (l.match(/\d+(?:\.\d+)?/g) || []).map(Number);
const ranges = (l: string) => { const r: [number, number][] = []; l.replace(RANGE, (m, a, b) => { r.push(a === undefined ? [+m, +m] : [Math.min(+a, +b), Math.max(+a, +b)]); return m; }); return r; };
const dec = (l: string) => { const r: number[] = []; l.replace(RANGE, (m, a, b) => { r.push(Math.max(...(a === undefined ? [m] : [a, b]).map((x: string) => (x.split('.')[1] || '').length))); return m; }); return r; };
/** écrit une ligne d'affixe avec des valeurs données */
const write = (tpl: string, v: number[]) => { let i = 0; const d = dec(tpl); return tpl.replace(RANGE, () => { const x = v[i], n = d[i]; i++; return x.toFixed(n); }); };
/** ligne au tirage t (0 à 1) */
export const roll = (tpl: string, t: number) => write(tpl, ranges(tpl).map(([a, b]) => a + (b - a) * t));
const EPS = 1e-6;

interface Unit { i: number; key: string; v: number[]; line: Line }
interface Pick { m: Mod; at: number[] }
const SRC = { normal: 1, essence: 1.15, profane: 1.3, autre: 1.6 };
/** plus petit ensemble d'affixes légal qui explique les lignes : 3 préfixes, 3 suffixes, une seule fois chaque famille */
function solve(units: Unit[], mods: Mod[], lim: Record<Side, number>, hint: Set<string>): Pick[] | null {
  const M = mods.map(m => ({ m, k: m.lines.map(keyOf), r: m.lines.map(ranges) })); let best: Pick[] | null = null as Pick[] | null, bc = Infinity, n = 0;
  const lo = units.map(u => u.v.map(() => 0)), hi = units.map(u => u.v.map(() => 0)), cnt = units.map(() => 0);
  const ok = (u: number) => cnt[u] > 0 && units[u].v.every((x, j) => x >= lo[u][j] - EPS && x <= hi[u][j] + EPS);
  const fams = new Set<string>(), c = { Prefix: 0, Suffix: 0 } as Record<Side, number>, cur: Pick[] = [];
  const dfs = (cost: number) => {
    if (cost >= bc - 1e-9 || n++ > 150000) return; let u = -1;
    for (let i = 0; i < units.length; i++) if (!ok(i)) { u = i; break; }
    if (u < 0) { best = cur.map(p => ({ m: p.m, at: [...p.at] })); bc = cost; return; }
    const cand = M.filter(x => c[x.m.type] < lim[x.m.type] && !x.m.fam.some(f => fams.has(f)) && x.k.includes(units[u].key));
    const place = (x: typeof M[0], j: number, at: number[]) => {
      if (j === x.k.length) { if (!at.includes(u)) return; const w = SRC[x.m.src] - (hint.has(x.m.id) ? .3 : 0) + cnt.reduce((s, q, i) => s + (at.includes(i) && q > 0 ? .25 : 0), 0);
        at.forEach((i, l) => { cnt[i]++; x.r[l].forEach(([a, b], q) => { lo[i][q] += a; hi[i][q] += b; }); }); x.m.fam.forEach(f => fams.add(f)); c[x.m.type]++; cur.push({ m: x.m, at });
        dfs(cost + w); cur.pop(); c[x.m.type]--; x.m.fam.forEach(f => fams.delete(f)); at.forEach((i, l) => { cnt[i]--; x.r[l].forEach(([a, b], q) => { lo[i][q] -= a; hi[i][q] -= b; }); }); return; }
      for (let i = 0; i < units.length; i++) { const L = units[i].line; if (units[i].key !== x.k[j] || at.includes(i)) continue; if (L.prefix && x.m.type !== 'Prefix' || L.suffix && x.m.type !== 'Suffix') continue; if (!!L.desecrated && x.m.src !== 'profane') continue; if (x.r[j].every(([a], q) => lo[i][q] + a <= units[i].v[q] + EPS)) place(x, j + 1, [...at, i]); }
    };
    // d'abord ceux qui expliquent la ligne à eux seuls
    const fit = (x: typeof M[0]) => x.k.some((k, j) => k === units[u].key && x.r[j].every(([a, b], q) => units[u].v[q] >= lo[u][q] + a - EPS && units[u].v[q] <= hi[u][q] + b + EPS)) ? 0 : 1;
    for (const x of cand.map(x => ({ x, s: fit(x) + SRC[x.m.src] - x.k.length * .1 - (hint.has(x.m.id) ? 1 : 0) })).sort((a, b) => a.s - b.s)) place(x.x, 0, []);
  };
  dfs(0); return best;
}
/** retrouve les affixes de l'objet. hint : affixes que l'on sait présents (posés ici) */
export function identify(d: ItemData, hint: Set<string> = new Set()): Affix[] {
  const units: Unit[] = d.lines.flatMap((L, i) => L.line.split('\n').map(l => ({ i: i + 1, key: keyOf(l), v: vals(l), line: L }))); const keys = new Set(d.known.flatMap(m => m.lines.map(keyOf)));
  let can = units.filter(u => keys.has(u.key)); const off: Unit[] = []; let sol: Pick[] | null = can.length ? solve(can, d.known, d.limits, hint) : [];
  // valeur hors des fourchettes connues : on met de côté la ligne qui bloque
  while (!sol && can.length) { let found = null as [Unit, Pick[]] | null; for (const u of can) { const r = can.filter(x => x !== u), t = r.length ? solve(r, d.known, d.limits, hint) : []; if (t && (!found || t.length < found[1].length)) found = [u, t]; } if (found) { off.push(found[0]); const [bad, s] = found; can = can.filter(x => x !== bad); sol = s; } else { off.push(can.pop()!); } }
  const out: Affix[] = []; const S = sol || [];
  // partage d'une ligne cumulée entre ses affixes
  const share = new Map<Pick, string[]>(); S.forEach(p => share.set(p, []));
  can.forEach((u, ui) => { const who = S.flatMap(p => p.at.map((a, l) => ({ p, a, l }))).filter(x => x.a === ui); let rest = [...u.v]; who.forEach((x, k) => { const tpl = x.p.m.lines[x.l], r = ranges(tpl), later = who.slice(k + 1).map(y => ranges(y.p.m.lines[y.l])), D = dec(tpl);
    const v = r.map(([a, b], q) => { if (!later.length) return rest[q]; const lo = Math.max(a, rest[q] - later.reduce((s, z) => s + z[q][1], 0)), hi = Math.min(b, rest[q] - later.reduce((s, z) => s + z[q][0], 0)); const z = 10 ** D[q]; return Math.round((lo + hi) / 2 * z) / z; }); rest = rest.map((z, q) => z - v[q]); share.get(x.p)![x.l] = write(tpl, v); }); });
  for (const p of S) out.push({ mod: p.m, type: p.m.type, parts: p.at.map((a, l) => ({ unit: can[a].i, line: share.get(p)![l] })), locked: p.at.some(a => can[a].line.fractured) });
  const used = () => new Set(out.flatMap(a => a.mod?.fam || [])), count = (t: Side) => out.filter(a => a.type === t).length;
  for (const u of [...off, ...units.filter(u => !keys.has(u.key))]) { const f = used(); const c = d.known.filter(m => m.lines.length === 1 && keyOf(m.lines[0]) === u.key && !m.fam.some(x => f.has(x)) && count(m.type) < d.limits[m.type]).map(m => ({ m, e: ranges(m.lines[0]).reduce((s, [a, b], q) => s + Math.max(a - u.v[q], u.v[q] - b, 0) / Math.max(b, 1), 0) + SRC[m.src] * .01 })).sort((a, b) => a.e - b.e)[0];
    const prev: Affix | undefined = c ? undefined : out.find(a => !a.mod && a.parts[0].unit === u.i); if (prev) { prev.parts.push({ unit: u.i, line: u.line.line.split('\n').find(l => keyOf(l) === u.key)! }); continue; }
    out.push({ mod: c?.m || null, type: c?.m.type || (u.line.prefix ? 'Prefix' : u.line.suffix ? 'Suffix' : null), parts: [{ unit: u.i, line: u.line.line.split('\n').find(l => keyOf(l) === u.key)! }], locked: !!u.line.fractured, approx: true }); }
  return out.sort((a, b) => a.parts[0].unit - b.parts[0].unit);
}
/** lignes de l'objet une fois réduit aux affixes gardés, plus les nouveaux. Une ligne intacte est reprise telle quelle */
export function linesOf(all: Affix[], keep: Affix[], add: Affix[] = []): NewLine[] {
  const o: NewLine[] = [], done = new Set<number>();
  for (const a of keep) for (const p of a.parts) { if (done.has(p.unit)) continue; const who = all.filter(x => x.parts.some(q => q.unit === p.unit)); if (who.every(x => keep.includes(x))) { done.add(p.unit); o.push({ keep: p.unit }); } else o.push({ line: p.line, desecrated: a.mod?.src === 'profane' || undefined }); }
  for (const a of add) for (const p of a.parts) o.push({ line: p.line, desecrated: a.mod?.src === 'profane' || undefined });
  return o;
}
export const fresh = (m: Mod, t: number): Affix => ({ mod: m, type: m.type, parts: m.lines.map(l => ({ unit: 0, line: roll(l, t) })), locked: false });
export const side = (l: Affix[], t: Side) => l.filter(a => a.type === t).length;
export const free = (d: ItemData, l: Affix[], t: Side) => Math.max(Math.min(d.limits[t] - side(l, t), d.limits.Prefix + d.limits.Suffix - l.length), 0);
export type Plan = { ok: true; how: 'add' | 'same' | 'family' | 'swap'; out: Affix[] } | { ok: false; why: 'locked' | 'other' | 'full' };
/** ce qu'il faut retirer pour poser m. rep : affixe que l'on veut remplacer. worst : affixe le moins utile de ce côté */
export function plan(d: ItemData, l: Affix[], m: Mod, rep: Affix | null, worst: (t: Side) => Affix | null): Plan {
  const clash = l.filter(a => a.mod && a.mod.fam.some(f => m.fam.includes(f)));
  if (clash.some(a => a.locked)) return { ok: false, why: 'locked' };
  if (rep) { if (clash.some(a => a !== rep)) return { ok: false, why: 'other' }; const r = l.filter(a => a !== rep); return free(d, r, m.type) > 0 ? { ok: true, how: clash.length ? (keyOf(clash[0].mod!.lines[0]) === keyOf(m.lines[0]) ? 'same' : 'family') : 'swap', out: [rep] } : { ok: false, why: 'full' }; }
  const r = l.filter(a => !clash.includes(a));
  if (free(d, r, m.type) > 0) return { ok: true, how: !clash.length ? 'add' : clash.length === 1 && clash[0].mod!.lines.map(keyOf).join() === m.lines.map(keyOf).join() ? 'same' : 'family', out: clash };
  const w = worst(m.type); return w && !clash.includes(w) ? { ok: true, how: clash.length ? 'family' : 'swap', out: [...clash, w] } : { ok: false, why: 'full' };
}
/** objet légal ? sert aux vérifications */
export function legal(d: ItemData, l: Affix[]) { const f = l.flatMap(a => a.mod?.fam || []); return side(l, 'Prefix') <= d.limits.Prefix && side(l, 'Suffix') <= d.limits.Suffix && l.length <= d.limits.Prefix + d.limits.Suffix && new Set(f).size === f.length; }
