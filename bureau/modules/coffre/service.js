"use strict";
/* Valeur du coffre, partie système. capture.ps1 copie la zone du coffre, lecture.js la lit, ce fichier compte et affiche.
   Le socle fournit ctx (voir MODULES.md). */
const { net, nativeImage, screen } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs"), path = require("path");
const L = require("./lecture.js"), { onglets: ONGLETS, types: TYPES } = require("./onglets.json");

const API = "https://poe.ninja/poe2/api/economy/", FRAICHEUR = 30 * 60e3, Z = L.ZONE, HAUT = 930; /* overlay : la zone lue + la barre du total */
const REGLAGES = { overlay: true, seuil: 1, faible: true, ligue: "", touche: "Control+Alt+V" };

module.exports = async function demarrer(ctx) {
let fini = false;
/* textes de la page : toujours [français, anglais], c'est elle qui choisit. Noms d'objets : langue du jeu, sinon l'anglais de poe.ninja. */
const erreur = (fr, en) => Object.assign(new Error(fr), { en });
let NOMS = null; const nomFr = n => { NOMS ||= require("./noms-fr.json"); const m = n.match(/^(.+) \(Level (\d+)\)$/); return NOMS[n] || (m && NOMS[m[1]] ? `${NOMS[m[1]]} (niveau ${m[2]})` : n); }, nomJeu = n => ctx.langues.jeu === "fr" ? nomFr(n) : n, nomOnglet = o => o.nom[ctx.langues.jeu];

/* ---------- données ---------- */
const fichier = path.join(ctx.donnees, "coffre.json");
const neuf = () => ({ debut: Date.now(), loot: 0, marche: 0 });
let d = { reglages: { ...REGLAGES }, cases: {}, autres: {}, appris: {}, prix: null, session: neuf(), journal: [], pos: {} };
try { const x = JSON.parse(fs.readFileSync(fichier, "utf8")); d = { ...d, ...x, reglages: { ...REGLAGES, ...x.reglages } }; }
catch (e) { if (e.code !== "ENOENT") try { fs.renameSync(fichier, fichier + ".illisible"); } catch {} }
let aEcrire = null;
function ecrire() { clearTimeout(aEcrire); aEcrire = null; try { fs.writeFileSync(fichier + ".tmp", JSON.stringify(d)); fs.renameSync(fichier + ".tmp", fichier); } catch (e) { ctx.noter(e); } }
const garder = () => { if (!aEcrire) aEcrire = setTimeout(ecrire, 1500); };
const appris = {}; const relire = () => { for (const k in appris) delete appris[k]; for (const k in d.appris) appris[k] = { id: d.appris[k].id, v: L.normer(Buffer.from(d.appris[k].v, "base64")) }; }; relire();

/* ---------- prix : tout est compté en Divine ---------- */
const etat = { capture: "attente", detail: "", prix: "" };
let ligues = [], enCours = false;
async function json(u) { const r = await net.fetch(API + u); if (!r.ok) throw erreur("réponse " + r.status, "answer " + r.status); return r.json(); }
async function chercherPrix(force) {
  if (enCours || fini || (!force && d.prix && d.prix.types === TYPES.join() && Date.now() - d.prix.lu < FRAICHEUR)) return;
  enCours = true; etat.prix = ["Lecture des prix…", "Reading prices…"]; pousser();
  try {
    const l = await json("leagues"); if (!Array.isArray(l) || !l.length) throw erreur("liste des ligues vide", "empty league list");
    ligues = l.map(x => x.id); const ligue = ligues.includes(d.reglages.ligue) ? d.reglages.ligue : ligues[0];
    const p = {}; let ex = 0;
    for (const type of TYPES) {
      const x = await json(`exchange/current/overview?league=${encodeURIComponent(ligue)}&type=${type}`);
      if (x.core?.primary !== "divine" || !(x.core.rates?.exalted > 0)) throw erreur("pas assez d'échanges dans la ligue " + ligue + " pour donner des prix en Divine", "not enough trades in the " + ligue + " league to give prices in Divine");
      ex = x.core.rates.exalted; const noms = new Map(x.items.map(i => [i.id, i.name]));
      for (const q of x.lines) if (q.primaryValue > 0) p[q.id] = { nom: noms.get(q.id) || q.id, v: q.primaryValue, vol: q.volumePrimaryValue / q.primaryValue };
    }
    if (fini) return;
    const a = d.prix;
    if (a && a.ligue === ligue) for (const c of Object.values(d.cases)) if (c.n && a.p[c.id] && p[c.id]) d.session.marche += c.n * (p[c.id].v - a.p[c.id].v);
    if (a && a.ligue !== ligue) { /* chaque ligue a son coffre */
      d.autres[a.ligue] = d.cases; d.cases = d.autres[ligue] || {}; delete d.autres[ligue];
      d.session = neuf(); d.journal = []; vues.clear(); attente = {}; inconnus = {};
    }
    d.prix = { ligue, lu: Date.now(), types: TYPES.join(), ex, p }; etat.prix = ""; garder();
  } catch (e) { etat.prix = ["Les prix n'ont pas pu être lus sur poe.ninja (" + e.message + ")." + (d.prix ? " Les derniers prix connus sont gardés." : ""), "Prices could not be read from poe.ninja (" + (e.en || e.message) + ")." + (d.prix ? " The last known prices are kept." : "")]; }
  finally { enCours = false; pousser(); peindre(); }
}
const prixDe = id => d.prix?.p[id] || null;
const valeur = c => (c.n && prixDe(c.id) ? c.n * prixDe(c.id).v : 0);
const total = () => Object.values(d.cases).reduce((s, c) => s + valeur(c), 0);

/* ---------- lecture ---------- */
const vues = new Set(); /* cases déjà lues depuis le démarrage : la première lecture est un point de départ, pas un gain */
let attente = {}, image = null, trouve = null, derniere = [], rates = 0, prochaine = 0, inconnus = {};
const cle = (o, c, i) => `${o.id}/${c.libre === undefined ? i : "l" + c.libre}`;
function analyser(o) {
  const r = L.lire(image.im, o, trouve, appris); derniere = r; let change = false, encore = false;
  r.forEach((c, i) => {
    const k = cle(o, c, i);
    if (c.inconnu && c.n) { const x = inconnus[k]; if (!x || L.ressemble(L.normer(x.v), L.normer(c.empreinte)) < .9) { inconnus[k] = { v: c.empreinte, img: vignette(c), n: c.n }; change = true; } else if (x.n !== c.n) { x.n = c.n; change = true; } }
    else if (c.n !== null && inconnus[k]) { delete inconnus[k]; change = true; }
    if (c.n === null) { delete attente[k]; return; }
    const id = c.inconnu ? "?" : c.id, a = d.cases[k];
    if (a && a.n === c.n && (a.id === id || !c.n)) { a.t = Date.now(); vues.add(k); delete attente[k]; return; }
    const s = id + ":" + c.n; if (attente[k] !== s) { attente[k] = s; encore = true; return; } /* deux lectures identiques avant de compter */
    delete attente[k]; noterCase(k, id, c.n); change = true;
  });
  if (change) { garder(); pousser(); }
  return encore;
}
function noterCase(k, id, n) {
  const a = d.cases[k] || { id: null, n: 0 };
  if (vues.has(k)) for (const [x, q] of a.id === id || !n || !a.n ? [[n ? id : a.id, n - a.n]] : [[a.id, -a.n], [id, n]]) {
    const p = prixDe(x); if (!q || !p) continue;
    d.session.loot += q * p.v; d.journal.unshift({ t: Date.now(), id: x, q, v: q * p.v }); d.journal.length = Math.min(d.journal.length, 60);
  }
  vues.add(k); d.cases[k] = { id: n ? id : a.id, n, t: Date.now() };
}
function vignette(c) {
  const { px, w, h } = image, k = w / Z.w, n = Math.round(L.COTE * k), x0 = Math.round((c.x - Z.x) * k), y0 = Math.round((c.y - Z.y) * k), b = Buffer.alloc(n * n * 4, 255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (y0 + y < h && x0 + x < w) for (let i = 0; i < 3; i++) b[(y * n + x) * 4 + i] = px[((y0 + y) * w + x0 + x) * 3 + i];
  return nativeImage.createFromBitmap(b, { width: n, height: n }).toDataURL();
}
function recu(t, px) {
  if (fini) return;
  if (t.etat === 0) { trouve = null; attente = {}; montrer(false); return dire("attente"); }
  if (t.etat === 2 && !image) return;
  const res = t.w + "x" + t.h;
  if (t.etat === 1) { image = { ...t, px, w: t.rw, h: t.rh, im: L.preparer(px, t.rw, t.rh, 3, t.methode > 0) }; }
  else if (trouve) { analyser(trouve.onglet); peindre(); return; }
  /* on teste l'onglet affiché juste avant, puis tous les autres à la position connue. La recherche complète, plus lente, est rare. */
  const complet = Date.now() >= prochaine; if (complet) prochaine = Date.now() + (d.pos[res] ? 15000 : 3000);
  const q = L.reperer(image.im, ONGLETS, trouve || d.pos[res], complet);
  if (!q) { if (trouve && ++rates < 2) return; trouve = null; attente = {}; montrer(false); return dire("ferme"); }
  rates = 0; if (!d.pos[res] || d.pos[res].dx !== q.dx || d.pos[res].dy !== q.dy) { d.pos[res] = { dx: q.dx, dy: q.dy }; garder(); }
  if (trouve && trouve.onglet !== q.onglet) attente = {};
  trouve = q; analyser(q.onglet); dire("lit", ["Lecture de l'onglet " + nomOnglet(q.onglet) + ".", "Reading the " + nomOnglet(q.onglet) + " tab."]); placer(t); peindre(); montrer(true);
}
function dire(x, detail = "") { if (etat.capture !== x || String(etat.detail) !== String(detail)) { etat.capture = x; etat.detail = detail; pousser(); } }

/* ---------- capture : un petit programme PowerShell, relancé s'il s'arrête ---------- */
let proc = null, essais = 0, relance = null;
function capturer() {
  if (fini) return;
  if (process.env.COFFRE_ESSAI) return essai();
  if (process.platform !== "win32") return dire("erreur", ["La lecture de l'écran ne marche que sous Windows.", "Screen reading only works on Windows."]);
  let tampon = [], taille = 0, tete = null, plainte = "", recus = 0;
  const prendre = n => { const b = tampon.length === 1 ? tampon[0] : Buffer.concat(tampon, taille); tampon = b.length > n ? [b.subarray(n)] : []; taille = b.length - n; return b.subarray(0, n); };
  const p = proc = spawn(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe"),
    ["-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "capture.ps1"), Z.x, Z.y, Z.w, Z.h].map(String), { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  p.stderr.on("data", x => { plainte = (plainte + x).slice(-1500); });
  p.stdout.on("data", ctx.protege(x => {
    if (proc !== p) return; tampon.push(x); taille += x.length;
    for (;;) {
      if (!tete) {
        if (taille < 36) return; const b = prendre(36), v = i => b.readInt32LE(i * 4);
        if (v(0) !== 0x46464F43) { plainte = "réponse illisible du lecteur d'écran"; p.kill(); return; }
        tete = { etat: v(1), x: v(2), y: v(3), w: v(4), h: v(5), rw: v(6), rh: v(7), methode: v(8) };
      }
      const n = tete.etat === 1 ? tete.rw * tete.rh * 3 : 0; if (taille < n) return;
      const px = n ? Buffer.from(prendre(n)) : null, t = tete; tete = null; if (++recus > 20) essais = 0; recu(t, px);
    }
  }));
  const fin = ctx.protege(e => {
    if (proc !== p) return; proc = null; if (fini) return; montrer(false);
    ctx.noter("lecteur d'écran arrêté : " + (e && e.message || plainte || e));
    if (++essais > 3) return dire("erreur", ["Le lecteur d'écran ne démarre pas. ", "The screen reader does not start. "].map(t => t + (e && e.message || plainte).toString().trim().slice(0, 300)));
    relance = setTimeout(capturer, 3000 * essais);
  });
  p.on("error", fin); p.on("exit", fin);
}
/* essai sans le jeu : COFFRE_ESSAI = fichier de pixels de la zone, 890 x 860, 3 octets par pixel */
function essai() { relance = setInterval(ctx.protege(() => recu({ etat: 1, x: 0, y: 0, w: 2560, h: 1440, rw: Z.w, rh: Z.h, methode: 0 }, fs.readFileSync(process.env.COFFRE_ESSAI))), 400); }

/* ---------- overlay ---------- */
let over = null, visible = false, pret = false, dernierRect = "";
function fabriquer() {
  over = ctx.fenetre({ width: 400, height: 400, show: false, frame: false, transparent: true, hasShadow: false, skipTaskbar: true, focusable: false, fullscreenable: false, maximizable: false, minimizable: false, resizable: false, title: "Overlay Coffre PoE2" }, "overlay.html");
  over.setAlwaysOnTop(true, "screen-saver"); over.setIgnoreMouseEvents(true);
  over.webContents.on("did-finish-load", () => { pret = true; peindre(); });
}
function placer(t) {
  const k = t.h / 1440, r = { x: t.x + Math.round(Z.x * k), y: t.y + Math.round(Z.y * k), width: Math.round(Z.w * k), height: Math.round(HAUT * k) }, s = JSON.stringify(r);
  if (s === dernierRect || !over || over.isDestroyed()) return; dernierRect = s;
  over.setBounds(screen.screenToDipRect ? screen.screenToDipRect(null, r) : r);
}
function montrer(v) {
  v = v && d.reglages.overlay; if (v === visible || !over || over.isDestroyed()) return; visible = v;
  if (v) { over.showInactive(); over.setAlwaysOnTop(true, "screen-saver"); } else over.hide();
}
function peindre() {
  if (!pret || !trouve || !image) return; const o = trouve.onglet;
  const cases = derniere.map((c, i) => { const m = d.cases[cle(o, c, i)]; if (!m || !m.n) return null; const p = prixDe(m.id), v = valeur(m);
    if (c.inconnu) return { x: c.x - Z.x, y: c.y - Z.y, h: c.h || L.COTE, w: c.w || L.COTE, inconnu: true };
    return p && v * d.prix.ex >= d.reglages.seuil ? { x: c.x - Z.x, y: c.y - Z.y, h: c.h || L.COTE, w: c.w || L.COTE, v, vol: d.reglages.faible ? p.vol : 1e9, doute: c.n === null } : null; }).filter(Boolean);
  ctx.envoyer("overlay", { k: image.w / Z.w, cases, total: total(), nom: nomOnglet(o), sous: Object.entries(d.cases).reduce((s, [k, c]) => s + (k.startsWith(o.id + "/") ? valeur(c) : 0), 0), ex: d.prix?.ex || 0, session: d.session.loot + d.session.marche });
}
function basculer() { d.reglages.overlay = !d.reglages.overlay; if (!d.reglages.overlay) montrer(false); garder(); pousser(); menu(); }
function menu() { ctx.menu = [{ label: ctx.langues.app === "fr" ? "Afficher les prix en jeu" : "Show prices in game", type: "checkbox", checked: d.reglages.overlay, click: ctx.protege(basculer) }]; ctx.majMenu(); }

/* ---------- page ---------- */
let envoi = null;
const pousser = () => { if (!envoi) envoi = setTimeout(ctx.protege(() => { envoi = null; if (!fini) ctx.envoyer("etat", photo()); }), 120); };
function photo() {
  const par = {}; let lu = 0, vu = 0;
  for (const c of Object.values(d.cases)) { vu = Math.max(vu, c.t); lu++; if (!c.n || c.id === "?" || c.id === "ignore") continue; const x = par[c.id] ||= { id: c.id, n: 0 }; x.n += c.n; }
  const lignes = Object.values(par).map(x => { const p = prixDe(x.id); return { ...x, nom: p ? nomJeu(p.nom) : x.id, u: p?.v || 0, vol: p?.vol ?? null, v: p ? x.n * p.v : 0 }; }).sort((a, b) => b.v - a.v);
  const onglets = ONGLETS.map(o => { const l = Object.entries(d.cases).filter(([k]) => k.startsWith(o.id + "/")).map(([, c]) => c); return { nom: nomOnglet(o), v: l.reduce((s, c) => s + valeur(c), 0), t: l.reduce((m, c) => Math.max(m, c.t), 0) }; });
  return { onglets, etat, reglages: d.reglages, total: total(), ex: d.prix?.ex || 0, ligue: d.prix?.ligue || "", prixLu: d.prix?.lu || 0, ligues, vu, lu, lignes, session: d.session,
    journal: d.journal.slice(0, 20).map(j => ({ ...j, nom: prixDe(j.id) ? nomJeu(prixDe(j.id).nom) : j.id })), inconnus: Object.entries(inconnus).map(([k, x]) => ({ k, img: x.img, n: x.n })),
    ignores: Object.keys(d.appris).length, noms: d.prix ? Object.entries(d.prix.p).map(([id, p]) => [id, nomJeu(p.nom)]).sort((a, b) => a[1].localeCompare(b[1])) : [], raccourci: raccourciOk };
}
ctx.repondre("etat", photo);
ctx.recevoir("regler", (e, k, v) => {
  if (k === "overlay") return basculer();
  if (k === "seuil") d.reglages.seuil = Math.min(1e5, Math.max(0, +v || 0)); else if (k === "faible") d.reglages.faible = !!v;
  else if (k === "ligue" && ligues.includes(v)) { d.reglages.ligue = v; chercherPrix(true); } else return;
  garder(); pousser(); peindre();
});
ctx.recevoir("prix", () => chercherPrix(true));
ctx.recevoir("session", () => { d.session = neuf(); d.journal = []; garder(); pousser(); peindre(); });
ctx.recevoir("nommer", (e, k, id) => { /* id : objet choisi, ou "" pour ne plus demander */
  const x = inconnus[k]; if (!x || typeof id !== "string" || (id && !prixDe(id))) return;
  d.appris["a" + Date.now()] = { id: id || "ignore", v: Buffer.from(x.v.map(Math.round)).toString("base64") };
  relire(); delete inconnus[k]; vues.delete(k); garder(); if (trouve && image) { analyser(trouve.onglet); analyser(trouve.onglet); peindre(); } pousser();
});
ctx.recevoir("oublier", () => { d.appris = {}; relire(); garder(); pousser(); });
ctx.repondre("diagnostic", () => {
  const base = path.join(ctx.dossierExe, "coffre-diagnostic");
  const infos = { date: new Date().toISOString(), version: ctx.version, etat, position: trouve && { onglet: trouve.onglet.id, dx: trouve.dx, dy: trouve.dy, note: trouve.note }, image: image && { w: image.w, h: image.h, methode: image.methode, x: image.x, y: image.y }, ecrans: screen.getAllDisplays().map(s => ({ b: s.bounds, f: s.scaleFactor })), overlay: over && !over.isDestroyed() ? over.getBounds() : null, visible, cases: derniere.map(c => ({ ...c, empreinte: undefined })), retenu: d.cases };
  try {
    fs.writeFileSync(base + ".json", JSON.stringify(infos, null, 1));
    if (image) { const { px, w, h } = image, b = Buffer.alloc(w * h * 4, 255); for (let i = 0; i < w * h; i++) { b[i * 4] = px[i * 3]; b[i * 4 + 1] = px[i * 3 + 1]; b[i * 4 + 2] = px[i * 3 + 2]; } fs.writeFileSync(base + ".png", nativeImage.createFromBitmap(b, { width: w, height: h }).toPNG()); }
    return ["Enregistré à côté de l'application : coffre-diagnostic" + (image ? ".json et .png" : ".json (aucune image du jeu reçue)") + ".", "Saved next to the application: coffre-diagnostic" + (image ? ".json and .png" : ".json (no game image received)") + "."];
  } catch (e) { return ["Impossible d'enregistrer : " + e.message, "Could not save: " + e.message]; }
});

ctx.surLangues(() => { menu(); if (trouve) dire("lit", ["Lecture de l'onglet " + nomOnglet(trouve.onglet) + ".", "Reading the " + nomOnglet(trouve.onglet) + " tab."]); pousser(); });
const raccourciOk = ctx.raccourci(d.reglages.touche, basculer);
fabriquer(); menu(); capturer(); chercherPrix();
const T = setInterval(ctx.protege(() => chercherPrix()), 60e3);
return () => { fini = true; clearInterval(T); clearTimeout(relance); clearInterval(relance); clearTimeout(envoi); if (proc) { const p = proc; proc = null; p.kill(); } ecrire(); };
};
