import { _h, _s, FRA, L as _L, T as _T } from './i18n';
import { ComponentChildren, Fragment, h } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { T5 } from './formulas';
export const FR: Record<T5, string> = { Physical: _s('t1240'), Lightning: _s('t1032'), Cold: _s('t323'), Fire: _s('t322'), Chaos: 'Chaos' };
export const COL: Record<T5, string> = { Physical: 'var(--phys)', Lightning: 'var(--light)', Cold: 'var(--cold)', Fire: 'var(--fire)', Chaos: 'var(--chaos)' };
const nf = new Map<number, Intl.NumberFormat>();
export function num(v: number | undefined | null, d = 0): string {
  if (v === undefined || v === null || Number.isNaN(v)) return '–';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  if (!nf.has(d)) nf.set(d, new Intl.NumberFormat(FRA ? 'fr-FR' : 'en-US', { maximumFractionDigits: d }));
  return nf.get(d)!.format(v).replace(/\u202f/g, '\u00a0').replace('-', '−');
}
/** signe pour cent, avec l'espace française si besoin */
export const PC = FRA ? '\u00a0%' : '%';
export const pct = (v: number, d = 1) => num(v, d) + PC;
/** texte mis en forme */
export const H = ({ h }: { h: { __html: string } }) => <span dangerouslySetInnerHTML={h} />;
export const sgn = (v: number, d = 1) => (v > 0 ? '+' : '') + num(v, d);
export const big = (v: number) => Math.abs(v) >= 1e6 ? num(v / 1e6, 2) + '\u00a0M' : num(v, v < 10 ? 2 : 0);

