/* Reconnaissance du module Rituel, sans le jeu.   node tests/rituel.js [capture.raw]   (RITUEL_PASSE=couleur ou gris : un seul passage)
   1. Chaque objet connu, posé dans une fenêtre simulée (fond du jeu, bruit, position et réglage au demi-point près), doit être reconnu et rien d'autre.
   2. Sans fenêtre, rien n'est trouvé. 3. Une case d'un dessin inconnu donne « ? », jamais un nom.
   capture.raw : bande réelle 1280 x 416 en rouge vert bleu ; ne pas en mettre dans le dépôt, on y voit des noms de joueurs. */
const L = require('../bureau/modules/rituel/lecture.js'), fs = require('fs'), path = require('path');
const { objets, GRILLE: G, C } = L, B = fs.readFileSync(path.join(__dirname, '../bureau/modules/rituel/icones.bin')), R = require('../bureau/modules/rituel/repere.json');
const W = 1280, H = 416; let g = 7, ko = 0; const al = () => (g = (g * 16807) % 2147483647) / 2147483647, ok = (n, c, x = '') => { if (!c) ko++; console.log(c ? 'ok   ' : 'ÉCHEC', n, c ? '' : x); };
let n = 0; for (const o of objets) { o.d = n; n += o.w * o.h * C * C * 4; }
function scene(fenetre, x0, y0) {
  const px = Buffer.alloc(W * H * 3); for (let i = 0; i < px.length; i++) px[i] = 20 + 40 * al();
  if (!fenetre) return px;
  const gx = x0 + R.gx, gy = y0 - R.y + G.y; for (let y = Math.floor(gy); y < Math.ceil(gy + 351); y++) for (let x = Math.floor(gx); x < gx + 421; x++) for (let i = 0; i < 3; i++) px[(y * W + x) * 3 + i] = 5 + 4 * al();
  for (const p of R.parties) for (const [x, y, v] of p) px.fill(v, ((y0 + y) * W + x0 + x) * 3, ((y0 + y) * W + x0 + x) * 3 + 6);
  return px;
}
function poser(px, o, c, l, x0, y0, art, gris) {
  const gx = x0 + R.gx + c * G.pas, gy = y0 - R.y + G.y + l * G.pas, fond = al() < .3 ? [45, 8, 8] : [8, 8, 34], gain = .9 + .15 * al(), w = o.w * C, h = o.h * C;
  for (let y = Math.ceil(gy); y < gy + o.h * G.pas; y++) for (let x = Math.ceil(gx); x < gx + o.w * G.pas; x++) {
    const fx = Math.min(w - 1.001, Math.max(0, (x + .5 - gx) / G.pas * C - .5)), fy = Math.min(h - 1.001, Math.max(0, (y + .5 - gy) / G.pas * C - .5)), a = Math.floor(fx), b = Math.floor(fy), s = [0, 0, 0, 0];
    for (const [i, j, t] of [[a, b, (1 - fx + a) * (1 - fy + b)], [a + 1, b, (fx - a) * (1 - fy + b)], [a, b + 1, (1 - fx + a) * (fy - b)], [a + 1, b + 1, (fx - a) * (fy - b)]]) { const q = art ? null : o.d + (j * w + i) * 4; for (let k = 0; k < 4; k++) s[k] += t * (art ? art(i, j, k) : B[q + k]); }
    if (gris) { const v = (s[0] * .299 + s[1] * .587 + s[2] * .114) * .59; s[0] = s[1] = s[2] = v; }
    const bruit = 10 * (al() - .5);
    for (let k = 0; k < 3; k++) px[(y * W + x) * 3 + k] = Math.max(0, Math.min(255, (s[k] * s[3] + fond[k] * (255 - s[3])) / 255 * gain + (gris ? bruit * .5 : 10 * (al() - .5))));
  }
}
/* comme service.js, mais avec une grille d'un demi-point de travers : c'est ce qui arrive en jeu quand elle a été réglée sur d'autres objets */
const lire = px => { let q = L.reperer(px, W, H); if (!q) return null; q = L.ajuster(px, W, H, false, q); q.x += [-.5, 0, .5][Math.floor(al() * 3)]; q.y += [-.5, 0, .5][Math.floor(al() * 3)];
  const f = (dx, dy) => L.decouper(px, W, H, false, { x: q.x + dx, y: q.y + dy }); return L.lire(f(0, 0), f); };
