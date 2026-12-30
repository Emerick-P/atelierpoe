"use strict";
/* Lecture de la fenêtre Faveurs de Ritual à partir d'une image. Aucun accès au système ici : se teste seul.
   L'image reçue est une bande de l'écran, sur toute sa largeur, réduite comme si le jeu faisait 720 px de haut. Les mesures sont donc en demi-pixels de 1440. */
const fs = require("fs"), path = require("path");
const BANDE = { y: 240, h: 832 };                                     /* bande lue, pour un jeu de 1440 de haut */
const GRILLE = { y: (356.5 - BANDE.y) / 2, pas: 35.1, cols: 12, lignes: 10 }; /* haut de la première case dans la bande, taille d'une case ; mesurés sur une capture */
const { cote: C, objets } = require("./objets.json"), REPERE = require("./repere.json");
const GW = GRILLE.cols * C, GH = GRILLE.lignes * C, SCEAU = 8, SUR = .88, PROCHE = .06, CADRE = .6;

/* ---------- dessins officiels : pour chaque objet, les points opaques et leur couleur, moyenne 0 et longueur 1 ----------
   Laissés de côté : le bas (chiffre romain, sceau d'un objet différé, notre prix) et, sur une case, la quantité en haut à gauche. */
const B = fs.readFileSync(path.join(__dirname, "icones.bin")), OBJETS = []; let lu = 0;
/* pas assez de tribut : le jeu montre l'objet en gris et plus sombre. Mesuré sur une capture : clarté habituelle (0,3 rouge, 0,59 vert, 0,11 bleu) x 0,59. */
const GRIS = .59, BG = Buffer.from(B); for (let p = 0; p < B.length; p += 4) BG[p] = BG[p + 1] = BG[p + 2] = Math.round((B[p] * .299 + B[p + 1] * .587 + B[p + 2] * .114) * GRIS);
function modele(ou, val) { let m = 0; for (const v of val) m += v; m /= val.length; let s = 0; const v = new Float32Array(val.length); for (let i = 0; i < v.length; i++) { v[i] = val[i] - m; s += v[i] * v[i]; } s = Math.sqrt(s) || 1; for (let i = 0; i < v.length; i++) v[i] /= s; return { ou: Int32Array.from(ou), v }; }
/* peu de points opaques (dessin très fin, ou caché par le sceau) : on compare toute la partie visible, icône posée sur le fond du jeu, bleu ou rouge */
const FONDS = [[8, 8, 34], [45, 8, 8]];
function surFond(p0, w, h, vu, fond, B) {
  const ou = [], val = []; for (let y = 0; y < h - 5; y++) for (let x = 0; x < w; x++) if (vu(x, y)) { const p = p0 + (y * w + x) * 4, t = B[p + 3] / 255; for (let i = 0; i < 3; i++) { ou.push((y * GW + x) * 3 + i); val.push(B[p + i] * t + fond[i] * (1 - t)); } }
  const m = modele(ou, val); return [m, m];
}
for (const o of objets) {
  const p0 = lu, w = o.w * C, h = o.h * C, pts = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = lu + (y * w + x) * 4; if (B[p + 3] >= 225 && y < h - 5 && (o.w * o.h > 1 || y >= 6 || x >= 9)) pts.push([(y * GW + x) * 3, p]); }
  lu += w * h * 4; const un = o.w * o.h === 1, coin = (x, y) => !un || y >= 6 || x >= 9;
  /* I : les dessins, en couleur (B) ou en gris (BG) */
  const tire = (l, I = B) => modele(l.flatMap(([a]) => [a, a + 1, a + 2]), l.flatMap(([, p]) => [I[p], I[p + 1], I[p + 2]]));
  /* objet différé : le jeu ajoute un cadre doré (2 points) et un sceau en bas à droite, à ne pas comparer */
  const vite = (l, I) => tire(l.filter((_, i) => i % Math.max(1, Math.floor(l.length / 24)) === 0), I), nu = (x, y) => x > 1 && y > 1 && x < w - 2 && !(x >= w - SCEAU && y >= h - SCEAU), nus = pts.filter(([a]) => nu(a / 3 % GW, Math.floor(a / 3 / GW)));
  const normal = I => [...pts.length >= 40 ? [[vite(pts, I), tire(pts, I)]] : [], ...pts.length < w * h * .2 ? FONDS.map(f => surFond(p0, w, h, (x, y) => x && y && x < w - 1 && coin(x, y), f, I)) : []];
  const differe = I => un ? [surFond(p0, w, h, (x, y) => nu(x, y) && coin(x, y), FONDS[0], I)] : [...nus.length >= 40 ? [[vite(nus, I), tire(nus, I)]] : [], ...nus.length < w * h * .2 ? FONDS.map(f => surFond(p0, w, h, nu, f, I)) : []];
  const x = { ...o, d: lu - w * h * 4, pts, nus, tire, vite, normal: normal(B), differe: differe(B) }; OBJETS.push(x);
  x.gris = dif => x[dif ? "gd" : "gn"] ||= (dif ? differe : normal)(BG); /* fabriqués au premier objet gris vu */
}
function ressemble(im, o0, m) {
  const { ou, v } = m, n = v.length; let s = 0, q = 0, d = 0;
  for (let i = 0; i < n; i++) { const a = im[o0 + ou[i]]; s += a; q += a * a; d += a * v[i]; }
  const e = q - s * s / n; return e > n * 4 ? d / Math.sqrt(e) : 0;
}

