/* Temple d'Atziri : notre couche au-dessus de Temple Solver (MPL-2.0, dossier temple-solver, non modifié).
   Elle lit une image de la Temple Console, garde l'état du temple d'un tour à l'autre et explique chaque pose.
   Construit en un seul fichier par construire.sh : bureau/modules/temple/moteur.js (page et service). */
import { rooms, biomes, restricted, offered, medallionRooms } from './temple-solver/rooms.mjs'
import { adj, coord, connects, direction, linked, looseTiles, reachable, sacrificable } from './temple-solver/connections.mjs'
import { adjustTiers, afterRun, atlasRules, atziriDoor, device, displayedTotals, eligible, layoutFor, lootValue, lowersTier, minimum, options, paths, place, possibleDraws, raiseRoom, rewardValue, royalAtRisk, sealsLab, tile, totals } from './temple-solver/engine.mjs'
import { bossRoute, companions, doorsNeed, waitsForAtziri } from './temple-solver/rush.mjs'
import { demo, editTile, emptyTemple, initial, medallionUse, medallions, planTurn, restore, roomMedallions } from './temple-solver/state.mjs'
import { architect, planEncounter } from './temple-solver/encounters.mjs'
import { carryOut, chamber, cleared } from './temple-solver/sacrifice.mjs'
import { advise } from './temple-solver/visits.mjs'
import { artwork, medallionArt } from './temple-solver/icons.mjs'
import { blank, decodeLayout, encodeLayout, layoutBoard, layoutError, openTiles, putRoom, takeRoom } from './temple-solver/blueprint.mjs'
import { readCode } from './temple-solver/target.mjs'
import { imageData, loadTemplates } from './temple-solver/capture-match.mjs'
import { readScreenshot } from './temple-solver/capture-read.mjs'
import { printOf, understand } from './temple-solver/capture-story.mjs'

export { rooms, biomes, restricted, offered, medallionRooms, medallions, artwork, medallionArt, paths, adj, coord, connects, direction, linked, reachable, minimum, tile, device,
  blank, encodeLayout, layoutError, openTiles, putRoom, takeRoom, demo }
export const ENTREE = 76, PORTE_ATZIRI = 4, MEDAILLONS = [...Object.keys(medallions).filter(k => k !== 'add'), ...medallionRooms.map(k => 'add:' + k)]
export const BUTS = ['butin', 'infusers', 'atziri', 'plan']

/* ---------- état ---------- */
export const neuf = () => ({ ...initial(), phase: 'plan' })
export function reprendre(texte) { try { return restore(texte) } catch { return neuf() } }
/** objectif et passifs d'atlas choisis dans la page */
export function regler(etat, r) {
  const plan = r.but === 'plan' && !!r.plan && !!readCode(r.plan).cells
  return { ...etat, rush: r.but === 'atziri', smithies: r.but === 'infusers', custom: plan, layout: plan ? r.plan : '', snake: r.chaine !== false,
    atlasReady: !!r.atlas, progress: !!(r.atlas || r.palier4), prerogative: !!(r.atlas || r.prerogative) }
}
/** calcule le tour ; rien à calculer sans carte */
export function calculer(etat) {
  if (etat.encounter) { if (!etat.encounter.cards.length || !etat.encounter.tiles.length) return null; return planEncounter({ ...etat, encounter: { ...etat.encounter, review: true } }) }
  return etat.run || !(etat.hand.length || etat.inventory.length || etat.sacrifice) ? null : completer(etat, planTurn(etat))
}

