import { _h, _s, FRA, L as _L, T as _T } from './i18n';
/* Pont entre l'interface et le moteur PoB (exécuté dans un worker). */
import { useEffect, useState } from 'preact/hooks';
declare global { interface Window { ETABLI_ENGINE?: { js: string; wasm: string; pack: string; worker: string }; } }
export type EngineState = { status: 'off' | 'loading' | 'ready' | 'error'; step: string; progress: number; error?: string };
/** gardé hors du module : l'interface est relancée quand la langue change, pas le moteur */
const E: { state: EngineState; subs: Set<() => void>; worker: Worker | null; seq: number; ready: Promise<void> | null; wait: Map<number, { ok: (v: any) => void; ko: (e: Error) => void }> } = ((window as any).ETABLI_MOTEUR ||= { state: { status: 'off', step: '', progress: 0 }, subs: new Set(), worker: null, seq: 0, ready: null, wait: new Map() });
const subs = E.subs, wait = E.wait;
const set = (s: Partial<EngineState>) => { E.state = { ...E.state, ...s }; subs.forEach(f => f()); };
export const engineState = () => E.state;
export function useEngine() { const [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); subs.add(g); g(); return () => { subs.delete(g); }; }, []); return E.state; }
function loadScript(src: string) { return new Promise<void>((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = () => ko(new Error(_s('t1251', src))); document.head.appendChild(s); }); }
export function startEngine() {
  if (E.ready) return E.ready;
  set({ status: 'loading', step: _s('t1252'), progress: 0.05 });
  E.ready = (async () => {
    if (!window.ETABLI_ENGINE) await loadScript('modules/labo/moteur/moteur-pob.js');
    const e = window.ETABLI_ENGINE!;
    set({ step: _s('t1253'), progress: 0.2 });
    const url = URL.createObjectURL(new Blob([e.js + '\n' + e.worker], { type: 'text/javascript' }));
    E.worker = new Worker(url);
    await new Promise<void>((ok, ko) => {
      E.worker!.onmessage = ev => {
        const m = ev.data;
        if (m.type === 'step') set({ step: ({ 'Installation des données de jeu': _L('Installation des données de jeu', 'Installing game data'), 'Démarrage de Path of Building': _L('Démarrage de Path of Building', 'Starting Path of Building') } as any)[m.step] || m.step, progress: m.progress });
        else if (m.type === 'ready') ok();
        else if (m.type === 'fatal') ko(new Error(m.error));
        else { const w = wait.get(m.id); wait.delete(m.id); if (w) m.error ? w.ko(new Error(m.error)) : w.ok(m.value); }
      };
      E.worker!.onerror = ev => ko(new Error(ev.message || _s('t1254')));
      E.worker!.postMessage({ type: 'init', wasm: e.wasm, pack: e.pack });
    });
    window.ETABLI_ENGINE = undefined;
    set({ status: 'ready', step: _s('t1255'), progress: 1 });
  })().catch(err => { set({ status: 'error', error: String(err.message || err) }); E.ready = null; throw err; });
  return E.ready!;
}
export async function call<T = any>(cmd: string, args: any = {}): Promise<T> {
  await startEngine();
  return new Promise<T>((ok, ko) => { const id = ++E.seq; wait.set(id, { ok, ko }); E.worker!.postMessage({ id, arg: JSON.stringify({ cmd, ...args }) }); });
}