/* Deux objets presque identiques : on ne compare plus que ce qui les distingue, halos transparents compris (les omens d'une même forme n'ont que la couleur
   de leurs étincelles). Renvoie 1 si c'est a, 0 si c'est b,
   entre les deux si ce n'est pas net, et null si les deux dessins sont les mêmes (orbe normal, Greater, Perfect). */
function departager(im, o0, a, b, dif, B) {
  const w = a.w * C, h = a.h * C - 5, petit = a.w * a.h === 1, hors = (x, y) => petit && y < 6 && x < 9 || dif && (x < 2 || y < 2 || x > w - 3 || x >= w - SCEAU && y >= h + 5 - SCEAU), f = [0, 0, 0]; let nf = 0, haut = 0, bas = 0, reste = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (B[a.d + (y * w + x) * 4 + 3] < 8 && B[b.d + (y * w + x) * 4 + 3] < 8 && x > 1 && y > 1 && !hors(x, y)) { nf++; for (let i = 0; i < 3; i++) f[i] += im[o0 + (y * GW + x) * 3 + i]; }
  for (let i = 0; i < 3; i++) f[i] = nf ? f[i] / nf : [8, 8, 34][i];
  const E = [], M = [], V = []; let sm = 0, sv = 0, mm = 0, mv = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (hors(x, y)) continue; const q = (y * w + x) * 4, ta = B[a.d + q + 3] / 255, tb = B[b.d + q + 3] / 255;
    for (let i = 0; i < 3; i++) { const ca = B[a.d + q + i] * ta + f[i] * (1 - ta), cb = B[b.d + q + i] * tb + f[i] * (1 - tb), m = (ca + cb) / 2, v = im[o0 + (y * GW + x) * 3 + i]; E.push(ca - cb); M.push(m); V.push(v); sm += m; sv += v; mm += m * m; mv += m * v; }
  }
  /* petite différence de clarté entre le jeu et l'icône : mesurée sur ce que a et b ont en commun, puis retirée */
  const N = E.length, g = (N * mv - sm * sv) / (N * mm - sm * sm) || 1, o = (sv - g * sm) / N;
  for (let i = 0; i < N; i++) { bas += E[i] * E[i]; const e = (V[i] - o) / g - M[i]; haut += e * E[i]; reste += e * e; }
  if (bas < N * 4) return null; const t = haut / bas; /* de -0,5 pour b à +0,5 pour a */
  reste = Math.sqrt(Math.max(0, reste - t * t * bas) / N); return Math.abs(t) * Math.sqrt(bas) < 6 * reste ? .5 : .5 + t; /* écart noyé dans le bruit : pas net */
}

