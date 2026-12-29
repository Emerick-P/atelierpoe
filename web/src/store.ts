import { _h, _s, FRA, L as _L, T as _T } from './i18n';
import { useEffect, useState } from 'preact/hooks';
import { call } from './engine';
import { LEVERS } from './levers';
export type Out = Record<string, any>;
export interface Lab { name: string; summary: any; flags: any; base: Out; cur: Out; sliders: Record<string, number>; text: string; bad: string[]; busy: boolean; error?: string; rev: number; /** affixes posés ici, par emplacement : aide à les reconnaître ensuite */ placed?: Record<string, string[]> }
/** gardé hors du module : l'interface est relancée quand la langue change */
const M: { lab: Lab | null; subs: Set<() => void> } = ((window as any).ETABLI_BUILD ||= { lab: null, subs: new Set() }); const subs = M.subs;
export const getLab = () => M.lab;
const put = (p: Partial<Lab>) => { if (M.lab) M.lab = { ...M.lab, ...p }; subs.forEach(f => f()); };
export function useLab() { const [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); subs.add(g); return () => { subs.delete(g); }; }, []); return M.lab; }
/** vrai seulement si la compétence n'a aucune cadence : on ne peut alors compter que par utilisation */
export const perUse = (l: Lab) => !!l.flags.showAverage && l.base.SustainedDPS === undefined;
/** dégâts de référence : par seconde, en utilisant la compétence sans arrêt (coups et dégâts sur la durée) */
export const dmg = (o: Out, avg: boolean) => (avg ? o.CombinedAvg : o.SustainedDPS ?? o.CombinedDPS) + (o.MinionCombinedDPS ?? o.Minion?.SustainedDPS ?? o.Minion?.CombinedDPS ?? 0) || 0;
export const dmgName = (l: Lab) => perUse(l) ? _s('t1244') : 'DPS';
/** ce que rapporte en moyenne une seule utilisation ; indéfini si la compétence inflige aussi ses propres dégâts sur la durée */
export const useDmg = (o: Out): number | undefined => o.UseDamage > 0 && !(o.TotalDot > 0) ? o.UseDamage : undefined;

async function inflate(bytes: Uint8Array, fmt: 'deflate' | 'deflate-raw' | 'gzip') { return new TextDecoder().decode(await new Response(new Blob([bytes as any]).stream().pipeThrough(new DecompressionStream(fmt))).arrayBuffer()); }
export async function decode(input: string) {
  const s = input.trim();
  if (!s) throw new Error(_s('t1245'));
  if (s.startsWith('<')) return check(s);
  if (/^https?:\/\//i.test(s)) throw new Error(_s('t1246'));
  let b: string; try { b = atob(s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')); } catch { throw new Error(_s('t1247')); }
  try { return check(await inflate(Uint8Array.from(b, c => c.charCodeAt(0)), 'deflate')); } catch (e: any) { if (e.pob) throw e; throw new Error(_s('t1248')); }
}
function check(x: string) {
  if (/<PathOfBuilding2>/.test(x)) return x;
  const e: any = new Error(/<PathOfBuilding>/.test(x) ? _s('t1249') : _s('t1250')); e.pob = true; throw e;
}
export async function encode(xml: string) {
  const b = new Uint8Array(await new Response(new Blob([xml]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_');
}
const SAVE = 'etabli-build';
export const saved = () => { try { return JSON.parse(localStorage.getItem(SAVE) || 'null') as { name: string; xml: string } | null; } catch { return null; } };
export async function loadBuild(xml: string, name: string) {
  const r = await call('load', { xml, name });
  let { out, summary, flags } = r;
  // un build importé peut contenir le bloc « Labo » d'une session précédente : on repart de zéro
  if (/title="Labo"/.test(xml)) { const z = await call('set', { mods: '' }); out = z.out; flags = z.flags; }
  M.lab = { name, summary, flags, base: out, cur: out, sliders: {}, text: '', bad: [], busy: false, rev: (M.lab?.rev || 0) + 1 };
  try { localStorage.setItem(SAVE, JSON.stringify({ name, xml })); } catch { /* stockage indisponible */ }
  subs.forEach(f => f());
}
export const modLines = (l: Lab) => [...LEVERS.filter(x => l.sliders[x.id]).map(x => x.mod(l.sliders[x.id])), ...l.text.split('\n').map(s => s.trim()).filter(Boolean)];
let running = false, again = false;
export async function recompute() {
  if (!M.lab) return; if (running) { again = true; return; } running = true;
  try { do { again = false; put({ busy: true }); const l: Lab = M.lab!; const mods = modLines(l).join('\n'); const r = await call('quick', { mods }); put({ cur: r.out, error: undefined }); } while (again); }
  catch (e: any) { put({ error: e.message }); } finally { running = false; put({ busy: false }); }
}
export function setSlider(id: string, v: number) { if (!M.lab) return; put({ sliders: { ...M.lab.sliders, [id]: v } }); recompute(); }
export function setText(t: string, bad: string[]) { put({ text: t, bad }); recompute(); }
export function clearMods() { put({ sliders: {}, text: '', bad: [] }); recompute(); }
/** change le build lui-même (compétence, gemme, configuration…) puis recalcule la référence et l'essai en cours */
export async function change(args: any, cmd = 'set') {
  if (!M.lab) return; put({ busy: true, error: undefined });
  try {
    if (cmd === 'set') args = { ...args, mods: '', withSummary: true };
    else await call('set', { mods: '', nocalc: true });
    const r = await call(cmd, args);
    put({ base: r.out, cur: r.out, flags: r.flags, summary: r.summary, rev: M.lab.rev + 1 });
    if (modLines(M.lab).length) await recompute();
  } catch (e: any) { put({ error: e.message }); } finally { put({ busy: false }); }
}
