/* Temple d'Atziri : notre couche au-dessus de Temple Solver (MPL-2.0, dossier temple-solver, non modifié).
   Elle lit une image de la Temple Console, garde l'état du temple d'un tour à l'autre et explique chaque pose.
   Construit en un seul fichier par construire.sh : bureau/modules/temple/moteur.js (page et service). */
import { rooms, biomes, restricted, offered, medallionRooms } from './temple-solver/rooms.mjs'
import { adj, coord, connects, direction, linked, looseTiles, reachable } from './temple-solver/connections.mjs'
import { adjustTiers, afterRun, atlasRules, device, displayedTotals, layoutFor, minimum, paths, place, tile } from './temple-solver/engine.mjs'
import { demo, editTile, emptyTemple, initial, medallionUse, medallions, planTurn, restore } from './temple-solver/state.mjs'
import { architect, planEncounter } from './temple-solver/encounters.mjs'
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
  return etat.run || !(etat.hand.length || etat.inventory.length || etat.sacrifice) ? null : planTurn(etat)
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
  return libre({ ...etat, board: plan.board, hand: [], sacrifice: false, inventory: medallionUse(etat, { ...plan, reroll: false }).inventory })
}

/* ---------- lecture de l'écran ---------- */
/** modeles.bin : taille de l'entête (4 octets), entête JSON [nom, largeur, hauteur], puis les points en RVBA */
export function ouvrirModeles(b) {
  const v = new DataView(b.buffer, b.byteOffset), n = v.getUint32(0, true), t = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), m = new Map(); let o = 4 + n
  for (const [nom, width, height] of t) { m.set(nom, { width, height, data: b.subarray(o, o + width * height * 4) }); o += width * height * 4 }
  return loadTemplates(async p => imageData(m.get(p.replace(/^.*\/|\.webp$/g, ''))))
}
/** image en RVBA. null : pas de temple à l'écran */
export function lire(image, modeles) {
  const r = readScreenshot(imageData(image), modeles)
  return r.geometry && r.board ? r : null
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
  const h = understand(etat, plan, photo)
  if (!h) return { doute: [] }
  if (h.ask) return { doute: h.ask }
  return { etat: h.next, plan: h.plan ?? (h.next === etat ? plan : null) }
}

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
  if (etat.rush) l.push({ k: 'route' })
  else if (m.side) l.push({ k: 'perte' })
  else if (carte.id === 'path') l.push({ k: 'ouvre' })
  else if (!l.length) l.push({ k: 'chaine' })
  return l
}
const salle = (b, i) => ({ i, id: b[i].id, t: b[i].t })
/** Tout ce que la page et l'overlay affichent, sans aucune phrase : les textes sont dans textes.js. */
export function vue(etat, plan) {
  const board = etat.board, regles = atlasRules(etat), v = { board, main: etat.hand, sac: etat.inventory, sacrifice: etat.sacrifice, apres: null, poses: [], medaillons: [], relancer: false, gardees: [], eviter: [], piller: [], ordre: [], jeter: [], route: [], recompenses: null,
    course: !!etat.run, boss: null, deplacer: false, avant: totaux(board, etat), total: null, reliees: [...reachable(board)].filter(i => board[i].id !== 'path' && board[i].id !== 'architect').length }
  if (etat.encounter) { v.recompenses = { cartes: etat.encounter.cards.map(c => c.id), cases: etat.encounter.tiles }; if (plan) v.poses = plan.moves.map((m, n) => ({ n: n + 1, i: m.i, id: m.card.id, mask: 15, pourquoi: [] })); return v }
  const fin = plan ? plan.board : board, actif = reachable(fin)
  if (plan) {
    let b = board
    v.apres = fin; v.total = totaux(fin, etat)
    plan.moves.forEach((m, n) => {
      const c = plan.cards[m.index], libreIci = !b[m.i], apres = libreIci ? place(b, m.i, tile(c.id, c.t, c.mask), regles.cap) : b
      v.poses.push({ n: n + 1, i: m.i, id: c.id, mask: c.mask, medaillon: !!c.source, apresSacrifice: !!m.after, perte: !!m.side && !etat.rush, pourquoi: libreIci ? raisons(b, apres, m, c, etat) : [] }); b = apres
    })
    for (const s of plan.spend) { const k = etat.inventory[s.n]; if (k === 'upgrade' || k === 'lock') v.medaillons.push({ k, ...salle(fin, s.i), de: k === 'upgrade' ? Math.max(1, fin[s.i].t - 1) : 0 }) }
    if (plan.sacrifice) v.cede = { ...salle(board[plan.sacrifice.i] ? board : fin, plan.sacrifice.i) }
    v.relancer = !!plan.reroll; v.gardees = plan.skipped.map(n => etat.hand[n]).filter(Boolean); v.route = plan.route?.tiles ?? []
  }
  if (!etat.run || plan) for (const i of afterRun(fin, regles, actif).avoid) if (!etat.rush) v.eviter.push({ ...salle(fin, i), quoi: fin[i].id })
  if (plan && !plan.reroll) try {
    const a = advise(etat, plan); v.boss = a.boss ?? null; v.ordre = a.rooms ? a.rooms.map(r => r.i) : null
    v.jeter = a.discards.map(d => d.item)
    for (const i of actif) if ((restricted.includes(fin[i].id) && !biomes.includes(fin[i].id)) || (fin[i].id === 'smithy' && fin[i].t >= 3 && !etat.rush)) v.piller.push(salle(fin, i))
  } catch (e) { v.erreur = String(e?.message || e) }
  v.architecte = architect(board); v.deplacer = !etat.rush && !!layoutFor(etat)?.moveBoss
  return v
}
/** pose une carte sur un plateau, avec les paliers et transformations du jeu */
export const poserCarte = (board, i, carte, cap = 3) => place(board, i, carte, cap)
export { adjustTiers, decodeLayout, layoutBoard }
