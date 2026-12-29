/* Pont entre l'interface et le moteur PoB (exécuté dans un worker). */
import { useEffect, useState } from 'preact/hooks';
declare global { interface Window { ETABLI_ENGINE?: { js: string; wasm: string; pack: string; worker: string }; } }
export type EngineState = { status: 'off' | 'loading' | 'ready' | 'error'; step: string; progress: number; error?: string };
let state: EngineState = { status: 'off', step: '', progress: 0 };
const subs = new Set<() => void>();
const set = (s: Partial<EngineState>) => { state = { ...state, ...s }; subs.forEach(f => f()); };
export const engineState = () => state;
export function useEngine() { const [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); subs.add(g); g(); return () => { subs.delete(g); }; }, []); return state; }
let worker: Worker | null = null, seq = 0;
const wait = new Map<number, { ok: (v: any) => void; ko: (e: Error) => void }>();
let ready: Promise<void> | null = null;
function loadScript(src: string) { return new Promise<void>((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = () => ko(new Error(_s('t1251', src))); document.head.appendChild(s); }); }
export function startEngine() {
  if (ready) return ready;
  set({ status: 'loading', step: _s('t1252'), progress: 0.05 });
  ready = (async () => {
    if (!window.ETABLI_ENGINE) await loadScript('moteur/moteur-pob.js');
    const e = window.ETABLI_ENGINE!;
    set({ step: _s('t1253'), progress: 0.2 });
    const url = URL.createObjectURL(new Blob([e.js + '\n' + e.worker], { type: 'text/javascript' }));
    worker = new Worker(url);
    await new Promise<void>((ok, ko) => {
      worker!.onmessage = ev => {
        const m = ev.data;
        if (m.type === 'step') set({ step: m.step, progress: m.progress });
        else if (m.type === 'ready') ok();
        else if (m.type === 'fatal') ko(new Error(m.error));
        else { const w = wait.get(m.id); wait.delete(m.id); if (w) m.error ? w.ko(new Error(m.error)) : w.ok(m.value); }
      };
      worker!.onerror = ev => ko(new Error(ev.message || _s('t1254')));
      worker!.postMessage({ type: 'init', wasm: e.wasm, pack: e.pack });
    });
    window.ETABLI_ENGINE = undefined;
    set({ status: 'ready', step: _s('t1255'), progress: 1 });
  })().catch(err => { set({ status: 'error', error: String(err.message || err) }); ready = null; throw err; });
  return ready;
}
export async function call<T = any>(cmd: string, args: any = {}): Promise<T> {
  await startEngine();
  return new Promise<T>((ok, ko) => { const id = ++seq; wait.set(id, { ok, ko }); worker!.postMessage({ id, arg: JSON.stringify({ cmd, ...args }) }); });
}
