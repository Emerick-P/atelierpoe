import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { call, startEngine, useEngine } from './engine';
import { PRESETS } from './builds';
import { LEVERS, Lever } from './levers';
import { change, clearMods, decode, dmg, dmgName, encode, Lab, loadBuild, modLines, Out, perUse, saved, setSlider, setText, useLab } from './store';
import { Bars, Chain, COL, FR, go, Link, Loading, num, pct, PobText, Ref, Seg, sgn, Slider, Check } from './ui';
import { COLS, explain, frBreak, frNum, SECTIONS, SRC } from './explain';
import { T5, TYPES } from './formulas';

const TABS: [string, string][] = [['', _s('t761')], ['curseurs', _s('t762')], ['leviers', _s('t763')], ['objets', _s('t764')], ['calculs', _s('t765')], ['reglages', _s('t766')]];
const minHit = (o: Out) => { let b: [T5, number] = ['Physical', Infinity]; for (const t of TYPES) { const v = o[t + 'MaximumHitTaken']; if (typeof v === 'number' && v < b[1]) b = [t, v]; } return b; };

export function EngineStatus() { const e = useEngine(); if (e.status === 'ready' || e.status === 'off') return null;
  return <div class="engine" role="status">{e.status === 'error' ? <><b dangerouslySetInnerHTML={_h('t767')} /> <span>{e.error}</span> <button type="button" onClick={() => startEngine().catch(() => {})} dangerouslySetInnerHTML={_h('t768')} /></> : <><b>{e.step}…</b><progress value={e.progress} max={1} /><small dangerouslySetInnerHTML={_h('t769')} /></>}</div>; }

export function Picker({ onDone }: { onDone?: () => void }) {
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(''); const s = saved();
  const run = async (label: string, f: () => Promise<{ xml: string; name: string }>) => { setErr(''); setBusy(label); try { const b = await f(); await loadBuild(b.xml, b.name); onDone?.(); } catch (e: any) { setErr(e.message); } finally { setBusy(''); } };
  const file = async (f?: File) => { if (f) run('import', async () => ({ xml: await decode(await f.text()), name: f.name.replace(/\.\w+$/, '') })); };
  return <div class="picker"><section><h2 dangerouslySetInnerHTML={_h('t770')} /><p dangerouslySetInnerHTML={_h('t771')} />
    <textarea rows={5} spellcheck={false} aria-label={_s('t772')} placeholder={_s('t773')} value={code} onInput={e => setCode((e.target as HTMLTextAreaElement).value)} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); file(e.dataTransfer?.files[0]); }} />
    <div class="row"><button type="button" class="primary" disabled={!!busy} onClick={() => run('import', async () => ({ xml: await decode(code), name: _s('t774') }))}>{busy === 'import' ? _s('t775') : _s('t776')}</button><label class="filebtn">{_s('t777')}<input type="file" accept=".xml,.txt" onChange={e => file((e.target as HTMLInputElement).files?.[0])} /></label>{s && <button type="button" disabled={!!busy} onClick={() => run('saved', async () => s)}>{busy === 'saved' ? 'Ouverture…' : _s('t778', s.name)}</button>}</div>
    {err && <p class="error" role="alert">{err}</p>}</section>
    <section><h2 dangerouslySetInnerHTML={_h('t779')} /><p dangerouslySetInnerHTML={_h('t780')} />
      <div class="presets">{PRESETS.map(p => <button type="button" disabled={!!busy} onClick={() => run(p.id, async () => ({ xml: p.xml, name: p.t }))} dangerouslySetInnerHTML={_h('t781', busy === p.id ? _s('t782') : p.t, p.c, p.learn)} />)}</div></section></div>;
}

function Delta({ a, b, inv }: { a: number; b: number; inv?: boolean }) { if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-9) return <span class="delta zero">=</span>; const p = a ? (b / a - 1) * 100 : 0; const up = inv ? b < a : b > a; return <span class={'delta ' + (up ? 'up' : 'down')}>{a ? `${p > 0 ? '▲' : '▼'} ${num(Math.abs(p), 1)} %` : sgn(b - a)}</span>; }
const STATS: [string, (o: Out, l: Lab) => number, (v: number) => string, string?][] = [
  [_s('t171'), o => o.Life, v => num(v), 'pools'], [_s('t541'), o => o.EnergyShield, v => num(v), 'pools'], ['Mana', o => o.Mana, v => num(v), 'pools'], [_s('t177'), o => o.Armour, v => num(v), 'armour'], [_s('t179'), o => o.Evasion, v => num(v), 'evasion'], [_s('t651'), o => o.EvadeChance, v => pct(v, 0), 'evasion'], [_s('t181'), o => o.DeflectChance, v => pct(v, 0), 'deflection'], [_s('t183'), o => o.BlockChance, v => pct(v, 0), 'block'],
  [_s('t783'), o => o.FireResist, v => pct(v, 0), 'resist'], [_s('t784'), o => o.ColdResist, v => pct(v, 0), 'resist'], [_s('t785'), o => o.LightningResist, v => pct(v, 0), 'resist'], [_s('t786'), o => o.ChaosResist, v => pct(v, 0), 'resist'],
  [_s('t787'), o => o.PhysicalMaximumHitTaken, v => num(v), 'ehp'], [_s('t788'), o => o.FireMaximumHitTaken, v => num(v), 'ehp'], [_s('t789'), o => o.ColdMaximumHitTaken, v => num(v), 'ehp'], [_s('t790'), o => o.LightningMaximumHitTaken, v => num(v), 'ehp'], [_s('t791'), o => o.ChaosMaximumHitTaken, v => num(v), 'ehp']];
const h = (o: Out) => o.MainHand?.AverageHit ? o.MainHand : o;
const OFFS: [string, (o: Out, l: Lab) => number, (v: number) => string, string?][] = [[_s('t792'), o => h(o).AverageHit, v => num(v), 'dps'], [_s('t143'), o => h(o).HitChance, v => pct(v, 0), 'accuracy'], [_s('t147'), o => o.HitSpeed ?? o.Speed, v => num(v, 2), 'speed'], [_s('t139'), o => h(o).CritChance, v => pct(v, 1), 'crit'], [_s('t793'), o => h(o).CritMultiplier, v => '×' + num(v, 2), 'crit'], [_s('t155'), o => o.TotalDPS, v => num(v), 'dps'], [_s('t794'), o => o.BleedDPS || 0, v => num(v), 'dot'], [_s('t795'), o => o.PoisonDPS || 0, v => num(v), 'dot'], [_s('t796'), o => o.IgniteDPS || 0, v => num(v), 'dot'], [_s('t797'), o => o.TotalDot || 0, v => num(v), 'dot']];

