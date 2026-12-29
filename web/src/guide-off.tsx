import { _h, _s, FRA, L as _L, T as _T } from './i18n';
import { Origin, Play, Quiz, Reset, widen } from './play';
import { Entry, matrix, Rule, useBuild } from './buildvals';
import { Bars, COL, FR, H, PC, PobText, Ref, Seg, Slider, num, pct, sgn } from './ui';
import * as F from './formulas';
import { TYPES, T5, K } from './formulas';
import M from './monsters.json';
import { useState } from 'preact/hooks';
import type { Chapter } from './guide';
const f2 = (v: number) => num(v, 2), f3 = (v: number) => num(v, 3);
const x = (v: number) => num(v, 2);
const bossArm = Math.round(M.monsterArmourTable[81] * M.pinnArm / 100), bossEva = Math.round(M.monsterEvasionTable[81] * M.pinnEva / 100), bossTh = M.monsterAilmentThresholdTable[81];

const EX: { base: Record<T5, number>; skill: Rule[]; global: Rule[]; gain: Rule[] } = { base: { Physical: 100, Lightning: 0, Cold: 0, Fire: 0, Chaos: 0 }, skill: [{ from: 'Physical', to: 'Lightning', p: 60 }], global: [{ from: 'Lightning', to: 'Cold', p: 50 }], gain: [{ from: 'All', to: 'Fire', p: 25 }] };
const STEPS = [['skill', _s('t200'), 'convertit'], ['global', _s('t201'), 'convertissent'], ['gain', _s('t202'), _s('t203')]] as const;
function ConvPlay() {
  const { values } = useBuild(), conv = values?.conv, init = conv || EX; const [s, setS] = useState<typeof EX>(init), [seen, setSeen] = useState<any>(init); if (seen !== init) { setSeen(init); setS(init); }
  const c = seen !== init ? init : s, dirty = c !== init;
  const b = Object.fromEntries(TYPES.map(t => [t, { min: c.base[t], max: c.base[t] }])) as F.Ranges; const r = F.convertAll(b, matrix(c.skill), matrix(c.global), matrix(c.gain));
  const tot = TYPES.reduce((a, t) => a + r.out[t].min, 0), tb = TYPES.reduce((a, t) => a + c.base[t], 0);
  const put = (k: 'skill' | 'global' | 'gain', i: number, x: Partial<Rule> | null) => setS({ ...c, [k]: x ? c[k].map((q, j) => j === i ? { ...q, ...x } : q) : c[k].filter((_, j) => j !== i) });
  const entry: Entry | null = !values ? null : conv ? { from: _s('t204', values.skill), ref: { label: _s('t205'), v: conv.total } } : { na: _s('t206', values.skill) };
  return <section class="play" aria-label={_s('t135')}><header><h4 dangerouslySetInnerHTML={_h('t207')} /><Reset build={!!conv} dirty={dirty} onClick={() => setS(init)} /></header><Origin entry={entry} dirty={dirty} val={tot} /><div class="play-in"><div class="params">
    {TYPES.map(t => <Slider label={_s('t208', FR[t].toLowerCase())} value={c.base[t]} min={0} max={widen(0, 200, init.base[t])[1]} onInput={v => setS({ ...c, base: { ...c.base, [t]: v } })} tone={COL[t]} />)}
    {STEPS.map(([k, title, verb]) => <div class="rule"><b>{title}</b>{!c[k].length && <p class="sub" dangerouslySetInnerHTML={_h('t209')} />}{c[k].map((q, i) => <div class="rule1"><div>{verb} <select aria-label={_s('t210')} value={q.from} onChange={e => put(k, i, { from: (e.target as HTMLSelectElement).value as any })}><option value="All" dangerouslySetInnerHTML={_h('t211')} />{TYPES.map(t => <option value={t}>{FR[t]}</option>)}</select> {_s('t212')}<select aria-label={_s('t213')} value={q.to} onChange={e => put(k, i, { to: (e.target as HTMLSelectElement).value as T5 })}>{TYPES.map(t => <option value={t}>{FR[t]}</option>)}</select> <button type="button" class="linkish" onClick={() => put(k, i, null)} dangerouslySetInnerHTML={_h('t214')} /></div><Slider label={k === 'gain' ? _s('t215') : _s('t216')} value={q.p} min={0} max={widen(0, k === 'gain' ? 100 : 150, q.p)[1]} unit="%" onInput={v => put(k, i, { p: v })} /></div>)}<button type="button" class="linkish" onClick={() => setS({ ...c, [k]: [...c[k], { from: k === 'gain' ? 'All' : 'Physical', to: 'Fire', p: 20 } as Rule] })} dangerouslySetInnerHTML={_h('t217')} /></div>)}
  </div><div class="play-out">
      <h5 dangerouslySetInnerHTML={_h('t218')} />
      <table class="flows"><thead><tr><th dangerouslySetInnerHTML={_h('t219')} /><th dangerouslySetInnerHTML={_h('t220')} /><th dangerouslySetInnerHTML={_h('t221')} /></tr></thead><tbody>{r.flows.map(l => <tr><td><i class="dot" style={`background:${COL[l.to]}`} />{FR[l.to]}</td><td>{l.kind === 'reste' ? _s('t222') : `${l.kind === 'gain' ? _s('t223') : _s('t224')} ${FR[l.from].toLowerCase()}`}</td><td>{num(l.avg, 1)}</td></tr>)}</tbody></table>
      <h5 dangerouslySetInnerHTML={_h('t225')} />
      <Bars rows={TYPES.map(t => ({ label: FR[t], v: r.out[t].min, color: COL[t] }))} fmt={v => num(v, 1)} />
      <p class="note" dangerouslySetInnerHTML={_h('t226', num(tb), num(tot, 1), tb ? sgn((tot / tb - 1) * 100) : 0)} />
    </div></div></section>;
}

