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
  /* objectif Atziri : la route d'abord, puis tout le reste. Plateau de l'essai en jeu du 02/01/2027, où la 2.6.0 ne posait que 2 cartes sur 6 */
  { const b = Array(81).fill(null), met = (c, id, t = 1, m = 15) => { b['ABCDEFGHI'.indexOf(c[0]) + 9 * (c[1] - 1)] = T.tile(id, t, m) }
    for (const c of ['E9', 'E8', 'D8', 'E7', 'E6', 'E5', 'E3', 'F3']) met(c, 'path'); met('E4', 'path', 1, 13); met('C8', 'alchemy'); met('D6', 'alchemy'); met('C6', 'armoury', 2); met('D5', 'armoury', 2); met('D4', 'commander'); met('F4', 'generator'); met('F2', 'generator'); met('A7', 'access'); met('A8', 'gems'); met('C3', 'architect')
    const main = [T.tile('path', 1, 3), T.tile('commander'), T.tile('garrison'), T.tile('vault'), T.tile('path', 1, 9), T.tile('garrison')], e = T.regler({ ...T.neuf(), board: b, hand: main, phase: 'review' }, { but: 'atziri' }), p = T.calculer(e), v = T.vue(e, p)
    ok('Atziri : les 6 cartes sont posées', v.poses.length === 6, v.poses.map(q => q.id + T.coord(q.i))); ok("Atziri : E1 reliée, pas la Chambre d'accès royale", v.atziri.porte && !v.atziri.reliee && !v.atziri.ouverte, v.atziri)
    const salles = new Set(Object.values(v.atziri.manque).flat()); ok('Atziri : au moins 4 salles finiraient la route au tour suivant', salles.size >= 4, v.atziri.manque)
    for (const l of ['fr', 'en']) { const L = X.pour(l, l), s = [...L.route(v.atziri), ...v.poses.flatMap(q => q.pourquoi.map(L.raison))].join(' '); ok('Atziri : textes ' + l, !/undefined|null|NaN/.test(s), s) }
    /* trop tôt : si rien ne mène à E1, la Chambre d'accès royale n'est jamais reliée */
    const e2 = { ...e, hand: [T.tile('thaumaturge'), T.tile('commander'), T.tile('path', 1, 3)] }, v2 = T.vue(e2, T.calculer(e2)), a2 = T.reachable(v2.apres); ok('Atziri : jamais la Chambre sans E1', !a2.has(54) || a2.has(4), v2.poses)
    /* avec ce qu'il faut, elle est ouverte */
    const e3 = { ...e, hand: [T.tile('garrison'), T.tile('commander'), T.tile('thaumaturge'), T.tile('vault')] }, v3 = T.vue(e3, T.calculer(e3)); ok('Atziri : ouverte quand les cartes le permettent', v3.atziri.ouverte && v3.poses.length === 4, v3.atziri)
    /* un médaillon de salle sert à finir la route */
    const e4 = { ...e, inventory: ['add:armoury'] }, v4 = T.vue(e4, T.calculer(e4)); ok('Atziri : médaillon Armurerie utilisé', v4.atziri.ouverte && v4.poses.some(q => q.medaillon && q.id === 'armoury'), v4.poses)
    /* route ouverte : un médaillon de salle qui rapporte est posé, sans fermer la route ; les autres sont à garder */
    const e5 = { ...e3, inventory: ['add:golem', 'add:generator', 'reward', 'waystone'] }, v5 = T.vue(e5, T.calculer(e5)), m5 = v5.poses.filter(q => q.medaillon); ok('Atziri ouverte : médaillon de salle posé', v5.atziri.ouverte && m5.length > 0 && v5.zantipi && v5.garder.includes('reward') && m5.length + v5.garder.length === 3, { m5, g: v5.garder })
    /* route pas finie : deux médaillons au plus restent en réserve, aucun n'est gaspillé avant */
    const e6 = { ...e, inventory: ['add:golem', 'add:generator'] }, v6 = T.vue(e6, T.calculer(e6)); ok('Atziri pas finie : 2 médaillons gardés', v6.atziri.ouverte || v6.garder.length === 2, v6.garder)
    for (const l of ['fr', 'en']) { const s = v5.garder.concat(['add:golem', 'extra']).map(X.pour(l, l).medailleCourte).join(); ok('médaillons, noms courts ' + l, !/undefined|Médaillon|Medallion/.test(s), s) }
    /* Architecte en plus : proposé seulement si, une fois la carte posée là, il est relié et Atziri toujours ouverte */
    const e7 = { ...e3, inventory: ['add:golem'] }, v7 = T.vue(e7, T.calculer(e7)), a7 = v7.atziri.architecte; ok('Architecte aussi possible', a7 && (a7.deja || a7.i >= 0), v7.atziri)
    for (const l of ['fr', 'en']) ok('Architecte : texte ' + l, !/undefined|NaN/.test(X.pour(l, l).aussi({ id: 'golem', i: 21, medaillon: true }) + X.pour(l, l).aussi({ deja: true })))
    ok('Architecte : rien tant qu\'Atziri est fermée', !v.atziri.architecte)
    /* deux médaillons d'amélioration et Atziri accessible : numérotés à la suite des cartes, le second sert aussi si une salle y gagne nettement */
    const e8 = { ...e3, inventory: ['upgrade', 'upgrade'] }, v8 = T.vue(e8, T.calculer(e8)); ok('Atziri ouverte : 2 améliorations', v8.medaillons.length + v8.garder.length === 2 && v8.medaillons.length > 0 && v8.medaillons.every((m, k) => m.n === v8.poses.length + k + 1 && m.de === m.t - 1), { m: v8.medaillons, g: v8.garder })
    for (const l of ['fr', 'en']) { const L = X.pour(l, l); ok('améliorations : textes ' + l, v8.medaillons.every(m => !/undefined|NaN/.test(L.poseMedaille(m).join())) && / \(1 (sur|of) 2\)$/.test(L.aGarder(['upgrade'], e8.inventory)), L.aGarder(['upgrade'], e8.inventory)) }
    /* boucles : rien ne referme la route, tout se pose quand même, et l'Architecte reste relié */
    { const I = c => 'ABCDEFGHI'.indexOf(c[0]) + 9 * (c[1] - 1), b = Array(81).fill(null), m = { E3: 15, E4: 5, E5: 15, E6: 7, E7: 15, D7: 15, D8: 15, D9: 11, E9: 15 }
      for (const c in m) b[I(c)] = T.tile('path', 1, m[c]); b[I('C9')] = T.tile('generator'); b[I('B3')] = T.tile('architect')
      const e9 = T.regler({ ...T.neuf(), board: b, hand: [T.tile('path', 1, 14), T.tile('synth'), T.tile('armoury'), T.tile('generator'), T.tile('path', 1, 3), T.tile('spymaster')], inventory: ['add:vault', 'upgrade', 'add:golem', 'extra'], phase: 'review' }, { but: 'atziri' }), v9 = T.vue(e9, T.calculer(e9)), f = v9.apres, a = [...T.reachable(f)], boucles = a.reduce((n, i) => n + T.linked(f, i).length, 0) / 2 - a.length + 1
      ok('Atziri : aucune boucle fermée, tout posé, Architecte relié', boucles === 0 && !v9.gardees.length && v9.poses.length >= 7 && v9.atziri.ouverte && !f[I('E8')], { boucles, p: v9.poses.map(x => x.id + T.coord(x.i)) })
      /* tour du 2 janvier, 5 h 14 : E5 n'accepte plus de Chemin. Un Chemin en E8 raccourcissait la route sans rapprocher du boss ; le cadenas restait dans le sac */
      const b12 = Array(81).fill(null), m12 = { E5: 15, E6: 7, E7: 15, D7: 15, D8: 15, D9: 11, E9: 15 }; for (const c in m12) b12[I(c)] = T.tile('path', 1, m12[c])
      b12[I('E5')] = { ...b12[I('E5')], converted: true }; for (const [c, id] of [['C9', 'generator'], ['C8', 'generator'], ['F5', 'golem'], ['F7', 'synth'], ['F1', 'access'], ['B3', 'architect']]) b12[I(c)] = T.tile(id)
      const main12 = [T.tile('sacrifice'), T.tile('alchemy'), T.tile('path', 1, 14), T.tile('synth'), T.tile('armoury'), T.tile('path', 1, 14)], tour = sac => T.regler({ ...T.neuf(), board: b12, hand: main12, inventory: sac, phase: 'review' }, { but: 'atziri' })
      const e12 = tour(['upgrade', 'add:generator', 'lock']), v12 = T.vue(e12, T.calculer(e12)), lk = v12.medaillons.find(m => m.k === 'lock')
      ok('raccourci en boucle refusé', !v12.apres[I('E8')], v12.poses.map(x => x.id + T.coord(x.i))); ok('cadenas au bout de la route', lk?.i === I('E3') && !v12.garder.includes('lock'), { m: v12.medaillons, g: v12.garder })
      const libre12 = { ...e12, board: b12.with(I('E5'), T.tile('path', 1, 15)) }; ok('sans ce blocage, Atziri est ouverte', T.vue(libre12, T.calculer(libre12)).atziri.ouverte)
      const e13 = tour(['upgrade']), photo = { board: Object.fromEntries(b12.map((c, i) => [i, c && { id: c.id, t: c.t, mask: c.mask }])), uncertain: [], hidden: [], hand: main12.map(c => ({ id: c.id, t: 1, mask: c.mask })), inventory: ['upgrade', 'add:generator', null] }
      const s13 = T.suivre(e13, T.calculer(e13), photo); ok('médaillon illisible : pas de doublon inventé', s13.etat?.inventory.join() === 'upgrade,add:generator', s13.doute || s13.etat?.inventory)
      const s14 = T.suivre(s13.etat, T.calculer(s13.etat), { ...photo, inventory: ['upgrade', 'add:generator', 'lock'] }); ok('médaillon lu ensuite : plan refait', s14.etat?.inventory.includes('lock') && !s14.plan, s14.etat?.inventory)
      /* 5 h 24 : plus que la carte Sacrifice Room, l'autel est au palier II. Une salle en bout est donnée, la route reste ouverte */
      const b15 = b12.slice(); for (const [c, x] of [['E4', T.tile('path')], ['E3', T.tile('path')], ['E2', T.tile('armoury', 2)], ['E1', T.tile('alchemy')], ['C7', T.tile('sacrifice', 2)], ['C8', T.tile('generator', 2)], ['F6', T.tile('synth')], ['F7', T.tile('synth', 2)]]) b15[I(c)] = x
      const e15 = { ...tour(['add:generator']), board: b15, hand: [], sacrifice: true }, v15 = T.vue(e15, T.calculer(e15)); ok('sacrifice : autel au palier III, Atziri toujours ouverte', v15.cede?.n === 1 && v15.cede.monte.i === I('C7') && v15.cede.monte.t === 3 && !v15.apres[v15.cede.i] && v15.atziri.ouverte, v15.cede)
      const v16 = T.vue(e15, T.calculer(T.regler(e15, { but: 'butin' }))); ok('sacrifice : aussi avec l\'objectif Butin', v16.cede?.monte.t === 3, v16.cede)
      const m9 = v9.medaillons.find(m => m.k === 'extra'), e10 = T.valider(e9, T.calculer(e9))
      ok('Estazunti : sur l\'Architecte relié, plus à garder', m9?.i === I('B3') && m9.n === v9.poses.length + v9.medaillons.length && !v9.garder.includes('extra'), { m: v9.medaillons, g: v9.garder })
      ok('Estazunti : une fois posé, plus proposé', !e10.inventory.includes('extra') && e10.board[I('B3')].extra === true && !T.vue({ ...e10, inventory: ['extra'] }, T.calculer({ ...e10, inventory: ['extra'] })).medaillons.length, e10.inventory)
      const seul = { ...e9, hand: [], inventory: ['extra'] }, v11 = T.vue(seul, T.calculer(seul)); ok('Estazunti : gardé si l\'Architecte n\'est pas relié', !v11.medaillons.length && v11.garder.includes('extra'), v11.medaillons)
      for (const l of ['fr', 'en']) ok('Estazunti : texte ' + l, m9 && !/undefined|NaN|null/.test(X.pour(l, l).poseMedaille(m9).join()))
      const g = f.slice(); g[I('E8')] = T.tile('synth'); const avant = T.pertes(f, 'atziri').cases, apres = T.pertes(g, 'atziri').cases
      ok('pertes : une case de boucle peut partir', apres[I('E8')] > 0 && avant[I('D9')] === 0 && apres[I('D9')] > 0, { e8: apres[I('E8')], d9: [avant[I('D9')], apres[I('D9')]] })
      ok('pertes : plus après Atziri qu\'après l\'Architecte', T.pertes(f, 'atziri').nombre > T.pertes(f, 'architect').nombre) }
    /* relevé du 2 janvier : Juatalotli en E1, la ligne reste entière, et le Dépôt E2 devient un Chemin */
    { const b = Array(81).fill(null), I = c => 'ABCDEFGHI'.indexOf(c[0]) + 9 * (c[1] - 1); for (const c of ['E9', 'E8', 'E7', 'E6', 'E5', 'E4', 'E3']) b[I(c)] = T.tile('path'); b[I('E2')] = T.tile('armoury'); b[I('E1')] = { ...T.tile('alchemy'), locked: true }; b[I('F5')] = T.tile('golem'); b[I('D7')] = T.tile('synth')
      const c = T.pertes(b, 'atziri').cases; ok('pertes : Juatalotli tient la ligne, une salle du milieu peut être vidée', ['E1', 'E3', 'E5', 'E8'].every(k => c[I(k)] === 0) && c[I('E2')] > 0 && c[I('F5')] > 0, c) }
    const x = v.pertes; ok('pertes estimées', x.boss.nombre > x.calme.nombre && Object.values(x.calme.cases).every(n => n >= 0 && n <= 100) && x.calme.cases[76] === undefined, x) }
  /* un sacrifice dans le tour ne doit pas arrêter le calcul (défaut de la 2.6.0) */
  { let g = 5, n = 0; const R = k => (g = (Math.imul(g, 1103515245) + 12345) & 0x7fffffff) % k, ids = T.offered.filter(x => x !== 'sacrificial' && x !== 'sacrifice')
    for (let k = 0; k < 40; k++) { const b = Array(81).fill(null); for (const i of [76, 67, 58, 49, 66]) b[i] = T.tile('path'); b[48] = T.tile('sacrifice'); b[59] = T.tile('garrison'); b[20] = T.tile('architect')
      const hand = Array.from({ length: 6 }, () => R(3) ? T.tile(ids[R(ids.length)]) : T.tile('path', 1, T.paths[R(T.paths.length)])), e = T.changerMain(T.regler({ ...T.neuf(), board: b }, { but: ['butin', 'infusers', 'atziri'][k % 3] }), hand, true); try { if (T.vue(e, T.calculer(e)).cede) n++ } catch (x) { ok('sacrifice ' + k, false, x.message) } }
    ok('sacrifice dans le tour : ' + n + ' cas', n > 0) }
  /* lecture, trois résolutions */
  for (const [W, H] of [[2560, 1440], [1920, 1080], [1280, 720]]) { const r = T.lire(dessine({ W, H, board: d.board, main: d.hand }), mod); ok('lecture ' + W + 'x' + H, r && !ecarts(d.board, r.board).length && r.hand.items.map(c => c.id).join() === d.hand.map(c => c.id).join(), r && ecarts(d.board, r.board)) }
  /* un tour posé carte après carte : le plan ne change pas en route, puis le tour suivant est compris */
  for (const [W, H] of [[2560, 1440], [1920, 1080], [1280, 720]]) { const r = T.lire(dessine({ W, H, board: d.board, main: [T.tile('sacrificial')] }), mod); ok('carte Sacrifice Room lue ' + W + 'x' + H, r?.hand?.items.map(c => c?.id).join() === 'sacrificial', r?.hand) }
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
