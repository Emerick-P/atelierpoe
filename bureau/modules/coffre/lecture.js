"use strict";
/* Lecture d'un onglet du coffre à partir d'une image. Aucun accès au système ici : se teste seul.
   Tout se calcule comme si le jeu faisait 1440 px de haut ; une autre résolution est ramenée à cette taille. */
const ZONE = { x: 0, y: 160, w: 890, h: 860 }, COTE = 74;
const G = require("./glyphes.json"), I = require("./icones.json");
/* partie de la case comparée aux icônes : ni la quantité (en haut à gauche), ni le bas (chiffres romains, prix affiché) */
const masques = {};
function masque(w, h) {
  const k = w * 1000 + h; if (masques[k]) return masques[k];
  const m = [], p = w > 100 ? 2 : 1; for (let y = 0; y < h - 24; y += p) for (let x = 4; x < w - 4; x += p) if (y >= 30 || x >= 52) m.push(y * ZONE.w + x);
  return masques[k] = Int32Array.from(m);
}

function normer(v) { let m = 0, s = 0; for (const x of v) m += x; m /= v.length; const r = new Float32Array(v.length); for (let i = 0; i < v.length; i++) { r[i] = v[i] - m; s += r[i] * r[i]; } s = Math.sqrt(s) || 1; for (let i = 0; i < r.length; i++) r[i] /= s; return r; }
const decoder = s => normer(Buffer.from(s, "base64"));
const ICONES = Object.fromEntries(Object.entries(I.icones).map(([k, s]) => [k, decoder(s)])), VIDE = decoder(I.vide);
/* cases libres : icônes en couleur, à demi-taille (37 x 37 x 3), car certains objets ne diffèrent que par un détail */
const DEMI = 37, COULEUR = Object.fromEntries(Object.entries(I.couleur).map(([k, s]) => [k, Buffer.from(s, "base64")]));
const GLYPHES = Object.entries(G.chiffres).map(([c, g]) => ({ c, ...g }));

/** image brute (pas = octets par pixel ; bgr = ordre de Windows) -> gris, canal minimum et couleurs, en taille 1440 */
function preparer(px, w, h, pas, bgr) {
  const { w: W, h: H } = ZONE, gris = new Float32Array(W * H), min = new Float32Array(W * H), rvb = new Uint8Array(W * H * 3), exact = w === W && h === H, kx = w / W, ky = h / H;
  for (let y = 0; y < H; y++) {
    const fy = exact ? y : Math.min(h - 1, Math.max(0, (y + .5) * ky - .5)), y0 = Math.floor(fy), y1 = Math.min(h - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = exact ? x : Math.min(w - 1, Math.max(0, (x + .5) * kx - .5)), x0 = Math.floor(fx), x1 = Math.min(w - 1, x0 + 1), tx = fx - x0;
      let s = 0, m = 255;
      for (let c = 0; c < 3; c++) {
        const a = px[(y0 * w + x0) * pas + c], v = exact ? a : (a * (1 - tx) + px[(y0 * w + x1) * pas + c] * tx) * (1 - ty) + (px[(y1 * w + x0) * pas + c] * (1 - tx) + px[(y1 * w + x1) * pas + c] * tx) * ty;
        s += v; if (v < m) m = v; rvb[(y * W + x) * 3 + (bgr ? 2 - c : c)] = v;
      }
      gris[y * W + x] = s / 3; min[y * W + x] = m;
    }
  }
  return { gris, min, rvb };
}
const lireMasque = (im, x, y, w = COTE, h = COTE) => { const m = masque(w, h), v = new Float32Array(m.length), o = (y - ZONE.y) * ZONE.w + x - ZONE.x; for (let i = 0; i < v.length; i++) v[i] = im.gris[o + m[i]] || 0; return v; };
const ressemble = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const moyenne = v => { let s = 0; for (const x of v) s += x; return s / v.length; };

const noter = (im, dx, dy, cases) => { let s = 0; for (const [x, y, , ic, w, h] of cases) s += ressemble(normer(lireMasque(im, x + dx, y + dy, w, h)), ICONES[ic]); return s / cases.length; };
/** quel onglet est affiché, et avec quel décalage ? avant : dernier résultat connu, essayé en premier.
    complet : cherche aussi le décalage (lent, seulement quand la position n'est pas encore connue). null si le coffre n'est pas affiché. */