/* ---------- objectif Atziri : ce qui manque, et que faire des cartes en trop ---------- */
const but = b => { const acces = b.findIndex(c => c?.id === 'access'); return acces >= 0 ? acces : b.findIndex(c => c?.id === 'architect') }
/** cartes qui, à elles seules, relieraient la case « cible » au tour suivant : { case : [salles] } */
function dernieres(b, cible, actif = reachable(b)) {
  const r = {}, ile = cible < 0 || actif.has(cible) ? [] : [...reachable(b, cible)] /* la cible et ce qui lui est déjà collé */
  for (const i of new Set(ile.flatMap(j => adj[j]))) {
    const pres = b[i] ? [] : adj[i].filter(j => actif.has(j)); if (!pres.length) continue
    const l = possibleDraws.filter(c => eligible(b, i, c, pres, actif) && reachable(place(b, i, c)).has(cible)).map(c => c.id); if (l.length) r[i] = l
  }
  return r
}
/** la porte d'Atziri est une case vide à remplir, pas une salle à toucher */
function pourPorte(b, actif = reachable(b)) {
  const pres = b[atziriDoor] ? [] : adj[atziriDoor].filter(j => actif.has(j)), l = pres.length ? possibleDraws.filter(c => eligible(b, atziriDoor, c, pres, actif)).map(c => c.id) : []
  return l.length ? { [atziriDoor]: l } : {}
}
const facons = (b, actif) => [dernieres(b, but(b), actif), pourPorte(b, actif)].reduce((n, o) => { const l = Object.values(o).flat(); return n + 400 * new Set(l).size + 30 * l.length }, 0)
/** ce que le temple rapporte : bonus, salles restreintes reliées, et les trois salles dont le butin se vend (guide : dès le palier III) */
const PAYANTES = new Set(['sacrifice', 'corruption', 'smithy']), PRIX = [0, 8, 20, 50, 60]
function rapport(b, actif, regles) {
  let n = lootValue(totals(b, actif, regles)) + rewardValue(b, actif)
  for (const i of actif) n += (b[i].id === 'path' ? 0 : 6) + (PAYANTES.has(b[i].id) ? PRIX[b[i].t] : 0)
  return n
}
const aNous = c => c.id !== 'architect' && !restricted.includes(c.id)
/** la case i relie-t-elle deux morceaux déjà reliés autrement ? Une boucle ne protège rien : les cases qu'elle contourne deviennent retirables. */
function ferme(b, i) {
  const l = linked(b, i); if (l.length < 2) return false
  const sans = b.slice(); sans[i] = null; const vus = new Set()
  for (const j of l) { if (vus.has(j)) return true; for (const k of reachable(sans, j)) vus.add(k) }
  return false
}
/** cases qui manquent encore à la route. Un simple raccourci ne rapproche pas du boss. */
const trous = r => r.cost < 1e6 && r.gaps ? r.gaps.length : 99
/** retire du plan de Temple Solver les poses qui ferment une boucle sans rapprocher du boss ; completer replace ces cartes ailleurs s'il peut */
function sansBoucle(etat, plan, route) {
  for (const m of plan.moves.slice().reverse()) {
    if (!ferme(plan.board, m.i) || plan.spend.some(s => s.i === m.i)) continue
    const p = { ...plan, moves: plan.moves.filter(x => x !== m) }, board = carryOut(etat, p)
    if (!board || [...reachable(plan.board)].some(j => j !== m.i && !reachable(board).has(j)) || trous(route(board)) > trous(route(plan.board))) continue
    plan = { ...p, board, skipped: plan.cards[m.index].source ? plan.skipped : [...plan.skipped, m.index] }
  }
  return plan
}
/** Carte Sacrifice Room en main et Chambre sacrificielle au palier II : le palier III ouvre son appareil (Vaal Cultivation Orb), et la carte est perdue si elle ne sert pas.
    Temple Solver n'y touche pas quand rien d'autre n'est à poser. On donne la salle qui coûte le moins, sans couper ni allonger la route. */
function sacrifier(etat, plan, route, regles) {
  const a = chamber(plan.board); if (plan.sacrifice || !etat.sacrifice || a < 0 || plan.board[a].t !== 2) return plan
  const actif = reachable(plan.board), r = route(plan.board), risque = royalAtRisk(plan.board), base = rapport(plan.board, actif, regles); let choix = null
  for (const i of sacrificable(plan.board)) {
    const c = plan.board[i]; if (i === a || i === ENTREE || i === atziriDoor || !aNous(c) || c.locked) continue
    const p = { ...plan, sacrifice: { i, card: c } }, b = carryOut(etat, p); if (!b) continue
    const s = reachable(b), rb = route(b); if ([...actif].some(j => j !== i && !s.has(j)) || rb.cost > r.cost || doorsNeed(b) > doorsNeed(plan.board) || (!risque && royalAtRisk(b, s))) continue
    const gain = rapport(b, s, regles) - base; if (gain > (choix ? choix.gain : 0)) choix = { gain, p: { ...p, board: b } }
  }
  return choix ? choix.p : plan
}
/** Temple Solver s'arrête dès que la route vers Atziri n'avance plus. Or une carte non posée est perdue, et chaque salle de plus rapporte.
    On pose donc le reste. D'abord ce qui aide à atteindre Atziri au tour suivant, ensuite ce qui rapporte le plus, enfin les bouts qui peuvent partir à la place d'une autre salle.
    Jamais : fermer une boucle sans rapprocher du boss (objectif Atziri), allonger la route, baisser un palier, relier trop tôt la Chambre d'accès royale. */
