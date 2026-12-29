/* Moteur de craft PoE2. Aucun accès réseau, aucun DOM.
   Les coûts sont en Exalted Orbs. Un état résume l'objet :
   rareté, sort de chaque affixe voulu (0 absent, 1 bloqué / palier trop bas, 2 obtenu),
   nombre de préfixes et suffixes inutiles, et ce qui est fracturé. */
function CRAFT_ENGINE(root) {
  'use strict';
  const WHITE = 0, MAGIC = 1, RARE = 2;

  // Niveau de modificateur minimum selon la force de l'orbe.
  const LV = { trans: [0, 44, 70], aug: [0, 44, 70], regal: [0, 35, 50], exalt: [0, 35, 50], chaos: [0, 35, 50] };
  const PRE = ['', 'Greater ', 'Perfect '];
  const NAME = { trans: 'Orb of Transmutation', aug: 'Orb of Augmentation', regal: 'Regal Orb', exalt: 'Exalted Orb', chaos: 'Chaos Orb' };
  const IDS = {
    trans: ['transmute', 'greater-orb-of-transmutation', 'perfect-orb-of-transmutation'],
    aug: ['aug', 'greater-orb-of-augmentation', 'perfect-orb-of-augmentation'],
    regal: ['regal', 'greater-regal-orb', 'perfect-regal-orb'],
    exalt: ['exalted', 'greater-exalted-orb', 'perfect-exalted-orb'],
    chaos: ['chaos', 'greater-chaos-orb', 'perfect-chaos-orb']
  };
  const OMEN = {
    exalt: { P: ['omen-of-sinistral-exaltation', 'Omen of Sinistral Exaltation'], S: ['omen-of-dextral-exaltation', 'Omen of Dextral Exaltation'] },
    chaos: { P: ['omen-of-sinistral-erasure', 'Omen of Sinistral Erasure'], S: ['omen-of-dextral-erasure', 'Omen of Dextral Erasure'] },
    annul: { P: ['omen-of-sinistral-annulment', 'Omen of Sinistral Annulment'], S: ['omen-of-dextral-annulment', 'Omen of Dextral Annulment'] }
  };

  function makeActions(essences) {
    const L = [];
    for (const k of ['trans', 'aug', 'regal', 'exalt', 'chaos']) for (let g = 0; g < 3; g++) {
      const orb = { id: IDS[k][g], name: PRE[g] + NAME[k] };
      L.push({ id: k + g, kind: k, lv: LV[k][g], side: '', use: [orb] });
      if (k === 'exalt' || k === 'chaos') for (const s of ['P', 'S'])
        L.push({ id: k + g + s, kind: k, lv: LV[k][g], side: s, use: [{ id: OMEN[k][s][0], name: OMEN[k][s][1] }, orb] });
    }
    for (const s of ['', 'P', 'S']) L.push({
      id: 'annul' + s, kind: 'annul', side: s,
      use: (s ? [{ id: OMEN.annul[s][0], name: OMEN.annul[s][1] }] : []).concat({ id: 'annul', name: 'Orb of Annulment' })
    });
    L.push({ id: 'frac', kind: 'frac', side: '', use: [{ id: 'fracturing-orb', name: 'Fracturing Orb' }] });
    for (const e of essences) L.push({ id: 'ess:' + e.id, kind: 'ess', side: '', target: e.target, use: [{ id: e.id, name: e.name }] });
    L.push({ id: 'restart', kind: 'restart', side: '', use: [] });
    return L;
  }

  /* cfg : { groups, ilvl, targets:[{g, min}], essences, prices, base } */
  function build(cfg) {
    const { groups, ilvl, targets, prices, base } = cfg;
    const n = targets.length;
    const side = targets.map(t => groups[t.g].side);
    const ess = cfg.essences.map(e => ({ ...e, target: targets.findIndex(t => groups[t.g].id === e.group && e.lvl >= t.min) }))
      .filter(e => e.target >= 0);
    const acts = makeActions(ess).filter(a => a.use.every(u => prices[u.id] > 0));
    for (const a of acts) a.cost = a.kind === 'restart' ? base : a.use.reduce((s, u) => s + prices[u.id], 0);

    // Poids par niveau minimum : obtenu / bloquant pour chaque cible, inutile par côté.
    const sum = (g, lo, hi) => g.tiers.reduce((s, t) => s + (t[0] >= lo && t[0] <= hi ? t[1] : 0), 0);
    const pools = {};
    const pool = m => pools[m] || (pools[m] = mk(m));
    const isT = groups.map((g, i) => targets.findIndex(t => t.g === i));
    const rival = groups.map((g, i) => isT[i] < 0 && g.ex ? targets.findIndex(t => groups[t.g].ex === g.ex) : -1);
    function mk(m) {
      const hit = targets.map(t => sum(groups[t.g], Math.max(m, t.min), ilvl));
      const low = targets.map(t => sum(groups[t.g], m, Math.min(ilvl, t.min - 1)));
      const J = { P: 0, S: 0 }, A = { P: 0, S: 0 }, J0 = { P: 0, S: 0 };
      groups.forEach((g, i) => {
        if (isT[i] >= 0) return;
        const w = sum(g, m, ilvl), w0 = sum(g, 0, ilvl);
        if (rival[i] >= 0) { low[rival[i]] += w; return; }
        J[g.side] += w; J0[g.side] += w0; A[g.side] += w * w0;
      });
      for (const s of ['P', 'S']) A[s] = J0[s] ? A[s] / J0[s] : 0;
      return { hit, low, J, A };
    }

    const states = [], index = new Map();
    const FJP = n + 1, FJS = n + 2;
    function key(s) { let k = s.r; for (let i = 0; i < n; i++) k = k * 3 + s.t[i]; return ((k * 4 + s.jp) * 4 + s.js) * 8 + s.f; }
    function id(s) {
      const k = key(s); let i = index.get(k);
      if (i === undefined) { i = states.length; index.set(k, i); states.push(s); }
      return i;
    }
    const cnt = (s, d) => { let c = d === 'P' ? s.jp : s.js; for (let i = 0; i < n; i++) if (s.t[i] && side[i] === d) c++; return c; };
    const clone = s => ({ r: s.r, t: s.t.slice(), jp: s.jp, js: s.js, f: s.f });

    function add(s, m, only) {             // [[état, proba]] ou null
      const P = pool(m), cap = s.r === MAGIC ? 1 : 3, out = []; let tot = 0;
      for (const d of ['P', 'S']) {
        if (only && only !== d) continue;
        if (cnt(s, d) >= cap) continue;
        for (let i = 0; i < n; i++) if (side[i] === d && !s.t[i]) {
          if (P.hit[i]) { const c = clone(s); c.t[i] = 2; out.push([c, P.hit[i]]); tot += P.hit[i]; }
          if (P.low[i]) { const c = clone(s); c.t[i] = 1; out.push([c, P.low[i]]); tot += P.low[i]; }
        }
        const j = Math.max(0, P.J[d] - P.A[d] * (d === 'P' ? s.jp : s.js));
        if (j > 0) { const c = clone(s); if (d === 'P') c.jp++; else c.js++; out.push([c, j]); tot += j; }
      }
      if (!tot) return null;
      for (const o of out) o[1] /= tot;
      return out;
    }
    function remove(s, only) {
      const out = []; let tot = 0;
      for (const d of ['P', 'S']) {
        if (only && only !== d) continue;
        const free = (d === 'P' ? s.jp : s.js) - (s.f === (d === 'P' ? FJP : FJS) ? 1 : 0);
        if (free > 0) { const c = clone(s); if (d === 'P') c.jp--; else c.js--; out.push([c, free]); tot += free; }
        for (let i = 0; i < n; i++) if (side[i] === d && s.t[i] && s.f !== i + 1) { const c = clone(s); c.t[i] = 0; out.push([c, 1]); tot++; }
      }
      if (!tot) return null;
      for (const o of out) o[1] /= tot;
      return out;
    }
    const goal = s => s.t.every(x => x === 2);
    const DEAD = -1;

    function apply(s, a) {
      const c = cnt(s, 'P') + cnt(s, 'S');
      switch (a.kind) {
        case 'trans': if (s.r !== WHITE) return null; { const x = clone(s); x.r = MAGIC; return add(x, a.lv, ''); }
        case 'aug': return s.r === MAGIC && c < 2 ? add(s, a.lv, '') : null;
        case 'regal': if (s.r !== MAGIC) return null; { const x = clone(s); x.r = RARE; return add(x, a.lv, ''); }
        case 'ess': if (s.r !== MAGIC || s.t[a.target]) return null; { const x = clone(s); x.r = RARE; x.t[a.target] = 2; return [[x, 1]]; }
        case 'exalt': return s.r === RARE && c < 6 ? add(s, a.lv, a.side) : null;
        case 'annul': return s.r === RARE ? remove(s, a.side) : null;
        case 'chaos': {
          if (s.r !== RARE) return null;
          const rem = remove(s, a.side); if (!rem) return null;
          const out = [];
          for (const [x, p] of rem) { const ad = add(x, a.lv, ''); if (!ad) return null; for (const [y, q] of ad) out.push([y, p * q]); }
          return out;
        }
        case 'frac': {
          if (s.r !== RARE || c < 4 || s.f) return null;
          const out = [];
          for (let i = 0; i < n; i++) if (s.t[i]) { if (s.t[i] === 1) { out.push([DEAD, 1 / c]); continue; } const x = clone(s); x.f = i + 1; out.push([x, 1 / c]); }
          if (s.jp) { const x = clone(s); x.f = FJP; out.push([x, s.jp / c]); }
          if (s.js) { const x = clone(s); x.f = FJS; out.push([x, s.js / c]); }
          return out;
        }
      }
      return null;
    }

    const start = id({ r: WHITE, t: Array(n).fill(0), jp: 0, js: 0, f: 0 });
    const dead = id({ r: 3, t: Array(n).fill(0), jp: 0, js: 0, f: 0 });
    const moves = [];
    for (let i = 0; i < states.length; i++) {
      const s = states[i], L = []; moves[i] = L;
      if (i === dead) { L.push({ a: acts.length - 1, to: [], p: [], r: 1 }); continue; }
      if (goal(s)) continue;
      acts.forEach((a, k) => {
        if (a.kind === 'restart') { if (i !== start) L.push({ a: k, to: [], p: [], r: 1 }); return; }
        const o = apply(s, a); if (!o) return;
        const m = new Map();
        for (const [x, p] of o) { const j = x === DEAD ? dead : id(x); m.set(j, (m.get(j) || 0) + p); }
        L.push({ a: k, to: [...m.keys()], p: [...m.values()], r: 0 });
      });
    }
    return { cfg, n, side, acts, states, moves, start, dead, goal, cnt, FJP, FJS };
  }

  /* Évalue une politique fixe : V = C + q·R, où R est la valeur d'un nouveau départ.
     Les cycles (Chaos en boucle) sont résolus exactement, composante par composante. */
  function evaluate(M, pol) {
    const N = M.states.length, C = new Float64Array(N), Q = new Float64Array(N);
    const low = new Int32Array(N), num = new Int32Array(N).fill(-1), on = new Uint8Array(N), st = [], pos = new Int32Array(N);
    let c = 0;
    const mv = i => pol[i] < 0 ? null : M.moves[i][pol[i]];
    function solve(S) {
      const m = S.length;
      const cost = i => M.acts[mv(i).a].cost;
      if (m === 1) {
        const i = S[0], v = mv(i); if (!v) return;
        let a = cost(i), b = v.r, self = 0;
        for (let k = 0; k < v.to.length; k++) if (v.to[k] === i) self += v.p[k]; else { a += v.p[k] * C[v.to[k]]; b += v.p[k] * Q[v.to[k]]; }
        C[i] = a / (1 - self); Q[i] = b / (1 - self); return;
      }
      S.forEach((i, k) => { pos[i] = k; });
      const inS = new Set(S), W = m + 2, A = new Float64Array(m * W);
      S.forEach((i, r) => {
        const v = mv(i); A[r * W + r] += 1; A[r * W + m] = cost(i); A[r * W + m + 1] = v.r;
        for (let k = 0; k < v.to.length; k++) { const j = v.to[k]; if (inS.has(j)) A[r * W + pos[j]] -= v.p[k]; else { A[r * W + m] += v.p[k] * C[j]; A[r * W + m + 1] += v.p[k] * Q[j]; } }
      });
      gauss(A, m, W);
      S.forEach((i, k) => { C[i] = A[k * W + m]; Q[i] = A[k * W + m + 1]; });
    }
    for (let s = 0; s < N; s++) if (num[s] < 0) {
      const call = [[s, 0]];
      while (call.length) {
        const f = call[call.length - 1], i = f[0];
        if (f[1] === 0) { num[i] = low[i] = c++; st.push(i); on[i] = 1; }
        const v = mv(i), to = v ? v.to : [];
        if (f[1] > 0) low[i] = Math.min(low[i], low[to[f[1] - 1]]);
        let pushed = false;
        while (f[1] < to.length) {
          const j = to[f[1]++];
          if (num[j] < 0) { call.push([j, 0]); pushed = true; break; }
          if (on[j]) low[i] = Math.min(low[i], num[j]);
        }
        if (pushed) continue;
        if (low[i] === num[i]) { const S = []; let j; do { j = st.pop(); on[j] = 0; S.push(j); } while (j !== i); solve(S); }
        call.pop();
      }
    }
    const R = (M.cfg.base + C[M.start]) / (1 - Q[M.start]);
    const V = new Float64Array(N);
    for (let i = 0; i < N; i++) V[i] = C[i] + Q[i] * R;
    return { V, R };            // R inclut l'achat de la base ; V[start] ne l'inclut pas
  }
  function gauss(A, m, W) {
    for (let k = 0; k < m; k++) {
      let b = k; for (let r = k + 1; r < m; r++) if (Math.abs(A[r * W + k]) > Math.abs(A[b * W + k])) b = r;
      if (b !== k) for (let x = k; x < W; x++) { const t = A[k * W + x]; A[k * W + x] = A[b * W + x]; A[b * W + x] = t; }
      const d = A[k * W + k];
      for (let r = k + 1; r < m; r++) { const f = A[r * W + k] / d; if (f) for (let x = k; x < W; x++) A[r * W + x] -= f * A[k * W + x]; }
    }
    for (let k = m - 1; k >= 0; k--) for (let y = m; y < W; y++) {
      let v = A[k * W + y]; for (let x = k + 1; x < m; x++) v -= A[k * W + x] * A[x * W + y];
      A[k * W + y] = v / A[k * W + k];
    }
  }
  const qval = (M, mv, V, R) => {
    // Recommencer coûte R, base comprise : son prix n'est pas compté deux fois.
    if (mv.r) return R;
    let v = M.acts[mv.a].cost; for (let k = 0; k < mv.to.length; k++) v += mv.p[k] * V[mv.to[k]]; return v;
  };

  function solve(M, ban) {
    const N = M.states.length, rk = M.acts.findIndex(a => a.kind === 'restart'), save = M.acts[rk].cost;
    M.acts[rk].cost = 0;        // la base est comptée dans R
    const ok = v => !ban || !ban.has(M.acts[v.a].id);
    const pref = ['trans', 'aug', 'regal', 'exalt', 'restart'];
    const pol = new Int32Array(N).fill(-1);
    for (let i = 0; i < N; i++) for (const k of pref) { const j = M.moves[i].findIndex(v => M.acts[v.a].kind === k && ok(v) && (k !== 'exalt' || !M.acts[v.a].side)); if (j >= 0) { pol[i] = j; break; } }
    let E = null;
    if (pol[M.start] >= 0) for (let it = 0; it < 60; it++) {
      E = evaluate(M, pol);
      if (!isFinite(E.R)) { E = null; break; }
      let ch = 0;
      for (let i = 0; i < N; i++) {
        const L = M.moves[i]; if (!L.length) continue;
        let b = pol[i], bv = qval(M, L[b], E.V, E.R) - 1e-7 * (1 + E.V[i]);
        for (let j = 0; j < L.length; j++) if (j !== pol[i] && ok(L[j])) { const q = qval(M, L[j], E.V, E.R); if (q < bv) { bv = q; b = j; } }
        if (b !== pol[i]) { pol[i] = b; ch++; }
      }
      if (!ch) break;
    }
    M.acts[rk].cost = save;
    return E && { pol, V: E.V, R: E.R };
  }

  // Nombre moyen de passages par état pour un objet terminé.
  function visits(M, sol) {
    const idx = new Map([[M.start, 0]]), L = [M.start];
    for (let k = 0; k < L.length; k++) { const v = sol.pol[L[k]] < 0 ? null : M.moves[L[k]][sol.pol[L[k]]]; if (v) for (const j of v.to) if (!idx.has(j)) { idx.set(j, L.length); L.push(j); } }
    const m = L.length, W = m + 1, A = new Float64Array(m * W);
    for (let k = 0; k < m; k++) A[k * W + k] = 1;
    A[m] = 1;
    L.forEach((i, k) => { const v = sol.pol[i] < 0 ? null : M.moves[i][sol.pol[i]]; if (!v) return; if (v.r) A[k] -= 1; v.to.forEach((j, x) => { A[idx.get(j) * W + k] -= v.p[x]; }); });
    gauss(A, m, W);
    const x = new Map(); L.forEach((i, k) => x.set(i, A[k * W + m]));
    return x;
  }

  /* Plan ordonné : on vise un seul affixe à la fois, dans un ordre fixe. La décision ne dépend que de
     ce qu'un joueur regarde : l'étape en cours, la place libre du bon côté, un palier bloquant, la fracture. */
  function ordered(M, ords, modes) {
    const N = M.states.length, keys = new Map(), of = new Array(N).fill(-1), info = [];
    const rk = M.acts.findIndex(a => a.kind === 'restart');
    for (let i = 0; i < N; i++) {
      const s = M.states[i]; if (!M.moves[i].length || i === M.dead) continue;
      const ord = ords.find(o => s.f === o[0] + 1) || ords.find(o => s.t[o[0]] === 2), cap = s.r === 1 ? 1 : 3, c = M.cnt(s, 'P') + M.cnt(s, 'S');
      let m = 0; if (ord) while (s.t[ord[m]] === 2) m++;
      const aim = ord ? [ord[m]] : ords.map(o => o[0]), have = ord ? ord.slice(0, m) : [];
      const low = aim.every(t => s.t[t] === 1), room = aim.some(t => s.t[t] !== 1 && M.cnt(s, M.side[t]) < cap) || low && M.cnt(s, M.side[aim[0]]) < cap;
      const fc = !s.f ? 0 : s.f <= M.n ? s.f : M.FJP;
      const k = [s.r, have.join(''), m, fc, room ? 1 : 0, low ? 1 : 0, s.r === 1 ? c : !fc && c >= 4 ? 1 : 0].join('|');
      if (!keys.has(k)) { keys.set(k, info.length); info.push({ k, m, have, aim, st: [], r: s.r, room, low, fc, c }); }
      of[i] = keys.get(k); info[of[i]].st.push(i);
    }
    // Coup de chaque état pour l'action a, sinon recommencer.
    const table = M.moves.map(L => { const t = new Map(); L.forEach((v, j) => t.set(v.a, j)); return t; });
    const mk = choice => { const pol = new Int32Array(N).fill(-1); for (let i = 0; i < N; i++) { if (i === M.dead) { pol[i] = 0; continue; } if (of[i] < 0) continue; const j = table[i].get(choice[of[i]]); pol[i] = j === undefined ? (table[i].has(rk) ? table[i].get(rk) : 0) : j; } return pol; };
    const save = M.acts[rk].cost; M.acts[rk].cost = 0;
    const ev = ch => { const pol = mk(ch), E = evaluate(M, pol); return isFinite(E.R) && E.R > 0 && E.V.every(v => v >= -1e-6) ? { pol, V: E.V, R: E.R, ch } : null; };
    const opts = info.map(g => { const S = new Map(); for (const i of g.st) for (const a of table[i].keys()) S.set(a, (S.get(a) || 0) + 1); return [...S].filter(([, n]) => n >= g.st.length * .5).map(([a]) => a); });
    const kind = (o, k) => o.find(a => M.acts[a].kind === k && !M.acts[a].side);
    let best = null;
    for (const mode of modes) {
      const ch = info.map((g, q) => {
        // Départ 's' : ce que préfère le plan sans contrainte, en moyenne sur les états du groupe.
        if (mode === 's') { let b = opts[q][0], bv = Infinity; for (const a of opts[q]) { let v = 0; for (const i of g.st) { const j = table[i].get(a); v += j === undefined ? M.free.R : Math.min(1e12, qval(M, M.moves[i][j], M.free.V, M.free.R)); } if (v < bv) { bv = v; b = a; } } return b; }
        const o = opts[q], f = (...ks) => { for (const k of ks) { const a = k === 'restart' ? (o.includes(rk) ? rk : undefined) : kind(o, k); if (a !== undefined) return a; } return o[0]; };
        if (g.r === 0) return f('trans');
        if (g.r === 1) return g.m || mode === 1 && !g.low && g.room ? (g.c < 2 && g.room ? f('aug') : f('ess', 'regal')) : g.c < 2 && g.room && !g.low ? f('aug') : f('restart');
        if (mode === 2 && g.m && !g.fc && g.c >= 4) return f('frac', 'restart');
        return g.room && !g.low ? f('exalt') : g.fc && g.fc <= M.n ? f('chaos') : f('restart');
      });
      let cur = ev(ch); if (!cur) continue;
      for (let it = 0; it < 25; it++) {
        const x = visits(M, cur), cand = [];
        info.forEach((g, q) => {
          let b = null, base = 0, W = 0;
          const w = g.st.map(i => x.get(i) || 0), any = w.some(v => v > 1e-12);
          g.st.forEach((i, z) => { const p = any ? w[z] : 1; W += p; base += p * cur.V[i]; });
          for (const a of opts[q]) { if (a === cur.ch[q]) continue; let v = 0; g.st.forEach((i, z) => { const p = any ? w[z] : 1; if (!p) return; const j = table[i].get(a); v += p * (j === undefined ? cur.R : qval(M, M.moves[i][j], cur.V, cur.R)); }); if (v < base - 1e-6 * (1 + base) && (!b || v < b.v)) b = { v, a, q, d: any ? base - v : 0 }; }
          if (b) cand.push(b);
        });
        if (!cand.length) break;
        const all = cur.ch.slice(); cand.forEach(b => all[b.q] = b.a);
        let nx = ev(all);
        if (!nx || nx.R >= cur.R * (1 - 1e-7)) {
          nx = null;
          for (const b of cand.sort((p, q) => q.d - p.d).slice(0, 6)) { const one = cur.ch.slice(); one[b.q] = b.a; cand.filter(c => !c.d).forEach(c => one[c.q] = c.a); const e = ev(one); if (e && e.R < cur.R * (1 - 1e-7)) { nx = e; break; } }
        }
        if (!nx) break; cur = nx;
      }
      if (!best || cur.R < best.R) best = cur;
    }
    if (best) {                       // cas marginaux : recommencer dès que ça ne change presque rien
      const max = best.R * 1.02, x = visits(M, best);
      const L = info.map((g, q) => [q, g.st.reduce((a, i) => a + (x.get(i) || 0) * (best.R - best.V[i]), 0), g]).filter(z => z[1] > 0 && z[1] < best.R * .02 && z[2].r === 2 && best.ch[z[0]] !== rk && opts[z[0]].includes(rk)).sort((p, q) => p[1] - q[1]);
      for (const [q] of L) { const one = best.ch.slice(); one[q] = rk; const e = ev(one); if (e && e.R <= max) best = e; }
    }
    M.acts[rk].cost = save;
    return best && { ...best, ords, of, info };
  }
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));

  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function luck(M, sol, runs) {
    const r = rng(7), out = [], x = visits(M, sol); let per = 0; for (const v of x.values()) per += v;
    runs = Math.max(200, Math.min(runs, Math.floor(3e7 / per)));
    for (let k = 0; k < runs; k++) {
      let i = M.start, c = M.cfg.base;
      while (sol.pol[i] >= 0) {
        const v = M.moves[i][sol.pol[i]];
        if (v.r) { c += M.cfg.base; i = M.start; continue; }
        c += M.acts[v.a].cost; let u = r(), j = 0; while (j < v.p.length - 1 && (u -= v.p[j]) > 0) j++; i = v.to[j];
      }
      out.push(c);
    }
    return out.sort((a, b) => a - b);
  }

  /* Choisit l'ordre le moins cher, puis n'accepte un second départ que s'il fait gagner au moins 10 %. */
  function choose(M) {
    M.free = M.free || solve(M, null);
    // Tous les ordres, à partir du plan sans contrainte ; puis une recherche plus large sur les deux meilleurs.
    const all = perms([...Array(M.n).keys()]).map(o => ({ o, r: ordered(M, [o], ['s']) || ordered(M, [o], [2]) })).filter(z => z.r).sort((a, b) => a.r.R - b.r.R);
    if (!all.length) return null;
    const by = new Map();
    for (const z of all) if (!by.has(z.o[0])) by.set(z.o[0], z);
    if (M.n < 4) all.slice(0, 2).forEach(z => { const r = ordered(M, [z.o], [0, 2]); if (r && r.R < z.r.R) z.r = r; });
    const single = [...by.values()].sort((a, b) => a.r.R - b.r.R);
    let cur = all.slice(0, 2).sort((a, b) => a.r.R - b.r.R)[0].r;
    const left = single.map(z => z.o).filter(o => o[0] !== cur.ords[0][0]), first = cur.R;
    while (left.length) {
      const tries = left.map(o => ({ o, r: ordered(M, [...cur.ords, o], M.n < 4 ? ['s', 0, 1] : ['s']) })).filter(z => z.r).sort((a, b) => a.r.R - b.r.R);
      if (!tries.length || tries[0].r.R > cur.R * .9) break;
      cur = tries[0].r; left.splice(left.indexOf(tries[0].o), 1);
    }
    return { sol: cur, first, starts: single.map(z => ({ t: z.o[0], R: z.r.R })) };
  }

  function plan(cfg) {
    const M = build(cfg), best = M.free = solve(M, null), pick = best && choose(M);
    if (!pick) return { error: 'Aucun plan possible avec ces réglages.' };
    const sol = pick.sol, x = visits(M, sol), rk = M.acts.findIndex(a => a.kind === 'restart');
    const by = new Map(), where = new Map();
    for (const [i, v] of x) {
      if (sol.pol[i] < 0 || i === M.dead) continue;
      const mv = M.moves[i][sol.pol[i]]; if (mv.r) continue;
      const g = sol.info[sol.of[i]], bad = g.fc > M.n ? 1 : 0, k = [M.acts[mv.a].id, g.r === 0 ? 0 : g.have.join(''), g.fc].join('|');
      if (!by.has(k)) by.set(k, { act: mv.a, have: g.have, aim: g.aim, f: g.fc, bad, r: M.states[i].r, st: [], uses: 0 });
      const s = by.get(k); s.st.push([i, v]); s.uses += v; where.set(i, s);
    }
    const res = [...by.values()], rank = { trans: 0, aug: 1, regal: 2, ess: 2, exalt: 3, chaos: 4, annul: 5, frac: 6 };
    res.sort((A, B) => A.r - B.r || (A.f ? 1 : 0) - (B.f ? 1 : 0) || A.have.length - B.have.length || A.bad - B.bad || rank[M.acts[A.act].kind] - rank[M.acts[B.act].kind] || B.uses - A.uses);
    const no = new Map(res.map((s, i) => [s, i]));
    const steps = res.map(g => {
      const a = M.acts[g.act], out = new Map();
      for (const [i, v] of g.st) {
        const mv = M.moves[i][sol.pol[i]];
        mv.to.forEach((j, z) => {
          const w = v * mv.p[z] / g.uses, s = M.states[j], end = sol.pol[j] < 0, q = sol.info[sol.of[j]];
          const rs = !end && M.moves[j][sol.pol[j]].r, have = end ? M.side.map((_, t) => t) : q ? q.have : [];
          const gain = have.filter(t => !g.have.includes(t)), loss = g.have.filter(t => !have.includes(t));
          const fr = !rs && s.f && !g.f ? Math.min(s.f, M.FJP) : 0, to = end ? 'done' : rs ? 'restart' : no.get(where.get(j));
          const key = end || rs ? to : [to, gain.join(), loss.join(), fr].join('|');
          if (!out.has(key)) out.set(key, { to, gain, loss, fr, p: 0, rep: j, rp: 0, low: 0, room: 0 });
          const o = out.get(key); o.p += w; if (w > o.rp) { o.rp = w; o.rep = j; }
          if (q && q.low) o.low += w; if (q && q.room) o.room += w;
        });
      }
      const rep = g.st.reduce((p, q) => q[1] > p[1] ? q : p)[0], seen = new Set([a.kind]), alts = [];
      M.moves[rep].map(mv => ({ a: M.acts[mv.a], q: qval(M, mv, sol.V, sol.R) - sol.V[rep] })).filter(z => z.q > sol.R * .0005).sort((p, q) => p.q - q.q)
        .forEach(z => { if (alts.length < 3 && !seen.has(z.a.kind)) { seen.add(z.a.kind); alts.push({ kind: z.a.kind, use: z.a.use.map(u => u.name), more: z.q }); } });
      return { kind: a.kind, side: a.side, lv: a.lv || 0, target: a.target, use: a.use, cost: a.cost, have: g.have, aim: g.aim, f: g.f, bad: g.bad, r: g.r, uses: g.uses, spend: g.uses * a.cost, rep, left: sol.V[rep], worth: Math.max(0, sol.R - sol.V[rep]), out: [...out.values()].map(o => ({ ...o, low: o.low / o.p, room: o.room / o.p })).sort((p, q) => q.p - p.p), alts };
    });
    const buy = new Map(); for (const s of steps) for (const u of s.use) { const b = buy.get(u.id) || { ...u, n: 0 }; b.n += s.uses; buy.set(u.id, b); }
    return {
      total: sol.R, best: best.R, bases: x.get(M.start), steps, orders: sol.ords, starts: pick.starts, single: pick.first, buy: [...buy.values()], luck: luck(M, sol, 3000),
      states: Object.fromEntries([...x.keys()].map(i => [i, M.states[i]])), start: M.start, junkFrac: M.FJP
    };
  }

  root.Craft = { build, solve, choose, ordered, plan, visits };
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope)
    root.onmessage = e => { let r; try { r = plan(e.data.cfg); } catch (x) { r = { error: String(x && x.message || x) }; } root.postMessage({ n: e.data.n, r }); };
}
CRAFT_ENGINE(typeof self !== 'undefined' ? self : globalThis);
