"use strict";
/* Socle de L'Établi : la fenêtre, les modules et rien d'autre.
   Un module désactivé n'est ni servi à la page ni chargé ici. Voir MODULES.md. */
const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, dialog, nativeImage, screen, shell, protocol, session } = require("electron");
const fs = require("fs"), path = require("path");

protocol.registerSchemesAsPrivileged([{ scheme: "etabli", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (process.env.ETABLI_DONNEES) app.setPath("userData", process.env.ETABLI_DONNEES);
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.on("second-instance", () => ouvrir());

const RACINE = __dirname, MODS = path.join(RACINE, "modules"), DONNEES = app.getPath("userData");
const HOTE = /^[a-z0-9-]{2,30}$/;
const lire = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
function ecrire(f, x) { try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + ".tmp", JSON.stringify(x, null, 1)); fs.renameSync(f + ".tmp", f); } catch (e) { noter("socle", e); } }
const JOURNAL = path.join(DONNEES, "journal.txt");
function noter(qui, e) { const t = `${new Date().toISOString()} [${qui}] ${(e && e.stack) || e}\n`; console.error(t.trim()); try { if (fs.existsSync(JOURNAL) && fs.statSync(JOURNAL).size > 500000) fs.rmSync(JOURNAL); fs.appendFileSync(JOURNAL, t); } catch {} }

/* ---------- réglages ---------- */
const REG = path.join(DONNEES, "etabli.json");
const reg = { modules: {}, fenetre: null, ...lire(REG, {}) };
/* « comprendre » a rejoint « labo » dans un seul module, Builds */
if ("comprendre" in reg.modules) { reg.modules.labo = !!(reg.modules.comprendre || (reg.modules.labo ?? true)); delete reg.modules.comprendre; }
const RETIRES = new Set(["comprendre"]);
const garder = () => ecrire(REG, reg);
/* les deux langues sont choisies dans la barre ; la page les envoie ici pour l'icône, les services et leurs overlays */
const LG = ["fr", "en"], langueSys = () => /^fr/i.test(app.getLocale()) ? "fr" : "en";
const langues = () => ({ app: LG.includes(reg.langues?.app) ? reg.langues.app : langueSys(), jeu: LG.includes(reg.langues?.jeu) ? reg.langues.jeu : langueSys() });
const dit2 = (fr, en) => langues().app === "fr" ? fr : en;
const avecLangues = page => { const l = langues(); return `${page}${page.includes("?") ? "&" : "?"}app=${l.app}&jeu=${l.jeu}`; };

/* ---------- modules ---------- */
const mods = new Map(); // id -> { fiche, dossier, taille, erreur, service }
function poids(d) { let n = 0; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); n += f.isDirectory() ? poids(p) : fs.statSync(p).size; } return n; }
function decouvrir() {
  for (const id of fs.readdirSync(MODS)) {
    const dossier = path.join(MODS, id); if (!HOTE.test(id) || id === "base" || RETIRES.has(id) || !fs.existsSync(path.join(dossier, "module.json"))) continue;
    const m = { id, dossier, taille: poids(dossier), erreur: "", service: null };
    try { m.fiche = JSON.parse(fs.readFileSync(path.join(dossier, "module.json"), "utf8")); if (!m.fiche.nom || !Array.isArray(m.fiche.menu)) throw new Error("module.json : « nom » et « menu » sont obligatoires."); }
    catch (e) { m.fiche = { nom: { fr: id, en: id }, resume: { fr: "", en: "" }, menu: [] }; m.erreur = e.message; m.erreurFiche = true; noter(id, e); }
    mods.set(id, m);
  }
}
const actif = id => { const m = mods.get(id); return !!m && !m.erreurFiche && (reg.modules[id] ?? m.fiche.parDefaut !== false); };
const rang = m => Math.min(99, ...m.fiche.menu.map(x => x.ordre || 99));
const liste = () => [...mods.values()].sort((a, b) => rang(a) - rang(b)).map(m => ({ id: m.id, ...m.fiche, image: fs.existsSync(path.join(RACINE, "base", "images", m.id + ".webp")), imageModule: m.fiche.image || "", actif: actif(m.id), taille: m.taille, erreur: m.erreur, enFond: !!m.service }));