/* ---- navigation par ancre ---- */
export const go = (r: string) => { location.hash = '#/' + r; };
export function useRoute() { const get = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')); const [r, s] = useState(get); useEffect(() => { const f = () => s(get()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return r; }
export const Ref = ({ to, children }: { to: string; children: ComponentChildren }) => <a class="ref" href={'#/guide/' + to}>{children}</a>;

/* ---- saisie ---- */
export function Slider({ label, value, min, max, step = 1, unit = '', onInput, tone, hint }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onInput: (v: number) => void; tone?: string; hint?: string }) {
  const [txt, setTxt] = useState<string | null>(null);
  const p = (Math.min(Math.max(value, min), max) - min) / (max - min) * 100;
  const z = min < 0 && max > 0 ? -min / (max - min) * 100 : 0;
  return <div class="slider" style={tone ? `--tone:${tone}` : ''}>
    <label><span title={hint}>{label}</span>
      <span class="num"><input type="text" inputMode="decimal" aria-label={label + _s('t1241')} value={txt ?? (FRA ? String(value).replace('.', ',') : String(value))}
        onFocus={e => { setTxt((FRA ? String(value).replace('.', ',') : String(value))); (e.target as HTMLInputElement).select(); }}
        onInput={e => { const s = (e.target as HTMLInputElement).value; setTxt(s); const v = parseFloat(s.replace(',', '.')); if (Number.isFinite(v)) onInput(v); }}
        onBlur={() => setTxt(null)} /><i>{unit}</i></span></label>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value} style={`--a:${Math.min(p, z)}%;--b:${Math.max(p, z)}%`} onInput={e => onInput(+(e.target as HTMLInputElement).value)} />
  </div>;
}
export function Seg<T extends string | number>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label?: string }) {
  return <div class="seg" role="radiogroup" aria-label={label}>{options.map(([v, l]) => <button type="button" role="radio" aria-checked={v === value} class={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
export const Check = ({ value, onChange, children }: { value: boolean; onChange: (v: boolean) => void; children: ComponentChildren }) => <label class="check"><input type="checkbox" checked={value} onChange={e => onChange((e.target as HTMLInputElement).checked)} /><span>{children}</span></label>;

/* ---- la chaîne : des maillons reliés, comme des châsses de gemmes ---- */
export interface Link { label: string; value: string; op?: string; tone?: string; onClick?: () => void; title?: string; strong?: boolean; sub?: string }
export function Chain({ links, result }: { links: Link[]; result?: Link }) {
  const all = result ? [...links, { op: '=', ...result, strong: true }] : links;
  return <div class="chain" role="list">{all.map((l, i) => <Fragment key={i}>
    {(i > 0 || l.op === '=') && <span class="op" aria-hidden="true">{l.op ?? '×'}</span>}
    {h(l.onClick ? 'button' : 'div', { class: 'link' + (l.strong ? ' strong' : ''), role: 'listitem', type: l.onClick ? 'button' : undefined, onClick: l.onClick, title: l.title, style: l.tone ? `--tone:${l.tone}` : '' }, <b>{l.value}</b>, <span>{l.label}</span>, l.sub && <small>{l.sub}</small>)}
  </Fragment>)}</div>;
}

/* ---- graphique linéaire ---- */
export interface Series { name: string; color: string; f: (x: number) => number }
export function LineChart({ series, xMin, xMax, yMax, yMin = 0, xLabel, yLabel, x, fx = v => num(v), fy = v => num(v, 1), marks, height = 230 }: { series: Series[]; xMin: number; xMax: number; yMin?: number; yMax?: number; xLabel: string; yLabel: string; x?: number; fx?: (v: number) => string; fy?: (v: number) => string; marks?: { x: number; label: string }[]; height?: number }) {
  const W = 560, H = height, L = 50, R = 14, T = 14, B = 38;
  const [hov, setHov] = useState<number | null>(null); const ref = useRef<SVGSVGElement>(null);
  const pts = useMemo(() => series.map(s => Array.from({ length: 121 }, (_, i) => { const X = xMin + (xMax - xMin) * i / 120; return [X, s.f(X)] as [number, number]; })), [series, xMin, xMax]);
  const top0 = yMax ?? nice(Math.max(...pts.flat().map(p => p[1]).filter(Number.isFinite), 1e-9)), top = top0 > yMin ? top0 : yMin + 1;
  const X = (v: number) => L + (v - xMin) / (xMax - xMin) * (W - L - R), Y = (v: number) => T + (1 - (Math.min(Math.max(v, yMin), top) - yMin) / (top - yMin)) * (H - T - B);
  const cur = hov ?? x; const ticks = [0, 1, 2, 3, 4].map(i => yMin + (top - yMin) * i / 4), xt = [0, 1, 2, 3, 4].map(i => xMin + (xMax - xMin) * i / 4);
  const move = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(); const v = xMin + ((e.clientX - r.left) / r.width * W - L) / (W - L - R) * (xMax - xMin); setHov(Math.min(xMax, Math.max(xMin, v))); };
  return <figure class="chart">
    {series.length > 1 && <div class="legend">{series.map(s => <span><i style={`background:${s.color}`} />{s.name}</span>)}</div>}
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={_s('t1243', yLabel, xLabel)} onPointerMove={move} onPointerLeave={() => setHov(null)}>
      {ticks.map(t => <g><line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} class="grid" /><text x={L - 7} y={Y(t) + 4} text-anchor="end">{fy(t)}</text></g>)}
      {xt.map((t, i) => <text x={X(t)} y={H - B + 17} text-anchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}>{fx(t)}</text>)}
      <text x={(L + W - R) / 2} y={H - 4} text-anchor="middle" class="axis">{xLabel}</text>
      {marks?.map(m => m.x >= xMin && m.x <= xMax && <g><line x1={X(m.x)} x2={X(m.x)} y1={T} y2={H - B} class="mark" /><text x={X(m.x) + 5} y={T + 10} class="axis">{m.label}</text></g>)}
      {series.map((s, i) => <path d={'M' + pts[i].filter(p => Number.isFinite(p[1])).map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')} fill="none" stroke={s.color} stroke-width="2" stroke-linejoin="round" />)}
      {cur !== undefined && cur >= xMin && cur <= xMax && <g><line x1={X(cur)} x2={X(cur)} y1={T} y2={H - B} class="cross" />{series.map(s => { const v = s.f(cur); return Number.isFinite(v) && <circle cx={X(cur)} cy={Y(v)} r="5" fill={s.color} stroke="var(--panel)" stroke-width="2" />; })}</g>}
    </svg>
    <figcaption>{cur !== undefined && <><b>{fx(cur)}</b> {series.map(s => <span> <i style={`background:${s.color}`} />{series.length > 1 ? s.name + ' : ' : ''}<b>{fy(s.f(cur))}</b></span>)} <em>{yLabel}</em></>}</figcaption>
  </figure>;
}
function nice(v: number) { const p = 10 ** Math.floor(Math.log10(v)); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 4 ? 4 : m <= 5 ? 5 : m <= 8 ? 8 : 10) * p; }

export function Bars({ rows, fmt = v => num(v), max }: { rows: { label: ComponentChildren; v: number; color?: string; note?: string }[]; fmt?: (v: number) => string; max?: number }) {
  const m = max ?? Math.max(...rows.map(r => Math.abs(r.v)), 1e-9);
  return <div class="bars">{rows.map(r => <div class="bar"><span>{r.label}</span><div><i style={`width:${Math.min(Math.abs(r.v) / m * 100, 100)}%;background:${r.color || 'var(--accent)'}`} /></div><b>{fmt(r.v)}</b>{r.note && <small>{r.note}</small>}</div>)}</div>;
}

/* ---- texte coloré PoB (^8, ^xRRGGBB) ---- */
const PAL: Record<string, string> = { '0': '#000', '1': '#e06050', '2': '#7fc97f', '3': '#7f8fff', '4': '#e8d060', '5': '#c080e0', '6': '#60d0d0', '7': 'inherit', '8': 'var(--muted)', '9': 'var(--muted)' };
export function PobText({ children }: { children: string }) {
  const out: ComponentChildren[] = []; let c = ''; let last = 0; const s = children, re = /\^(?:x([0-9A-Fa-f]{6})|(\d))/g; let m;
  const push = (t: string) => { if (t) out.push(c ? <span style={`color:${c}`}>{t}</span> : t); };
  while ((m = re.exec(s))) { push(s.slice(last, m.index)); c = m[1] ? lift(m[1]) : PAL[m[2]] === 'inherit' ? '' : PAL[m[2]]; last = re.lastIndex; }
  push(s.slice(last)); return <>{out}</>;
}
const lift = (hex: string) => ({ ADAA47: 'var(--light)', '3F6DB3': 'var(--cold)', B97123: 'var(--fire)', D02090: 'var(--chaos)', C8C8C8: 'var(--phys)', E05030: 'var(--life)', '7070FF': 'var(--mana)', '88FFFF': 'var(--es)' } as any)[hex.toUpperCase()] || '#' + hex;

export const Loading = ({ children }: { children: ComponentChildren }) => <p class="loading" role="status">{children}</p>;
