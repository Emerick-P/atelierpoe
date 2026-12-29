"use strict";
/* Mises à jour : cherche la dernière version publiée sur GitHub, la télécharge et la met en place après un clic.
   Seul le dossier resources/app est remplacé. L'exe, notes-suivi.json et %APPDATA% ne sont jamais touchés.
   La nouvelle version est écrite et contrôlée à côté (app-nouvelle, puis app-prete), puis les dossiers sont échangés ; l'ancienne reste dans app-ancienne. */
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto"), { promisify } = require("util");
const DEPOT = "https://github.com/Emerick-P/atelierpoe/releases", HOTES = new Set(["github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com"]);
const MAX = 300e6, FORMAT = 1, attendre = ms => new Promise(r => setTimeout(r, ms)), sha = b => crypto.createHash("sha256").update(b).digest("hex");
const nombres = v => /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(v) ? v.split(".").map(Number) : null;
/** a est-elle plus récente que b ? */
function plusRecente(a, b) { const x = nombres(a), y = nombres(b); if (!x || !y) return false; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
class Refus extends Error { constructor(code, detail) { super(detail || code); this.code_maj = code; } }
const CHEMIN = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;
/** la fiche vient d'Internet : rien n'est utilisé sans contrôle */
function controler(f) {
  const mauvais = d => { throw new Refus("integrite", "maj.json : " + d); };
  if (!f || typeof f !== "object" || typeof f.version !== "string" || !nombres(f.version)) mauvais("version");
  if (f.format !== FORMAT || typeof f.electron !== "string" || !nombres(f.electron)) return { version: f.version, manuel: true };
  if (f.fichier !== `maj-${f.version}.bin.gz` || !Number.isInteger(f.taille) || f.taille <= 0 || f.taille > MAX || !/^[0-9a-f]{64}$/.test(f.sha256) || !Array.isArray(f.fichiers)) mauvais("paquet");
  const vus = new Set(); let total = 0;
  for (const x of f.fichiers) {
    if (!x || typeof x.chemin !== "string" || !CHEMIN.test(x.chemin) || x.chemin.split("/").some(p => p.endsWith(".")) || vus.has(x.chemin.toLowerCase())) mauvais("chemin");
    if (!Number.isInteger(x.taille) || x.taille < 0 || !/^[0-9a-f]{64}$/.test(x.sha256)) mauvais("fichier");
    vus.add(x.chemin.toLowerCase()); total += x.taille;
  }
  if (total > MAX || !["package.json", "main.js", "preload.js", "base/index.html"].every(x => vus.has(x))) mauvais("contenu");
  return { ...f, total, manuel: f.electron.split(".")[0] !== process.versions.electron.split(".")[0] };
}
const VERROU = ["EPERM", "EBUSY", "EACCES"];
/** Windows refuse parfois un renommage pendant qu'un antivirus lit le dossier : on insiste un peu */
async function renommer(a, b) { for (let i = 0; ; i++) try { return fs.renameSync(a, b); } catch (e) { if (i >= 20 || !VERROU.includes(e.code)) throw e; await attendre(250); } }
/** met en place le premier dossier qui accepte d'être renommé, sans rendre la main : à ce moment resources/app n'existe plus */
function placer(choix, cible) {
  const z = new Int32Array(new SharedArrayBuffer(4)); let err;
  for (let i = 0; i < 24; i++) { for (const d of choix) try { fs.renameSync(d, cible); return d; } catch (e) { err ||= e; } Atomics.wait(z, 0, 0, 250); }
  for (const d of choix) try { fs.cpSync(d, cible, { recursive: true }); return d; } catch { try { fs.rmSync(cible, { recursive: true, force: true }); } catch {} }
  throw err;
}
const effacer = d => fs.rmSync(d, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
/** o : app, session, racine, retires, noter(e), dire(), arreter(), reprendre(), relancer() */
module.exports = function miseAJour(o) {
  const ESSAI = process.env.ETABLI_MAJ_ESSAI || "", ici = o.app.getVersion(), RES = path.dirname(o.racine), NEUF = path.join(RES, "app-nouvelle"), PRETE = path.join(RES, "app-prete"), VIEUX = path.join(RES, "app-ancienne");
  const possible = o.app.isPackaged || !!ESSAI; // depuis les sources, bureau/app est produit par la construction
  const e = { possible, etape: "repos", version: "", taille: 0, recu: 0, erreur: "" }; let fiche = null, S = null, occupe = false, echange = false, casse = false;
  const adresse = f => ESSAI ? ESSAI + f : f === "maj.json" ? `${DEPOT}/latest/download/${f}` : `${DEPOT}/download/v${fiche.version}/${f}`;
  const dire = x => { Object.assign(e, x); o.dire(); };
  /* session à part : les pages gardent leur réseau filtré, et celle-ci ne joint que GitHub */
  function reseau() {
    if (S) return S; S = o.session.fromPartition("maj");
    S.webRequest.onBeforeRequest((d, cb) => { const u = new URL(d.url); cb({ cancel: !(ESSAI && d.url.startsWith(ESSAI)) && !(u.protocol === "https:" && HOTES.has(u.host)) }); });
    return S;
  }
  /** lit une adresse en entier ; abandonne après 30 s sans rien recevoir, ou au-delà de max octets */
  async function lire(f, max, avance) {
    const stop = new AbortController(); let t; const relance = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), 30000); }; relance();
    try {
      const r = await reseau().fetch(adresse(f), { signal: stop.signal, cache: "no-store", credentials: "omit" }); if (!r.ok) throw new Error(`${f} : réponse ${r.status}`);
      const L = []; let n = 0; for await (const b of r.body) { relance(); n += b.length; if (n > max) throw new Refus("integrite", f + " : plus gros que prévu"); L.push(Buffer.from(b)); avance && avance(n); }
      return Buffer.concat(L);
    } catch (x) { throw x instanceof Refus ? x : new Refus("reseau", String((x && x.message) || x)); } finally { clearTimeout(t); }
  }
  function rate(x) { const c = x.code_maj || "ecriture"; if (c !== "reseau") o.noter(x); dire({ etape: "erreur", erreur: c }); }
  async function chercher() {
    if (!possible || occupe) return; occupe = true; const connue = ["dispo", "manuel"].includes(e.etape) && { ...e }; if (!connue) dire({ etape: "cherche", erreur: "" });
    try {
      const b = await lire("maj.json", 2e6); let j; try { j = JSON.parse(b.toString("utf8")); } catch { throw new Refus("integrite", "maj.json illisible"); }
      fiche = controler(j); const neuf = plusRecente(fiche.version, ici);
      dire(neuf ? { etape: fiche.manuel ? "manuel" : "dispo", version: fiche.version, taille: fiche.taille || 0 } : { etape: "ajour", version: "" });
    } catch (x) { if (connue) dire(connue); else rate(x); } finally { occupe = false; }
  }
  function ecrireNeuf(tout) {
    effacer(NEUF); effacer(PRETE); let p = 0;
    for (const x of fiche.fichiers) {
      const b = tout.subarray(p, p += x.taille); if (b.length !== x.taille || sha(b) !== x.sha256) throw new Refus("integrite", x.chemin);
      const f = path.join(NEUF, ...x.chemin.split("/")); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b);
      if (sha(fs.readFileSync(f)) !== x.sha256) throw new Refus("ecriture", x.chemin + " mal écrit");
    }
    if (p !== tout.length || JSON.parse(fs.readFileSync(path.join(NEUF, "package.json"), "utf8")).version !== fiche.version) throw new Refus("integrite", "contenu inattendu");
    /* un module ajouté par l'utilisateur n'est pas dans le paquet : il suit */
    const M = path.join(o.racine, "modules"); for (const id of fs.readdirSync(M)) if (!o.retires.has(id) && !fs.existsSync(path.join(NEUF, "modules", id))) fs.cpSync(path.join(M, id), path.join(NEUF, "modules", id), { recursive: true });
  }
  async function installer() {
    if (!possible || occupe || !fiche || fiche.manuel || !plusRecente(fiche.version, ici)) return; occupe = true;
    try {
      dire({ etape: "telecharge", recu: 0, erreur: "" }); let vu = 0;
      const gz = await lire(fiche.fichier, fiche.taille, n => { if (Date.now() - vu > 300) { vu = Date.now(); dire({ recu: n }); } });
      if (gz.length !== fiche.taille || sha(gz) !== fiche.sha256) throw new Refus("integrite", fiche.fichier);
      dire({ etape: "installe", recu: gz.length }); let tout; try { tout = await promisify(zlib.gunzip)(gz, { maxOutputLength: fiche.total + 1 }); } catch (x) { throw new Refus("integrite", String(x)); }
      ecrireNeuf(tout);
      await renommer(NEUF, PRETE); effacer(VIEUX); // ce qui peut être refusé l'est avant de toucher à l'app
      echange = true; o.arreter(); await renommer(o.racine, VIEUX);
      const mis = placer([PRETE, VIEUX], o.racine); if (mis === VIEUX) throw new Refus("ecriture", "la nouvelle version n'a pas pu être mise en place");
      echange = false; o.relancer();
    } catch (x) {
      const debout = fs.existsSync(path.join(o.racine, "package.json")); casse = !debout; // dans ce cas, le message reste affiché et plus rien n'est tenté
      if (debout) for (const d of [NEUF, PRETE]) try { effacer(d); } catch {}
      if (echange) { echange = false; o.reprendre(); } rate(debout ? x : new Refus("casse", String((x && x.stack) || x)));
    } finally { occupe = casse; }
  }
  return { etat: () => ({ ...e }), enEchange: () => echange, chercher, installer };
};