/* chaque service reçoit ce contexte et rien d'autre : tout ce qu'il prend est rendu à l'arrêt */
function contexte(m) {
  const messages = new Map(), demandes = new Map(), touches = new Set(), fenetres = new Map(), surLangues = new Set();
  const c = {
    id: m.id, version: m.fiche.version || "", dossier: m.dossier, donnees: path.join(DONNEES, "modules", m.id), dossierExe: app.isPackaged ? path.dirname(app.getPath("exe")) : DONNEES, appData: app.getPath("appData"), menu: [],
    get langues() { return langues(); }, surLangues: fn => { surLangues.add(fn); },
    recevoir: (ch, fn) => messages.set(ch, fn), repondre: (ch, fn) => demandes.set(ch, fn),
    envoyer(ch, x) { for (const w of BrowserWindow.getAllWindows()) { if (w.isDestroyed()) continue; for (const f of w.webContents.mainFrame.framesInSubtree) try { if (hote(f) === m.id) f.send("mod", ch, x); } catch {} } },
    raccourci(k, fn) { let ok = false; try { ok = globalShortcut.register(k, proteger(m, fn)); } catch {} if (ok) touches.add(k); return ok; },
    rendre(k) { for (const t of k ? [k] : [...touches]) if (touches.delete(t)) globalShortcut.unregister(t); },
    /** fenêtre propre au module (overlay). page : relative au module */
    fenetre(o, page) { const w = new BrowserWindow({ ...o, webPreferences: PREFS }); fenetres.set(w, page); w.on("closed", () => fenetres.delete(w)); w.removeMenu(); verrouiller(w); w.loadURL(`etabli://${m.id}/${avecLangues(page)}`); return w; },
    principale: () => win, ouvrir: () => ouvrir(m.fiche.menu[0]?.route), majMenu: () => plateau(), noter: e => noter(m.id, e), quitter, protege: fn => proteger(m, fn)
  };
  return { c, messages, demandes,
    langues() { for (const [w, page] of fenetres) if (!w.isDestroyed()) w.loadURL(`etabli://${m.id}/${avecLangues(page)}`); for (const fn of surLangues) proteger(m, fn)(langues()); },
    fin() { c.rendre(); messages.clear(); demandes.clear(); surLangues.clear(); for (const w of fenetres.keys()) if (!w.isDestroyed()) w.destroy(); } };
}
/* une erreur dans un module l'arrête, lui, et pas le reste */
const proteger = (m, fn) => (...a) => { try { const r = fn(...a); if (r && r.catch) r.catch(e => casse(m, e)); return r; } catch (e) { casse(m, e); } };
function casse(m, e) { noter(m.id, e); m.erreur = String((e && e.message) || e); arreter(m); prevenir(); }
async function demarrer(m) {
  if (m.service || !m.fiche.service) return; m.erreur = "";
  const x = contexte(m), f = path.join(m.dossier, m.fiche.service); m.service = x;
  try { fs.mkdirSync(x.c.donnees, { recursive: true }); x.arret = await require(f)(x.c); if (m.service !== x) { x.arret && x.arret(); x.fin(); } } catch (e) { casse(m, e); }
  plateau();
}
function arreter(m) {
  const x = m.service; if (!x) return; m.service = null;
  try { x.arret && x.arret(); } catch (e) { noter(m.id, e); }
  x.fin(); for (const k of Object.keys(require.cache)) if (k.startsWith(m.dossier + path.sep)) delete require.cache[k];
  plateau();
}

/* ---------- fichiers servis aux pages ---------- */
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".wasm": "application/wasm" };
const dans = (d, f) => { const r = path.relative(d, f); return !!r && !r.startsWith("..") && !path.isAbsolute(r); };
function trouver(u) {
  let p; try { p = decodeURIComponent(u.pathname).replace(/^\/+/, "") || "index.html"; } catch { return null; }
  let base = path.join(RACINE, "base"), id = u.host;
  if (id === "base") { const q = p.match(/^modules\/([^/]+)\/(.+)$/); if (q) { id = q[1]; p = q[2]; } }
  if (id !== "base") { const m = mods.get(id); if (!m || (!actif(id) && p !== m.fiche.image)) return null; base = m.dossier; } // l'image de la case reste visible
  const f = path.join(base, p); return dans(base, f) && f !== path.join(base, mods.get(id)?.fiche.service || "\0") ? { f, id } : null;
}
function regles(u, id) {
  if (id === "base" || u.host === "base") return "default-src 'none'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src blob:; style-src 'self' 'unsafe-inline'; img-src 'self' etabli: data: blob:; font-src 'self' data:; connect-src 'self' blob: data:; frame-src etabli:";
  return `default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self' ${(mods.get(id)?.fiche.reseau || []).map(h => "https://" + h).join(" ")}; object-src 'none'; frame-src 'none'`;
}
function servir() {
  protocol.handle("etabli", async req => {
    const u = new URL(req.url), r = trouver(u); if (!r) return new Response("Introuvable", { status: 404 });
    try { return new Response(await fs.promises.readFile(r.f), { headers: { "content-type": MIME[path.extname(r.f).toLowerCase()] || "application/octet-stream", "content-security-policy": regles(u, r.id), "cache-control": "no-store" } }); }
    catch { return new Response("Introuvable", { status: 404 }); }
  });
  /* aucune sortie sur Internet, sauf les sites déclarés par un module actif */
  const permis = () => new Set([...mods.values()].filter(m => actif(m.id)).flatMap(m => m.fiche.reseau || []));
  const S = session.defaultSession;
  S.webRequest.onBeforeRequest((d, cb) => { const u = new URL(d.url); cb({ cancel: /^(https?|wss?|ftp):$/.test(u.protocol) && !permis().has(u.host) }); });
  S.webRequest.onHeadersReceived((d, cb) => { if (!/^https:/.test(d.url)) return cb({}); const h = Object.fromEntries(Object.entries(d.responseHeaders || {}).filter(([k]) => !/^access-control-allow-origin$/i.test(k))); h["Access-Control-Allow-Origin"] = ["*"]; cb({ responseHeaders: h }); });
  S.setPermissionRequestHandler((_, p, cb) => cb(p === "clipboard-sanitized-write")); S.setPermissionCheckHandler((_, p) => p === "clipboard-sanitized-write");
}