export function Laboratoire({ tab }: { tab: string }) {
  const lab = useLab(); const eng = useEngine(); const [pick, setPick] = useState(false);
  useEffect(() => { startEngine().catch(() => {}); }, []);
  if (!lab || pick) return <article class="page"><h1 dangerouslySetInnerHTML={_h('t740')} /><p class="lead" dangerouslySetInnerHTML={_h('t798')} /><EngineStatus /><Picker onDone={() => setPick(false)} />{lab && <button type="button" onClick={() => setPick(false)} dangerouslySetInnerHTML={_h('t799', lab.name)} />}</article>;
  const avg = perUse(lab), [mt, mv] = minHit(lab.cur), [, m0] = minHit(lab.base); const n = modLines(lab).length; void eng;
  return <div class="lab"><header class="labhead"><div><h1>{lab.name}</h1><p dangerouslySetInnerHTML={_h('t800', lab.summary.class, lab.summary.ascend !== 'None' ? `, ${lab.summary.ascend}` : '', lab.summary.level)} /></div>
    <SkillPick lab={lab} />
    <div class="big"><span>{dmgName(lab)}</span><b>{num(dmg(lab.cur, avg), dmg(lab.cur, avg) < 10 ? 2 : 0)}</b>{n > 0 && <Delta a={dmg(lab.base, avg)} b={dmg(lab.cur, avg)} />}</div>
    <div class="big"><span dangerouslySetInnerHTML={_h('t561')} /><b>{num(lab.cur.TotalEHP)}</b>{n > 0 && <Delta a={lab.base.TotalEHP} b={lab.cur.TotalEHP} />}</div>
    <div class="big"><span dangerouslySetInnerHTML={_h('t801', FR[mt].toLowerCase())} /><b>{num(mv)}</b>{n > 0 && <Delta a={m0} b={mv} />}</div>
    <div class="acts"><button type="button" onClick={() => setPick(true)} dangerouslySetInnerHTML={_h('t802')} /><Export /></div></header>
    {n > 0 && tab !== 'curseurs' && <p class="trial">{_s('t803')}{n} {_s('t804')}{n > 1 ? 's' : ''} {_s('t805')}<button type="button" class="linkish" onClick={clearMods} dangerouslySetInnerHTML={_h('t806')} /></p>}
    {lab.error && <p class="error" role="alert">{lab.error}</p>}
    <nav class="tabs" aria-label={_s('t740')}>{TABS.map(([k, l]) => <a href={'#/labo' + (k ? '/' + k : '')} class={k === tab ? 'on' : ''} aria-current={k === tab ? 'page' : undefined}>{l}</a>)}</nav>
    <div class={'labbody' + (lab.busy ? ' busy' : '')}>{tab === 'curseurs' ? <Curseurs lab={lab} /> : tab === 'leviers' ? <Leviers key={lab.rev} lab={lab} /> : tab === 'objets' ? <Objets lab={lab} /> : tab === 'calculs' ? <Calculs lab={lab} /> : tab === 'reglages' ? <Reglages lab={lab} /> : <Apercu lab={lab} />}</div></div>;
}
/** toutes les compétences du build, groupe par groupe */
const allSkills = (S: any) => S.groups.flatMap((g: any) => g.actives.map((a: any, i: number) => ({ key: g.index + '|' + (i + 1), group: g.index, active: i + 1, name: a.name, off: g.enabled === false, sup: g.gems.filter((x: any) => x.support && x.enabled).length })));
/** ce que PoB additionne pour obtenir le DPS affiché en haut (fin de CalcOffence.lua) */
function Compose({ lab }: { lab: Lab }) {
  const o = lab.cur as any, avg = perUse(lab), tot = avg ? o.CombinedAvg : o.CombinedDPS; if (!tot) return null;
  const P: [string, number, string][] = (avg
    ? [['coup', o.AverageDamage, 'dps'], ['saignement', o.BleedDamage, 'dot'], ['poison', o.PoisonDamage, 'dot'], ['embrasement', o.IgniteDamage, 'dot'], ['empalement', o.ImpaleDPS, 'dps']]
    : [['coups', o.TotalDPS, 'dps'], ['saignement', o.TotalBleedDPS ?? o.BleedDPS, 'dot'], ['poison', o.TotalPoisonDPS ?? o.PoisonDPS, 'dot'], ['embrasement', o.TotalIgniteDPS ?? o.IgniteDPS, 'dot'], [_s('t807'), o.TotalDot, 'dot'], [_s('t808'), o.CausticGroundDPS, 'dot'], [_s('t809'), o.BurningGroundDPS, 'dot'], [_s('t810'), o.DecayDPS, 'dot'], ['empalement', o.ImpaleDPS, 'dps'], [_s('t811'), o.CullingDPS, 'total'], [_s('t812'), o.ReservationDPS, 'total']]) as any;
  const L = P.filter(x => x[1] > 0.5); const rest = tot - L.reduce((a, x) => a + x[1], 0); if (Math.abs(rest) > Math.max(1, tot * 1e-4)) L.push([_s('t248'), rest, 'total']);
  if (L.length < 2) return null;
  return <div class="compose"><h3 dangerouslySetInnerHTML={_h('t813', avg ? _s('t814') : _s('t815'))} /><p>{L.map(([l, v, g], i) => <>{i > 0 && ' + '}<b>{num(v)}</b> <a href={'#/guide/' + g}>{l}</a></>)} = <b class="tot">{num(tot)}</b></p></div>;
}
function SkillPick({ lab }: { lab: Lab }) {
  const S = lab.summary, L = allSkills(S), g = S.groups[S.mainGroup - 1], act = g?.actives[(g.main || 1) - 1];
  return <div class="pick"><label><span dangerouslySetInnerHTML={_h('t816')} /><select disabled={lab.busy} value={S.mainGroup + '|' + (g?.main || 1)} onChange={e => { const [a, b] = (e.target as HTMLSelectElement).value.split('|').map(Number); change({ group: a, active: b }); }}>{L.map((x: any) => <option value={x.key}>{x.name}{x.sup ? _s('t817', x.sup, x.sup > 1 ? 's' : '') : ''}{x.off ? _s('t818') : ''}</option>)}</select></label>
    {act?.sets.length > 1 && <label><span dangerouslySetInnerHTML={_h('t819')} /><select disabled={lab.busy} value={act.set} onChange={e => change({ statSet: +(e.target as HTMLSelectElement).value })}>{act.sets.map((a: string, i: number) => <option value={i + 1}>{a}</option>)}</select></label>}
    {act?.parts.length > 1 && <label><span dangerouslySetInnerHTML={_h('t820')} /><select disabled={lab.busy} value={act.part} onChange={e => change({ part: +(e.target as HTMLSelectElement).value })}>{act.parts.map((a: string, i: number) => <option value={i + 1}>{a}</option>)}</select></label>}</div>;
}
function SkillTable({ lab }: { lab: Lab }) {
  const [l, err] = useCall<any[]>('skillsDps', [lab.rev]); const S = lab.summary, cur = S.mainGroup + '|' + (S.groups[S.mainGroup - 1]?.main || 1); if (err) return null;
  const rows = (l || []).map(x => ({ ...x, v: dmg(x.out, x.average) })).sort((a, b) => b.v - a.v), hit = rows.filter(x => x.v > 0), mx = Math.max(...hit.map(x => x.v), 1), zero = rows.length - hit.length;
  return <section class="skills"><h2 dangerouslySetInnerHTML={_h('t821')} /><p class="sub" dangerouslySetInnerHTML={_h('t822')} />{!l ? <Loading><H h={_h('t823')} /></Loading> : !hit.length ? <p class="note" dangerouslySetInnerHTML={_h('t824')} /> : <div class="bars">{hit.map(x => { const k = x.group + '|' + x.active; return <button type="button" class={'skill' + (k === cur ? ' on' : '')} aria-pressed={k === cur} onClick={() => k !== cur && change({ group: x.group, active: x.active })}><span>{x.name}{k === cur && <em dangerouslySetInnerHTML={_h('t825')} />}</span><i><i style={`width:${x.v / mx * 100}%`} /></i><b>{num(x.v, x.v < 10 ? 2 : 0)}{x.average && <small dangerouslySetInnerHTML={_h('t826')} />}{x.out.MinionCombinedDPS > 0 && <small dangerouslySetInnerHTML={_h('t827')} />}</b></button>; })}</div>}{zero > 0 && <p class="sub" dangerouslySetInnerHTML={_h('t828', zero, zero > 1 ? 's' : '')} />}</section>;
}
function Export() { const [s, set] = useState(''); return <button type="button" onClick={async () => { try { const { xml } = await call('export'); await navigator.clipboard.writeText(await encode(xml)); set(_s('t829')); } catch { set(_s('t830')); } setTimeout(() => set(''), 2500); }}>{s || _s('t831')}</button>; }