/* objet avec des châsses : le jeu les dessine par-dessus, au centre, une case d'écart. On retire ces ronds de la comparaison. Une, deux ou trois châsses. */
function chasses(o, dif, gris) {
  const c = (gris ? "g" : "c") + "h" + (dif ? "d" : "n"), I = gris ? BG : B; if (o[c] || o.w * o.h < 3) return o[c] ||= [];
  const x = o.w * C / 2, y = o.h * C / 2, d = C / 2, large = o.w > 1;
  const ronds = [[[x, y]], large ? [[x - d, y], [x + d, y]] : [[x, y - d], [x, y + d]], large ? [[x - d, y - d], [x + d, y - d], [x + d, y + d]] : [[x, y - C], [x, y], [x, y + C]]];
  return o[c] = ronds.map(r => (dif ? o.nus : o.pts).filter(([a]) => { const px = a / 3 % GW + .5, py = Math.floor(a / 3 / GW) + .5; return r.every(([u, v]) => Math.hypot(px - u, py - v) > 6.6); })).filter(l => l.length >= 60).map(l => [o.vite(l, I), o.tire(l, I)]);
}

/* ---------- où est la fenêtre ? ----------
   Son cadre est cherché sur toute la largeur : elle se décale quand l'inventaire est ouvert. Trois parties, en gris car leur couleur change
   (mode Différer) ; les deux meilleures comptent, car une infobulle peut cacher la troisième. Ce n'est qu'une piste : service.js exige aussi un objet reconnu. */
const PARTIES = REPERE.parties.map(p => ({ x: Int16Array.from(p, q => q[0]), y: Int16Array.from(p, q => q[1]), v: modele([], p.map(q => q[2])).v }));
function noterCadre(px, w, x0, y0) {
  const t = PARTIES.map(({ x, y, v }) => {
    let s = 0, q = 0, d = 0; const n = v.length;
    for (let i = 0; i < n; i++) { const o = ((y0 + y[i]) * w + x0 + x[i]) * 3, a = (px[o] + px[o + 1] + px[o + 2]) / 3; s += a; q += a * a; d += a * v[i]; }
    const e = q - s * s / n; return e > n * 4 ? d / Math.sqrt(e) : 0;
  }).sort((a, b) => b - a);
  return (t[0] + t[1]) / 2;
}
/** avant : dernière position connue. Renvoie { x, y, note } : coin de la première case dans l'image, ou null. */
function reperer(px, w, h, avant) {
  let b = { note: 0 };
  const voir = (x, y) => { if (x < 0 || y < 0 || x + REPERE.w > w || y + REPERE.h > h) return; const note = noterCadre(px, w, x, y); if (note > b.note) b = { note, cx: x, cy: y }; };
  if (avant) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) voir(avant.cx + x, avant.cy + y);
  if (b.note < CADRE) {
    for (let x = 0; x + REPERE.w <= w; x += 2) voir(x, REPERE.y);
    const { cx, cy } = b; if (cx !== undefined) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) voir(cx + x, cy + y);
  }
  return b.note >= CADRE ? { ...b, x: b.cx + REPERE.gx + (avant?.dx || 0), y: b.cy - REPERE.y + GRILLE.y + (avant?.dy || 0), dx: avant?.dx || 0, dy: avant?.dy || 0 } : null;
}

