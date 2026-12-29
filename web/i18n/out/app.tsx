import { render } from 'preact';
import { useEffect } from 'preact/hooks';
import { Guide, CHAPTERS, Formules, Lexique } from './guide';
import { Laboratoire } from './lab';
import { Bac } from './sandbox';
import { Chain, num, useRoute } from './ui';
import { useEngine } from './engine';
import './styles.css';
const NAV: [string, string][] = [['guide', _s('t739')], ['labo', _s('t740')], ['bac', _s('t741')], ['formules', _s('t742')], ['lexique', _s('t192')]];
const PATH: [string, string][][] = [[['lire', ''], ['dps', ''], ['increased-more', ''], ['base', ''], ['crit', '']], [['order', ''], ['pools', ''], ['resist', ''], ['armour', ''], ['evasion', ''], ['ehp', '']], [['leviers', ''], ['page-calcs', '']]];
function Home() {
  const C = ({ id }: { id: string }) => { const c = CHAPTERS.find(x => x.id === id)!; return <li><a href={'#/guide/' + id}>{c.t}</a></li>; };
  return <article class="home"><section class="hero"><h1 dangerouslySetInnerHTML={_h('t743')} /><p class="lead" dangerouslySetInnerHTML={_h('t744')} />
      <Chain links={[{ label: 'base', value: '240', onClick: () => location.hash = '#/guide/base' }, { label: _s('t28'), value: '3,50', onClick: () => location.hash = '#/guide/increased-more' }, { label: 'plus', value: '1,60', onClick: () => location.hash = '#/guide/increased-more' }, { label: 'critique', value: '1,45', onClick: () => location.hash = '#/guide/crit' }, { label: 'cible', value: '0,80', onClick: () => location.hash = '#/guide/resist-enemy' }, { label: 'toucher', value: '0,97', onClick: () => location.hash = '#/guide/accuracy' }, { label: _s('t247'), value: '2,10', onClick: () => location.hash = '#/guide/speed' }]} result={{ label: 'DPS', value: num(240 * 3.5 * 1.6 * 1.45 * .8 * .97 * 2.1), onClick: () => location.hash = '#/guide/dps' }} />
      <p class="sub" dangerouslySetInnerHTML={_h('t745')} /><div class="row wrap" dangerouslySetInnerHTML={_h('t746')} /></section>
    <div class="paths"><section><h2 dangerouslySetInnerHTML={_h('t747')} /><ol>{PATH[0].map(([i]) => <C id={i} />)}</ol></section><section><h2 dangerouslySetInnerHTML={_h('t748')} /><ol>{PATH[1].map(([i]) => <C id={i} />)}</ol></section><section><h2 dangerouslySetInnerHTML={_h('t749')} /><ol>{PATH[2].map(([i]) => <C id={i} />)}<li dangerouslySetInnerHTML={_h('t750')} /><li dangerouslySetInnerHTML={_h('t751')} /></ol></section></div>
    <section class="about"><h2 dangerouslySetInnerHTML={_h('t752')} /><p dangerouslySetInnerHTML={_h('t753')} /><p dangerouslySetInnerHTML={_h('t754')} /><p class="sub" dangerouslySetInnerHTML={_h('t755')} /></section></article>;
}
function App() {
  const r = useRoute(), [a = '', b = ''] = r.split('/'); const e = useEngine();
  useEffect(() => { if (a !== 'labo') scrollTo(0, 0); const t = a === 'guide' ? CHAPTERS.find(c => c.id === b)?.t || _s('t739') : NAV.find(n => n[0] === a)?.[1]; document.title = (t ? t + ' - ' : '') + _s('t756'); }, [a, b]);
  return <><a class="skip" href="#main" dangerouslySetInnerHTML={_h('t757')} /><header class="top"><a class="brand" href="#/"><svg viewBox="0 0 34 20" width="34" height="20" aria-hidden="true"><path d="M10 10h14" stroke="currentColor" stroke-width="3" /><circle cx="7" cy="10" r="5.5" fill="var(--life)" stroke="currentColor" stroke-width="2" /><circle cx="27" cy="10" r="5.5" fill="var(--mana)" stroke="currentColor" stroke-width="2" /></svg>{_s('t758')}</a><nav aria-label={_s('t759')}>{NAV.map(([k, l]) => <a href={'#/' + k} class={a === k ? 'on' : ''} aria-current={a === k ? 'page' : undefined}>{l}</a>)}</nav>{e.status === 'loading' && a !== 'labo' && <span class="mini-engine" dangerouslySetInnerHTML={_h('t760', num(e.progress * 100))} />}</header>
    <main id="main">{a === 'guide' ? <Guide id={b || 'lire'} /> : a === 'labo' ? <Laboratoire tab={b} /> : a === 'bac' ? <Bac /> : a === 'formules' ? <Formules /> : a === 'lexique' ? <Lexique /> : <Home />}</main></>;
}
const el = document.getElementById('app')!; el.textContent = ''; render(<App />, el);