/* ---------------- vue d'ensemble ---------------- */
function useCall<T>(cmd: string, deps: any[], args: any = {}) { const [v, s] = useState<T | null>(null), [e, se] = useState(''); useEffect(() => { let on = true; se(''); call<T>(cmd, args).then(x => on && s(x)).catch(x => on && se(x.message)); return () => { on = false; }; }, deps); return [v, e] as const; }
function Apercu({ lab }: { lab: Lab }) {
  const [c] = useCall<any>('chain', [lab.rev, lab.cur]); if (!c) return <Loading><H h={_h('t832')} /></Loading>;
  const o = lab.cur;
  return <>{c.passes.map((p: any) => { const B = p.types.reduce((s: number, t: any) => s + (t.sumMin + t.sumMax) / 2, 0), I = p.types.reduce((s: number, t: any) => s + (t.sumMin + t.sumMax) / 2 * (1 + t.inc / 100), 0), MO = p.types.reduce((s: number, t: any) => s + (t.sumMin + t.sumMax) / 2 * (1 + t.inc / 100) * t.more, 0), S = p.types.reduce((s: number, t: any) => s + t.stored, 0), H = p.types.reduce((s: number, t: any) => s + t.hit, 0); const cr = p.averageHit / H, other = S / MO, inc = p.types.length ? (I / B - 1) * 100 : 0;
      if (!B) { const mi: any = o.Minion, md = mi?.CombinedDPS ?? o.MinionCombinedDPS ?? 0; if (md > 0) return <p class="note">{_s('t833')}<b dangerouslySetInnerHTML={_h('t834', num(md, md < 10 ? 2 : 0))} />{mi?.AverageHit ? <H h={_h('t835', num(mi.AverageHit), num(mi.Speed ?? 0, 2))} /> : null}{_s('t836')}<a href="#/labo/calculs" dangerouslySetInnerHTML={_h('t837')} /></p>;
        return o.TotalDot > 0 ? <p class="note" dangerouslySetInnerHTML={_h('t838', num(o.TotalDot))} /> : <p class="note" dangerouslySetInnerHTML={_h('t839')} />; }
      const L: Link[] = [{ label: _s('t840'), value: num(B), onClick: () => go('guide/base'), sub: _s('t841') }, { label: _s('t28'), value: num(I / B, 2), onClick: () => go('guide/increased-more'), sub: sgn(inc, 0) + ' %' }, { label: 'plus', value: num(MO / I, 2), onClick: () => go('guide/increased-more') }];
      if (Math.abs(other - 1) > 0.004) L.push({ label: _s('t248'), value: num(other, 2), title: _s('t842') });
      L.push({ label: 'critique', value: num(cr, 2), onClick: () => go('guide/crit'), sub: `${num(p.critChance, 1)} % à ×${num(p.critMult, 2)}` }, { label: 'cible', value: num(H / S, 2), onClick: () => go(p.types.some((t: any) => t.type !== 'Physical' && t.hit > H / 2) ? 'guide/resist-enemy' : 'guide/enemy-armour'), sub: _s('t843') }, { label: 'toucher', value: num(p.hitChance / 100, 2), onClick: () => go('guide/accuracy') }, { label: _s('t247'), value: num(p.speed, 2), onClick: () => go('guide/speed') });
      if (Math.abs(p.dpsMult - 1) > 1e-6) L.push({ label: 'multiplicateur', value: num(p.dpsMult, 2) });
      return <section><h2 dangerouslySetInnerHTML={_h('t844', lab.flags.name, c.passes.length > 1 ? `, ${p.label.toLowerCase()}` : '')} /><p class="sub" dangerouslySetInnerHTML={_h('t845')} /><Chain links={L} result={{ label: _s('t155'), value: num(p.dps) }} />
        <table class="data types"><thead><tr><th dangerouslySetInnerHTML={_h('t846')} /><th dangerouslySetInnerHTML={_h('t847')} /><th dangerouslySetInnerHTML={_h('t848')} /><th dangerouslySetInnerHTML={_h('t849')} /><th dangerouslySetInnerHTML={_h('t850')} /><th dangerouslySetInnerHTML={_h('t792')} /><th dangerouslySetInnerHTML={_h('t851')} /></tr></thead><tbody>{p.types.map((t: any) => <tr><td><i class="dot" style={`background:${COL[t.type as T5]}`} />{FR[t.type as T5]}</td><td>{num(t.sumMin)} à {num(t.sumMax)}</td><td>{sgn(t.inc, 0)} %</td><td>×{num(t.more, 2)}</td><td>×{num(t.eff, 2)}</td><td>{num(t.hit)}</td><td>{pct(t.hit / H * 100, 0)}</td></tr>)}</tbody></table></section>; })}
    <Compose lab={lab} />{allSkills(lab.summary).length > 1 && <SkillTable lab={lab} />}
    <div class="two"><section><h2 dangerouslySetInnerHTML={_h('t132')} /><StatTable rows={OFFS.filter(r => r[1](o, lab) || r[1](lab.base, lab))} lab={lab} /><Diag lab={lab} chain={c} /></section><section><h2 dangerouslySetInnerHTML={_h('t170')} /><StatTable rows={STATS} lab={lab} /></section></div></>;
}
function StatTable({ rows, lab }: { rows: typeof STATS; lab: Lab }) { return <table class="data stats"><tbody>{rows.map(([l, f, fmt, g]) => { const a = f(lab.base, lab), b = f(lab.cur, lab); if (b === undefined) return null; return <tr><td>{g ? <a href={'#/guide/' + g}>{l}</a> : l}</td><td>{fmt(b)}</td><td>{Math.abs((b ?? 0) - (a ?? 0)) > 1e-9 && <Delta a={a} b={b} />}</td></tr>; })}</tbody></table>; }
function Diag({ lab, chain }: { lab: Lab; chain: any }) {
  const o = lab.cur, p = chain.passes[0], d: { lvl: 0 | 1 | 2; t: any; g?: string }[] = [];
  const add = (lvl: 0 | 1 | 2, t: any, g?: string) => d.push({ lvl, t, g });
  if (p?.types.length) {
    if (p.hitChance < 95) add(2, <H h={_h('t852', pct(100 - p.hitChance, 0))} />, 'accuracy');
    const top = [...p.types].sort((a: any, b: any) => b.hit - a.hit)[0];
    for (const t of p.types) if (t.pen > 0 && t.res !== undefined && t.hit > top.hit * .1 && t.pen > Math.max(t.res, 0)) add(1, <H h={_h('t853', num(t.pen - Math.max(t.res, 0)), FR[t.type as T5].toLowerCase(), pct(t.res, 0))} />, 'resist-enemy');
    if (top.res !== undefined && top.eff < .65) add(2, <H h={_h('t854', pct((1 - top.eff) * 100, 0), FR[top.type as T5].toLowerCase())} />, 'resist-enemy');
    if (top.inc > 500) add(1, <H h={_h('t855', pct(top.inc, 0), pct(20 / (100 + top.inc) * 100))} />, 'increased-more');
    const c = p.critChance / 100, bo = p.critMult - 1; if (c < .2 && bo > 1.2) add(1, <H h={_h('t856', pct(bo * 100, 0), pct(c * 100))} />, 'crit');
  }
  for (const [t, n] of [['Fire', _s('t857')], ['Cold', _s('t858')], ['Lightning', _s('t859')]] as const) { if (o[t + 'ResistOverCap'] === 0 && o[t + 'Resist'] < 75) add(2, <H h={_h('t861', n, pct(o[t + 'Resist'], 0))} />, 'resist'); else if (o[t + 'ResistOverCap'] > 25) add(0, <H h={_h('t862', num(o[t + 'ResistOverCap']), n)} />, 'resist'); }
  if (o.ChaosResist < 30) add(1, <H h={_h('t863', pct(o.ChaosResist, 0))} />, 'resist');
  const [mt, mv] = minHit(o), vals = TYPES.map(t => o[t + 'MaximumHitTaken']).filter(Number.isFinite), mx = Math.max(...vals); if (mv < mx * .5) add(1, <H h={_h('t864', FR[mt].toLowerCase(), num(mv), num(mx))} />, 'ehp');
  if (o.ManaPerSecondCost > (o.ManaRegenRecovery || 0) + (o.ManaLeechRateTotal || 0) + (o.ManaOnHitRate || 0)) add(1, <H h={_h('t865', num(o.ManaPerSecondCost), num((o.ManaRegenRecovery || 0) + (o.ManaLeechRateTotal || 0) + (o.ManaOnHitRate || 0)))} />, 'speed');
  for (const [k, n] of [['Str', _s('t47')], ['Dex', _s('t48')], ['Int', _s('t49')]]) if (o['Req' + k] > o[k]) add(2, <H h={_h('t870', num(o['Req' + k] - o[k]), n)} />, 'attributes');
  return <><h2 dangerouslySetInnerHTML={_h('t871')} /><ul class="diag">{d.sort((a, b) => b.lvl - a.lvl).map(x => <li class={'l' + x.lvl}><b>{[_s('t872'), _s('t873'), _s('t874')][x.lvl]}</b><span>{x.t} {x.g && <Ref to={x.g}><H h={_h('t875')} /></Ref>}</span></li>)}{!d.length && <li class="l0" dangerouslySetInnerHTML={_h('t876')} />}</ul><p dangerouslySetInnerHTML={_h('t877')} /></>;
}