function completer(etat, plan) {
  const libre = !etat.rush && !etat.snake && !etat.smithies && !etat.custom /* Butin sans chaîne : même remplissage, sans route */
  if (!plan || plan.reroll) return plan
  if (!(etat.rush || libre)) return etat.custom ? plan : sacrifier(etat, plan, () => ({ cost: 0 }), atlasRules(etat)) /* chaîne : seul un bout peut partir, elle n'est jamais coupée */
  const regles = atlasRules(etat), { cap } = regles, salles = companions(plan.board), route = b => { const r = libre ? { tiles: [], ready: true } : bossRoute(b, salles); return r.tiles.length ? r : { ...r, cost: 1e6 } } /* boss pas encore lu ou enfermé : il n'y a pas de route à protéger */, brut = plan; plan = sacrifier(etat, libre ? plan : sansBoucle(etat, plan, route), route, regles)
  const r0 = route(plan.board), apres = plan.sacrifice ? { after: true } : {}
  const risque = royalAtRisk(plan.board)
  const perdrait = (b, i, r) => { const x = b.slice(); x[i] = null; return route(x).cost > r.cost + 5000 } /* la route s'allongerait d'au moins une carte */
  const noter = (b, actif, r) => { const bouts = looseTiles(b, actif), sur = new Set(r.tiles)
    return (r.ready ? 0 : facons(b, actif) - 300 * bouts.filter(i => sur.has(i) && perdrait(b, i, r)).length) - (r.cost - r0.cost) - ((libre || r0.stage === 'atziri') && actif.has(architect(b)) ? 60 : 0) /* le vaincre fait perdre plus de salles, et il ne sert plus ici */ + rapport(b, actif, regles) + 4 * bouts.filter(i => !sur.has(i)).length
      + 4 * Math.min(8, [...options(b, actif)].filter(([, pres]) => pres.some(j => b[j].id === 'path')).length) } /* garder de la place pour les cartes suivantes */
  let faisceau = [{ b: plan.board, actif: reachable(plan.board), reste: plan.skipped, poses: [], r: r0 }], mieux = faisceau[0]
  while (faisceau.length) {
    const suite = new Map()
    for (const s of faisceau) for (const [i, pres] of options(s.b, s.actif)) {
      if (i === atziriDoor && r0.stage === 'architect') continue
      const vues = new Set()
      for (const n of s.reste) {
        const c = plan.cards[n], cle = c.id + c.mask; if (vues.has(cle)) continue; vues.add(cle)
        if (!eligible(s.b, i, c, pres, s.actif)) continue
        const b = place(s.b, i, c, cap), actif = reachable(b)
        if (!actif.has(i) || [...s.actif].some(j => !actif.has(j)) || lowersTier(s.b, b) || sealsLab(s.b, b, i) || (!risque && royalAtRisk(b, actif))) continue
        if ([...actif].some(j => !s.actif.has(j) && j !== i && waitsForAtziri(b[j])) || doorsNeed(b) > doorsNeed(s.b)) continue
        const poses = [...s.poses, { index: n, i, side: true, ...apres }], id = poses.map(m => plan.cards[m.index].id + plan.cards[m.index].mask + '@' + m.i).sort().join()
        if (suite.has(id)) continue
        const r = route(b); if (r.cost > s.r.cost || (!libre && trous(r) >= trous(s.r) && ferme(b, i)) || (r.detour && !s.r.detour)) continue
        suite.set(id, { b, actif, r, poses, reste: s.reste.filter(k => k !== n), note: noter(b, actif, r) })
      }
    }
    faisceau = [...suite.values()].sort((x, y) => y.note - x.note).slice(0, 6); if (faisceau.length) mieux = faisceau[0]
  }
  /* Médaillons d'Uromoti (ils posent une salle) : Temple Solver les garde jusqu'à en avoir 4. Le guide conseille de ne pas attendre et de ne pas commencer un passage avec plus de 2.
     On pose donc ceux qui rapportent plus qu'une simple salle de plus. Tant que la route n'est pas ouverte, on en garde 2 : ils peuvent la finir au tour suivant. */
  const ouverte = libre || (mieux.r.ready && !doorsNeed(mieux.b)), SEUIL = 12; let stock = etat.inventory.length - plan.spend.length - plan.moves.filter(m => plan.cards[m.index].source).length
  const poses = mieux.poses.slice(), dispo = new Set(plan.cards.flatMap((c, n) => c.source && !plan.moves.some(m => m.index === n) ? [n] : []))
  while (dispo.size && (ouverte || stock > 2)) {
    const { b, r } = mieux, actif = reachable(b), base = rapport(b, actif, regles), note = noter(b, actif, r); let choix = null
    for (const [i, pres] of options(b, actif)) for (const n of dispo) {
      if ((i === atziriDoor && r0.stage === 'architect') || !eligible(b, i, plan.cards[n], pres, actif)) continue
      const x = place(b, i, plan.cards[n], cap), a = reachable(x), rx = route(x), gain = rapport(x, a, regles) - base, plus = noter(x, a, rx) - note
      if (!a.has(i) || [...actif].some(j => !a.has(j)) || lowersTier(b, x) || sealsLab(b, x, i) || (!risque && royalAtRisk(x, a)) || rx.cost > r.cost || (!libre && trous(rx) >= trous(r) && ferme(x, i)) || (rx.detour && !r.detour) || doorsNeed(x) > doorsNeed(b)) continue
      if ([...a].some(j => !actif.has(j) && j !== i && waitsForAtziri(x[j])) || gain <= (stock > 2 ? 0 : SEUIL) || plus <= (choix ? choix.plus : 0)) continue
      choix = { n, i, plus, b: x, r: rx }
    }
    if (!choix) break
    mieux = { ...mieux, b: choix.b, r: choix.r }; poses.push({ index: choix.n, i: choix.i, ...apres }); dispo.delete(choix.n); stock--
  }
  /* Médaillons de Quipolatl : pour amener au palier III une salle qui se vend, ou quand le sac déborde.
     Boss accessible ce tour : environ la moitié des salles partira, garder un médaillon ne protège rien. On s'en sert dès que le gain est net. */
  const spend = plan.spend.slice(), boss = !!etat.rush && ouverte; let b = mieux.b
  etat.inventory.forEach((k, n) => {
    if (k !== 'upgrade' || spend.some(x => x.n === n)) return
    const actif = reachable(b), base = rapport(b, actif, regles), plein = etat.inventory.length - spend.length >= 4
    const choix = [...actif].filter(i => b[i].id !== 'path' && !b[i].upgraded && !b[i].locked && b[i].t < Math.min(cap, rooms[b[i].id].max) && !(b[i].id === 'alchemy' && b[i].t > 1) && (plein || boss || (PAYANTES.has(b[i].id) && b[i].t > 1)))
      .map(i => { const x = raiseRoom(b, i, cap); return { i, x, gain: rapport(x, actif, regles) - base } }).sort((x, y) => y.gain - x.gain)[0]
    if (choix?.gain > (boss && !plein && !(PAYANTES.has(b[choix.i].id) && b[choix.i].t > 1) ? SEUIL : 0)) { b = choix.x; spend.push({ n, i: choix.i }) }
  })
  /* Médaillon de Juatalotli : sur la salle de la route qui tient le plus de cases derrière elle. Si elle ne part pas, rien de ce qui mène à elle ne peut partir. */
  if (!libre) etat.inventory.forEach((k, n) => {
    if (k !== 'lock' || spend.some(x => x.n === n)) return
    const actif = reachable(b), sur = mieux.r.tiles.filter(i => actif.has(i) && i !== ENTREE && aNous(b[i])), deja = new Set()
    const tient = i => sur.filter(j => { if (j === i) return true; const x = b.slice(); x[j] = null; return !reachable(x).has(i) })
    for (const i of actif) if (b[i].locked) for (const j of tient(i)) deja.add(j)
    const choix = sur.filter(i => b[i].id !== 'path' && !b[i].locked).map(i => ({ i, n: tient(i).filter(j => !deja.has(j)).length })).sort((x, y) => y.n - x.n)[0]
    if (choix?.n > 1) { b = b.with(choix.i, { ...b[choix.i], locked: true }); spend.push({ n, i: choix.i }) }
  })
  if (!poses.length && spend.length === plan.spend.length) return plan
  const p = { ...plan, board: b, moves: [...plan.moves, ...poses], skipped: mieux.reste, spend, ...(libre ? {} : { route: mieux.r }) }, fin = carryOut(etat, p)
  return fin && !lowersTier(plan.board, fin) ? { ...p, board: fin } : brut
}
/** où en est la route : { etape, porte, acces, ouverte, manque : case -> salles qui la compléteraient d'un coup } */
function routeVers(b) {
  const actif = reachable(b), cible = but(b), acces = b.findIndex(c => c?.id === 'access'), r = bossRoute(b); if (r.stage === 'missing') return null
  return { etape: r.stage, cible, porte: actif.has(atziriDoor), reliee: cible >= 0 && actif.has(cible), ouverte: r.ready && !doorsNeed(b), rapport: doorsNeed(b), trous: r.gaps, manque: { ...dernieres(b, cible, actif), ...(acces >= 0 ? pourPorte(b, actif) : {}) } }
}
export const totaux = (board, etat = {}) => displayedTotals(board, reachable(board), atlasRules(etat))