const nom = k => objets.find(o => o.k === k).en;

/* deux passages : tous les objets en couleur, puis un sur trois en gris (pas assez de tribut) */
for (const gris of { couleur: [false], gris: [true] }[process.env.RITUEL_PASSE] || [false, true]) {
const reste = objets.filter((_, i) => !gris || i % 3 === 0).sort((a, b) => b.h - a.h || b.w - a.w), faux = [], rates = [], flou = []; let poses = 0, perdus = 0; console.log(gris ? '--- en gris' : '--- en couleur');
while (reste.length) {
  const x0 = Math.floor(20 + al() * (W - 480)), y0 = R.y, px = scene(true, x0, y0), pris = new Set(), mis = [];
  for (let l = 0; l < G.lignes; l++) for (let c = 0; c < G.cols; c++) {
    const i = reste.findIndex(o => { if (c + o.w > G.cols || l + o.h > G.lignes) return false; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (pris.has((l + y) * 100 + c + x)) return false; return true; }); if (i < 0) continue;
    const [o] = reste.splice(i, 1); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) pris.add((l + y) * 100 + c + x); poser(px, o, c, l, x0, y0, null, gris); mis.push({ o, c, l });
  }
  const r = lire(px); if (!r) { perdus++; continue; } poses += mis.length;
  for (const m of mis) { const v = r.find(x => x.c === m.c && x.l === m.l); if (!v || !v.ids.length) rates.push(m.o.en); else if (!v.ids.includes(m.o.k)) faux.push(m.o.en + ' lu ' + v.ids.map(nom)); else if (v.ids.length > 1) flou.push([m.o, v.ids]); }
}
ok('fenêtre toujours trouvée', !perdus, perdus); ok(`${poses} objets posés, aucun pris pour un autre`, !faux.length, faux.slice(0, 20));
console.log('non reconnus (affichés « ? ») :', rates.length, rates.slice(0, 30).join(', ')); ok(gris ? 'moins de 3 % non reconnus' : 'moins de 1 % non reconnus', rates.length < poses * (gris ? .03 : .01));
console.log('dessin partagé (fourchette de prix) :', flou.length, '; uniques :', flou.filter(([o]) => o.k.startsWith('u:')).map(([o, l]) => o.en + ' = ' + l.map(nom).join('/')).join(', ') || 'aucune', '; omens :', flou.filter(([o]) => /^Omen/.test(o.en)).map(([o, l]) => o.en + ' = ' + l.map(nom).join('/')).join(', ') || 'aucun');
}
let vus = 0; for (let i = 0; i < 40; i++) if (lire(scene(false))) vus++; ok('sans fenêtre : rien', !vus, vus);
let noms = 0, doute = 0; for (let i = 0; i < 40; i++) { const px = scene(true, 200, R.y), f = [al(), al(), al(), 3 + al() * 9]; poser(px, { w: 2, h: 2 }, 3, 3, 200, R.y, (x, y, k) => k === 3 ? (Math.hypot(x - 16, y - 16) < 14 ? 255 : 0) : 255 * f[k] * (.5 + .5 * Math.sin((x * (k + 1) + y) / f[3]))); const r = lire(px); if (r.some(x => x.ids.length)) { noms++; console.log(JSON.stringify(r)); } else if (r.length === 1) doute++; }
ok('dessin inconnu : jamais de nom', !noms, noms); ok('dessin inconnu : signalé', doute === 40, doute);
if (process.argv[2]) { const t = performance.now(), r = lire(fs.readFileSync(process.argv[2])); console.log('capture réelle,', (performance.now() - t).toFixed(0), 'ms'); for (const x of r || []) console.log(' ', x.c, x.l, x.s.toFixed(3), x.ids.map(nom).join(' ou ') || '?'); }
console.log(ko ? ko + ' échec(s)' : 'tout passe'); process.exit(ko ? 1 : 0);