/* ---------- fenêtre principale et icône près de l'horloge ---------- */
let win = null, tray = null, fini = false;
const PREFS = { preload: path.join(RACINE, "preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false, nodeIntegrationInSubFrames: true, backgroundThrottling: false, spellcheck: false };
const icone = () => nativeImage.createFromPath(path.join(RACINE, "base", "icone.png"));
const hote = f => { try { const u = new URL(f.url); return u.protocol === "etabli:" ? u.host : ""; } catch { return ""; } };
function dehors(url) { try { if (new URL(url).protocol === "https:") shell.openExternal(url); } catch {} }
function verrouiller(w) {
  w.webContents.setWindowOpenHandler(({ url }) => { dehors(url); return { action: "deny" }; });
  w.webContents.on("will-navigate", e => { if (e.url.split("#")[0].split("?")[0] !== w.webContents.getURL().split("#")[0].split("?")[0]) { e.preventDefault(); dehors(e.url); } });
  w.webContents.on("will-frame-navigate", e => { if (!e.isMainFrame && !e.url.startsWith("etabli:") && !e.url.startsWith("about:")) { e.preventDefault(); dehors(e.url); } });
}
const visible = b => b && screen.getAllDisplays().some(({ workArea: a }) => b.x + 80 < a.x + a.width && b.x + b.width - 80 > a.x && b.y >= a.y - 10 && b.y + 60 < a.y + a.height);
function ouvrir(route) {
  if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); if (route) win.webContents.send("aller", route); return; }
  const b = visible(reg.fenetre) ? reg.fenetre : { width: 1500, height: 950 };
  win = new BrowserWindow({ width: b.width, height: b.height, ...(b.x !== undefined ? { x: b.x, y: b.y } : {}), minWidth: 480, minHeight: 420, show: false, backgroundColor: "#16201f", title: "L'Établi", icon: icone(), autoHideMenuBar: true, webPreferences: PREFS });
  const w = win; w.removeMenu(); verrouiller(w); if (reg.fenetre?.max) w.maximize();
  w.loadURL("etabli://base/index.html" + (route ? "#/" + route : "")); w.once("ready-to-show", () => w.show());
  w.webContents.on("before-input-event", (e, i) => { if (i.type !== "keyDown") return; if (i.key === "F5" || (i.control && i.key.toLowerCase() === "r")) { w.webContents.reload(); e.preventDefault(); } if (i.control && i.shift && i.key.toLowerCase() === "i") w.webContents.toggleDevTools(); });
  w.on("close", () => { reg.fenetre = { ...w.getNormalBounds(), max: w.isMaximized() }; garder(); });
  w.on("closed", () => { win = null; });
}
const enFond = () => [...mods.values()].filter(m => m.service);
function plateau() {
  const l = enFond();
  if (!l.length || fini) { tray?.destroy(); tray = null; if (!win && !fini) quitter(); return; }
  if (!tray) try { tray = new Tray(icone().resize({ width: 16, height: 16 })); tray.setToolTip("L'Établi"); tray.on("click", () => ouvrir()); } catch (e) { return noter("socle", e); }
  tray.setContextMenu(Menu.buildFromTemplate([{ label: dit2("Ouvrir L'Établi", "Open L'Établi"), click: () => ouvrir() }, ...l.flatMap(m => [{ type: "separator" }, { label: dit2(m.fiche.nom.fr, m.fiche.nom.en) || m.id, enabled: false }, ...m.service.c.menu]), { type: "separator" }, { label: dit2("Quitter", "Quit"), click: quitter }]));
}
function quitter() { fini = true; app.quit(); }