/* ---------- saisie à la main ---------- */
const libre = e => ({ ...e, phase: e.hand.length || e.inventory.length ? 'review' : 'plan', run: null, encounter: null, pending: null, begun: null, turnStart: null, skipReroll: false, typed: true, solved: false, example: false })
export function poserCase(etat, i, carte) {
  if (i === ENTREE && carte?.id !== 'path') return etat
  if (carte && ['architect', 'access', 'sacrifice'].includes(carte.id)) etat = { ...etat, board: etat.board.map((c, j) => c?.id === carte.id && j !== i ? null : c) }
  return libre({ ...etat, board: editTile(etat.board, i, carte && { ...tile(carte.id, Math.max(minimum(carte.id), Math.min(rooms[carte.id].max, carte.t || 1)), carte.mask || 15), ...(carte.locked ? { locked: true } : {}) }, atlasRules(etat).cap) })
}
export const changerMain = (etat, hand, sacrifice = false) => libre({ ...etat, hand: hand.filter(c => offered.includes(c?.id)).slice(0, 12).map(c => tile(c.id, 1, c.mask || 15)), sacrifice: !!sacrifice && etat.board.some(c => c?.id === 'sacrifice') })
export const changerSac = (etat, l) => libre({ ...etat, inventory: l.filter(k => MEDAILLONS.includes(k)).slice(0, 6) })
export const vider = etat => ({ ...emptyTemple(etat), phase: 'plan' })
/** le tour a été posé dans le jeu : le plan devient le temple */
export function valider(etat, plan) {
  if (!plan || etat.encounter) return etat
  const poses = estazunti(etat, plan), pris = new Set(poses.map(a => a.n)), board = plan.board.slice(); for (const { i } of poses) board[i] = { ...board[i], extra: true }
  return libre({ ...etat, board, hand: [], sacrifice: false, inventory: medallionUse(etat, { ...plan, reroll: false }).left.filter(x => !pris.has(x.n)).map(x => x.item) })
}

