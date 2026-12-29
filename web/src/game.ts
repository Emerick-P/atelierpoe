/* Mots du jeu : noms et lignes de modificateurs, traduits avec les données officielles. */
import { JFR, useNames } from './i18n';
interface Data { n: Record<string, string>; s: Record<string, [string, number[]]> }
const W = window as any; let D: Data | null = W.ETABLI_FR_DATA || null;
export const gameReady = () => !JFR || !!D;
export async function loadGame() {
  if (!D) { if (!W.ETABLI_FR) await new Promise<void>((ok, ko) => { const s = document.createElement('script'); s.src = 'moteur/jeu-fr.js'; s.onload = () => ok(); s.onerror = () => ko(new Error('moteur/jeu-fr.js')); document.head.append(s); });
    const b = Uint8Array.from(atob(W.ETABLI_FR), c => c.charCodeAt(0)); D = W.ETABLI_FR_DATA = JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); W.ETABLI_FR = ''; }
}
const ROMAN = /^(.*?)( (?:I|II|III|IV|V))$/;
/** nom de gemme, d'objet, de passif, de classe ou d'affixe */
export function gname(s: string): string { if (!JFR || !D || !s) return s; const v = D.n[s]; if (v) return v; const m = s.match(ROMAN); if (m && D.n[m[1]]) return D.n[m[1]] + m[2]; const sb = s.match(/^(.*) (Minion)$/); if (sb && D.n[sb[1]]) return `${D.n[sb[1]]} (créature)`; return s; }
useNames(gname);
const NUM = /[+-]?\(-?\d+(?:\.\d+)?[-–]-?\d+(?:\.\d+)?\)|[+-]?\d+(?:,\d{3})*(?:\.\d+)?/g;
function one(line: string): string | null {
  const nums: string[] = []; const key = line.replace(NUM, m => { nums.push(m); return '#'; }).replace(/\s+/g, ' ').trim().toLowerCase(); const e = D!.s[key]; if (!e) return null;
  const at: Record<number, string> = {}; const fixes: string[] = e[0].replace(/\{\d+\}/g, '').match(/\d+(?:\.\d+)?/g) ?? [];
  /* la phrase française contient parfois un nombre écrit en dur : si la ligne en a un autre, elle reste en anglais plutôt que d'afficher un nombre faux */
  let juste = true; e[1].forEach((k, i) => { if (k >= 0) at[k] = nums[i]; else { const n = nums[i].replace(/^[+-]/, ''); if (n !== '1' && !fixes.includes(n)) juste = false; } }); if (!juste) return null;
  return e[0].replace(/\{(\d+)\}/g, (_, k) => at[+k] ?? '');
}
/** ligne de modificateur ; laissée en anglais si le jeu n'a pas de phrase correspondante */
export function gmod(s: string): string { if (!JFR || !D || !s) return s; const tail = s.match(/ \(Not supported in PoB yet\)$/); const t = tail ? s.slice(0, tail.index) : s; const r = t.split('\n').map(l => one(l) ?? l).join('\n'); return tail ? r + ' (non géré par PoB)' : r; }
/** français -> anglais, pour les modificateurs que l'on tape */
let REV: Map<string, [string, number[]]> | null = null;
const norm = (s: string) => s.normalize('NFC').replace(/[’]/g, "'").replace(/\u00a0/g, ' ').replace(/\s*%/g, '%').replace(/\s+/g, ' ').trim().toLowerCase();
export function toEnglish(line: string): string {
  if (!D) return line; if (!REV) { REV = new Map(); for (const [k, [fr, ord]] of Object.entries(D.s)) { const slots: number[] = []; const f = norm(fr.replace(/\{(\d+)\}|\d+(?:\.\d+)?/g, (_, i) => { slots.push(i === undefined ? -1 : +i); return '#'; })); if (!REV.has(f)) REV.set(f, [k, ord.map(o => o < 0 ? -1 : slots.indexOf(o))]); } }
  const nums: string[] = []; const f = norm(line.replace(/(\d),(\d)/g, '$1.$2').replace(NUM, m => { nums.push(m); return '#'; })); const e = REV.get(f); if (!e || e[1].includes(-1)) return line; let i = 0; return e[0].replace(/#/g, () => nums[e[1][i++]] ?? '#');
}
export const hasFrench = () => !!D;