/* ---------- demandes des pages ---------- */
const deBase = e => e.senderFrame && hote(e.senderFrame) === "base";
const etat = () => ({ modules: liste(), version: app.getVersion(), maj: { ...MAJ.etat(), auto: reg.majAuto !== false } });
function prevenir() { if (win && !win.isDestroyed()) win.webContents.send("etat", etat()); }
ipcMain.on("etat", e => { e.returnValue = deBase(e) ? etat() : null; });
ipcMain.handle("activer", async (e, id, oui) => { if (!deBase(e) || !mods.has(id)) return etat(); reg.modules[id] = !!oui; garder(); const m = mods.get(id); m.erreur = ""; if (oui) await demarrer(m); else arreter(m); prevenir(); return etat(); });
ipcMain.handle("memoire", e => deBase(e) ? app.getAppMetrics().reduce((s, p) => s + (p.memory.privateBytes || p.memory.workingSetSize), 0) * 1024 : 0);
ipcMain.on("langues", (e, l) => {
  if (!deBase(e) || !l || !LG.includes(l.app) || !LG.includes(l.jeu)) return;
  const a = langues(); reg.langues = { app: l.app, jeu: l.jeu }; garder(); if (a.app === l.app && a.jeu === l.jeu) return;
  for (const m of enFond()) m.service?.langues(); plateau();
});
ipcMain.on("donnees", e => { if (deBase(e)) shell.openPath(DONNEES); });
ipcMain.on("maj-chercher", e => { if (deBase(e)) MAJ.chercher(); });
ipcMain.on("maj-installer", e => { if (deBase(e)) MAJ.installer(); });
ipcMain.on("maj-auto", (e, oui) => { if (!deBase(e)) return; reg.majAuto = !!oui; garder(); prevenir(); });
ipcMain.on("relancer", e => { if (deBase(e)) { app.relaunch(); quitter(); } });
const service = e => { const id = e.senderFrame && hote(e.senderFrame), m = mods.get(id); return m && m.service ? m : null; };
ipcMain.on("mod", (e, ch, a) => { const m = service(e), fn = m && m.service.messages.get(ch); if (fn && Array.isArray(a)) proteger(m, fn)(e, ...a); });
ipcMain.handle("mod", (e, ch, a) => { const m = service(e), fn = m && m.service.demandes.get(ch); return fn && Array.isArray(a) ? proteger(m, fn)(e, ...a) : null; });

/* ---------- mise à jour : les fichiers sont remplacés sur le disque, la page propose de redémarrer ---------- */
const FICHE = path.join(RACINE, "package.json"), marque = () => { try { return fs.statSync(FICHE).mtimeMs; } catch { return 0; } };
let dit = false, marque0 = marque();
function maj() { const m = marque(); if (!dit && m && m !== marque0 && lire(FICHE, null)) { dit = true; if (win) win.webContents.send("maj"); else dit = false; } }

/* ---------- mise à jour depuis GitHub, après un clic : voir maj.js ---------- */
const MAJ = require("./maj.js")({
  app, session, racine: RACINE, retires: RETIRES, noter: e => noter("mise à jour", e), dire: () => prevenir(),
  arreter() { dit = true; fini = true; for (const m of enFond()) arreter(m); },
  reprendre() { fini = false; dit = false; marque0 = marque(); if (!win) ouvrir("modules"); for (const m of mods.values()) if (actif(m.id) && !m.erreur) demarrer(m); },
  relancer() { app.relaunch(); quitter(); }
});
const chercherSeul = () => { if (reg.majAuto !== false) MAJ.chercher(); };

app.whenReady().then(async () => {
  if (process.platform === "win32") app.setAppUserModelId("liargo.etabli-poe2");
  Menu.setApplicationMenu(null); decouvrir(); servir(); ouvrir();
  for (const m of mods.values()) if (actif(m.id)) await demarrer(m);
  prevenir(); setInterval(maj, 4000); setTimeout(chercherSeul, 5000); setInterval(chercherSeul, 6 * 3600e3);
}).catch(e => { noter("socle", e); dialog.showErrorBox("L'Établi", String(e.stack || e)); app.exit(1); });
/* erreur qui échappe à tout le monde : on retrouve le module fautif dans la pile */
process.on("uncaughtException", e => { const m = [...mods.values()].find(m => String(e && e.stack).includes(m.dossier)); if (m) casse(m, e); else noter("socle", e); });
process.on("unhandledRejection", e => noter("socle", e));
app.on("window-all-closed", () => { if (MAJ.enEchange()) return; if (!enFond().length || fini) app.quit(); });
app.on("before-quit", e => { if (MAJ.enEchange()) return e.preventDefault(); /* resources/app est en cours d'échange */ fini = true; for (const m of enFond()) arreter(m); });
app.on("will-quit", () => globalShortcut.unregisterAll());
