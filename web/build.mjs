/* Construit l'application dans ../dist (aucun serveur nécessaire : tout s'ouvre depuis index.html) */
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
const D = '../dist', ENG = '../engine';
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D + '/moteur', { recursive: true });
const BUR = '../bureau', MODS = fs.readdirSync(BUR + '/modules'), fiche = id => { const f = JSON.parse(fs.readFileSync(`${BUR}/modules/${id}/module.json`, 'utf8')); return { ...f, image: fs.existsSync(`${BUR}/images/${id}.webp`), imageModule: f.image }; }, rang = m => Math.min(...m.menu.map(x => x.ordre));
const opt = { bundle: true, minify: true, format: 'iife', target: 'chrome100', jsx: 'automatic', jsxImportSource: 'preact', loader: { '.xml': 'text', '.woff2': 'dataurl', '.woff': 'empty' }, legalComments: 'none' };
/* version navigateur : les modules sans service */
const LISTE = MODS.map(id => ({ id, ...fiche(id) })).filter(m => !m.service).sort((a, b) => rang(a) - rang(b));
await esbuild.build({ ...opt, entryPoints: { app: 'src/base.tsx' }, outdir: D, define: { ETABLI_LISTE: JSON.stringify(LISTE) } });
for (const id of LISTE.map(m => m.id)) { fs.mkdirSync(`${D}/modules/${id}`, { recursive: true }); fs.cpSync(`${BUR}/modules/${id}`, `${D}/modules/${id}`, { recursive: true }); }
await esbuild.build({ ...opt, entryPoints: { vue: 'src/vue-builds.tsx' }, outdir: `${D}/modules/labo` }); fs.cpSync(BUR + '/images', D + '/images', { recursive: true });
fs.mkdirSync(D + '/modules/labo/moteur');
fs.writeFileSync(D + '/index.html', `<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>L'Établi PoE 2</title>\n<link rel="icon" href="icone.svg">\n<link rel="stylesheet" href="app.css">\n</head>\n<body>\n<div id="app"><p style="padding:2rem">Chargement…</p></div>\n<noscript>Active JavaScript pour utiliser l'application.</noscript>\n<script src="app.js"></script>\n</body>\n</html>\n`);
fs.writeFileSync(D + '/icone.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34"><rect width="34" height="34" rx="6" fill="#16201f"/><path d="M10 17h14" stroke="#d8a658" stroke-width="4"/><circle cx="9" cy="17" r="6" fill="#d4574a" stroke="#d8a658" stroke-width="2"/><circle cx="25" cy="17" r="6" fill="#5b7fe0" stroke="#d8a658" stroke-width="2"/></svg>`);
/* mots français officiels du jeu */
fs.writeFileSync(D + '/moteur/jeu-fr.js', 'window.ETABLI_FR=' + JSON.stringify(zlib.gzipSync(fs.readFileSync('i18n/gamefr.json'), { level: 9 }).toString('base64')) + ';');
/* données PoB : index + fichiers, gzip */
const files = []; const walk = d => { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(p); } };
const root = ENG + '/build/pob'; walk(root);
const skip = /(^|\/)(s|t1|boot_t)\.lua$/; const keep = files.filter(f => !skip.test(f.slice(root.length + 1)) && f.endsWith('.lua'));
for (const f of ['boot.lua', 'api.lua', 'start.lua', 'families.lua']) fs.copyFileSync(`${ENG}/${f}`, `${root}/${f}`);
const uniq = [...new Set([...keep, ...['boot.lua', 'api.lua', 'start.lua', 'families.lua'].map(f => path.join(root, f))])]; const bufs = uniq.map(f => fs.readFileSync(f));
const index = Buffer.from(JSON.stringify(uniq.map((f, i) => [path.relative(root, f), bufs[i].length]))); const head = Buffer.alloc(4); head.writeUInt32LE(index.length);
const pack = zlib.gzipSync(Buffer.concat([head, index, ...bufs]), { level: 9 });
const e = { js: fs.readFileSync(ENG + '/build/engine.js', 'utf8'), wasm: fs.readFileSync(ENG + '/build/engine.wasm').toString('base64'), pack: pack.toString('base64'), worker: fs.readFileSync('src/worker.js', 'utf8') };
fs.writeFileSync(D + '/modules/labo/moteur/moteur-pob.js', 'window.ETABLI_ENGINE=' + JSON.stringify(e) + ';');
for (const f of fs.readdirSync(D)) console.log(f, (fs.statSync(D + '/' + f).size / 1e6).toFixed(2)); console.log('moteur', (fs.statSync(D + '/modules/labo/moteur/moteur-pob.js').size / 1e6).toFixed(2), 'Mo,', uniq.length, 'fichiers');

/* version bureau : socle Electron + base + tous les modules */
const A = '../bureau/app'; fs.rmSync(A, { recursive: true, force: true }); fs.cpSync(BUR + '/socle', A, { recursive: true }); fs.mkdirSync(A + '/base'); fs.mkdirSync(A + '/modules');
for (const f of fs.readdirSync(D)) if (f !== 'modules') fs.cpSync(`${D}/${f}`, `${A}/base/${f}`, { recursive: true });
fs.cpSync(BUR + '/modules', A + '/modules', { recursive: true }); fs.cpSync(D + '/modules/labo', A + '/modules/labo', { recursive: true }); fs.copyFileSync(BUR + '/icone.png', A + '/base/icone.png');