/* ---------------- curseurs ---------------- */
function Curseurs({ lab }: { lab: Lab }) {
  const [side, setSide] = useState<'off' | 'def'>('off'), [txt, setTxt] = useState(lab.text); const tm = useRef<any>(null); const cats = useMemo(() => [...new Set(LEVERS.filter(l => l.side === side || l.side === 'both').map(l => l.cat))], [side]);
  const typed = (v: string) => { setTxt(v); clearTimeout(tm.current); tm.current = setTimeout(async () => { const r = v.trim() ? await call<any[]>('checkMods', { mods: v }) : []; setText(v, r.filter(x => !x.ok).map(x => x.line)); }, 350); };
  const act = modLines(lab);
  return <div class="split"><section><div class="row"><Seg label={_s('t878')} value={side} options={[['off', _s('t132')], ['def', _s('t170')]]} onChange={setSide} /><button type="button" onClick={() => { clearMods(); setTxt(''); }} disabled={!act.length} dangerouslySetInnerHTML={_h('t879')} /></div>
    <p class="sub" dangerouslySetInnerHTML={_h('t880')} />
    {cats.map(c => <fieldset class="cat"><legend>{c}</legend><div class="sliders">{LEVERS.filter(l => l.cat === c).map(l => <Slider label={l.fr} value={lab.sliders[l.id] || 0} min={l.min} max={l.max} step={l.step} unit={l.unit} onInput={v => setSlider(l.id, v)} tone={lab.sliders[l.id] ? 'var(--accent)' : undefined} />)}</div></fieldset>)}
    <fieldset class="cat"><legend dangerouslySetInnerHTML={_h('t881')} /><p class="sub" dangerouslySetInnerHTML={_h('t882')} /><textarea rows={4} spellcheck={false} aria-label={_s('t881')} placeholder={_s('t883')} value={txt} onInput={e => typed((e.target as HTMLTextAreaElement).value)} />{lab.bad.length > 0 && <p class="error" dangerouslySetInnerHTML={_h('t884', lab.bad.join(' ; '))} />}</fieldset></section>
    <aside class="results"><h2 dangerouslySetInnerHTML={_h('t885')} /><table class="data stats"><thead><tr><th /><th dangerouslySetInnerHTML={_h('t886')} /><th dangerouslySetInnerHTML={_h('t887')} /><th /></tr></thead><tbody>{([[dmgName(lab), (o: Out) => dmg(o, perUse(lab)), (v: number) => num(v)], ['EHP', (o: Out) => o.TotalEHP, (v: number) => num(v)], ...OFFS, ...STATS] as typeof STATS).map(([l, f, fmt], i) => { const a = f(lab.base, lab), b = f(lab.cur, lab); const ch = Math.abs((b || 0) - (a || 0)) > 1e-9; if (b === undefined || (!a && !b)) return null; return <tr class={(ch ? 'ch' : 'same') + (i < 2 ? ' lead' : '')}><td>{l}</td><td>{fmt(a)}</td><td>{fmt(b)}</td><td>{ch && <Delta a={a} b={b} />}</td></tr>; })}</tbody></table>
      {act.length > 0 && <><h3 dangerouslySetInnerHTML={_h('t888')} /><ul class="mods">{act.map(a => <li>{a}</li>)}</ul></>}</aside></div>;
}

