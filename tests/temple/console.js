/* Dessine une fausse Temple Console avec les vrais dessins des salles, pour essayer la lecture sans le jeu.
   D'après le test capture-read de Temple Solver (MPL-2.0). Ce n'est PAS une preuve pour le vrai jeu : fond, infobulles et éclairage y sont simplifiés. */
const fs = require('fs'), path = require('path'), M = path.join(__dirname, '../../bureau/modules/temple'), T = require(M + '/moteur.js')
const brut = fs.readFileSync(M + '/modeles.bin'), dessins = new Map()
{ const n = brut.readUInt32LE(0); let o = 4 + n; for (const [nom, w, h] of JSON.parse(brut.subarray(4, 4 + n))) { dessins.set(nom, { w, h, d: brut.subarray(o, o + w * h * 4) }); o += w * h * 4 } }
const pierre = [8, 11, 13, 16, 18, 21, 23, 25, 28, 32, 36, 42, 47, 60]
/** board : 81 cases du moteur ; main : cartes ; sac : médaillons ; lit : cases vertes. Rend { width, height, data } en RVBA */
module.exports = function console_({ W = 2560, H = 1440, board, main = [], sac = [], lit = [] }) {
  const dx = H / 20.8, dy = dx * 6 / 7, x0 = W / 2, y0 = dx * 3.15, data = Buffer.alloc(W * H * 4, 6); for (let i = 3; i < data.length; i += 4) data[i] = 255
  const mettre = (c, l, [r, v, b]) => { if (c >= 0 && l >= 0 && c < W && l < H) { const k = (l * W + c) * 4; data[k] = r; data[k + 1] = v; data[k + 2] = b } }
  const centre = (c, l) => [x0 + (c - l) * dx, y0 + (c + l) * dy]
  const losange = (cx, cy, rx, ry, f) => { for (let l = Math.ceil(cy - ry); l <= cy + ry; l++) for (let c = Math.ceil(cx - rx); c <= cx + rx; c++) { const u = (c - cx) / rx, v = (l - cy) / ry, d = Math.abs(u) + Math.abs(v), t = d <= 1 && f(d, (u + v) / 2, (v - u) / 2, c, l); if (t) mettre(c, l, t) } }
  const poser = (nom, cx, cy, taille) => { const { w, h, d } = dessins.get(nom), W2 = taille, H2 = taille * h / w; for (let l = Math.ceil(cy - H2 / 2); l < cy + H2 / 2; l++) for (let c = Math.ceil(cx - W2 / 2); c < cx + W2 / 2; c++) {
    const fx = Math.min(w - 1.001, Math.max(0, (c - cx + W2 / 2) / W2 * w - .5)), fy = Math.min(h - 1.001, Math.max(0, (l - cy + H2 / 2) / H2 * h - .5)), x = fx | 0, y = fy | 0, a = fx - x, b = fy - y, k = (l * W + c) * 4; if (c < 0 || l < 0 || c >= W || l >= H) continue
    const s = i => (d[(y * w + x) * 4 + i] * (1 - a) + d[(y * w + x + 1) * 4 + i] * a) * (1 - b) + (d[((y + 1) * w + x) * 4 + i] * (1 - a) + d[((y + 1) * w + x + 1) * 4 + i] * a) * b, o = s(3) / 255
    for (let i = 0; i < 3; i++) data[k + i] = data[k + i] * (1 - o) + s(i) * o } }
  const chemin = (u, v, m) => { const e = .15, bord = [92, 82, 56], sol = [24, 21, 15]; /* u : sud-est, v : sud-ouest */
    const dans = (Math.abs(u) < e && Math.abs(v) < e) || (Math.abs(v) < e && (u > 0 ? m & 2 : m & 8)) || (Math.abs(u) < e && (v > 0 ? m & 4 : m & 1)), large = (Math.abs(u) < e + .05 && Math.abs(v) < e + .05) || (Math.abs(v) < e + .05 && (u > 0 ? m & 2 : m & 8)) || (Math.abs(u) < e + .05 && (v > 0 ? m & 4 : m & 1)); return dans ? sol : large ? bord : null }
  for (let k = 0; k < 9; k++) for (const [c, l] of [[k, -1], [k, 9], [-1, k], [9, k]]) losange(...centre(c, l), dx, dy, (d, u, v, a, b) => d < .94 && Array(3).fill(pierre[(a * 5 + b * 3) % 14]))
  for (let i = 0; i < 81; i++) {
    const [cx, cy] = centre(i % 9, Math.floor(i / 9)), s = board[i], vert = lit.includes(i)
    losange(cx, cy, dx, dy, (d, u, v) => s?.id === 'path' ? chemin(u, v, s.mask) || (d < .92 && [9, 9, 9]) : s ? (d > .72 && d < .8 ? [92, 82, 56] : d < .72 && [30, 26, 20]) : d > .84 && d < .92 ? (vert ? [40, 46, 18] : [15, 17, 16]) : d < .92 && [9, 9, 9])
    if (s && s.id !== 'path') { poser(T.artwork[s.id], cx, cy, dx * .84)
      if (s.t > 1 && s.t < 4) for (let b = 0; b < s.t; b++) for (let l = Math.round(cy + .215 * dy); l <= cy + .385 * dy; l++) for (let c = -Math.round(dx * .012); c <= dx * .012; c++) mettre(Math.round(cx + (.45 - b * .1) * dx) + c, l, [170, 200, 170]) }
  }
  poser('IconAtziri', x0 + 5 * dx, y0 + 3 * dy, dx * .8)
  main.forEach((c, n) => { const cx = x0 - 13 * dx, cy = y0 + 8 * dy + (n * 2 + 1 - main.length) * 1.035 * dx; losange(cx, cy, dx * 1.13, dx * .95, d => d > .95 ? [80, 66, 40] : [10, 10, 9])
    if (c.id === 'path') losange(cx, cy, dx, dx * .84, (d, u, v) => d < .9 && chemin(u, v, c.mask)); else poser(T.artwork[c.id], cx, cy, dx * .84) })
  return { width: W, height: H, data }
}
