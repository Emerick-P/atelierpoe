// Premier démarrage, sans aucune donnée : chaque module s'ouvre-t-il, le moteur calcule-t-il ? Sert avant chaque publication, sous Windows.
//   node neuf.js "chemin de Etabli PoE2.exe"          version empaquetée
//   node neuf.js node_modules/electron/dist/electron ../../bureau/app      depuis les sources
const { spawn } = require('child_process'), p = require('puppeteer-core'), fs = require('fs'), os = require('os'), path = require('path'); const S = ms => new Promise(r => setTimeout(r, ms));
const [exe, app] = process.argv.slice(2), D = fs.mkdtempSync(path.join(os.tmpdir(), 'etabli-neuf-')), fautes = [], verifier = (nom, ok, detail = '') => { console.log(ok ? 'ok   ' : 'ÉCHEC', nom, detail); if (!ok) fautes.push(nom); };
const pr = spawn(exe, [...(app ? [app] : []), '--no-sandbox', '--remote-debugging-port=9466'], { env: { ...process.env, ETABLI_DONNEES: D }, stdio: 'ignore' }); pr.on('error', e => { console.error(e); process.exit(1); });
(async () => {
  let b, g; for (let i = 0; i < 80 && !g; i++) { await S(500); try { b = b || await p.connect({ browserURL: 'http://127.0.0.1:9466', defaultViewport: null }); g = (await b.pages()).find(x => /base\/index/.test(x.url())); } catch { /* pas encore prête */ } }
  if (!g) throw new Error("la fenêtre ne s'ouvre pas"); const er = []; g.on('pageerror', e => er.push(e.message)); await g.waitForSelector('.case', { timeout: 20000 });
  verifier('accueil', (await g.$$('.case')).length === 6); await g.screenshot({ path: 'neuf-accueil.png' });
  const texte = f => f.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')), cadre = id => g.frames().find(f => f.url().startsWith(`etabli://${id}/`));
  /* au premier démarrage, l'app suit la langue du système : les modules doivent faire de même */
  const lg = await g.evaluate(() => navigator.language.startsWith('fr') ? 'fr' : 'en'); console.log('langue du système :', lg);
  for (const [id, nom, deux] of [['craft', /^Craft/, { fr: /Assistant de craft/i, en: /Crafting assistant/i }], ['suivi', /Suivi Campagne|Campaign Tracker/, { fr: /Afficher l'overlay|Masquer l'overlay/, en: /(Show|Hide) the overlay/ }], ['coffre', /Valeur du coffre|Stash value/, { fr: /Par page du coffre/i, en: /By stash page/i }], ['rituel', /Prix de Ritual|Ritual prices/, { fr: /Dernière offre lue/i, en: /Last offer read/i }], ['temple', /Temple d'Atziri|Atziri's Temple/, { fr: /Ce tour/, en: /This turn/ }]]) {
    await g.evaluate(() => { location.hash = '#/'; }); await g.waitForSelector('.case'); await S(500);
    for (const h of await g.$$('.case')) if (nom.test((await h.evaluate(e => e.innerText)).trim())) { await h.click(); break; }
    const attendu = deux[lg]; let t = ''; for (let i = 0; i < 30 && !attendu.test(t); i++) { await S(500); try { t = await texte(cadre(id)); } catch { /* en chargement */ } }
    verifier(id, attendu.test(t), t.slice(0, 260)); await g.screenshot({ path: `neuf-${id}.png` });
  }
  /* sous Windows : les lecteurs d'écran du Rituel et du Temple (PowerShell) doivent se compiler et tourner, même sans le jeu */
  if (process.platform === 'win32') { await S(15000); for (const id of ['rituel', 'temple']) { const t = await texte(cadre(id)); verifier(id + ', lecteur d\'écran', /En attente de Path of Exile 2|Waiting for Path of Exile 2/.test(t), t.slice(0, 500)); } }
  await g.evaluate(() => { location.hash = '#/labo'; }); await g.waitForSelector('.presets button', { timeout: 60000 }); await g.evaluate(() => document.querySelectorAll('.presets button')[0].click()); await g.waitForSelector('.labhead', { timeout: 90000 });
  const l = await g.$eval('.labhead', e => e.innerText.replace(/\s+/g, ' ')); verifier('builds, moteur PoB', /DPS \d/.test(l) && !/NaN|undefined/.test(l), l.slice(0, 260)); await g.screenshot({ path: 'neuf-builds.png' });
  await S(3000); const j = path.join(D, 'journal.txt'), n = fs.existsSync(j) ? fs.readFileSync(j, 'utf8') : ''; verifier('journal des pannes vide', !n, n.slice(0, 1200)); verifier('aucune erreur de page', !er.length, er.join(' ; ').slice(0, 600));
})().catch(e => { console.error('ÉCHEC', e); fautes.push('arrêt'); }).finally(() => { pr.kill(); process.exit(fautes.length ? 1 : 0); });
