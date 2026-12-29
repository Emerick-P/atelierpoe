// Fabrique ce que l'app télécharge pour se mettre à jour : maj.json (fiche) et maj-X.Y.Z.bin.gz (tous les fichiers de resources/app, à la suite).
//   node bureau/paquet-maj.mjs <dossier app> <version d'Electron> <dossier de sortie>
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import crypto from 'crypto';
const [app, electron, sortie] = process.argv.slice(2), sha = b => crypto.createHash('sha256').update(b).digest('hex');
if (!app || !/^\d+\.\d+\.\d+$/.test(electron || '') || !sortie) { console.error("node paquet-maj.mjs <dossier app> <version d'Electron> <sortie>"); process.exit(1); }
const version = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8')).version, fichiers = [], L = [];
const lire = d => { for (const x of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const f = path.join(d, x.name); if (x.isDirectory()) { lire(f); continue; } const b = fs.readFileSync(f); fichiers.push({ chemin: path.relative(app, f).split(path.sep).join('/'), taille: b.length, sha256: sha(b) }); L.push(b); } };
lire(app); const gz = zlib.gzipSync(Buffer.concat(L), { level: 9 }), fichier = `maj-${version}.bin.gz`;
fs.mkdirSync(sortie, { recursive: true }); fs.writeFileSync(path.join(sortie, fichier), gz);
fs.writeFileSync(path.join(sortie, 'maj.json'), JSON.stringify({ format: 1, version, electron, fichier, taille: gz.length, sha256: sha(gz), fichiers }));
console.log(fichier, (gz.length / 1e6).toFixed(1), 'Mo,', fichiers.length, 'fichiers');