/* ---------------- leviers ---------------- */
function Leviers({ lab }: { lab: Lab }) {
  const avg = perUse(lab); const [res, setRes] = useState<Record<string, { d: number; e: number; m: number }>>({}), [sort, setSort] = useState<'d' | 'e' | 'm'>('d'), [done, setDone] = useState(false), [err, setErr] = useState('');
  useEffect(() => { let on = true; setRes({}); setDone(false); (async () => { try { const b = (await call('lever', { mods: '' })); for (const l of LEVERS) { if (!on) return; const r = await call('lever', { mods: l.mod(l.test) }); if (!on || r.bad) continue; const x = { d: (dmg(r, avg) / dmg(b, avg) - 1) * 100 || 0, e: (r.TotalEHP / b.TotalEHP - 1) * 100 || 0, m: (minHit(r)[1] / minHit(b)[1] - 1) * 100 || 0 }; setRes(o => ({ ...o, [l.id]: x })); } if (on) setDone(true); } catch (e: any) { if (on) setErr(e.message); } })(); return () => { on = false; }; }, [lab.rev, lab.cur]);
  const rows = LEVERS.filter(l => res[l.id]).map(l => ({ l, v: res[l.id] })).filter(r => Math.abs(r.v[sort]) > .005).sort((a, b) => b.v[sort] - a.v[sort]); const zero = LEVERS.filter(l => res[l.id] && Math.abs(res[l.id][sort]) <= .005 && (sort === 'd' ? l.side !== 'def' : l.side !== 'off'));
  const mx = Math.max(...rows.map(r => r.v[sort]), 1), n = Object.keys(res).length;
  return <section><div class="row"><h2 dangerouslySetInnerHTML={_h('t889')} /><Seg label={_s('t890')} value={sort} options={[['d', dmgName(lab)], ['e', 'EHP'], ['m', _s('t891')]]} onChange={setSort} /></div>
    <p class="sub" dangerouslySetInnerHTML={_h('t892')} />
    {!done && !err && <p class="loading" role="status">{_s('t893')}{n} {_s('t894')}{LEVERS.length}… <progress value={n} max={LEVERS.length} /></p>}{err && <p class="error">{err}</p>}
    <div class="levers">{rows.map(({ l, v }) => <div class={'lever ' + (v[sort] < 0 ? 'neg' : '')}><span><b>{testText(l)}</b><small>{l.cat}{l.guide && <>, <Ref to={l.guide}><H h={_h('u2')} /></Ref></>}</small></span><div><i style={`width:${Math.min(Math.abs(v[sort]) / mx, 1) * 100}%`} /></div><strong>{sgn(v[sort], 2)} %</strong><button type="button" class="mini" onClick={() => { setSlider(l.id, l.test); go('labo/curseurs'); }} dangerouslySetInnerHTML={_h('t896')} /></div>)}</div>
    {done && zero.length > 0 && <details><summary dangerouslySetInnerHTML={_h('t897', zero.length)} /><p>{zero.map(l => l.fr).join(', ')}.</p><p class="sub" dangerouslySetInnerHTML={_h('t898')} /></details>}</section>;
}
const testText = (l: Lever) => `${l.test > 0 ? '+' : ''}${num(l.test)}${l.unit ? '\u00a0' + l.unit : ''}  ${l.fr.replace(/ \(ajout\)/, '')}`;

