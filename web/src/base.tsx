/* Socle de l'interface : barre, langues, choix des modules. Chaque module est chargé à sa première ouverture. */
import { _h, _s, FRA, L as _L, T as _T } from './i18n';
import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Lang, lang, setLang } from './i18n';
import { gameReady, loadGame } from './game';
import { Loading, num, Seg, useRoute } from './ui';
import { useEngine } from './engine';
import './styles.css';
interface Menu { route: string; fr: string; en: string; ordre: number }
interface Mod { id: string; nom: { fr: string; en: string }; resume: { fr: string; en: string }; menu: Menu[]; vue?: string; page?: string; service?: string; actif: boolean; taille: number; erreur?: string; enFond?: boolean; version?: string; image?: boolean; imageModule?: string }
interface Maj { possible: boolean; etape: string; version: string; taille: number; recu: number; erreur: string; auto: boolean }
interface Etat { modules: Mod[]; version: string; maj?: Maj }
declare const ETABLI_LISTE: Mod[];
/** pont vers l'application ; absent dans un navigateur, où tous les modules sans service sont actifs */
const W = window as any, B = W.etabli as { etat(): Etat; surEtat(f: (e: Etat) => void): () => void; surAller(f: (r: string) => void): () => void; surMaj(f: () => void): () => void; activer(id: string, oui: boolean): Promise<Etat>; memoire(): Promise<number>; donnees(): void; langues?(l: { app: Lang; jeu: Lang }): void; relancer(): void; majChercher(): void; majInstaller(): void; majAuto(oui: boolean): void } | undefined;
const S: { etat: Etat; charge: Record<string, Promise<void>>; pages: string[]; maj: boolean; dernier: Record<string, string> } = (W.ETABLI_SOCLE ||= { etat: B ? B.etat() : { modules: ETABLI_LISTE.map(m => ({ ...m, actif: true })), version: '' }, charge: {}, pages: [], maj: false, dernier: {} });
const loc = (x: { fr: string; en: string }) => FRA ? x.fr : x.en;
/** une page de module reçoit les deux langues dans son adresse ; elle est rechargée quand on en change */
const adresse = (m: Mod) => `${B ? `etabli://${m.id}` : `modules/${m.id}`}/${m.page}${m.page!.includes('?') ? '&' : '?'}app=${lang.app}&jeu=${lang.jeu}`;
/** charge le script d'un module intégré, une seule fois par langue */
const charger = (m: Mod) => S.charge[m.id] ||= (async () => {
  if (!gameReady()) await loadGame().catch(() => {});
  await new Promise<void>((ok, ko) => { const s = document.createElement('script'); s.src = `modules/${m.id}/${m.vue}?${Date.now()}`; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { delete S.charge[m.id]; ko(new Error(m.id)); }; document.head.append(s); });
})();
function Vue({ m, a, b }: { m: Mod; a: string; b: string }) {
  const ref = useRef<HTMLDivElement>(null), [ok, setOk] = useState(!!W.ETABLI_VUES?.[m.id]), [err, setErr] = useState('');
  useEffect(() => { let on = true; charger(m).then(() => on && setOk(true), e => on && setErr(String(e.message))); return () => { on = false; }; }, []);
  useEffect(() => { if (!ok) return; W.ETABLI_VUES[m.id].draw(ref.current, a, b); const t = W.ETABLI_VUES[m.id].titre?.(a, b || 'lire'); if (t) document.title = t + ' - ' + _s('t756'); }, [ok, a, b]);
  useEffect(() => { const el = ref.current!; return () => W.ETABLI_VUES?.[m.id]?.off(el); }, []);
  return <>{err ? <p class="error" role="alert">{_L('Ce module ne se charge pas : ', 'This module does not load: ')}{err}</p> : !ok && <Loading>{_L('Ouverture…', 'Opening…')}</Loading>}<div ref={ref} /></>;
}
const Mo = (n: number) => `${num(n / 1e6, n < 1e6 ? 1 : 0)} ${_L('Mo', 'MB')}`;
const court = (m: Mod) => m.menu.length === 1 ? loc(m.menu[0]) : loc(m.nom);
/** image d'une case : celle du module, sinon rien */
const Img = ({ m, rond }: { m: Mod; rond?: boolean }) => { const [ko, setKo] = useState(false), src = m.image ? `images/${m.id}${rond ? '-rond' : ''}.webp` : m.imageModule ? (B ? `etabli://${m.id}/${m.imageModule}` : `modules/${m.id}/${m.imageModule}`) : ''; return src && !ko ? <img src={src} alt="" onError={() => setKo(true)} /> : <span class="sansimg" aria-hidden="true">{loc(m.nom)[0]}</span>; };
function Accueil({ e, basculer }: { e: Etat; basculer: (m: Mod, oui: boolean) => Promise<void> }) {
  const [occ, setOcc] = useState('');
  return <article class="accueil"><h1>{_L('Que veux-tu faire\u00a0?', 'What do you want to do?')}</h1><div class="cases">{e.modules.map(m => { const va = '#/' + route(m);
    const c = <><Img m={m} /><div><h2>{loc(m.nom)}</h2><p>{loc(m.resume)}</p>{m.erreur && <p class="bad" role="alert">{_L('Arrêté après une erreur : ', 'Stopped after an error: ')}{m.erreur}</p>}</div></>;
    return m.actif ? <a class="case" href={va}>{c}<span class="etat">{m.enFond ? _L('Actif en arrière-plan', 'Running in the background') : ''}</span></a> : <button type="button" class="case off" disabled={occ === m.id} onClick={async () => { setOcc(m.id); await basculer(m, true); setOcc(''); location.hash = va; }}>{c}<span class="btn primary">{occ === m.id ? _L('Activation…', 'Turning on…') : _L('Activer et ouvrir', 'Turn on and open')}</span></button>; })}</div></article>;
}
function Modules({ e, basculer }: { e: Etat; basculer: (m: Mod, oui: boolean) => Promise<void> }) {
  const [mem, setMem] = useState(0), [occ, setOcc] = useState(''); useEffect(() => { const f = () => B!.memoire().then(setMem); f(); const t = setInterval(f, 3000); return () => clearInterval(t); }, []);
  return <article class="page modules"><h1>{_L('Gérer les modules', 'Manage modules')}</h1>
    <p class="lead">{_L("Garde seulement ce que tu utilises. Un module désactivé quitte la barre et n'est pas chargé : il ne coûte que sa place sur le disque.", 'Keep only what you use. A module that is off leaves the bar and is not loaded: it only costs disk space.')}</p>
    <ul class="modlist">{e.modules.map(m => <li class={m.actif ? 'on' : ''}><label><input type="checkbox" role="switch" checked={m.actif} disabled={occ === m.id} onChange={async x => { setOcc(m.id); await basculer(m, (x.target as HTMLInputElement).checked); setOcc(''); }} /><span><b>{loc(m.nom)}</b><small>{Mo(m.taille)} {_L('sur le disque', 'on disk')}{m.service ? _L(', tourne en arrière-plan', ', runs in the background') : _L(', se charge quand tu l\'ouvres', ', loads when you open it')}</small>{m.erreur && <em role="alert">{_L('Arrêté après une erreur : ', 'Stopped after an error: ')}{m.erreur}</em>}</span></label></li>)}</ul>
    <p class="sub">{mem > 0 && _L(`L'Établi utilise ${Mo(mem)} de mémoire en ce moment. `, `L'Établi is using ${Mo(mem)} of memory right now. `)}{_L('Version', 'Version')} {e.version}. <button type="button" class="mini" onClick={() => B!.donnees()}>{_L('Ouvrir le dossier des données', 'Open the data folder')}</button></p>{e.maj?.possible && <MiseAJour x={e.maj} version={e.version} />}</article>;
}
/** la recherche et l'installation se font dans le socle (maj.js) ; ici, seulement ce qu'il en dit */
const PUBLIE = 'https://github.com/Emerick-P/atelierpoe/releases/';
function MiseAJour({ x, version }: { x: Maj; version: string }) {
  const lien = <a href={PUBLIE + (x.version ? 'tag/v' + x.version : 'latest')} target="_blank" rel="noreferrer">{x.version ? _L('Voir ce qui change', 'See what changes') : _L('Page des versions', 'Releases page')}</a>, occupe = ['cherche', 'telecharge', 'installe'].includes(x.etape);
  const dit = x.etape === 'cherche' ? _L('Recherche…', 'Checking…') : x.etape === 'ajour' ? _L("Tu as la dernière version.", 'You have the latest version.')
    : x.etape === 'dispo' ? _L(`La version ${x.version} est disponible (${Mo(x.taille)}). Tes notes et tes réglages sont gardés.`, `Version ${x.version} is available (${Mo(x.taille)}). Your notes and settings are kept.`)
    : x.etape === 'manuel' ? _L(`La version ${x.version} change aussi le programme lui-même : télécharge le zip et extrais-le dans un nouveau dossier.`, `Version ${x.version} also changes the program itself: download the zip and extract it to a new folder.`)
    : x.etape === 'telecharge' ? _L(`Téléchargement : ${num(100 * x.recu / (x.taille || 1))} %`, `Downloading: ${num(100 * x.recu / (x.taille || 1))}%`) : x.etape === 'installe' ? _L("Installation, puis redémarrage…", 'Installing, then restarting…')
    : x.etape !== 'erreur' ? '' : (x.erreur === 'reseau' ? _L("GitHub ne répond pas, ou la connexion a été coupée.", 'GitHub is not responding, or the connection dropped.') : x.erreur === 'casse' ? _L("L'installation s'est arrêtée au milieu. Ne ferme pas l'app avant d'avoir ouvert son dossier resources : renomme app-ancienne en app.", 'The installation stopped halfway. Before closing the app, open its resources folder and rename app-ancienne to app.') : x.erreur === 'integrite' ? _L('Le fichier reçu est abîmé : il a été refusé.', 'The file received is damaged: it was rejected.') : _L("Impossible d'écrire dans le dossier de l'app. Ferme ce qui l'utilise, ou déplace l'app hors de « Program Files ».", 'Cannot write to the app folder. Close whatever is using it, or move the app out of "Program Files".')) + (x.erreur === 'casse' ? '' : _L(" Rien n'a changé.", ' Nothing was changed.'));
  return <section class="majbloc"><h2>{_L('Mise à jour', 'Update')}</h2><p role="status">{_L('Version installée : ', 'Installed version: ')}{version}. {dit} {lien}</p>
    {x.etape === 'telecharge' && <progress max={x.taille} value={x.recu} aria-label={_L('Téléchargement', 'Download')} />}
    <p>{(x.etape === 'dispo' || (x.etape === 'erreur' && x.version && x.erreur !== 'casse')) && <button type="button" class="primary" onClick={() => B!.majInstaller()}>{x.etape === 'erreur' ? _L('Réessayer', 'Try again') : _L('Installer et redémarrer', 'Install and restart')}</button>} {!['dispo', 'manuel'].includes(x.etape) && !(x.etape === 'erreur' && x.version) && <button type="button" disabled={occupe} onClick={() => B!.majChercher()}>{_L('Chercher une mise à jour', 'Check for updates')}</button>}</p>
    <label><input type="checkbox" checked={x.auto} onChange={v => B!.majAuto((v.target as HTMLInputElement).checked)} /> {_L("Chercher automatiquement sur GitHub, au démarrage puis toutes les 6 heures. Rien n'est installé sans ton clic.", 'Check GitHub automatically at startup, then every 6 hours. Nothing is installed without your click.')}</label></section>;
}
/** dernier endroit visité dans chaque module */
const route = (m: Mod) => S.dernier[m.id] || m.menu[0]?.route || '';
function App() {
  const r = useRoute(), [a = '', b = ''] = r.split('/'), moteur = useEngine(), [e, setE] = useState(S.etat), [maj, setMaj] = useState(S.maj);
  useEffect(() => { if (!B) return; const L = [B.surEtat(x => { S.etat = x; setE(x); }), B.surAller(x => { location.hash = '#/' + x; }), B.surMaj(() => { S.maj = true; setMaj(true); })]; return () => L.forEach(f => f()); }, []);
  const ici = e.modules.find(m => m.menu.some(x => x.route === a)), onglet = ici?.menu.find(x => x.route === a), choix = !!B && a === 'modules', cible = ici?.actif ? ici : undefined; if (cible?.page && !S.pages.includes(cible.id)) S.pages.push(cible.id); if (cible) S.dernier[cible.id] = r;
  useEffect(() => { if (a !== 'labo') scrollTo(0, 0); document.title = (ici ? (ici.menu.length > 1 ? loc(onglet!) : loc(ici.nom)) + ' - ' : choix ? 'Modules - ' : '') + _s('t756'); }, [a, b]);
  const basculer = async (m: Mod, oui: boolean) => { S.etat = await B!.activer(m.id, oui); if (!oui) { S.pages = S.pages.filter(x => x !== m.id); delete S.dernier[m.id]; if (m.id in S.charge) { location.reload(); return; } } setE(S.etat); };
  const page = cible?.page, onglets = cible && cible.menu.length > 1 ? [...cible.menu].sort((x, y) => x.ordre - y.ordre) : null;
  return <><a class="skip" href="#main" dangerouslySetInnerHTML={_h('t757')} />
    <nav class="rail" aria-label="Modules"><a class={'logo' + (!ici && !choix ? ' on' : '')} href="#/" aria-current={!ici && !choix ? 'page' : undefined}><svg viewBox="0 0 34 20" width="40" height="24" aria-hidden="true"><path d="M10 10h14" stroke="currentColor" stroke-width="3" /><circle cx="7" cy="10" r="5.5" fill="var(--life)" stroke="currentColor" stroke-width="2" /><circle cx="27" cy="10" r="5.5" fill="var(--mana)" stroke="currentColor" stroke-width="2" /></svg>{_L('Accueil', 'Home')}</a>
      <div class="mods">{e.modules.filter(m => m.actif).map(m => <a href={'#/' + route(m)} class={ici === m ? 'on' : ''} aria-current={ici === m ? 'page' : undefined} title={loc(m.nom)}><Img m={m} rond />{court(m)}</a>)}</div>
      {maj && <button type="button" class="majbtn" onClick={() => B!.relancer()}>{_L('Mise à jour prête : redémarrer', 'Update ready: restart')}</button>}
      {!maj && ['dispo', 'manuel'].includes(e.maj?.etape || '') && <a class="majbtn" href="#/modules">{_L(`Version ${e.maj!.version} disponible`, `Version ${e.maj!.version} available`)}</a>}
      {B && <a class={'outil' + (choix ? ' on' : '')} href="#/modules" aria-current={choix ? 'page' : undefined}><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM14 11v6M11 14h6" /></svg>Modules</a>}<Langues /></nav>
    <div class="scene">{onglets && <header class="top"><b>{loc(cible!.nom)}</b><nav aria-label={loc(cible!.nom)}>{onglets.map(x => <a href={'#/' + x.route} class={a === x.route ? 'on' : ''} aria-current={a === x.route ? 'page' : undefined}>{loc(x)}</a>)}</nav>{moteur.status === 'loading' && a !== 'labo' && <span class="mini-engine" dangerouslySetInnerHTML={_h('t760', num(moteur.progress * 100))} />}</header>}
    <main id="main" hidden={!!page}>{choix ? <Modules e={e} basculer={basculer} /> : cible?.vue ? <Vue key={cible.id} m={cible} a={a} b={b} /> : page ? null : ici ? <article class="page"><h1>{loc(ici.nom)}</h1><p class="lead">{_L("Ce module n'est pas activé.", 'This module is turned off.')}</p><p>{loc(ici.resume)}</p><button type="button" class="primary" onClick={() => basculer(ici, true)}>{_L("L'activer", 'Turn it on')}</button></article> : <Accueil e={e} basculer={basculer} />}</main>
    {S.pages.map(id => { const m = e.modules.find(x => x.id === id); return m?.actif ? <iframe key={id} class="modpage" hidden={cible?.id !== id} src={adresse(m)} title={loc(m.nom)} /> : null; })}</div></>;
}
/** choix des deux langues */
function Langues() {
  const [open, set] = useState(!!(window as any).ETABLI_LANG_OPEN), ref = useRef<HTMLDivElement>(null);
  useEffect(() => { (window as any).ETABLI_LANG_OPEN = open; if (!open) return; const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) set(false); }; addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); }; }, [open]);
  const O: [Lang, string][] = [['fr', 'Français'], ['en', 'English']];
  return <div class="langues" ref={ref}><button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => set(!open)}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="8" /><path d="M2 10h16M10 2c5 5 5 11 0 16M10 2c-5 5-5 11 0 16" /></svg>{_L('Langue', 'Language')}</button>
    {open && <div class="langpop"><div><span>{_L("Langue de l'application", 'App language')}</span><Seg label={_L("Langue de l'application", 'App language')} value={lang.app} options={O} onChange={v => v !== lang.app && setLang({ app: v })} /></div><div><span>{_L('Langue du jeu', 'Game language')}</span><Seg label={_L('Langue du jeu', 'Game language')} value={lang.jeu} options={O} onChange={v => v !== lang.jeu && setLang({ jeu: v })} /></div><p>{_L("Langue du jeu\u00a0: stats, objets, gemmes, passifs, page Calculs. Les deux choix valent pour tous les modules et leurs overlays.", 'Game language: stats, items, gems, passives, Calcs page. Both choices apply to every module and its overlay.')}</p></div>}</div>;
}
const el = document.getElementById('app')!;
document.documentElement.lang = lang.app; B?.langues?.(lang);
W.ETABLI_RESTART = () => { render(null, el); W.ETABLI_BUILD?.subs.clear(); W.ETABLI_MOTEUR?.subs.clear(); S.charge = {}; W.ETABLI_VUES = {}; const s = document.createElement('script'); s.src = 'app.js?' + Date.now(); s.onload = () => s.remove(); document.body.append(s); };
if (!W.ETABLI_ONCE) { el.textContent = ''; W.ETABLI_ONCE = true; } render(<App />, el);