function reperer(im, onglets, avant, complet) {
  const dx = avant?.dx || 0, dy = avant?.dy || 0;
  if (avant?.onglet) { const n = noter(im, dx, dy, avant.onglet.cases); if (n > .6) return { onglet: avant.onglet, dx, dy, note: n }; }
  let b = { note: -1 };
  for (const o of onglets) { const n = noter(im, dx, dy, o.cases); if (n > b.note) b = { onglet: o, dx, dy, note: n }; }
  if (b.note > .5) return b;
  if (!complet) return null;
  b = { note: -1 };
  for (const o of onglets) {
    const q = o.cases.filter((_, i) => i % Math.ceil(o.cases.length / 6) === 0);
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const n = noter(im, x, y, q); if (n > b.note) b = { onglet: o, dx: x, dy: y, note: n }; }
  }
  b.note = noter(im, b.dx, b.dy, b.onglet.cases); return b.note > .5 ? b : null;
}

const borne = v => v < 0 ? 0 : v > 1 ? 1 : v;
function noteGlyphe(im, x, y, g) {
  const o = (y + G.y - ZONE.y) * ZONE.w + x + G.x - ZONE.x; let e = 0, b = 0;
  for (const [a, c] of g.e) e += borne((im.min[o + c * ZONE.w + a] - 60) / 130);
  for (const [a, c] of g.b) b += borne((im.min[o + c * ZONE.w + a] - 20) / 130);
  return e / g.e.length - b / g.b.length;
}
/** quantité écrite en haut à gauche. sur = false si un signe ressemble à un chiffre sans en être un connu. */
function quantite(im, x, y) {
  let best = { n: null, sur: true, force: -1, large: 0 };
  for (const dy of [0, -1, 1, -2]) {
    let p = 0, t = "", force = 0, sur = true;
    while (t.length < 5 && p < 58) {
      let c = null;
      for (const g of GLYPHES) for (const j of [0, -1, 1]) { const n = noteGlyphe(im, x + p + j, y + dy, g); if (!c || n > c.n) c = { n, g }; }
      if (c.n < .6) { sur = t === "" ? c.n < .4 : c.n < .45; break; }
      t += c.g.c; force += c.n; p += c.g.l;
    }
    if (force > best.force) best = { n: t ? +t : null, sur, force, large: p };
  }
  return best;
}

/** quel objet est dans une case libre ? On ignore la quantité (large px) et le bas. Un doute entre deux objets renvoie null. */
function identifier(im, x, y, large) {
  const cx = Math.ceil((G.x + 2 + large + 4) / 2), ou = [], v = [];
  for (let j = 2; j < 25; j++) for (let i = 2; i < 35; i++) {
    if (j < 15 && i < cx) continue;
    for (let c = 0; c < 3; c++) {
      const o = ((y - ZONE.y + j * 2) * ZONE.w + x - ZONE.x + i * 2) * 3 + c;
      v.push((im.rvb[o] + im.rvb[o + 3] + im.rvb[o + ZONE.w * 3] + im.rvb[o + ZONE.w * 3 + 3]) / 4); ou.push((j * DEMI + i) * 3 + c);
    }
  }
  const a = normer(v), l = Object.keys(COULEUR).map(id => ({ id, s: ressemble(a, normer(ou.map(o => COULEUR[id][o]))) })).sort((p, q) => q.s - p.s);
  return { id: l[0].s > .85 && l[0].s - l[1].s > .04 ? l[0].id : null, s: l[0].s, second: l[1] };
}

/** lit toutes les cases. quoi : identifiant poe.ninja. n : quantité, ou null si la case n'est pas lisible (infobulle, doute). */
function lire(im, onglet, pos, appris = {}) {
  const r = [];
  for (const [x0, y0, id, ic, w = COTE, h = COTE] of onglet.cases) {
    const x = x0 + pos.dx, y = y0 + pos.dy, v = lireMasque(im, x, y, w, h), s = ressemble(normer(v), ICONES[ic]), q = quantite(im, x, y);
    let n = null;
    if (q.n !== null) { if (q.sur && s > .6) n = q.n; } else if (q.sur && s > .22 && moyenne(v) < 32) n = 0;
    r.push({ x, y, w, h, id, n, s });
  }
  for (const [i, [x0, y0]] of onglet.libres.entries()) {
    const x = x0 + pos.dx, y = y0 + pos.dy, v = lireMasque(im, x, y), nv = normer(v), q = quantite(im, x, y);
    if (q.n === null) { r.push({ x, y, libre: i, id: null, n: q.sur && ressemble(nv, VIDE) > .7 ? 0 : null }); continue; }
    let b = identifier(im, x, y, q.large);
    if (!b.id) { b = { s: 0, id: null }; for (const k in appris) { const s = ressemble(nv, appris[k].v); if (s > .9 && s > b.s) b = { s, id: appris[k].id }; } }
    r.push({ x, y, libre: i, id: b.id, n: q.sur ? q.n : null, inconnu: b.id === null, empreinte: b.id === null ? v : undefined });
  }
  return r;
}
module.exports = { ZONE, COTE, preparer, reperer, lire, identifier, COULEUR, normer, ressemble };