/* ---------------- objets ---------------- */
const SLOT: Record<string, string> = { 'Weapon 1': _s('t899'), 'Weapon 2': _s('t900'), Helmet: _s('t901'), 'Body Armour': _s('t902'), Gloves: _s('t903'), Boots: _s('t904'), Amulet: _s('t905'), 'Ring 1': _s('t906'), 'Ring 2': _s('t907'), Belt: _s('t908') };
const pat = (l: string) => l.replace(/\([^)]*\)/g, '#').replace(/[\d.]+/g, '#');
/** indices (1…) des lignes de l'objet qui portent déjà cet affixe, hybrides compris */
function already(g: any, item: any): number[] {
  const nums = (l: string) => (l.match(/\d+(?:\.\d+)?/g) || []).map(Number), split = (t: any) => t.lines.flatMap((l: string) => l.split('\n')) as string[];
  const p = split(g.tiers[0]).map(pat), ex = item.explicit.map((m: any) => m.line as string);
  const fits = (l: string, k: number) => { if (pat(l) !== p[k]) return false; const all = g.tiers.flatMap((t: any) => nums(split(t)[k] || '')); return nums(l).every(x => x >= Math.min(...all) && x <= Math.max(...all)); };
  for (let i = 0; i + p.length <= ex.length; i++) if (p.every((_, k) => fits(ex[i + k], k))) return p.map((_, k) => i + k + 1);
  return [];
}
const fill = (line: string, t: number) => line.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (_, a, b) => { const d = Math.max((a.split('.')[1] || '').length, (b.split('.')[1] || '').length); return (+a + (+b - +a) * t).toFixed(d); });
export function Objets({ lab }: { lab: Lab }) {
  const items = lab.summary.items.filter((i: any) => i.item && SLOT[i.slot]); const [slot, setSlot] = useState(items[0]?.slot), [aff, setAff] = useState<any>(null), [tier, setTier] = useState(1), [roll, setRoll] = useState(50), [rep, setRep] = useState<number | null>(null), [res, setRes] = useState<Record<string, any>>({}), [own, setOwn] = useState<Record<number, any>>({}), [sort, setSort] = useState<'d' | 'e'>('d'), [q, setQ] = useState(''), [err, setErr] = useState(''), [raw, setRaw] = useState<string | null>(null), [cap, setCap] = useState(82);
  const it = items.find((i: any) => i.slot === slot)?.item, avg = perUse(lab);
  useEffect(() => { let on = true; setAff(null); setOwn({}); setRep(null); setErr(''); setRaw(null); if (!slot) return; (async () => { try { const a = await call('affixes', { slot }); if (!on) return; setAff(a); const b = (await call('levBase')).out; for (let i = 1; i <= a.item.explicit.length; i++) { const r = await call('tryItem', { slot, remove: [i] }); if (!on) return; setOwn(o => ({ ...o, [i]: { d: (1 - dmg(r, avg) / dmg(b, avg)) * 100 || 0, e: (1 - r.TotalEHP / b.TotalEHP) * 100 || 0 } })); } } catch (e: any) { if (on) setErr(e.message); } })(); return () => { on = false; }; }, [slot, lab.rev]);
  const pickT = (g: any) => { const l = g.tiers.filter((t: any) => t.level <= cap); return l[Math.min(tier, l.length) - 1]; };
  useEffect(() => { if (!aff) return; let on = true; setRes({}); const tm = setTimeout(async () => { try { const b = (await call('levBase')).out; for (const g of aff.groups) { if (!on) return; const t = pickT(g); if (!t) continue; const add = t.lines.flatMap((l: string) => l.split('\n')).map((l: string) => fill(l, roll / 100)); const dup = rep ? [] : already(g, aff.item); const rm = rep ? [rep] : dup; const r = await call('tryItem', { slot, add, remove: rm }); if (!on) return; setRes(o => ({ ...o, [g.key]: { d: (dmg(r, avg) / dmg(b, avg) - 1) * 100 || 0, e: (r.TotalEHP / b.TotalEHP - 1) * 100 || 0, add, rm, dup: dup.length > 0, bad: r.bad?.length > 0 } })); } } catch (e: any) { if (on) setErr(e.message); } }, 200); return () => { on = false; clearTimeout(tm); }; }, [aff, tier, roll, rep, cap]);
  if (!it) return <p class="note" dangerouslySetInnerHTML={_h('t909')} />;
  const rows = aff ? aff.groups.filter((g: any) => pickT(g) && g.key.toLowerCase().includes(q.toLowerCase())).map((g: any) => ({ g, t: pickT(g), r: res[g.key] })).sort((a: any, b: any) => (b.r?.[sort] ?? -1e9) - (a.r?.[sort] ?? -1e9)) : []; const nr = Object.keys(res).length;
  const mx = Math.max(...rows.map((r: any) => Math.abs(r.r?.[sort] || 0)), .5);
  return <div class="split items"><section class="itemcol"><div class="slots">{items.map((i: any) => <button type="button" class={i.slot === slot ? 'on' : ''} onClick={() => setSlot(i.slot)}>{SLOT[i.slot]}</button>)}</div>
      <div class={'item ' + String(it.rarity).toLowerCase()}><h3>{it.title || it.name}<small>{it.base}</small></h3>{it.weapon?.TotalDPS > 0 && <p dangerouslySetInnerHTML={_h('t910', num(it.weapon.TotalDPS, 1), num(it.weapon.AttackRate, 2), num(it.weapon.CritChance, 2))} />}{it.armour && <p>{[[_s('t101'), 'armure'], [_s('t103'), _s('t655')], ['EnergyShield', 'bouclier'], ['BlockChance', _s('t911')]].filter(([k]) => it.armour[k] > 0).map(([k, n]) => `${num(it.armour[k])} ${n}`).join(', ')}</p>}{it.implicit.length > 0 && <ul class="impl">{it.implicit.map((m: any) => <li>{m.line}</li>)}</ul>}
        <ul>{it.explicit.map((m: any, i: number) => <li><button type="button" class={rep === i + 1 ? 'on' : ''} aria-pressed={rep === i + 1} title={_s('t912')} onClick={() => setRep(rep === i + 1 ? null : i + 1)}>{m.line}</button><small>{own[i + 1] ? <H h={_h('t913', num(own[i + 1].d, 1), num(own[i + 1].e, 1))} /> : '…'}</small></li>)}</ul></div>
      <p class="sub" dangerouslySetInnerHTML={_h('t914')} />
      {raw === null ? <button type="button" onClick={() => setRaw(aff?.raw || '')} dangerouslySetInnerHTML={_h('t915')} /> : <div><textarea rows={9} spellcheck={false} aria-label={_s('t916')} value={raw} onInput={e => setRaw((e.target as HTMLTextAreaElement).value)} /><div class="row"><button type="button" class="primary" onClick={() => { change({ slot, raw }, 'equip'); }} dangerouslySetInnerHTML={_h('t917')} /><button type="button" onClick={() => setRaw(null)} dangerouslySetInnerHTML={_h('t918')} /></div><p class="sub" dangerouslySetInnerHTML={_h('t919')} /></div>}</section>
    <section><h2>{rep ? <H h={_h('t920', it.explicit[rep - 1]?.line)} /> : _s('t921')}</h2><div class="row wrap"><Seg label={_s('t922')} value={tier} options={[[1, 'T1'], [2, 'T2'], [3, 'T3'], [5, 'T5']]} onChange={setTier} /><Seg label={_s('t890')} value={sort} options={[['d', _s('t923')], ['e', 'EHP']]} onChange={setSort} /><input type="search" placeholder={_s('t924')} aria-label={_s('t925')} value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} /></div>
      <div class="sliders"><Slider label={_s('t926')} value={roll} min={0} max={100} step={5} unit="%" onInput={setRoll} /><Slider label={_s('t927')} value={cap} min={1} max={100} onInput={setCap} /></div>
      <p class="sub" dangerouslySetInnerHTML={_h('t928', it.base, !rep && _s('t929'))} />
      {err && <p class="error">{err}</p>}{aff && nr < rows.length && <p class="loading" dangerouslySetInnerHTML={_h('t930', nr, rows.length)} />}{!aff && !err && <Loading><H h={_h('t931')} /></Loading>}
      <div class="affixes">{rows.map(({ g, t, r }: any) => <div class="affix"><span><b>{(r?.add || t.lines.map((l: string) => fill(l, roll / 100))).join(' / ')}</b><small>{g.type === 'Prefix' ? _s('t932') : _s('t933')} « {t.affix} {_s('t934')}{t.level}, {g.tiers.length} {_s('t935')}{g.tiers.length > 1 ? 's' : ''}{_s('t936')}{t.lines.join(' / ')}{r?.dup ? <em dangerouslySetInnerHTML={_h('t937')} /> : null}</small></span><div class={r?.[sort] < 0 ? 'neg' : ''}><i style={`width:${Math.abs(r?.[sort] || 0) / mx * 100}%`} /></div><strong>{r ? r.bad ? _s('t938') : <H h={_h('t913', sgn(r.d, 1), sgn(r.e, 1))} /> : '…'}</strong><button type="button" class="mini" disabled={!r} onClick={() => change({ slot, add: r.add, remove: r.rm }, 'equip')}>{r?.rm?.length ? _s('t939') : _s('t940')}</button></div>)}</div></section></div>;
}

