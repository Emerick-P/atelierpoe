/* Module Temple sans l'app : calcul, lecture d'une fausse console, suivi d'un tour posé carte après carte, textes.   node tests/temple/moteur.js
   TEMPLE_CAPTURE=/chemin/capture.raw (RVBA, 1440 de haut) : lit aussi une vraie capture, jamais mise dans le dépôt. */
const fs = require('fs'), path = require('path'), M = path.join(__dirname, '../../bureau/modules/temple'), T = require(M + '/moteur.js'), X = require(M + '/textes.js'), dessine = require('./console.js')
let ko = 0; const ok = (n, c, x = '') => { if (!c) ko++; console.log(c ? 'ok   ' : 'ÉCHEC', n, c ? '' : typeof x === 'string' ? x : JSON.stringify(x).slice(0, 700)) }
const ecarts = (a, b) => a.flatMap((c, i) => { const x = b[i]; return (c?.id) !== (x?.id) || (c && (c.t !== x.t || (c.id === 'path' && c.mask !== x.mask))) ? [T.coord(i) + ' ' + c?.id + (c?.t || '') + ' lu ' + x?.id + (x?.t || '')] : [] })
;(async () => {
  const mod = await T.ouvrirModeles(fs.readFileSync(M + '/modeles.bin')), d = T.demo()
  /* textes */
  for (const id in T.rooms) { ok('nom ' + id, X.NOMS[id]?.every(Boolean)); for (const t of T.rooms[id].tiers) for (const k in t) if (!X.STATS[k]) ok('bonus ' + k, false) }
  for (const k in T.medallions) ok('médaillon ' + k, X.MEDAILLES[k]?.every(Boolean) && X.MEDAILLE_EFFET[k]?.every(Boolean))
  /* calcul : chaque pose tombe sur une case vide, toutes les cartes posées viennent de la main ou d'un médaillon */
  for (const but of ['butin', 'infusers', 'atziri']) { const e = T.regler({ ...T.neuf(), ...d }, { but }), p = T.calculer(e), v = T.vue(e, p), cases = v.poses.map(q => q.i); ok('calcul ' + but + ' : ' + v.poses.length + ' poses', (v.poses.length || v.boss) && new Set(cases).size === cases.length && cases.every(i => !e.board[i]) && v.poses.every(q => q.medaillon || e.hand.some(c => c.id === q.id)), v.poses)
    for (const q of v.poses) for (const r of q.pourquoi) for (const l of ['fr', 'en']) { const s = X.pour(l, l).raison(r); if (/undefined|null|NaN/.test(s)) ok('phrase', false, s) } }
  /* lecture, trois résolutions */
  for (const [W, H] of [[2560, 1440], [1920, 1080], [1280, 720]]) { const r = T.lire(dessine({ W, H, board: d.board, main: d.hand }), mod); ok('lecture ' + W + 'x' + H, r && !ecarts(d.board, r.board).length && r.hand.items.map(c => c.id).join() === d.hand.map(c => c.id).join(), r && ecarts(d.board, r.board)) }
  /* un tour posé carte après carte : le plan ne change pas en route, puis le tour suivant est compris */
  const H = 720, W = 1280, photo = (board, main) => T.photoDe(T.lire(dessine({ W, H, board, main }), mod)); let e = T.regler(T.neuf(), { but: 'butin' }), s = T.suivre(e, null, photo(d.board, d.hand)); ok('premier tour repris', !s.doute && s.etat.hand.length === d.hand.length, s.doute)
  let plan = s.plan ?? T.calculer(s.etat), v = T.vue(s.etat, plan); e = s.etat; const prevu = v.poses.map(q => q.i + q.id), faits = []; let b = e.board, main = e.hand.slice()
  for (const q of v.poses) { if (q.medaillon) break; const n = main.findIndex(c => c.id === q.id && (c.id !== 'path' || c.mask === q.mask)); b = T.poserCarte(b, q.i, main[n]); main = main.filter((_, k) => k !== n); faits.push(q.i + q.id)
    s = T.suivre(e, plan, photo(b, main)); if (s.doute) { ok('pose ' + faits.length, false, s); break } e = s.etat; plan = s.plan ?? T.calculer(e); const w = T.vue(e, plan), reste = w.poses.map(x => x.i + x.id); ok('après la pose ' + faits.length + ', il reste ' + reste.length, reste.every(x => prevu.includes(x) && !faits.includes(x)) && reste.length === prevu.length - faits.length, { prevu, faits, reste }) }
  const suite = [T.tile('smithy'), T.tile('path', 1, 5), T.tile('path', 1, 10), T.tile('garrison'), T.tile('golem'), T.tile('alchemy')], perdu = b.slice(), der = [...b.keys()].filter(i => b[i] && T.linked(b, i).length === 1 && b[i].id !== 'architect' && i !== 76)[0]; perdu[der] = null
  s = T.suivre(e, plan, photo(perdu, suite)); ok('tour suivant, une salle perdue (' + T.coord(der) + ')', !s.doute && s.etat.hand.length === 6 && !s.etat.board[der], s.doute || s.etat?.hand)
  /* saisie à la main */
  let h = T.vider(e); h = T.poserCase(h, 67, { id: 'path', mask: 5 }); h = T.changerMain(h, [T.tile('garrison'), T.tile('commander')]); v = T.vue(h, T.calculer(h)); ok('temple saisi à la main : 2 poses', v.poses.length === 2, v.poses); h = T.valider(h, T.calculer(h)); ok('tour validé', h.board.filter(Boolean).length === 4 && !h.hand.length)
  if (process.env.TEMPLE_CAPTURE) { const data = fs.readFileSync(process.env.TEMPLE_CAPTURE), r = T.lire({ width: data.length / 4 / 1440, height: 1440, data }, mod); ok('vraie capture', r && !r.uncertain.length); console.log(JSON.stringify(T.totaux(Array.from({ length: 81 }, (_, i) => r.board[i] || null)))) }
  console.log(ko ? ko + ' échec(s)' : 'tout passe'); process.exit(ko ? 1 : 0)
})()
