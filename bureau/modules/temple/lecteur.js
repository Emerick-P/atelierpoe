"use strict";
/* Le calcul et la lecture d'image, à part (worker) : l'app ne se fige jamais. Il garde l'état du temple ; service.js ne fait que le servir. */
const { parentPort, workerData } = require("worker_threads"), fs = require("fs"), path = require("path"), T = require("./moteur.js");
let etat = T.reprendre(workerData.etat || ""), plan = null, modeles = null, reglages = workerData.reglages, avant = [], dernier = "", ms = 0;
const ouvrir = T.ouvrirModeles(fs.readFileSync(path.join(__dirname, "modeles.bin"))).then(m => { modeles = m; });
etat = T.regler(etat, reglages);
const garder = () => { avant.push(etat); if (avant.length > 30) avant.shift(); };
function calculer() { const t = performance.now(); try { plan = T.calculer(etat); } catch (e) { plan = null; parentPort.postMessage({ t: "erreur", m: String(e && e.stack || e) }); } ms = Math.round(performance.now() - t); }
function dire(x = {}) { parentPort.postMessage({ t: "vue", vue: T.vue(etat, plan), etat: JSON.stringify(etat), annuler: avant.length, ms, ...x }); }
/* image BGR (3 octets par point) vers RVBA */
function rvba(b, n) { const d = new Uint8ClampedArray(n * 4); for (let i = 0, j = 0; j < n * 4; i += 3, j += 4) { d[j] = b[i + 2]; d[j + 1] = b[i + 1]; d[j + 2] = b[i]; d[j + 3] = 255; } return d; }
const ACTIONS = {
  case: ({ i, carte }) => { garder(); etat = T.poserCase(etat, i, carte); },
  main: ({ main, sacrifice }) => { garder(); etat = T.changerMain(etat, main, sacrifice); },
  sac: ({ sac }) => { garder(); etat = T.changerSac(etat, sac); },
  valider: () => { if (!plan) return; garder(); etat = T.valider(etat, plan); },
  vider: () => { garder(); etat = T.regler(T.vider(etat), reglages); },
  exemple: () => { garder(); etat = T.regler({ ...T.neuf(), ...T.demo() }, reglages); },
  annuler: () => { if (avant.length) etat = T.regler(avant.pop(), reglages); },
  regler: m => { reglages = m.reglages; etat = T.regler(etat, reglages); },
};
parentPort.on("message", async m => {
  try {
    if (m.t === "image") {
      await ouvrir; const t = performance.now(), r = T.lire({ width: m.w, height: m.h, data: rvba(m.px, m.w * m.h) }, modeles), duree = Math.round(performance.now() - t);
      if (!r) { dernier = ""; return parentPort.postMessage({ t: "lu", console: false, duree }); }
      const g = r.geometry, geo = { x: g.x / m.w, y: g.y / m.h, dx: g.dx / m.h, dy: g.dy / m.h };
      if (!m.grande) return parentPort.postMessage({ t: "lu", console: true, petite: true, geo, duree });
      const photo = T.photoDe(r);
      /* carte ouverte en plein passage : rien à poser, et les salles finies sont grises, donc mal lues. On n'y touche pas, sauf console de l'Architecte (rewards). */
      if (m.dedans && !photo.rewards) { dernier = ""; return parentPort.postMessage({ t: "lu", console: true, geo, duree, passage: true }); }
      const pareil = photo.print === dernier; dernier = photo.print;
      /* une image ne compte qu'après deux lectures identiques : une animation ou une infobulle peut cacher une salle */
      if (!pareil) return parentPort.postMessage({ t: "lu", console: true, geo, duree, attend: true });
      const s = T.suivre(etat, plan, photo);
      if (!s.doute) {
        const change = JSON.stringify(s.etat) !== JSON.stringify(etat), p = plan; if (change) garder();
        etat = s.etat; plan = s.plan ?? null; if (!plan) calculer(); if (change || plan !== p) dire();
      }
      return parentPort.postMessage({ t: "lu", console: true, geo, duree, doute: s.doute ? s.doute.length || 1 : 0, main: !!photo.hand?.length, cases: photo.uncertain });
    }
    const f = ACTIONS[m.t]; if (f) { f(m); calculer(); dernier = ""; }
    dire();
  } catch (e) { parentPort.postMessage({ t: "erreur", m: String(e && e.stack || e), image: m.t === "image" }); }
});
calculer(); dire();
