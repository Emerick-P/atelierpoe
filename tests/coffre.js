/* Coffre : cases libres de l'onglet Monnaie, sans le jeu.   node tests/coffre.js [case.rgb largeur hauteur x y]
   1. Chaque objet connu, posé dans une case simulée avec du bruit, est reconnu et rien d'autre. 2. Un dessin retiré de la liste donne « ? », jamais un autre nom.
   case.rgb : morceau réel d'une capture, 3 octets par point ; x y : coin de la case dans ce morceau. Affiche seulement ce qui est lu. */
const L = require('../bureau/modules/coffre/lecture.js'), G = require('../bureau/modules/coffre/glyphes.json'), fs = require('fs');
const { ZONE: Z, COULEUR } = L, X = 165, Y = 833, onglet = { cases: [], libres: [[X, Y]] }, pos = { dx: 0, dy: 0 };
let g = 7, ko = 0; const al = () => (g = (g * 16807) % 2147483647) / 2147483647, ok = (n, l) => { if (l.length) ko++; console.log(l.length ? 'ÉCHEC' : 'ok   ', n, l.join(', ')); };
const scene = f => { const px = Buffer.alloc(Z.w * Z.h * 3, 8); f((x, y, c, v) => { px[((Y - Z.y + y) * Z.w + X - Z.x + x) * 3 + c] = Math.max(0, Math.min(255, v)); }); return L.lire(L.preparer(px, Z.w, Z.h, 3, false), onglet, pos)[0]; };
const poser = d => scene(mettre => {
  for (let y = 0; y < 74; y++) for (let x = 0; x < 74; x++) for (let c = 0; c < 3; c++) mettre(x, y, c, d[((y >> 1) * 37 + (x >> 1)) * 3 + c] + 16 * (al() - .5));
  const six = G.chiffres['6']; for (const [a, b] of six.b) for (let c = 0; c < 3; c++) mettre(G.x + a, G.y + b, c, 5); for (const [a, b] of six.e) for (let c = 0; c < 3; c++) mettre(G.x + a, G.y + b, c, 230);
});
const ids = Object.keys(COULEUR), rates = [], faux = [], inventes = [];
for (const id of ids) {
  const d = COULEUR[id], r = poser(d); if (r.id && r.id !== id) faux.push(id + ' lu ' + r.id); else if (!r.id || r.n !== 6) rates.push(id + ' (' + r.n + ')');
  delete COULEUR[id]; const s = poser(d); COULEUR[id] = d; if (s.id) inventes.push(id + ' lu ' + s.id);
}
console.log(ids.length, 'objets'); ok('aucun pris pour un autre', faux); ok('tous reconnus, quantité 6', rates); ok('dessin inconnu : « ? »', inventes);
if (process.argv[2]) { const [, , f, w, h, x0, y0] = process.argv, p = fs.readFileSync(f); const r = scene(m => { for (let y = 0; y < 74 && y + +y0 < h; y++) for (let x = 0; x < 74 && x + +x0 < w; x++) for (let c = 0; c < 3; c++) m(x, y, c, p[((y + +y0) * w + x + +x0) * 3 + c]); }); console.log('capture :', r.id || '?', 'quantité', r.n); }
console.log(ko ? ko + ' échec(s)' : 'tout passe'); process.exit(ko ? 1 : 0);
