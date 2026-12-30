"use strict";
/* Prix de Ritual, partie système. capture.ps1 copie la bande de l'écran où s'ouvre la fenêtre Faveurs, lecture.js y reconnaît les objets,
   ce fichier cherche les prix et les affiche. Lecture passive : ni touche, ni clic, ni mémoire du jeu. Le socle fournit ctx (voir MODULES.md). */
const { net, nativeImage, screen } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs"), path = require("path");
const L = require("./lecture.js"), TYPES = require("./types.json");

const API = "https://poe.ninja/poe2/api/economy/", FRAICHEUR = 30 * 60e3, G = L.GRILLE, PAR_CLE = new Map(L.objets.map(o => [o.k, o]));
const REGLAGES = { overlay: true, inconnus: true, ligue: "", touche: "Control+Alt+R" };

module.exports = async function demarrer(ctx) {
let fini = false;
/* textes envoyés à la page : toujours [français, anglais], c'est elle qui choisit */
const erreur = (fr, en) => Object.assign(new Error(fr), { en });
const nomDe = k => { const o = PAR_CLE.get(k); return o ? o[ctx.langues.jeu] : k; };

/* ---------- données ---------- */
const fichier = path.join(ctx.donnees, "rituel.json");
let d = { reglages: { ...REGLAGES }, prix: null, offre: null };
try { const x = JSON.parse(fs.readFileSync(fichier, "utf8")); d = { ...d, ...x, reglages: { ...REGLAGES, ...x.reglages } }; }
catch (e) { if (e.code !== "ENOENT") try { fs.renameSync(fichier, fichier + ".illisible"); } catch {} }
let aEcrire = null;
function ecrire() { clearTimeout(aEcrire); aEcrire = null; try { fs.writeFileSync(fichier + ".tmp", JSON.stringify(d)); fs.renameSync(fichier + ".tmp", fichier); } catch (e) { ctx.noter(e); } }
const garder = () => { if (!aEcrire) aEcrire = setTimeout(ecrire, 1500); };

/* ---------- prix : tout est compté en Divine ---------- */
const etat = { capture: "attente", detail: "", prix: "" };
let ligues = [], enCours = false;
async function json(u) { const r = await net.fetch(API + u); if (!r.ok) throw erreur("réponse " + r.status, "answer " + r.status); return r.json(); }
async function chercherPrix(force) {
  if (enCours || fini || (!force && d.prix && Date.now() - d.prix.lu < FRAICHEUR)) return;
  enCours = true; etat.prix = ["Lecture des prix…", "Reading prices…"]; pousser();
  try {
    const l = await json("leagues"); if (!Array.isArray(l) || !l.length) throw erreur("liste des ligues vide", "empty league list");
    ligues = l.map(x => x.id); const ligue = ligues.includes(d.reglages.ligue) ? d.reglages.ligue : ligues[0], q = encodeURIComponent(ligue), p = {}; let ex = 0;
    for (const type of TYPES.echange) {
      const x = await json(`exchange/current/overview?league=${q}&type=${type}`); if (fini) return;
      if (x.core?.primary !== "divine") throw erreur("prix donnés dans une autre monnaie que la Divine", "prices are not given in Divine");
      if (type === "Currency") ex = x.core.rates?.exalted || 0;
      for (const i of x.lines) if (i.primaryValue > 0) p[i.id] = { v: i.primaryValue, rare: i.volumePrimaryValue / i.primaryValue < 25 };
    }
    if (!(ex > 0)) throw erreur("pas assez d'échanges dans la ligue " + ligue, "not enough trades in the " + ligue + " league");
    for (const type of TYPES.uniques) {
      const x = await json(`stash/current/item/overview?league=${q}&type=${type}`); if (fini) return;
      if (x.core?.primary !== "divine") throw erreur("prix donnés dans une autre monnaie que la Divine", "prices are not given in Divine");
      for (const i of x.lines) {
        /* une même unique peut exister sur une base Runeforged ou Runemastered, et corrompue : on garde la version ordinaire */
        if (/^Rune(forged|mastered) /.test(i.baseType) || i.corrupted || !(i.primaryValue > 0)) continue;
        const k = "u:" + i.name, a = p[k]; if (a && a.n >= i.listingCount) continue;
        p[k] = { v: i.primaryValue, n: i.listingCount, rare: i.listingCount < 10 };
      }
    }
    d.prix = { ligue, lu: Date.now(), ex, p }; etat.prix = ""; garder();
  } catch (e) { etat.prix = ["Les prix n'ont pas pu être lus sur poe.ninja (" + e.message + ")." + (d.prix ? " Les derniers prix connus sont gardés." : ""), "Prices could not be read from poe.ninja (" + (e.en || e.message) + ")." + (d.prix ? " The last known prices are kept." : "")]; }
  finally { enCours = false; pousser(); peindre(); }
}
/** prix d'un objet lu, ou de sa pile (n). Plusieurs objets peuvent partager un dessin : de min à max. manque : l'un d'eux n'a pas de prix connu. */
function prixDe({ ids, n }) {
  const l = ids.map(k => d.prix?.p[k]).filter(Boolean); if (!l.length) return null;
  const v = l.map(x => x.v); return { min: Math.min(...v) * (n || 1), max: Math.max(...v) * (n || 1), rare: l.some(x => x.rare), manque: l.length < ids.length, unite: !n && !ids[0].startsWith("u:") };
}

/* ---------- lecture ---------- */
const ZONE = path.join(ctx.donnees, "fenetre.txt"); let zoneEcrite = null;
/* position de la grille pour capture.ps1, en points d'un jeu de 1440 de haut */
function ecrireZone(z) { if (z === zoneEcrite) return; zoneEcrite = z; try { fs.writeFileSync(ZONE, z); } catch (e) { ctx.noter(e); } }
let image = null, grille = null, pos = null, vus = [], doutes = new Map(), connus = [], rates = 0, bandeLue = null, taille = "";
const cle = q => [q.c, q.l, q.w, q.h].join(), touche = (a, b) => a.c < b.c + b.w && b.c < a.c + a.w && a.l < b.l + b.h && b.l < a.l + a.h;
function fermer() { if (++rates < 2 && pos) return; pos = null; bandeLue = null; vus = []; connus = []; doutes.clear(); ecrireZone(""); montrer(false); dire("ferme"); }
let derniere = null;
/* a et b : deux grilles ; comparées par quarts de case, pour voir un petit changement */
function memes(a, b) {
  const D = L.C / 2, W = G.cols * L.C, n = D * D * 3; for (let y0 = 0; y0 < G.lignes * L.C; y0 += D) for (let x0 = 0; x0 < W; x0 += D) { let s = 0; for (let y = y0; y < y0 + D; y++) for (let i = (y * W + x0) * 3, f = i + D * 3; i < f; i++) s += Math.abs(a[i] - b[i]); if (s > n * 3) return false; }
  return true;
}
function recu(t, px, fin) {
  if (fini) return;
  if (t.etat === 0) { rates = 9; fermer(); return dire("attente"); }
  if (t.etat === 2) { if (!pos || !image) return; if (compter()) peindre(); return; }
  image = { ...t, px, fin };
  const bgr = t.methode > 0, voir = q => {
    /* la fenêtre ne bouge presque jamais : tant que ses cases sont les mêmes, on garde la dernière lecture (environ 0,1 à 0,4 s d'économisées à chaque image) */
    const g = L.decouper(px, t.rw, t.rh, bgr, q), place = q.x + " " + q.y; if (!derniere || derniere.place !== place || !memes(g, derniere.g)) derniere = { place, g, lus: L.lire(g, (dx, dy) => L.decouper(px, t.rw, t.rh, bgr, { ...q, x: q.x + dx, y: q.y + dy })) };
    grille = g; return derniere.lus.map(x => ({ ...x }));
  }, res = t.w + "x" + t.h; if (res !== taille) { taille = res; pos = null; }
  let q = L.reperer(px, t.rw, t.rh, pos); if (!q) return fermer();
  let lus = voir(q); if (!pos) { if (!lus.some(x => x.ids.length)) return; /* le cadre seul ne suffit pas : il faut un objet reconnu dans sa grille */ q = L.ajuster(px, t.rw, t.rh, bgr, q); lus = voir(q); }
  const gx = Math.floor(q.x * 2), gy = Math.floor(L.BANDE.y + q.y * 2), z = gx + " " + gy;
  if (fin && z === zoneEcrite) L.preciser(lus, { px: fin, w: L.FIN.w, h: L.FIN.h, x: q.x * 2 - gx, y: L.BANDE.y + q.y * 2 - gy }, t.methode !== 2); /* methode 2 : notre propre prix est dans l'image et cache le chiffre romain */
  ecrireZone(z);
  const surs = lus.filter(x => x.ids.length);
  /* en gris, deux omens de même forme ne se distinguent plus : si l'offre n'a pas été relancée, on garde le nom lu en couleur dans la même case */
  if (!connus.some(y => surs.some(x => touche(x, y) && (cle(x) !== cle(y) || !y.ids.some(k => x.ids.includes(k))))))
    for (const x of surs) if (x.gris && x.ids.length > 1) { const y = connus.find(y => cle(y) === cle(x)); if (y && y.ids.length < x.ids.length && y.ids.every(k => x.ids.includes(k))) { x.ids = y.ids; x.n ||= y.n; } }
  suivreDifferes(surs);
  pos = q; rates = 0; vus = lus;
  /* objets déjà reconnus et cachés en partie par une infobulle : on s'en souvient tant que ce qui dépasse n'a pas changé */
  /* un autre objet à la place d'un connu : l'offre a été relancée, on oublie tout ce qui ne se voit plus */
  if (connus.some(y => surs.some(x => touche(x, y) && cle(x) + x.ids !== cle(y) + y.ids))) connus = [];
  connus = connus.filter(y => !surs.some(x => touche(x, y)) && !lus.some(x => !x.ids.length && touche(x, y) && !pareil(y, x)));
  for (const x of surs) connus.push({ ...x, vu: morceau(x) });
  compter(); dire("lit"); noterOffre(); placer(t); peindre(); montrer(true);
}
/* Un orbe différé a son chiffre romain caché par le sceau. On retient donc le niveau lu juste avant, dans la même case, et on le redonne aux offres suivantes.
   Si une autre pile pareille a été différée sans avoir été vue, on ne sait pas laquelle est laquelle : on garde « ≥ ». */
function suivreDifferes(surs) {
  const s = d.differes ||= {}, groupes = new Map(); let change = false;
  for (const x of surs) if (x.dif && x.ids.length > 1 && x.n) { const k = x.ids.join() + "*" + x.n; if (!groupes.has(k)) groupes.set(k, []); groupes.get(k).push(x); }
  for (const [k, l] of groupes) {
    const nouveaux = [];
    for (const x of l) { const y = connus.find(y => cle(y) === cle(x) && y.n === x.n && y.ids.length === 1 && x.ids.includes(y.ids[0])); if (y) { if (!y.dif) nouveaux.push(y.ids[0]); x.su = y.ids[0]; } }
    let r = (s[k] || []).filter(e => Date.now() - e.t < 3 * 864e5);
    if (nouveaux.length && l.length <= r.length + nouveaux.length) { r = [...r, ...nouveaux.map(id => ({ id, t: Date.now() }))]; s[k] = r; change = true; }
    const seul = r.length >= l.length && r.every(e => e.id === r[0].id) ? r[0].id : null;
    for (const x of l) if (x.su || seul) x.ids = [x.su || seul];
  }
  if (change) garder();
}
/* clarté moyenne de chaque case d'un objet, pour savoir si c'est toujours le même */
const casesDe = x => { const l = []; for (let b = 0; b < x.h; b++) for (let a = 0; a < x.w; a++) l.push([x.c + a, x.l + b]); return l; }, C = L.C, GW = G.cols * C;
const relever = (c, l) => { const v = new Float32Array(C * C * 3); for (let y = 0; y < C; y++) v.set(grille.subarray(((l * C + y) * GW + c * C) * 3, ((l * C + y) * GW + c * C + C) * 3), y * C * 3); return v; };
const morceau = x => new Map(casesDe(x).map(([c, l]) => [c + "," + l, relever(c, l)]));
const pareil = (y, x) => casesDe(x).some(([c, l]) => { const a = y.vu.get(c + "," + l); if (!a) return false; const b = relever(c, l); let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length < 6; });
/* un « ? » n'apparaît qu'après deux lectures, et pas sur un objet connu qu'une infobulle cache en partie */
function compter() {
  let change = false; const ici = new Set();
  for (const x of vus) { if (x.ids.length || connus.some(y => touche(x, y))) continue; const k = cle(x), n = (doutes.get(k) || 0) + 1; ici.add(k); doutes.set(k, n); if (n === 2) change = true; }
  for (const k of doutes.keys()) if (!ici.has(k)) { doutes.delete(k); change = true; }
  return change;
}
/* la page garde la dernière offre. Une infobulle cache des objets : on n'oublie que ce qui a été remplacé. */
function noterOffre() {
  const s = connus.map(x => ({ ids: x.ids, n: x.n || 0, c: x.c, l: x.l })).sort((a, b) => a.c - b.c || a.l - b.l), j = JSON.stringify(s);
  if (j !== bandeLue) { bandeLue = j; d.offre = { t: Date.now(), objets: s }; garder(); pousser(); }
}
function dire(x, detail = "") { if (etat.capture !== x || String(etat.detail) !== String(detail)) { etat.capture = x; etat.detail = detail; pousser(); } }

/* ---------- capture : un petit programme PowerShell, relancé s'il s'arrête ---------- */
let proc = null, essais = 0, relance = null;
function capturer() {
  if (fini) return;
  if (process.env.RITUEL_ESSAI) return essai();
  if (process.platform !== "win32") return dire("erreur", ["La lecture de l'écran ne marche que sous Windows.", "Screen reading only works on Windows."]);
  let tampon = [], taille = 0, tete = null, plainte = "", recus = 0;
  const prendre = n => { const b = tampon.length === 1 ? tampon[0] : Buffer.concat(tampon, taille); tampon = b.length > n ? [b.subarray(n)] : []; taille = b.length - n; return b.subarray(0, n); };
  const p = proc = spawn(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe"),
    ["-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "capture.ps1"), L.BANDE.y, L.BANDE.h, ZONE, L.FIN.w, L.FIN.h].map(String), { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  p.stderr.on("data", x => { plainte = (plainte + x).slice(-1500); });
  p.stdout.on("data", ctx.protege(x => {
    if (proc !== p) return; tampon.push(x); taille += x.length;
    for (;;) {
      if (!tete) {
        if (taille < 40) return; const b = prendre(40), v = i => b.readInt32LE(i * 4);
        if (v(0) !== 0x46464F43) { plainte = "réponse illisible du lecteur d'écran"; p.kill(); return; }
        tete = { etat: v(1), x: v(2), y: v(3), w: v(4), h: v(5), rw: v(6), rh: v(7), methode: v(8), avec: v(9) };
      }
      const n = tete.etat === 1 ? tete.rw * tete.rh * 3 : 0, f = n && tete.avec ? L.FIN.w * L.FIN.h * 3 : 0; if (taille < n + f) return;
      const px = n ? Buffer.from(prendre(n)) : null, fin = f ? Buffer.from(prendre(f)) : null, t = tete; tete = null; if (++recus > 20) essais = 0; recu(t, px, fin);
    }
  }));
  const fin = ctx.protege(e => {
    if (proc !== p) return; proc = null; if (fini) return; rates = 9; fermer();
    ctx.noter("lecteur d'écran arrêté : " + (e && e.message || plainte || e));
    if (++essais > 3) return dire("erreur", ["Le lecteur d'écran ne démarre pas. ", "The screen reader does not start. "].map(t => t + (e && e.message || plainte).toString().trim().slice(0, 300)));
    relance = setTimeout(capturer, 3000 * essais);
  });
  p.on("error", fin); p.on("exit", fin);
}
/* essai sans le jeu : RITUEL_ESSAI = fichier de points de la bande (rouge, vert, bleu), relu à chaque fois : 1280 x 416, ou 2560 x 832 pour lire aussi les chiffres, comme capture.ps1 */
function essai() {
  const W = 1280, H = L.BANDE.h / 2, F = L.FIN;
  relance = setInterval(ctx.protege(() => {
    let px = fs.readFileSync(process.env.RITUEL_ESSAI), fin = null;
    if (px.length > W * H * 3) {
      const g = px, p = (x, y, i) => g[(y * W * 2 + x) * 3 + i] || 0; px = Buffer.alloc(W * H * 3);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let i = 0; i < 3; i++) px[(y * W + x) * 3 + i] = (p(2 * x, 2 * y, i) + p(2 * x + 1, 2 * y, i) + p(2 * x, 2 * y + 1, i) + p(2 * x + 1, 2 * y + 1, i)) / 4;
      if (zoneEcrite) { const [zx, zy] = zoneEcrite.split(" ").map(Number); fin = Buffer.alloc(F.w * F.h * 3); for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) for (let i = 0; i < 3; i++) fin[(y * F.w + x) * 3 + i] = p(zx + x, zy - L.BANDE.y + y, i); }
    }
    recu({ etat: 1, x: 0, y: 0, w: 2560, h: 1440, rw: W, rh: H, methode: 0 }, px, fin);
  }), 400);
}

/* ---------- overlay : posé sur la grille ---------- */
let over = null, visible = false, pret = false, dernierRect = "";
function fabriquer() {
  over = ctx.fenetre({ width: 400, height: 400, show: false, frame: false, transparent: true, hasShadow: false, skipTaskbar: true, focusable: false, fullscreenable: false, maximizable: false, minimizable: false, resizable: false, title: "Overlay Rituel PoE2" }, "overlay.html");
  over.setAlwaysOnTop(true, "screen-saver"); over.setIgnoreMouseEvents(true);
  over.webContents.on("did-finish-load", () => { pret = true; peindre(); });
}
function placer(t) {
  const k = t.h / 720, r = { x: t.x + Math.round(pos.x * k), y: t.y + Math.round((L.BANDE.y / 2 + pos.y) * k), width: Math.round(G.cols * G.pas * k), height: Math.round(G.lignes * G.pas * k) }, s = JSON.stringify(r);
  if (s === dernierRect || !over || over.isDestroyed()) return; dernierRect = s;
  over.setBounds(screen.screenToDipRect ? screen.screenToDipRect(null, r) : r);
}
function montrer(v) {
  v = v && d.reglages.overlay; if (v === visible || !over || over.isDestroyed()) return; visible = v;
  if (v) { over.showInactive(); over.setAlwaysOnTop(true, "screen-saver"); } else over.hide();
}
function peindre() {
  if (!pret || !pos || !image) return;
  const objets = vus.map(x => { const { c, l, w, h } = x; if (x.ids.length) return { c, l, w, h, p: prixDe(x) }; return d.reglages.inconnus && doutes.get(cle(x)) >= 2 ? { c, l, w, h, inconnu: true } : null; }).filter(Boolean);
  ctx.envoyer("overlay", { pas: G.pas * image.h / 720, objets, ex: d.prix?.ex || 0 });
}
function basculer() { d.reglages.overlay = !d.reglages.overlay; montrer(!!pos); garder(); pousser(); menu(); }
function menu() { ctx.menu = [{ label: ctx.langues.app === "fr" ? "Afficher les prix de Ritual en jeu" : "Show Ritual prices in game", type: "checkbox", checked: d.reglages.overlay, click: ctx.protege(basculer) }]; ctx.majMenu(); }

/* ---------- page ---------- */
let envoi = null;
const pousser = () => { if (!envoi) envoi = setTimeout(ctx.protege(() => { envoi = null; if (!fini) ctx.envoyer("etat", photo()); }), 120); };
function photo() {
  const objets = (d.offre?.objets || []).map(o => ({ noms: o.ids.map(nomDe), n: o.n, p: prixDe(o) })).sort((a, b) => (b.p?.min || 0) - (a.p?.min || 0));
  return { etat, reglages: d.reglages, ex: d.prix?.ex || 0, ligue: d.prix?.ligue || "", prixLu: d.prix?.lu || 0, ligues, offre: d.offre ? { t: d.offre.t, objets } : null, raccourci: raccourciOk };
}
ctx.repondre("etat", photo);
ctx.recevoir("regler", (e, k, v) => {
  if (k === "overlay") return basculer();
  if (k === "inconnus") d.reglages.inconnus = !!v; else if (k === "ligue" && ligues.includes(v)) { d.reglages.ligue = v; chercherPrix(true); } else return;
  garder(); pousser(); peindre();
});
ctx.recevoir("prix", () => chercherPrix(true));
ctx.repondre("diagnostic", () => {
  const base = path.join(ctx.dossierExe, "rituel-diagnostic"), infos = { date: new Date().toISOString(), version: ctx.version, etat, position: pos, image: image && { ...image, px: undefined, fin: !!image.fin }, ecrans: screen.getAllDisplays().map(s => ({ b: s.bounds, f: s.scaleFactor })), overlay: over && !over.isDestroyed() ? over.getBounds() : null, visible, lus: vus, offre: d.offre };
  try {
    fs.writeFileSync(base + ".json", JSON.stringify(infos, null, 1));
    if (image) { const { px, rw: w, rh: h } = image, i0 = image.methode > 0 ? 0 : 2, b = Buffer.alloc(w * h * 4, 255); for (let i = 0; i < w * h; i++) { b[i * 4] = px[i * 3 + i0]; b[i * 4 + 1] = px[i * 3 + 1]; b[i * 4 + 2] = px[i * 3 + 2 - i0]; } fs.writeFileSync(base + ".png", nativeImage.createFromBitmap(b, { width: w, height: h }).toPNG()); }
    return ["Enregistré à côté de l'application : rituel-diagnostic" + (image ? ".json et .png" : ".json (aucune image du jeu reçue)") + ".", "Saved next to the application: rituel-diagnostic" + (image ? ".json and .png" : ".json (no game image received)") + "."];
  } catch (e) { return ["Impossible d'enregistrer : " + e.message, "Could not save: " + e.message]; }
});

ctx.surLangues(() => { menu(); pousser(); });
const raccourciOk = ctx.raccourci(d.reglages.touche, basculer);
ecrireZone(""); fabriquer(); menu(); capturer(); chercherPrix();
const T = setInterval(ctx.protege(() => chercherPrix()), 60e3);
return () => { fini = true; clearInterval(T); clearTimeout(relance); clearInterval(relance); clearTimeout(envoi); if (proc) { const p = proc; proc = null; p.kill(); } ecrire(); };
};
