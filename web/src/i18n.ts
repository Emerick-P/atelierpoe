/* Deux langues indépendantes : celle de l'application (textes) et celle du jeu (stats, mécaniques, gemmes, objets). */
import TEXTS from './textes.json';
export type Lang = 'fr' | 'en';
const KEY = 'etabli-langues', nav = /^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en';
const read = (): { app: Lang; jeu: Lang } => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v?.app && v?.jeu) return v; } catch { /* stockage indisponible */ } return (window as any).ETABLI_LANG || { app: nav, jeu: nav }; };
export const lang = read();
export const FRA = lang.app === 'fr', JFR = lang.jeu === 'fr';
/** les libellés sont figés au chargement des modules : on relance le script de l'interface, le moteur et le build restent en mémoire */
export function setLang(p: Partial<typeof lang>) { const v = { ...lang, ...p }; (window as any).ETABLI_LANG = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* stockage indisponible */ } (window as any).ETABLI_RESTART(); }

/* terme : français officiel, genre (m, f, mp, fp, v = verbe, a = adjectif), anglais */
type Term = [string, string, string];
export const TERMS: Record<string, Term> = {
  life: ['vie', 'f', 'life'], es: ["bouclier d'énergie", 'm', 'energy shield'], ward: ['sauvegarde runique', 'f', 'runic ward'], armour: ['armure', 'f', 'armour'], eva: ['évasion', 'f', 'evasion'], evar: ["score d'évasion", 'm', 'evasion rating'], evac: ["chances d'éviter", 'fp', 'chance to evade'], acc: ['précision', 'f', 'accuracy'], defl: ['déviation', 'f', 'deflection'], deflr: ['score de déviation', 'm', 'deflection rating'], block: ['blocage', 'm', 'block'], blockc: ['chances de bloquer', 'fp', 'block chance'],
  res: ['résistance', 'f', 'resistance'], ress: ['résistances', 'fp', 'resistances'], eres: ['résistances élémentaires', 'fp', 'elemental resistances'], cres: ['résistance au chaos', 'f', 'chaos resistance'], pen: ['pénétration', 'f', 'penetration'],
  crit: ['touche critique', 'f', 'critical hit'], crits: ['touches critiques', 'fp', 'critical hits'], critc: ['chances de touche critique', 'fp', 'critical hit chance'], critb: ['bonus de dégâts critiques', 'm', 'critical damage bonus'], hitc: ['chances de toucher', 'fp', 'chance to hit'],
  phys: ['physique', 'm', 'physical'], fire: ['feu', 'm', 'fire'], cold: ['froid', 'm', 'cold'], light: ['foudre', 'f', 'lightning'], physd: ['dégâts physiques', 'mp', 'physical damage'], fired: ['dégâts de feu', 'mp', 'fire damage'], coldd: ['dégâts de froid', 'mp', 'cold damage'], lightd: ['dégâts de foudre', 'mp', 'lightning damage'], chaosd: ['dégâts de chaos', 'mp', 'chaos damage'], eled: ['dégâts élémentaires', 'mp', 'elemental damage'], dot: ['dégâts sur la durée', 'mp', 'damage over time'],
  ailment: ['altération', 'f', 'ailment'], ailments: ['altérations', 'fp', 'ailments'], bleed: ['saignement', 'm', 'bleeding'], ignite: ['embrasement', 'm', 'ignite'], shock: ['électrocution', 'f', 'shock'], chill: ['frigorification', 'f', 'chill'], freeze: ['gel', 'm', 'freeze'], elec: ['foudroiement', 'm', 'electrocution'], stun: ['étourdissement', 'm', 'stun'], hstun: ['étourdissement massif', 'm', 'heavy stun'], flam: ['inflammabilité', 'f', 'flammability'], mag: ['amplitude', 'f', 'magnitude'],
  shockv: ['électrocuter', 'v', 'shock'], freezev: ['geler', 'v', 'freeze'], stunv: ['étourdir', 'v', 'stun'], ignitev: ['embraser', 'v', 'ignite'], shocked: ['électrocutée', 'a', 'shocked'], chilled: ['frigorifiée', 'a', 'chilled'], frozen: ['gelée', 'a', 'frozen'], ignited: ['embrasée', 'a', 'ignited'],
  leech: ['drain', 'm', 'leech'], regen: ['régénération', 'f', 'regeneration'], recoup: ['recouvrement', 'm', 'recoup'], rech: ['recharge', 'f', 'recharge'], expo: ['exposition', 'f', 'exposure'], curse: ['malédiction', 'f', 'curse'], curses: ['malédictions', 'fp', 'curses'], abreak: ["bris d'armure", 'm', 'armour break'],
  str: ['force', 'f', 'strength'], dex: ['dextérité', 'f', 'dexterity'], increased: ['augmentation', 'f', 'increased'], reduced: ['réduction', 'f', 'reduced'], more: ['davantage', 'm', 'more'], less: ['perte', 'f', 'less'], minion: ['créature', 'f', 'minion'], minions: ['créatures', 'fp', 'minions'], aspd: ["vitesse d'attaque", 'f', 'attack speed'], cdr: ['vitesse de recharge', 'f', 'cooldown recovery rate'], sth: ["seuil d'étourdissement", 'm', 'stun threshold'], ath: ["seuil d'altération", 'm', 'ailment threshold'], lucky: ['favorables', 'a', 'lucky'],
  mom: ['dégâts retirant du mana avant la vie', 'mp', 'taken from mana before life'], mom2: ['retirent du mana avant la vie', 'v', '« taken from mana before life »'], onslaught: ['assaut', 'm', 'onslaught'], pcharges: ['charges de pouvoir', 'fp', 'power charges'], fcharges: ['charges de frénésie', 'fp', 'frenzy charges'], echarges: ["charges d'endurance", 'fp', 'endurance charges'],
};
const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), VOW = /^[aeiouéèêâîôœ]/i;
let gname: (s: string) => string = s => s; export const useNames = (f: typeof gname) => { gname = f; };
/** {clé} mot du jeu, {Clé} avec majuscule, {le:clé} {du:clé} {au:clé} {un:clé} {de:clé} {ta:clé} avec l'article français accordé */
function term(tok: string): string {
  const m = tok.match(/^(?:(le|du|au|un|de|ta|Le|Du|Un|Ta):)?(.+)$/)!; const [, art, key] = m, lk = key.charAt(0).toLowerCase() + key.slice(1), t = TERMS[key] || TERMS[lk]; if (!t) return gname(key);
  let w = JFR ? t[0] : t[2]; if (!TERMS[key]) w = up(w); if (!art) return w; const g = t[1], p = g.endsWith('p'), f = g.startsWith('f'), v = VOW.test(w), a = art.toLowerCase();
  const r = a === 'le' ? (p ? 'les ' : v ? "l'" : f ? 'la ' : 'le ') : a === 'du' ? (p ? 'des ' : v ? "de l'" : f ? 'de la ' : 'du ') : a === 'au' ? (p ? 'aux ' : v ? "à l'" : f ? 'à la ' : 'au ') : a === 'un' ? (p ? 'des ' : f ? 'une ' : 'un ') : a === 'de' ? (v ? "d'" : 'de ') : p ? 'tes ' : f && !v ? 'ta ' : 'ton ';
  return (art !== a ? up(r) : r) + w;
}
export const terms = (s: string) => s.replace(/\{([^}\d][^}]*)\}/g, (_, t) => term(t));
const cache = new Map<string, string>();
export function raw(id: string): string { let v = cache.get(id); if (v === undefined) { const e = (TEXTS as any)[id]; if (!e) throw new Error('Texte manquant : ' + id); v = terms(FRA ? e[0] : e[1]); cache.set(id, v); } return v; }
/** texte simple */
export const _s = (id: string, ...a: any[]) => a.length ? raw(id).replace(/\{(\d+)\}/g, (_, i) => String(a[+i] ?? '')) : raw(id);
const esc = (s: any) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** texte mis en forme : balises simples et [[chapitre|lien]] */
export const _h = (id: string, ...a: any[]) => ({ __html: raw(id).replace(/\[\[([^|\]]+)\|([^\]]*)\]\]/g, '<a class="ref" href="#/guide/$1">$2</a>').replace(/\{(\d+)\}/g, (_, i) => esc(a[+i])) });
/** terme seul */
export const T = (tok: string) => term(tok);
/** couple français, anglais selon la langue de l'application */
export const L = (fr: string, en: string) => terms(FRA ? fr : en);
/** couple français, anglais selon la langue du jeu */
export const G = (fr: string, en: string) => JFR ? fr : en;