export const OFF: Chapter[] = [
  { id: 'dps', g: _s('t132'), t: _s('t227'), s: _s('t228'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t229')} />
    <ul><li dangerouslySetInnerHTML={_h('t230')} /><li dangerouslySetInnerHTML={_h('t231')} /></ul>
    <Play id="dps" title={_s('t232')} params={[
      { k: 'b', label: _s('t233'), min: 10, max: 1000, def: 200 }, { k: 'i', label: _s('t234'), min: 0, max: 800, step: 5, def: 250, unit: '%' }, { k: 'm', label: _s('t235'), min: 0, max: 300, step: 5, def: 60, unit: '%' },
      { k: 'c', label: _s('t139'), min: 0, max: 100, def: 25, unit: '%' }, { k: 'cb', label: _s('t236'), min: 0, max: 500, step: 5, def: 150, unit: '%' }, { k: 'r', label: _s('t237'), min: -100, max: 75, def: 30, unit: '%' }, { k: 'h', label: _s('t143'), min: 5, max: 100, def: 95, unit: '%' }, { k: 's', label: _s('t147'), min: 0.2, max: 10, step: 0.05, def: 2 }, { k: 'o', label: _s('t238'), min: 0, max: 3, step: 0.01, def: 1, opt: true }]}
      calc={p => {
        const fs = [p.b, 1 + p.i / 100, 1 + p.m / 100, 1 + p.c / 100 * p.cb / 100, 1 - p.r / 100, p.h / 100, p.s, p.o ?? 1]; const d = fs.reduce((a, b) => a * b, 1);
        const g = [[_s('t239'), (1 + (p.i + 20) / 100) / fs[1]], [_s('t240'), 1.1], [_s('t241'), (1 + p.c / 100 * (p.cb + 20) / 100) / fs[3]], [_s('t242'), (1 + Math.min(p.c + 5, 100) / 100 * p.cb / 100) / fs[3]], ...(p.build ? [] : [[_s('t243'), p.r > 0 ? (1 - Math.max(p.r - 10, 0) / 100) / fs[4] : 1]]), [_s('t244'), Math.min(p.h + 10, 100) / p.h]] as [string, number][];
        return { chain: [{ label: _L('base', 'base'), value: num(p.b) }, { label: _s('t28'), value: x(fs[1]) }, { label: _T('more'), value: x(fs[2]) }, { label: _s('t245'), value: x(fs[3]) }, { label: _s('t246'), value: x(fs[4]) }, { label: _L('toucher', 'to hit'), value: x(fs[5]) }, { label: _s('t247'), value: x(fs[6]) }, ...(p.o !== undefined ? [{ label: _s('t248'), value: num(p.o, 3), title: _s('t249') }] : [])], result: { label: 'DPS', value: num(d) }, val: d,
          body: <><h5 dangerouslySetInnerHTML={_h('t250')} /><Bars rows={g.map(([l, v]) => ({ label: l, v: (v - 1) * 100 }))} fmt={v => sgn(v) + PC} /></> };
      }} />
    <h3 dangerouslySetInnerHTML={_h('t251')} /><p dangerouslySetInnerHTML={_h('t252')} />
    <Quiz q={[{ q: _s('t253'), o: [_s('t254'), _s('t255'), _s('t256')], a: 1, why: _s('t257') }]} />
  </> },
  { id: 'increased-more', g: _s('t132'), t: _s('t258'), s: _s('t259'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t260')} />
    <ul><li dangerouslySetInnerHTML={_h('t261')} /><li dangerouslySetInnerHTML={_h('t262')} /></ul>
    <Play id="increased-more" title={_s('t263')} params={[{ k: 'b', label: _s('t22'), min: 10, max: 1000, def: 100 }, { k: 'i1', label: _s('t264'), min: 0, max: 600, step: 5, def: 200, unit: '%' }, { k: 'n', label: _s('t265'), min: 0, max: 100, def: 30, unit: '%' }, { k: 'm', label: _s('t266'), min: 0, max: 100, def: 30, unit: '%' }]}
      calc={p => { const o = p.b * (1 + p.i1 / 100) * (1 + p.m / 100), a = p.b * (1 + (p.i1 + p.n) / 100) * (1 + p.m / 100), b = o * (1 + p.n / 100);
        return { chains: [{ title: _s('t267', sgn((a / o - 1) * 100)), links: [{ label: _L('base', 'base'), value: num(p.b) }, { label: _s('t28'), value: x(1 + (p.i1 + p.n) / 100), sub: `1 + ${num(p.i1)}${PC} + ${num(p.n)}${PC}` }, { label: _T('more'), value: x(1 + p.m / 100) }], result: { label: _s('t268'), value: num(a) } }, { title: _s('t269', sgn((b / o - 1) * 100)), links: [{ label: _L('base', 'base'), value: num(p.b) }, { label: _s('t28'), value: x(1 + p.i1 / 100) }, { label: _T('more'), value: x(1 + p.m / 100) }, { label: _L('nouveau', 'new'), value: x(1 + p.n / 100) }], result: { label: _s('t268'), value: num(b) } }],
          chart: { x: 'i1', series: [{ name: _s('t270'), color: 'var(--s1)', f: v => ((1 + (v + p.n) / 100) / (1 + v / 100) - 1) * 100 }, { name: _s('t271'), color: 'var(--s2)', f: () => p.n }], xLabel: _s('t272'), yLabel: _s('t273'), fy: v => pct(v), yMin: 0 } }; }} />
    <h3 dangerouslySetInnerHTML={_h('t274')} />
    <p dangerouslySetInnerHTML={_h('t275')} />
    <h3 dangerouslySetInnerHTML={_h('t276')} />
    <p dangerouslySetInnerHTML={_h('t277')} />
    <pre class="formula" dangerouslySetInnerHTML={_h('t278')} />
    <p dangerouslySetInnerHTML={_h('t279')} />
    <h3 dangerouslySetInnerHTML={_h('t280')} /><p dangerouslySetInnerHTML={_h('t281')} />
    <Quiz q={[{ q: _s('t282'), o: ['+45' + PC, '+50' + PC, '+25' + PC], a: 1, why: '1,20 × 1,25 = 1,50.' }, { q: _s('t283'), o: [_s('t284'), _s('t285')], a: 1, why: _s('t286') }]} />
  </> },
  { id: 'base', g: _s('t132'), t: _s('t287'), s: _s('t288'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t289')} />
    <pre class="formula" dangerouslySetInnerHTML={_h('t290')} />
    <ul><li dangerouslySetInnerHTML={_h('t291')} /><li dangerouslySetInnerHTML={_h('t292')} /><li dangerouslySetInnerHTML={_h('t293')} /></ul>
    <Play id="base" title={_s('t294')} params={[{ k: 'mn', label: _s('t295'), min: 1, max: 600, def: 90 }, { k: 'mx', label: _s('t296'), min: 1, max: 900, def: 160 }, { k: 'a', label: _s('t297'), min: 0, max: 200, def: 25 }, { k: 'g', label: _s('t298'), min: 20, max: 800, step: 5, def: 180, unit: '%' }]}
      calc={p => { const av = (p.mn + Math.max(p.mx, p.mn)) / 2; const r = (av + p.a) * p.g / 100; return { chain: [{ label: _s('t299'), value: num(av, 1) }, { label: _L('ajouts', 'added'), value: num(p.a), op: '+' }, { label: _L('gemme', 'gem'), value: x(p.g / 100) }], result: { label: _L('base', 'base'), value: num(r, 1) }, val: r, note: <H h={_h('t300', pct(10 / (av + p.a) * 100))} /> }; }} />
    <h3 dangerouslySetInnerHTML={_h('t301')} /><p dangerouslySetInnerHTML={_h('t302')} />
    <Play id="lucky" title={_s('t303')} params={[{ k: 'a', label: _s('t304'), min: 0, max: 500, def: 20 }, { k: 'b', label: _s('t305'), min: 1, max: 1000, def: 400 }]} calc={p => { const b = Math.max(p.a, p.b), n = (p.a + b) / 2, l = (p.a + 2 * b) / 3; return { body: <Bars rows={[{ label: _s('t306'), v: n }, { label: _s('t307'), v: l, color: 'var(--light)' }]} fmt={v => num(v, 1)} />, note: <H h={_h('t308', sgn((l / n - 1) * 100))} /> }; }} />
  </> },
  { id: 'conversion', g: _s('t132'), t: _s('t309'), s: _s('t310'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t311')} />
    <ol><li dangerouslySetInnerHTML={_h('t312')} /><li dangerouslySetInnerHTML={_h('t313')} /><li dangerouslySetInnerHTML={_h('t314')} /></ol>
    <p dangerouslySetInnerHTML={_h('t315')} />
    <ConvPlay />
    <h3 dangerouslySetInnerHTML={_h('t316')} />
    <ul><li dangerouslySetInnerHTML={_h('t317')} /><li dangerouslySetInnerHTML={_h('t318')} /><li dangerouslySetInnerHTML={_h('t319')} /></ul>
    <h3 dangerouslySetInnerHTML={_h('t280')} /><p dangerouslySetInnerHTML={_h('t320')} />
    <Quiz q={[{ q: _s('t321'), o: [_s('t322'), _s('t323'), _s('t324')], a: 1, why: _s('t325') }]} />
  </> },
  { id: 'speed', g: _s('t132'), t: _s('t326'), s: _s('t327'), body: () => <>
    <pre class="formula" dangerouslySetInnerHTML={_h('t328')} />
    <ul><li dangerouslySetInnerHTML={_h('t329')} /><li dangerouslySetInnerHTML={_h('t330')} /></ul>
    <Play id="speed" title={_s('t331')} params={[{ k: 't', label: _s('t332'), min: 0.2, max: 2.5, step: 0.01, def: 0.8, unit: 's' }, { k: 'i', label: _s('t333'), min: -50, max: 300, step: 1, def: 60, unit: '%' }, { k: 'm', label: _s('t334'), min: -50, max: 100, def: 0, unit: '%' }, { k: 'cd', label: _s('t335'), min: 0, max: 10, step: 0.1, def: 0, unit: 's' }]}
      calc={p => { const md = F.round((1 + p.i / 100) * (1 + p.m / 100), 2); const v = 1 / p.t * md, cap = 1 / K.tick; const real = Math.min(v, cap, p.cd > 0 ? 1 / p.cd : Infinity); return { chain: [{ label: _s('t336'), value: x(1 / p.t), sub: `1 / ${num(p.t, 2)} s` }, { label: _L('modificateur', 'modifier'), value: x(md) }], result: { label: _s('t247'), value: f3(real) }, val: real, note: real < v ? (p.cd > 0 && 1 / p.cd <= cap ? _s('t337') : _s('t338', num(cap, 1))) : <H h={_h('t339', num(1 / real, 3))} />, chart: { x: 'i', series: [{ name: _L('coups', 'hits'), color: 'var(--accent)', f: z => Math.min(1 / p.t * F.round((1 + z / 100) * (1 + p.m / 100), 2), cap, p.cd > 0 ? 1 / p.cd : Infinity) }], xLabel: _s('t340'), yLabel: _s('t341'), fy: v => num(v, 2) } }; }} />
    <h3 dangerouslySetInnerHTML={_h('t342')} /><ul><li dangerouslySetInnerHTML={_h('t343')} /><li dangerouslySetInnerHTML={_h('t344')} /><li dangerouslySetInnerHTML={_h('t345')} /></ul>
  </> },
  { id: 'crit', g: _s('t132'), t: _s('t346'), s: _s('t347'), body: () => <>
    <pre class="formula">{_s('t348')}</pre>
    <p dangerouslySetInnerHTML={_h('t349')} />
    <Play id="crit" title={_s('t350')} params={[{ k: 'b', label: _s('t351'), min: 0, max: 20, step: 0.1, def: 7, unit: '%' }, { k: 'i', label: _s('t352'), min: 0, max: 1000, step: 10, def: 200, unit: '%' }, { k: 'cb', label: _s('t236'), min: 0, max: 700, step: 5, def: 180, unit: '%' }, { k: 'h', label: _s('t353'), min: 5, max: 100, def: 100, unit: '%' }]}
      calc={p => { const c0 = Math.min(F.round(p.b * (1 + p.i / 100), 2), 100), c = c0 * p.h / 100, e = 1 + c / 100 * p.cb / 100; const e1 = 1 + Math.min(p.b * (1 + (p.i + 50) / 100), 100) * p.h / 1e4 * p.cb / 100, e2 = 1 + c / 100 * (p.cb + 25) / 100;
        return { chain: [{ label: _L('base', 'base'), value: pct(p.b) }, { label: _s('t28'), value: x(1 + p.i / 100) }, { label: _L('toucher', 'to hit'), value: x(p.h / 100) }], result: { label: _s('t354'), value: pct(c, 2) }, val: c, body: <><Bars rows={[{ label: _s('t355'), v: e }]} fmt={v => '× ' + f3(v)} max={Math.max(e, 4)} /><h5 dangerouslySetInnerHTML={_h('t356')} /><Bars rows={[{ label: _s('t357'), v: (e1 / e - 1) * 100 }, { label: _s('t358'), v: (e2 / e - 1) * 100 }]} fmt={v => sgn(v, 2) + PC} /></>,
          chart: { x: 'i', series: [{ name: _L('effet', 'effect'), color: 'var(--accent)', f: v => 1 + Math.min(p.b * (1 + v / 100), 100) * p.h / 1e4 * p.cb / 100 }], xLabel: _s('t359'), yLabel: _s('t360'), yMin: 1, fy: v => '×' + num(v, 2) } }; }} />
    <h3 dangerouslySetInnerHTML={_h('t361')} /><p dangerouslySetInnerHTML={_h('t362')} />
    <p dangerouslySetInnerHTML={_h('t363')} />
    <Quiz q={[{ q: _s('t364'), o: ['×1,40', '×1,60', '×2,50'], a: 1, why: '1 + 0,40 × 1,50 = 1,60.' }]} />
  </> },
  { id: 'accuracy', g: _s('t132'), t: _s('t365'), s: _s('t366'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t367')} />
    <pre class="formula">{_s('t368')}</pre>
    <p dangerouslySetInnerHTML={_h('t369')} />
    <Play id="accuracy" title={_s('t370')} presets={[{ label: _s('t371'), v: { e: bossEva } }, { label: _s('t372'), v: { e: M.monsterEvasionTable[81] } }]} params={[{ k: 'a', label: _s('t365'), min: 100, max: 8000, step: 20, def: 1500 }, { k: 'd', label: _s('t373'), min: 1, max: 12, step: 0.5, def: 2, unit: 'm' }, { k: 'e', label: _s('t374'), min: 0, max: 4000, step: 10, def: bossEva }]}
      calc={p => { const fa = F.accuracyFactor(p.d), a = Math.floor(p.a * fa), h = F.hitChance(p.e, a); return { chain: [{ label: _s('t375'), value: num(p.a) }, { label: `${_L('à', 'at')} ${num(p.d, 1)} m`, value: x(fa) }], result: { label: _s('t376'), value: num(a) }, val: h, note: <H h={_h('t377', pct(h))} />, chart: { x: 'a', series: [2, 4, 6].map((d, i) => ({ name: `${_L('à', 'at')} ${d} m`, color: `var(--s${i + 1})`, f: (v: number) => F.hitChance(p.e, Math.floor(v * F.accuracyFactor(d))) })), xLabel: _s('t375'), yLabel: _s('t378'), yMax: 100, fy: v => pct(v, 0) } }; }} />
    <p dangerouslySetInnerHTML={_h('t379', K.accPerLevel, K.accPerDex)} />
  </> },
  { id: 'resist-enemy', g: _s('t132'), t: _s('t380'), s: _s('t381'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t382')} />
    <ul><li dangerouslySetInnerHTML={_h('t383')} /><li dangerouslySetInnerHTML={_h('t384')} /></ul>
    <p dangerouslySetInnerHTML={_h('t385')} />
    <Play id="resist-enemy" title={_s('t386')} presets={[{ label: _s('t387'), v: { r: 30 } }, { label: _s('t371'), v: { r: 50 } }]} params={[{ k: 'r', label: _s('t388'), min: -50, max: 75, def: 50, unit: '%' }, { k: 'd', label: _s('t389'), min: 0, max: 100, def: 15, unit: '%' }, { k: 'p', label: _s('t390'), min: 0, max: 100, def: 20, unit: '%' }]}
      calc={p => { const r = Math.max(p.r - p.d, -200), e = F.penResist(r, p.p); return { chain: [{ label: _s('t246'), value: pct(p.r) }, { label: _s('t391'), value: pct(p.d), op: '−' }, { label: _s('t392'), value: pct(r > 0 ? r - e : 0), op: '−', sub: r > 0 && p.p > r ? _s('t393', num(p.p - r)) : undefined }], result: { label: _s('t394'), value: pct(e) }, note: <H h={_h('t395', x(1 - e / 100), sgn(((1 - e / 100) / (1 - p.r / 100) - 1) * 100))} />, chart: { x: 'p', series: [{ name: _L('multiplicateur', 'multiplier'), color: 'var(--accent)', f: v => 1 - F.penResist(r, v) / 100 }], xLabel: _s('t396'), yLabel: _s('t397'), fy: v => '×' + num(v, 2) } }; }} />
    <h3 dangerouslySetInnerHTML={_h('t398')} /><ul><li dangerouslySetInnerHTML={_h('t399')} /><li dangerouslySetInnerHTML={_h('t400')} /><li dangerouslySetInnerHTML={_h('t401')} /></ul>
    <Quiz q={[{ q: _s('t402'), o: ['−10' + PC, '0' + PC, '30' + PC], a: 1, why: _s('t403') }]} />
  </> },
  { id: 'enemy-armour', g: _s('t132'), t: _s('t404'), s: _s('t405'), body: () => <>
    <pre class="formula" dangerouslySetInnerHTML={_h('t406')} />
    <p dangerouslySetInnerHTML={_h('t407')} />
    <Play id="enemy-armour" title={_s('t408')} presets={[{ label: _s('t371'), v: { a: bossArm } }]} params={[{ k: 'h', label: _s('t409'), min: 50, max: 20000, step: 50, def: 1500 }, { k: 'a', label: _s('t410'), min: 0, max: 15000, step: 50, def: bossArm }, { k: 'b', label: _s('t411'), min: 0, max: 1, def: 0, type: 'check' }]}
      calc={p => { const arm = p.b ? 0 : p.a, dr = Math.min(F.armourDR(arm, p.h), 75), tk = p.b ? 1.25 : 1; return { chain: [{ label: _L('coup', 'hit'), value: num(p.h) }, { label: _T('armour'), value: x(1 - dr / 100), sub: '−' + pct(dr) }, { label: _s('t412'), value: x(tk) }], result: { label: _s('t413'), value: num(p.h * (1 - dr / 100) * tk) }, chart: { x: 'h', xMin: 50, xMax: 20000, series: [{ name: _s('t391'), color: 'var(--phys)', f: v => Math.min(F.armourDR(arm, v), 75) }], xLabel: _s('t414'), yLabel: _s('t391'), yMax: 100, fy: v => pct(v, 0) } }; }} />
    <p dangerouslySetInnerHTML={_h('t415')} />
  </> },
  { id: 'taken', g: _s('t132'), t: _s('t416'), s: _s('t417'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t418')} />
    <pre class="formula" dangerouslySetInnerHTML={_h('t419')} />
    <Play id="taken" title={_s('t420')} params={[{ k: 'r', label: _s('t149'), min: -50, max: 75, def: 20, unit: '%' }, { k: 's', label: _s('t168'), min: 0, max: 100, def: 20, unit: '%' }, { k: 'o', label: _s('t421'), min: 0, max: 100, def: 0, unit: '%' }]} calc={p => ({ chain: [{ label: _s('t246'), value: x(1 - p.r / 100) }, { label: _s('t422'), value: x(1 + (p.s + p.o) / 100), sub: `${num(p.s)}${PC} + ${num(p.o)}${PC}` }], result: { label: _s('t153'), value: f3((1 - p.r / 100) * (1 + (p.s + p.o) / 100)) }, val: (1 - p.r / 100) * (1 + (p.s + p.o) / 100), note: <H h={_h('t423', K.shockMagnitude)} /> })} />
    <p dangerouslySetInnerHTML={_h('t424')} />
  </> },
  { id: 'dot', g: _s('t132'), t: _s('t425'), s: _s('t426'), body: () => <>
    <table class="data"><thead><tr><th /><th dangerouslySetInnerHTML={_h('t427')} /><th dangerouslySetInnerHTML={_h('t428')} /><th dangerouslySetInnerHTML={_h('t429')} /><th dangerouslySetInnerHTML={_h('t430')} /></tr></thead><tbody>
      <tr><td dangerouslySetInnerHTML={_h('t158')} /><td dangerouslySetInnerHTML={_h('t431')} /><td dangerouslySetInnerHTML={_h('t432')} /><td>8 s</td><td dangerouslySetInnerHTML={_h('t433')} /></tr>
      <tr><td dangerouslySetInnerHTML={_h('t160')} /><td dangerouslySetInnerHTML={_h('t434')} /><td dangerouslySetInnerHTML={_h('t435')} /><td>4 s</td><td dangerouslySetInnerHTML={_h('t433')} /></tr>
      <tr><td dangerouslySetInnerHTML={_h('t162')} /><td dangerouslySetInnerHTML={_h('t436')} /><td dangerouslySetInnerHTML={_h('t437')} /><td>5 s</td><td dangerouslySetInnerHTML={_h('t438')} /></tr></tbody></table>
    <p dangerouslySetInnerHTML={_h('t439')} />
    <ul><li dangerouslySetInnerHTML={_h('t440')} /><li dangerouslySetInnerHTML={_h('t441')} /><li dangerouslySetInnerHTML={_h('t442')} /><li dangerouslySetInnerHTML={_h('t443')} /></ul>
    <pre class="formula" dangerouslySetInnerHTML={_h('t444')} />
    <Play id="dot" title={_s('t445')} params={[{ k: 'k', label: _s('t446'), min: 0, max: 2, def: 0, type: 'seg', options: [[0, _s('t158')], [1, 'Poison'], [2, _s('t162')]] }, { k: 'mn', label: _s('t447'), min: 0, max: 20000, step: 100, def: 1500 }, { k: 'mx', label: _s('t448'), min: 0, max: 20000, step: 100, def: 3000 }, { k: 'c', label: _s('t139'), min: 0, max: 100, def: 15, unit: '%' }, { k: 'cm', label: _s('t449'), min: 0, max: 600, step: 10, def: 150, unit: '%' }, { k: 'ch', label: _s('t450'), min: 0, max: 100, def: 100, unit: '%' }, { k: 'mg', label: _s('t451'), min: 0, max: 400, step: 5, def: 60, unit: '%' }, { k: 'sp', label: _s('t147'), min: 0.2, max: 8, step: 0.1, def: 1.5 }, { k: 'n', label: _s('t452'), min: 1, max: 20, def: 1 }, { k: 'r', label: _s('t388'), min: -50, max: 75, def: 0, unit: '%' }, { k: 'du', label: _s('t453'), min: 0, max: 200, step: 5, def: 0, unit: '%' }, { k: 'rt', label: _s('t454'), min: 0, max: 100, def: 0, unit: '%' }]}
      calc={p => { const rate = 1 + p.rt / 100, base = [K.bleedPct, K.poisonPct, K.ignitePct][p.k], dur = [8, 4, 5][p.k] * (1 + p.du / 100) / rate; const a = F.damagingAilment({ src: { min: p.mn, max: Math.max(p.mn, p.mx) }, critMult: 1 + p.cm / 100, crit: p.c, hc: 100, speed: p.sp, chanceHit: p.ch, chanceCrit: p.ch, pct: base * (1 + p.mg / 100), duration: dur, rateMod: rate, stacksMax: p.n, eff: 1 - p.r / 100 });
        return { chain: [{ label: _s('t455'), value: num(a.source), sub: _s('t456', num(a.roll * 100)) }, { label: _L('taux', 'rate'), value: x(base) }, { label: _T('mag'), value: x(1 + p.mg / 100) }, ...(p.rt ? [{ label: _s('t457'), value: x(rate) }] : []), { label: _L('actives', 'active'), value: x(a.active) }, { label: _L('cible', 'target'), value: x(1 - p.r / 100) }], result: { label: 'DPS', value: num(a.dps) }, val: a.dps, note: <H h={_h('t458', num(a.stacks, 1), a.stacks >= 2 ? 's' : '', p.n, p.n > 1 ? 's' : '', a.pot > 1 ? _s('t459') : _s('t460'))} /> }; }} />
    <h3 dangerouslySetInnerHTML={_h('t461')} />
    <p dangerouslySetInnerHTML={_h('t462')} />
    <Play id="ignite" title={_s('t164')} params={[{ k: 'd', label: _s('t463'), min: 0, max: 60000, step: 250, def: 6000 }, { k: 't', label: _s('t464'), min: 1000, max: 150000, step: 1000, def: bossTh }, { k: 'i', label: _s('t465'), min: 0, max: 300, step: 5, def: 50, unit: '%' }, { k: 's', label: _s('t147'), min: 0.2, max: 8, step: 0.1, def: 2 }, { k: 'c', label: _s('t139'), min: 0, max: 100, def: 0, unit: '%', opt: true }, { k: 'cm', label: _s('t449'), min: 0, max: 600, step: 10, def: 0, unit: '%', opt: true }, { k: 'fl', label: _s('t466'), min: 0, max: 100, def: 0, unit: '%', opt: true }]} calc={p => { const ce = 1 + (p.c || 0) / 100 * (p.cm || 0) / 100, r = F.flammability({ fire: p.d, critMult: 1 + (p.cm || 0) / 100, crit: p.c || 0, threshold: p.t, flat: p.fl || 0, inc: p.i, hitRate: p.s }); return { chain: [{ label: _s('t467'), value: pct(p.d / p.t * 100) }, { label: 'conversion', value: '20' + PC }, ...(p.fl ? [{ label: _s('t468'), value: pct(p.fl), op: '+' }] : []), { label: _s('t28'), value: x(1 + p.i / 100) }, ...(p.c ? [{ label: _T('crits'), value: x(ce) }] : []), { label: _s('t469'), value: num(Math.max(p.s * 8, 1), 1) }], result: { label: _s('t470'), value: pct(r.onHit) }, val: r.onHit }; }} />
    <h3 dangerouslySetInnerHTML={_h('t471')} /><p dangerouslySetInnerHTML={_h('t472')} />
    <Quiz q={[{ q: _s('t473'), o: [_s('t474'), _s('t475')], a: 1, why: _s('t476') }]} />
  </> },
  { id: 'nondmg', g: _s('t132'), t: _s('t477'), s: _s('t478'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t479')} />
    <table class="data"><thead><tr><th dangerouslySetInnerHTML={_h('t480')} /><th dangerouslySetInnerHTML={_h('t481')} /><th dangerouslySetInnerHTML={_h('t482')} /></tr></thead><tbody><tr><td dangerouslySetInnerHTML={_h('t168')} /><td dangerouslySetInnerHTML={_h('t483')} /><td dangerouslySetInnerHTML={_h('t484')} /></tr><tr><td dangerouslySetInnerHTML={_h('t485')} /><td dangerouslySetInnerHTML={_h('t486')} /><td dangerouslySetInnerHTML={_h('t487')} /></tr><tr><td dangerouslySetInnerHTML={_h('t488')} /><td dangerouslySetInnerHTML={_h('t489')} /><td dangerouslySetInnerHTML={_h('t490')} /></tr><tr><td dangerouslySetInnerHTML={_h('t491')} /><td dangerouslySetInnerHTML={_h('t492')} /><td dangerouslySetInnerHTML={_h('t493')} /></tr><tr><td dangerouslySetInnerHTML={_h('t494')} /><td dangerouslySetInnerHTML={_h('t495')} /><td dangerouslySetInnerHTML={_h('t496')} /></tr></tbody></table>
    <Play id="nondmg" title={_s('t497')} params={[{ k: 'd', label: _s('t498'), min: 0, max: 200000, step: 500, def: 20000 }, { k: 't', label: _s('t499'), min: 1000, max: 200000, step: 1000, def: bossTh }, { k: 'i', label: _s('t500'), min: 0, max: 300, step: 5, def: 40, unit: '%' }, { k: 'fl', label: _s('t466'), min: 0, max: 100, def: 0, unit: '%', opt: true }]} calc={p => ({ chain: [{ label: _s('t467'), value: pct(p.d / p.t * 100) }, { label: _s('t501'), value: '25' + PC }, ...(p.fl ? [{ label: _s('t468'), value: pct(p.fl), op: '+' }] : []), { label: _s('t28'), value: x(1 + p.i / 100) }], result: { label: _s('t502'), value: pct(Math.min((p.d / p.t * K.shockChanceMult + (p.fl || 0)) * (1 + p.i / 100), 100)) }, val: Math.min((p.d / p.t * K.shockChanceMult + (p.fl || 0)) * (1 + p.i / 100), 100), note: <H h={_h('t503', num(bossTh))} /> })} />
    <p dangerouslySetInnerHTML={_h('t504')} />
  </> },
  { id: 'total', g: _s('t132'), t: _s('t505'), s: _s('t506'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t507')} />
    <table class="data"><thead><tr><th dangerouslySetInnerHTML={_h('t508')} /><th dangerouslySetInnerHTML={_h('t509')} /></tr></thead><tbody><tr><td dangerouslySetInnerHTML={_h('t510')} /><td dangerouslySetInnerHTML={_h('t511')} /></tr><tr><td dangerouslySetInnerHTML={_h('t512')} /><td dangerouslySetInnerHTML={_h('t513')} /></tr><tr><td dangerouslySetInnerHTML={_h('t514')} /><td dangerouslySetInnerHTML={_h('t515')} /></tr><tr><td dangerouslySetInnerHTML={_h('t516')} /><td dangerouslySetInnerHTML={_h('t517')} /></tr><tr><td dangerouslySetInnerHTML={_h('t518')} /><td dangerouslySetInnerHTML={_h('t519')} /></tr><tr><td dangerouslySetInnerHTML={_h('t520')} /><td dangerouslySetInnerHTML={_h('t521')} /></tr></tbody></table>
    <h3 dangerouslySetInnerHTML={_h('t522')} /><ul><li dangerouslySetInnerHTML={_h('t523')} /><li dangerouslySetInnerHTML={_h('t524')} /><li dangerouslySetInnerHTML={_h('t525')} /></ul>
    <p dangerouslySetInnerHTML={_h('t526')} />
  </> },
];
void PobText; void Seg; void f2; void Ref;