/* ---------- lecture de l'écran ---------- */
/** modeles.bin : taille de l'entête (4 octets), entête JSON [nom, largeur, hauteur], puis les points en RVBA */
export function ouvrirModeles(b) {
  const v = new DataView(b.buffer, b.byteOffset), n = v.getUint32(0, true), t = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), m = new Map(); let o = 4 + n
  for (const [nom, width, height] of t) { m.set(nom, { width, height, data: b.subarray(o, o + width * height * 4) }); o += width * height * 4 }
  return loadTemplates(async p => imageData(m.get(p.replace(/^.*\/|\.webp$/g, ''))))
}
/** La carte Sacrifice Room est la seule toute rouge (72 % de ses points clairs, 19 % au plus pour les autres). Son dessin, lui, ressemble à une Guardhouse en 1080 points de haut, la taille lue par l'app. */
function carteRouge({ width: w, height: h, data: d }, { geometry: g, hand }) {
  const l = hand?.items; if (!l || !g) return
  l.forEach((c, k) => {
    if (c?.id === 'path') return
    const x0 = .262 * h, y0 = g.y + 8 * g.dy + (2 * k - l.length + 1) * 1.035 * g.dx; let clairs = 0, rouges = 0
    for (let y = Math.round(y0 - g.dx / 2); y < y0 + g.dx / 2; y++) for (let x = Math.round(x0 - .3 * g.dx); x < x0 + .3 * g.dx; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue
      const i = (y * w + x) * 4, r = d[i]; if (r < 70) continue
      clairs++; if (r > 3 * d[i + 1] && r > 3 * d[i + 2]) rouges++
    }
    if (clairs > .05 * g.dx * g.dx && rouges > .45 * clairs) l[k] = tile('sacrificial')
  })
}
/** image en RVBA. null : pas de temple à l'écran */
export function lire(image, modeles) {
  const r = readScreenshot(imageData(image), modeles)
  if (!r.geometry || !r.board) return null
  carteRouge(image, r)
  return r
}
/** ce que l'histoire doit savoir de l'image ; le « partiel » du sac ne compte pas, tout l'écran du jeu est dans l'image */
export function photoDe(r) {
  const p = { ...r, hand: r.hand?.items ?? null, inventory: r.inventory?.items ?? null }
  return { ...p, print: printOf(p) }
}
/** Rapproche l'image du dernier état connu : même tour, cartes posées, tour suivant, console de l'Architecte.
    Rend { etat, plan } ou { doute: cases, cartes ou médaillons illisibles }. */