/* ---------------- page Calculs ---------------- */
const nat = (s: string) => s.replace(/\^x[0-9A-Fa-f]{6}|\^\d/g, '');
export function Calculs({ lab }: { lab: Lab }) {
  const [min, setMin] = useState(((lab.cur as any).Minion?.CombinedDPS ?? (lab.cur as any).MinionCombinedDPS ?? 0) > (lab.cur.CombinedDPS || 0)), [pg, err] = useCall<any>('calcsPage', [lab.rev, lab.cur, min], { minion: min }), [sel, setSel] = useState<{ id: number; sec: string; sub: string; label: string; text: string; col: string } | null>(null), [q, setQ] = useState(''), [hide, setHide] = useState(true), [fr, setFr] = useState(false);
  useEffect(() => setSel(null), [pg]);
  if (err) return <p class="error">{err}</p>; if (!pg) return <Loading><H h={_h('t941')} /></Loading>;
  const n = q.toLowerCase(); const empty = (r: any) => r.cells.length > 0 && r.cells.every((c: any) => { const t = nat(c.text).trim(); return !t || /^(x 1|0|0%|0 \(0%\)|0s|100%|0 \/s|0% \(\+0%\)|0 to 0|x 0)$/.test(t) || /:$/.test(t); }) && !r.cells.every((c: any) => /:$/.test(nat(c.text).trim()));
  return <div class="split calcs"><section><div class="row wrap"><input type="search" placeholder={_s('t942')} aria-label={_s('t942')} value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} /><Check value={hide} onChange={setHide}><H h={_h('t943')} /></Check><Check value={fr} onChange={setFr}><H h={_h('t944')} /></Check>{pg.hasMinion && <Check value={min} onChange={setMin}><H h={_h('t945')} /></Check>}</div>
      <p class="sub" dangerouslySetInnerHTML={_h('t946')} />
      <div class="calcgrid">{pg.sections.map((s: any) => { const subs = s.subs.map((ss: any) => ({ ...ss, rows: ss.rows.filter((r: any) => (!hide || !empty(r)) && (!n || (r.label + ' ' + explain(s.id, ss.label, r.label).fr + ' ' + ss.label).toLowerCase().includes(n))) })).filter((ss: any) => ss.rows.some((r: any) => r.label)); if (!subs.length) return null; const wide = subs.some((x: any) => x.rows.some((r: any) => r.cells.length > 3));
        return <section class={'csec' + (wide ? ' wide' : '')}><h3>{SECTIONS[s.id]?.[0] || s.id}{SECTIONS[s.id]?.[1] && <Ref to={SECTIONS[s.id][1]!}><H h={_h('t947')} /></Ref>}</h3>{subs.map((ss: any) => <>{subs.length > 1 && <h4>{ss.label}</h4>}<table><tbody>{ss.rows.map((r: any) => <tr><th title={r.label ? explain(s.id, ss.label, r.label).fr : undefined}>{fr ? explain(s.id, ss.label, r.label).fr || r.label : r.label}</th>{r.cells.map((c: any, i: number) => { const t = nat(c.text); return <td>{!r.label ? <PobText>{TR(c.text)}</PobText> : t && <button type="button" class={sel?.id === c.id ? 'on' : ''} onClick={() => setSel({ id: c.id, sec: s.id, sub: ss.label, label: r.label, text: c.text, col: r.cells.length > 4 ? nat(headerOf(ss.rows, i)) : '' })}><PobText>{frNum(c.text)}</PobText></button>}</td>; })}</tr>)}</tbody></table></>)}</section>; })}</div></section>
    <aside class="detail">{sel ? <Detail key={sel.id} sel={sel} /> : <><h2 dangerouslySetInnerHTML={_h('t948')} /><p dangerouslySetInnerHTML={_h('t949')} /><p dangerouslySetInnerHTML={_h('t950')} /></>}</aside></div>;
}
const TR = (s: string) => s.replace('All Types:', 'Tous').replace('Physical:', 'Physique').replace('Lightning:', 'Foudre').replace('Cold:', 'Froid').replace('Fire:', 'Feu').replace('Chaos:', 'Chaos').replace('Total:', 'Total').replace('Life:', 'Vie').replace('Energy Shield:', 'Bouclier');
const headerOf = (rows: any[], i: number) => { const h = rows.find((r: any) => !r.label); return h ? TR(h.cells[i]?.text || '') : ''; };
function Detail({ sel }: { sel: { id: number; sec: string; sub: string; label: string; text: string; col: string } }) {
  const [b, err] = useCall<any[]>('breakdown', [sel.id], { id: sel.id }); const e = explain(sel.sec, sel.sub, sel.label);
  return <><h2>{e.fr || sel.label}{sel.col ? `, ${sel.col.toLowerCase()}` : ''}</h2><p class="pobname" dangerouslySetInnerHTML={_h('t951', sel.label)} /><p class="value"><PobText>{frNum(sel.text)}</PobText></p><p>{e.txt}</p>{e.f && <pre class="formula">{e.f}</pre>}{e.guide && <p><Ref to={e.guide}><H h={_h('u3')} /></Ref></p>}
    {err && <p class="error">{err}</p>}{!b && !err && <Loading><H h={_h('t953')} /></Loading>}{b?.length === 0 && <p class="note" dangerouslySetInnerHTML={_h('t954')} />}
    {b?.map(s => s.type === 'text' ? <div class="steps-pob"><h3 dangerouslySetInnerHTML={_h('t955')} />{s.lines.map((l: string) => <p><PobText>{frBreak(l) || '\u00a0'}</PobText></p>)}</div>
      : <div class="tablewrap"><h3>{s.label ? frBreak(s.label) : _s('t956')}</h3><table class="data mini"><thead><tr>{s.cols.map((c: any) => <th>{COLS[c.label] || c.label}</th>)}</tr></thead><tbody>{s.rows.map((r: any) => <tr>{s.cols.map((c: any) => <td><PobText>{c.key === 'source' ? SRC[r[c.key]] || r[c.key] || '' : /ource|name|tags|flags|Name/.test(c.key) ? r[c.key] || '' : frBreak(r[c.key] || '')}</PobText></td>)}</tr>)}</tbody></table>{s.footer && <p class="sub">{s.footer}</p>}</div>)}</>;
}

