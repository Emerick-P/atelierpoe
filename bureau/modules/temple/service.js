"use strict";
/* Temple d'Atziri, partie système. capture.ps1 copie l'image du jeu, lecteur.js (worker) y lit la console et calcule le tour,
   ce fichier fait le lien avec la page et l'overlay. Lecture passive : ni touche, ni clic, ni mémoire du jeu. Le socle fournit ctx (voir MODULES.md). */
const { nativeImage, screen } = require("electron");
const { spawn } = require("child_process"), { Worker } = require("worker_threads");
const fs = require("fs"), path = require("path");
const Journal = require("./journal.js");
const REGLAGES = { overlay: true, mini: true, pourquoi: true, but: "butin", chaine: true, palier4: false, prerogative: false, atlas: false, plan: "", touche: "Control+Alt+T" }, CASES = ["pourquoi", "chaine", "palier4", "prerogative", "atlas"];

module.exports = async function demarrer(ctx) {
let fini = false;
/* ---------- données ---------- */
const fichier = path.join(ctx.donnees, "temple.json");
let d = { reglages: { ...REGLAGES }, etat: "", lu: false, graine: "" };
try { const x = JSON.parse(fs.readFileSync(fichier, "utf8")); d = { ...d, ...x, reglages: { ...REGLAGES, ...x.reglages } }; }
catch (e) { if (e.code !== "ENOENT") try { fs.renameSync(fichier, fichier + ".illisible"); } catch {} }
let aEcrire = null;
function ecrire() { clearTimeout(aEcrire); aEcrire = null; try { fs.writeFileSync(fichier + ".tmp", JSON.stringify(d)); fs.renameSync(fichier + ".tmp", fichier); } catch (e) { ctx.noter(e); } }
const garder = () => { if (!aEcrire) aEcrire = setTimeout(ecrire, 1500); };

/* ---------- calcul et lecture, dans un worker ---------- */
const etat = { capture: "attente", detail: "", calcul: "" };
let vue = null, annuler = 0, ms = 0, ouvrier = null, pannes = 0;
function embaucher() {
  const w = ouvrier = new Worker(path.join(__dirname, "lecteur.js"), { workerData: { etat: d.etat, reglages: d.reglages } });
  w.on("message", ctx.protege(m => {
    if (fini || w !== ouvrier) return;
    if (m.t === "erreur") { ctx.noter("temple : " + m.m); if (m.image) occupe = false; else { etat.calcul = ["Le calcul de ce temple a échoué. Corrige le temple ou enregistre un diagnostic.", "This temple could not be solved. Fix the temple or save a diagnostic."]; pousser(); } return; }
    if (m.t === "lu") return lu(m);
    vue = m.vue; d.etat = m.etat; annuler = m.annuler; ms = m.ms; etat.calcul = ""; garder(); pousser(); peindre(); dessinerMini();
  }));
  w.on("error", ctx.protege(e => { ctx.noter(e); if (fini || w !== ouvrier) return; occupe = false; if (++pannes > 3) { etat.calcul = ["Le calcul s'est arrêté : ", "The solver stopped: "].map(t => t + e.message); return pousser(); } d.etat = pannes > 1 ? "" : d.etat; embaucher(); }));
}
const dire = m => { if (ouvrier) ouvrier.postMessage(m); };

/* ---------- lecture de l'écran ---------- */
const ORDRE = path.join(ctx.donnees, "ordre.txt"); let ordre = null;
function demander(x) { if (x === ordre) return; ordre = x; try { fs.writeFileSync(ORDRE, x); } catch (e) { ctx.noter(e); } }
let image = null, suivante = null, occupe = false, geo = null, rates = 0, doutes = 0, revoir = false, passage = false;
function capture(x, detail = "") { if (etat.capture !== x || String(etat.detail) !== String(detail)) { etat.capture = x; etat.detail = detail; pousser(); } }
function fermer() { geo = null; passage = false; doutes = 0; revoir = false; demander(""); montrer(false); montrerMini(); }
function recu(t, px) {
  if (fini) return;
  devant = t.etat !== 0;
  if (t.etat === 0) { rates = 0; suivante = null; fermer(); return capture("attente"); }
  if (t.etat === 2) { if (revoir && !occupe && image) envoyer(image); return; }
  const i = { ...t, px }; if (occupe) { suivante = i; return; } envoyer(i);
}
function envoyer(i) { occupe = true; image = i; if (over && !over.isDestroyed()) proteger(i.methode === 2); montrerMini(); dire({ t: "image", w: i.rw, h: i.rh, px: i.px, grande: !!i.grande, dedans: !!dedans }); }
function lu(m) {
  occupe = false; const i = image, s = suivante; suivante = null;
  if (etat.capture === "attente" && !i) return;
  if (!m.console) { if (!geo || ++rates >= 2) { fermer(); capture("ferme"); } else revoir = true; }
  else if (m.petite) { rates = 0; demander("1"); if (!geo) capture("ouvre"); }
  else if (m.passage) { rates = doutes = 0; revoir = !dedans && !m.fin; geo = m.geo; passage = true; montrer(false); montrerMini(); capture(m.fin ? "fini" : "passage"); }
  else {
    passage = (!!dedans || passage) && !!m.attend && !visible; /* console de l'Architecte, ou temple qu'on vient de fermer : pas l'ancien conseil pendant la première lecture */
    rates = 0; geo = m.geo; revoir = !!m.attend; placer(i);
    if (!m.attend) { doutes = m.doute ? doutes + 1 : 0; capture(doutes > 1 ? "doute" : "lit"); if (!m.doute) releve(); }
    peindre(); montrer(true); montrerMini();
  }
  if (s && !fini) envoyer(s);
}

/* ---------- capture : un petit programme PowerShell, relancé s'il s'arrête ---------- */
let proc = null, essais = 0, relance = null;
function capturer() {
  if (fini) return;
  if (process.env.TEMPLE_ESSAI) return essai();
  if (process.platform !== "win32") return capture("erreur", ["La lecture de l'écran ne marche que sous Windows. Tu peux saisir ton temple à la main.", "Screen reading only works on Windows. You can enter your temple by hand."]);
  let tampon = [], taille = 0, tete = null, plainte = "", recus = 0;
  const prendre = n => { const b = tampon.length === 1 ? tampon[0] : Buffer.concat(tampon, taille); tampon = b.length > n ? [b.subarray(n)] : []; taille = b.length - n; return b.subarray(0, n); };
  const p = proc = spawn(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe"),
    ["-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "capture.ps1"), ORDRE], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  p.stderr.on("data", x => { plainte = (plainte + x).slice(-1500); });
  p.stdout.on("data", ctx.protege(x => {
    if (proc !== p) return; tampon.push(x); taille += x.length;
    for (;;) {
      if (!tete) {
        if (taille < 40) return; const b = prendre(40), v = i => b.readInt32LE(i * 4);
        if (v(0) !== 0x46464F43) { plainte = "réponse illisible du lecteur d'écran"; p.kill(); return; }
        tete = { etat: v(1), x: v(2), y: v(3), w: v(4), h: v(5), rw: v(6), rh: v(7), methode: v(8), grande: v(9) };
      }
      const n = tete.etat === 1 ? tete.rw * tete.rh * 3 : 0; if (taille < n) return;
      const px = n ? Uint8Array.from(prendre(n)) : null, t = tete; tete = null; if (++recus > 20) essais = 0; recu(t, px);
    }
  }));
  const fin = ctx.protege(e => {
    if (proc !== p) return; proc = null; if (fini) return; fermer();
    ctx.noter("lecteur d'écran arrêté : " + (e && e.message || plainte || e));
    if (++essais > 3) return capture("erreur", ["Le lecteur d'écran ne démarre pas. ", "The screen reader does not start. "].map(t => t + (e && e.message || plainte).toString().trim().slice(0, 300)));
    relance = setTimeout(capturer, 3000 * essais);
  });
  p.on("error", fin); p.on("exit", fin);
}
/* essai sans le jeu : TEMPLE_ESSAI = fichier relu à chaque fois : largeur et hauteur (entiers de 4 octets), puis les points en bleu, vert, rouge. Vide : jeu absent. */
function essai() {
  let avant = null;
  relance = setInterval(ctx.protege(() => {
    const b = fs.readFileSync(process.env.TEMPLE_ESSAI); if (b.length < 8) { avant = null; return recu({ etat: 0 }); }
    const w = b.readInt32LE(0), h = b.readInt32LE(4), grande = ordre === "1" ? 1 : 0, k = grande ? 1 : h / 360, rw = Math.round(w / k), rh = Math.round(h / k), px = new Uint8Array(rw * rh * 3), cle = grande + b.toString("latin1", 8, 9) + b.length + fs.statSync(process.env.TEMPLE_ESSAI).mtimeMs;
    if (cle === avant) return recu({ etat: 2 }); avant = cle;
    if (grande) px.set(b.subarray(8)); else for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += b[8 + ((y * k + j) * w + x * k + i) * 3 + c]; px[(y * rw + x) * 3 + c] = s / k / k; }
    recu({ etat: 1, x: 0, y: 0, w, h, rw, rh, methode: 1, grande }, px);
  }), 300);
}

/* ---------- overlay : une fenêtre transparente sur tout le jeu, que la souris traverse ---------- */
let over = null, visible = false, pret = false, dernierRect = "", protegee = false;
function fabriquer() {
  over = ctx.fenetre({ width: 800, height: 450, show: false, frame: false, transparent: true, hasShadow: false, skipTaskbar: true, focusable: false, fullscreenable: false, maximizable: false, minimizable: false, resizable: false, title: "Overlay Temple PoE2" }, "overlay.html");
  over.setAlwaysOnTop(true, "screen-saver"); over.setIgnoreMouseEvents(true);
  over.webContents.on("did-finish-load", () => { pret = true; peindre(); });
}
/* quand l'image vient de l'écran et non de la fenêtre du jeu, nos propres dessins y seraient : on les en retire */
function proteger(x) { if (x === protegee) return; protegee = x; over.setContentProtection(x); if (mini && !mini.isDestroyed()) mini.setContentProtection(x); }
function placer(t) {
  const r = { x: t.x, y: t.y, width: t.w, height: t.h }, s = JSON.stringify(r); if (s === dernierRect || !over || over.isDestroyed()) return; dernierRect = s;
  over.setBounds(screen.screenToDipRect ? screen.screenToDipRect(null, r) : r);
}
function montrer(v) {
  v = v && !passage && d.reglages.overlay; if (v === visible || !over || over.isDestroyed()) return; visible = v;
  if (v) { over.showInactive(); over.setAlwaysOnTop(true, "screen-saver"); } else over.hide();
}
function peindre() { if (pret && geo && vue) ctx.envoyer("overlay", { geo, vue, but: d.reglages.but, pourquoi: d.reglages.pourquoi, doute: doutes > 1 }); }

/* ---------- plan dans un coin, pendant le passage : une petite fenêtre, créée à l'entrée du temple et supprimée à la sortie ---------- */
let mini = null, miniPret = false, miniVisible = false, miniRect = "", devant = false, dedans = "";
/* le plan n'est juste que s'il a été lu depuis le dernier passage : en sortant, le temple perd des salles. Revenir dans le même passage garde la même graine. */
function releve() { if (dedans) { if (d.graine === dedans) return; d.graine = dedans; } else if (d.lu) return; else d.lu = true; garder(); montrerMini(); }
const journal = Journal.suivre(ctx.protege(g => { if (fini) return; dedans = g; if (geo) revoir = true; /* la même image se lit autrement */ if (g && d.lu) { d.lu = false; d.graine = g; garder(); } montrerMini(); }));
const dessinerMini = () => { if (miniPret && vue) ctx.envoyer("plan", vue.board); };
function montrerMini() {
  const utile = !fini && !!dedans && d.graine === dedans && d.reglages.overlay && d.reglages.mini;
  if (!utile) { if (mini) { const m = mini; mini = null; miniPret = miniVisible = false; miniRect = ""; if (!m.isDestroyed()) m.destroy(); } return; }
  if (!image) return;
  if (!mini) {
    const m = mini = ctx.fenetre({ width: 300, height: 260, show: false, frame: false, transparent: true, hasShadow: false, skipTaskbar: true, focusable: false, fullscreenable: false, maximizable: false, minimizable: false, resizable: false, title: "Plan du temple PoE2" }, "plan.html");
    m.setAlwaysOnTop(true, "screen-saver"); m.setIgnoreMouseEvents(true); m.setContentProtection(protegee);
    m.webContents.on("did-finish-load", () => { if (m !== mini) return; miniPret = true; dessinerMini(); montrerMini(); });
  }
  /* à gauche, sous les bonus actifs ; 22,8 % de la hauteur du jeu de large pour un temple plein */
  const r = { x: Math.round(image.x + image.h * .008), y: Math.round(image.y + image.h * .09), width: Math.round(image.h * .228), height: Math.round(image.h * .2) }, s = JSON.stringify(r);
  if (s !== miniRect) { miniRect = s; mini.setBounds(screen.screenToDipRect ? screen.screenToDipRect(null, r) : r); setTimeout(ctx.protege(dessinerMini), 150); }
  const v = miniPret && devant && !geo; if (v === miniVisible) return; miniVisible = v;
  if (v) { mini.showInactive(); mini.setAlwaysOnTop(true, "screen-saver"); } else mini.hide();
}
function basculer() { d.reglages.overlay = !d.reglages.overlay; montrer(!!geo); montrerMini(); garder(); pousser(); menu(); }
function menu() { ctx.menu = [{ label: ctx.langues.app === "fr" ? "Afficher l'aide du temple en jeu" : "Show the temple helper in game", type: "checkbox", checked: d.reglages.overlay, click: ctx.protege(basculer) }]; ctx.majMenu(); }

/* ---------- page ---------- */
let envoi = null;
const photo = () => ({ etat, vue, reglages: d.reglages, annuler, ms, raccourci: raccourciOk, journal: journal.trouve, aideVisible: visible, planVisible: !!mini && !mini.isDestroyed() && mini.isVisible() });
const pousser = () => { if (!envoi) envoi = setTimeout(ctx.protege(() => { envoi = null; if (!fini) ctx.envoyer("etat", photo()); }), 60); };
ctx.repondre("etat", photo);
ctx.recevoir("regler", (e, k, v) => {
  if (k === "overlay") return basculer();
  if (k === "mini") { d.reglages.mini = !!v; montrerMini(); garder(); return pousser(); }
  if (k === "but" && ["butin", "infusers", "atziri", "plan"].includes(v)) d.reglages.but = v; else if (k === "plan" && typeof v === "string" && v.length < 80) d.reglages.plan = v; else if (CASES.includes(k)) d.reglages[k] = !!v; else return;
  garder(); pousser(); if (k === "pourquoi") peindre(); else dire({ t: "regler", reglages: d.reglages });
});
ctx.recevoir("action", (e, t, x) => { if (["case", "main", "sac", "valider", "vider", "exemple", "annuler"].includes(t)) dire({ ...x, t }); if (t === "case" || t === "valider") releve(); });
ctx.repondre("diagnostic", () => {
  const base = path.join(ctx.dossierExe, "temple-diagnostic"), infos = { date: new Date().toISOString(), version: ctx.version, etat, geo, reglages: d.reglages, image: image && { ...image, px: undefined }, ecrans: screen.getAllDisplays().map(s => ({ b: s.bounds, f: s.scaleFactor })), overlay: over && !over.isDestroyed() ? over.getBounds() : null, visible, dedans, graine: d.graine, temple: d.etat, vue };
  try {
    fs.writeFileSync(base + ".json", JSON.stringify(infos, null, 1));
    if (image) { const { px, rw: w, rh: h } = image, b = Buffer.alloc(w * h * 4, 255); for (let i = 0; i < w * h; i++) { b[i * 4] = px[i * 3]; b[i * 4 + 1] = px[i * 3 + 1]; b[i * 4 + 2] = px[i * 3 + 2]; } fs.writeFileSync(base + ".png", nativeImage.createFromBitmap(b, { width: w, height: h }).toPNG()); }
    return ["Enregistré à côté de l'application : temple-diagnostic" + (image ? ".json et .png" : ".json (aucune image du jeu reçue)") + ".", "Saved next to the application: temple-diagnostic" + (image ? ".json and .png" : ".json (no game image received)") + "."];
  } catch (e) { return ["Impossible d'enregistrer : " + e.message, "Could not save: " + e.message]; }
});

ctx.surLangues(() => { menu(); pousser(); });
const raccourciOk = ctx.raccourci(d.reglages.touche, basculer);
demander(""); embaucher(); fabriquer(); menu(); capturer();
const veille = setInterval(() => { journal.lire(); }, 1000); journal.lire();
return () => { fini = true; clearInterval(veille); clearTimeout(relance); clearInterval(relance); clearTimeout(envoi); if (proc) { const p = proc; proc = null; p.kill(); } if (ouvrier) { const w = ouvrier; ouvrier = null; w.terminate(); } ecrire(); };
};