/** la grille seule, ramenée à C points par case, en rouge vert bleu */
function decouper(px, w, h, bgr, pos) {
  const im = new Float32Array(GW * GH * 3), k = GRILLE.pas / C;
  const axe = (n, o, max) => Array.from({ length: n }, (_, i) => { const a = o + i * k, z = a + k, l = []; for (let p = Math.floor(a); p < z; p++) { const t = Math.min(z, p + 1) - Math.max(a, p); if (t > 1e-6) l.push([Math.min(max - 1, Math.max(0, p)), t / k]); } return l; });
  const X = axe(GW, pos.x, w), Y = axe(GH, pos.y, h);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const o = (y * GW + x) * 3; for (const [b, tb] of Y[y]) for (const [a, ta] of X[x]) { const p = (b * w + a) * 3, t = ta * tb; im[o] += px[p + (bgr ? 2 : 0)] * t; im[o + 1] += px[p + 1] * t; im[o + 2] += px[p + (bgr ? 0 : 2)] * t; } }
  return im;
}
/* une case vide est noire et grise ; sous un objet, le fond est bleu ou rouge sombre. Une infobulle (noire, texte clair) n'est pas un objet. */
function occupee(im, c, l) {
  let t = 0, clair = 0; for (let y = 1; y < C - 1; y++) for (let x = 1; x < C - 1; x++) {
    const o = ((l * C + y) * GW + c * C + x) * 3, r = im[o], v = im[o + 1], b = im[o + 2], m = Math.max(r, v, b); clair += m;
    if (m < 90 && m - v > 9) t++;
  }
  return clair > 22 * 196 && t > 12;
}
/* gris : les points clairs ont autant de rouge que de vert. Sur les captures : 0,003 pour un objet gris, 0,043 et plus en couleur. null : trop sombre ou pas net. */
function grise(im, c, l, w, h) {
  let n = 0, e = 0, m = 0; for (let y = l * C + 1; y < (l + h) * C - 5; y++) for (let x = c * C + 1; x < (c + w) * C - 1; x++) { const o = (y * GW + x) * 3, r = im[o], v = im[o + 1], b = im[o + 2]; if (v < 40 && r < 75 && b < 75) continue; n++; m += v; e += Math.max(Math.abs(r - v), b - v - 20); }
  return n < 4 || e > m * .02 && e < m * .06 ? null : e <= m * .02;
}
const argent = (im, c, l) => { for (let x = 3; x < C - 3; x++) { const o = (l * C * GW + c * C + x) * 3; if (im[o + 1] < 32 || Math.abs(im[o] - im[o + 1]) > 4) return false; } return true; };
const doree = (im, c, l) => { for (let x = 3; x < C - 3; x++) { const o = (l * C * GW + c * C + x) * 3; if (im[o] < 80 || im[o] - im[o + 2] < 40) return false; } return true; };
/* la grille est réglée une fois, à l'ouverture, sur les objets présents : un demi-point de travers suffit à faire passer un dessin fin sous le seuil */
const DECALAGES = [[0, -.5], [0, .5], [-.5, 0], [.5, 0], [-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]];
/** objets de la fenêtre : { c, l, w, h, s, dif, gris, ids }. dif : différé ; gris : pas assez de tribut. ids : tous les objets qui ont ce dessin ; vide si rien de connu ne ressemble assez.
    decaler(dx, dy), facultatif : la même grille décalée, pour réessayer ce qui n'est pas reconnu. */