/* ---------------- réglages ---------------- */
const CFG: Record<string, string> = { resistancePenalty: _s('t957'), enemyIsBoss: _s('t958'), enemyLevel: _s('t959'), enemyDistance: _s('t960'), enemyFireResist: _s('t961'), enemyColdResist: _s('t962'), enemyLightningResist: _s('t963'), enemyChaosResist: _s('t964'), enemyArmour: _s('t410'), enemyEvasion: _s('t374'), enemyPhysicalDamage: _s('t965'), enemyFireDamage: _s('t966'), enemyColdDamage: _s('t967'), enemyLightningDamage: _s('t968'), enemyChaosDamage: _s('t969'), enemyDamageType: _s('t970'), enemySpeed: _s('t971'), enemyCritChance: _s('t972'), enemyCritDamage: _s('t973'), usePowerCharges: _s('t974'), useFrenzyCharges: _s('t975'), useEnduranceCharges: _s('t976'), buffOnslaught: _s('t977'), buffArcaneSurge: _s('t978'), conditionEnemyShocked: _s('t979'), conditionEnemyChilled: _s('t980'), conditionEnemyFrozen: _s('t981'), conditionEnemyIgnited: _s('t982'), conditionEnemyBleeding: _s('t983'), conditionEnemyPoisoned: _s('t984'), conditionEnemyArmourBroken: _s('t985'), conditionEnemyBlinded: _s('t986'), conditionEnemyMoving: _s('t987'), conditionLowLife: _s('t988'), conditionFullLife: _s('t989'), conditionSprinting: _s('t990'), EHPUnluckyWorstOf: _s('t991'), ailmentMode: _s('t992') };
const CSEC: Record<string, string> = { General: _s('t993'), 'Skill Options': _s('t994'), 'When In Combat': _s('t995'), 'For Effective DPS': _s('t996'), 'Enemy Stats': _s('t997') };
export function Reglages({ lab }: { lab: Lab }) {
  const [cfg] = useCall<any[]>('config', [lab.rev]); const [q, setQ] = useState(''), [all, setAll] = useState(false); const S = lab.summary, g = S.groups[S.mainGroup - 1]; const act = g?.actives[(g.main || 1) - 1];
  const n = q.toLowerCase(); const shown = (cfg || []).filter(c => n ? (c.label + (CFG[c.var] || '')).toLowerCase().includes(n) : all || CFG[c.var] || c.value !== undefined); const set = (v: string, x: any) => change({ config: [{ var: v, value: x ?? '__nil' }] });
  return <div class="split settings"><section><h2 dangerouslySetInnerHTML={_h('t998')} /><label class="field">{_s('t999')}<select value={S.mainGroup} onChange={e => change({ group: +(e.target as HTMLSelectElement).value })}>{S.groups.map((x: any) => <option value={x.index}>{x.label}{x.enabled === false ? _s('t818') : ''}</option>)}</select></label>
      {g?.actives.length > 1 && <label class="field">{_s('t1000')}<select value={g.main} onChange={e => change({ active: +(e.target as HTMLSelectElement).value })}>{g.actives.map((a: any, i: number) => <option value={i + 1}>{a.name}</option>)}</select></label>}
      {act?.sets.length > 1 && <label class="field">{_s('t1001')}<select value={act.set} onChange={e => change({ statSet: +(e.target as HTMLSelectElement).value })}>{act.sets.map((a: string, i: number) => <option value={i + 1}>{a}</option>)}</select></label>}
      {act?.parts.length > 1 && <label class="field">{_s('t820')}<select value={act.part} onChange={e => change({ part: +(e.target as HTMLSelectElement).value })}>{act.parts.map((a: string, i: number) => <option value={i + 1}>{a}</option>)}</select></label>}
      <h3 dangerouslySetInnerHTML={_h('t1002')} /><p class="sub" dangerouslySetInnerHTML={_h('t1003')} />{g?.gems.map((x: any, i: number) => <div class="gem"><Check value={x.enabled} onChange={v => change({ gem: { group: S.mainGroup, index: i + 1, enabled: v } })}><b>{x.name}</b>{x.err && <small class="error">{x.err}</small>}</Check><label>{_s('t46')}<input type="number" min={1} max={40} value={x.level} onChange={e => change({ gem: { group: S.mainGroup, index: i + 1, level: +(e.target as HTMLInputElement).value } })} /></label>{!x.support && <label>{_s('t1004')}<input type="number" min={0} max={40} value={x.quality} onChange={e => change({ gem: { group: S.mainGroup, index: i + 1, quality: +(e.target as HTMLInputElement).value } })} /></label>}</div>)}
      <h3 dangerouslySetInnerHTML={_h('t1005')} /><label class="field">{_s('t46')}<input type="number" min={1} max={100} value={S.level} onChange={e => change({ level: Math.min(100, Math.max(1, +(e.target as HTMLInputElement).value)) })} /></label>
      <details><summary dangerouslySetInnerHTML={_h('t1006', S.notables.length, S.points)} /><ul class="nodes">{S.notables.map((x: any) => <li><b>{x.name}</b>{x.asc && <i> ({x.asc})</i>}<br />{x.sd.map((l: string) => <span>{l}<br /></span>)}</li>)}</ul></details></section>
    <section><h2 dangerouslySetInnerHTML={_h('t1007')} /><p class="sub" dangerouslySetInnerHTML={_h('t1008')} /><div class="row"><input type="search" placeholder={_s('t1009')} aria-label={_s('t1009')} value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} /><Check value={all} onChange={setAll}><H h={_h('t1010')} /></Check></div>{!cfg && <Loading><H h={_h('t1011')} /></Loading>}
      {[...new Set(shown.map(c => c.section))].map(sec => <fieldset class="cat"><legend>{CSEC[sec] || sec}</legend>{shown.filter(c => c.section === sec).map(c => <Opt c={c} set={set} />)}</fieldset>)}</section></div>;
}
function Opt({ c, set }: { c: any; set: (v: string, x: any) => void }) {
  const l = CFG[c.var] || c.label.replace(/[:?]$/, ''); const t = c.tooltip ? c.tooltip.replace(/\s+/g, ' ').slice(0, 400) : undefined;
  if (c.type === 'check') return <Check value={!!c.value} onChange={v => set(c.var, v || null)}><span title={t}>{l}</span></Check>;
  if (c.list) { const idx = Math.max(c.list.findIndex((x: any) => x.val === (c.value ?? c.default)), 0); return <label class="field" title={t}>{l}<select value={idx} onChange={e => set(c.var, c.list[+(e.target as HTMLSelectElement).value].val)}>{c.list.map((x: any, i: number) => <option value={i}>{x.label}</option>)}</select></label>; }
  if (c.type === 'text') return <label class="field" title={t}>{l}<input type="text" value={c.value ?? ''} onChange={e => set(c.var, (e.target as HTMLInputElement).value || null)} /></label>;
  return <label class="field" title={t}>{l}<input type="number" value={c.value ?? ''} placeholder={c.placeholder !== undefined ? String(c.placeholder) : ''} onChange={e => { const v = (e.target as HTMLInputElement).value; set(c.var, v === '' ? null : +v); }} /></label>;
}
void Bars; void encode;
