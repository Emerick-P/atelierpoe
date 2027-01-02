"use strict";
/* Journal du jeu (Client.txt), en lecture seule : dit seulement si le joueur est dans le temple. Le jeu y écrit l'identifiant de chaque zone et sa graine,
   les mêmes dans toutes les langues. Il n'écrit rien quand on change de salle. Le chat n'est ni gardé ni analysé. */
const { execFile } = require("child_process"), fs = require("fs"), path = require("path");
const FIN = 4 << 20, ZONE = /^.{0,80}\[\w+ Client \d+\] Generating level \d+ area "([^"]+)"(?: with seed (\d+))?/;
/** graine du temple, "" ailleurs, null si la ligne ne dit rien */
const lireLigne = l => { if (l.includes("LOG FILE OPENING")) return ""; const m = l.match(ZONE); return m ? (m[1].startsWith("IncursionTemple") ? m[2] || "?" : "") : null; };

const registre = k => new Promise(r => execFile("reg", ["query", k, "/v", "SteamPath"], { windowsHide: true }, (e, s) => r(e ? "" : (s.match(/SteamPath\s+REG_SZ\s+(.+)/) || [])[1]?.trim() || "")));
async function trouver() {
  if (process.env.TEMPLE_JOURNAL) return process.env.TEMPLE_JOURNAL;
  if (process.platform !== "win32") return "";
  const libs = new Set(), pf = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  for (const s of [await registre("HKCU\\Software\\Valve\\Steam"), path.join(pf, "Steam")]) if (s) {
    libs.add(path.normalize(s));
    try { for (const m of fs.readFileSync(path.join(s, "steamapps", "libraryfolders.vdf"), "utf8").matchAll(/"path"\s+"([^"]+)"/g)) libs.add(path.normalize(m[1].replace(/\\\\/g, "\\"))); } catch {}
  }
  let mieux = "", t = 0;
  for (const f of [...[...libs].map(l => path.join(l, "steamapps", "common", "Path of Exile 2")), path.join(pf, "Grinding Gear Games", "Path of Exile 2")].map(d => path.join(d, "logs", "Client.txt")))
    try { const m = fs.statSync(f).mtimeMs; if (m > t) { t = m; mieux = f; } } catch {}
  return mieux;
}
/** appelle dire(graine) à chaque changement de zone ; rend { lire, trouve } : lire() est à rappeler régulièrement */
function suivre(dire) {
  let f = "", pos = -1, reste = "", occupe = false, essai = 0, graine = null;
  const s = { trouve: null, async lire() {
    if (occupe) return; occupe = true;
    try {
      if (!f) { if (Date.now() < essai) return; essai = Date.now() + 30000; f = await trouver(); s.trouve = !!f; if (!f) return; }
      const { size } = await fs.promises.stat(f);
      if (pos < 0 || size < pos) { pos = Math.max(0, size - FIN); reste = ""; }
      if (size === pos) return;
      const h = await fs.promises.open(f, "r"); let g = null;
      try {
        while (pos < size) {
          const b = Buffer.alloc(Math.min(1 << 20, size - pos)), { bytesRead } = await h.read(b, 0, b.length, pos); if (!bytesRead) break; pos += bytesRead;
          const l = (reste + b.toString("latin1", 0, bytesRead)).split(/\r?\n/); reste = l.pop();
          for (const x of l) g = lireLigne(x) ?? g;
        }
      } finally { await h.close(); }
      if (g !== null && g !== graine) dire(graine = g);
    } catch { f = ""; pos = -1; s.trouve = false; } finally { occupe = false; }
  } };
  return s;
}
module.exports = { suivre, lireLigne };