export function suivre(etat, plan, photo) {
  if (photo.hand?.length && photo.uncertain.length > 15) return { doute: [] }
  /* Médaillon pas reconnu : Temple Solver le complète d'après l'ancien sac. Ce n'est sûr que si le sac n'a pas grandi, sinon il invente (un Juatalotli lu comme un second Quipolatl). */
  if (photo.inventory?.includes(null) && photo.inventory.length !== etat.inventory.length) photo = { ...photo, inventory: photo.inventory.filter(Boolean) }
  const h = understand(etat, plan, photo)
  if (!h) return { doute: [] }
  if (h.ask) return { doute: h.ask }
  /* un médaillon que le plan ne connaissait pas : on recalcule */
  const compte = (l, k) => l.filter(x => x === k).length, neuf = h.next.inventory.some(k => compte(h.next.inventory, k) > compte(etat.inventory, k))
  return { etat: h.next, plan: neuf ? null : h.plan ?? (h.next === etat ? plan : null) }
}

/* ---------- pertes à la sortie ---------- */
/** Estimation, pas un chiffre du jeu : 10 % des cases reliées, 30 % si l'Architecte est vaincu (modèle des joueurs, repris par exilebuild.com), 50 % pour Atziri (deux passages relevés par Liargo).
    Ne part qu'une case dont le départ ne coupe rien : un bout, ou une case de boucle. Une salle au milieu de la route est vidée et devient un Chemin (relevé du 2 janvier, E2). Vrai sur ses passages avec boss, et d'accord avec le guide allthings.how (1.0.1). Rend { nombre, cases : case -> % de chances de partir }. */
const PERTE = { normal: .1, architect: .3, atziri: .5 }
export function pertes(board, boss = false, garde = 0, essais = 200) {
  const depart = reachable(board), nombre = Math.round(depart.size * PERTE[boss || 'normal']), n = new Map([...depart].map(i => [i, 0])); let g = 7
  const hasard = l => { g = (Math.imul(g, 1103515245) + 12345) & 0x7fffffff; return l[Math.floor(g / 0x80000000 * l.length)] }
  const jouee = c => c.id !== 'architect' && !restricted.includes(c.id) && !c.locked
  for (let k = 0; k < essais; k++) {
    const b = board.slice(), partis = new Set(); let actif = depart
    const oter = i => { partis.add(i); b[i] = null; actif = reachable(b); for (const j of depart) if (b[j] && !actif.has(j) && jouee(b[j])) { partis.add(j); b[j] = null } }
    for (const i of depart) if (b[i] && restricted.includes(b[i].id) && !b[i].locked && hasard(CENT) >= garde * 100) oter(i)
    const avant = partis.size
    while (partis.size - avant < nombre) {
      const l = [...actif].filter(i => i !== ENTREE && jouee(b[i])), tenus = [...actif].filter(i => aNous(b[i])) /* une salle protégée par Juatalotli tient toute sa ligne */
      const libres = new Set(l.filter(i => { const x = b.slice(); x[i] = null; const a = reachable(x); return tenus.every(j => j === i || a.has(j)) })), choix = l.filter(i => libres.has(i) || b[i].id !== 'path')
      if (!choix.length) break
      const i = hasard(choix); if (libres.has(i)) oter(i); else { partis.add(i); b[i] = tile('path', 1, b[i].mask) } /* au milieu de la route, le jeu vide la salle et laisse un Chemin */
    }
    for (const i of partis) n.set(i, n.get(i) + 1)
  }
  n.delete(ENTREE)
  return { nombre, boss, cases: Object.fromEntries([...n].filter(([i]) => board[i].id !== 'architect').map(([i, x]) => [i, Math.round(100 * x / essais)])) }
}
const CENT = Array.from({ length: 100 }, (_, i) => i)

