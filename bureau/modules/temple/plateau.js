/* Le temple dessiné comme dans la console du jeu : losange, entrée en bas à gauche, porte d'Atziri en haut à droite. Pour la page seulement. */
"use strict";
const Plateau = (() => {
  const NS = "http://www.w3.org/2000/svg", DX = 100, DY = 86, el = (n, a = {}, ...f) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); e.append(...f); return e; };
  const centre = i => { const c = i % 9, l = Math.floor(i / 9); return [(c - l) * DX, (c + l) * DY]; }, losange = k => `0,${-DY * k} ${DX * k},0 0,${DY * k} ${-DX * k},0`;
  const BRAS = { 1: [1, -1], 2: [1, 1], 4: [-1, 1], 8: [-1, -1] }, texte = (t, x, y, c) => el("text", { x, y, class: c }, t);
  /** dessin d'un Chemin, avec ses sorties */
  function chemin(mask, r = 1, sombre) { const g = el("g", { class: "voie" + (sombre ? " ne" : "") }); for (const c of ["bord", "sol"]) for (const b in BRAS) if (mask & b) g.append(el("line", { x1: 0, y1: 0, x2: BRAS[b][0] * DX / 2 * r, y2: BRAS[b][1] * DY / 2 * r, class: c })); if (!mask) g.append(el("circle", { r: 18, class: "sol1" })); return g; }
  const image = (id, t = 104) => el("image", { href: "images/" + Temple.artwork[id] + ".webp", x: -t / 2, y: -t / 2, width: t, height: t });
  /** o : board, plus par case { n, marque, classe, vert }, choisie, nommer(i), clic(i), lecture (sans clic), cadre [cases] */
  function dessiner(svg, o) {
    const actif = document.activeElement?.closest?.("[data-i]")?.dataset.i, dedans = svg.contains(document.activeElement), relie = Temple.reachable(o.board), xy = (o.cases || Array.from({ length: 81 }, (_, i) => i)).map(centre), X = xy.map(p => p[0]), Y = xy.map(p => p[1]), x0 = Math.min(...X) - DX - 14, y0 = Math.min(...Y) - DY - 14, haut = o.cases ? 0 : 20;
    svg.setAttribute("viewBox", `${x0} ${y0 - haut} ${Math.max(...X) + DX + 14 - x0} ${Math.max(...Y) + DY + 14 - y0 + haut}`); svg.replaceChildren();
    const fond = el("g"), liens = el("g"), dessus = el("g"); svg.append(fond, liens, dessus);
    for (const i of o.cases || Array.from({ length: 81 }, (_, i) => i)) {
      const c = o.board[i], p = o.plus?.[i] || {}, [x, y] = centre(i), g = el("g", { transform: `translate(${x} ${y})`, "data-i": i, class: ["case", c ? "pleine" : "vide", c && !relie.has(i) ? "seule" : "", p.classe || "", p.vert ? "vert" : "", o.choisie === i ? "choisie" : ""].filter(Boolean).join(" ") });
      const h = el("g", { transform: `translate(${x} ${y})`, class: "signes" + (/perte/.test(p.classe) ? " perte" : "") }); /* au-dessus de tout : numéros et paliers */
      g.append(el("polygon", { points: losange(.95) })); g.append(el("title", {}, o.nommer ? o.nommer(i) : Temple.coord(i)));
      if (c?.id === "path") g.append(chemin(c.mask)); else if (c) { const im = image(c.id); im.setAttribute("class", "glyphe"); g.append(im); }
      if (c && c.t > 1) h.append(texte(["", "", "II", "III", "IV"][c.t], 44, 44, "pal"));
      if (!c && !o.lecture && !p.vert) g.append(texte(Temple.coord(i), 0, 9, "coo"));
      if (i === 76) h.append(texte(o.entree || "", 0, 62, "coo fort"));
      if (p.pct != null) h.append(texte(p.pct + " %", 0, 62, "pct" + (p.pct >= 50 ? " haut" : "")));
      if (c?.locked) h.append(texte("🔒", -48, 46, "pal"));
      if (p.n) h.append(el("circle", { cx: -46, cy: -40, r: 29, class: "num" }), texte(p.n, -46, -28, "numt")); if (p.marque) h.append(el("circle", { cx: 46, cy: -40, r: 25, class: "mq " + p.marque }), texte({ non: "✕", oui: "★", palier: "▲", garde: "🔒" }[p.marque], 46, -29, "mqt"));
      if (o.clic && !o.lecture) { g.setAttribute("role", "button"); g.setAttribute("tabindex", i === (o.choisie ?? 76) ? 0 : -1); g.setAttribute("aria-label", o.nommer ? o.nommer(i) : Temple.coord(i)); }
      fond.append(g); dessus.append(h);
      /* lien ouvert entre deux salles */
      if (c) for (const j of Temple.linked(o.board, i)) if (j > i && (!o.cases || o.cases.includes(j)) && !(c.id === "path" && o.board[j].id === "path")) { const [a, b] = centre(j); liens.append(el("line", { x1: x + (a - x) * .4, y1: y + (b - y) * .4, x2: x + (a - x) * .6, y2: y + (b - y) * .6, class: "lien" })); }
    }
    if (!o.cases) { const [x, y] = [5 * DX, 3 * DY]; const g = el("g", { transform: `translate(${x} ${y})`, class: "porte" }, el("polygon", { points: losange(.8) }), image("atziri", 92), el("title", {}, o.porte || "Atziri")); dessus.append(g); }
    if (o.clic && !svg.dataset.pret) {
      svg.dataset.pret = 1; svg.addEventListener("click", e => { const g = e.target.closest("[data-i]"); if (g) svg.clic(+g.dataset.i); });
      svg.addEventListener("keydown", e => { const g = e.target.closest("[data-i]"); if (!g) return; const i = +g.dataset.i, d = { ArrowRight: i % 9 < 8 ? 1 : 0, ArrowLeft: i % 9 ? -1 : 0, ArrowDown: i < 72 ? 9 : 0, ArrowUp: i > 8 ? -9 : 0 }[e.key]; if (d) { e.preventDefault(); svg.querySelector(`[data-i="${i + d}"]`).focus(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); svg.clic(i); } });
    }
    svg.clic = o.clic; if (dedans && actif) svg.querySelector(`[data-i="${actif}"]`)?.focus();
  }
  /** petit dessin d'une salle ou d'une carte, pour les listes */
  function vignette(id, mask) { if (id !== "path") { const e = document.createElement("img"); e.src = "images/" + Temple.artwork[id] + ".webp"; e.alt = ""; e.className = "vg"; return e; } const s = el("svg", { viewBox: "-60 -52 120 104", class: "vg", "aria-hidden": "true" }); s.append(chemin(mask ?? 15)); return s; }
  return { dessiner, vignette };
})();
