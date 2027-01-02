// L'app se met-elle à jour toute seule, et reste-t-elle intacte quand ça échoue ? Un faux GitHub local sert une version 9.9.9. Sert avant chaque publication, sous Windows.
//   node maj.js "chemin de Etabli PoE2.exe"                    version empaquetée (elle est modifiée : prendre une copie)
//   node maj.js node_modules/electron/dist/electron ../../bureau/app      depuis les sources (copiées d'abord)
const { spawn, execFileSync } = require('child_process'), p = require('puppeteer-core'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'); const S = ms => new Promise(r => setTimeout(r, ms));
const [exe, src] = process.argv.slice(2).map(x => path.resolve(x)), T = fs.mkdtempSync(path.join(os.tmpdir(), 'etabli-maj-')), D = path.join(T, 'donnees'), WIN = process.platform === 'win32', fautes = [];
const verifier = (nom, ok, detail = '') => { console.log(ok ? 'ok   ' : 'ÉCHEC', nom, ok ? '' : detail); if (!ok) fautes.push(nom); };
let app = path.join(path.dirname(exe), 'resources', 'app'); if (src) { app = path.join(T, 'resources', 'app'); fs.cpSync(src, app, { recursive: true }); }
const RES = path.dirname(app), lireV = d => { try { return JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')).version; } catch { return 'absent'; } }, avant = lireV(app);
/* ce qui doit survivre : notes, réglages, module ajouté à la main */
const notes = path.join(src ? D : path.dirname(exe), 'notes-suivi.json'), NOTES = '{"essai":"à garder"}'; fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(notes, NOTES);
fs.writeFileSync(path.join(D, 'etabli.json'), '{"modules":{"suivi":true,"coffre":' + WIN + ',"rituel":' + WIN + ',"temple":' + WIN + '},"temoin":7}');
const perso = path.join(app, 'modules', 'mien'); fs.mkdirSync(perso); fs.writeFileSync(path.join(perso, 'module.json'), '{"nom":{"fr":"Mien","en":"Mine"},"resume":{"fr":"","en":""},"page":"index.html","menu":[{"route":"mien","fr":"Mien","en":"Mine","ordre":90}]}'); fs.writeFileSync(path.join(perso, 'index.html'), 'mien');
/* la fausse version */
const neuf = path.join(T, 'neuf'), pub = path.join(T, 'pub'); fs.cpSync(app, neuf, { recursive: true }); fs.rmSync(path.join(neuf, 'modules', 'mien'), { recursive: true }); fs.writeFileSync(path.join(neuf, 'package.json'), JSON.stringify({ ...JSON.parse(fs.readFileSync(path.join(neuf, 'package.json'), 'utf8')), version: '9.9.9' }));
const E = require('electron/package.json').version; execFileSync(process.execPath, [path.join(__dirname, '../../bureau/paquet-maj.mjs'), neuf, E, pub], { stdio: 'inherit' });
const fiche = JSON.parse(fs.readFileSync(path.join(pub, 'maj.json'), 'utf8')), bin = fs.readFileSync(path.join(pub, fiche.fichier)); let cas = 'absent';
const FICHES = { ancienne: { ...fiche, version: '0.0.1', fichier: 'maj-0.0.1.bin.gz' }, evasion: { ...fiche, fichiers: [...fiche.fichiers, { chemin: '../../evade.txt', taille: 0, sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' }] }, electron: { ...fiche, electron: '999.0.0' } };
const srv = http.createServer((q, r) => {
  if (cas === 'absent') { r.statusCode = 404; return r.end(); }
  if (q.url === '/maj.json') return r.end(JSON.stringify(FICHES[cas] || fiche));
  if (cas === 'coupe') { r.setHeader('content-length', bin.length); r.write(bin.subarray(0, 1e6)); return setTimeout(() => r.destroy(), 300); }
  if (cas === 'abime') { const b = Buffer.from(bin); b[b.length >> 1] ^= 1; return r.end(b); }
  r.end(bin);
});
let g, b;
async function joindre() { b = g = null; for (let i = 0; i < 80 && !g; i++) { await S(500); try { b = b || await p.connect({ browserURL: 'http://127.0.0.1:9467', defaultViewport: null }); g = (await b.pages()).find(x => /base\/index/.test(x.url())); } catch { b = null; } } if (!g) throw new Error("la fenêtre ne s'ouvre pas"); await g.waitForSelector('.rail', { timeout: 20000 }); }
const texte = () => g.$eval('.majbloc', e => e.innerText.replace(/\s+/g, ' ')), attendre = async (re, ms = 20000) => { let t = ''; for (let i = 0; i < ms / 200 && !re.test(t); i++) { await S(200); try { t = await texte(); } catch { /* page en cours */ } } return t; };
const clic = async re => { for (const h of await g.$$('.majbloc button')) if (re.test(await h.evaluate(e => e.innerText))) return h.click(); throw new Error('bouton absent : ' + re + ' ; ' + await texte()); };
const intact = nom => verifier(nom + ' : app intacte', lireV(app) === avant && !fs.existsSync(path.join(RES, 'app-nouvelle')) && !fs.existsSync(path.join(RES, 'app-prete')) && !fs.existsSync(path.join(RES, 'app-ancienne')), fs.readdirSync(RES).join(' '));
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`;
  const pr = spawn(exe, [...(src ? [app] : []), '--no-sandbox', '--remote-debugging-port=9467'], { cwd: T, env: { ...process.env, ETABLI_DONNEES: D, ETABLI_MAJ_ESSAI: url, ...(src ? { SUIVI_NOTES: notes } : {}) }, stdio: 'ignore' }); pr.on('error', e => { console.error(e); process.exit(1); });
  await joindre(); await g.evaluate(() => { localStorage.setItem('etabli-langues', '{"app":"fr","jeu":"fr"}'); location.hash = '#/modules'; }); await g.reload(); await g.waitForSelector('.majbloc', { timeout: 20000 }); await S(6000); // la recherche automatique part à 5 s
  const CH = /Chercher/, essai = async (c, re, nom) => { cas = c; await clic(CH); const t = await attendre(re); verifier(nom, re.test(t), t); intact(nom); };
  verifier('recherche automatique au démarrage', /GitHub ne répond pas/.test(await texte()), await texte());
  await essai('ancienne', /dernière version/, 'version plus ancienne ignorée');
  await essai('evasion', /abîmé/, 'fiche qui sort du dossier refusée'); verifier('rien écrit ailleurs', !fs.existsSync(path.join(RES, '..', 'evade.txt')) && !fs.existsSync(path.join(RES, '..', '..', 'evade.txt')));
  await essai('electron', /télécharge le zip/, "nouvel Electron : renvoi vers le zip");
  cas = 'abime'; await g.reload(); await g.waitForSelector('.majbloc'); await g.evaluate(() => window.etabli.majChercher()); await attendre(/est disponible/); await g.screenshot({ path: 'maj-dispo.png' }); verifier('annonce dans la barre', /9\.9\.9/.test(await g.$eval('.rail', e => e.innerText)));
  await clic(/^Installer/); let t = await attendre(/abîmé/); verifier('fichier abîmé refusé', /abîmé/.test(t), t); intact('fichier abîmé');
  cas = 'coupe'; await clic(/Réessayer/); await S(400); t = await attendre(/coupée/); verifier('coupure pendant le téléchargement', /coupée/.test(t), t); intact('coupure'); cas = 'bon';
  if (WIN) { const v = spawn('cmd', ['/c', 'ping -n 60 127.0.0.1 >nul'], { cwd: path.join(app, 'base'), stdio: 'ignore' }); await S(800); await clic(/Réessayer/); await S(400); t = await attendre(/Impossible d'écrire/, 30000); verifier('dossier bloqué par un autre programme', /Impossible/.test(t), t); intact('dossier bloqué'); try { execFileSync('taskkill', ['/pid', String(v.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* déjà fini */ } await S(500); verifier("l'app marche encore après l'échec", (await g.$$('.rail .mods a')).length > 1); }
  await clic(/Réessayer/); let v = ''; await S(3000); for (let i = 0; i < 60 && v !== '9.9.9'; i++) { try { await joindre(); v = await g.evaluate(() => window.etabli.etat().version); } catch { /* redémarrage */ } await S(500); }
  verifier('redémarrée en 9.9.9', v === '9.9.9', v); if (v === '9.9.9') { await S(4000); await g.evaluate(() => { location.hash = '#/modules'; }); await S(1000); await g.screenshot({ path: 'maj-faite.png' }); }
  verifier('fichiers en place', lireV(app) === '9.9.9' && lireV(path.join(RES, 'app-ancienne')) === avant && !fs.existsSync(path.join(RES, 'app-nouvelle')), fs.readdirSync(RES).join(' '));
  verifier('contenu identique au paquet', fiche.fichiers.every(x => require('crypto').createHash('sha256').update(fs.readFileSync(path.join(app, x.chemin))).digest('hex') === x.sha256));
  verifier('notes gardées', fs.readFileSync(notes, 'utf8') === NOTES); verifier('réglages gardés', JSON.parse(fs.readFileSync(path.join(D, 'etabli.json'), 'utf8')).temoin === 7); verifier('module ajouté à la main gardé', fs.existsSync(path.join(app, 'modules', 'mien', 'index.html')));
  const m = await g.evaluate(() => window.etabli.etat().modules.map(x => [x.id, x.actif, x.erreur])); verifier('modules sans erreur', m.length === 6 && m.every(x => !x[2]), JSON.stringify(m)); await attendre(/dernière version/); verifier('se sait à jour', /dernière version/.test(await texte()), await texte());
})().catch(e => { console.error('ÉCHEC', e); fautes.push('arrêt'); }).finally(async () => { const j = path.join(D, 'journal.txt'); if (fs.existsSync(j)) console.log('journal :\n' + fs.readFileSync(j, 'utf8').slice(0, 2500)); try { await b.close(); } catch { /* fermée */ } process.exit(fautes.length ? 1 : 0); });