/* ---------- explications ---------- */
const mieux = (a, b) => Object.keys(b).map(k => ({ k, de: a[k] || 0, a: b[k] })).filter(x => x.a - x.de >= 1).sort((x, y) => (y.a - y.de) - (x.a - x.de))
/** Ce que la pose change, comparé case par case avec le moteur : rien n'est deviné. */
function raisons(avant, apres, m, carte, etat) {
  const l = [], { i } = m, moi = apres[i], a0 = reachable(avant), a1 = reachable(apres)
  if (!moi) return l
  if (moi.id !== carte.id) l.push({ k: 'devient', id: moi.id, t: moi.t })
  for (const j of avant.keys()) { const x = avant[j], y = apres[j]; if (j === i || !x || !y) continue; if (x.id !== y.id) l.push({ k: 'transforme', j, de: x.id, id: y.id, t: y.t }); else if (y.t > x.t) l.push({ k: 'monte', j, id: y.id, t: y.t }) }
  if (moi.id === carte.id && moi.t > minimum(moi.id)) l.push({ k: 'palier', t: moi.t })
  const relies = [...a1].filter(j => j !== i && !a0.has(j) && apres[j].id !== 'path')
  if (relies.length) l.push({ k: 'relie', l: relies.map(j => ({ j, id: apres[j].id })) })
  const b = mieux(displayedTotals(avant, a0, atlasRules(etat)), displayedTotals(apres, a1, atlasRules(etat)))[0]
  if (b) l.push({ k: 'bonus', stat: b.k, de: b.de, a: b.a })
  if (etat.rush && !m.side) l.push({ k: 'route' })
  else if (m.side) {
    const neuves = etat.rush ? Object.entries(dernieres(apres, but(apres), a1)).filter(([j]) => !dernieres(avant, but(avant), a0)[j]) : []
    if (neuves.length) l.unshift({ k: 'prepare', i: +neuves[0][0], ids: neuves[0][1], id: apres[but(apres)].id }); else l.push({ k: 'perte', route: !!etat.rush })
  }
  else if (carte.id === 'path') l.push({ k: 'ouvre' })
  else if (!l.length) l.push({ k: 'chaine' })
  return l
}
/** Atziri est ouverte : l'Architecte peut-il l'être aussi, sans rien retirer aux autres salles ? On déplace une seule carte du plan, ou on pose une carte ou un médaillon restant.
    Rend { deja } ou { id, i, medaillon, de : case prévue au départ }, sinon null. Aucun bonus, palier, lien ne doit baisser. */
