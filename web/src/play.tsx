import { _h, _s, FRA, L as _L, T as _T } from './i18n';
import { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { Entry, useEntry } from './buildvals';
import { Chain, Check, H, LineChart, Link, PC, Seg, Series, Slider, num } from './ui';
export interface P { k: string; label: string; min: number; max: number; step?: number; def: number; unit?: string; tone?: string; type?: 'check' | 'seg'; options?: [number, string][]; /** curseur affiché seulement si le build le renseigne */ opt?: boolean }
export interface Out { chain?: Link[]; result?: Link; chains?: { title: string; links: Link[]; result?: Link }[]; chart?: { series: Series[]; x: string; xMin?: number; xMax?: number; yMin?: number; yMax?: number; xLabel: string; yLabel: string; fx?: (v: number) => string; fy?: (v: number) => string; marks?: { x: number; label: string }[] }; /** résultat brut, comparé à PoB */ val?: number; note?: ComponentChildren; body?: ComponentChildren }
/** boutons de remise à zéro : valeurs du build si un build est chargé, sinon valeurs d'exemple */
export function Reset({ build, dirty, onClick }: { build: boolean; dirty: boolean; onClick: () => void }) {
  if (!build) return <button type="button" class="mini ghost" onClick={onClick} dangerouslySetInnerHTML={_h('t730')} />;
  return dirty ? <button type="button" class="mini back" onClick={onClick} dangerouslySetInnerHTML={_h('t731')} /> : null;
}
/** d'où viennent les valeurs, et ce que PoB obtient */
export function Origin({ entry, dirty, val }: { entry: Entry | null; dirty: boolean; val?: number }) {
  if (!entry) return null; if (entry.na) return <p class="origin na">{entry.na}</p>;
  const r = entry.ref, f = (v: number) => num(v, Math.abs(v) >= 100 ? 0 : 2) + (r?.unit ? (r.unit === '%' ? PC : '\u00a0' + r.unit) : '');
  const same = r && val !== undefined && Math.abs(val - r.v) <= Math.max(r.tol ?? 0, 0.005 * Math.abs(r.v), 0.006);
  return <p class="origin"><b>{dirty ? _s('t732') : _s('t733')}</b>{_L('\u00a0: ', ': ')}{entry.from}{r && !dirty && val !== undefined && <> <b dangerouslySetInnerHTML={_h('t734', r.label, f(r.v))} />{same ? _s('t735') : <H h={_h('t736', f(val), entry.why || _s('t737'))} />}</>}</p>;
}
const nice = (v: number) => { const k = 10 ** Math.floor(Math.log10(v)); return Math.ceil(v / k * 2) / 2 * k; };
/** élargit la plage d'un curseur si la valeur du build en sort */
export const widen = (min: number, max: number, v?: number): [number, number] => v === undefined ? [min, max] : [v < min ? (v < 0 ? -nice(-v) : 0) : min, v > max ? nice(v * 1.3) : max];
/** Manipulation interactive : des curseurs, la formule avec les vraies valeurs, un graphique. */
export function Play({ id, title, params: all, calc, presets }: { id?: string; title: string; params: P[]; calc: (p: Record<string, number>) => Out; presets?: { label: string; v: Record<string, number> }[] }) {
  const entry = useEntry(id), bv = entry?.v;
  const params = useMemo(() => all.filter(p => !p.opt || bv?.[p.k]).map(p => { const [min, max] = widen(p.min, p.max, bv?.[p.k]); return { ...p, min, max }; }), [bv]);
  const init = useMemo(() => ({ ...Object.fromEntries(all.filter(p => !p.opt).map(p => [p.k, p.def])), ...bv }) as Record<string, number>, [bv]);
  const [v, setV] = useState<Record<string, number>>(init), [from, setFrom] = useState(init);
  if (from !== init) { setFrom(init); setV(init); }
  const cur = from !== init ? init : v, dirty = Object.keys(init).some(k => cur[k] !== init[k]);
  const set = (k: string, x: number) => setV(o => ({ ...o, [k]: x }));
  const r = calc(cur); const cp = r.chart && params.find(p => p.k === r.chart!.x);
  return <section class="play" aria-label={title}>
    <header><h4>{title}</h4>{presets?.map(p => <button type="button" class="mini" onClick={() => setV(o => ({ ...o, ...p.v }))}>{p.label}</button>)}<Reset build={!!bv} dirty={dirty} onClick={() => setV(init)} /></header>
    <Origin entry={entry} dirty={dirty} val={r.val} />
    <div class="play-in">
      <div class="params">{params.map(p => p.type === 'check' ? <Check value={!!cur[p.k]} onChange={b => set(p.k, b ? 1 : 0)}>{p.label}</Check>
        : p.type === 'seg' ? <div class="segline"><span>{p.label}</span><Seg label={p.label} value={cur[p.k]} options={p.options!} onChange={x => set(p.k, x)} /></div>
          : <Slider label={p.label} value={cur[p.k]} min={p.min} max={p.max} step={p.step} unit={p.unit} tone={p.tone} onInput={x => set(p.k, x)} />)}</div>
      <div class="play-out">
        {r.chain && <Chain links={r.chain} result={r.result} />}
        {r.chains?.map(c => <div class="chainbox"><h5>{c.title}</h5><Chain links={c.links} result={c.result} /></div>)}
        {r.body}
        {r.chart && <LineChart {...r.chart} xMin={r.chart.xMin ?? cp!.min} xMax={r.chart.xMax ?? cp!.max} x={cur[r.chart.x]} />}
        {r.note && <p class="note">{r.note}</p>}
      </div>
    </div>
  </section>;
}
export function Quiz({ q }: { q: { q: string; o: string[]; a: number; why: string }[] }) {
  const [s, setS] = useState<Record<number, number>>({});
  return <section class="quiz"><h3 dangerouslySetInnerHTML={_h('t738')} />{q.map((x, i) => <fieldset><legend>{x.q}</legend>
    <div>{x.o.map((o, j) => <button type="button" class={s[i] === undefined ? '' : j === x.a ? 'good' : s[i] === j ? 'bad' : 'dim'} aria-pressed={s[i] === j} onClick={() => setS(z => ({ ...z, [i]: j }))}>{o}</button>)}</div>
    {s[i] !== undefined && <p role="status"><b>{s[i] === x.a ? 'Exact.' : 'Non.'}</b> {x.why}</p>}</fieldset>)}</section>;
}
