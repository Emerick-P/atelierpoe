/* Module « Builds » : guide, laboratoire, bac à sable, formules, lexique. Le moteur PoB n'est chargé qu'à la première demande de calcul. */
import { _h, _s, FRA, L as _L, T as _T } from './i18n';
import { render } from 'preact';
import { Guide, CHAPTERS, Formules, Lexique } from './guide';
import { Bac } from './sandbox';
import { Laboratoire } from './lab';
import { Chain, num } from './ui';
const PATH: [string, string][][] = [[['lire', ''], ['dps', ''], ['increased-more', ''], ['base', ''], ['crit', '']], [['order', ''], ['pools', ''], ['resist', ''], ['armour', ''], ['evasion', ''], ['ehp', '']], [['leviers', ''], ['page-calcs', '']]];
function Home() {
  const C = ({ id }: { id: string }) => { const c = CHAPTERS.find(x => x.id === id)!; return <li><a href={'#/guide/' + id}>{c.t}</a></li>; };
  return <article class="home"><section class="hero"><h1 dangerouslySetInnerHTML={_h('t743')} /><p class="lead" dangerouslySetInnerHTML={_h('t744')} />
      <Chain links={[{ label: _L('base', 'base'), value: '240', onClick: () => location.hash = '#/guide/base' }, { label: _s('t28'), value: num(3.5, 2), onClick: () => location.hash = '#/guide/increased-more' }, { label: _T('more'), value: num(1.6, 2), onClick: () => location.hash = '#/guide/increased-more' }, { label: _T('crit'), value: num(1.45, 2), onClick: () => location.hash = '#/guide/crit' }, { label: _L('cible', 'target'), value: num(0.8, 2), onClick: () => location.hash = '#/guide/resist-enemy' }, { label: _L('toucher', 'to hit'), value: num(0.97, 2), onClick: () => location.hash = '#/guide/accuracy' }, { label: _s('t247'), value: num(2.1, 2), onClick: () => location.hash = '#/guide/speed' }]} result={{ label: 'DPS', value: num(240 * 3.5 * 1.6 * 1.45 * .8 * .97 * 2.1), onClick: () => location.hash = '#/guide/dps' }} />
      <p class="sub" dangerouslySetInnerHTML={_h('t745')} /><div class="row wrap" dangerouslySetInnerHTML={_h('t746')} /></section>
    <div class="paths"><section><h2 dangerouslySetInnerHTML={_h('t747')} /><ol>{PATH[0].map(([i]) => <C id={i} />)}</ol></section><section><h2 dangerouslySetInnerHTML={_h('t748')} /><ol>{PATH[1].map(([i]) => <C id={i} />)}</ol></section><section><h2 dangerouslySetInnerHTML={_h('t749')} /><ol>{PATH[2].map(([i]) => <C id={i} />)}<li dangerouslySetInnerHTML={_h('t750')} /><li dangerouslySetInnerHTML={_h('t751')} /></ol></section></div>
    <section class="about"><h2 dangerouslySetInnerHTML={_h('t752')} /><p dangerouslySetInnerHTML={_h('t753')} /><p dangerouslySetInnerHTML={_h('t754')} /><p class="sub" dangerouslySetInnerHTML={_h('t755')} /></section></article>;
}
const titre = (a: string, b: string) => a === 'guide' && b ? CHAPTERS.find(c => c.id === b)?.t : undefined;
((window as any).ETABLI_VUES ||= {}).labo = { titre, off: (el: Element) => render(null, el), draw: (el: Element, a: string, b: string) => render(a === 'labo' ? <Laboratoire tab={b} /> : a === 'bac' ? <Bac /> : a === 'formules' ? <Formules /> : a === 'lexique' ? <Lexique /> : b ? <Guide id={b} /> : <Home />, el) };