function lire(im, decaler) {
  const { cols, lignes } = GRILLE, pleine = Array.from({ length: cols * lignes }, (_, i) => occupee(im, i % cols, Math.floor(i / cols))), pris = new Set(), r = [], autres = [];
  const cases = q => { const t = []; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) t.push((q.l + y) * cols + q.c + x); return t; };
  const desGris = pleine.some((p, i) => p && grise(im, i % cols, Math.floor(i / cols), 1, 1));
  const chercher = (modeles, im, gris) => {
    const cand = [];
    for (let l = 0; l < lignes; l++) for (let c = 0; c < cols; c++) {
      if (!pleine[l * cols + c] || pris.has(l * cols + c)) continue; const o0 = (l * C * GW + c * C) * 3, dif = (gris ? argent : doree)(im, c, l), voir = new Map();
      for (const o of OBJETS) {
        if (c + o.w > cols || l + o.h > lignes) continue; let s = 0;
        for (const [vite, tout] of modeles(o, dif, gris)) if (ressemble(im, o0, vite) >= .6) s = Math.max(s, ressemble(im, o0, tout));
        if (s <= SUR - PROCHE) continue; const t = o.w + "x" + o.h; if (!voir.has(t)) voir.set(t, grise(im, c, l, o.w, o.h));
        const g = voir.get(t); if (g === !gris && desGris) continue;
        if (g === null && !gris && desGris && Math.max(0, ...o.gris(argent(im, c, l)).map(([, tout]) => ressemble(im, o0, tout))) >= s) continue; /* pas net : le dessin gris ressemble plus que celui en couleur */
        cand.push({ c, l, w: o.w, h: o.h, s, k: o.k, o, dif });
      }
    }
    /* à ressemblance voisine, le plus grand objet d'abord : un petit dessin peut ressembler à un morceau d'un grand */
    cand.sort((a, b) => b.s + b.w * b.h * .01 - a.s - a.w * a.h * .01);
    for (const q of cand) {
      if (q.s < SUR || cases(q).some(i => pris.has(i))) continue; cases(q).forEach(i => pris.add(i));
      const o0 = (q.l * C * GW + q.c * C) * 3; let g = q; const l = cand.filter(x => x.c === q.c && x.l === q.l && x.w === q.w && x.h === q.h && x.s > q.s - PROCHE);
      /* départager demande une grille bien calée : on prend le décalage où le dessin ressemble le plus */
      let net = im; if (l.length > 1 && decaler) { let b = q.s; DECALAGES.forEach((d, i) => { const v = autres[i] ||= decaler(...d); let s = 0; for (const [, tout] of modeles(q.o, q.dif, gris)) s = Math.max(s, ressemble(v, o0, tout)); if (s > b) { b = s; net = v; } }); }
      for (const x of l) if (x !== g) { const t = departager(net, o0, g.o, x.o, q.dif, gris ? BG : B); if (t !== null && t < .5) g = x; }
      r.push({ c: q.c, l: q.l, w: q.w, h: q.h, s: g.s, dif: q.dif, gris, ids: [...new Set(l.filter(x => { const t = x === g ? 1 : departager(net, o0, g.o, x.o, q.dif, gris ? BG : B); return x === g || t === null || t < (gris ? .95 : .7); }).map(x => x.k))] });
    }
  };
  const reste = () => pleine.some((p, i) => p && !pris.has(i));
  const M = [[(o, dif) => dif ? o.differe : o.normal, false], [chasses, false]];
  if (desGris) M.splice(1, 0, [(o, dif) => o.gris(dif), true]), M.push([chasses, true]);
  for (const [m, g] of M) {
    if (reste()) chercher(m, im, g);
    if (decaler) for (let i = 0; i < DECALAGES.length && reste(); i++) chercher(m, autres[i] ||= decaler(...DECALAGES[i]), g);
  }
  /* un petit dessin reconnu de justesse, collé à des cases non reconnues, est sans doute un morceau d'un grand objet inconnu : « ? » */
  const vide = (c, l) => c >= 0 && l >= 0 && c < cols && l < lignes && pleine[l * cols + c] && !pris.has(l * cols + c);
  for (let i = r.length - 1; i >= 0; i--) { const q = r[i]; if (q.w * q.h > 2 || q.s >= .92) continue; if (cases(q).some(j => { const c = j % cols, l = Math.floor(j / cols); return vide(c - 1, l) || vide(c + 1, l) || vide(c, l - 1) || vide(c, l + 1); })) { cases(q).forEach(j => pris.delete(j)); r.splice(i, 1); } }
  /* le reste, non reconnu, est regroupé par cases voisines */
  for (let i = 0; i < pleine.length; i++) {
    if (!pleine[i] || pris.has(i)) continue; const f = [i], t = []; pris.add(i);
    while (f.length) { const j = f.pop(), c = j % cols; t.push(j); for (const v of [c ? j - 1 : -1, c < cols - 1 ? j + 1 : -1, j - cols, j + cols]) if (v >= 0 && v < pleine.length && pleine[v] && !pris.has(v)) { pris.add(v); f.push(v); } }
    const X = t.map(j => j % cols), Y = t.map(j => Math.floor(j / cols)), c = Math.min(...X), l = Math.min(...Y); r.push({ c, l, w: Math.max(...X) - c + 1, h: Math.max(...Y) - l + 1, s: 0, ids: [] });
  }
  return r.sort((a, b) => a.c - b.c || a.l - b.l);
}
/** à l'ouverture : règle la grille au demi-point près sur les objets eux-mêmes. Renvoie la position réglée. */
function ajuster(px, w, h, bgr, pos) {
  const note = (dx, dy) => lire(decouper(px, w, h, bgr, { x: pos.x + dx, y: pos.y + dy })).reduce((t, x) => t + (x.ids.length ? x.s * x.s * x.w * x.h : 0), 0);
  let dx = 0, dy = 0, b = note(0, 0);
  for (let tour = 0; tour < 2; tour++) { const a = dx + "|" + dy;
    for (const v of [-1, -.5, .5, 1]) { const n = note(v, dy); if (n > b) { b = n; dx = v; } }
    for (const v of [-1, -.5, .5, 1]) { const n = note(dx, v); if (n > b) { b = n; dy = v; } }
    if (a === dx + "|" + dy) break; }
  return { ...pos, x: pos.x + dx, y: pos.y + dy, dx, dy };
}
/* ---------- grille en taille réelle (jeu de 1440 de haut) : quantité et niveau d'un orbe ----------
   fin : { px, w, h, bgr, x, y } ; x, y : premier point de la première case dans cette image. */
