import { useEffect, useState } from 'preact/hooks';
import { call } from './engine';
import { LEVERS } from './levers';
export type Out = Record<string, any>;
export interface Lab { name: string; summary: any; flags: any; base: Out; cur: Out; sliders: Record<string, number>; text: string; bad: string[]; busy: boolean; error?: string; rev: number }
let lab: Lab | null = null; const subs = new Set<() => void>();
export const getLab = () => lab;
const put = (p: Partial<Lab>) => { if (lab) lab = { ...lab, ...p }; subs.forEach(f => f()); };
export function useLab() { const [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); subs.add(g); return () => { subs.delete(g); }; }, []); return lab; }
/** dégâts de référence : DPS combiné de PoB, ou dégâts par utilisation si la compétence n'a pas de cadence continue */
export const perUse = (l: Lab) => !!l.flags.showAverage;
export const dmg = (o: Out, avg: boolean) => (avg ? o.CombinedAvg : o.CombinedDPS) + (o.MinionCombinedDPS ?? o.Minion?.CombinedDPS ?? 0) || 0;
export const dmgName = (l: Lab) => perUse(l) ? _s('t1244') : 'DPS';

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
  lab = { name, summary, flags, base: out, cur: out, sliders: {}, text: '', bad: [], busy: false, rev: (lab?.rev || 0) + 1 };
  try { localStorage.setItem(SAVE, JSON.stringify({ name, xml })); } catch { /* stockage indisponible */ }
  subs.forEach(f => f());
}
export const modLines = (l: Lab) => [...LEVERS.filter(x => l.sliders[x.id]).map(x => x.mod(l.sliders[x.id])), ...l.text.split('\n').map(s => s.trim()).filter(Boolean)];
let running = false, again = false;
export async function recompute() {
  if (!lab) return; if (running) { again = true; return; } running = true;
  try { do { again = false; put({ busy: true }); const l: Lab = lab!; const mods = modLines(l).join('\n'); const r = await call('quick', { mods }); put({ cur: r.out, error: undefined }); } while (again); }
  catch (e: any) { put({ error: e.message }); } finally { running = false; put({ busy: false }); }
}
export function setSlider(id: string, v: number) { if (!lab) return; put({ sliders: { ...lab.sliders, [id]: v } }); recompute(); }
export function setText(t: string, bad: string[]) { put({ text: t, bad }); recompute(); }
export function clearMods() { put({ sliders: {}, text: '', bad: [] }); recompute(); }
/** change le build lui-même (compétence, gemme, configuration…) puis recalcule la référence et l'essai en cours */
export async function change(args: any, cmd = 'set') {
  if (!lab) return; put({ busy: true, error: undefined });
  try {
    if (cmd === 'set') args = { ...args, mods: '', withSummary: true };
    else await call('set', { mods: '', nocalc: true });
    const r = await call(cmd, args);
    put({ base: r.out, cur: r.out, flags: r.flags, summary: r.summary, rev: lab.rev + 1 });
    if (modLines(lab).length) await recompute();
  } catch (e: any) { put({ error: e.message }); } finally { put({ busy: false }); }
}