function aussiArchitecte(etat, plan) {
  const cible = architect(plan.board); if (cible < 0 || plan.sacrifice || plan.reroll) return null
  if (reachable(plan.board).has(cible)) return { deja: true }
  const regles = atlasRules(etat), { cap } = regles, { cards, moves } = plan
  const jouer = l => { let b = etat.board; for (const { index, i } of l) { const c = cards[index], a = reachable(b), pres = adj[i].filter(j => a.has(j)); if (!eligible(b, i, c, pres, a)) return null; b = place(b, i, tile(c.id, c.t, c.mask), cap) } return b }
  const base = jouer(moves); if (!base) return null
  const a0 = reachable(base), t0 = displayedTotals(base, a0, regles), cases = adj[cible].filter(i => !base[i])
  const bon = (b, quitte) => { if (!b || royalAtRisk(b)) return false; const a = reachable(b), t = displayedTotals(b, a, regles), r = routeVers(b)
    return a.has(cible) && r?.etape === 'atziri' && r.ouverte && Object.keys(t0).every(k => (t[k] ?? 0) >= t0[k]) && [...a0].every(j => j === quitte || (a.has(j) && b[j].id === base[j].id && b[j].t >= base[j].t)) }
  const rend = (n, i) => ({ id: cards[n].id, i, medaillon: !!cards[n].source })
  for (const m of moves.toReversed()) for (const i of cases) if (!plan.spend.some(s => s.i === m.i) && bon(jouer([...moves.filter(x => x !== m), { ...m, i }]), m.i)) return { ...rend(m.index, i), de: m.i } /* les dernières poses d'abord : il a le temps de changer d'avis */
  const libres = [...cards.keys()].filter(n => !moves.some(m => m.index === n)).sort((x, y) => !!cards[x].source - !!cards[y].source)
  for (const n of libres) for (const i of cases) if (bon(jouer([...moves, { index: n, i }]))) return rend(n, i)
  return null
}
/** Estazunti se pose sur la Chambre de l'Architecte avant de le combattre : une carte de salle restreinte de plus */
const estazunti = (etat, plan) => roomMedallions(etat, plan).filter(a => a.item === 'extra')
const salle = (b, i) => ({ i, id: b[i].id, t: b[i].t })
/** Tout ce que la page et l'overlay affichent, sans aucune phrase : les textes sont dans textes.js. */
export function vue(etat, plan) {
  const board = etat.board, regles = atlasRules(etat), v = { board, main: etat.hand, sac: etat.inventory, sacrifice: etat.sacrifice, apres: null, poses: [], medaillons: [], garder: [], zantipi: false, relancer: false, gardees: [], eviter: [], piller: [], ordre: [], jeter: [], route: [], recompenses: null,
    course: !!etat.run, boss: null, deplacer: false, avant: totaux(board, etat), total: null, reliees: [...reachable(board)].filter(i => board[i].id !== 'path' && board[i].id !== 'architect').length }
  if (etat.encounter) { v.recompenses = { cartes: etat.encounter.cards.map(c => c.id), cases: etat.encounter.tiles }; if (plan) v.poses = plan.moves.map((m, n) => ({ n: n + 1, i: m.i, id: m.card.id, mask: 15, dessin: artwork[m.card.id], pourquoi: [] })); return v }
  const fin = plan ? plan.board : board, actif = reachable(fin)
  if (plan) {
    let b = board
    v.apres = fin; v.total = totaux(fin, etat)
    let cede = !plan.sacrifice; const avantCede = plan.moves.filter(m => !m.after).length, autel = plan.sacrifice ? chamber(fin) : -1
    plan.moves.forEach((m, n) => {
      if (m.after && !cede) { cede = true; const a = chamber(b); if (a >= 0) b = cleared(b, plan.sacrifice.i, a, regles.cap) }
      const c = plan.cards[m.index], libreIci = !b[m.i], apres = libreIci ? place(b, m.i, tile(c.id, c.t, c.mask), regles.cap) : b
      v.poses.push({ n: n + 1 + (plan.sacrifice && m.after ? 1 : 0), i: m.i, id: c.id, mask: c.mask, dessin: artwork[c.id], medaillon: !!c.source, apresSacrifice: !!m.after, perte: !!m.side, pourquoi: libreIci ? raisons(b, apres, m, c, etat) : [] }); b = apres
    })
    if (plan.sacrifice) v.cede = { n: avantCede + 1, i: plan.sacrifice.i, id: plan.sacrifice.card.id, t: plan.sacrifice.card.t, posee: plan.moves.some(m => !m.after && m.i === plan.sacrifice.i), monte: autel >= 0 ? { ...salle(fin, autel), t: fin[autel].t - plan.spend.filter(s => s.i === autel && etat.inventory[s.n] === 'upgrade').length } : null }
    const suite = () => v.poses.length + v.medaillons.length + (v.cede ? 2 : 1)
    for (const s of plan.spend) { const k = etat.inventory[s.n]; if (k === 'upgrade' || k === 'lock') v.medaillons.push({ k, n: suite(), ...salle(fin, s.i), de: k === 'upgrade' ? Math.max(1, fin[s.i].t - 1) : 0 }) }
    const surBoss = estazunti(etat, plan); for (const a of surBoss) v.medaillons.push({ k: 'extra', n: suite(), ...salle(fin, a.i), de: 0 })
    const pris = new Set([...surBoss.map(a => a.n), ...plan.spend.map(s => s.n), ...plan.moves.map(m => plan.cards[m.index].source - 1)]), reste = plan.reroll ? [] : etat.inventory.filter((_, n) => !pris.has(n)) /* NaN pour une carte de la main */
    v.zantipi = reste.includes('waystone'); v.garder = reste.filter(k => k !== 'waystone')
    v.relancer = !!plan.reroll; v.gardees = plan.skipped.map(n => etat.hand[n]).filter(Boolean); v.route = plan.route?.tiles ?? []
  }
  if (!etat.run || plan) for (const i of afterRun(fin, regles, actif).avoid) if (!etat.rush) v.eviter.push({ ...salle(fin, i), quoi: fin[i].id })
  if (plan && !plan.reroll) try {
    const a = advise(etat, plan); v.boss = a.boss ?? null; v.ordre = a.rooms ? a.rooms.map(r => r.i) : null
    v.jeter = a.discards.map(d => d.item)
    for (const i of actif) if ((restricted.includes(fin[i].id) && !biomes.includes(fin[i].id)) || (fin[i].id === 'smithy' && fin[i].t >= 3 && !etat.rush)) v.piller.push(salle(fin, i))
  } catch (e) { v.erreur = String(e?.message || e) }
  if (etat.rush && !etat.run && !v.relancer) v.atziri = routeVers(fin)
  if (plan && v.atziri?.etape === 'atziri' && v.atziri.ouverte) v.atziri.architecte = aussiArchitecte(etat, plan)
  if (!v.relancer) v.pertes = { calme: pertes(fin, false, regles.retention), boss: pertes(fin, v.atziri?.etape === 'atziri' ? 'atziri' : 'architect', regles.retention) }
  v.architecte = architect(board); v.deplacer = !etat.rush && !!layoutFor(etat)?.moveBoss
  return v
}
/** pose une carte sur un plateau, avec les paliers et transformations du jeu */
export const poserCarte = (board, i, carte, cap = 3) => place(board, i, carte, cap)
export { adjustTiers, decodeLayout, layoutBoard }