const FIN = { w: Math.ceil(GRILLE.cols * GRILLE.pas * 2) + 1, h: Math.ceil(GRILLE.lignes * GRILLE.pas * 2) + 1 }, CH = require("./chiffres.json"), CHIFFRES = Object.entries(CH.chiffres).map(([c, g]) => ({ c, ...g }));
const borne = v => v < 0 ? 0 : v > 1 ? 1 : v;
const clair = (fin, c, l, gris) => { const x0 = Math.round(fin.x + c * GRILLE.pas * 2), y0 = Math.round(fin.y + l * GRILLE.pas * 2); return (x, y) => { x += x0; y += y0; if (x < 0 || y < 0 || x >= fin.w || y >= fin.h) return 0; const o = (y * fin.w + x) * 3; return Math.min(fin.px[o], fin.px[o + 1], fin.px[o + 2]) / (gris ? GRIS : 1); }; };
/** nombre écrit en haut à gauche, ou null si la lecture n'est pas nette */
function quantite(fin, c, l, gris) {
  const f = clair(fin, c, l, gris); let m = { force: 0, t: "", sur: false };
  for (let dy = -4; dy <= 0; dy++) for (let dx = -5; dx <= 1; dx++) {
    let p = 0, t = "", force = 0, sur = true;
    while (t.length < 4) {
      let b = null;
      for (const g of CHIFFRES) for (const j of t ? [0, -1, 1] : [0]) {
        let e = 0, n = 0; for (const [a, d] of g.e) e += borne((f(dx + p + j + a + CH.x, dy + d + CH.y) - 60) / 130); for (const [a, d] of g.b) n += borne((f(dx + p + j + a + CH.x, dy + d + CH.y) - 20) / 130);
        const s = e / g.e.length - n / g.b.length; if (!b || s > b.s) b = { s, g, j };
      }
      if (b.s < .7) { if (b.s > .5) sur = false; break; } t += b.g.c; force += b.s; p += b.g.l + b.j;
    }
    if (force > m.force) m = { force, t, sur };
  }
  return m.sur && +m.t > 0 ? +m.t : null;
}
/** 1 : pas de chiffre romain en bas à droite, 2 : II (Greater), 3 : III (Perfect), null : pas net */
function niveau(fin, c, l, gris) {
  const f = clair(fin, c, l, gris); let barres = 0, dedans = false, trace = false;
  for (let x = 34; x < 70; x++) { let n = 0; for (let y = 44; y < 68; y++) if (f(x, y) > 185) n++; const b = n >= 11; if (b && !dedans) barres++; dedans = b; if (n >= 6) trace = true; }
  return !trace ? 1 : barres === 2 || barres === 3 ? barres : null;
}
/** complète les objets lus : n (quantité), et un seul nom quand le chiffre romain départage un orbe normal, Greater et Perfect */
const NOMS = new Map(objets.map(o => [o.k, o.en])), RANG = [, /^(?!Greater |Perfect )/, /^Greater /, /^Perfect /];
function preciser(lus, fin, niveaux) {
  for (const x of lus) {
    if (!x.ids.length || x.ids[0].startsWith("u:")) continue; x.n = quantite(fin, x.c, x.l, x.gris);
    if (x.ids.length < 2 || x.dif || !niveaux || new Set(x.ids.map(k => NOMS.get(k).replace(/^(Greater|Perfect) /, ""))).size > 1) continue;
    const v = niveau(fin, x.c, x.l, x.gris), k = v && x.ids.filter(k => RANG[v].test(NOMS.get(k))); if (k && k.length === 1) x.ids = k;
  }
}
module.exports = { FIN, preciser, quantite, niveau, ajuster, BANDE, GRILLE, C, objets, reperer, decouper, lire };
