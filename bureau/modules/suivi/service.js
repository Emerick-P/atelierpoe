"use strict";
/* Partie système de Suivi Campagne, reprise de son main.js 1.6.7. Le socle fournit ctx (voir MODULES.md). */
const { dialog, nativeImage, screen, shell } = require("electron");
const fs = require("fs"), path = require("path");
const { execFile } = require("child_process");
const Core = require("./core.js");

const BACK = 26 * 1024 * 1024, CHUNK = 4 * 1024 * 1024;
const DEFAULTS = {
  logPath: "", overlay: true, opacity: 75, scale: 100, autoHide: true,
  showDone: true, showSide: true, showLoot: true, showTroops: false, showNext: true,
  digits: "F", keyToggle: "Control+Alt+O", keyEdit: "Control+Alt+I", bounds: null
};

module.exports = async function demarrer(ctx) {
let over = null, edit = false, arrete = false;
let data = { settings: { ...DEFAULTS }, chars: {} };
/* textes montrés dans les fenêtres : [français, anglais], la page choisit ; menus et boîtes : dit() */
const dit = (fr, en) => ctx.langues.app === "fr" ? fr : en;
let running = true, digitsOn = false, keysPaused = false;
const status = { log: "", logPath: "", overlay: "", keys: "", notes: "" };

/* ---------- sauvegarde ---------- */
const dataFile = () => path.join(ctx.donnees, "suivi.json");
function load() {
  /* premiere fois : on reprend les coches et les reglages de l'application separee, sans y toucher */
  const old = path.join(ctx.appData, "Suivi Campagne PoE2", "suivi.json");
  if (!fs.existsSync(dataFile()) && fs.existsSync(old)) try { fs.copyFileSync(old, dataFile()); } catch (e) { ctx.noter(e); }
  try {
    const d = JSON.parse(fs.readFileSync(dataFile(), "utf8"));
    data = { settings: { ...DEFAULTS, ...d.settings }, chars: d.chars || {} };
    if (!data.settings.digits) data.settings.digits = "F"; /* ancien choix : touches 1 a 9 seules */
  } catch (e) {
    /* fichier illisible : on le garde de cote plutot que de l'ecraser */
    if (e.code !== "ENOENT") try { fs.renameSync(dataFile(), dataFile() + ".illisible"); } catch {}
  }
}
let saveT = null;
function saveNow() {
  clearTimeout(saveT); saveT = null;
  try { fs.writeFileSync(dataFile() + ".tmp", JSON.stringify(data, null, 1)); fs.renameSync(dataFile() + ".tmp", dataFile()); } catch (e) { console.error(e); }
}
const save = () => { if (!saveT) saveT = setTimeout(saveNow, 400); };

/* ---------- notes : fichier a part, a cote de l'exe, pour pouvoir etre relu et vide de l'exterieur ---------- */
let notes = {}, notesKo = false, notesT = null, notesStamp = "";
const notesFile = () => process.env.SUIVI_NOTES || path.join(ctx.dossierExe, "notes-suivi.json");
const notesNow = () => { try { const s = fs.statSync(notesFile()); return s.mtimeMs + ":" + s.size; } catch { return ""; } };
function readNotes() {
  if (notesT) return false; /* ecriture en attente : on ne l'ecrase pas */
  const s = notesNow(); if (s === notesStamp) return false;
  try {
    const d = s ? JSON.parse(fs.readFileSync(notesFile(), "utf8")) : {};
    if (!d || typeof d !== "object" || Array.isArray(d)) throw 0;
    notes = d; notesStamp = s; status.notes = ""; notesKo = false; return true;
  } catch { notesKo = true; status.notes = ["notes-suivi.json est illisible : tes nouvelles notes ne seront pas enregistrées tant qu'il n'est pas corrigé ou supprimé.", "notes-suivi.json cannot be read: your new notes will not be saved until it is fixed or deleted."]; pushState(); return false; }
}
function writeNotes() {
  clearTimeout(notesT); notesT = null;
  if (notesKo) return;
  const f = notesFile();
  try { fs.writeFileSync(f + ".tmp", JSON.stringify(notes, null, 1)); fs.renameSync(f + ".tmp", f); notesStamp = notesNow(); if (status.notes) { status.notes = ""; pushState(); } }
  catch (e) { status.notes = ["Impossible d'enregistrer les notes : " + e.message, "Could not save the notes: " + e.message]; pushState(); }
}

/* ---------- envoi aux fenetres ---------- */
const send = (ch, x) => ctx.envoyer(ch, x);
const state = () => ({ data, status, edit });
const pushState = () => send("state", state());

/* ---------- journal du jeu ---------- */
let log = Core.newLog(), pos = -1, dec = null, rest = "", curPath = "", busy = false;
const readReg = key => new Promise(r => process.platform !== "win32" ? r("") :
  execFile("reg", ["query", key, "/v", "SteamPath"], { windowsHide: true }, (e, out) => r(e ? "" : (out.match(/REG_SZ\s+(.+)/) || [, ""])[1].trim())));
async function findLog() {
  const libs = new Set(), pf = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  for (const s of [await readReg("HKCU\\Software\\Valve\\Steam"), path.join(pf, "Steam")]) {
    if (!s) continue;
    libs.add(path.normalize(s));
    try {
      const v = fs.readFileSync(path.join(s, "steamapps", "libraryfolders.vdf"), "utf8");
      for (const m of v.matchAll(/"path"\s+"([^"]+)"/g)) libs.add(path.normalize(m[1].replace(/\\\\/g, "\\")));
    } catch {}
  }
  const c = [...libs].map(l => path.join(l, "steamapps", "common", "Path of Exile 2", "logs", "Client.txt"));
  c.push(path.join(pf, "Grinding Gear Games", "Path of Exile 2", "logs", "Client.txt"));
  let best = "", t = 0;
  for (const f of c) try { const m = fs.statSync(f).mtimeMs; if (m > t) { t = m; best = f; } } catch {}
  return best;
}
function resetLog() { log = Core.newLog(); pos = -1; dec = new TextDecoder(); rest = ""; }
/* le vrai nom vient d'apparaitre : les coches faites sous le nom provisoire le suivent */
function adopt() {
  const { alias } = Core.identify(log); let moved = false;
  for (const t in alias) {
    const a = data.chars[t]; if (!a) continue;
    const b = data.chars[alias[t]] || { m: {}, custom: [] };
    data.chars[alias[t]] = { m: { ...a.m, ...b.m }, custom: [...a.custom, ...b.custom] };
    delete data.chars[t]; moved = true;
  }
  if (moved) { save(); pushState(); }
}
async function poll() {
  const f = data.settings.logPath;
  if (busy || !f) return;
  busy = true;
  try {
    if (f !== curPath) { curPath = f; resetLog(); }
    const st = await fs.promises.stat(f);
    if (st.size < pos) resetLog();
    const first = pos < 0;
    if (first) pos = Math.max(0, st.size - BACK);
    let changed = first;
    if (st.size > pos) {
      const h = await fs.promises.open(f, "r");
      try {
        while (pos < st.size) {
          const b = Buffer.alloc(Math.min(CHUNK, st.size - pos));
          const { bytesRead } = await h.read(b, 0, b.length, pos);
          if (!bytesRead) break;
          pos += bytesRead;
          const L = (rest + dec.decode(b.subarray(0, bytesRead), { stream: true })).split(/\r?\n/);
          rest = L.pop();
          for (const l of L) Core.feed(log, l);
          changed = true;
        }
      } finally { await h.close(); }
    }
    if (status.log) { status.log = ""; pushState(); }
    if (changed) { adopt(); send("log", log); placeOverlay(); }
  } catch (e) {
    const t = e.code === "ENOENT" ? ["Fichier introuvable : " + f, "File not found: " + f] : ["Lecture impossible (" + (e.code || e.message) + "), nouvel essai en cours.", "Cannot read (" + (e.code || e.message) + "), trying again."];
    if (String(status.log) !== String(t)) { status.log = t; pushState(); }
  }
  busy = false;
}

/* ---------- overlay ---------- */
const icon = () => nativeImage.createFromPath(path.join(__dirname, "icon.png"));
function fitBounds(b) {
  if (b && screen.getAllDisplays().some(({ workArea: a }) => b.x + 60 < a.x + a.width && b.x + b.width - 60 > a.x && b.y >= a.y - 5 && b.y + 40 < a.y + a.height)) return b;
  const a = screen.getPrimaryDisplay().workArea;
  return { x: a.x + 12, y: a.y + Math.round(a.height * 0.18), width: 340, height: 460 };
}
function makeOverlay() {
  over = ctx.fenetre({
    ...fitBounds(data.settings.bounds), minWidth: 220, minHeight: 120, show: false, frame: false, transparent: true, hasShadow: false,
    skipTaskbar: true, focusable: false, fullscreenable: false, maximizable: false, minimizable: false, resizable: false, title: "Overlay Suivi PoE2", icon: icon()
  }, "index.html?overlay=1");
  over.setAlwaysOnTop(true, "screen-saver"); over.setIgnoreMouseEvents(true);
  const keep = () => { if (edit) { data.settings.bounds = over.getBounds(); save(); } };
  over.on("move", keep); over.on("resize", keep);
  over.on("close", e => { if (!arrete) { e.preventDefault(); setEdit(false); setOverlay(false); } });
  over.webContents.on("did-finish-load", placeOverlay);
}
function placeOverlay() {
  if (!over || over.isDestroyed()) return;
  const s = data.settings, hiddenByGame = s.autoHide && !gameInFront();
  const vis = edit || (s.overlay && !hiddenByGame);
  if (vis && !over.isVisible()) { over.showInactive(); over.setAlwaysOnTop(true, "screen-saver"); }
  if (!vis && over.isVisible()) over.hide();
  syncDigits();
  const t = edit ? "edit" : !s.overlay ? "off" : hiddenByGame ? "wait" : "on";
  if (status.overlay !== t) { status.overlay = t; pushState(); trayMenu(); }
}
const gameInFront = () => running && log.focus !== false;
/* le journal peut finir sur "Gained focus" si le jeu a plante : on verifie qu'il tourne vraiment */
function checkGame() {
  if (process.platform !== "win32") return;
  execFile("tasklist", ["/FI", "IMAGENAME eq PathOfExile*", "/NH", "/FO", "CSV"], { windowsHide: true }, (e, out) => {
    const r = e ? true : /PathOfExile/i.test(out); if (r !== running) { running = r; placeOverlay(); }
  });
}
/* touches F1 a F9 (ou Alt / Ctrl + chiffre) : reservees seulement quand le jeu est devant et l'overlay visible */
const digitKeys = m => Array.from({ length: 9 }, (_, i) => (m === "F" ? "F" : m + "+") + (i + 1));
let digitMod = "F";
function dropDigits() { if (digitsOn) for (const k of digitKeys(digitMod)) ctx.rendre(k); digitsOn = false; }
function syncDigits() {
  const s = data.settings, want = s.digits !== "off" && s.overlay && !edit && !keysPaused && running && log.focus === true;
  if (want && digitsOn && digitMod === s.digits) return;
  dropDigits(); if (!want) return;
  digitMod = s.digits; digitsOn = true;
  digitKeys(digitMod).forEach((k, i) => { ctx.raccourci(k, () => send("digit", i + 1)); });
}
function setOverlay(v) { data.settings.overlay = v; save(); placeOverlay(); pushState(); trayMenu(); }
function setEdit(v) {
  if (!over || edit === v) return;
  edit = v; over.setFocusable(v); over.setIgnoreMouseEvents(!v); over.setSkipTaskbar(true);
  over.setAlwaysOnTop(true, "screen-saver"); placeOverlay();
  if (v) over.focus(); else { over.blur(); data.settings.bounds = over.getBounds(); save(); }
  pushState(); trayMenu();
}
function shortcuts() {
  ctx.rendre(); digitsOn = false; keysPaused = false;
  const bad = [];
  for (const [k, fn] of [["keyToggle", () => { if (edit) setEdit(false); setOverlay(!data.settings.overlay); }], ["keyEdit", () => setEdit(!edit)]]) {
    const ok = ctx.raccourci(data.settings[k], fn);
    if (!ok) bad.push(data.settings[k]);
  }
  status.keys = bad.length ? ["Raccourci déjà pris par un autre logiciel : " + bad.join(", "), "Shortcut already used by another program: " + bad.join(", ")] : "";
  syncDigits();
}
function trayMenu() {
  ctx.menu = [
    { label: dit("Afficher l'overlay", "Show the overlay"), type: "checkbox", checked: data.settings.overlay, click: () => setOverlay(!data.settings.overlay) },
    { label: dit("Déplacer et cocher dans l'overlay", "Move and tick in the overlay"), type: "checkbox", checked: edit, click: () => setEdit(!edit) }
  ]; ctx.majMenu();
}

/* ---------- demandes des fenetres ---------- */
const SETTABLE = { opacity: [20, 100], scale: [70, 160] }, BOOLS = ["autoHide", "showDone", "showSide", "showLoot", "showTroops", "showNext"];
ctx.repondre("init", () => ({ ...state(), log, notes }));
ctx.recevoir("note", (e, id, n) => {
  if (typeof id !== "string" || id.length > 300 || ["__proto__", "constructor"].includes(id)) return;
  const texte = n && typeof n.texte === "string" ? n.texte.slice(0, 2000) : "";
  if (!texte.trim()) delete notes[id];
  else {
    const s = k => typeof n[k] === "string" ? n[k].slice(0, 300) : "";
    notes[id] = { type: s("type"), zone: s("zone"), nomZone: s("nomZone"), objectif: s("objectif"), detail: s("detail"), texte, perso: s("perso"), date: new Date().toISOString(), version: ctx.version };
  }
  if (!notesT) notesT = setTimeout(writeNotes, 400);
});
ctx.recevoir("char", (e, who, d) => {
  if (typeof who !== "string" || !d || typeof d.m !== "object" || !Array.isArray(d.custom)) return;
  data.chars[who] = { m: d.m, custom: d.custom }; save(); pushState();
});
ctx.recevoir("set", (e, k, v) => {
  const s = data.settings;
  if (k in SETTABLE) s[k] = Math.min(SETTABLE[k][1], Math.max(SETTABLE[k][0], +v || 0));
  else if (BOOLS.includes(k)) s[k] = !!v;
  else if (k === "digits" && ["F", "Alt", "Control", "off"].includes(v)) s.digits = v;
  else if (k === "overlay") return setOverlay(!!v);
  else if (k === "edit") return setEdit(!!v);
  else if ((k === "keyToggle" || k === "keyEdit") && typeof v === "string") { s[k] = v; shortcuts(); }
  else return;
  save(); placeOverlay(); pushState();
});
/* poignee maison : une fenetre transparente ne se redimensionne pas par ses bords sous Windows */
ctx.recevoir("size", (e, w, h) => {
  if (!edit || !over || e.sender !== over.webContents || !(w > 0 && h > 0)) return;
  const b = over.getBounds(); over.setBounds({ ...b, width: Math.round(Math.min(1400, Math.max(220, w))), height: Math.round(Math.min(1600, Math.max(120, h))) });
});
ctx.recevoir("cmd", async (e, c) => {
  const s = data.settings;
  if (c === "pickLog") {
    const r = await dialog.showOpenDialog(ctx.principale(), { title: dit("Choisir Client.txt", "Choose Client.txt"), defaultPath: s.logPath || undefined, properties: ["openFile"], filters: [{ name: dit("Journal PoE2", "PoE2 log"), extensions: ["txt"] }] });
    if (!r.canceled) { s.logPath = r.filePaths[0]; save(); pushState(); poll(); }
  } else if (c === "resetPos") { s.bounds = null; over.setBounds(fitBounds(null)); save(); }
  else if (c === "keysOff") { ctx.rendre(); digitsOn = false; keysPaused = true; }
  else if (c === "keysOn") { shortcuts(); pushState(); }
  else if (c === "dataDir") shell.openPath(ctx.donnees);
  else if (c === "quit") ctx.quitter();
});

load(); readNotes();
if (process.env.SUIVI_LOG) data.settings.logPath = process.env.SUIVI_LOG;
if (!data.settings.logPath || !fs.existsSync(data.settings.logPath)) data.settings.logPath = await findLog() || data.settings.logPath;
if (!data.settings.logPath) status.log = ["Client.txt introuvable. Choisis-le dans les réglages.", "Client.txt not found. Choose it in the settings."];
makeOverlay(); shortcuts(); trayMenu(); ctx.surLangues(trayMenu);
const parti = () => { if (over && !over.isDestroyed()) over.setBounds(fitBounds(over.getBounds())); };
screen.on("display-removed", parti);
checkGame(); await poll();
const T = [setInterval(ctx.protege(checkGame), 5000), setInterval(ctx.protege(poll), 250), setInterval(ctx.protege(() => { if (readNotes()) { send("notes", notes); pushState(); } }), 3000)];
return () => { arrete = true; T.forEach(clearInterval); screen.removeListener("display-removed", parti); saveNow(); if (notesT) writeNotes(); };
};
