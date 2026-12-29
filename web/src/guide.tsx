import { _h, _s, FRA, L as _L, T as _T } from './i18n';
import { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { OFF } from './guide-off';
import { DEF } from './guide-def';
import { Play, Quiz } from './play';
import { H, num, PC, Ref, Seg } from './ui';
import { gname } from './game';
import { setGuideMode, useBuild } from './buildvals';
import { modLines } from './store';
import { GLOSSARY } from './glossary';
export interface Chapter { id: string; g: string; t: string; s: string; body: () => ComponentChildren }
const START: Chapter[] = [
  { id: 'lire', g: _s('t1'), t: _s('t2'), s: _s('t3'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t4')} /><pre class="formula" dangerouslySetInnerHTML={_h('t5')} />
    <table class="data"><thead><tr><th dangerouslySetInnerHTML={_h('t6')} /><th dangerouslySetInnerHTML={_h('t7')} /><th dangerouslySetInnerHTML={_h('t8')} /></tr></thead><tbody><tr><td dangerouslySetInnerHTML={_h('t9')} /><td dangerouslySetInnerHTML={_h('t10')} /><td dangerouslySetInnerHTML={_h('t11')} /></tr><tr><td dangerouslySetInnerHTML={_h('t12')} /><td dangerouslySetInnerHTML={_h('t13')} /><td dangerouslySetInnerHTML={_h('t14')} /></tr><tr><td dangerouslySetInnerHTML={_h('t15')} /><td dangerouslySetInnerHTML={_h('t16')} /><td dangerouslySetInnerHTML={_h('t17')} /></tr><tr><td dangerouslySetInnerHTML={_h('t18')} /><td dangerouslySetInnerHTML={_h('t19')} /><td dangerouslySetInnerHTML={_h('t20')} /></tr></tbody></table>
    <Play id="lire" title={_s('t21')} params={[{ k: 'b', label: _s('t22'), min: 0, max: 1000, def: 100 }, { k: 'a', label: _s('t23'), min: 0, max: 500, def: 40 }, { k: 'i', label: _s('t24'), min: -50, max: 500, step: 5, def: 120, unit: '%' }, { k: 'm1', label: _s('t25'), min: -50, max: 100, def: 20, unit: '%' }, { k: 'm2', label: _s('t26'), min: -50, max: 100, def: 15, unit: '%' }]} calc={p => ({ chain: [{ label: _s('t27'), value: num(p.b + p.a) }, { label: _s('t28'), value: num(1 + p.i / 100, 2) }, { label: _T('more'), value: num(1 + p.m1 / 100, 2) }, { label: _T('more'), value: num(1 + p.m2 / 100, 2) }], result: { label: 'total', value: num((p.b + p.a) * (1 + p.i / 100) * (1 + p.m1 / 100) * (1 + p.m2 / 100)) }, note: <H h={_h('t29', num(10 * (1 + p.i / 100) * (1 + p.m1 / 100) * (1 + p.m2 / 100), 1))} /> })} />
    <p dangerouslySetInnerHTML={_h('t30')} />
    <Quiz q={[{ q: _s('t31'), o: ['240', '270', '220'], a: 0, why: '100 × (1 + 1,00) × 1,20 = 240.' }]} /></> },
  { id: 'attributes', g: _s('t1'), t: _s('t32'), s: _s('t33'), body: () => <>
    <table class="data"><thead><tr><th dangerouslySetInnerHTML={_h('t34')} /><th dangerouslySetInnerHTML={_h('t35')} /></tr></thead><tbody><tr><td dangerouslySetInnerHTML={_h('t36')} /><td dangerouslySetInnerHTML={_h('t37')} /></tr><tr><td dangerouslySetInnerHTML={_h('t38')} /><td dangerouslySetInnerHTML={_h('t39')} /></tr><tr><td dangerouslySetInnerHTML={_h('t40')} /><td dangerouslySetInnerHTML={_h('t41')} /></tr><tr><td dangerouslySetInnerHTML={_h('t42')} /><td dangerouslySetInnerHTML={_h('t43')} /></tr></tbody></table>
    <p dangerouslySetInnerHTML={_h('t44')} />
    <Play id="attributes" title={_s('t45')} params={[{ k: 'n', label: _s('t46'), min: 1, max: 100, def: 90 }, { k: 's', label: _s('t47'), min: 0, max: 500, def: 80 }, { k: 'd', label: _s('t48'), min: 0, max: 500, def: 80 }, { k: 'i', label: _s('t49'), min: 0, max: 500, def: 80 }]} calc={p => ({ body: <table class="data"><tbody><tr><td dangerouslySetInnerHTML={_h('t50')} /><td>16 + 12 × {p.n} + 2 × {p.s}</td><td><b>{num(16 + 12 * p.n + 2 * p.s)}</b></td></tr><tr><td dangerouslySetInnerHTML={_h('t51')} /><td>30 + 4 × {p.n} + 2 × {p.i}</td><td><b>{num(30 + 4 * p.n + 2 * p.i)}</b></td></tr><tr><td dangerouslySetInnerHTML={_h('t52')} /><td>6 × ({p.n} − 1) + 6 × {p.d}</td><td><b>{num(6 * (p.n - 1) + 6 * p.d)}</b></td></tr></tbody></table> })} /></> },
];
const METHOD: Chapter[] = [
  { id: 'leviers', g: _s('t53'), t: _s('t54'), s: _s('t55'), body: () => <>
    <ol class="steps"><li dangerouslySetInnerHTML={_h('t56')} /><li dangerouslySetInnerHTML={_h('t57')} /><li dangerouslySetInnerHTML={_h('t58')} /><li dangerouslySetInnerHTML={_h('t59')} /><li dangerouslySetInnerHTML={_h('t60')} /></ol>
    <h3 dangerouslySetInnerHTML={_h('t61')} />
    <table class="data"><thead><tr><th dangerouslySetInnerHTML={_h('t62')} /><th dangerouslySetInnerHTML={_h('t63')} /></tr></thead><tbody><tr><td dangerouslySetInnerHTML={_h('t64')} /><td dangerouslySetInnerHTML={_h('t65')} /></tr><tr><td dangerouslySetInnerHTML={_h('t66')} /><td dangerouslySetInnerHTML={_h('t67')} /></tr><tr><td dangerouslySetInnerHTML={_h('t68')} /><td dangerouslySetInnerHTML={_h('t69')} /></tr><tr><td dangerouslySetInnerHTML={_h('t70')} /><td dangerouslySetInnerHTML={_h('t71')} /></tr><tr><td dangerouslySetInnerHTML={_h('t72')} /><td dangerouslySetInnerHTML={_h('t73')} /></tr><tr><td dangerouslySetInnerHTML={_h('t74')} /><td dangerouslySetInnerHTML={_h('t75')} /></tr></tbody></table>
    <p dangerouslySetInnerHTML={_h('t76')} /></> },
  { id: 'page-calcs', g: _s('t53'), t: _s('t77'), s: _s('t78'), body: () => <>
    <p dangerouslySetInnerHTML={_h('t79')} />
    <table class="data"><thead><tr><th dangerouslySetInnerHTML={_h('t80')} /><th dangerouslySetInnerHTML={_h('t81')} /><th dangerouslySetInnerHTML={_h('t82')} /></tr></thead><tbody>{([[_s('t83'), _s('t84'), 'dps'], [_s('t85'), _s('t86'), 'speed'], [_s('t87'), _s('t88'), 'crit'], [_s('t89'), _s('t90'), 'accuracy'], [_s('t91'), _s('t92'), 'dot'], [_s('t93'), _s('t94'), 'nondmg'], [_s('t95'), _s('t96'), 'recovery'], [_s('t97'), _s('t98'), 'pools'], [_s('t99'), _s('t100'), 'resist'], [_s('t101'), _s('t102'), 'armour'], [_s('t103'), _s('t104'), 'evasion'], [_s('t105'), _s('t106'), 'block'], [_s('t107'), _s('t108'), 'ehp']] as [string, string, string][]).map(([a, b, c]) => <tr><td>{a}</td><td>{b}</td><td><Ref to={c}><H h={_h('u1')} /></Ref></td></tr>)}</tbody></table>
    <h3 dangerouslySetInnerHTML={_h('t110')} /><p dangerouslySetInnerHTML={_h('t111')} />
    <p dangerouslySetInnerHTML={_h('t112')} />
    <p dangerouslySetInnerHTML={_h('t113')} /></> },
];
export const CHAPTERS: Chapter[] = [...START, ...OFF.sort((a, b) => ord(a.id) - ord(b.id)), ...DEF, ...METHOD];
function ord(id: string) { return ['dps', 'increased-more', 'base', 'conversion', 'speed', 'crit', 'accuracy', 'resist-enemy', 'enemy-armour', 'taken', 'dot', 'nondmg', 'total'].indexOf(id); }
/** choix des valeurs quand un build est chargé */
function Source() {
  const { lab, mode, ready } = useBuild(); if (!lab) return null; const n = modLines(lab).length;
  return <aside class="source"><p>{mode === 'exemple' ? _s('t114') : ready ? <H h={_h('t115', lab.name, gname(lab.flags.name), n ? _s('t116') : '')} /> : _s('t117')}</p><Seg label={_s('t118')} value={mode} options={[['build', _s('t119')], ['exemple', _s('t120')]]} onChange={m => setGuideMode(m as any)} /><a href="#/labo" dangerouslySetInnerHTML={_h('t121')} /></aside>;
}
export function Guide({ id }: { id: string }) {
  const [q, setQ] = useState(''); const i = Math.max(CHAPTERS.findIndex(c => c.id === id), 0), c = CHAPTERS[i];
  const n = q.trim().toLowerCase(); const list = CHAPTERS.filter(c => !n || (c.t + c.s + c.g).toLowerCase().includes(n));
  const Body = c.body;
  return <div class="guide"><nav class="toc" aria-label={_s('t122')}><input type="search" placeholder={_s('t123')} aria-label={_s('t123')} value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} />
    {[...new Set(list.map(c => c.g))].map(g => <div><h2>{g}</h2>{list.filter(c => c.g === g).map(k => <a href={'#/guide/' + k.id} class={k.id === c.id ? 'on' : ''} aria-current={k.id === c.id ? 'page' : undefined}>{k.t}</a>)}</div>)}
    <div><h2 dangerouslySetInnerHTML={_h('t124')} /><a href="#/formules" dangerouslySetInnerHTML={_h('t125')} /><a href="#/lexique" dangerouslySetInnerHTML={_h('t126')} /></div></nav>
    <article key={c.id}><h1>{c.t}</h1><p class="lead">{c.s}</p>{c.g !== _s('t53') && c.id !== 'total' && <Source />}<Body />
      <nav class="prevnext">{i > 0 ? <a href={'#/guide/' + CHAPTERS[i - 1].id} dangerouslySetInnerHTML={_h('t127', CHAPTERS[i - 1].t)} /> : <span />}{i < CHAPTERS.length - 1 && <a href={'#/guide/' + CHAPTERS[i + 1].id} dangerouslySetInnerHTML={_h('t128', CHAPTERS[i + 1].t)} />}</nav></article></div>;
}
export const FORMULAS: [string, [string, string, string][]][] = [
  [_s('t129'), [[_s('t130'), _s('t131'), 'lire']]],
  [_s('t132'), [[_s('t133'), _s('t134'), 'base'], [_s('t135'), _s('t136'), 'conversion'], [_s('t137'), _s('t138'), 'increased-more'], [_s('t139'), _s('t140'), 'crit'], [_s('t141'), _s('t142'), 'crit'], [_s('t143'), _s('t144'), 'accuracy'], [_s('t145'), _s('t146'), 'accuracy'], [_s('t147'), _s('t148'), 'speed'], [_s('t149'), _s('t150'), 'resist-enemy'], [_s('t151'), _s('t152'), 'enemy-armour'], [_s('t153'), _s('t154'), 'taken'], [_s('t155'), _s('t156'), 'dps']]],
  [_s('t157'), [[_s('t158'), _s('t159'), 'dot'], ['Poison', _s('t161'), 'dot'], [_s('t162'), _s('t163'), 'dot'], [_s('t164'), _s('t165'), 'dot'], [_s('t166'), _s('t167'), 'nondmg'], [_s('t168'), _s('t169'), 'nondmg']]],
  [_s('t170'), [[_s('t171'), _s('t172'), 'pools'], ['Mana', _s('t174'), 'pools'], [_s('t175'), _s('t176'), 'resist'], [_s('t177'), _s('t178'), 'armour'], [_s('t179'), _s('t180'), 'evasion'], [_s('t181'), _s('t182'), 'deflection'], [_s('t183'), _s('t184'), 'block'], [_s('t185'), _s('t186'), 'pools'], [_s('t187'), _s('t188'), 'stun'], ['EHP', _s('t189'), 'ehp']]],
];
export const Formules = () => <article class="page"><h1 dangerouslySetInnerHTML={_h('t125')} /><p class="lead" dangerouslySetInnerHTML={_h('t190')} />{FORMULAS.map(([g, l]) => <section><h2>{g}</h2><table class="data wide"><tbody>{l.map(([a, b, c]) => <tr><td>{a}</td><td><code>{b}</code></td><td><Ref to={c}><H h={_h('t947')} /></Ref></td></tr>)}</tbody></table></section>)}</article>;
export function Lexique() { const [q, s] = useState(''); const n = q.toLowerCase(); return <article class="page"><h1 dangerouslySetInnerHTML={_h('t192')} /><p class="lead" dangerouslySetInnerHTML={_h('t193')} /><input type="search" class="wide" placeholder={_s('t194')} aria-label={_s('t194')} value={q} onInput={e => s((e.target as HTMLInputElement).value)} /><table class="data wide"><tbody>{GLOSSARY.filter(g => g.join(' ').toLowerCase().includes(n)).map(([a, b]) => <tr><td><b>{a}</b></td><td>{b}</td></tr>)}</tbody></table></article>; }
