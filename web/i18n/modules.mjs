/* Noms et phrases officiels français des modules autonomes, tirés de gamefr.json (données du jeu 1.0.1).
   À relancer quand gamefr.json, les données du Craft ou les textes du Suivi changent :  node web/i18n/modules.mjs
   Écrit bureau/modules/craft/fr.js, coffre/noms-fr.json et suivi/fr.js. Ce qui n'a pas de traduction officielle est listé et reste en anglais. */
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const R = path.resolve(import.meta.dirname, '../..'), M = R + '/bureau/modules', F = JSON.parse(fs.readFileSync(R + '/web/i18n/gamefr.json', 'utf8')), require = createRequire(import.meta.url);
const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1));
const dire = (qui, L) => console.log(`${qui} : ${L.length} sans traduction officielle${L.length ? '\n  ' + L.join('\n  ') : ''}`);

/* ---------- Craft ---------- */
const g = {}; for (const f of ['donnees.js', 'objets.js']) new Function('self', fs.readFileSync(`${M}/craft/${f}`, 'utf8'))(g);
const { CRAFT_DONNEES: D, CRAFT_OBJETS: O } = g, NUM = /([+-]?)(\([\d.]+-[\d.]+\)|#|\d+(?:\.\d+)?)/g;
/** phrase anglaise -> modèle français ; # devient {rang}, les autres nombres restent. Rien si un nombre fixe de la phrase française ne colle pas. */
function phrase(line, rang) {
  const nb = [], key = line.replace(NUM, (_, s, x) => { nb.push(s + (x === '#' ? `{${rang.n++}}` : x)); return '#'; }).replace(/\s+/g, ' ').trim().toLowerCase(), e = F.s[key]; if (!e) return null;
  const at = {}; let ok = true; e[1].forEach((k, i) => { if (k >= 0) at[k] = nb[i]; else if (nb[i].replace(/^\+/, '') !== '1' && !e[0].includes(nb[i].replace(/^\+/, ''))) ok = false; });
  return ok ? e[0].replace(/\{(\d+)\}/g, (_, k) => at[+k] ?? '') : null;
}
const manque = new Set(), textes = {}, impl = {}, noms = {};
for (const m of D.mods.mods) { const rang = { n: 0 }; textes[m.text] ??= m.text.split('\n').map(l => { const n0 = rang.n, f = phrase(l, rang); if (f) return f; manque.add(l); rang.n = n0; return l.replace(/#/g, () => `{${rang.n++}}`); }).join('\n'); }
/* « Grants Skill » : l'aptitude a un nom officiel, la ligne de l'objet n'est pas dans les données */
const APT = /^((?:\{variant:\d+\})?)Grants Skill: (?:Level (\([\d-]+\)) )?(.+)$/;
for (const b of Object.values(O.bases).flat()) if (b[2]) impl[b[2]] = b[2].split('\n').map(l => {
  const a = l.match(APT); if (a) { const n = F.n[a[3]]; if (!n) manque.add(l); return `${a[1]}Octroie l'Aptitude ${n || a[3]}${a[2] ? ` (Niveau ${a[2].slice(1, -1)})` : ''}`; }
  const f = phrase(l, { n: 0 }); if (!f) manque.add(l); return f || l; }).join('\n');
const court = n => n.replace(/^Perfect (?=Essence)/, ''), omen = id => id.replace(/^Omen(of)?(the)?/, (_, o, t) => 'Omen ' + (o ? 'of ' : '') + (t ? 'the ' : '')).replace(/([a-z])([A-Z])/g, '$1 $2');
const veut = new Set([...Object.values(O.bases).flat().map(b => b[0]), ...Object.keys(O.art), ...Object.keys(D.sheet.omens).map(omen), ...D.mods.mods.filter(m => /essence/.test(m.source)).flatMap(m => m.tiers.map(t => t.name))]);
for (const n of veut) { if (/^\[DNT/.test(n)) continue; const k = F.n[n] ? n : F.n[court(n)] ? court(n) : n.replace(/Runebinders/, "Runebinder's").replace(/Runefathers/, "Runefather's"); if (F.n[k]) noms[k] = F.n[k]; else manque.add(n); }
for (const n of ['Evasion Rating', 'Energy Shield', 'Physical Damage', 'Critical Hit Chance', 'Block Chance', 'Forgemarks']) noms[n] = F.n[n];
fs.writeFileSync(M + '/craft/fr.js', '/* Noms et phrases officiels français. Produit par web/i18n/modules.mjs, ne pas modifier à la main. */\nself.CRAFT_FR=' + JSON.stringify({ m: sorted(textes), i: sorted(impl), n: sorted(noms) }) + ';\n');
dire('Craft', [...manque].sort());

/* ---------- Coffre : tout ce qui se range dans les onglets lus ou se vend sur les pages de prix utilisées ---------- */
const ids = new Set(Object.keys(JSON.parse(fs.readFileSync(M + '/coffre/icones.json', 'utf8')).icones).map(x => x.split('@')[0])), slug = n => n.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const GENRE = /\b(Orb|Orbs|Shard|Splinter|Essence|Rune|Idol|Soul Core|Omen|Liquid|Catalyst|Alloy|Fragment|Gaze|Thesis|Saga|Logbook|Simulacrum|Breachstone|Infuser|Scroll|Whetstone|Scrap|Bauble|Prism|Etcher|Mirror|Forgemark|Forgemarks|Jawbone|Rib|Collarbone|Cranium|Vertebrae|Artifact|Coinage|Verisium|Invitation|Key|Fate|Bloodvial|Triskelion|Emergent|Carved|Distilled|Precursor|Tablet|Waystone|Lock)\b/;
const co = {}; for (const [k, v] of Object.entries(F.n)) if (ids.has(slug(k)) || GENRE.test(k) && !/^(Random|Runed|Runemastered|Runeforged)|<<|Mastery|Support/.test(k)) co[k] = v;
/* noms de poe.ninja que ni les icônes ni GENRE n'attrapent (relevé du 2026-12-29) */
for (const k of ['Vaal Siphoner', 'Origin Core', 'Perfect Flux', 'Thaumaturgic Flux']) if (F.n[k]) co[k] = F.n[k];
for (const [k, v] of Object.entries(F.n)) if (/ (Gold|Thread|Hide|Resin|Iron|Oil|Bloodstone|Signet|Ore|Flux)$/.test(k)) co[k] = v;
fs.writeFileSync(M + '/coffre/noms-fr.json', JSON.stringify(sorted(co)) + '\n');
const la = new Set(Object.keys(co).map(slug)); console.log('Coffre :', Object.keys(co).length, 'noms'); dire('Coffre, icônes connues (les abrégés comme « alch » sont reconnus par leur nom complet)', [...ids].filter(x => !la.has(x)));

/* ---------- Suivi : les termes entre accolades de textes.js, les zones et les personnages ---------- */
if (fs.existsSync(M + '/suivi/textes.js')) {
  const T = require(M + '/suivi/textes.js'), Z = fs.existsSync(R + '/web/i18n/zonesfr.json') ? JSON.parse(fs.readFileSync(R + '/web/i18n/zonesfr.json', 'utf8')) : {}, su = {}, sans = [];
  for (const t of T.termes(require(M + '/suivi/core.js'))) { const v = Z[t] || F.n[t]; if (v) su[t] = v; else sans.push(t); }
  Object.assign(su, Z._classes); fs.writeFileSync(M + '/suivi/fr.js', '/* Noms officiels français. Produit par web/i18n/modules.mjs, ne pas modifier à la main. */\n"use strict";\n(typeof self!=="undefined"?self:globalThis).SUIVI_FR=' + JSON.stringify(sorted(su)) + ';\n'); dire('Suivi', sans.sort());
}
