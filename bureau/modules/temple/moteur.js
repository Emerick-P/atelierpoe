/* Module Temple de L'Établi. Contient Temple Solver de HonorCodes, licence MPL-2.0. Voir MOTEUR.txt. */
var Temple = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // temple/moteur.mjs
  var moteur_exports = {};
  __export(moteur_exports, {
    BUTS: () => BUTS,
    ENTREE: () => ENTREE,
    MEDAILLONS: () => MEDAILLONS,
    PORTE_ATZIRI: () => PORTE_ATZIRI,
    adj: () => adj,
    adjustTiers: () => adjustTiers,
    artwork: () => artwork,
    biomes: () => biomes,
    blank: () => blank,
    calculer: () => calculer,
    changerMain: () => changerMain,
    changerSac: () => changerSac,
    connects: () => connects,
    coord: () => coord,
    decodeLayout: () => decodeLayout,
    demo: () => demo,
    device: () => device,
    direction: () => direction,
    encodeLayout: () => encodeLayout,
    layoutBoard: () => layoutBoard,
    layoutError: () => layoutError,
    linked: () => linked,
    lire: () => lire,
    medallionArt: () => medallionArt,
    medallionRooms: () => medallionRooms,
    medallions: () => medallions,
    minimum: () => minimum,
    neuf: () => neuf,
    offered: () => offered,
    openTiles: () => openTiles2,
    ouvrirModeles: () => ouvrirModeles,
    paths: () => paths,
    pertes: () => pertes,
    photoDe: () => photoDe,
    poserCarte: () => poserCarte,
    poserCase: () => poserCase,
    putRoom: () => putRoom,
    reachable: () => reachable,
    regler: () => regler,
    reprendre: () => reprendre,
    restricted: () => restricted,
    rooms: () => rooms,
    suivre: () => suivre,
    takeRoom: () => takeRoom,
    tile: () => tile,
    totaux: () => totaux,
    valider: () => valider,
    vider: () => vider,
    vue: () => vue
  });

  // temple/temple-solver/rooms.mjs
  function room(name, description, tiers2 = [{}], links = [], upgrades = []) {
    return { name, max: tiers2.length, description, tiers: tiers2, links, upgrades };
  }
  var biomes = ["Water", "Mountain", "Grass", "Forest", "Swamp", "Desert"];
  var rooms = {
    path: room("Path", "Connects nearby rooms. Check the exits before placing it."),
    garrison: room(
      "Garrison",
      "Adds monster packs. Place beside a Spymaster for Legion Barracks or a Synthflesh Lab for Transcendent Barracks.",
      [
        { packs: 8 },
        { packs: 12, normalEffect: 10 },
        { packs: 16, normalEffect: 15 },
        { packs: 20, normalEffect: 18 }
      ],
      ["commander", "armoury", "spymaster", "synth"],
      ["commander", "armoury"]
    ),
    commander: room(
      "Commander",
      "Makes rares tougher and improves their drops. Place two or three Garrisons or Transcendent Barracks next to it to raise its tier.",
      [{ rareEffect: 10 }, { rareEffect: 25 }, { rareEffect: 35 }, { rareEffect: 40 }],
      ["garrison", "transcendent"],
      ["garrison", "transcendent"]
    ),
    armoury: room(
      "Armoury",
      "Boosts humanoid monsters and upgrades Garrisons and Legion Barracks.",
      [{ humanoidEffect: 10 }, { humanoidEffect: 25 }, { humanoidEffect: 35 }, { humanoidEffect: 40 }],
      ["garrison", "legion", "smithy", "alchemy"],
      ["smithy", "alchemy"]
    ),
    smithy: room(
      "Smithy",
      "Raises chest rarity. At tier III or IV, take a Vaal Infuser to sell. Tier IV bosses drop extras. Crafting here risks corruption.",
      [{ chestRarity: 15 }, { chestRarity: 30 }, { chestRarity: 45 }, { chestRarity: 50 }],
      ["armoury", "golem"],
      ["golem"]
    ),
    spymaster: room(
      "Spymaster",
      "Boosts Generators, both labs, Flesh Surgeons and Transcendent Barracks. Converts Garrisons into Legion Barracks.",
      [{ spyEffect: 8 }, { spyEffect: 15 }, { spyEffect: 22 }, { spyEffect: 25 }],
      ["garrison", "legion"]
    ),
    legion: room(
      "Legion Barracks",
      "Adds rare monsters. A Garrison next to a Spymaster becomes Legion Barracks at tier II. It can’t connect to a Commander.",
      [{}, { rare: 25 }, { rare: 35 }, { rare: 40 }],
      ["armoury", "spymaster", "synth"],
      ["armoury"]
    ),
    synth: room(
      "Synthflesh Lab",
      "Increases experience from monsters and converts adjacent tier I Garrisons into Transcendent Barracks.",
      [{ experience: 10 }, { experience: 20 }, { experience: 30 }, { experience: 35 }],
      ["garrison", "legion", "transcendent", "surgeon"],
      ["surgeon"]
    ),
    transcendent: room(
      "Transcendent Barracks",
      "Adds magic monsters. A Garrison next to a Synthflesh Lab becomes Transcendent Barracks at tier II. It helps upgrade Commanders.",
      [{}, { magic: 25 }, { magic: 35 }, { magic: 40 }],
      ["synth", "commander"]
    ),
    surgeon: room(
      "Flesh Surgeon",
      "Boosts unique monsters. Matches the highest adjacent Synthflesh Lab tier.",
      [{ uniqueEffect: 10 }, { uniqueEffect: 20 }, { uniqueEffect: 30 }, { uniqueEffect: 35 }],
      ["synth"],
      ["synth"]
    ),
    golem: room(
      "Golem Works",
      "Boosts Garrisons, Commanders, Armouries, Smithies and Legion Barracks.",
      [{ golemEffect: 8 }, { golemEffect: 15 }, { golemEffect: 22 }, { golemEffect: 25 }],
      ["smithy"]
    ),
    alchemy: room(
      "Alchemy Lab",
      "Monsters drop rarer items. Tier III adds gold. At tier III or IV the doors can lock. Using or taking the Soul Core Infuser wakes the Guardian and can cost you the Lab. The tier IV boss drops extra Soul Cores.",
      [{ rarity: 10 }, { rarity: 25 }, { rarity: 35, gold: 50 }, { rarity: 40, gold: 60 }],
      ["armoury", "thaumaturge"],
      ["thaumaturge"]
    ),
    thaumaturge: room(
      "Thaumaturge",
      "Boosts Corruption Chambers, Treasure Vaults and the Sacrificial Chamber. Matches the adjacent Sacrificial Chamber’s tier.",
      [{ thaumEffect: 8 }, { thaumEffect: 15 }, { thaumEffect: 22 }, { thaumEffect: 25 }],
      ["alchemy", "corruption", "sacrifice", "generator"],
      ["sacrifice"]
    ),
    corruption: room(
      "Corruption Chamber",
      "Gives rare monsters a chance to gain an extra modifier. Contains a Corruption Altar.",
      [{ rareMods: 10 }, { rareMods: 25 }, { rareMods: 35 }, { rareMods: 40 }],
      ["thaumaturge", "sacrifice"],
      ["thaumaturge", "sacrifice"]
    ),
    sacrifice: room(
      "Sacrificial Chamber",
      "Adds rare chests. Use a Sacrifice Room card to raise its tier.",
      [{ rareChests: 15 }, { rareChests: 30 }, { rareChests: 45 }, { rareChests: 50 }],
      ["generator", "thaumaturge", "corruption"]
    ),
    generator: room(
      "Generator",
      "Boosts constructs. Connected Paths carry power to nearby Smithies, Golem Works, Synthflesh Labs and Transcendent Barracks.",
      [{ constructEffect: 10 }, { constructEffect: 25 }, { constructEffect: 35 }, { constructEffect: 40 }],
      ["thaumaturge", "sacrifice"],
      ["thaumaturge", "sacrifice"]
    ),
    vault: room(
      "Treasure Vault",
      "Adds monster item rarity. Nearby rooms determine the chests. Opening the central vault costs the room.",
      [{ rarity: 25 }]
    ),
    sacrificial: room("Sacrifice Room", "Removes one tile that nothing else hangs on and raises the Sacrificial Chamber by a tier."),
    architect: room("Architect's Chamber", "Defeat the Architect to unlock the console for restricted rooms."),
    access: room(
      "Royal Access Chamber",
      "Complete the ritual to open Atziri’s door at E1. Only connect this room when you can also reach E1."
    ),
    reward: room(
      "Currency Vault",
      "Kishara’s Vault contains currency chests. The more chest rarity your temple has, the better they get."
    ),
    gems: room("Lineage Gems Vault", "Vault of Reverence contains a Lineage Support Gem."),
    augments: room("Augments Vault", "Jiquani’s Vault contains a Rune Cache."),
    tablets: room("Tablets Vault", "Tablet Research Vault lets you corrupt a tablet."),
    uniques: room("Ancient Reliquary Vault", "Contains the unique item shown on the card."),
    extraction: room("Extraction Chamber", "Recover socketed augments by destroying an item."),
    ...Object.fromEntries(
      biomes.map((biome) => [
        biome,
        room("Terraforming · " + biome, "The temple counts as a " + biome + " area.")
      ])
    )
  };
  var restricted = [
    "access",
    "reward",
    "gems",
    "augments",
    "tablets",
    "uniques",
    "extraction",
    ...biomes
  ];
  var offered = Object.keys(rooms).filter(
    (id) => !restricted.includes(id) && !["legion", "transcendent", "architect", "sacrificial"].includes(id)
  );
  var medallionRooms = offered.filter((id) => id !== "path" && id !== "sacrifice");

  // temple/temple-solver/connections.mjs
  var coord = (i) => "ABCDEFGHI"[i % 9] + (1 + Math.floor(i / 9));
  var adj = Array.from(
    { length: 81 },
    (_, i) => [i - 9, i % 9 === 8 ? -1 : i + 1, i + 9, i % 9 === 0 ? -1 : i - 1].filter((x) => x >= 0 && x < 81)
  );
  var direction = (i, j) => ({ "-9": 1, 1: 2, 9: 4, "-1": 8 })[j - i];
  var pairedRoom = { thaumaturge: "corruption", corruption: "thaumaturge" };
  var anyNeighbor = /* @__PURE__ */ new Set(["path", "architect", ...restricted]);
  var canExtendFrom = (room2) => room2.id === "path" || rooms[room2.id].links.length > 0;
  var pathAnchor = (c) => c.id === "path" && !c.converted;
  var needsAnchor = (id) => id === "path" || id === "generator";
  var rebuild = ({ proven, ...path }) => ({ ...path, converted: true });
  var clearRebuilt = (path) => ({ ...path, converted: false });
  function connects(a, b, i, j) {
    if (!a || !b) return false;
    if (a.id === "generator" && b.id === "path") return !!(b.mask & direction(j, i));
    if (b.id === "generator" && a.id === "path") return !!(a.mask & direction(i, j));
    if (a.id === "garrison" && b.id === "synth") return a.t === 1;
    if (b.id === "garrison" && a.id === "synth") return b.t === 1;
    return anyNeighbor.has(a.id) || anyNeighbor.has(b.id) || rooms[a.id].links.includes(b.id) || rooms[b.id].links.includes(a.id);
  }
  var carries = (b, i, card, j) => pathAnchor(b[j]) && (card.id === "path" ? !!(card.mask & direction(i, j)) : connects(card, b[j], i, j));
  var linked = (b, i) => adj[i].filter((j) => connects(b[i], b[j], i, j));
  function reachable(b, from = 76) {
    const seen = new Set(b[from] ? [from] : []);
    for (const i of seen) for (const j of linked(b, i)) seen.add(j);
    return seen;
  }
  function unsureAnchors(before, b, i, card, active = reachable(b)) {
    if (!needsAnchor(card.id)) return [];
    const anchors = adj[i].filter((j) => active.has(j) && carries(b, i, card, j));
    const proven = (j) => j === 76 || !before[j] || b[j].proven;
    return anchors.some(proven) ? [] : anchors;
  }
  function matchExits(b, card, i, mask) {
    const before = b[i];
    if (card.mask === mask) return card;
    if (before?.id === "path" && before.mask === mask) return before;
    const { seen, proven, ...path } = card;
    const leads = (j) => !(mask & direction(i, j)) || connects(before, b[j], i, j);
    if (before?.seen && before.mask & ~mask && adj[i].every(leads)) return rebuild({ ...path, mask });
    return { ...path, mask };
  }
  function needsConnection(c) {
    return !!c && c.id !== "architect" && !restricted.includes(c.id);
  }
  function sacrificable(b) {
    const paths2 = b.map((c) => c?.id === "path" ? c : null);
    const road = reachable(paths2);
    const spare = new Set(looseTiles(paths2, road));
    return looseTiles(b, reachable(b)).filter((i) => !road.has(i) || spare.has(i));
  }
  function looseTiles(b, active) {
    const order = /* @__PURE__ */ new Map();
    const low = /* @__PURE__ */ new Map();
    const cuts = /* @__PURE__ */ new Set();
    function visit(i, parent) {
      order.set(i, order.size);
      low.set(i, order.get(i));
      let children = 0;
      for (const j of linked(b, i)) {
        if (j === parent) continue;
        if (order.has(j)) low.set(i, Math.min(low.get(i), order.get(j)));
        else {
          children++;
          visit(j, i);
          low.set(i, Math.min(low.get(i), low.get(j)));
          if (parent >= 0 && low.get(j) >= order.get(i)) cuts.add(i);
        }
      }
      if (parent < 0 && children > 1) cuts.add(i);
    }
    if (b[76]) visit(76, -1);
    return [...active].filter((i) => i !== 76 && b[i].id !== "architect" && !cuts.has(i) && !b[i].locked);
  }

  // temple/temple-solver/routes.mjs
  var routes = {
    A1: "F9 G9 H9 I9 I8 I7 I6 I5 H5 G5 F5 E5 D5 C5 C4 C3 D3 E3 F3 G3 H3 I3 I2 I1 H1 G1 F1 E1 D1 C1 B1",
    A2: "F9 G9 H9 I9 I8 I7 I6 I5 H5 G5 F5 E5 D5 C5 C4 C3 D3 E3 F3 G3 H3 I3 I2 I1 H1 G1 F1 E1 D1 C1 B1 A1",
    A3: "F9 G9 H9 I9 I8 I7 I6 I5 H5 G5 F5 E5 D5 C5 C4 C3 D3 E3 F3 G3 H3 I3 I2 I1 H1 G1 F1 E1 D1 C1 B1 A1 A2",
    A4: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 E1 D1 C1 C2 C3 D3 E3 F3 G3 G4 G5 F5 E5 D5 C5 B5 A5",
    B1: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 E1 D1 D2 D3 E3 F3 G3 G4 G5 F5 E5 D5 C5 B5 B4 B3 B2",
    B2: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 E1 D1 D2 D3 E3 F3 G3 G4 G5 F5 E5 D5 C5 C4 B4 B3",
    B3: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 E1 D1 D2 D3 E3 F3 G3 G4 G5 F5 E5 D5 D6 C6 B6 B5 B4",
    B4: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 E1 D1 C1 C2 C3 D3 E3 F3 G3 G4 G5 F5 E5 D5 C5 B5",
    C1: "F9 G9 H9 I9 I8 I7 I6 I5 H5 G5 F5 E5 D5 C5 B5 B4 B3 C3 D3 E3 F3 G3 H3 I3 I2 I1 H1 G1 F1 E1 D1",
    C2: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 E1 E2 E3 F3 G3 G4 G5 F5 E5 D5 D6 C6 B6 B5 B4 C4 C3",
    C3: "D9 C9 B9 A9 A8 A7 A6 A5 A4 A3 A2 A1 B1 C1 D1 E1 F1 G1 H1 I1 I2 I3 I4 H4 G4 G3 F3 E3 E4 E5 D5 C5 C4",
    C4: "D9 C9 B9 A9 A8 A7 A6 A5 A4 A3 A2 A1 B1 C1 D1 E1 F1 G1 H1 I1 I2 I3 H3 H4 H5 G5 F5 F4 F3 E3 D3 C3",
    D1: "F9 G9 H9 I9 I8 I7 I6 I5 H5 G5 F5 E5 D5 C5 B5 B4 B3 C3 D3 E3 F3 G3 H3 I3 I2 I1 H1 G1 F1 E1",
    D2: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 F2 F3 G3 G4 G5 F5 E5 E4 D4 C4 B4 B3 B2 C2",
    D3: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 E1 D1 C1 B1 B2 B3 B4 B5 C5 D5 E5 F5 G5 G4 G3 F3 E3",
    D4: "D9 C9 B9 A9 A8 A7 A6 A5 A4 A3 A2 A1 B1 C1 D1 E1 F1 G1 H1 I1 I2 I3 I4 I5 H5 G5 G4 G3 F3 E3 D3",
    E2: "D9 C9 B9 A9 A8 A7 A6 A5 A4 A3 A2 A1 B1 C1 C2 C3 C4 C5 D5 E5 F5 F6 G6 H6 H5 H4 G4 G3 F3 E3",
    E3: "D9 C9 B9 A9 A8 A7 A6 A5 A4 A3 A2 A1 B1 C1 D1 E1 F1 G1 H1 H2 H3 H4 H5 G5 F5 E5 D5 C5 C4 C3 D3",
    E4: "F9 G9 H9 I9 I8 I7 I6 I5 I4 I3 I2 I1 H1 G1 F1 E1 D1 C1 B1 A1 A2 A3 A4 A5 A6 B6 C6 C5 C4 C3 D3 E3"
  };
  var tileAt = (cell) => "ABCDEFGHI".indexOf(cell[0]) + 9 * (cell[1] - 1);
  var mirrored = (i) => i + 8 - 2 * (i % 9);
  var byArchitect = /* @__PURE__ */ new Map();
  for (const [cell, tiles] of Object.entries(routes)) {
    const route = tiles.split(" ").map(tileAt);
    for (const [boss, way] of [
      [tileAt(cell), route],
      [mirrored(tileAt(cell)), route.map(mirrored)]
    ])
      byArchitect.set(boss, [...byArchitect.get(boss) ?? [], way]);
  }
  var routesTo = (boss) => byArchitect.get(boss) ?? [];
  var searchBudget = 650;
  var byHeading = adj.map(
    (near, i) => Object.fromEntries(
      near.map((previous) => [
        previous,
        near.filter((j) => j !== previous).sort(
          (a, b) => adj[a].length - adj[b].length || Number(b - i === i - previous) - Number(a - i === i - previous)
        )
      ])
    )
  );
  function freeRoute(board, boss, taken, reserved, arm) {
    const tip = arm.tiles.at(-1) ?? arm.from;
    const blocked2 = new Uint8Array(81);
    for (const i of taken) if (i !== tip) for (const j of adj[i]) blocked2[j]++;
    const way = [];
    let best = [];
    let budget;
    function visit(i, previous) {
      if (blocked2[i] || board[i] || reserved.has(i) || taken.has(i)) return;
      way.push(i);
      if (adj[i].includes(boss)) {
        if (way.length > best.length) best = way.slice();
      } else if (--budget > 0) {
        for (const j of adj[previous]) blocked2[j]++;
        const choices = byHeading[i][previous];
        for (const j of choices) if (budget > 0) visit(j, i);
        for (const j of adj[previous]) blocked2[j]--;
      }
      way.pop();
    }
    for (const i of adj[tip]) {
      budget = searchBudget;
      visit(i, tip);
    }
    return best;
  }

  // temple/temple-solver/target.mjs
  var entrance = 76;
  var symbols = [
    null,
    "path",
    "garrison",
    "commander",
    "armoury",
    "smithy",
    "spymaster",
    "synth",
    "surgeon",
    "golem",
    "alchemy",
    "thaumaturge",
    "corruption",
    "sacrifice",
    "generator",
    "vault",
    "architect"
  ];
  var digits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  var prefix = "TS1";
  var parts = symbols.slice(1);
  var spots = Array.from({ length: 81 }, (_, i) => i).filter((i) => i !== entrance);
  var blank = () => Array.from({ length: 81 }, (_, i) => i === entrance ? "path" : null);
  var baseRoom = (id) => id === "legion" || id === "transcendent" ? "garrison" : id;
  var roomsIn = (cells) => spots.filter((i) => cells[i] && cells[i] !== "architect");
  function checksum(values2) {
    return values2.reduce((sum, value, n) => (sum * 31 + value * (n + 7)) % 3833, 17);
  }
  function toText(value, width2 = 1) {
    let text = "";
    for (let rest = BigInt(value); rest > 0n; rest /= 62n) text = digits[Number(rest % 62n)] + text;
    return text.padStart(width2, "0");
  }
  function encodeLayout(cells) {
    const values2 = spots.map((i) => symbols.indexOf(cells[i] ?? null));
    const total = values2.reduceRight((sum, value) => sum * 17n + BigInt(value), 0n);
    return prefix + toText(checksum(values2), 2) + toText(total);
  }
  function fromText(code) {
    if (code.length < 6 || code.length > 61) return null;
    let total = 0n;
    for (const c of code.slice(5)) total = total * 62n + BigInt(digits.indexOf(c));
    const values2 = spots.map(() => {
      const value = Number(total % 17n);
      total /= 17n;
      return value;
    });
    if (total || toText(checksum(values2), 2) !== code.slice(3, 5)) return null;
    const cells = blank();
    spots.forEach((i, n) => cells[i] = symbols[values2[n]]);
    return cells;
  }
  var invisible = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;
  function readCode(text) {
    const message = (typeof text === "string" ? text : "").slice(0, 4e3).replace(invisible, "");
    const found = [...message.matchAll(/(?:^|[^0-9A-Za-z])(TS1[0-9A-Za-z]*(?:[\s>]+[0-9A-Za-z]+){0,7})/g)];
    if (!found.length) return { error: "That isn’t a layout code. Codes start with TS1." };
    for (const [, words] of found) {
      let code = "";
      for (const word of words.split(/[\s>]+/)) {
        const cells = fromText(code += word);
        if (cells) return roomsIn(cells).length ? { cells } : { error: "That layout is empty. Add some rooms first." };
      }
    }
    return { error: "That code is incomplete or has a typo. Copy it again." };
  }
  var layoutOf = ({ custom, layout, rush, smithies }) => custom && layout && !rush && !smithies && readCode(layout).cells || null;
  var isMatch = (id, c) => !!c && baseRoom(c.id) === id && !c.converted;
  var holdsRoad = (board, cells, i) => cells[i] === "path" && board[i]?.id === "path" && adj[i].every((j) => board[j] || !needsAnchor(cells[j]));
  var fits = (board, cells, i) => isMatch(cells[i], board[i]) || holdsRoad(board, cells, i);
  function layoutStatus(board, cells) {
    const boss = board.findIndex((c) => c?.id === "architect");
    const home = cells.indexOf("architect");
    const wanted = roomsIn(cells);
    const missing = wanted.filter((i) => !board[i]);
    const blocked2 = wanted.filter((i) => board[i] && !fits(board, cells, i));
    const active = reachable(board);
    const works = (i) => active.has(i) && fits(board, cells, i);
    const done = wanted.filter(works).length;
    const landing = /* @__PURE__ */ new Set();
    if (home >= 0 && boss !== home) {
      for (let i = 0; i < 81; i++)
        if (Math.abs(i % 9 - home % 9) < 2 && Math.abs(Math.floor(i / 9) - Math.floor(home / 9)) < 2) landing.add(i);
      for (const i of adj[entrance]) landing.delete(i);
      landing.add(home);
    }
    const open = wanted.filter((i) => !landing.has(i));
    const settled = open.filter(works).length;
    const moveBoss = boss >= 0 && boss !== home && (!!cells[boss] || home >= 0 && settled >= open.length * 0.8);
    return { wanted, missing, blocked: blocked2, done, total: wanted.length, boss, home, landing, moveBoss };
  }
  function layoutSupply(board, cells) {
    const counts = {};
    for (const i of layoutStatus(board, cells).missing) counts[cells[i]] = (counts[cells[i]] ?? 0) + 1;
    return counts;
  }

  // temple/temple-solver/snake.mjs
  var snakeRooms = /* @__PURE__ */ new Set([
    "garrison",
    "legion",
    "transcendent",
    "commander",
    "armoury",
    "smithy",
    "golem",
    "spymaster",
    "alchemy",
    "thaumaturge",
    "corruption",
    "sacrifice"
  ]);
  var roadTiles = [67, 58];
  var besideRoad = new Set(roadTiles.flatMap((i) => [i, ...adj[i]]).filter((i) => i !== entrance));
  var [longestWay, mostReplaced] = [5, 3];
  var growingArms = 2;
  var reservedTiles = 3;
  var [shortestArm, longChain] = [3, 8];
  var [freshStart, shortestWay, lookAhead] = [6, 5, 14];
  var [wallBonus, reachBonus] = [0.15, 1];
  var turns = [
    { "-9": [-1, -9, 1], "-1": [9, -1, -9], 9: [1, 9, -1], 1: [-9, 1, 9] },
    { "-9": [1, -9, -1], 1: [9, 1, -9], 9: [-1, 9, 1], "-1": [-9, -1, 9] }
  ];
  var neighbor = (i, heading) => adj[i].includes(i + heading) ? i + heading : -1;
  function roadFrom(board) {
    const road = /* @__PURE__ */ new Set([entrance]);
    for (const i of road) for (const j of linked(board, i)) if (board[j].id === "path") road.add(j);
    return road;
  }
  function builtArms(board, active, road, boss) {
    const taken = /* @__PURE__ */ new Set();
    const isRoom2 = (i) => active.has(i) && snakeRooms.has(board[i].id);
    const joins2 = (i) => isRoom2(i) || board[i].converted && !road.has(i);
    const beside = (i) => adj[i].includes(boss);
    function longest(from, first) {
      const came = /* @__PURE__ */ new Map([[first, from]]);
      const length = /* @__PURE__ */ new Map([[first, 1]]);
      const rank = (i) => length.get(i) + (beside(i) ? 0.5 : 0) - (isRoom2(i) ? 0 : 1);
      let end = first;
      for (const [i, n] of length) {
        if (rank(i) > rank(end)) end = i;
        for (const j of linked(board, i))
          if (!length.has(j) && !taken.has(j) && joins2(j)) {
            came.set(j, i);
            length.set(j, n + 1);
          }
      }
      const tiles = [];
      for (let i = end; i !== from; i = came.get(i)) tiles.unshift(i);
      return throughRooms(tiles);
    }
    function throughRooms(tiles) {
      const count2 = (way) => way.filter(isRoom2).length;
      for (let k = 0; k < tiles.length; k++)
        for (let end = k + 2; end < tiles.length && end <= k + 1 + mostReplaced; end++) {
          const old = tiles.slice(k + 1, end);
          let best = old;
          const walk = (way) => {
            for (const j of linked(board, way.at(-1) ?? tiles[k])) {
              if (j === tiles[end] && count2(way) > count2(best)) best = way;
              const open = isRoom2(j) && !taken.has(j) && !tiles.includes(j) && !way.includes(j);
              if (open && way.length < longestWay) walk([...way, j]);
            }
          };
          walk([]);
          if (best !== old) return throughRooms([...tiles.slice(0, k + 1), ...best, ...tiles.slice(end)]);
        }
      return tiles;
    }
    function next(starts, least) {
      let best = null;
      for (const from of starts)
        for (const first of linked(board, from)) {
          if (!isRoom2(first) || taken.has(first)) continue;
          const tiles = longest(from, first);
          if (tiles.length >= least && tiles.length > (best?.tiles.length ?? 0)) best = { from, tiles };
        }
      best?.tiles.forEach((i) => taken.add(i));
      return best;
    }
    const arms = [];
    const paths2 = [...active].filter((i) => road.has(i) || pathAnchor(board[i]));
    const generators = [...active].filter((i) => board[i].id === "generator");
    for (const [starts, least] of [
      [[entrance], 1],
      [paths2, shortestArm],
      [generators, longChain]
    ])
      for (let arm; arm = next(starts, least); ) arms.push({ ...arm, built: arm.tiles.length });
    return arms;
  }
  function presetRoute(board, arms, taken, boss) {
    let best = null;
    for (const route of routesTo(boss)) {
      for (const arm of arms) {
        const at = route.indexOf(arm.tiles.at(-1));
        const way = route.slice(at + 1);
        const fits3 = at >= 0 && (arm.tiles[0] === route[0] || arm.built >= shortestArm);
        if (fits3 && at > (best?.at ?? -1) && !way.some((i) => taken.has(i))) best = { at, arm, way };
      }
    }
    if (best || arms.some((arm) => arm.from === entrance && arm.built >= freshStart)) return best;
    for (const way of routesTo(boss)) {
      const inTheWay2 = way.slice(0, 8).filter((i) => board[i]).length;
      if (inTheWay2 < (best?.inTheWay ?? 9) && !way.some((i) => taken.has(i)))
        best = { inTheWay: inTheWay2, arm: { from: entrance, tiles: [], built: 0 }, way };
    }
    return best;
  }
  function routeFor(board, arms, taken, boss) {
    if (!routesTo(boss).length) return null;
    const preset = presetRoute(board, arms, taken, boss);
    let best = preset;
    const cost = (way) => way.reduce((n, i, k) => n + (board[i] ? k < reservedTiles ? 7 : 3 : 0), 0);
    if (best && !board[best.way[0]]) return best;
    let score = best ? best.arm.built + best.way.length - cost(best.way) : 0;
    const starts = arms.slice();
    if (!arms.some((arm) => arm.from === entrance && arm.built >= freshStart))
      starts.push({ from: entrance, tiles: [], built: 0 });
    for (const arm of starts) {
      const way = freeRoute(board, boss, taken, besideRoad, arm);
      const worth = arm.built + way.length;
      if (way.length && worth > score) {
        best = { arm, way };
        score = worth;
      }
    }
    if (best && preset && !preset.arm.built && best.arm.built && best.arm.tiles[0] !== preset.way[0])
      best.arm.alternative = preset.way.slice(0, reservedTiles);
    return best;
  }
  function findSnake(board) {
    const boss = board.findIndex((c) => c?.id === "architect");
    const active = reachable(board);
    const road = roadFrom(board);
    const beside = (i) => adj[i].includes(boss);
    const arms = builtArms(board, active, road, boss);
    const taken = new Set(arms.flatMap(({ tiles }) => tiles));
    const complete = arms.some(({ tiles }) => tiles.some(beside));
    let reached = complete;
    let growing = 0;
    function lead(arm, way) {
      if (!way.length) return;
      arm.tiles = [...arm.tiles, ...way];
      for (const i of way) taken.add(i);
      if (beside(way.at(-1))) reached = true;
      growing++;
    }
    function walk(start2, headings, turn) {
      const tiles = [];
      const crowded = (i, from2) => adj[i].some((j) => j !== from2 && (taken.has(j) || tiles.includes(j) || active.has(j) && board[j].id === "path"));
      const unused = (i) => i >= 0 && !board[i] && !taken.has(i) && !tiles.includes(i) && !besideRoad.has(i);
      const open = (i, from2) => unused(i) && !(reached && beside(i)) && !crowded(i, from2);
      let [from, ways, done] = [start2, headings, false];
      while (!done && tiles.length < lookAhead) {
        const heading = ways.find((d) => open(neighbor(from, d), from));
        if (heading === void 0) break;
        from += heading;
        tiles.push(from);
        ways = turns[turn][heading];
        done = beside(from);
      }
      const walls = tiles.reduce((n, i) => n + 4 - adj[i].length, 0);
      return { from: start2, tiles, score: tiles.length + wallBonus * walls + (done ? reachBonus : 0) };
    }
    const longer = (ways) => ways.reduce((a, b) => b.score > a.score + 0.01 ? b : a);
    function extend2(arm) {
      const tip = arm.tiles.at(-1);
      const heading = tip - (arm.tiles.at(-2) ?? arm.from);
      lead(arm, longer([0, 1].map((turn) => walk(tip, turns[turn][heading], turn))).tiles);
    }
    function begin(starts) {
      const ways = [...starts].flatMap(
        (from) => adj[from].flatMap((i) => roadTiles.includes(i) ? [] : [0, 1].map((turn) => walk(from, [i - from], turn)))
      );
      const best = ways.length && longer(ways);
      if (!best || best.tiles.length < shortestWay) return false;
      const arm = { from: best.from, tiles: [], built: 0 };
      arms.push(arm);
      lead(arm, best.tiles);
      return true;
    }
    const main = complete ? null : routeFor(board, arms, taken, boss);
    if (main) {
      if (!arms.includes(main.arm)) arms.unshift(main.arm);
      lead(main.arm, main.way);
      reached = true;
    }
    for (const arm of arms) if (arm !== main?.arm && growing < growingArms && !beside(arm.tiles.at(-1))) extend2(arm);
    for (const starts of [[entrance], road]) while (growing < growingArms && begin(starts)) ;
    const stray = boss >= 0 && !reached && !routesTo(boss).length;
    return { arms, boss, complete, stray };
  }
  var builtTiles = ({ tiles, built }) => tiles.slice(0, built);
  var wayAhead = ({ tiles, built, alternative = [] }) => [
    ...tiles.slice(built, built + reservedTiles),
    ...alternative
  ];
  function cellsOf(board, { arms, boss }) {
    const cells = Array(81).fill(null);
    for (const i of arms.flatMap(builtTiles)) cells[i] = baseRoom(board[i].id);
    if (boss >= 0) cells[boss] = "architect";
    return cells;
  }

  // temple/temple-solver/engine.mjs
  var start = () => Array.from({ length: 81 }, (_, i) => i === 76 ? tile("path") : null);
  var tile = (id, t = 1, mask = 15) => ({ id, t, mask });
  var paths = [5, 10, 3, 6, 12, 9, 7, 14, 13, 11, 15];
  function disconnected(board, active = reachable(board)) {
    return board.flatMap((c, i) => !active.has(i) && needsConnection(c) ? [i] : []);
  }
  function exposedRewards(board, active = reachable(board)) {
    return [...active].filter((i) => restricted.includes(board[i].id) && !board[i].locked);
  }
  var atziriDoor = 4;
  function royalAtRisk(board, active = reachable(board)) {
    return !active.has(atziriDoor) && active.has(board.findIndex((c) => c?.id === "access"));
  }
  var atlasRules = ({ atlasReady, progress, prerogative, smithies, rush, snake, custom } = {}) => ({
    ...snake && !smithies && !rush && !custom ? { snake: true } : {},
    ...smithies && !rush ? { smithies: true } : {},
    fullAtlas: !!atlasReady,
    cap: atlasReady || progress ? 4 : 3,
    retention: atlasReady || prerogative ? 0.15 : 0
  });
  var devices = {
    vault: "central vault",
    alchemy: "Soul Core Infuser",
    thaumaturge: "Gem Corrupter",
    corruption: "Corruption Altar",
    sacrifice: "Morphology Mechanism"
  };
  function device(c) {
    if (c && (c.id === "vault" || c.t >= 3)) return devices[c.id];
  }
  function vulnerableSpies(board, active, cap) {
    const spies = [];
    for (const i of active) if (board[i].id === "spymaster") spies.push(i);
    if (spies.length < 2) return [];
    return spies.filter((i) => {
      if (board[i].locked || !spies.some((j) => i !== j && board[j].t < cap)) return false;
      if (linked(board, i).length === 1) return true;
      const without2 = board.slice();
      without2[i] = null;
      return reachable(without2).size === active.size - 1;
    });
  }
  function resolveLosses(board, losses) {
    const survivors = [...reachable(board)].filter((i) => !losses.includes(i));
    for (const i of losses) {
      const room2 = board[i];
      board[i] = null;
      const connected = reachable(board);
      if (survivors.some((j) => !connected.has(j))) board[i] = room2;
    }
    for (const i of losses) {
      if (!board[i]) continue;
      const mask = linked(board, i).reduce((mask2, j) => mask2 | direction(i, j), 0);
      board[i] = { ...tile("path", 1, mask), converted: true };
    }
  }
  function afterRun(board, { architectDefeated = false, used = [], cap = 3, retention = 0, edits = {} } = {}, active = reachable(board)) {
    const spies = vulnerableSpies(board, active, cap);
    const avoid = [];
    const losses = [];
    const next = board.map((c, i) => {
      if (Object.hasOwn(edits, i)) return edits[i];
      if (!c) return null;
      if (c.id === "architect" && architectDefeated) return null;
      const reward = active.has(i) && restricted.includes(c.id);
      const trigger = active.has(i) && device(c);
      if (trigger) avoid.push(i);
      const spy = spies.length === 1 && spies[0] === i;
      if (!c.locked && (reward || spy || trigger && used.includes(i))) losses.push(i);
      return c.locked ? { ...c, locked: false } : c;
    });
    if (losses.length) resolveLosses(next, losses);
    const changes = board.flatMap((c, i) => c?.id !== next[i]?.id ? [i] : []);
    const result = changes.length || Object.keys(edits).length ? adjustTiers(board, next, cap, edits) : next;
    return { board: result, changes, avoid, spies, retention };
  }
  var lossRate = 1 / 8;
  var defaultFarm = { history: [] };
  var fullSize = 50;
  var smallTemple = 20;
  var recentRuns = 6;
  var roomCount = (n) => Number.isInteger(n) && n >= 0 && n <= 80;
  function validFarm(farm) {
    return Array.isArray(farm?.history) && farm.history.length <= recentRuns && farm.history.every((s) => roomCount(s?.before) && roomCount(s.sent) && roomCount(s.kept));
  }
  var utility = /* @__PURE__ */ new Set(["path", "architect", ...restricted, "sacrificial"]);
  function pace({ history }) {
    const n = history.length;
    const sum = (f) => history.reduce((total, s) => total + f(s), 0);
    const gain = sum((s) => s.sent - s.before) / Math.max(n, 1);
    const lost = sum((s) => Math.max(0, s.sent - s.kept));
    const lossRate2 = lost / Math.max(
      1,
      sum((s) => s.sent)
    );
    return { n, gain, lossRate: lossRate2, lost: lost / Math.max(1, n) };
  }
  function forecast(board, active = reachable(board)) {
    let count2 = 0;
    let capacity = board.length;
    for (let i = 0; i < board.length; i++) {
      if (!board[i]) continue;
      if (utility.has(board[i].id)) capacity--;
      else if (active.has(i)) count2++;
    }
    return { count: count2, rebuild: Math.max(0, fullSize - capacity) };
  }
  function pathBudget(board, farm, count2) {
    const paths2 = board.filter((c, i) => i !== 76 && c?.id === "path").length;
    const spare = board.length - 1 - Number(board.some((c) => c?.id === "architect")) - fullSize;
    const recent = farm.history.slice(-3);
    const stalled = recent.length === 3 && recent.every((r) => r.kept <= r.before);
    const crowded = paths2 >= 8 && (paths2 >= spare * 0.75 || paths2 > count2 && (stalled || paths2 >= spare / 2 && paths2 >= count2 * 2));
    return { paths: paths2, crowded };
  }
  function layoutFor(state) {
    const { board, farm } = state;
    const custom = layoutOf(state);
    if (custom) return { cells: custom, moveBoss: layoutStatus(board, custom).moveBoss, keepHome: true };
    const rules = atlasRules(state);
    if (!rules.snake) return null;
    const snake = findSnake(board);
    return { ...snake, cells: cellsOf(board, snake), moveBoss: snake.stray && !valuableFarm(board, farm, rules) };
  }
  function farmingReserve(board, state) {
    if (state.smithies) return forgeSupply;
    return state.custom ? layoutSupply(board, layoutOf(state) ?? []) : {};
  }
  function hasPathOpening(board, active) {
    for (const i of active) if (pathAnchor(board[i]) && adj[i].some((j) => !board[j])) return true;
    return false;
  }
  function priorities(board, active, farm, rules) {
    const { count: count2 } = forecast(board, active);
    const { lost, n, gain, lossRate: lossRate2 } = pace(farm);
    const maintenance = count2 >= fullSize;
    const estimatedLoss = Math.min(active.size, count2 * 1.35) / 8;
    const need = Math.ceil(n >= 3 ? lost : Math.max(lost, estimatedLoss));
    const buffers = count2 < smallTemple && n < 3 ? 0 : Math.max(1, need);
    const net = n >= 3 ? gain * (1 - lossRate2) - count2 * lossRate2 : 1;
    const time = Math.min(5, 2 / Math.max(0.5, net));
    const { paths: paths2, crowded } = pathBudget(board, farm, count2);
    const expandPaths = !crowded && paths2 < Math.max(3, count2 + 1);
    const seekConsole = !(rules.smithies && rules.fullAtlas) && !board.some((c) => c?.id === "access") && !valuableFarm(board, farm, rules);
    return {
      buffers,
      smithies: rules.smithies,
      time,
      maintenance,
      expandPaths,
      keepOpen: expandPaths && !maintenance && !rules.smithies && !rules.snake && hasPathOpening(board, active),
      seekConsole,
      pathLimit: count2 + Math.max(3, Math.ceil(count2 / 3))
    };
  }
  function exposure(board, active, policy) {
    if (!policy.buffers) return 0;
    let buffers = 0, exposed = 0;
    for (const i of active) {
      const c = board[i];
      if (i === 76 || c.locked || restricted.includes(c.id) || c.id === "architect" || linked(board, i).length !== 1)
        continue;
      const core = policy.smithies && forgeRooms.has(c.id);
      const worth = core ? 30 : lootValue(rooms[c.id].tiers[c.t - 1]);
      if (c.id === "path") buffers++;
      else if (c.t === 1 && worth < 8) buffers += 0.5;
      else exposed += Math.min(worth, 30);
    }
    return Math.max(0, policy.buffers - buffers) * (policy.maintenance ? 12 : 9) + exposed * (policy.maintenance ? 0.35 : 0.15);
  }
  function forgeExpansionCost(board, active) {
    let access = 0;
    const exits = /* @__PURE__ */ new Set();
    for (const i of active) {
      if (!pathAnchor(board[i])) continue;
      for (const j of adj[i]) {
        if (board[j] || exits.has(j)) continue;
        exits.add(j);
        access += Math.min(2, adj[j].filter((k) => !board[k]).length);
        if (access >= 5) return 0;
      }
    }
    return [82, 40, 27, 15, 7][access];
  }
  function effort(board, active, farm, policy) {
    const { count: count2, rebuild: rebuild2 } = forecast(board, active);
    const roomCost2 = policy.smithies ? forgeExpansionCost(board, active) : policy.time * Math.max(0, fullSize - count2) + rebuild2 * 14;
    return roomCost2 + exposure(board, active, policy);
  }
  var weights = {
    packs: 1.4,
    rare: 1.15,
    magic: 0.28,
    rareEffect: 0.6,
    rarity: 0.85,
    rareMods: 0.85,
    normalEffect: 0.24,
    magicEffect: 0.35,
    uniqueEffect: 0.12,
    humanoidEffect: 0.28,
    constructEffect: 0.22,
    chestRarity: 0.32,
    rareChests: 0.3,
    gold: 0.03,
    experience: 0
  };
  var groups = {
    golemEffect: ["garrison", "commander", "armoury", "smithy", "legion"],
    spyEffect: ["generator", "synth", "surgeon", "transcendent", "alchemy"],
    thaumEffect: ["corruption", "vault", "sacrifice"]
  };
  var inFull = (n) => n;
  var roundedDown = (n) => Math.floor(n + 1e-9);
  function totals(b, active = reachable(b), rules = {}, shown = inFull) {
    const ranks = {};
    const kinds2 = /* @__PURE__ */ new Set();
    for (const i of active) {
      const { id, t } = b[i];
      if (id === "path") kinds2.add(id);
      if (utility.has(id)) continue;
      kinds2.add(id + t);
      (ranks[id] ??= []).push(i);
    }
    const base = 100 + (rules.fullAtlas ? 10 + kinds2.size : 0);
    const artery = (i) => rules.fullAtlas && adj[i].length === 4 && adj[i].every((j) => active.has(j)) && linked(b, i).length === 4 ? 15 : 0;
    const stats = [];
    for (const [id, tiles] of Object.entries(ranks)) {
      const extra = new Map(tiles.map((i) => [i, artery(i)]));
      tiles.sort((i, j) => b[j].t - b[i].t || extra.get(j) - extra.get(i)).forEach((i, n) => {
        const share = 0.5 ** Math.max(0, n - 2);
        for (const [key, value] of Object.entries(rooms[id].tiers[b[i].t - 1] ?? {}))
          stats.push({ id, key, amount: value * share, extra: extra.get(i) });
      });
    }
    const result = {};
    const boost = {};
    const add = (key, value) => result[key] = (result[key] ?? 0) + value;
    for (const { key, amount: amount2 } of stats) {
      if (!groups[key]) continue;
      add(key, shown(amount2));
      for (const id of groups[key]) boost[id] = (boost[id] ?? 0) + shown(amount2);
    }
    for (const { id, key, amount: amount2, extra } of stats)
      if (!groups[key]) add(key, shown(amount2 * (base + (boost[id] ?? 0) + extra) / 100));
    return result;
  }
  var displayedTotals = (board, active, rules) => totals(board, active, rules, roundedDown);
  function lootValue(mods) {
    const {
      packs = 0,
      rare = 0,
      rareMods = 0,
      rareEffect = 0,
      rarity = 0,
      rareChests = 0,
      chestRarity: chestRarity2 = 0
    } = mods;
    const monsters = packs * (rare + rarity) + rare * (rareMods + rareEffect / 2);
    const chests = rareChests * chestRarity2;
    return Object.entries(mods).reduce((s, [k, v]) => s + v * (weights[k] ?? 0), 0) + monsters / 250 + chests / 400;
  }
  var forgeRooms = /* @__PURE__ */ new Set(["smithy", "golem", "generator", "armoury"]);
  var forgeSupply = { smithy: Infinity, golem: Infinity, generator: Infinity };
  var forgeValue = [0, 32, 62, 155, 215];
  function smithyValue(board, active, mods) {
    let value = lootValue(mods) * 0.16 + (mods.chestRarity || 0) * 0.2;
    for (const i of active) {
      const { id, t } = board[i];
      if (id === "smithy") {
        value += forgeValue[t];
        if (adj[i].some((j) => board[j]?.id === "path")) value += 6;
      }
      if (id === "armoury" && has(board, i, "smithy")) value += 4 * t;
      if (id === "golem") {
        if (has(board, i, "smithy")) value += 5 * t;
        else if (adj[i].some((j) => !board[j] && has(board, j, "path"))) value += 6;
      }
    }
    return value;
  }
  function farmValue(board, active, rules) {
    const mods = totals(board, active, rules);
    if (rules.smithies) return smithyValue(board, active, mods);
    const [infuser, extraDrops] = rules.snake ? [57, 23] : [5, 13];
    let score = lootValue(mods);
    for (const i of active) {
      const c = board[i];
      if (c.id === "smithy" && c.t >= 3) score += infuser + (c.t === 4 ? extraDrops : 0);
      if (c.id === "alchemy" && c.t >= 3 && linked(board, i).length > 1) score -= 12;
    }
    return score;
  }
  function rewardWorth(c) {
    if (c?.id === "reward") return 32;
    if (c?.id === "gems") return 20;
    return c?.wanted && c.id !== "access" ? 16 : 0;
  }
  function rewardValue(board, active = reachable(board)) {
    let score = 0;
    for (const i of active) score += rewardWorth(board[i]);
    return score;
  }
  var earlyVault = 48;
  var chestRarity = (board, rules, active = reachable(board)) => displayedTotals(board, active, rules).chestRarity ?? 0;
  function rewardGain(board, active, rules, limit) {
    const vaults = [...active].filter((i) => board[i].id === "reward" && !board[i].wanted).length;
    const early2 = vaults > 0 && chestRarity(board, rules, active) < limit;
    return rewardValue(board, active) - (early2 ? earlyVault * vaults : 0);
  }
  function valuableFarm(board, farm = defaultFarm, rules = {}) {
    const vulnerable = reachable(board);
    for (const i of vulnerable) if (board[i].locked) vulnerable.delete(i);
    if (rules.smithies && [...vulnerable].some((i) => board[i].id === "smithy" && board[i].t >= 3)) return true;
    const { n, lossRate: lossRate2 } = pace(farm);
    const risk = n >= 3 ? Math.max(0.15, Math.min(0.4, 2 * lossRate2)) : 0.2;
    return farmValue(board, vulnerable, rules) * risk >= rewardWorth({ id: "reward" });
  }
  function lastingValue(board, active, rules) {
    const current = farmValue(board, active, rules);
    const loot = rewardValue(board, active);
    let spyCount = 0;
    let expires = false;
    for (const i of active) {
      if (board[i].id === "spymaster") spyCount++;
      if (restricted.includes(board[i].id) && !board[i].locked) expires = true;
    }
    if (!expires && spyCount < 2) return current + loot;
    const projected = afterRun(board, rules, active);
    const retained = farmValue(projected.board, reachable(projected.board), rules);
    let cost = 0;
    for (const i of projected.spies) {
      const kept = new Set(active);
      kept.delete(i);
      const risk = projected.spies.length > 1 ? current - farmValue(board, kept, rules) : 0;
      cost += (risk + board[i].t * 3) / projected.spies.length;
    }
    return loot + (current + 3 * retained) / 4 - cost;
  }
  var has = (b, i, id) => adj[i].some((j) => b[j]?.id === id);
  function commanderInChain(b, i) {
    const seen = /* @__PURE__ */ new Set([i]);
    for (const p of seen) {
      if (b[p].id === "commander") return true;
      if (b[p].id === "path") continue;
      for (const j of linked(b, p)) seen.add(j);
    }
    return false;
  }
  var conversions = { garrison: ["spymaster", "synth"], spymaster: ["garrison"], synth: ["garrison", "legion"] };
  var upgradeSlots = { alchemy: 2 };
  function gainsNothing(board, from, id) {
    const source = board[from].id;
    if (source === "path" || rooms[id].upgrades.includes(source) || conversions[id]?.includes(source)) return false;
    if (!rooms[source].upgrades.includes(id)) return true;
    return linked(board, from).filter((j) => board[j].id === id).length >= (upgradeSlots[source] ?? 1);
  }
  function canConvert(b, i, near) {
    const besidePath = near.some((j) => b[j].id === "path");
    return adj[i].every((j) => {
      if (b[j]?.id === "garrison") return b[j].t === minimum("garrison");
      return b[j]?.id !== "legion" || besidePath || !has(b, j, "spymaster");
    });
  }
  var crowds = (b, i, id, partner) => !!partner && (adj[i].filter((j) => b[j]?.id === partner).length > 1 || adj[i].some((j) => b[j]?.id === partner && has(b, j, id)));
  function eligible(b, i, card, near, active) {
    const { id, mask } = card;
    if (b[i] || !offered.includes(id)) return false;
    if (id === "sacrifice" && b.some((c) => c?.id === "sacrifice")) return false;
    if (needsAnchor(id)) return i === 76 && id === "path" && !!(mask & 4) || near.some((j) => carries(b, i, card, j));
    if (id === "spymaster" && adj[i].some((j) => b[j]?.id === "garrison" && (has(b, j, "commander") || commanderInChain(b, j))))
      return false;
    if (id === "garrison" && has(b, i, "spymaster") && (has(b, i, "synth") || has(b, i, "commander")))
      return false;
    if (id === "synth" && !canConvert(b, i, near)) return false;
    if (crowds(b, i, id, pairedRoom[id])) return false;
    const supported = near.some((j) => {
      const source = b[j];
      return canExtendFrom(source) && connects(card, source, i, j) && !gainsNothing(b, j, id);
    });
    if (!supported) return false;
    const converted = barracksConversion(b, i, card);
    if (!converted) return true;
    const connected = reachable(converted);
    if (!connected.has(i)) return false;
    for (const j of active ?? reachable(b)) if (!connected.has(j)) return false;
    return true;
  }
  var besideForges = { alchemy: "armoury", armoury: "alchemy" };
  var isWanted = (b, i, card, near, active, rules) => eligible(b, i, card, near, active) && !(rules.smithies && crowds(b, i, card.id, besideForges[card.id]));
  function power(b) {
    const counts = {};
    b.forEach((c, i) => {
      if (c?.id !== "generator") return;
      const dist = /* @__PURE__ */ new Map([[i, 0]]);
      for (const [p, d] of dist) {
        if (d >= Math.min(5, c.t + 2)) continue;
        for (const j of linked(b, p)) {
          if (dist.has(j)) continue;
          if (b[j].id === "path") dist.set(j, d + 1);
          else if (["smithy", "golem", "synth", "transcendent"].includes(b[j].id)) {
            counts[j] = (counts[j] || 0) + 1;
            dist.set(j, 99);
          }
        }
      }
    });
    return counts;
  }
  function upgraded(b, i, counts) {
    const { id } = b[i];
    const around2 = adj[i].map((j) => b[j]).filter(Boolean);
    const matches = around2.filter((c) => rooms[id].upgrades.includes(c.id));
    const different = new Set(matches.map((c) => c.id)).size;
    switch (id) {
      case "commander":
        return Math.min(3, Math.max(1, matches.length));
      case "legion":
        return 2 + Number(has(b, i, "armoury"));
      case "transcendent":
        return 2 + Number(!!counts[i]);
      case "alchemy":
        return 1 + Math.min(2, matches.length);
      case "thaumaturge":
      case "surgeon":
        return Math.max(1, ...matches.map((c) => c.t));
      case "spymaster":
      case "sacrifice":
        return 1;
      case "golem":
        return 1 + Math.min(2, counts[i] || 0);
      case "smithy":
      case "synth":
        return 1 + Number(matches.some((c) => c.id !== "generator")) + Number(!!counts[i]);
      default:
        return 1 + different;
    }
  }
  var minimum = (id) => id === "legion" || id === "transcendent" ? 2 : 1;
  function withInferredUpgrade(c) {
    if (c?.t !== 4 || c.upgraded !== void 0) return c;
    if (["surgeon", "thaumaturge", "spymaster", "sacrifice"].includes(c.id)) return c;
    return { ...c, upgraded: true };
  }
  function recordedRoom(c) {
    if (c?.upgraded !== void 0 && c.t === minimum(c.id)) {
      const { upgraded: upgraded2, ...base } = c;
      return base;
    }
    return withInferredUpgrade(c);
  }
  var raisedElsewhere = ["spymaster", "sacrifice"];
  function markSpentUpgrades(board) {
    const counts = power(board);
    return board.map((c, i) => {
      if (!c || c.upgraded !== void 0 || raisedElsewhere.includes(c.id)) return c;
      return c.t > Math.max(minimum(c.id), upgraded(board, i, counts)) ? { ...c, upgraded: true } : c;
    });
  }
  function supportedTier(board, i, counts, cap) {
    const c = withInferredUpgrade(board[i]);
    return Math.min(cap, rooms[c.id].max, upgraded(board, i, counts) + Number(!!c.upgraded));
  }
  var naturalTier = (board, i, cap = 3) => Math.max(minimum(board[i].id), supportedTier(board, i, power(board), cap));
  function adjustTiers(before, layout, cap = 3, edits = {}) {
    const next = layout.map((c, i) => {
      const old = before[i];
      if (c?.id !== "path" || !old || i === 76 || c.converted !== void 0) return recordedRoom(c);
      if (old.id !== "path") return { ...c, converted: true };
      return old.converted ? { ...c, converted: true } : c;
    });
    function adjust(i, oldPower, newPower) {
      const c = next[i];
      const old = before[i];
      if (old?.id !== c.id || old.t !== c.t || Object.hasOwn(edits, i)) return;
      const limit = Math.max(cap, old.t);
      const was = supportedTier(before, i, oldPower, limit);
      const now = supportedTier(next, i, newPower, limit);
      if (was === now) return;
      const extra = Math.max(0, old.t - was);
      const t = now < was ? Math.min(old.t, now + extra) : Math.max(old.t, now);
      if (t !== old.t) next[i] = { ...c, t };
    }
    next.forEach((c, i) => {
      if (c?.id === "generator") adjust(i, {}, {});
    });
    const previous = power(before);
    const current = power(next);
    next.forEach((c, i) => {
      if (c && rooms[c.id].max > 1 && c.id !== "generator" && c.id !== "surgeon") adjust(i, previous, current);
    });
    next.forEach((c, i) => {
      if (c?.id === "surgeon") adjust(i, previous, current);
    });
    return next;
  }
  function withCard(board, i, card) {
    const b = board.slice();
    b[i] = card;
    return b;
  }
  function barracksConversion(board, i, card) {
    if (card.id === "garrison") {
      const id2 = has(board, i, "spymaster") ? "legion" : has(board, i, "synth") ? "transcendent" : null;
      return id2 ? withCard(board, i, { ...card, id: id2, t: 2 }) : null;
    }
    if (card.id !== "synth" && card.id !== "spymaster") return null;
    const id = card.id === "synth" ? "transcendent" : "legion";
    let next = null;
    for (const j of adj[i]) {
      const room2 = board[j];
      if (room2?.id !== "garrison" && !(card.id === "synth" && room2?.id === "legion")) continue;
      next ??= withCard(board, i, card);
      next[j] = { ...room2, id, t: 2 };
    }
    return next;
  }
  function place(board, i, card, cap = 3) {
    const b = barracksConversion(board, i, card) ?? withCard(board, i, card);
    const local = [i, ...adj[i]].filter((j) => b[j]);
    function raise(j, counts) {
      const c = b[j];
      const t = supportedTier(b, j, counts, cap);
      if (t <= c.t) return;
      b[j] = { ...c, t };
      if (c.id === "synth") {
        for (const k of adj[j]) if (b[k]?.id === "surgeon") raise(k, counts);
      }
    }
    for (const j of local) {
      raise(j, {});
      if (j === i || b[j].id === board[j].id) continue;
      for (const k of adj[j]) {
        if (b[k] && rooms[b[k].id].upgrades.includes(b[j].id)) raise(k, {});
      }
    }
    if (b.some((c) => c?.id === "generator")) {
      const counts = power(b);
      b.forEach((c, j) => {
        if (c) raise(j, counts);
      });
    }
    return b;
  }
  function options(b, active) {
    const result = /* @__PURE__ */ new Map();
    if (!b[76]) result.set(76, []);
    for (const p of active)
      for (const i of adj[p])
        if (!b[i] && !result.has(i))
          result.set(
            i,
            adj[i].filter((j) => active.has(j))
          );
    return result;
  }
  function playMoves(state, cards, moves2) {
    const { cap } = atlasRules(state);
    let board = markSpentUpgrades(state.board);
    for (const { index, i } of moves2) {
      const { id, t, mask } = cards[index];
      const active = reachable(board);
      const near = options(board, active).get(i);
      if (!near || !eligible(board, i, cards[index], near, active)) return null;
      board = place(board, i, tile(id, t, mask), cap);
    }
    return board;
  }
  function growthTiles(board, active) {
    const open = /* @__PURE__ */ new Set();
    for (const [i, near] of options(board, active)) {
      if (possibleDraws.some((c) => eligible(board, i, c, near, active))) open.add(i);
    }
    return open;
  }
  function blocksGrowth(board, open) {
    if (!open.size) return false;
    for (const i of open) if (!board[i]) return false;
    return !growthTiles(board, reachable(board)).size;
  }
  function canKeepGrowing({ b, active, policy, rules }) {
    if (!policy) return true;
    for (const [i, near] of options(b, active)) {
      if (possibleDraws.some((c) => eligible(b, i, c, near, active))) return true;
    }
    const projected = afterRun(b, rules, active);
    return projected.changes.length && growthTiles(projected.board, reachable(projected.board)).size > 0;
  }
  function moves(state, cards, limit, farm) {
    const route = !farm;
    const { b, active, policy, rules } = state;
    const boss = policy?.seekConsole ? b.findIndex((c) => c?.id === "architect") : -1;
    const royal = b.findIndex((c) => c?.id === "access");
    const frontier = options(b, active);
    const seen = /* @__PURE__ */ new Set();
    const candidates = [];
    for (const index of state.remaining) {
      const card = cards[index], key = card.id + card.mask + card.t;
      if (seen.has(key)) continue;
      seen.add(key);
      const choices = [];
      for (const [i, near] of frontier) {
        if (!isWanted(b, i, card, near, active, rules)) continue;
        const degree = near.filter((j) => connects(card, b[j], i, j)).length;
        const onward = adj[i].filter((j) => !b[j]).length;
        const end = near.some((j) => connects(card, b[j], i, j) && linked(b, j).length + Number(j === 76) <= 1);
        const join = adj[i].some(
          (j) => !active.has(j) && needsConnection(b[j]) && connects(card, b[j], i, j)
        );
        const loot = adj[i].reduce((sum, j) => sum + (active.has(j) ? 0 : rewardWorth(b[j])), 0);
        const unlocksConsole = !active.has(boss) && adj[i].includes(boss);
        const bridge2 = unlocksConsole || join || loot > 0 || !active.has(royal) && adj[i].includes(royal);
        const upgrades = near.filter(
          (j) => rooms[b[j].id].upgrades.includes(card.id) || rooms[card.id].upgrades.includes(b[j].id)
        ).length;
        const fit = rules.smithies && forgeRooms.has(card.id) ? near.reduce((bonus, j) => {
          if (b[j].id === "smithy" && card.id === "golem") return bonus + 25;
          if (card.id === "smithy" && b[j].id === "golem") return bonus + 25;
          if (card.id === "smithy" && b[j].id === "path") return bonus + 6;
          return bonus;
        }, 0) : 0;
        const rank = fit + loot + upgrades * 4 + Number(end) * 3 + Number(bridge2) * 10 + onward - (degree - 1) * 2;
        const tail = state.moves.at(-1)?.i;
        const continues = tail !== void 0 && near.includes(tail) && connects(card, b[tail], i, tail);
        const bends = route ? (continues ? 22 : 0) + (end ? 12 : 0) - Math.max(0, degree - 1) * 48 : 0;
        choices.push({ i, rank: rank + bends, degree, end, onward, join, bridge: bridge2, bends, upgrades });
      }
      choices.sort((a, b2) => b2.rank - a.rank);
      for (const { i, degree, end, onward, join, bridge: bridge2, bends, upgrades } of choices.slice(0, limit)) {
        const next = place(b, i, card, rules.cap);
        if (sealsLab(b, next, i)) continue;
        const access = reachable(next);
        if ((route || state.remaining.length === 1) && royalAtRisk(next, access)) continue;
        if (!access.has(i) || access.size <= active.size || [...active].some((j) => !access.has(j))) continue;
        const score = lastingValue(next, access, rules);
        const path = card.id === "path";
        const sidePath = path && degree === 1 && !end && policy?.buffers && policy.expandPaths && !bridge2 && active.size + 1 <= policy.pathLimit;
        const growth = rules.smithies && (path || forgeRooms.has(card.id)) ? onward ? 2 : 0 : sidePath ? 0 : (end ? policy?.maintenance ? 1 : 3 : -5) + (onward ? 1 : -3) - Math.max(0, degree - 1) * 15;
        const penalty = sidePath ? 6 : path && policy && (!policy.expandPaths || active.size >= policy.pathLimit) && !bridge2 ? 18 : path ? end && onward && degree <= 1 ? 7 : 12 : 2;
        const stored = state.stored + Number(!!card.source);
        const repair = join || degree === 1 && end && upgrades > 0;
        const reserve = card.source ? (7 + policy.time + (repair ? 0 : policy.buffers ? 7 : 0)) * stored : 0;
        const remainingCost = farm ? effort(next, access, farm, policy) : 0;
        const blocksPath = policy?.keepOpen && !hasPathOpening(next, access);
        const opensAtziri = access.has(royal) && access.has(atziriDoor) && !(active.has(royal) && active.has(atziriDoor));
        const unlock = !active.has(boss) && access.has(boss);
        const incidental = rules.smithies && !forgeRooms.has(card.id) && !bridge2 && !(policy?.buffers && !card.source && !end);
        const filler = !unlock && !path && !join && (score <= state.modifiers || incidental) && !opensAtziri;
        const extra = state.extra - (filler ? 10 : 0) + growth + bends - penalty + (unlock ? 14 : 0) + (join || opensAtziri ? 5 : 0) - reserve - (card.id === "spymaster" && b.some((c) => c?.id === "spymaster") ? 3 : 0);
        candidates.push({
          b: next,
          active: access,
          remaining: state.remaining.filter((n) => n !== index),
          moves: [...state.moves, { index, i }],
          extra,
          policy,
          rules,
          stored,
          remainingCost,
          modifiers: score,
          score: score + extra - remainingCost - (blocksPath ? 24 : 0)
        });
      }
    }
    return candidates;
  }
  function keyOf(s) {
    return s.moves.map((m) => m.index + "@" + m.i).sort().join();
  }
  function closesLoop(board, i) {
    const neighbors = linked(board, i);
    if (neighbors.length < 2) return false;
    const without2 = board.slice();
    without2[i] = null;
    const seen = /* @__PURE__ */ new Set();
    for (const neighbor2 of neighbors) {
      if (seen.has(neighbor2)) return true;
      for (const j of reachable(without2, neighbor2)) seen.add(j);
    }
    return false;
  }
  function growthMove(state, cards, candidates) {
    for (const next of candidates) {
      const { index, i } = next.moves[0];
      const card = cards[index];
      if (card.source) continue;
      if (next.modifiers < state.modifiers || next.remainingCost > state.remainingCost) continue;
      if (closesLoop(next.b, i) || !canKeepGrowing(next)) continue;
      if (next.active.size > state.active.size + 1 && [...next.active].some((j) => !state.active.has(j) && needsConnection(state.b[j])))
        return { ...next, extension: "reconnect" };
      if (state.rules.smithies && !forgeRooms.has(card.id) && card.id !== "path") continue;
      if (next.modifiers > state.modifiers) return { ...next, extension: "bonus" };
      if (card.id === "path" && state.policy.expandPaths && adj[i].some((j) => !next.b[j] && adj[j].every((k) => !state.b[k])))
        return { ...next, extension: "space" };
    }
  }
  function searchStart(board, cards, farm, rules) {
    const active = reachable(board);
    const modifiers = lastingValue(board, active, rules);
    const policy = farm ? priorities(board, active, farm, rules) : null;
    const remainingCost = farm ? effort(board, active, farm, policy) : 0;
    return {
      b: board,
      active,
      remaining: cards.flatMap((card, i) => offered.includes(card.id) ? [i] : []),
      moves: [],
      extra: 0,
      policy,
      rules,
      stored: 0,
      remainingCost,
      modifiers,
      score: modifiers - remainingCost
    };
  }
  function diverseHands(choices, width2) {
    const hands = /* @__PURE__ */ new Set();
    const leaders = [];
    const rest = [];
    for (const choice of choices) {
      const hand = choice.remaining.join();
      if (hands.has(hand) || leaders.length >= width2 / 2) rest.push(choice);
      else {
        hands.add(hand);
        leaders.push(choice);
      }
    }
    return leaders.concat(rest.slice(0, width2 - leaders.length));
  }
  function search(board, cards, width2, depth, farm, rules) {
    const route = !farm;
    let best = searchStart(board, cards, farm, rules);
    const diversify = farm && (rules.smithies || best.policy.keepOpen);
    let beam = [best];
    for (let d = 0; d < depth; d++) {
      const next = beam.flatMap((s) => moves(s, cards, route ? 3 : 7, farm)).sort((a, b) => b.score - a.score);
      if (!next.length) break;
      const seen = /* @__PURE__ */ new Set();
      beam = [];
      for (const s of next) {
        const k = keyOf(s);
        if (seen.has(k)) continue;
        seen.add(k);
        beam.push(s);
        if (beam.length === (diversify ? width2 * 5 : width2)) break;
      }
      if (diversify) beam = diverseHands(beam, width2);
      const safe = next.find((s) => s.score > best.score && !royalAtRisk(s.b, s.active) && canKeepGrowing(s));
      if (safe) best = safe;
    }
    return best;
  }
  function turnCards(hand, inventory) {
    const cards = hand.slice();
    inventory.forEach((item, n) => {
      const id = item.startsWith("add:") && item.slice(4);
      if (medallionRooms.includes(id)) cards.push({ ...tile(id), source: n + 1 });
    });
    return cards;
  }
  var crowdedBag = 4;
  var isCrowded = (inventory, cards, moves2) => inventory.length - moves2.filter(({ index }) => cards[index].source).length >= crowdedBag;
  function upgradeOrder(room2) {
    if (room2.id === "generator") return 0;
    if (room2.id === "synth" || room2.id === "sacrifice") return 1;
    return 2;
  }
  function raiseRoom(board, i, cap) {
    const next = board.slice();
    next[i] = { ...board[i], t: board[i].t + 1, upgraded: true };
    return upgradeOrder(board[i]) < 2 ? adjustTiers(board, next, cap) : next;
  }
  var sealedLab = (c) => c?.id === "alchemy" && c.t >= 3;
  var withoutSealedLabs = (board) => board.map((c) => sealedLab(c) ? null : c);
  function sealsLab(before, board, i) {
    return [i, ...adj[i]].some((j) => sealedLab(board[j]) && !sealedLab(before[j]));
  }
  function upgradeTarget(board, active, rules, spies) {
    const { cap } = rules;
    const farmingValue2 = (layout) => farmValue(layout, active, rules);
    const base = farmingValue2(board);
    let best;
    for (const i of active) {
      const c = board[i];
      if (c.upgraded || c.locked || spies.includes(i) || c.t >= Math.min(cap, rooms[c.id].max)) continue;
      if (c.id === "alchemy" && c.t >= 2 && (rules.snake || linked(board, i).length > 1)) continue;
      if (rules.smithies && c.id === "smithy" && c.t < 2) continue;
      if (rules.layout && !isMatch(rules.layout[i], c)) continue;
      const next = raiseRoom(board, i, cap);
      if (rules.smithies && c.id !== "smithy" && ![...active].some((j) => next[j].id === "smithy" && next[j].t > board[j].t))
        continue;
      const gain = farmingValue2(next) - base;
      if (gain <= 0) continue;
      const tierFour = next[i].t === 4;
      if (!best || (rules.smithies ? gain > best.gain : tierFour && !best.tierFour || tierFour === best.tierFour && gain > best.gain))
        best = { i, tierFour, gain };
    }
    return best?.i;
  }
  function roomToRaise(board, rules) {
    const marked = markSpentUpgrades(board);
    const active = reachable(marked);
    const spies = vulnerableSpies(marked, active, rules.cap);
    return upgradeTarget(marked, active, rules, spies);
  }
  function planUpgrades(board, active, inventory, rules, spies) {
    const { cap } = rules;
    const copies = inventory.flatMap((item, n) => item === "upgrade" ? [n] : []);
    let layout = board;
    let targets = [];
    while (targets.length < copies.length) {
      const pick = upgradeTarget(layout, active, rules, spies);
      if (pick === void 0) break;
      const order = [...targets, pick].sort((a, b) => upgradeOrder(board[a]) - upgradeOrder(board[b]));
      layout = board;
      targets = [];
      for (const i of order) {
        if (layout[i].t >= cap) continue;
        layout = raiseRoom(layout, i, cap);
        targets.push(i);
      }
    }
    return { layout, spend: targets.map((i, k) => ({ i, n: copies[k] })) };
  }
  var possibleDraws = offered.map((id) => tile(id));
  var roomCards = medallionRooms.map((id) => tile(id));
  function roomGains(board, farm, rules) {
    const start2 = searchStart(board, roomCards, farm, rules);
    return moves(start2, roomCards, board.length, farm).filter((next) => !royalAtRisk(next.b, next.active) && canKeepGrowing(next)).map(({ moves: [{ index, i }], modifiers }) => ({ id: roomCards[index].id, i, gain: modifiers - start2.modifiers }));
  }
  function farmReroll(best, hand, inventory, farm, rules) {
    if (rules.skipReroll) return false;
    const copies = inventory.filter((item) => item === "reroll").length;
    const left2 = best.remaining.filter((index) => index < hand.length);
    if (!copies || !left2.length) return false;
    const { b, active } = best;
    const { count: count2 } = forecast(b, active);
    const repairs = disconnected(b, active).length;
    const draw = searchStart(b, possibleDraws, farm, rules);
    const useful = /* @__PURE__ */ new Set();
    for (const next of moves(draw, possibleDraws, 7, farm)) {
      if (royalAtRisk(next.b, next.active) || !canKeepGrowing(next)) continue;
      const id = possibleDraws[next.moves[0].index].id;
      if (repairs && disconnected(next.b, next.active).length < repairs && next.modifiers >= draw.modifiers)
        return true;
      if (next.score <= draw.score) continue;
      if (rewardValue(next.b, next.active) > rewardValue(b, active)) return true;
      if (rules.smithies && forgeRooms.has(id) && next.modifiers - draw.modifiers >= 20) return true;
      if (id === "path" || next.modifiers <= draw.modifiers) continue;
      if (count2 >= fullSize && next.score - draw.score < 10) continue;
      useful.add(id);
    }
    return useful.size > 0 && (left2.length > 1 || hand.length === left2.length || left2.some((i) => hand[i].id === "path") || copies > 1 || inventory.length === 6 || count2 + left2.length >= fullSize || useful.size >= possibleDraws.length / 2);
  }
  var runsAhead = 3;
  var leastGain = { drawn: 1, stored: 5 };
  function stakesOf({ b, active }, rules, counts) {
    const value = farmValue(b, active, rules);
    const stakes = /* @__PURE__ */ new Map();
    for (const i of active) {
      if (!counts(i, b[i])) continue;
      const without2 = b.slice();
      without2[i] = null;
      const next = adjustTiers(b, without2, rules.cap);
      stakes.set(i, value - farmValue(next, reachable(next), rules));
    }
    return stakes;
  }
  var forgeStakes = (state, rules) => stakesOf(state, rules, (_, c) => forgeRooms.has(c.id));
  function riskOf({ b, active }, stakes) {
    const loose = looseTiles(b, active);
    const atStake = loose.reduce((sum, i) => sum + (stakes.get(i) ?? 0), 0);
    return atStake && atStake * Math.min(1, active.size * lossRate / loose.length);
  }
  function expectedLoss({ b, active }, isOwn) {
    const loose = looseTiles(b, active);
    const own = loose.filter(isOwn).length;
    const lost = active.size * lossRate;
    return own * Math.min(1, lost / loose.length) + Math.max(0, lost - loose.length);
  }
  var openTiles = 2;
  function crowdsForges(before, after) {
    return Object.keys(forgeSupply).some((id) => {
      const spots3 = ({ b, active }) => [...options(b, active)].filter(([i, near]) => eligible(b, i, tile(id), near, active)).length;
      return spots3(after) < Math.min(openTiles, spots3(before));
    });
  }
  function shelterForges(state, cards, rules) {
    const stakes = forgeStakes(state, rules);
    const boss = state.b.findIndex((c) => c?.id === "architect");
    const outlook4 = (s) => farmValue(s.b, s.active, rules) - runsAhead * riskOf(s, stakes);
    const idle = (n) => !cards[n].source || !forgeSupply[cards[n].id];
    function shelter(best) {
      const now = outlook4(best);
      let most = 0;
      let pick;
      const seen = /* @__PURE__ */ new Set();
      for (const n of best.remaining) {
        const key = cards[n].id + cards[n].mask;
        if (!idle(n) || seen.has(key)) continue;
        seen.add(key);
        for (const [i, near] of options(best.b, best.active)) {
          if (!isWanted(best.b, i, cards[n], near, best.active, rules)) continue;
          const b = place(best.b, i, cards[n], rules.cap);
          if (sealsLab(best.b, b, i)) continue;
          const active = reachable(b);
          if (active.has(boss) !== best.active.has(boss) || royalAtRisk(b, active)) continue;
          if (!active.has(i) || [...best.active].some((j) => !active.has(j) || b[j].id !== best.b[j].id)) continue;
          const next = { ...best, b, active, moves: [...best.moves, { index: n, i }] };
          const gain = outlook4(next) - now - (cards[n].source ? leastGain.stored : leastGain.drawn);
          if (gain <= most || crowdsForges(best, next) || !canKeepGrowing(next)) continue;
          most = gain;
          pick = { ...next, remaining: best.remaining.filter((m) => m !== n) };
        }
      }
      return pick ? shelter(pick) : best;
    }
    return stakes.size ? shelter(state) : state;
  }
  function solve(board, hand, inventory, farm = defaultFarm, rules = atlasRules()) {
    const cards = turnCards(hand, inventory);
    let best = search(board, cards, rules.smithies ? 26 : 14, cards.length, farm, rules);
    let noPlacement = false;
    let reroll;
    if (hand.some((c) => offered.includes(c.id)) && !best.moves.length) {
      const choices = moves(best, cards, board.length, farm).filter((s) => !royalAtRisk(s.b, s.active)).sort((a, b) => b.score - a.score);
      noPlacement = !choices.length;
      if (!best.policy.maintenance) {
        const extension = growthMove(best, cards, choices);
        if (extension?.extension === "space" && farmReroll(best, hand, inventory, farm, rules)) reroll = true;
        else best = extension ?? best;
      }
    }
    reroll ??= farmReroll(best, hand, inventory, farm, rules);
    if (reroll && best.moves.length && best.moves.every((m) => cards[m.index].source)) {
      const original = searchStart(board, cards, farm, rules);
      if (farmReroll(original, hand, inventory, farm, rules)) best = original;
    }
    if (rules.smithies && !reroll) best = shelterForges(best, cards, rules);
    const placed = best.b.slice();
    const spend = [];
    for (const { index, i } of best.moves) {
      const c = cards[index];
      if (c.source) spend.push({ n: c.source - 1, i });
      placed[i] = tile(placed[i].id, placed[i].t, placed[i].mask);
    }
    const plan = {
      board: placed,
      cards,
      moves: best.moves,
      noPlacement,
      extension: best.extension,
      skipped: best.remaining.filter((i) => i < hand.length),
      reroll,
      spend
    };
    return plan.reroll ? plan : finishPlacements(plan, inventory, farm, rules);
  }
  function finishPlacements(plan, inventory, farm, rules) {
    const placed = plan.board.slice();
    const active = reachable(placed);
    const policy = priorities(placed, active, farm, rules);
    const spies = vulnerableSpies(placed, active, rules.cap);
    const { layout: boardAfter, spend: upgrades } = planUpgrades(placed, active, inventory, rules, spies);
    const spend = [...plan.spend, ...upgrades];
    for (const [n, item] of inventory.entries()) {
      if (item !== "lock") continue;
      let gain = 11;
      let pick;
      const base = farmValue(boardAfter, active, rules);
      for (const i of active) {
        const c = boardAfter[i];
        if (utility.has(c.id) || c.locked || c.upgraded) continue;
        if (rules.layout && !isMatch(rules.layout[i], c)) continue;
        const protection = linked(boardAfter, i).length === 1 && policy.buffers ? 1.6 : 1;
        const removed = boardAfter.slice();
        resolveLosses(removed, [i]);
        const reduced = adjustTiers(boardAfter, removed, rules.cap);
        const delta = protection * (base - farmValue(reduced, reachable(reduced), rules));
        const saving = delta + (spies.includes(i) ? 6 * c.t : 0);
        if (saving > gain) {
          pick = i;
          gain = saving;
        }
      }
      if (pick === void 0) break;
      boardAfter[pick] = { ...boardAfter[pick], locked: true };
      spend.push({ n, i: pick });
    }
    return { ...plan, board: boardAfter, reroll: false, spend };
  }
  function future(board, options2 = atlasRules()) {
    let b = afterRun(board, options2).board;
    const { fullAtlas, cap, retention, smithies } = options2;
    const rules = { fullAtlas, cap, retention, smithies };
    const steps2 = [];
    const cards = [
      "garrison",
      "spymaster",
      "armoury",
      "commander",
      "alchemy",
      "thaumaturge",
      "corruption",
      "smithy",
      "sacrifice",
      "golem",
      "vault",
      ...smithies ? ["generator"] : [],
      "synth",
      "path"
    ].map((id) => tile(id));
    for (let n = 0; n < board.length; n++) {
      if (forecast(b).count >= fullSize) break;
      const next = search(b, cards, 3, 2, null, rules);
      if (!next.moves.length) break;
      const m = next.moves[0];
      b = place(b, m.i, cards[m.index], rules.cap);
      steps2.push({ ...m, card: cards[m.index] });
    }
    return { board: b, steps: steps2 };
  }
  var lowersTier = (board, next) => next.some((c, i) => c && board[i] && c.t < board[i].t);
  function farmWorth(board, farm, rules) {
    const active = reachable(board);
    const policy = priorities(board, active, farm, rules);
    const leadsOn = (i) => !board[i].converted && adj[i].some((j) => !board[j]);
    const stakes = rules.smithies ? forgeStakes({ b: board, active }, rules) : /* @__PURE__ */ new Map();
    const worth = (b) => {
      const state = { b, active: reachable(b) };
      const risk = runsAhead * riskOf(state, stakes);
      return lastingValue(b, state.active, rules) - exposure(b, state.active, policy) - risk;
    };
    const now = worth(board);
    const lift = (next) => worth(next) - now;
    return {
      lift,
      spare: (i) => board[i].id === "path",
      open: (i, placed) => !(rules.smithies && crowdsForges({ b: board, active }, { b: placed, active: reachable(placed) })),
      gain: (next, i) => leadsOn(i) || lowersTier(board, next) ? 0 : lift(next)
    };
  }

  // temple/temple-solver/rush.mjs
  var entrance2 = 76;
  var gapCost = 1e4;
  var roomGapCost = 2 * gapCost;
  function reaches(board, near, far, layered) {
    const i = near % 81;
    const j = far % 81;
    if (board[i] && board[j]) return connects(board[i], board[j], i, j);
    if (board[i]) return layered && far < 81 ? pathAnchor(board[i]) : canExtendFrom(board[i]);
    return !!board[j] || near - i === far - j;
  }
  function startAt(costs, i) {
    const distance = new Float64Array(costs.length).fill(Infinity);
    for (let n = i; n < costs.length; n += 81) distance[n] = costs[n];
    return distance;
  }
  function distances(board, costs, start2, forward = false) {
    const size = costs.length;
    const distance = Array.isArray(start2) ? Float64Array.from(start2) : startAt(costs, start2);
    const parent = new Int16Array(size).fill(-1);
    const settled = new Float64Array(size).fill(-1);
    const queue = [];
    distance.forEach((d, n) => d < Infinity && queue.push(n));
    for (const n of queue) {
      if (settled[n] === distance[n]) continue;
      settled[n] = distance[n];
      for (const j of adj[n % 81])
        for (let m = j; m < size; m += 81) {
          const d = distance[n] + costs[m];
          if (d >= distance[m]) continue;
          if (!(forward ? reaches(board, n, m, size > 81) : reaches(board, m, n, size > 81))) continue;
          distance[m] = d;
          parent[m] = n;
          queue.push(m);
        }
    }
    return { distance, parent };
  }
  function joinTrees(trees, goals, costs) {
    const distance = costs.map(() => Infinity);
    const split = [];
    for (let part = 1; part < goals - part; part++) {
      if ((part & goals) !== part) continue;
      const [one, other] = [trees[part].distance, trees[goals - part].distance];
      for (let i = 0; i < costs.length; i++) {
        const sum = one[i] + other[i] - costs[i];
        if (sum < distance[i]) {
          distance[i] = sum;
          split[i] = part;
        }
      }
    }
    return { distance, split };
  }
  function wayFrom({ parent }, start2) {
    const way = [start2];
    for (let i = parent?.[start2] ?? -1; i >= 0; i = parent[i]) way.push(i);
    return way;
  }
  function branches(trees, goals, start2) {
    const way = wayFrom(trees[goals], start2);
    const end = way.at(-1);
    const part = trees[goals].split?.[end];
    return part ? [way, ...branches(trees, part, end), ...branches(trees, goals - part, end)] : [way];
  }
  function shortestTree(board, costs, rooms2) {
    if (rooms2.length === 1) {
      const tree = distances(board, costs, rooms2[0]);
      return { cost: tree.distance[entrance2], tiles: wayFrom(tree, entrance2) };
    }
    const trees = [];
    const all = 2 ** rooms2.length - 1;
    for (let goals = 1; goals < all; goals++) {
      const room2 = rooms2.find((_, n) => goals === 2 ** n);
      const { distance: start2, split } = room2 === void 0 ? joinTrees(trees, goals, costs) : { distance: room2 };
      trees[goals] = { ...distances(board, costs, start2), split };
    }
    trees[all] = joinTrees(trees, all, costs);
    const fromEntry = distances(board, costs, entrance2, true);
    let cost = Infinity;
    let junction = entrance2;
    for (let i = 0; i < costs.length; i++) {
      const sum = fromEntry.distance[i] + trees[all].distance[i] - costs[i];
      if (sum < cost) {
        cost = sum;
        junction = i;
      }
    }
    const [, first, ...others] = branches(trees, all, junction);
    return { cost, tiles: [first, wayFrom(fromEntry, junction), ...others].flat() };
  }
  var mostRoutes = 3e3;
  var routes2 = /* @__PURE__ */ new Map();
  function routeKey(board, costs, rooms2) {
    let key = rooms2.join();
    for (const [i, c] of board.entries()) {
      key += ";" + costs[i];
      if (!c) continue;
      key += pathAnchor(c) ? "p" : canExtendFrom(c) ? "r" : "";
      for (const j of adj[i]) if (j > i && connects(c, board[j], i, j)) key += "-" + j;
    }
    return key;
  }
  function knownTree(board, costs, rooms2) {
    const key = routeKey(board, costs, rooms2);
    if (!routes2.has(key)) {
      if (routes2.size >= mostRoutes) routes2.clear();
      routes2.set(key, shortestTree(board, costs, rooms2));
    }
    return routes2.get(key);
  }
  var nextTo = (board, rooms2) => new Set(rooms2.flatMap((i) => [...reachable(board, i)].flatMap((j) => adj[j].filter((k) => !board[k]))));
  var mostAlong = 2;
  var longestDetour = { marked: 6, other: 1 };
  var waitsForAtziri = (c) => c?.along === true || c?.id === "Forest";
  function waitingRooms(board, active = reachable(board)) {
    return board.flatMap((c, i) => waitsForAtziri(c) && !active.has(i) ? [i] : []);
  }
  function closestRooms(board, rooms2, along = []) {
    const steps2 = new Map(rooms2.map((i) => [i, bossRoute(board, { along: [...along, i] }).steps]));
    return [...rooms2].sort((a, b) => steps2.get(a) - steps2.get(b));
  }
  function companions(board) {
    const active = reachable(board);
    const waiting = waitingRooms(board, active);
    const access = board.findIndex((c) => c?.id === "access");
    const marked = access < 0 || active.has(access) ? [] : waiting.filter((i) => board[i].along);
    const along = closestRooms(board, marked).slice(0, mostAlong);
    const steps2 = (apart2) => bossRoute(board, { along, apart: apart2 }).steps;
    const apart = [];
    for (const i of waiting) {
      const detour = along.includes(i) ? Infinity : steps2([...apart, i]) - steps2(apart);
      if (detour <= longestDetour[board[i].along ? "marked" : "other"]) apart.push(i);
    }
    return { along, apart };
  }
  function canFinishAt(board, i, goals) {
    const active = reachable(board);
    const near = adj[i].filter((j) => active.has(j));
    return possibleDraws.some((card) => {
      if (!eligible(board, i, card, near, active)) return false;
      const connected = reachable(place(board, i, card));
      return [...goals, ...active].every((j) => connected.has(j));
    });
  }
  function bossRoute(board, { along = [], apart = [] } = companions(board)) {
    const access = board.findIndex((c) => c?.id === "access");
    const boss = board.findIndex((c) => c?.id === "architect");
    const target = access >= 0 ? access : boss;
    const stage = access >= 0 ? "atziri" : boss >= 0 ? "architect" : "missing";
    const blocked2 = { stage, target, tiles: [], gaps: [], steps: Infinity, ready: false, cost: Infinity };
    if (target < 0 || !board[entrance2]) return blocked2;
    const closed = nextTo(board, apart);
    const costs = [gapCost, roomGapCost].flatMap(
      (gap) => board.map((c, i) => {
        if (closed.has(i)) return Infinity;
        if (!c) return gap + 1 + (access < 0 && i === atziriDoor ? 200 : 0);
        if (gap === roomGapCost) return Infinity;
        if (i === boss && access >= 0) return 3500;
        return c.id === "path" ? 1 : 15;
      })
    );
    const goals = access < 0 ? [boss] : [access, atziriDoor, ...along];
    const { cost, tiles: way } = knownTree(board, costs, goals);
    if (!Number.isFinite(cost)) return blocked2;
    const tiles = [...new Set(way.map((i) => i % 81))];
    const gaps = tiles.filter((i) => !board[i]);
    const detour = gaps.length === 1 && !canFinishAt(board, gaps[0], goals);
    return { stage, target, tiles, gaps, steps: Math.floor(cost / gapCost), ready: !gaps.length, cost, detour };
  }
  var lockedDoors = ["architect", "access"];
  var withoutBosses = (board) => board.map((c) => lockedDoors.includes(c?.id) ? null : c);
  var beforeDoors = (board) => reachable(withoutBosses(board));
  function countedRooms(board, active = reachable(board)) {
    return [...active].filter((i) => board[i].id !== "path").length + Number(active.has(atziriDoor));
  }
  var doorRooms = (board) => Math.floor(countedRooms(board) / 2);
  function doorsNeed(board, planned = 0) {
    const active = reachable(board);
    const doors = [...active].filter((i) => lockedDoors.includes(board[i].id));
    if (!planned && !doors.length) return 0;
    const outside = beforeDoors(board);
    const ready = [...outside].filter((i) => board[i].id !== "path");
    const total = countedRooms(board, active) + planned;
    const royal = planned > 0 || doors.some((i) => board[i].id === "access");
    const first = Number(royal && ready.every((i) => restricted.includes(board[i].id)));
    return Math.max(first, total - 2 * ready.length - 1);
  }
  function lacksRooms(state, board, active) {
    const access = board.findIndex((c) => c?.id === "access");
    return state.opened || !active.has(access) ? 0 : doorsNeed(board);
  }
  function tooEarly({ rooms: rooms2 }, board, active) {
    const goals = [board.findIndex((c) => c?.id === "access"), ...rooms2.along];
    return goals.some((i) => active.has(i)) && ![atziriDoor, ...goals].every((i) => active.has(i));
  }
  function bonuses(state) {
    return state.bonuses ??= lootValue(totals(state.board, state.active, state.rules));
  }
  function comparePlans(a, b) {
    return a.route.steps - b.route.steps || Number(a.route.detour) - Number(b.route.detour) || (a.route.ready ? a.unsure - b.unsure : 0) || a.moves.length - b.moves.length || Number(a.openedEarly) - Number(b.openedEarly) || Number(b.active.has(atziriDoor)) - Number(a.active.has(atziriDoor)) || a.stored - b.stored || (a.rooms.along.length ? a.route.gaps.length - b.route.gaps.length : 0) || a.unsure - b.unsure || a.route.cost - b.route.cost || b.rewards - a.rewards || bonuses(b) - bonuses(a);
  }
  function* placements(state, cards, cap, frontier) {
    const { board, remaining, active } = state;
    const seen = /* @__PURE__ */ new Set();
    const available = [];
    for (const index of remaining) {
      const card = cards[index];
      const key = card.id + ":" + card.mask;
      if (seen.has(key)) continue;
      seen.add(key);
      available.push(index);
    }
    for (const [i, near] of frontier) {
      if (state.closed.has(i)) continue;
      for (const index of available) {
        const card = cards[index];
        if (!eligible(board, i, card, near, active)) continue;
        const b = place(board, i, card, cap);
        const connected = reachable(b);
        if (!connected.has(i) || [...active].some((j) => !connected.has(j))) continue;
        const exposed = tooEarly(state, b, connected) || lacksRooms(state, b, connected) > 0;
        yield {
          rooms: state.rooms,
          closed: state.closed,
          exposed,
          opened: state.opened,
          openedEarly: state.openedEarly || exposed,
          board: b,
          active: connected,
          remaining: remaining.filter((n) => n !== index),
          moves: [...state.moves, { index, i }],
          before: state.before,
          unsure: state.unsure + Number(unsureAnchors(state.before, board, i, card, active).length > 0),
          stored: state.stored + Number(!!card.source),
          rewards: rewardValue(b, connected),
          rules: state.rules
        };
      }
    }
  }
  function extend(state, cards, cap) {
    const next = [];
    for (const candidate of placements(state, cards, cap, options(state.board, state.active))) {
      const { i, index } = candidate.moves.at(-1);
      const path = bossRoute(candidate.board, state.rooms);
      if (!path.tiles.length || path.steps > state.route.steps) continue;
      if (candidate.exposed && path.gaps.length > candidate.remaining.length) continue;
      const nearby = cards[index].id === "path" ? path.tiles : path.gaps;
      if (!path.tiles.includes(i) && !adj[i].some((j) => nearby.includes(j))) continue;
      candidate.route = path;
      const complete = unlockDoors(candidate, cards, cap);
      if (complete !== candidate) next.push(complete);
      next.push(candidate);
    }
    return next;
  }
  function moveKey(moves2, cards) {
    return moves2.map(({ index, i }) => cards[index].id + ":" + cards[index].mask + "@" + i).sort().join();
  }
  function findFinish(start2, cards, cap) {
    const { board, active, route, remaining } = start2;
    if (!route.tiles.length || route.ready) return;
    const targets = new Set(route.stage === "atziri" ? [route.target, atziriDoor, ...start2.rooms.along] : [route.target]);
    const costs = board.map((c, i) => active.has(i) ? Infinity : c ? 0 : 1);
    const fields = [...targets].filter((i) => !active.has(i)).map((i) => ({
      i,
      distance: distances(board, costs, i).distance
    }));
    const frontier = [...options(board, active).keys()];
    const least = Math.max(...fields.map(({ distance }) => Math.min(...frontier.map((i) => distance[i]))));
    if (least > remaining.length) return;
    const seen = /* @__PURE__ */ new Map();
    let budget = 4e3;
    let best;
    function visit(state, left2) {
      const goals = fields.filter((g) => !state.active.has(g.i));
      if (!goals.length) {
        const reached = { ...state, route: bossRoute(state.board, state.rooms) };
        const finish = unlockDoors(reached, cards, cap);
        if (finish !== reached) budget -= 60;
        if (lacksRooms(state, finish.board, finish.active)) return;
        const shut = doorsNeed(finish.board);
        const next = shut ? reached : finish;
        if (!best || shut < best.shut || shut === best.shut && comparePlans(next, best) < 0) best = { ...next, shut };
        return;
      }
      if (!left2) return;
      const key = moveKey(state.moves, cards);
      if (seen.get(key) >= left2) return;
      seen.set(key, left2);
      const frontier2 = [...options(state.board, state.active)];
      const urgent = goals.filter((g) => frontier2.every(([i]) => g.distance[i] >= left2));
      const distance = (i) => Math.min(...goals.map((g) => g.distance[i]));
      const choices = frontier2.filter(([i]) => distance(i) <= left2 && urgent.every((g) => g.distance[i] <= left2)).sort(([i], [j]) => distance(i) - distance(j));
      for (const next of placements(state, cards, cap, choices)) {
        if (--budget < 0) return;
        visit(next, left2 - 1);
      }
    }
    const first = start2.rooms.along.length ? route.gaps.length : least;
    for (let n = first; n <= remaining.length && budget > 0; n++) {
      visit(start2, n);
      if (best && !best.shut) break;
    }
    return best;
  }
  function doorDistances(board, access) {
    const isolated = reachable(board, access);
    const costs = board.map((card, i) => {
      if (i === atziriDoor) return 0;
      if (card) return pathAnchor(card) && !isolated.has(i) ? 1 : Infinity;
      return adj[i].some((j) => isolated.has(j)) ? Infinity : 1;
    });
    return distances(board, costs, atziriDoor).distance;
  }
  function prepareDoor(state, cards, cap) {
    const { board, route, active } = state;
    if (active.has(atziriDoor) || !route.tiles.length || tooEarly(state, board, active)) return;
    const beforeConsole = route.stage === "architect";
    if (beforeConsole && !route.ready) return;
    if (!beforeConsole && (state.moves.length || route.target === atziriDoor)) return;
    const distance = beforeConsole ? board.map((_, i) => Math.floor(i / 9) + Math.abs(atziriDoor - i % 9)) : doorDistances(board, route.target);
    while (!state.active.has(atziriDoor)) {
      let pick;
      const starts = [...state.active].filter((i) => pathAnchor(state.board[i]));
      let closest = Math.min(...starts.map((i) => distance[i]));
      for (const [i, near] of options(state.board, state.active)) {
        if (beforeConsole && i === atziriDoor || state.closed.has(i) || distance[i] >= closest) continue;
        const index = state.remaining.find(
          (n) => cards[n].id === "path" && eligible(state.board, i, cards[n], near)
        );
        if (index === void 0) continue;
        closest = distance[i];
        pick = { i, index };
      }
      if (!pick) break;
      const next = place(state.board, pick.i, cards[pick.index], cap);
      const connected = reachable(next);
      if (tooEarly(state, next, connected) || lacksRooms(state, next, connected)) break;
      state.moves.push(pick);
      state.remaining = state.remaining.filter((n) => n !== pick.index);
      state.board = next;
      state.active = connected;
      state.route = bossRoute(next, state.rooms);
    }
  }
  function rushReroll(state, count2, cap) {
    const { route, board, active } = state;
    if (!count2 || !route.tiles.length) return false;
    const need = route.ready && route.stage === "atziri" ? doorsNeed(board) : 0;
    if (route.ready && !need) return false;
    const redraw = { ...state, remaining: possibleDraws.map((_, i) => i) };
    for (const next of placements(redraw, possibleDraws, cap, options(board, active))) {
      if (need) {
        if (doorsNeed(next.board) < Math.min(need, count2) && !tooEarly(state, next.board, next.active)) return true;
        continue;
      }
      const path = bossRoute(next.board, state.rooms);
      if (!path.tiles.length || path.steps + Number(path.detour) >= route.steps + Number(route.detour))
        continue;
      const rooms2 = lacksRooms(state, next.board, next.active) - Number(!path.ready);
      if (!next.exposed || path.gaps.length + Math.max(0, rooms2) < count2) return true;
    }
    return false;
  }
  function nearbyLoot(state, cards, cap) {
    const { active, board, route, remaining } = state;
    if (!route.tiles.length || !remaining.some((n) => !cards[n].source)) return state;
    const onRoute = (i) => route.tiles.includes(i);
    const buffsChests = (index) => ["smithy", "sacrifice"].includes(cards[index].id);
    const chest = route.ready && remaining.some(buffsChests) && [...active].some((i) => ["vault", "reward"].includes(board[i].id) && (onRoute(i) || adj[i].some(onRoute)));
    const stops = /* @__PURE__ */ new Set();
    const frontier = [...options(board, active)].filter(([i, near]) => {
      if (i === atziriDoor && route.stage === "architect") return false;
      if (!near.some(onRoute)) return false;
      const inactive = adj[i].filter((j) => !active.has(j));
      if (rewardValue(board, inactive)) stops.add(i);
      return chest || stops.has(i);
    });
    if (!frontier.length) return state;
    const later = (layout) => bossRoute(afterRun(layout, state.rules).board, state.rooms);
    const baseline = route.ready ? null : later(board);
    let best;
    for (const next of placements(state, cards, cap, frontier)) {
      if (next.exposed || next.stored > state.stored) continue;
      const { i, index } = next.moves.at(-1);
      if (!stops.has(i) && !buffsChests(index)) continue;
      next.route = bossRoute(next.board, state.rooms);
      if (slowsRoute(next.route, route) || baseline && slowsRoute(later(next.board), baseline)) continue;
      if (!best || comparePlans(next, best) < 0) best = next;
    }
    return best ?? state;
  }
  function unlockDoors(state, cards, cap) {
    const { board, active, route } = state;
    const need = route.ready ? doorsNeed(board) : 0;
    if (!need) return state;
    const choices = [];
    for (const next of placements(state, cards, cap, options(board, active))) {
      next.need = doorsNeed(next.board);
      if (next.need >= need || tooEarly(state, next.board, next.active)) continue;
      next.vault = Number(cards[next.moves.at(-1).index].id === "vault");
      choices.push(next);
    }
    const rank = (a, b) => a.need - b.need || a.vault - b.vault || a.stored - b.stored;
    choices.sort((a, b) => rank(a, b) || b.rewards - a.rewards);
    let best;
    let checks = 12;
    for (const next of choices) {
      if (best && (!checks || rank(next, best))) break;
      checks--;
      next.route = bossRoute(next.board, state.rooms);
      if (!slowsRoute(next.route, route) && (!best || comparePlans(next, best) < 0)) best = next;
    }
    return best ? unlockDoors(best, cards, cap) : state;
  }
  function linkRooms(state, cards, cap) {
    const { board, route, remaining } = state;
    const outside = beforeDoors(board);
    const queue = board.flatMap((c, i) => c && !outside.has(i) && !lockedDoors.includes(c.id) ? [i] : []);
    const steps2 = new Map(queue.map((i) => [i, 0]));
    for (const i of queue)
      for (const j of adj[i]) {
        if (board[j] || steps2.has(j)) continue;
        steps2.set(j, steps2.get(i) + 1);
        queue.push(j);
      }
    let budget = 1500;
    let best;
    function finish(next) {
      const rooms2 = next.remaining.filter((n) => cards[n].id !== "path").length;
      if (doorsNeed(next.board) > rooms2) return false;
      next.route = bossRoute(next.board, state.rooms);
      if (slowsRoute(next.route, route)) return false;
      budget -= 50;
      const open = unlockDoors(next, cards, cap);
      if (doorsNeed(open.board)) return false;
      if (!best || comparePlans(open, best) < 0) best = open;
      return true;
    }
    function visit(current, left2) {
      const frontier = [...options(current.board, current.active)].filter(([i]) => steps2.get(i) <= left2);
      for (const next of placements(current, cards, cap, frontier)) {
        if (--budget < 0) return;
        if (!tooEarly(state, next.board, next.active) && !finish(next) && left2 > 1) visit(next, left2 - 1);
      }
    }
    for (let n = 1; n <= Math.min(4, remaining.length) && !best && budget > 0; n++) visit(state, n);
    return best;
  }
  function openDoors(state, cards, cap) {
    if (!state.route.ready) return state;
    const open = unlockDoors(state, cards, cap);
    return doorsNeed(open.board) ? linkRooms(state, cards, cap) ?? open : open;
  }
  function slowsRoute(next, current) {
    return !next.tiles.length || next.cost > current.cost || next.detour && !current.detour;
  }
  var enoughLoose = 6;
  var roomsToDoor = 2;
  var noRoute = 81 * roomGapCost;
  var lowerRows = 45;
  function addSideRooms(state, cards, cap, useStored) {
    const { board, active, route, remaining, moves: moves2 } = state;
    const loose = looseTiles(board, active);
    const open = loose.filter((i) => board[i].id === "path" && route.tiles.includes(i));
    const spare = remaining.filter((n) => cards[n].id !== "path" && (useStored || !cards[n].source));
    const spots3 = [...options(board, active)].filter(
      ([i, near]) => i !== atziriDoor && !route.tiles.includes(i) && (i >= lowerRows || near.some((j) => open.includes(j)))
    );
    const need = doorsNeed(board);
    const choices = [];
    for (const next of placements({ ...state, remaining: spare }, cards, cap, spots3)) {
      if (next.exposed || next.active.size !== active.size + 1) continue;
      const { i } = next.moves.at(-1);
      if (sealsLab(board, next.board, i)) continue;
      const after = looseTiles(next.board, next.active);
      next.guards = after.length === loose.length && after.includes(i) && !open.every((j) => after.includes(j));
      const adds = after.length === loose.length + 1 && loose.length < enoughLoose && i >= lowerRows;
      if (next.guards || adds) choices.push(next);
    }
    const byWorth = (a, b) => b.guards - a.guards || a.stored - b.stored || bonuses(b) - bonuses(a);
    for (const next of choices.sort(byWorth)) {
      next.route = bossRoute(next.board, state.rooms);
      if (slowsRoute(next.route, route) || doorsNeed(next.board) > need) continue;
      const { index, i } = next.moves.at(-1);
      next.moves = [...moves2, { index, i, side: true }];
      next.remaining = remaining.filter((n) => n !== index);
      return addSideRooms(next, cards, cap, useStored);
    }
    return state;
  }
  var nobody = { along: [], apart: [] };
  function rushPlan(board, hand, inventory, cap = 3, rules = {}, rooms2 = nobody, finish = false) {
    const cards = turnCards(hand, inventory);
    const active = reachable(board);
    const start2 = {
      rooms: rooms2,
      closed: nextTo(board, rooms2.apart),
      board,
      before: board,
      unsure: 0,
      opened: active.has(board.findIndex((c) => c?.id === "access")),
      openedEarly: false,
      route: bossRoute(board, rooms2),
      active,
      moves: [],
      stored: 0,
      rewards: rewardValue(board, active),
      rules,
      remaining: cards.flatMap((c, i) => offered.includes(c.id) ? [i] : [])
    };
    let best = start2;
    const canReroll = !rules.skipReroll && inventory.includes("reroll");
    const exposed = canReroll && royalAtRisk(board, active);
    const bridges = [];
    let beam = finish ? [] : [best];
    for (let depth = 0; depth < cards.length && beam.length && !best.route.ready && best.route.tiles.length; depth++) {
      const candidates = beam.flatMap((s) => extend(s, cards, cap)).sort(comparePlans);
      const safe = [];
      const provisional = [];
      const seen = /* @__PURE__ */ new Set();
      for (const candidate of candidates) {
        const group = candidate.exposed ? provisional : safe;
        if (group.length >= 14) continue;
        const key = moveKey(candidate.moves, cards);
        if (seen.has(key)) continue;
        seen.add(key);
        group.push(candidate);
      }
      if (safe.length && comparePlans(safe[0], best) < 0) best = safe[0];
      if (exposed) bridges.push(...provisional.filter((s) => s.route.steps < start2.route.steps));
      beam = safe.concat(provisional);
    }
    if (!best.route.ready) best = findFinish(start2, cards, cap) ?? best;
    if (finish && !best.route.ready) return null;
    const redrawCount = (s) => s.remaining.filter((n) => n < hand.length).length;
    if (!best.route.ready && bridges.length) {
      best = bridges.sort(comparePlans).find((s) => {
        const count2 = redrawCount(s);
        return count2 >= s.route.gaps.length && rushReroll(s, count2, cap);
      }) ?? best;
    }
    let open = openDoors(best, cards, cap);
    if (open.route.ready && doorsNeed(open.board)) {
      const other = openDoors(findFinish(start2, cards, cap) ?? best, cards, cap);
      if (doorsNeed(other.board) < doorsNeed(open.board)) best = open = other;
    }
    const reroll = canReroll && rushReroll(open, redrawCount(open), cap);
    if (reroll) best = open;
    if (!reroll) {
      prepareDoor(best, cards, cap);
      const collect = (state) => nearbyLoot(state, cards, cap);
      const looted = openDoors(collect(best), cards, cap);
      const opened = doorsNeed(looted.board) ? collect(openDoors(best, cards, cap)) : looted;
      best = doorsNeed(opened.board) < doorsNeed(looted.board) ? opened : looted;
      if (rules.sideRooms && best.route.tiles.length) best = addSideRooms(best, cards, cap, isCrowded(inventory, cards, best.moves));
    }
    const result = best.board.slice();
    const spend = [];
    for (const { index, i } of best.moves) {
      if (cards[index].source) spend.push({ n: cards[index].source - 1, i });
      result[i] = tile(result[i].id, result[i].t, result[i].mask);
    }
    const skipped = best.remaining.filter((i) => i < hand.length);
    return {
      board: result,
      cards,
      moves: best.moves,
      spend,
      skipped,
      reroll,
      route: best.route
    };
  }
  var stepsTo = (board, i) => Math.floor(roadCost(board, i) / gapCost);
  function roadCost(board, target) {
    const costs = [gapCost, roomGapCost].flatMap(
      (gap) => board.map((c) => !c ? gap + 1 : gap === roomGapCost ? Infinity : c.id === "path" ? 1 : 15)
    );
    return distances(board, costs, target).distance[entrance2];
  }
  function roadLeft(board, rooms2) {
    const route = bossRoute(board, rooms2);
    const locked = route.ready ? doorsNeed(board) : 0;
    return (route.tiles.length ? route.cost : 0) + roadCost(board, atziriDoor) + locked * gapCost;
  }
  var reachesBoss = (board, rooms2) => bossRoute(board, rooms2).ready && !doorsNeed(board);
  function roadGains(board) {
    const active = reachable(board);
    const rooms2 = companions(board);
    const left2 = roadLeft(board, rooms2);
    const reached = reachesBoss(board, rooms2);
    return [...options(board, active)].flatMap(
      ([i, near]) => roomCards.flatMap((card) => {
        if (!eligible(board, i, card, near, active)) return [];
        const next = place(board, i, card);
        const connected = reachable(next);
        if (!connected.has(i) || tooEarly({ rooms: rooms2 }, next, connected) || [...active].some((j) => !connected.has(j))) return [];
        const gain = !reached && reachesBoss(next, rooms2) ? left2 : left2 - roadLeft(next, rooms2);
        return gain > gapCost / 2 ? [{ id: card.id, i, gain }] : [];
      })
    );
  }
  function roadWorth(board, raises) {
    const rooms2 = companions(board);
    const { tiles } = bossRoute(board, rooms2);
    const fights = reachesBoss(board, rooms2);
    const openEnds = (b) => looseTiles(b, reachable(b)).filter((i) => tiles.includes(i)).length;
    const missing = (b) => [0, roomsToDoor].map((planned) => doorsNeed(b, planned));
    function ahead(b) {
      const { cost, ready } = bossRoute(b, rooms2);
      const now = Math.min(cost, noRoute) + (ready ? doorsNeed(b) * gapCost : 0);
      return (fights ? 0 : now) + roadCost(withoutBosses(b), atziriDoor);
    }
    const [left2, open, need] = [ahead(board), openEnds(board), missing(board)];
    return {
      roomsOnly: true,
      lift: () => Number(tiles.length > 0),
      spare: (i) => tiles.length > 0 && i !== atziriDoor && !tiles.includes(i),
      open: (i) => i >= lowerRows && !tiles.includes(i),
      gain(next, i) {
        const saved = left2 - ahead(next);
        if (saved < 0 || missing(next).some((n, k) => n > need[k])) return 0;
        if (saved >= gapCost / 2) return saved;
        return raises && board[i].id === "path" && openEnds(next) <= open ? 2 : 0;
      }
    };
  }
  function guardRoad(plan, inventory) {
    const board = plan.board.slice();
    const spend = plan.spend.slice();
    const { stage } = plan.route;
    const rooms2 = companions(board);
    const fights = reachesBoss(board, rooms2);
    for (const [n, item] of inventory.entries()) {
      if (item !== "lock") continue;
      const road = fights ? board.map((c) => c?.id === stage || c?.id === "access" ? null : c) : board;
      let pick;
      let most = roadLeft(road, rooms2) + gapCost / 2;
      for (const i of looseTiles(road, reachable(road))) {
        if (road[i].upgraded || restricted.includes(road[i].id)) continue;
        const without2 = road.slice();
        without2[i] = null;
        const cost = roadLeft(without2, rooms2);
        if (cost > most) [pick, most] = [i, cost];
      }
      if (pick === void 0) break;
      board[pick] = { ...board[pick], locked: true };
      spend.push({ n, i: pick });
    }
    return { ...plan, board, spend };
  }
  function rushTurn({ hand, inventory }, board, rules) {
    const rooms2 = companions(board);
    const plan = (company, finish) => rushPlan(board, hand, inventory, rules.cap, rules, company, finish);
    const others = waitingRooms(board).filter((i) => !rooms2.along.includes(i));
    const [closest] = board.some((c) => c?.id === "access") ? closestRooms(board, others, rooms2.along) : [];
    if (closest === void 0) return plan(rooms2);
    const all = plan({ along: [...rooms2.along, closest], apart: rooms2.apart.filter((i) => i !== closest) }, true);
    return all && !doorsNeed(all.board) ? all : plan(rooms2);
  }
  function calculatePlan(state) {
    const { hand, inventory, rush, farm = defaultFarm } = state;
    const board = markSpentUpgrades(state.board);
    const rules = atlasRules(state);
    if (!hand)
      return future(board, { ...rules, used: state.used, architectDefeated: state.architectDefeated });
    if (state.skipReroll) rules.skipReroll = true;
    if (rush) rules.sideRooms = true;
    if (!rush && !royalAtRisk(board)) return solve(board, hand, inventory, farm, rules);
    const plan = rush ? rushTurn(state, board, rules) : rushPlan(board, hand, inventory, rules.cap, rules);
    if (plan.reroll || royalAtRisk(plan.board)) return plan;
    if (rush) return plan.route.tiles.length ? guardRoad(plan, inventory) : plan;
    return finishPlacements(plan, inventory, farm, { ...rules, layout: layoutFor(state)?.cells });
  }

  // temple/temple-solver/blueprint.mjs
  function decodeLayout(text) {
    const { cells, error } = readCode(text);
    return error ? { error } : layoutError(cells) ?? { cells };
  }
  function outline(cells) {
    const board = cells.map((id) => id && id !== "architect" ? tile(id) : null);
    for (let i = 0; i < 81; i++) {
      if (cells[i] !== "garrison") continue;
      const beside = (...ids) => adj[i].some((j) => ids.includes(cells[j]));
      if (beside("synth")) board[i] = tile("transcendent", 2);
      else if (beside("spymaster")) board[i] = tile("legion", 2);
      else if (beside(...rooms.garrison.upgrades)) board[i] = tile("garrison", 2);
    }
    return board;
  }
  function layoutBoard(cells, cap = 3) {
    let board = start();
    for (const i of buildOrder(cells) ?? roomsIn(cells)) board = place(board, i, tile(cells[i]), cap);
    const boss = cells.indexOf("architect");
    if (boss >= 0) board[boss] = tile("architect");
    return board;
  }
  var goodRarity = 100;
  var mostOfIt = 0.8;
  function vaultLimit({ snake, layout, ...rules }) {
    if (snake) return goodRarity;
    if (!layout) return 0;
    return Math.min(goodRarity, Math.floor(mostOfIt * chestRarity(layoutBoard(layout, rules.cap), rules)));
  }
  function survey(cells) {
    const board = outline(cells);
    const active = reachable(board);
    const road = /* @__PURE__ */ new Set();
    const queue = [...active].filter((i) => pathAnchor(board[i]));
    for (const i of queue)
      for (const j of adj[i])
        if ((!cells[j] || cells[j] === "architect") && !road.has(j)) {
          road.add(j);
          queue.push(j);
        }
    return { cells, board, active, road };
  }
  function partners(id) {
    if (id === "generator") return "a Path";
    const near = [...rooms[id].links, ...parts.filter((other) => rooms[other].links.includes(id))];
    const names = [...new Set(near.map(baseRoom))].map((other) => rooms[other].name);
    return ["a Path", ...names.slice(0, -1)].join(", ") + (names.length ? " or " + names.at(-1) : "");
  }
  function obstacle({ cells, board, active, road }, i, id) {
    const { name } = rooms[id];
    if (id === "sacrifice" && cells.includes(id)) return "A temple can only have one Sacrificial Chamber.";
    const near = adj[i].filter((j) => active.has(j));
    if (!near.length) return "Build out from the entrance.";
    const card = tile(id);
    if (!near.some((j) => connects(card, board[j], i, j)))
      return name + " doesn’t connect to " + rooms[board[near[0]].id].name + ". It goes beside " + partners(id) + ".";
    const fits3 = eligible(board, i, card, near, active) || adj[i].some((j) => {
      if (!road.has(j)) return false;
      const assisted = board.slice();
      assisted[j] = tile("path");
      return eligible(assisted, i, card, [...near, j], active);
    });
    if (!fits3) return id === "path" ? "Paths only branch off other Paths." : "The game won’t allow " + name + " at " + coord(i) + ".";
    const connected = reachable(place(board, i, card));
    for (const j of [...active, i])
      if (!connected.has(j)) return "That would cut off " + coord(j) + ".";
    return null;
  }
  var withoutArchitect = (cells) => cells.map((id) => id === "architect" ? null : id);
  function openTiles2(cells, id) {
    if (id === "architect") return new Set(spots.filter((i) => !cells[i]));
    const scene = survey(cells);
    const open = /* @__PURE__ */ new Set();
    for (const i of scene.active)
      for (const j of adj[i]) if (!cells[j] && !open.has(j) && !obstacle(scene, j, id)) open.add(j);
    return open;
  }
  function putRoom(cells, i, id) {
    if (i === entrance) return { error: "The entrance stays where it is." };
    if (cells[i] === id) return { cells };
    const next = id === "architect" ? withoutArchitect(cells) : cells.slice();
    const occupied = next[i];
    if (!occupied && id !== "architect") {
      const error = obstacle(survey(next), i, id);
      next[i] = id;
      if (error && buildOrder(next))
        return { error: rooms[id].name + " only fits at " + coord(i) + " before its neighbors. Remove one first." };
      if (error) return { error };
    }
    if (occupied && id === "architect") return { error: "Pick an empty tile for the Architect." };
    next[i] = id;
    if (occupied) {
      const { error } = layoutError(next) ?? {};
      if (error) return { error: rooms[id].name + " doesn’t fit at " + coord(i) + "." };
    }
    return { cells: next };
  }
  function takeRoom(cells, i) {
    if (i === entrance || !cells[i]) return { cells, dropped: [] };
    const next = cells.slice();
    next[i] = null;
    if (cells[i] === "architect") return { cells: next, dropped: [] };
    const active = reachable(outline(next));
    const dropped = roomsIn(next).filter((j) => !active.has(j));
    for (const j of dropped) next[j] = null;
    return { cells: next, dropped };
  }
  function buildOrder(cells) {
    const raisers = rooms.garrison.upgrades;
    for (const last of [[], raisers, ["garrison"], ["garrison", ...raisers]]) {
      const order = takeApart(cells, last);
      if (order) return order;
    }
    return null;
  }
  function takeApart(cells, first) {
    const left2 = cells.slice();
    const order = [];
    for (let count2 = roomsIn(left2).length; count2 > 0; count2--) {
      const depth = /* @__PURE__ */ new Set([entrance]);
      const board = outline(left2);
      for (const i of depth) for (const j of linked(board, i)) depth.add(j);
      if (depth.size !== count2 + 1) return null;
      const inward = [...depth].reverse();
      const next = [...inward.filter((i) => first.includes(left2[i])), ...inward].find((i) => {
        if (i === entrance) return false;
        const id = left2[i];
        left2[i] = null;
        const scene = survey(left2);
        const removable = scene.active.size === count2 && !obstacle(scene, i, id);
        if (!removable) left2[i] = id;
        return removable;
      });
      if (next === void 0) return null;
      order.push(next);
    }
    return order.reverse();
  }
  function layoutError(cells) {
    for (const id of ["sacrifice", "architect"])
      if (cells.filter((c) => c === id).length > 1) return { error: "That layout has two of " + rooms[id].name + "." };
    if (buildOrder(cells)) return null;
    const without2 = (i) => cells.map((id, j) => j === i ? null : id);
    const lab = roomsIn(cells).find((i) => cells[i] === "synth" && buildOrder(without2(i)));
    const reason = lab === void 0 ? "" : " Check the Synthflesh Lab at " + coord(lab) + ".";
    return { error: "That layout can’t be built in game." + reason };
  }

  // temple/temple-solver/encounters.mjs
  var architect = (board) => board.findIndex((c) => c?.id === "architect");
  var newEncounter = (kind3, atlasReady) => ({
    kind: kind3,
    area: "75+",
    secrets: atlasReady,
    cards: [],
    tiles: [],
    review: false
  });
  function canUseConsole({ board, run, rush, redraw, consoleUsed }) {
    return !redraw && !consoleUsed && (!!run || !rush || !board.some((c) => c?.id === "access"));
  }
  function pool(board, event) {
    if (event.kind !== "console" || !reachable(board).has(architect(board))) return [];
    if (event.area === "Present") return ["reward", "augments", "uniques"];
    return restricted.filter((id) => {
      if (biomes.includes(id)) return event.secrets;
      if (id === "access") return event.area === "75+" && !board.some((c) => c?.id === id);
      return true;
    });
  }
  var canMark = (board, i) => Number.isInteger(i) && i >= 0 && i < board.length && i !== 76 && !board[i];
  function spentCards({ cards, placed = [] }) {
    const spent = /* @__PURE__ */ new Set();
    for (const { id } of placed) spent.add(cards.findIndex((c, n) => c.id === id && !spent.has(n)));
    return spent;
  }
  function restorePlaced(saved, { cards, tiles }) {
    const placed = Array.isArray(saved) ? saved.map((p) => ({ i: p?.i, id: p?.id })) : [];
    const known = placed.every(({ i }, n) => tiles.includes(i) && placed.findIndex((p) => p.i === i) === n);
    return known && !spentCards({ cards, placed }).has(-1) ? placed : [];
  }
  function restoreEncounter(board, event) {
    if (!event || event.kind !== "console" || !Array.isArray(event.cards) || event.cards.length > 12)
      return null;
    const next = newEncounter(event.kind, event.secrets === true);
    if (["Present", "Below 75", "75+"].includes(event.area)) next.area = event.area;
    const allowed = pool(board, next);
    if (!allowed.length || event.cards.some((c) => !allowed.includes(c?.id)) || event.cards.filter((c) => c.id === "access").length > 1)
      return null;
    const groups2 = event.tiles === void 0 ? event.cards.map((c) => c.tiles) : [event.tiles];
    if (groups2.some(
      (tiles) => !Array.isArray(tiles) || tiles.length > 81 || !tiles.every((i) => canMark(board, i))
    ))
      return null;
    next.cards = event.cards.map(({ id }) => ({ id }));
    next.tiles = [...new Set(groups2.flat())];
    const placed = restorePlaced(event.placed, next);
    if (placed.length) next.placed = placed;
    next.review = event.review === true && !!next.cards.length && !!next.tiles.length && groups2.length === 1;
    if (next.review && Array.isArray(event.picks)) {
      const picks = [...new Set(event.picks.filter((i) => Number.isInteger(i) && next.cards[i]))];
      if (picks.length) next.picks = picks;
    }
    return next;
  }
  var joined = (layout) => [...reachable(layout)].filter((i) => waitsForAtziri(layout[i])).length;
  var wasted = (before, after, route) => !route.ready && joined(after) > joined(before);
  function leavesBehind(layout) {
    const active = reachable(layout);
    const open = active.has(layout.findIndex((c) => c?.id === "access"));
    return open && layout.some((c, i) => c?.along && !active.has(i));
  }
  var tooSoon = (before, after, route) => wasted(before, after, route) || leavesBehind(after) && !leavesBehind(before);
  function rushRewards(board, projected, cards, open) {
    const royal = cards.find((c) => c.card.id === "access");
    if (!royal && !projected.some((c) => c?.id === "access")) return { moves: withForest(board, projected, cards, [], open) };
    let plans = [{ board, projected, moves: [], route: bossRoute(projected), unsafe: royalAtRisk(projected), hasty: false }];
    const ordered = royal ? [royal, ...cards.filter((c) => c !== royal)] : cards;
    for (const entry of ordered) {
      const choices = entry === royal ? [] : plans.slice();
      const seen = /* @__PURE__ */ new Set();
      const { card, index } = entry;
      for (const plan of plans) {
        if (entry !== royal && plan.route.ready && !plan.unsafe) continue;
        for (const i of entry.choices) {
          if (plan.board[i]) continue;
          const moves3 = [...plan.moves, { index, card, i }];
          const key = moves3[0].i + ":" + moves3.slice(1).map((m) => m.i).sort().join();
          if (seen.has(key)) continue;
          seen.add(key);
          const current = plan.board.slice();
          const after = plan.projected.slice();
          current[i] = after[i] = card;
          const route = bossRoute(after);
          if (!route.tiles.length || !route.ready && blocksGrowth(after, open) || wasted(plan.projected, after, route)) continue;
          const unsafe = royalAtRisk(current) || royalAtRisk(after);
          choices.push({ board: current, projected: after, moves: moves3, route, unsafe, hasty: leavesBehind(after) });
        }
      }
      choices.sort(
        (a, b) => Number(a.hasty) - Number(b.hasty) || a.route.steps - b.route.steps || Number(a.route.detour) - Number(b.route.detour) || a.moves.length - b.moves.length || a.route.cost - b.route.cost || Number(b.route.target === atziriDoor) - Number(a.route.target === atziriDoor)
      );
      const safe = choices.filter((p) => !p.unsafe).slice(0, 24);
      const provisional = choices.filter((p) => p.unsafe).slice(0, 24);
      plans = safe.concat(provisional);
    }
    const best = plans.find((p) => !p.unsafe && p.route.tiles.length);
    if (!best) return { moves: withForest(board, projected, cards, [], open), noSafeSlot: !!royal };
    const moves2 = withForest(board, projected, cards, best.moves, open);
    const layout = withRewards(projected, moves2);
    const road = bossRoute(layout);
    for (const { index, card, choices } of cards) {
      if (!["reward", "gems"].includes(card.id) || moves2.some((m) => m.index === index)) continue;
      for (const i of choices) {
        if (moves2.some((m) => m.i === i) || !adj[i].some((j) => road.tiles.includes(j))) continue;
        const candidate = [...moves2, { index, card, i }];
        const after = withRewards(projected, candidate);
        if (!reachable(after).has(i) || blocksGrowth(after, open)) continue;
        if (royalAtRisk(withRewards(board, candidate)) || royalAtRisk(after)) continue;
        const route = bossRoute(after);
        if (route.cost > road.cost || routeGaps(route) > routeGaps(road) || tooSoon(layout, after, route)) continue;
        moves2.push({ index, card, i });
        break;
      }
    }
    return { moves: moves2 };
  }
  var isForest = (c) => c?.id === "Forest";
  function withForest(board, projected, cards, moves2, open) {
    const forest = cards.find(({ card: card2, index: index2 }) => isForest(card2) && !moves2.some((m) => m.index === index2));
    if (!forest || projected.some(isForest)) return moves2.slice();
    const { index, card, choices } = forest;
    const before = withRewards(projected, moves2);
    let best = { passed: true, steps: Infinity, moves: moves2.slice() };
    for (const i of choices) {
      if (i === atziriDoor || moves2.some((m) => m.i === i)) continue;
      const chosen = [...moves2, { index, card, i }];
      const [current, after] = [board, projected].map((layout) => withRewards(layout, chosen));
      const route = bossRoute(after, { along: [i] });
      if (tooSoon(before, after, route) || royalAtRisk(current) || royalAtRisk(after) || blocksGrowth(after, open)) continue;
      const passed = !reachable(after).has(i) && !companions(after).apart.includes(i);
      const steps2 = route.tiles.length ? route.steps : stepsTo(after, i);
      if (passed < best.passed || passed === best.passed && steps2 < best.steps) best = { passed, steps: steps2, moves: chosen };
    }
    return best.moves;
  }
  function withRewards(layout, moves2) {
    const next = layout.slice();
    for (const { i, card } of moves2) next[i] = card;
    return next;
  }
  function opensVault(before, after) {
    const active = reachable(before);
    return [...reachable(after)].some((i) => after[i].id === "reward" && !after[i].wanted && !active.has(i));
  }
  function preferOpenSlots(choices, board, active) {
    const walkable = reachable(withoutSealedLabs(board));
    if (walkable.size === active.size) return choices;
    const cutOff3 = (i) => adj[i].some((j) => active.has(j)) && !adj[i].some((j) => walkable.has(j));
    return choices.toSorted((a, b) => cutOff3(a) - cutOff3(b));
  }
  function farmRewards(board, projected, cards, open) {
    const key = cards.find((entry) => entry.card.id === "access");
    const saving = cards.some((entry) => entry.early);
    const withKey = (i) => i === void 0 ? projected : withRewards(projected, [{ i, card: key.card }]);
    const opens = (i) => saving && opensVault(projected, withKey(i));
    const safe = (moves2, start2) => {
      const next = withRewards(projected, moves2);
      if (saving && opensVault(start2, next)) return false;
      return !royalAtRisk(withRewards(board, moves2)) && !royalAtRisk(next) && !blocksGrowth(next, open);
    };
    let best = [];
    let bestScore = 0;
    const doors = (key?.choices ?? []).toSorted((a, b) => opens(a) - opens(b));
    for (const reserved of [...doors, void 0]) {
      if (best.length && opens(reserved)) break;
      const start2 = withKey(reserved);
      const moves2 = [];
      if (reserved !== void 0) moves2.push({ i: reserved, index: key.index, card: key.card });
      for (const { index, card, choices, early: early2, apart } of cards) {
        if (card.id === "access") continue;
        const waits = card.id === "reward" && early2;
        const next = withRewards(projected, moves2);
        const active = reachable(next);
        const isNear = (i) => adj[i].some((j) => active.has(j) || !next[j] && open.has(j));
        const near = waits ? [] : preferOpenSlots(choices.filter(isNear), next, active).map((i) => ({ index, card, i }));
        const later = apart.map((i) => ({ index, card, i, saved: waits || true }));
        const move = [...near, ...later].find((m) => !next[m.i] && safe([...moves2, m], start2));
        if (move) moves2.push(move);
      }
      if (!safe(moves2, start2)) continue;
      const score = cards.reduce((n, entry) => n * 2 + Number(moves2.some((m) => m.index === entry.index)), 0);
      if (score > bestScore) {
        best = moves2;
        bestScore = score;
      }
      if (best.length === cards.length) break;
    }
    return { moves: cards.flatMap((entry) => best.filter((m) => m.index === entry.index)) };
  }
  function routeGaps(route) {
    return route.tiles.length ? route.gaps.length + Number(route.detour) : Infinity;
  }
  function slotRank(i, replaced, active, open, next) {
    if (replaced) return replaced.card.id === "reward" ? 4 : 3;
    if (adj[i].some((j) => active.has(j))) return 0;
    return adj[i].some((j) => open.has(j) && !next[j]) ? 1 : 2;
  }
  function optionalSlot(board, projected, moves2, open, entry, rush) {
    const next = withRewards(projected, moves2);
    const active = reachable(next);
    const route = next.some((c) => c?.id === "access") ? bossRoute(next) : null;
    let best;
    const choices = rush ? entry.choices : preferOpenSlots(entry.choices, next, active);
    for (const i of choices) {
      const replaced = moves2.find((m) => m.i === i);
      if (replaced && (replaced.card.id === "access" || replaced.optional)) continue;
      const after = next.slice();
      after[i] = entry.card;
      const current = withRewards(board, moves2);
      current[i] = entry.card;
      if (royalAtRisk(current) || royalAtRisk(after) || blocksGrowth(after, open)) continue;
      if (rush && tooSoon(next, after, bossRoute(after))) continue;
      const gaps = route ? routeGaps(bossRoute(after)) : 0;
      if (route && (!Number.isFinite(gaps) || gaps > routeGaps(route))) continue;
      const rank = entry.early && opensVault(next, after) ? 3.5 : slotRank(i, replaced, active, open, next);
      if (!best || gaps < best.gaps || gaps === best.gaps && rank < best.rank)
        best = { i, gaps, rank, replaces: replaced?.card.id };
    }
    return best;
  }
  function royalChoice(board, projected, moves2, cards, open, key) {
    const chosen = moves2.filter((m) => m.optional);
    const layout = withRewards(projected, chosen);
    const automatic = cards.filter((c) => moves2.some((m) => !m.optional && m.index === c.index));
    const candidates = [key, ...automatic].map((c) => ({
      ...c,
      choices: c.choices.filter((i) => !layout[i])
    }));
    const planned = farmRewards(withRewards(board, chosen), layout, candidates, open).moves;
    const placement = planned.find((m) => m.index === key.index);
    if (!placement) return;
    const replaced = automatic.find((c) => !planned.some((m) => m.index === c.index));
    return {
      i: placement.i,
      replaces: replaced?.card.id,
      keep: [...planned.filter((m) => m !== placement), ...chosen]
    };
  }
  function optionalRewards(board, projected, base, cards, picks, open, optionalKey, rush) {
    let moves2 = base.moves;
    function suggestions() {
      const remaining = cards.filter((c) => !moves2.some((m) => m.index === c.index));
      return remaining.flatMap((entry) => {
        const { card, index } = entry;
        const choice = card.id === "access" ? optionalKey && royalChoice(board, projected, moves2, cards, open, entry) : optionalSlot(board, projected, moves2, open, entry, rush);
        if (!choice || choice.replaces === card.id) return [];
        const move = {
          index,
          i: choice.i,
          card: { ...card, wanted: true },
          optional: true,
          replaces: choice.replaces
        };
        return [{ move, keep: choice.keep ?? moves2.filter((m) => m.i !== choice.i) }];
      });
    }
    let optional = suggestions();
    for (const index of picks) {
      const choice = optional.find((c) => c.move.index === index);
      if (!choice) continue;
      moves2 = choice.keep.concat(choice.move);
      optional = suggestions();
    }
    return { ...base, board: withRewards(board, moves2), moves: moves2, optional: optional.map((c) => c.move) };
  }
  var placedRooms = (placed = []) => placed.map(({ i, id }) => ({ i, card: tile(id) }));
  var withPlaced = (board, { placed }) => withRewards(board, placedRooms(placed));
  function planEncounter(state) {
    const { board, encounter, atlasReady, rush } = state;
    const rules = { ...atlasRules(state), layout: layoutOf(state) };
    const solve2 = (event) => encounterPlan(board, event, atlasReady, rush, rules);
    const { placed = [] } = encounter;
    const whole = solve2({ ...encounter, placed: [] });
    const isPlaced = (m) => placed.some((p) => p.i === m.i && p.id === m.card.id);
    const moves2 = whole.moves.filter((m) => !isPlaced(m));
    return moves2.length + placed.length === whole.moves.length ? { ...whole, moves: moves2 } : solve2(encounter);
  }
  function stepsFrom(board, active) {
    const steps2 = new Map([...active].map((i) => [i, 0]));
    for (const [i, n] of steps2) for (const j of adj[i]) if (!board[j] && !steps2.has(j)) steps2.set(j, n + 1);
    return (i) => steps2.get(i) ?? 99;
  }
  function encounterPlan(board, event, atlasReady, rush = false, rules = atlasRules({ atlasReady })) {
    const allowed = pool(board, event);
    const spent = spentCards(event);
    const standing = withPlaced(board, event);
    const slots = [...new Set(event.tiles)].filter((i) => canMark(standing, i));
    const projected = withPlaced(afterRun(board, { ...rules, architectDefeated: event.area !== "Present" }).board, event);
    const active = reachable(projected);
    const open = growthTiles(projected, active);
    const reserved = rules.snake ? findSnake(projected).arms.flatMap(wayAhead) : [];
    const kept = rules.layout && layoutStatus(projected, rules.layout);
    const isPlanned = (i) => reserved.includes(i) || !!kept?.landing.has(i) || !!rules.layout?.[i];
    const steps2 = stepsFrom(projected, active);
    const farthest = slots.filter((i) => !isPlanned(i)).sort((a, b) => steps2(b) - steps2(a));
    const apart = rules.snake || rules.layout ? farthest : [];
    const limit = vaultLimit(rules);
    const early2 = chestRarity(projected, rules, active) < limit && limit;
    const priority = atlasReady ? ["reward", "gems", "access"] : ["access", "reward", "gems"];
    const rank = (id) => priority.includes(id) ? priority.indexOf(id) : priority.length;
    const cards = event.cards.flatMap(({ id }, index) => {
      if (spent.has(index) || !allowed.includes(id)) return [];
      if (id === "access" && event.cards.findIndex((c) => c.id === id) !== index) return [];
      const score = (i) => {
        const near = adj[i].filter((j) => active.has(j));
        return (isPlanned(i) ? -60 : 0) + (id === "access" && i === atziriDoor ? 120 : 0) + (near.length ? 100 - near.length : 0) + (id === "access" ? 12 - Math.floor(i / 9) - Math.abs(i % 9 - 4) : 0);
      };
      const choices = slots.slice().sort((a, b) => score(b) - score(a));
      return [{ index, card: tile(id), choices, early: early2, apart }];
    }).sort((a, b) => rank(a.card.id) - rank(b.card.id));
    const optionalKey = atlasReady && !rush;
    const base = rush ? rushRewards(
      standing,
      projected,
      cards.filter((c) => c.card.id !== "uniques"),
      open
    ) : farmRewards(
      standing,
      projected,
      cards.filter((c) => priority.includes(c.card.id) && !(optionalKey && c.card.id === "access")),
      open
    );
    return optionalRewards(standing, projected, base, cards, event.picks ?? [], open, optionalKey, rush);
  }

  // temple/temple-solver/chain.mjs
  var mostTiers = 4;
  var chamberTier = 3;
  var mostCopies = 6;
  var finished = {
    garrison: [4, 4, 4, 3],
    legion: [4, 4, 4, 3],
    commander: [3, 3, 3],
    armoury: [4, 4, 3, 3, 3, 2],
    smithy: [3, 3, 3, 3, 3],
    golem: [2, 2, 2, 2],
    spymaster: [2, 2],
    alchemy: [3, 3],
    thaumaturge: [2, 2],
    corruption: [4, 3],
    sacrifice: [4]
  };
  var [left, center, right] = [39, 40, 41];
  var empty = () => Array(81).fill(null);
  var asNeighbor = (id) => tile(id, id === "sacrifice" ? chamberTier : minimum(id));
  var between = /* @__PURE__ */ new Map();
  function roomBetween(before, id, after) {
    const key = [before, id, after].join();
    if (!between.has(key)) {
      const board = empty();
      if (before) board[left] = asNeighbor(before);
      if (after) board[right] = asNeighbor(after);
      const room2 = place(board, center, tile(id, minimum(id)), mostTiers)[center];
      between.set(key, { id: room2.id, t: id === "sacrifice" ? mostTiers : Math.min(mostTiers, room2.t + 1) });
    }
    return between.get(key);
  }
  var roomsInRow = (ids) => ids.flatMap((id, k) => id === "path" ? [] : [roomBetween(ids[k - 1], id, ids[k + 1])]);
  var spots2 = adj.flatMap((_, i) => (i + Math.floor(i / 9)) % 2 ? [i] : []).concat(
    adj.flatMap((_, i) => (i + Math.floor(i / 9)) % 2 ? [] : [i])
  );
  function worthOf(rooms2, rules) {
    const board = empty();
    rooms2.forEach(({ id, t }, n) => board[spots2[n]] = tile(id, t));
    return farmValue(board, new Set(spots2.slice(0, rooms2.length)), rules);
  }
  function roomPrices(board, arms, rules) {
    const snake = arms.flatMap(builtTiles).map((i) => board[i]);
    const known = /* @__PURE__ */ new Map();
    const others = (kind3) => Object.entries(finished).flatMap(([id, tiers2]) => id === kind3 ? [] : tiers2.map((t) => ({ id, t })));
    return ({ id, t }) => {
      const key = id + t;
      if (!known.has(key)) {
        const rest = [...others(id), ...snake.filter((c) => c.id === id).slice(0, mostCopies)];
        known.set(key, worthOf([...rest, { id, t }], rules) - worthOf(rest, rules));
      }
      return known.get(key);
    };
  }
  var worthInRow = (ids, price) => roomsInRow(ids).reduce((sum, room2) => sum + price(room2), 0);
  var gainAfter = (end, id, price) => worthInRow([...end, id], price) - worthInRow(end, price);

  // temple/temple-solver/detour.mjs
  var [leastGain2, handCard, storedCard] = [20, 2, 6];
  var oldGoesFirst = 0.7;
  var mostTries = 40;
  var fits2 = (id) => snakeRooms.has(id) && id !== "sacrifice";
  var joins = (a, b) => connects(tile(a), tile(b));
  var kinds = (steps2) => steps2.filter(({ id }, k) => steps2.findIndex((step) => step.id === id) === k);
  function* waysAround(from, to, view, way = []) {
    const { b, snake, cards } = view;
    const at = way.at(-1)?.i ?? from;
    const before = way.at(-1)?.id ?? b[from].id;
    for (const i of adj[at]) {
      const room2 = b[i];
      if (snake.has(i) || way.some((step) => step.i === i) || room2 && !fits2(room2.id)) continue;
      const last = adj[i].includes(to);
      const unused = () => kinds(cards.filter(({ n }) => way.every((step) => step.n !== n)));
      for (const { id, n } of room2 ? [{ id: room2.id }] : unused()) {
        if (!joins(before, id)) continue;
        const next = [...way, { i, id, n }];
        if (last && joins(id, b[to].id)) yield next;
        if (!last && next.length < longestWay) yield* waysAround(from, to, view, next);
      }
    }
  }
  function around({ arm, at, old, way }) {
    const tiles = arm.tiles.toSpliced(at, old.length, ...way.map(({ i }) => i));
    return { ...arm, tiles, built: arm.built - old.length + way.length };
  }
  function lay(turn, way, cards, put2) {
    let next = turn;
    for (const { i, n } of way) {
      if (n === void 0) continue;
      const near = adj[i].filter((j) => next.active.has(j));
      next = near.length && eligible(next.b, i, cards[n], near, next.active) && put2(next, n, i);
      if (!next) return null;
    }
    return next;
  }
  function addDetour(turn, arms, { cards, price, put: put2 }) {
    const { b, active, left: left2 } = turn;
    const snake = new Set(arms.flatMap(builtTiles));
    const loose = new Set(looseTiles(b, active));
    const choices = left2.map((n) => ({ id: cards[n].id, n })).filter(({ id }) => fits2(id));
    const found = [];
    for (const arm of arms) {
      const tiles = builtTiles(arm);
      const id = (i) => b[i].id;
      for (let k = 0; k + 2 < tiles.length; k++)
        for (let end = k + 2; end < tiles.length && end <= k + 1 + mostReplaced; end++) {
          const old = tiles.slice(k + 1, end);
          const [before, after] = [tiles.slice(Math.max(0, k - 1), k + 1).map(id), tiles.slice(end, end + 2).map(id)];
          const row = (between2) => worthInRow([...before, ...between2, ...after], price);
          const now = row(old.map(id));
          for (const way of waysAround(tiles[k], tiles[end], { b, snake, cards: choices })) {
            const more = row(way.map((step) => step.id)) - now;
            const spent = way.filter(({ n }) => n !== void 0);
            const cost = spent.reduce((sum, { n }) => sum + (cards[n].source ? storedCard : handCard), 0);
            const gain = oldGoesFirst * old.length * more / (old.length + way.length) - cost;
            if (spent.length && more > leastGain2 && gain > 0) found.push({ gain, way, old, arm, at: k + 1 });
          }
        }
    }
    function opens({ b: next }, { way, old }) {
      const own = [...snake].filter((i) => !old.includes(i)).concat(way.map(({ i }) => i));
      const gone = looseTiles(next, reachable(next)).filter((i) => old.includes(i) && b[i].id !== "sacrifice");
      return gone.some((i) => {
        const after = next.with(i, null);
        return !looseTiles(after, reachable(after)).some((j) => own.includes(j) && !loose.has(j));
      });
    }
    for (const pick of found.toSorted((x, y) => y.gain - x.gain).slice(0, mostTries))
      for (const way of [pick.way, pick.way.toReversed()]) {
        const next = lay(turn, way, cards, put2);
        if (next && opens(next, pick))
          return { turn: next, arms: arms.map((arm) => arm === pick.arm ? around(pick) : arm) };
      }
    return { turn, arms };
  }

  // temple/temple-solver/snake-plan.mjs
  var [snakeTile, lostTile, bridgeCard] = [60, 160, 120];
  var [lootShare, sideRisk] = [0.5, 4];
  var [openSpot, enoughSpots] = [4, 12];
  var [mostWorse, storedCard2] = [40, 8];
  var fullHand = 4;
  var mostTries2 = 600;
  var opening = (b, left2 = []) => ({ b, active: reachable(b), left: left2, moves: [] });
  var highest = (list, key) => list.reduce((a, b) => a && a[key] >= b[key] ? a : b, null);
  var grown = (arms, arm) => arms.map((a) => a === arm ? { ...a, built: a.built + 1 } : a);
  function firstOfEach(left2, cards) {
    const seen = /* @__PURE__ */ new Set();
    return left2.filter((n) => {
      const key = cards[n].id + cards[n].mask;
      return !seen.has(key) && seen.add(key);
    });
  }
  function put(turn, cards, n, i, cap) {
    const b = place(turn.b, i, cards[n], cap);
    if (sealsLab(turn.b, b, i)) return null;
    const active = reachable(b);
    if (active.size <= turn.active.size || royalAtRisk(b, active)) return null;
    if (!hasPathOpening(b, active) && hasPathOpening(turn.b, turn.active)) return null;
    return { b, active, left: turn.left.filter((m) => m !== n), moves: [...turn.moves, { index: n, i }] };
  }
  var cutOff = ({ b, active }) => disconnected(b, active).filter((i) => b[i].id !== "path");
  function stepsAway(board, goals) {
    const steps2 = new Map(goals.map((i) => [i, 0]));
    for (const [i, n] of steps2) for (const j of adj[i]) if (!board[j] && !steps2.has(j)) steps2.set(j, n + 1);
    return steps2;
  }
  function bridge(turn, lost, cards, rules) {
    const steps2 = stepsAway(turn.b, lost);
    const found = [];
    let tries = 0;
    function search3(at, most, last) {
      const next = [...options(at.b, at.active)].filter(([i]) => last === void 0 || adj[last].includes(i));
      const picks = firstOfEach(at.left, cards).flatMap(
        (n) => next.flatMap(([i, near]) => {
          const left2 = steps2.get(i) ?? Infinity;
          return left2 <= most && eligible(at.b, i, cards[n], near, at.active) ? [{ n, i, left: left2 }] : [];
        })
      );
      for (const { n, i, left: left2 } of picks.toSorted((a, b) => a.left - b.left)) {
        if (++tries > mostTries2) return;
        const placed = put(at, cards, n, i, rules.cap);
        if (placed && lost.some((j) => placed.active.has(j))) found.push(placed);
        else if (placed && left2 > 1) search3(placed, left2 - 1, i);
      }
    }
    search3(turn, turn.left.length);
    const rated = found.map((next) => {
      const { arms, complete } = findSnake(next.b);
      const length = arms.flatMap(builtTiles).length + Number(complete);
      const spent = bridgeCard * next.moves.length;
      return { next, worth: snakeTile * length + farmValue(next.b, next.active, rules) - spent };
    });
    return highest(rated, "worth")?.next;
  }
  function reconnect(turn, cards, rules) {
    const lost = cutOff(turn);
    const joined3 = lost.length > 0 && bridge(turn, lost, cards, rules);
    return joined3 ? reconnect(joined3, cards, rules) : turn;
  }
  function nextRooms(turn, arms, { cards, price, cap }) {
    return arms.flatMap((arm) => {
      const i = arm.tiles[arm.built];
      if (i === void 0 || turn.b[i]) return [];
      const before = arm.tiles[arm.built - 1] ?? arm.from;
      const near = adj[i].filter((j) => turn.active.has(j));
      const end = builtTiles(arm).slice(-2).map((j) => turn.b[j].id);
      return firstOfEach(turn.left, cards).flatMap((n) => {
        const card = cards[n];
        if (!snakeRooms.has(card.id) || !connects(card, turn.b[before], i, before)) return [];
        if (!eligible(turn.b, i, card, near, turn.active)) return [];
        const next = put(turn, cards, n, i, cap);
        return next ? [{ arm, i, id: card.id, next, gain: gainAfter(end, card.id, price) }] : [];
      });
    });
  }
  function growSnake(turn, arms, view) {
    const pick = highest(nextRooms(turn, arms, view), "gain");
    return pick ? growSnake(pick.next, grown(arms, pick.arm), view) : { turn, arms };
  }
  var shortcuts = (b, arms) => arms.flatMap(
    (arm) => builtTiles(arm).filter((i, k, tiles) => k > 0 && reachable(b.with(tiles[k - 1], null)).has(i))
  ).length;
  function sideStakes(board, arms, rules) {
    const snake = new Set(arms.flatMap(builtTiles));
    return stakesOf(opening(board), rules, (i, c) => !snake.has(i) && snakeRooms.has(c.id));
  }
  function outlook(arms, stakes, rules) {
    const snake = new Set(arms.flatMap(builtTiles));
    const reserved = new Set(arms.flatMap(wayAhead));
    const limit = vaultLimit(rules);
    function openSpots({ b, active }) {
      const spots3 = /* @__PURE__ */ new Set();
      for (const i of active)
        if (b[i].id === "path" && !b[i].converted) {
          for (const j of adj[i]) if (!b[j] && !reserved.has(j)) spots3.add(j);
        }
      return spots3.size;
    }
    const worth = (turn) => lootShare * farmValue(turn.b, turn.active, rules) + rewardGain(turn.b, turn.active, rules, limit) - sideRisk * riskOf(turn, stakes) - lostTile * expectedLoss(turn, (i) => snake.has(i)) + openSpot * Math.min(enoughSpots, openSpots(turn));
    return { reserved, worth };
  }
  function addSideRooms2(turn, view) {
    const { cards, arms, reserved, worth, cap, useStored } = view;
    const now = worth(turn);
    const rings = shortcuts(turn.b, arms);
    const picks = firstOfEach(turn.left, cards).flatMap((n) => {
      const card = cards[n];
      if (card.source && !useStored) return [];
      return [...options(turn.b, turn.active)].flatMap(([i, near]) => {
        if (reserved.has(i) || card.id !== "path" && roadTiles.includes(i)) return [];
        if (!eligible(turn.b, i, card, near, turn.active)) return [];
        const next = put(turn, cards, n, i, cap);
        if (!next || linked(next.b, i).length > 1 && shortcuts(next.b, arms) > rings) return [];
        return [{ next, total: worth(next) - (card.source ? storedCard2 : 0) }];
      });
    });
    const pick = highest(picks, "total");
    return pick && pick.total > now - mostWorse ? addSideRooms2(pick.next, view) : turn;
  }
  function planSnake(state, layout) {
    const { hand, inventory, farm } = state;
    const rules = atlasRules(state);
    const { cap } = rules;
    const cards = turnCards(hand, inventory);
    const playable = cards.flatMap((c, n) => offered.includes(c.id) ? [n] : []);
    const board = markSpentUpgrades(state.board);
    const start2 = reconnect(opening(board, playable), cards, rules);
    const { boss, arms: found } = start2.moves.length ? findSnake(start2.b) : layout;
    const price = roomPrices(start2.b, found, rules);
    const longer = growSnake(start2, found, { cards, price, cap });
    const canPut = (next, n, i) => put(next, cards, n, i, cap);
    const { turn, arms } = addDetour(longer.turn, longer.arms, { cards, price, put: canPut });
    const grew = turn.moves.length > 0;
    const useStored = isCrowded(inventory, cards, turn.moves);
    const view = { ...outlook(arms, sideStakes(start2.b, arms, rules), rules), cards, arms, cap, useStored };
    const { b, moves: moves2, left: left2 } = addSideRooms2(turn, view);
    const cells = cellsOf(b, { arms, boss });
    const placed = b.slice();
    const spend = [];
    for (const { index, i } of moves2) {
      if (cards[index].source) spend.push({ n: cards[index].source - 1, i });
      placed[i] = tile(placed[i].id, placed[i].t, placed[i].mask);
    }
    const skipped = left2.filter((n) => n < hand.length);
    const plan = {
      board: placed,
      cards,
      moves: moves2,
      cells,
      noPlacement: false,
      extension: void 0,
      skipped,
      reroll: false,
      spend
    };
    const canReroll = inventory.includes("reroll") && !rules.skipReroll && !state.skipReroll;
    const canGrow2 = arms.some(({ tiles, built }) => tiles[built] !== void 0 && !b[tiles[built]]);
    if (canReroll && canGrow2 && !grew && !spend.length && hand.length >= fullHand)
      return { ...plan, board, moves: [], skipped: [...hand.keys()], reroll: true };
    return finishPlacements(plan, inventory, farm, { ...rules, layout: cells });
  }
  function openWay(board, draw) {
    const { arms, boss } = findSnake(board);
    const active = reachable(board);
    const snake = arms.flatMap(builtTiles);
    const way = new Set(arms.flatMap(({ tiles, built }) => tiles.slice(built)));
    const onTheWay = (i) => ![boss, entrance, ...snake].includes(i) && (way.has(i) || adj[i].some((j) => way.has(j)));
    const obstacles = [...active].filter(onTheWay);
    const stuck = arms.filter((arm) => arm.built && arm.built < arm.tiles.length && !draw(board, [arm]).length);
    for (const i of obstacles.length ? obstacles : stuck.map((arm) => builtTiles(arm).at(-1))) {
      const next = board.with(i, null);
      const reach = reachable(next);
      const hangsOn = (j) => j !== boss && active.has(j) && !reach.has(j);
      if (snake.every((j) => j === i || reach.has(j))) return openWay(next.map((c, j) => hangsOn(j) ? null : c), draw);
    }
    return board;
  }
  function futureSnake({ board, used, architectDefeated }, rules) {
    const steps2 = [];
    const now = afterRun(board, { ...rules, used, architectDefeated }).board;
    const draw = (b, arms, price = () => 0) => nextRooms(opening(b, [...possibleDraws.keys()]), arms, { cards: possibleDraws, price, cap: rules.cap });
    const goesOn = ({ arm, next }) => arm.built + 1 === arm.tiles.length || draw(next.b, [{ ...arm, built: arm.built + 1 }]).length > 0;
    function build(b, arms = findSnake(b).arms, done = steps2.length) {
      const picks = draw(b, arms, roomPrices(b, arms, rules));
      const pick = highest(picks.filter(goesOn), "gain") ?? highest(picks, "gain");
      if (!pick) return steps2.length > done ? build(b) : b;
      steps2.push({ index: steps2.length, i: pick.i, card: tile(pick.id) });
      return build(pick.next.b, grown(arms, pick.arm), done);
    }
    const kept = build(now);
    if (findSnake(kept).complete) return { board: kept, steps: steps2 };
    steps2.length = 0;
    return { board: build(openWay(now, draw)), steps: steps2 };
  }
  function snakeGains(board, { arms }, rules) {
    const turn = opening(board, [...roomCards.keys()]);
    const price = roomPrices(board, arms, rules);
    return nextRooms(turn, arms, { cards: roomCards, price, cap: rules.cap }).map(({ id, i, gain }) => ({
      id,
      i,
      gain: snakeTile + gain
    }));
  }
  function canGrow(b, arm) {
    const i = arm.tiles[arm.built];
    const before = arm.tiles[arm.built - 1] ?? arm.from;
    return i !== void 0 && !b[i] && !adj[i].some((j) => j !== before && b[j]?.id === "path");
  }
  function snakeJudge(board, rules) {
    const { arms } = findSnake(board);
    const stakes = sideStakes(board, arms, rules);
    function total(b) {
      const found = findSnake(b);
      const rooms2 = found.arms.flatMap(builtTiles).filter((i) => b[i].id !== "path").length;
      const growing = found.arms.filter((arm) => canGrow(b, arm)).length;
      return outlook(found.arms, stakes, rules).worth(opening(b)) + snakeTile * (rooms2 + growing);
    }
    const reserved = arms.flatMap(wayAhead);
    const now = total(board);
    const lift = (next) => total(next) - now;
    return {
      lift,
      gain: (next) => lowersTier(board, next) ? 0 : lift(next),
      spare: (i) => board[i].id === "path",
      open: (i) => !reserved.includes(i)
    };
  }

  // temple/temple-solver/planner.mjs
  var readyWorth = [11, 6, 3, 1.5];
  var roomWorth = 110;
  var lostLab = 130;
  var sealedTile = 60;
  var cutOff2 = 120;
  var [freePaths, pathCost] = [16, 5];
  var pathShare = 1 / 3;
  var [shortlist, width] = [40, 9];
  var steps = Array.from({ length: 14 }, (_, n) => 0.62 ** n);
  function supports(from, id) {
    if (from === "path") return true;
    if (id === "path") return false;
    return rooms[id].upgrades.includes(from) || rooms[from].upgrades.includes(id) || [from, id].includes("garrison");
  }
  function goalFor(board, { cells, moveBoss, keepHome }) {
    const { wanted: tiles, boss, home, ...status } = layoutStatus(board, cells);
    const landing = keepHome ? status.landing : /* @__PURE__ */ new Set();
    const order = buildOrder(cells);
    const wanted = order ?? tiles;
    const rank = new Map(wanted.map((i, n) => [i, n]));
    const feeds = new Map(
      wanted.map((i) => [
        i,
        adj[i].filter((j) => cells[j] && cells[j] !== "architect" && supports(cells[j], cells[i]) && connects(tile(cells[i]), tile(cells[j]), i, j))
      ])
    );
    const exits = new Map(
      wanted.filter((i) => cells[i] === "path").map((i) => [i, adj[i].reduce((mask, j) => mask | (cells[j] === "generator" ? direction(i, j) : 0), 0)])
    );
    const later = (i) => landing.has(i);
    const ending = boss >= 0 && boss === home ? adj[home].flatMap((i) => cells[i] ? adj[i] : [i]) : [];
    const aside = (i) => !cells[i] && ending.includes(i);
    return {
      cells,
      wanted,
      landing,
      later,
      aside,
      rank,
      feeds,
      exits,
      boss,
      home,
      moveBoss,
      buildable: !!order
    };
  }
  function roadCosts(b, active, { cells, landing }) {
    const cost = new Float64Array(81).fill(Infinity);
    const queue = [];
    for (const i of active) if (pathAnchor(b[i])) queue.push(i), cost[i] = 0;
    for (let n = 0; n < queue.length; n++) {
      const i = queue[n];
      for (const j of adj[i]) {
        if (b[j]) continue;
        const next = cost[i] + (cells[j] && cells[j] !== "path" ? 2.6 : landing.has(j) ? 1.6 : 1);
        if (next >= cost[j]) continue;
        cost[j] = next;
        queue.push(j);
      }
    }
    return cost;
  }
  function reachCosts(b, active, goal) {
    const { cells, wanted, feeds, later } = goal;
    const road = roadCosts(b, active, goal);
    const reach = new Float64Array(81).fill(Infinity);
    const missing = wanted.filter((i) => !b[i]);
    for (const i of missing) {
      const id = cells[i];
      const near = adj[i].filter((j) => active.has(j));
      if (near.length && eligible(b, i, tile(id), near, active)) reach[i] = 0;
      else if (id === "path") reach[i] = Number.isFinite(road[i]) ? Math.max(0, road[i] - 1) : Infinity;
      else for (const j of adj[i]) if (!b[j] && road[j] < reach[i]) reach[i] = road[j];
    }
    for (let moved = true; moved; ) {
      moved = false;
      for (const i of missing)
        for (const j of feeds.get(i))
          if (!b[j] && !later(j) && reach[j] + 1.6 < reach[i]) {
            reach[i] = reach[j] + 1.6;
            moved = true;
          }
    }
    return { reach, road, missing };
  }
  function tiersBlockingLab(b, cells, i) {
    if (cells[i] !== "synth") return 0;
    return Math.max(...adj[i].map((j) => cells[j] === "garrison" && b[j]?.id === "garrison" ? b[j].t - 1 : 0));
  }
  function sealedOff(b, { cells, feeds }, i) {
    if (cells[i] === "path") return false;
    const fits3 = (board) => {
      const near = adj[i].filter((j) => board[j]);
      return !near.length || eligible(board, i, tile(cells[i]), near, new Set(near));
    };
    const open = feeds.get(i).filter((j) => !b[j]);
    if (open.length > 1 || fits3(b)) return false;
    if (!open.length) return true;
    const next = b.slice();
    next[open[0]] = tile(cells[open[0]]);
    return !fits3(next);
  }
  function appraise(state, goal) {
    const { b, active } = state;
    const { cells, wanted, later, boss, moveBoss } = goal;
    const { reach, road, missing } = reachCosts(b, active, goal);
    const ready = {};
    const extraPaths = b.filter((c, i) => c?.id === "path" && cells[i] !== "path").length;
    const cut = wanted.filter((i) => !active.has(i) && isMatch(cells[i], b[i]));
    let score = -26 * state.stored - pathCost * Math.max(0, extraPaths - freePaths) - cutOff2 * cut.length;
    for (const i of wanted) {
      const c = b[i];
      if (!c || cut.includes(i)) continue;
      if (!isMatch(cells[i], c)) score -= c.id === "path" ? 7 : 30;
      else score += 90 + (adj[i].some((j) => cells[j] && isMatch(cells[j], b[j]) && connects(c, b[j], i, j)) ? 10 : 0);
    }
    for (const i of missing) {
      if (later(i)) continue;
      if (goal.buildable) score -= lostLab * tiersBlockingLab(b, cells, i) + sealedTile * sealedOff(b, goal, i);
      if (reach[i] > 0) score += Number.isFinite(reach[i]) ? 7 * steps[Math.min(13, Math.round(reach[i]))] : -45;
      else (ready[cells[i]] ??= []).push(i);
    }
    for (const found of Object.values(ready)) found.forEach((_, n) => score += readyWorth[n] ?? 0.5);
    if (moveBoss && !active.has(boss)) {
      const gap = Math.min(...adj[boss].map((j) => b[j] ? Infinity : road[j]));
      score += Number.isFinite(gap) ? 60 * steps[Math.min(13, Math.round(gap))] : 0;
    } else if (moveBoss) score += 95;
    else if (boss >= 0 && active.has(boss) && boss !== goal.home) score -= 25;
    state.reach = reach;
    state.road = road;
    state.cut = cut;
    return score;
  }
  function grow(state, card, index, i, goal, cap) {
    const b = place(state.b, i, card, cap);
    const active = reachable(b);
    if (!active.has(i) || royalAtRisk(b, active)) return null;
    for (const j of state.active) if (!active.has(j)) return null;
    const shortcut = goal.cells[i] !== card.id && state.active.has(goal.boss);
    if (shortcut && stepsTo2(b, goal.boss) < stepsTo2(state.b, goal.boss)) return null;
    const next = {
      b,
      active,
      remaining: state.remaining.filter((n) => n !== index),
      moves: [...state.moves, { index, i }],
      stored: state.stored + Number(!!card.source && !card.idle)
    };
    next.score = appraise(next, goal);
    return next;
  }
  function brokenAt({ b, active, cut }, cells, i, near) {
    return adj[i].some((j) => cut.includes(j)) && !eligible(b, i, tile(cells[i]), near, active);
  }
  function targetMoves(state, cards, goal, cap) {
    const { b, active, reach, road, cut } = state;
    const { cells, later, exits, wanted } = goal;
    const seen = /* @__PURE__ */ new Set();
    const next = [];
    const frontier = options(b, active);
    const missing = wanted.filter((i) => !b[i] && !later(i) && reach[i] > 0 && Number.isFinite(reach[i]));
    const needs = missing.concat(cut);
    for (const index of state.remaining) {
      const card = cards[index];
      const key = card.id + card.mask;
      if (seen.has(key)) continue;
      seen.add(key);
      const spots3 = [];
      for (const [i, near] of frontier) {
        const wants = cells[i];
        const standsIn = wants && wants !== card.id && card.id !== "path";
        if (later(i) || goal.aside(i) && !cut.length || standsIn && !brokenAt(state, cells, i, near)) continue;
        if (wants === card.id) {
          const exit = exits.get(i) ?? 0;
          if ((card.mask & exit) === exit && eligible(b, i, card, near, active)) spots3.push([i, -100]);
        } else if (standsIn) {
          if (eligible(b, i, card, near, active)) spots3.push([i, 0]);
        } else if (card.id === "path" && road[i] <= 2.6 && eligible(b, i, card, near, active)) {
          const pull = needs.reduce((sum, j) => {
            const away = Math.abs(j % 9 - i % 9) + Math.abs(Math.floor(j / 9) - Math.floor(i / 9));
            return sum - steps[Math.min(13, away)];
          }, goal.moveBoss && adj[i].includes(goal.boss) ? -3 : 0);
          spots3.push([i, pull + (wants ? 1.5 : 0)]);
        }
      }
      spots3.sort((x, y) => x[1] - y[1] || (goal.rank.get(x[0]) ?? 99) - (goal.rank.get(y[0]) ?? 99));
      for (const [i] of spots3.slice(0, card.id === "path" ? 4 : 3)) {
        const grown2 = grow(state, card, index, i, goal, cap);
        if (grown2) next.push(grown2);
      }
    }
    return next;
  }
  function outlook2(state, goal) {
    const isOwn = (i) => isMatch(goal.cells[i], state.b[i]);
    return state.outlook ??= state.score - roomWorth * expectedLoss(state, isOwn);
  }
  function exposesSpy({ b, active, moves: moves2 }, cap) {
    return vulnerableSpies(b, active, cap).some((i) => moves2.some((m) => m.i === i));
  }
  function endangersLab(before, { b, active }) {
    return [...active].some(
      (i) => b[i].id === "alchemy" && b[i].t > 2 && before[i]?.t < 3 && linked(b, i).length > 1
    );
  }
  function fillLayout(state, cards, goal, cap) {
    const fits3 = (s) => {
      const { index, i } = s.moves.at(-1);
      if (cards[index].source || cards[index].id !== goal.cells[i]) return false;
      return s.score > state.score && !exposesSpy(s, cap);
    };
    const [next] = targetMoves(state, cards, goal, cap).filter(fits3).sort((x, y) => outlook2(y, goal) - outlook2(x, goal));
    return next ? fillLayout(next, cards, goal, cap) : state;
  }
  function stepsTo2(b, to) {
    const depth = /* @__PURE__ */ new Map([[entrance, 0]]);
    for (const [i, d] of depth) for (const j of linked(b, i)) if (!depth.has(j)) depth.set(j, d + 1);
    return depth.get(to) ?? 0;
  }
  function addSpares(state, cards, goal, cap, rules) {
    const worth = worthIn(goal, rules);
    function add(best, indexes) {
      let most = worth(best);
      let pick;
      for (const index of indexes)
        for (const [i, near] of options(best.b, best.active)) {
          if (goal.cells[i] || goal.landing.has(i) || goal.aside(i) && !best.cut.length) continue;
          if (!eligible(best.b, i, cards[index], near, best.active)) continue;
          const next2 = grow(best, cards[index], index, i, goal, cap);
          if (!next2 || next2.score < best.score - 1 || endangersLab(best.b, next2)) continue;
          const total = worth(next2);
          if (total <= most) continue;
          most = total;
          pick = next2;
        }
      if (!pick) return best;
      const next = fillLayout(pick, cards, goal, cap);
      return add(next, next.remaining.filter((n) => indexes.includes(n)));
    }
    const kept = ["sacrifice", "spymaster"];
    const free = ({ source, idle, id }) => (!source || idle) && !kept.includes(id);
    const spare = ({ remaining }) => remaining.filter((n) => free(cards[n]));
    const rooms2 = add(state, spare(state).filter((n) => cards[n].id !== "path"));
    return add(rooms2, spare(rooms2).filter((n) => cards[n].id === "path"));
  }
  function releaseStored({ b, moves: moves2, remaining }, cards, inventory, cells) {
    const needed = isCrowded(inventory, cards, moves2) ? {} : layoutSupply(b, cells);
    const seen = {};
    return cards.map((card, n) => {
      if (!card.source || !remaining.includes(n)) return card;
      seen[card.id] = (seen[card.id] ?? 0) + 1;
      return { ...card, idle: seen[card.id] > (needed[card.id] ?? 0) };
    });
  }
  function wantsReroll(state, hand, inventory, goal, rules) {
    if (rules.skipReroll || !inventory.includes("reroll")) return false;
    const left2 = state.remaining.filter((n) => n < hand.length).length;
    if (!left2) return false;
    const { cells, wanted, later } = goal;
    const useful = new Set(wanted.filter((i) => !state.b[i] && !later(i) && state.reach[i] === 0).map((i) => cells[i]));
    const paths2 = wanted.some(
      (i) => !state.b[i] && !later(i) && state.reach[i] < 3 && (state.reach[i] > 0 || cells[i] === "path")
    );
    const kinds2 = [...useful].filter((id) => id !== "path").length / (offered.length - 1);
    const chance2 = pathShare * Number(paths2) + (1 - pathShare) * kinds2;
    return 1 - (1 - chance2) ** left2 > (left2 > 1 ? 0.55 : 0.7);
  }
  function opening2(board, remaining, goal) {
    const state = { b: board, active: reachable(board), remaining, moves: [], stored: 0 };
    state.score = appraise(state, goal);
    return state;
  }
  function worthIn(goal, rules) {
    const limit = vaultLimit({ ...rules, layout: goal.cells });
    return (state) => {
      const { b, active } = state;
      return outlook2(state, goal) + lootValue(totals(b, active, rules)) + rewardGain(b, active, rules, limit);
    };
  }
  function layoutWorth(board, layout, rules) {
    const goal = goalFor(board, layout);
    const worth = worthIn(goal, rules);
    return (next) => worth(opening2(next, [], goal));
  }
  function layoutGains(board, layout, rules) {
    const goal = goalFor(board, layout);
    const worth = worthIn(goal, rules);
    const start2 = opening2(board, [...roomCards.keys()], goal);
    return targetMoves(start2, roomCards, goal, rules.cap).flatMap((next) => {
      const { index, i } = next.moves[0];
      const { id } = roomCards[index];
      return goal.cells[i] === id ? [{ id, i, gain: worth(next) - worth(start2) }] : [];
    });
  }
  function search2(board, cards, playable, goal, cap) {
    const doors = [...goal.exits].filter(([i, exit]) => exit && !board[i]);
    const uses = ({ id, mask }) => id === "path" ? doors.filter(([, exit]) => (mask & exit) === exit).length : 0;
    const remaining = playable.slice().sort((x, y) => uses(cards[x]) - uses(cards[y]));
    let best = opening2(board, remaining, goal);
    let beam = [best];
    for (let depth = 0; depth < cards.length && beam.length; depth++) {
      const seen = /* @__PURE__ */ new Set();
      beam = beam.flatMap((s) => targetMoves(s, cards, goal, cap)).sort((x, y) => y.score - x.score).filter((s) => {
        const key = s.moves.map((m) => m.i + cards[m.index].id).sort().join();
        return !seen.has(key) && seen.add(key);
      }).slice(0, shortlist).sort((x, y) => outlook2(y, goal) - outlook2(x, goal)).slice(0, width);
      if (beam.length && outlook2(beam[0], goal) > outlook2(best, goal)) best = beam[0];
    }
    if (!exposesSpy(best, cap)) return best;
    const spies = playable.filter((n) => cards[n].id === "spymaster");
    const safe = search2(board, cards, playable.filter((n) => !spies.includes(n)), goal, cap);
    return { ...safe, remaining: safe.remaining.concat(spies) };
  }
  function layoutPlan(board, hand, inventory, layout, farm, rules) {
    const cards = turnCards(hand, inventory).map((c) => ({ ...c, idle: !!c.source && !layout.cells.includes(c.id) }));
    const goal = goalFor(board, layout);
    const playable = cards.flatMap((c, i) => offered.includes(c.id) ? [i] : []);
    let best = search2(board, cards, playable, goal, rules.cap);
    const reroll = wantsReroll(best, hand, inventory, goal, rules);
    if (reroll && best.stored) {
      const drawn = playable.filter((i) => !cards[i].source);
      const held = search2(board, cards, drawn, goal, rules.cap);
      if (wantsReroll(held, hand, inventory, goal, rules)) best = held;
    }
    if (!reroll) {
      best = fillLayout(best, cards, goal, rules.cap);
      best = addSpares(best, releaseStored(best, cards, inventory, layout.cells), goal, rules.cap, rules);
    }
    const placed = best.b.slice();
    const spend = [];
    for (const { index, i } of best.moves) {
      if (cards[index].source) spend.push({ n: cards[index].source - 1, i });
      placed[i] = tile(placed[i].id, placed[i].t, placed[i].mask);
    }
    const plan = {
      board: placed,
      cards,
      moves: best.moves,
      noPlacement: false,
      extension: void 0,
      skipped: best.remaining.filter((i) => i < hand.length).sort((x, y) => x - y),
      reroll,
      spend
    };
    return reroll ? plan : finishPlacements(plan, inventory, farm, { ...rules, layout: layout.cells });
  }
  function followLayout(state, layout) {
    const rules = atlasRules(state);
    if (layout.arms) return state.hand ? planSnake(state, layout) : futureSnake(state, rules);
    if (!state.hand) return { board: layoutBoard(layout.cells, rules.cap), steps: [] };
    if (state.skipReroll) rules.skipReroll = true;
    return layoutPlan(markSpentUpgrades(state.board), state.hand, state.inventory, layout, state.farm, rules);
  }

  // temple/temple-solver/sacrifice.mjs
  var highestTier = 3;
  var untouchable = /* @__PURE__ */ new Set(["architect", "sacrifice", ...restricted]);
  var chamber = (board, active = reachable(board)) => board.findIndex((c, i) => c?.id === "sacrifice" && active.has(i));
  function raised(board, altar, cap) {
    const c = board[altar];
    return c.t < highestTier ? place(board, altar, { ...c, t: c.t + 1 }, cap) : board;
  }
  function emptied(board, i, cap) {
    const next = board.slice();
    next[i] = null;
    return adjustTiers(board, next, cap);
  }
  var cleared = (board, i, altar, cap) => raised(emptied(board, i, cap), altar, cap);
  function fitsAt(board, i, card) {
    const active = reachable(board);
    const near = adj[i].filter((j) => active.has(j));
    return near.length > 0 && eligible(board, i, card, near, active);
  }
  function carryOut(state, { cards, moves: moves2, spend, sacrifice }) {
    const { cap } = atlasRules(state);
    let board = playMoves(state, cards, moves2.filter((m) => !m.after));
    if (!board) return null;
    if (sacrifice) {
      const altar = chamber(board);
      if (altar < 0 || !sacrificable(board).includes(sacrifice.i)) return null;
      board = cleared(board, sacrifice.i, altar, cap);
      for (const { index, i } of moves2.filter((m) => m.after)) {
        const { id, t, mask } = cards[index];
        if (!fitsAt(board, i, cards[index])) return null;
        board = place(board, i, tile(id, t, mask), cap);
      }
    }
    for (const { n, i } of spend) {
      if (state.inventory[n].startsWith("add:")) continue;
      if (!board[i]) return null;
      if (state.inventory[n] === "upgrade") board = raiseRoom(board, i, cap);
      if (state.inventory[n] === "lock") board = board.with(i, { ...board[i], locked: true });
    }
    return board;
  }
  function withoutMove(state, { board, cards, spend }, { i }, others, cap) {
    const replay = playMoves(state, cards, others);
    const boosted = spend.some(({ n }) => ["upgrade", "lock"].includes(state.inventory[n]));
    if (!replay || !boosted) return replay;
    const rest = emptied(board, i, cap);
    return rest.every((c, j) => c?.id === replay[j]?.id) ? rest : null;
  }
  function unusedRooms(state, plan, cap) {
    const { board, cards, moves: moves2 } = plan;
    const waiting = (index) => moves2.every((m) => m.index !== index);
    const left2 = [...cards.keys()].filter(waiting).map((index) => ({ index, moves: moves2, board }));
    const spares = moves2.flatMap((m) => {
      const others = moves2.filter((x) => x !== m);
      const rest = m.side && withoutMove(state, plan, m, others, cap);
      return rest ? [{ index: m.index, moves: others, board: rest }] : [];
    });
    return [...left2, ...spares].filter(({ index }) => !needsAnchor(cards[index].id));
  }
  function layoutJudge(state, plan, layout, rules, raises) {
    const { board, cards } = plan;
    const { cells } = layout;
    const { landing } = layoutStatus(board, cells);
    const worth = layoutWorth(board, layout, rules);
    const now = worth(board);
    const lift = (next) => worth(next) - now;
    const unused = plan.reroll ? [] : unusedRooms(state, plan, rules.cap);
    const loose = (rest, i) => rest === board || sacrificable(rest).includes(i);
    const fill = (i) => unused.find(({ index, board: rest }) => cards[index].id === cells[i] && loose(rest, i));
    return {
      lift,
      fill,
      gain(next, i) {
        if (lowersTier(board, next)) return 0;
        const card = fill(i) && cards[fill(i).index];
        return lift(card && fitsAt(next, i, card) ? place(next, i, card, rules.cap) : next);
      },
      spare: (i) => !fits(board, cells, i) && (!!cells[i] || raises && board[i].id === "path"),
      open: (i) => !cells[i] && !landing.has(i)
    };
  }
  function judge(state, plan, layout, rules, raises) {
    if (state.rush) return roadWorth(plan.board, raises);
    if (layout?.arms) return { ...snakeJudge(plan.board, rules), snake: true };
    if (layout) return layoutJudge(state, plan, layout, rules, raises);
    return farmWorth(plan.board, state.farm, rules);
  }
  function keepUpgrade(state, plan, altar, cap) {
    const { board, spend } = plan;
    const paid = spend.find(({ n, i }) => i === altar && state.inventory[n] === "upgrade");
    if (!paid || board[altar].t !== highestTier) return plan;
    const { id, t, mask, locked } = board[altar];
    const lowered = adjustTiers(board, board.with(altar, { ...tile(id, t - 1, mask), locked }), cap);
    return { ...plan, board: lowered, spend: spend.filter((s) => s !== paid) };
  }
  function inTheWay(board, altar, unoffered, { spare, gain }, cap) {
    let best = null;
    for (const i of sacrificable(board)) {
      if (untouchable.has(board[i].id) || unoffered.includes(i) || !spare(i)) continue;
      const next = cleared(board, i, altar, cap);
      if (royalAtRisk(next)) continue;
      const worth = gain(next, i);
      if (worth > (best?.worth ?? 0)) best = { i, board: next, worth };
    }
    return best;
  }
  function disposableSpot(state, board, cards, leftover, view, cap, beforeEnd) {
    const active = reachable(board);
    const free = (i) => adj[i].filter((j) => !board[j]).length;
    const spots3 = [...options(board, active)].sort(([i], [j]) => free(i) - free(j));
    let loop = null;
    let reserved = null;
    let uncertainEnd = null;
    for (const index of leftover)
      for (const [i, near] of spots3) {
        const card = cards[index];
        if (!eligible(board, i, card, near, active)) continue;
        const unsure = unsureAnchors(state.board, board, i, card, active).length > 0;
        if (beforeEnd && unsure) continue;
        const placed = place(board, i, card, cap);
        const unchanged = placed[i].id === card.id && placed.every((c, j) => j === i || c === board[j]);
        if (!unchanged || !sacrificable(placed).includes(i)) continue;
        const found = { i, index };
        if (!view.open(i, placed)) {
          if (view.snake && card.id === "path" && !unsure) reserved ??= found;
        } else if (linked(placed, i).length === 1) {
          if (!unsure) return found;
          uncertainEnd ??= found;
        } else loop ??= found;
      }
    return uncertainEnd ?? loop ?? reserved;
  }
  function throwaway(state, plan, altar, view, cap) {
    const { board, cards, moves: moves2 } = plan;
    if (plan.reroll || !plan.skipped.length) return null;
    const next = raised(board, altar, cap);
    if (next === board) return null;
    const worth = view.lift(next);
    if (worth <= 0) return null;
    const room2 = (index) => cards[index].id !== "path";
    const leftover = plan.skipped.filter((index) => !view.roomsOnly || room2(index)).sort((a, b) => room2(b) - room2(a));
    if (!leftover.length) return null;
    for (let n = moves2.length; n >= 0; n--) {
      const before = moves2.slice(0, n);
      const current = playMoves(state, cards, before);
      if (!current || chamber(current) !== altar) break;
      const spot = disposableSpot(state, current, cards, leftover, view, cap, n < moves2.length);
      if (!spot) continue;
      const { i, index } = spot;
      const after = moves2.slice(n).map((m) => ({ ...m, after: true }));
      const sequence = [...before, { index, i, spare: true }, ...after];
      const result = carryOut(state, { ...plan, moves: sequence, sacrifice: { i } });
      const matches = result?.every(
        (c, j) => c?.id === next[j]?.id && c?.t === next[j]?.t && c?.mask === next[j]?.mask && !!c?.locked === !!next[j]?.locked
      );
      if (matches) return { i, index, board: next, worth, moves: sequence };
    }
    return null;
  }
  function listedLast(state, { cards, moves: moves2 }, own) {
    const { index, i } = own;
    const reordered = [...moves2.filter((m) => m !== own), { index, i, spare: true }];
    return playMoves(state, cards, reordered) ? reordered : moves2;
  }
  var holdsCard = (state, board) => chamber(board) >= 0 && (state.sacrifice || !state.board.some((c) => c?.id === "sacrifice"));
  function giveUp(state, solved, layout) {
    const altar = chamber(solved.board);
    if (!holdsCard(state, solved.board) || royalAtRisk(solved.board)) return solved;
    const rules = atlasRules(state);
    const plan = keepUpgrade(state, solved, altar, rules.cap);
    const { board, moves: moves2 } = plan;
    const view = judge(state, plan, layout, rules, board[altar].t < highestTier);
    const cut = inTheWay(board, altar, state.unoffered, view, rules.cap);
    const thrown = state.unoffered.length ? null : throwaway(state, plan, altar, view, rules.cap);
    if (!cut && !thrown) return solved;
    const others = (index2) => plan.skipped.filter((n) => n !== index2);
    if (thrown && thrown.worth > (cut?.worth ?? 0)) {
      const { i: i2, index: index2 } = thrown;
      return {
        ...plan,
        board: thrown.board,
        moves: thrown.moves,
        skipped: others(index2),
        sacrifice: { i: i2, card: plan.cards[index2] }
      };
    }
    const { i } = cut;
    const next = { ...plan, board: cut.board, sacrifice: { i, card: board[i] } };
    if (plan.route) next.route = bossRoute(cut.board);
    const own = moves2.find((m) => m.i === i);
    if (own) return { ...next, moves: listedLast(state, plan, own) };
    const fill = view.fill?.(i);
    const freed = fill && cleared(fill.board, i, altar, rules.cap);
    if (!fill || !fitsAt(freed, i, plan.cards[fill.index])) return next;
    const { index } = fill;
    const { id, t, mask, source } = plan.cards[index];
    const filled = place(freed, i, tile(id, t, mask), rules.cap);
    if (lowersTier(board.with(i, null), filled)) return next;
    const spend = plan.spend.filter(({ n }) => n + 1 !== source);
    return {
      ...next,
      board: filled,
      moves: [...fill.moves, { index, i, after: true }],
      skipped: others(index),
      spend: source ? [...spend, { n: source - 1, i }] : spend
    };
  }

  // temple/temple-solver/progress.mjs
  var kind = ({ id, mask }) => id === "path" ? id + mask : id;
  var beginning = ({ board, hand, inventory, sacrifice }) => ({ board, hand, inventory, sacrifice });
  function picker(cards) {
    const taken = /* @__PURE__ */ new Set();
    const find = (card, stored) => cards.findIndex((c, n) => !taken.has(n) && !!c.source === stored && kind(c) === kind(card));
    function take(card) {
      const own = find(card, !!card.source);
      const index = own < 0 && card.source ? find(card, false) : own;
      if (index >= 0) taken.add(index);
      return index;
    }
    return { taken, take };
  }
  function openSpends(start2, plan, now) {
    const spend = [];
    for (const [item, fact] of [
      ["upgrade", "upgraded"],
      ["lock", "locked"]
    ]) {
      const copies = now.inventory.flatMap((k, n) => k === item ? [n] : []);
      const open = plan.spend.filter(({ n, i }) => start2.inventory[n] === item && !now.board[i]?.[fact]);
      if (open.length > copies.length) return null;
      spend.push(...open.map(({ i }, k) => ({ n: copies[k], i })));
    }
    return spend;
  }
  function restOfTurn(start2, plan, now) {
    const { board } = now;
    const cards = turnCards(now.hand, now.inventory);
    const { taken, take } = picker(cards);
    const cut = !!plan.sacrifice && chamber(board) >= 0 && !now.sacrifice;
    const done = ({ i, after }) => i === plan.sacrifice?.i ? after ? cut && !!board[i] : cut || !!board[i] : !!board[i];
    const moves2 = plan.moves.filter((m) => !done(m)).map(({ after, ...m }) => ({
      ...m,
      ...!cut && after ? { after } : {},
      index: take(plan.cards[m.index])
    }));
    const spend = openSpends(start2, plan, now);
    if (!spend || moves2.some((m) => m.index < 0) || plan.reroll && !now.inventory.includes("reroll")) return null;
    const stored = moves2.flatMap(({ index, i }) => cards[index].source ? [{ n: cards[index].source - 1, i }] : []);
    const { sacrifice, ...kept } = plan;
    const rest = {
      ...kept,
      ...sacrifice && !cut ? { sacrifice } : {},
      cards,
      moves: moves2,
      spend: [...stored, ...spend],
      skipped: now.hand.flatMap((_, n) => taken.has(n) ? [] : [n])
    };
    const result = carryOut(now, rest);
    const promised = result?.every((c, i) => c?.id === plan.board[i]?.id && c?.t === plan.board[i]?.t);
    return promised ? { ...rest, board: result } : null;
  }

  // temple/temple-solver/state.mjs
  var medallions = {
    lock: ["Juatalotli", "Protects a room or Path from its next destabilisation."],
    upgrade: ["Quipolatl", "Raises a room by one tier. Once per room"],
    reroll: ["Puhuarte", "Rerolls all unplaced normal cards, including Paths."],
    add: ["Uromoti", "Add the room named on this medallion."],
    extra: ["Estazunti", "Apply to the Architect before entering for an extra reward slot."],
    reward: ["Hayoxi", "Rerolls one Architect reward on your board before you open the temple."],
    waystone: ["Zantipi", "Add a random Waystone modifier. Max 8."]
  };
  var mostModifiers = 8;
  var movedOn = 0;
  function waystoneSettings(saved) {
    const validCount = (n) => Number.isInteger(n) && n >= 0 && n <= mostModifiers;
    const active = validCount(saved?.active) ? saved.active : 0;
    const limit = validCount(saved?.limit) ? saved.limit : mostModifiers;
    const remaining = saved?.remaining;
    return {
      active,
      limit,
      remaining: active && Number.isInteger(remaining) && remaining > 0 && remaining <= 10 ? remaining : 10
    };
  }
  function savedWaystones(saved, limitSet) {
    const turnedOff = limitSet === true && saved?.target === 0 && !saved.active;
    return waystoneSettings({ ...saved, limit: saved?.limit ?? (turnedOff ? 0 : saved?.target || void 0) });
  }
  var initial = () => ({
    board: start(),
    hand: [],
    inventory: [],
    waystones: waystoneSettings(),
    turn: 1,
    phase: "setup",
    snake: true,
    bannerDismissed: false,
    atlasReady: false,
    progress: false,
    prerogative: false,
    rush: false,
    smithies: false,
    custom: false,
    layout: "",
    rushed: false,
    consoleUsed: false,
    encounter: null,
    run: null,
    pending: null,
    turnStart: null,
    begun: null,
    seen: [],
    typed: false,
    solved: false,
    example: false,
    redraw: 0,
    skipReroll: false,
    kept: [],
    sacrifice: false,
    unoffered: [],
    farm: defaultFarm
  });
  var canTakeAlong = (c) => restricted.includes(c?.id) && c.id !== "access";
  function cleanTile(c) {
    if (!c || !Object.hasOwn(rooms, c.id) || typeof c.id !== "string" || !Number.isInteger(c.t) || c.t < minimum(c.id) || c.t > rooms[c.id].max || !paths.includes(c.mask))
      throw Error();
    return recordedRoom({
      ...tile(c.id, c.t, c.mask),
      ...c.id === "path" && typeof c.converted === "boolean" ? { converted: c.converted } : {},
      ...c.id === "path" && c.seen === true ? { seen: true } : {},
      ...c.id === "path" && c.proven === true && !c.converted ? { proven: true } : {},
      locked: c.locked === true,
      ...typeof c.upgraded === "boolean" ? { upgraded: c.upgraded } : {},
      ...restricted.includes(c.id) && c.wanted === true ? { wanted: true } : {},
      ...canTakeAlong(c) && c.along === true ? { along: true } : {},
      ...c.id === "architect" && c.extra === true ? { extra: true } : {}
    });
  }
  var validItems = [
    ...Object.keys(medallions).filter((k) => k !== "add"),
    ...medallionRooms.map((k) => "add:" + k)
  ];
  function restoreBeginning(saved) {
    const { board, hand, inventory, sacrifice } = saved ?? {};
    const complete = board?.length === 81 && hand?.length <= 12 && inventory?.length <= 6 && hand.every((c) => offered.includes(c?.id)) && inventory.every((k) => validItems.includes(k));
    if (!complete) return null;
    return { board: board.map((c) => c && cleanTile(c)), hand: hand.map(cleanTile), inventory, sacrifice: sacrifice === true };
  }
  function restore(raw) {
    const {
      board,
      hand,
      inventory,
      waystones,
      turn,
      phase,
      snake,
      bannerDismissed,
      atlasReady,
      progress,
      prerogative,
      rush,
      smithies,
      custom,
      layout: savedLayout,
      recovering,
      rushed,
      pending,
      turnStart,
      begun,
      seen,
      typed,
      solved,
      example,
      redraw,
      limitSet,
      skipReroll,
      kept,
      sacrifice,
      unoffered,
      farm,
      encounter,
      consoleUsed,
      run
    } = JSON.parse(raw);
    if (board.length !== 81 || hand.length > 12 || inventory.length > 6 || !Number.isSafeInteger(turn) || turn < 1 || !["setup", "plan", "review"].includes(phase))
      throw Error();
    const cards = hand.filter((c) => !restricted.includes(c?.id));
    const items = inventory.filter(
      (k) => k !== "crystals" && k !== "add:sacrifice" && (typeof k !== "string" || !k.startsWith("add:") || !restricted.includes(k.slice(4)))
    );
    if (!Array.isArray(inventory) || !items.every((k) => validItems.includes(k)) || !cards.every((c) => offered.includes(c.id)))
      throw Error();
    const layout = board.map((c) => c === null ? null : cleanTile(c));
    if (layout[76]) delete layout[76].converted;
    const { cells: target } = readCode(savedLayout);
    const migrated = cards.length !== hand.length || items.length !== inventory.length;
    const state = {
      board: layout,
      hand: cards.map(cleanTile),
      inventory: items,
      waystones: savedWaystones(waystones, limitSet),
      turn,
      consoleUsed: consoleUsed === true,
      encounter: phase === "plan" && !(consoleUsed && encounter?.kind === "console") ? restoreEncounter(layout, encounter) : null,
      phase: migrated && phase === "review" ? "plan" : phase,
      farm: settings(farm),
      snake: snake !== false,
      bannerDismissed: bannerDismissed === true,
      atlasReady: atlasReady === true,
      progress: progress === true,
      prerogative: prerogative === true,
      rush: rush === true && recovering !== true,
      smithies: smithies === true,
      custom: custom === true,
      layout: target ? encodeLayout(target) : "",
      rushed: rush === true && rushed === true,
      pending: roomCount(pending?.before) && roomCount(pending.sent) ? { before: pending.before, sent: pending.sent, ...pending.rush === true ? { rush: true } : {} } : null,
      turnStart: roomCount(turnStart) ? turnStart : null,
      begun: restoreBeginning(begun),
      seen: Array.isArray(seen) ? seen.filter(Number.isInteger).slice(-10) : [],
      typed: typed !== false,
      solved: solved === true || phase === "review",
      example: example === true,
      redraw: roomCount(turnStart) && roomCount(redraw) && redraw <= 12 ? redraw : 0,
      skipReroll: false,
      kept: Array.isArray(kept) ? kept.filter((k) => items.includes(k)) : [],
      sacrifice: sacrifice === true || encounter?.kind === "altar" && !run && chamber(layout) >= 0,
      unoffered: Array.isArray(unoffered) ? [...new Set(unoffered.filter((i) => Number.isInteger(i) && layout[i]))] : [],
      run: null
    };
    if (phase === "plan" && (run || state.pending && !cards.length)) state.run = restoreRun(state, run);
    if (!state.run && (layout[76]?.id !== "path" || !(layout[76].mask & 4))) state.phase = "setup";
    if (state.phase === "review") state.skipReroll = skipReroll === true;
    return state;
  }
  function demo() {
    const s = initial();
    for (const [id, positions] of Object.entries({
      path: [75, 67, 58, 49, 40, 31, 59, 32],
      garrison: [57, 48, 41, 50],
      golem: [39],
      synth: [22, 23],
      architect: [14],
      vault: [33]
    })) {
      for (const i of positions) s.board[i] = tile(id);
    }
    s.hand = [
      tile("garrison"),
      tile("path", 1, 5),
      tile("armoury"),
      tile("alchemy"),
      tile("spymaster"),
      tile("path", 1, 12)
    ];
    s.inventory = ["lock", "upgrade"];
    s.example = true;
    return s;
  }
  var emptyTemple = (state) => ({
    ...state,
    board: start(),
    hand: [],
    inventory: [],
    waystones: waystoneSettings({ limit: state.waystones.limit }),
    phase: "setup",
    run: null,
    encounter: null,
    pending: null,
    begun: null,
    turnStart: null,
    consoleUsed: false,
    sacrifice: false,
    unoffered: [],
    typed: false,
    solved: false,
    example: false
  });
  function editTile(board, i, card, cap = 3) {
    const next = board.slice();
    if (card?.id === "architect") {
      for (const [j, room2] of next.entries()) if (room2?.id === "architect") next[j] = null;
    }
    next[i] = card;
    return adjustTiers(board, next, cap);
  }
  function settings(saved) {
    const farm = { history: saved?.history };
    return validFarm(farm) ? farm : defaultFarm;
  }
  function trackTurn(state, board, reroll) {
    const before = state.turnStart ?? forecast(state.board).count;
    if (reroll) return { turnStart: before, pending: null };
    return {
      turnStart: null,
      pending: { before, sent: forecast(board).count, ...state.rush ? { rush: true } : {} }
    };
  }
  function finishRun(state) {
    const { pending, farm, board } = state;
    if (!pending) return {};
    if (pending.rush) return { pending: null };
    const cells = layoutOf(state);
    const progress = cells ? { layout: state.layout, matched: layoutStatus(board, cells).done } : {};
    const history = [...farm.history, { ...pending, kept: forecast(board).count, ...progress }];
    return { pending: null, farm: { history: history.slice(-recentRuns) } };
  }
  function beginRun(board, { consoleUsed = false, rush = false } = {}) {
    const active = reachable(board);
    const access = board.findIndex((c) => c?.id === "access");
    let step = "update";
    if (active.has(access) && active.has(atziriDoor)) step = "atziri";
    else if (!consoleUsed && (!rush || access < 0) && active.has(architect(board))) step = "architect";
    return { step, rewards: [], edits: {}, atziri: false, architectDefeated: false };
  }
  var layoutInUse = (state) => state.hand && royalAtRisk(state.board) ? null : layoutFor(state);
  function sparesLast(state, plan, cells) {
    const loose = new Set(looseTiles(plan.board, reachable(plan.board)));
    const wanted = ({ index, i }) => {
      const { id } = plan.cards[index];
      if (cells) return isMatch(cells[i], plan.board[i]);
      return state.smithies ? forgeRooms.has(id) : id !== "path";
    };
    const built = (moves2) => JSON.stringify(playMoves(state, plan.cards, moves2));
    const goal = built(plan.moves);
    let first = plan.moves;
    let last = [];
    for (const move of first.filter((m) => loose.has(m.i) && !wanted(m)).reverse()) {
      const rest = first.filter((m) => m !== move);
      const spare = [{ ...move, side: true }, ...last];
      if (built([...rest, ...spare]) === goal) [first, last] = [rest, spare];
    }
    return { ...plan, moves: [...first, ...last] };
  }
  function solveTurn(state) {
    const layout = layoutInUse(state);
    const plan = layout ? followLayout(state, layout) : calculatePlan(state);
    if (!state.hand) return plan;
    const cells = plan.cells ?? layout?.cells;
    return giveUp(state, plan.route ? plan : sparesLast(state, plan, cells), layout && { ...layout, cells });
  }
  function planTurn(state) {
    if (!state.begun || !state.hand) return solveTurn(state);
    const start2 = { ...state, ...state.begun, begun: null };
    return restOfTurn(start2, solveTurn(start2), state) ?? solveTurn(state);
  }
  var nearArchitect = (board) => reachable(board).has(architect(board));
  var meetsArchitect = (board) => nearArchitect(board) && !doorsNeed(board);
  function needsArchitect(board, state) {
    const layout = layoutInUse({ ...state, board, hand: [] });
    return !!layout && !layout.moveBoss && layout.cells[architect(board)] === "architect";
  }
  function leaveBoss({ run, board, consoleUsed }, defeated) {
    const atziri = run.atziri || defeated && run.step === "atziri";
    const second = atziri && run.step === "atziri" && !consoleUsed && nearArchitect(board);
    return { ...run, atziri, step: second ? "architect" : "update" };
  }
  function skipFight(board, state, step) {
    if (state.rush || step === "update") return false;
    if (step === "architect" && state.run?.atziri) return needsArchitect(board, state);
    if (step === "atziri" && state.run?.architectDefeated) return false;
    if (step === "architect" && doorsNeed(board)) return true;
    const layout = step === "architect" && layoutInUse({ ...state, board, hand: [] });
    if (layout) return !layout.moveBoss;
    const key = board.find((c) => c?.id === "access");
    if (step === "architect" && (key || state.smithies && state.atlasReady)) return true;
    if (step === "atziri" && (!state.atlasReady || key?.wanted)) return false;
    return valuableFarm(board, state.farm, atlasRules(state));
  }
  function openTemple(settings2, added = 0) {
    const { active, limit, remaining } = waystoneSettings(settings2);
    const count2 = active + added;
    if (!count2 || remaining === 1) return { active: Math.max(0, count2 - 1), limit, remaining: 10 };
    return { active: count2, limit, remaining: remaining - 1 };
  }
  var markPlaced = (before, board) => board.map((c, i) => c?.id === "path" && !before[i] ? { ...c, seen: true, proven: true } : c);
  function forgetProof(c) {
    if (!c?.proven) return c;
    const { proven, ...path } = c;
    return path;
  }
  function submitHand(state, board, reroll = false, added = 0) {
    const placed = markPlaced(state.board, board);
    return {
      ...trackTurn(state, board, reroll),
      begun: null,
      seen: [...state.seen ?? [], movedOn],
      typed: false,
      solved: false,
      waystones: reroll ? state.waystones : openTemple(state.waystones, added),
      board: reroll ? placed : placed.map(forgetProof),
      hand: [],
      redraw: 0,
      rushed: false,
      skipReroll: false,
      sacrifice: false,
      unoffered: [],
      run: reroll ? null : beginRun(board, state),
      turn: state.turn + Number(!reroll),
      phase: "plan"
    };
  }
  function medallionUse(state, plan, reroll = plan.reroll) {
    const { active, limit } = waystoneSettings(state.waystones);
    const copies = (item) => state.inventory.flatMap((k, n) => k === item ? [n] : []);
    const added = reroll ? [] : copies("waystone").slice(0, Math.max(0, limit - active));
    const used = /* @__PURE__ */ new Set([...plan.spend.map(({ n }) => n), ...added]);
    if (reroll) used.add(copies("reroll")[0]);
    const left2 = state.inventory.flatMap((item, n) => used.has(n) ? [] : [{ item, n }]);
    return { left: left2, inventory: left2.map(({ item }) => item), added: added.length };
  }
  function recordPlan(state, plan, reroll = false, thrown = []) {
    if (royalAtRisk(plan.board) && (!reroll || !royalAtRisk(state.board))) return null;
    if (reroll && (!state.inventory.includes("reroll") || !plan.reroll || !plan.skipped.length)) return null;
    const { left: left2, added } = medallionUse(state, plan, reroll);
    const applied = reroll ? [] : roomMedallions(state, plan);
    const gone = /* @__PURE__ */ new Set([...applied.map(({ n }) => n), ...thrown]);
    const board = plan.board.slice();
    for (const { item, i } of applied) if (item === "extra") board[i] = { ...board[i], extra: true };
    return {
      ...submitHand(state, board, reroll, added),
      inventory: left2.filter(({ n }) => !gone.has(n)).map(({ item }) => item),
      redraw: reroll ? plan.skipped.length : 0,
      sacrifice: reroll && !plan.sacrifice && holdsCard(state, plan.board),
      unoffered: reroll ? state.unoffered : []
    };
  }
  var canRerollReward = (c) => restricted.includes(c?.id) && !["access", "reward", "gems"].includes(c.id) && !c.locked && !c.wanted;
  function roomMedallions(state, plan) {
    if (state.run || state.encounter || plan.reroll) return [];
    const { board } = plan;
    const { step } = beginRun(board, state);
    const boss = architect(board);
    const fights = step === "architect" && !doorsNeed(board) && !skipFight(board, state, step);
    const staysIn = (c) => state.rush && step === "atziri" && waitsForAtziri(c);
    const tiles = {
      extra: fights && !board[boss].extra && !board[boss].locked ? [boss] : [],
      reward: [...reachable(board)].filter((i) => canRerollReward(board[i]) && !staysIn(board[i]))
    };
    const pair = (item) => {
      const copies = state.inventory.flatMap((k, n) => k === item ? [n] : []);
      return tiles[item].slice(0, copies.length).map((i, k) => ({ item, i, n: copies[k] }));
    };
    return [...pair("extra"), ...pair("reward")];
  }
  function restoreRun(state, saved) {
    const { board, consoleUsed } = state;
    const run = beginRun(board, state);
    const met = saved?.atziri === true;
    if (met && saved.step === "architect" && nearArchitect(board)) run.step = "architect";
    else if (met || saved?.step === "update" || consoleUsed && saved?.step !== "atziri") run.step = "update";
    run.architectDefeated = consoleUsed && (!saved || saved.architectDefeated === true);
    run.atziri = saved?.atziri === true;
    const boss = architect(board);
    let placed = boss >= 0 && !run.architectDefeated && !Object.hasOwn(saved?.edits ?? {}, boss);
    board.forEach((c, i) => {
      if (consoleUsed && restricted.includes(c?.id) && (!saved || Array.isArray(saved.rewards) && saved.rewards.includes(i)))
        run.rewards.push(i);
      if (!Object.hasOwn(saved?.edits ?? {}, i)) return;
      const edit = saved.edits[i];
      if (i === 76 && !(edit?.id === "path" && edit.mask & 4)) return;
      if (edit?.id === "architect") {
        if (placed) return;
        placed = true;
      }
      run.edits[i] = edit === null ? null : cleanTile(edit);
    });
    return run;
  }
  function runLayout(state) {
    const { run, board } = state;
    function clearSpentMedallions(c) {
      if (run.architectDefeated && c?.id === "architect" && c.extra) return tile("architect");
      return c?.locked ? { ...c, locked: false } : c;
    }
    const entered = board.slice();
    for (const i of run.rewards) entered[i] = null;
    const result = afterRun(entered, {
      ...atlasRules(state),
      architectDefeated: run.architectDefeated,
      edits: run.edits
    });
    for (const i of run.rewards) if (!Object.hasOwn(run.edits, i)) result.board[i] = board[i];
    const changes = [];
    const original = board.map((c, i) => {
      const next = result.board[i];
      if (c?.id !== next?.id || c?.mask !== next?.mask || !!c?.converted !== !!next?.converted || c?.t !== next?.t || !!c?.upgraded !== !!next?.upgraded)
        changes.push(i);
      result.board[i] = clearSpentMedallions(next);
      return clearSpentMedallions(c);
    });
    return {
      ...result,
      original,
      changes,
      needsArchitect: run.architectDefeated && architect(result.board) < 0
    };
  }
  function completeRun(state, board) {
    return {
      ...finishRun({ ...state, board }),
      rushed: state.rush && !!state.run?.atziri,
      kept: [],
      board,
      run: null,
      consoleUsed: false,
      encounter: null
    };
  }
  function endsTurnAtConsole(state) {
    return !!state.encounter && !state.run && !state.pending;
  }
  function applyEncounter(state, planned) {
    const board = withPlaced(planned, state.encounter);
    const seen = [...state.seen ?? [], movedOn];
    const entry = endsTurnAtConsole(state) ? submitHand(state, state.board) : {};
    const pending = entry.pending ?? state.pending;
    const entered = entry.run ?? state.run ?? beginRun(state.board);
    const kept = ([i]) => state.board[i]?.id === board[i]?.id;
    return {
      ...entry,
      seen,
      board,
      run: {
        ...entered,
        step: entered.step === "atziri" ? "atziri" : "update",
        rewards: board.flatMap((c, i) => c && !state.board[i] ? [i] : []),
        architectDefeated: state.encounter.area !== "Present",
        edits: Object.fromEntries(Object.entries(entered.edits).filter(kept))
      },
      encounter: null,
      consoleUsed: true,
      pending: state.rush && pending ? { ...pending, rush: true } : pending
    };
  }

  // temple/temple-solver/wishes.mjs
  var bagSize = 6;
  var wishCount = 3;
  var leastWish = 15;
  var someday = 4;
  var sideRoom = 12;
  var tooGood = 40;
  var longestWait = 2;
  var secondRoom = 0.6;
  var laterRoom = 0.4;
  var mostLinks = 4;
  var snakeSupply = Object.fromEntries([...snakeRooms].map((id) => [id, 2]));
  var tiers = ["", "I", "II", "III", "IV"];
  var values = {
    rush: { extra: 100, reroll: 75, add: 45, waystone: 35, lock: 20, upgrade: 0 },
    smithies: { add: 100, reroll: 70, waystone: 52, upgrade: 40, lock: 8, extra: 0 },
    custom: { add: 100, waystone: 52, upgrade: 50, reroll: 25, lock: 10, extra: 0 },
    full: { add: 100, waystone: 52, upgrade: 50, reroll: 22, lock: 8, extra: 0 }
  };
  var throwFirst = ["waystone", "upgrade", "extra", "reward", "add", "lock", "reroll"];
  var kindOf = (item) => item.split(":")[0];
  var count = (list, item) => list.filter((k) => k === item).length;
  var wishReasons = {
    rush: {
      add: (i) => `Fits at ${coord(i)} and brings you closer to the boss.`,
      any: (i) => `Any room that fits at ${coord(i)} brings you closer to the boss.`,
      reroll: "A new draw when your cards don’t reach the boss.",
      lock: "Keeps the loose end of your road for one run."
    },
    smithies: {
      add: (i, id) => `Fits at ${coord(i)}. ${id === "smithy" ? "More Smithies, more Infusers." : "It helps the Smithies there."}`,
      reroll: "A new draw can bring the Smithy or Golem Works you need.",
      lock: "Protects your best Smithy for one run."
    },
    custom: {
      add: (i) => `Your layout needs it at ${coord(i)}.`,
      reroll: "A new draw when your cards don’t fit the layout.",
      lock: "Protects a room of your layout for one run."
    },
    full: {
      add: (i) => `Fits at ${coord(i)} and adds bonuses.`,
      snake: (i) => `Fits your Snake at ${coord(i)}.`,
      reroll: "A new draw when your cards don’t fit.",
      lock: "Protects your best room for one run."
    }
  };
  var extraReasons = {
    rush: "One more reward tile at the Architect, so Royal Access lands closer more often.",
    farm: "One more reward tile at the Architect."
  };
  var roomReasons = {
    rush: "Doesn’t close a gap",
    smithies: "No use for your Smithies",
    custom: "Not needed in your layout",
    full: "No good spot for it"
  };
  var raiseReason = (i, { id, t }) => `Raises the ${rooms[id].name} at ${coord(i)} to tier ${tiers[t + 1]}.`;
  function goalOf(state) {
    if (state.rush) return "rush";
    if (state.smithies) return "smithies";
    return layoutOf({ ...state, rush: false }) ? "custom" : "full";
  }
  function openRooms(state, board, goal) {
    const flexible = (id) => Math.min(1, rooms[id].links.length / mostLinks);
    if (goal === "rush") return { gains: roadGains(board), later: flexible };
    const farmer = { ...state, rush: false, board, hand: [] };
    const rules = atlasRules(farmer);
    const planned = layoutFor(farmer);
    const layout = royalAtRisk(board) ? null : planned;
    const raise = roomToRaise(board, { ...rules, layout: planned?.cells });
    const view = (gains, supply) => ({ gains, later: (id) => Number(supply[id] > 0), supply, exact: !!layout, raise });
    if (layout?.arms) return view(snakeGains(board, layout, rules), snakeSupply);
    if (layout) return view(layoutGains(board, layout, rules), layoutSupply(board, layout.cells));
    return view(roomGains(board, state.farm ?? defaultFarm, rules), farmingReserve(board, farmer));
  }
  var latest;
  function outlook3(state, start2, architectDefeated, settled) {
    const goal = goalOf(state);
    const { layout, snake, atlasReady, progress, inventory, farm } = state;
    const asked = [goal, architectDefeated, settled, layout, snake, atlasReady, progress, farm, inventory];
    const key = JSON.stringify([asked, start2]);
    if (latest?.key === key) return latest;
    const board = settled ? start2 : afterRun(start2, { ...atlasRules(state), architectDefeated }).board;
    const { gains, later, supply = {}, exact, raise } = openRooms(state, board, goal);
    const free = gains.filter(({ i }) => !start2[i]).sort((a, b) => b.gain - a.gain);
    const best = /* @__PURE__ */ new Map();
    for (const { id, i, gain } of free)
      if (gain > 0 && !best.has(id)) best.set(id, { i, share: gain / free[0].gain });
    function roomWorth2(id, copies) {
      const spare = Math.max(0, copies + 1 - Math.max(supply[id] ?? 0, exact ? 0 : 1));
      if (spare && exact) return 0;
      return Math.max(best.get(id)?.share ?? 0, laterRoom * later(id)) / 2 ** spare;
    }
    const equals = [...best.values()].filter(({ share }) => share === 1).length;
    const any = goal === "rush" && equals > roomCards.length / 2;
    latest = { key, goal, board, best, any, roomWorth: roomWorth2, exact, raise };
    return latest;
  }
  function weigh(state, plan) {
    const settled = !!plan.settled;
    const { step } = beginRun(plan.board, state);
    const fights = !settled && step !== "update" && !skipFight(plan.board, state, step);
    const view = outlook3(state, plan.board, fights && step === "architect", settled);
    const { goal, board, best, raise, roomWorth: roomWorth2 } = view;
    const { left: left2, added } = medallionUse(state, plan);
    const applied = roomMedallions(state, plan).map(({ n }) => n);
    const { active, limit, remaining } = state.run ? waystoneSettings(state.waystones) : openTemple(state.waystones, added);
    const modifiers = active + (state.run ? added : 0);
    const meets = goal === "rush" || !skipFight(board, state, "architect");
    const extra = values[goal].extra || (meets ? 30 : 0);
    const reward = board.some(canRerollReward) ? 20 : 0;
    function zantipi(copies) {
      const over = modifiers + copies - limit;
      if (over < 0) return values[goal].waystone;
      const wait = remaining + 10 * over;
      return limit && wait <= longestWait ? values[goal].waystone / 2 ** wait : 0;
    }
    function worth(item, copies = 0) {
      const [kind3, id] = item.split(":");
      if (kind3 === "waystone") return zantipi(copies);
      if (kind3 === "add") return Math.max(sideRoom, values[goal].add * roomWorth2(id, copies));
      if (kind3 === "reward") return Math.max(someday, reward / 4 ** copies);
      if (kind3 === "extra") return Math.max(someday, extra / 3 ** copies);
      return Math.max(someday, values[goal][kind3] / 2 ** copies);
    }
    function another(kind3, held) {
      const items = kind3 === "add" ? medallionRooms.map((id) => "add:" + id) : [kind3];
      return items.reduce((sum, item) => sum + worth(item, count(held, item)), 0) / items.length;
    }
    function idleRooms(before, item) {
      if (goal !== "rush" || !item.startsWith("add:") || best.has(item.slice(4))) return 0;
      return new Set(before.filter((k) => k !== item && k.startsWith("add:") && !best.has(k.slice(4)))).size;
    }
    const kinds2 = ["extra", "reroll", "reward"];
    if (raise !== void 0) kinds2.push("upgrade");
    if (modifiers < limit) kinds2.push("waystone");
    if (fights) kinds2.push("lock");
    return {
      ...view,
      bag: left2.filter(({ n }) => !applied.includes(n)),
      slots: bagSize - (state.run ? added : 0),
      kinds: kinds2,
      limit,
      modifiers,
      worth,
      another,
      idleRooms
    };
  }
  function atLeast(number, mean) {
    let odds = Math.exp(-mean);
    let fewer = 0;
    for (let n = 0; n < number; n++) {
      fewer += odds;
      odds *= mean / (n + 1);
    }
    return 1 - fewer;
  }
  function slotWorth({ slots, another }, held, { count: drops2, shares }) {
    if (!drops2) return 0;
    const typical = [...shares].reduce((sum, [kind3, share]) => sum + share * another(kind3, held), 0) / drops2;
    return atLeast(slots - held.length, drops2) * typical;
  }
  var useless = { upgrade: "No help in Rush", reward: "No reward to reroll", extra: "No Architect fight planned" };
  function spareReason({ goal, limit, worth }, item, held) {
    const kind3 = kindOf(item);
    if (kind3 === "waystone" && !limit) return "Too hard for your build";
    if (kind3 === "waystone") return limit === mostModifiers ? "Eight modifiers active" : `Your limit is ${limit}`;
    if (worth(item) <= (kind3 === "add" ? sideRoom : someday)) return useless[kind3] ?? roomReasons[goal];
    return held.includes(item) ? "Spare copy" : "Makes room for a better one";
  }
  function discards(view, drops2, spared = []) {
    const items = view.bag.map(({ item }) => item);
    const bag = view.bag.map(({ item, n }, k) => {
      const before = items.slice(0, k);
      return { item, n, value: view.worth(item, count(before, item) + view.idleRooms(before, item)) };
    });
    const order = ({ item }) => throwFirst.indexOf(kindOf(item));
    const kept = spared.slice();
    const thrown = [];
    let left2 = bag;
    for (const worst of [...bag].sort((a, b) => a.value - b.value || order(a) - order(b) || b.n - a.n)) {
      if (kept.includes(worst.item)) {
        kept.splice(kept.indexOf(worst.item), 1);
        continue;
      }
      const rest = left2.filter((m) => m !== worst);
      if (worst.value && worst.value >= Math.min(tooGood, slotWorth(view, rest.map(({ item }) => item), drops2))) break;
      thrown.push(worst);
      left2 = rest;
    }
    const held = left2.map(({ item }) => item);
    return { held, thrown: thrown.map((m) => ({ ...m, reason: spareReason(view, m.item, held) })) };
  }
  function wishReason({ goal, best, exact, raise, board, limit, modifiers }, kind3, id) {
    if (kind3 === "extra") return extraReasons[goal === "rush" ? "rush" : "farm"];
    if (kind3 === "waystone") return `Adds a Waystone modifier for more loot. You have ${modifiers} of ${limit}.`;
    if (kind3 === "reward") return "Rerolls an Architect reward you don’t need.";
    if (kind3 === "upgrade") return raiseReason(raise, board[raise]);
    if (kind3 !== "add") return wishReasons[goal][kind3];
    if (!id) return wishReasons.rush.any([...best.values()][0].i);
    const fits3 = goal === "full" && exact ? wishReasons.full.snake : wishReasons[goal].add;
    return fits3(best.get(id).i, id);
  }
  function wishes(view, held, least, canDrop) {
    const { best, any, kinds: kinds2, worth } = view;
    const wanted = (item) => !held.includes(item) && canDrop(kindOf(item)) && worth(item) >= Math.max(leastWish, least);
    const except = medallionRooms.filter((id) => best.get(id)?.share !== 1);
    const chosen = [...best.keys()].map((id) => "add:" + id).filter(wanted).slice(0, any ? 1 : 2).map((item, n) => ({ item: any ? "add" : item, value: worth(item) * secondRoom ** n }));
    return [...chosen, ...kinds2.filter(wanted).map((item) => ({ item, value: worth(item) }))].sort((a, b) => b.value - a.value).slice(0, wishCount).map(({ item }) => ({ item, reason: wishReason(view, ...item.split(":")), ...item === "add" ? { except } : {} }));
  }

  // temple/temple-solver/visits.mjs
  var entrance3 = 76;
  var mostRooms = 3;
  var farmingValue = 250;
  var valuePerNewRoom = 12;
  var roomCost = 4;
  var tileCost = 1;
  var leastDrop = 15;
  var dropRate = 0.5;
  var early = ["upgrade", "add"];
  var late = ["add", "reward", "extra", "waystone"];
  var drops = {
    commander: [early, ["add", "waystone"]],
    smithy: [early, late],
    spymaster: [early, ["add", "reroll"]],
    legion: [early, late],
    surgeon: [early, late],
    alchemy: [early, late],
    thaumaturge: [early, ["add", "reward", "extra", "reroll"]],
    golem: [early, ["upgrade", "add", "reroll"]],
    sacrifice: [early, late]
  };
  var rarely = /* @__PURE__ */ new Set(["alchemy", "thaumaturge"]);
  var isRoom = (c) => c.id !== "path";
  var isDoor = (c) => lockedDoors.includes(c.id);
  var blocked = (c) => isDoor(c) || sealedLab(c);
  var dropsOf = (c) => drops[c.id]?.[Number(c.t >= 3)] ?? [];
  var chance = (c) => (c.t >= 3 ? 1 : 0.5) * (rarely.has(c.id) ? 0.5 : 1);
  var beforeArchitect = (board) => reachable(board.map((c) => c?.id === "architect" ? null : c));
  function lootRooms(state, board) {
    const floor = state.rush ? board : withoutSealedLabs(board);
    const active = reachable(floor);
    const rewards = exposedRewards(board, active).filter((i) => !isDoor(board[i]) && !biomes.includes(board[i].id));
    const forges = [...active].filter((i) => !state.rush && board[i].id === "smithy" && board[i].t >= 3);
    const inFront = beforeArchitect(floor);
    const all = [...rewards, ...forges];
    return { loot: all.filter((i) => inFront.has(i)), beyond: all.filter((i) => !inFront.has(i)) };
  }
  function waysFrom(board, walked, closed) {
    const cost = new Map([...walked].map((i) => [i, 0]));
    const from = /* @__PURE__ */ new Map();
    const queue = [...walked];
    for (const i of queue)
      for (const j of linked(board, i)) {
        const next = cost.get(i) + (isRoom(board[j]) ? roomCost : tileCost);
        if (closed(board[j]) || next >= (cost.get(j) ?? Infinity)) continue;
        cost.set(j, next);
        from.set(j, i);
        queue.push(j);
      }
    return [...from.keys()].map((i) => {
      const way = [];
      for (let j = i; !walked.has(j); j = from.get(j)) way.unshift(j);
      return { i, way, cost: cost.get(i) };
    });
  }
  var roomsIn2 = (board, tiles) => [...tiles].filter((i) => isRoom(board[i]));
  function bestRooms(board, worth, begin) {
    let best = { value: 0, walked: begin };
    const seen = /* @__PURE__ */ new Set();
    function add(walked, value) {
      if (value > best.value) best = { value, walked };
      const left2 = mostRooms - roomsIn2(board, walked).length;
      if (left2 <= 0) return;
      for (const { i, way, cost } of waysFrom(board, walked, blocked)) {
        const fresh = roomsIn2(board, way);
        if (!worth(i) || fresh.length > left2) continue;
        const next = /* @__PURE__ */ new Set([...walked, ...way]);
        const key = roomsIn2(board, next).sort((a, b) => a - b).join();
        if (seen.has(key)) continue;
        seen.add(key);
        add(next, value + fresh.reduce((sum, j) => sum + worth(j), 0) - cost);
      }
    }
    add(begin, 0);
    return best.walked;
  }
  function openDoor(board, worth, begin) {
    let walked = begin;
    const need = doorRooms(board);
    const rank = ({ i, cost }) => worth(i) - cost;
    for (let left2 = need - roomsIn2(board, walked).length; left2 > 0; left2 = need - roomsIn2(board, walked).length) {
      const pick = (closed) => waysFrom(board, walked, closed).filter(({ i, way }) => isRoom(board[i]) && roomsIn2(board, way).length <= left2).sort((a, b) => sealedLab(board[a.i]) - sealedLab(board[b.i]) || rank(b) - rank(a))[0];
      const next = pick(blocked) ?? pick(isDoor);
      if (!next) break;
      walked = /* @__PURE__ */ new Set([...walked, ...next.way]);
    }
    return walked;
  }
  function withLoot(board, loot, begin, boss) {
    const barriers = [blocked, isDoor];
    if (!boss) barriers.push((c) => c.id === "architect");
    return loot.reduce((walked, i) => {
      if (walked.has(i)) return walked;
      const ways = barriers.map((closed) => waysFrom(board, walked, closed).find((next) => next.i === i)?.way);
      return /* @__PURE__ */ new Set([...walked, ...ways.find(Boolean) ?? []]);
    }, begin);
  }
  function walkingOrder(board, walked, road = /* @__PURE__ */ new Set()) {
    const behind = /* @__PURE__ */ new Map([[entrance3, []]]);
    for (const [i, next] of behind)
      for (const j of linked(board, i)) {
        if (!walked.has(j) || behind.has(j)) continue;
        next.push(j);
        behind.set(j, []);
      }
    const depth = (i) => road.has(i) ? Infinity : 1 + Math.max(0, ...behind.get(i).map(depth));
    const shallowFirst = (a, b) => depth(a) === depth(b) ? 0 : depth(a) - depth(b);
    const visit = (i) => [i, ...behind.get(i).sort(shallowFirst).flatMap(visit)];
    return roomsIn2(board, visit(entrance3));
  }
  function lootReason({ id, t }) {
    if (id !== "smithy") return "Connected reward rooms usually disappear when you leave, even unopened.";
    return t === 4 ? "Take the Vaal Infuser and kill the boss for more." : "Take the Vaal Infuser to sell.";
  }
  function bossToFight(state, board) {
    const { step } = beginRun(board, state);
    return step === "update" || skipFight(board, state, step) ? void 0 : step;
  }
  var findsZantipi = ({ atlasReady, waystones, inventory = [] }) => atlasReady || waystones?.active > 0 || inventory.includes("waystone");
  function dropSources(state, board) {
    const active = reachable(board);
    const dead = vulnerableSpies(board, active, atlasRules(state).cap);
    const zantipi = findsZantipi(state);
    function kinds2(i) {
      if (sealedLab(board[i]) || dead.includes(i)) return [];
      return dropsOf(board[i]).filter((kind3) => kind3 !== "waystone" || zantipi);
    }
    return new Map([...active].map((i) => [i, kinds2(i)]));
  }
  function clearAdvice(state, board, slots = bagSize - (state.inventory?.length ?? 0), sources) {
    if (state.rush) return { clear: false, reason: "Take the shortest route to the boss." };
    if (state.smithies) return { clear: false, reason: "Prioritize Smithies that have Vaal Infusers." };
    if (!board[entrance3]) return { clear: false, reason: "Place the entrance Path first." };
    if (royalAtRisk(board) || beginRun(board, state).step === "atziri" && doorsNeed(board))
      return { clear: false, reason: "Protect Royal Access before opening the temple." };
    if ([...reachable(board)].some((i) => sealedLab(board[i])) && bossToFight(state, board))
      return { clear: false, reason: "Check the route to the boss before entering an Alchemy Lab." };
    const routes3 = waysFrom(withoutSealedLabs(board), /* @__PURE__ */ new Set([entrance3]), isDoor);
    const visits = routes3.filter(({ i }) => isRoom(board[i]));
    if (!visits.length) return { clear: false, reason: "Connect rooms to the entrance first." };
    const active = /* @__PURE__ */ new Set([entrance3, ...routes3.map(({ i }) => i)]);
    const layout = layoutOf(state);
    const matches = (id, i) => !id || (id === "architect" ? board[i]?.id === id : active.has(i) && fits(board, layout, i));
    if (layout && layout.every(matches))
      return { clear: true, reason: "Your custom layout is in place. Collect its rewards." };
    const paths2 = new Set(visits.flatMap(({ way }) => way)).size - visits.length;
    const bonuses2 = lootValue(totals(board, active, atlasRules(state)));
    const drops2 = sources ?? dropSources(state, board);
    const suppliers = visits.filter(({ i }) => drops2.get(i).length);
    const expected = suppliers.reduce((sum, { i }) => sum + dropRate * chance(board[i]), 0);
    const value = bonuses2 + Math.min(slots, expected) * leastDrop;
    const { n, gain, lost } = pace(state.farm ?? defaultFarm);
    const growth = n >= 3 ? Math.max(0, gain - lost) : 0;
    const target = farmingValue + growth * valuePerNewRoom;
    const effort2 = 1 + paths2 * tileCost / (visits.length * roomCost);
    if (value >= target * effort2) {
      const count2 = suppliers.length;
      const extra = slots && count2 ? ` ${count2} ${count2 === 1 ? "room" : "rooms"} can drop medallions.` : "";
      return { clear: true, reason: `The bonuses look worth clearing ${visits.length} rooms.${extra}` };
    }
    if (growth > 0 && value >= farmingValue * effort2)
      return { clear: false, reason: "Your temple is growing quickly. Take the best rooms and get your next hand sooner." };
    if (!slots && bonuses2 + expected * leastDrop >= target * effort2)
      return { clear: false, reason: "Your medallion bag is full. The loot alone looks too low for a full clear." };
    if (value >= target)
      return { clear: false, reason: "The rooms are spread out. Keep the run short to save walking time." };
    return { clear: false, reason: "The loot bonuses and medallion chances are still low for a full clear." };
  }
  function pickRooms(state, board, sources, value) {
    if (state.run?.atziri || state.run?.architectDefeated) return null;
    const goal = bossToFight(state, board);
    const locked = goal && doorsNeed(board) > 0;
    if (locked && goal === "atziri") return null;
    const boss = locked ? void 0 : goal;
    function worth(i) {
      const kinds2 = sources.get(i);
      if (!kinds2.some((kind3) => value(kind3) >= leastDrop)) return 0;
      return chance(board[i]) * kinds2.reduce((sum, kind3) => sum + value(kind3), 0) / kinds2.length;
    }
    const { loot } = lootRooms(state, board);
    const target = boss === "architect" ? board.map((c) => c?.id === "access" ? null : c) : board;
    const detour = boss && target.some(sealedLab) && bossRoute(withoutSealedLabs(target));
    const route = new Set(boss ? (detour?.ready ? detour : bossRoute(target)).tiles : [entrance3]);
    const road = reachable(board.map((c, i) => c && route.has(i) && !isDoor(c) ? c : null));
    const floor = boss === "atziri" && board.some(sealedLab) && withoutSealedLabs(board);
    const afterAccess = floor && beforeArchitect(floor);
    const beforeAccess = floor && beforeArchitect(floor.map((c) => c?.id === "access" ? null : c));
    const immediate = afterAccess ? loot.filter((i) => beforeAccess.has(i) || !afterAccess.has(i)) : loot;
    const visited = withLoot(board, immediate, road, boss);
    const best = state.rush ? visited : bestRooms(board, worth, visited);
    return {
      boss,
      loot,
      tiles: walkingOrder(board, boss ? openDoor(board, worth, visited) : best, boss && road),
      drops: (i) => !boss && !state.rush && worth(i) > 0
    };
  }
  function expectedDrops(board, sources, tiles, bossDrops) {
    const shares = /* @__PURE__ */ new Map();
    let count2 = 0;
    function add(kinds2, odds) {
      if (kinds2.length) count2 += odds;
      for (const kind3 of kinds2) shares.set(kind3, (shares.get(kind3) ?? 0) + odds / kinds2.length);
    }
    for (const i of tiles) add(sources.get(i), dropRate * chance(board[i]));
    add(bossDrops, 1);
    return { count: count2, shares };
  }
  function visitReason(board, i, { boss, loot, drops: drops2 }, kinds2, value) {
    if (loot.includes(i)) return lootReason(board[i]);
    if (drops2(i)) {
      const names = kinds2.filter((kind3) => value(kind3) >= leastDrop).sort((a, b) => value(b) - value(a)).map((kind3) => medallions[kind3][0]);
      return "Can drop " + [names.slice(0, -1).join(", "), names.at(-1)].filter(Boolean).join(" or ") + ".";
    }
    const why = sealedLab(board[i]) ? "Running it can cost you the Lab." : boss ? "It counts for the door." : "It’s on the way.";
    return rooms[board[i].id].name + ". " + why;
  }
  function advise(state, plan, board = plan.board) {
    if (plan.reroll) return { rooms: null, discards: [], wishes: [] };
    const view = weigh(state, plan);
    const sources = dropSources(state, board);
    const anything = Object.keys(medallions).filter((kind3) => kind3 !== "waystone" || findsZantipi(state));
    const expect = (run2) => {
      const boss = run2 ? run2.boss : bossToFight(state, board);
      const floor = withoutSealedLabs(board);
      const tiles = run2?.tiles ?? (boss ? reachable(floor) : beforeArchitect(floor));
      return expectedDrops(board, sources, tiles, boss ? anything : []);
    };
    const drops2 = expect(null);
    let { held, thrown } = discards(view, drops2, state.kept);
    let least;
    let run;
    let clearing;
    function choose() {
      least = slotWorth(view, held, drops2);
      clearing = clearAdvice(state, board, view.slots - held.length, sources);
      run = clearing.clear ? null : pickRooms(state, board, sources, value);
    }
    function value(kind3) {
      const worth = held.length < view.slots ? view.another(kind3, held) : 0;
      return worth >= least ? worth : 0;
    }
    choose();
    if (run && !run.tiles.length) {
      ;
      ({ held, thrown } = discards(view, expectedDrops(board, sources, [], []), state.kept));
      choose();
    }
    const { shares } = run ? expect(run) : drops2;
    return {
      clearing,
      boss: run?.boss,
      behind: run?.loot.filter((i) => !run.tiles.includes(i)) ?? [],
      rooms: run?.tiles.map((i) => ({
        i,
        reason: visitReason(board, i, run, sources.get(i), value),
        ...run.loot.includes(i) || run.drops(i) ? {} : { small: true }
      })) ?? null,
      discards: thrown,
      wishes: held.length < view.slots ? wishes(view, held, least, (kind3) => shares.has(kind3)) : []
    };
  }
  function finishTurn(state, plan) {
    return recordPlan(state, plan, plan.reroll, advise(state, plan).discards.map(({ n }) => n));
  }

  // temple/temple-solver/icons.mjs
  var artwork = {
    ...Object.fromEntries(biomes.map((biome) => [biome, "IconBiome" + biome])),
    gems: "IconRewardGem",
    augments: "IconRewardSocketable",
    tablets: "IconRewardTablet",
    uniques: "IconRewardUnique",
    extraction: "IconRewardExtract",
    garrison: "IconGarrison",
    armoury: "IconArmoury",
    commander: "IconCommander",
    spymaster: "IconViperSpymaster",
    smithy: "IconSmithy",
    alchemy: "IconAlchemyLab",
    legion: "IconViperLegionBarracks",
    transcendent: "IconTranscendentBarracks",
    synth: "IconSynthflesh",
    surgeon: "IconFleshSurgeon",
    golem: "IconGolemWorks",
    thaumaturge: "IconThaumaturge",
    corruption: "IconCorruption",
    sacrifice: "IconSacrificialChamber",
    generator: "IconGenerator",
    vault: "IconVault",
    architect: "IconArchitect",
    access: "IconAccessChamber",
    reward: "IconRewardCurrency",
    sacrificial: "SacrificeRoom",
    atziri: "IconAtziri"
  };
  var medallionArt = {
    lock: "MedallionPreventDeletionOfRoom",
    upgrade: "MedallionLevelUpRoom",
    reroll: "MedallionRerollRemainingRewardRoom",
    add: "MedallionBonusRoom",
    extra: "MedallionExtraRewardRoom",
    reward: "MedallionRerollRewardRoom",
    waystone: "MedallionRandomWaystoneModifier"
  };

  // temple/temple-solver/capture-match.mjs
  function imageData({ width: w, height: h, data: pixels }) {
    const g = new Float32Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) {
      const light = 0.25 * pixels[j] + 0.6 * pixels[j + 1] + 0.15 * pixels[j + 2];
      g[i] = (light - 20) * pixels[j + 3] / 255 + 20;
    }
    return { w, h, g, pixels };
  }
  async function loadTemplates(readAsset) {
    const entries = [...Object.entries(artwork), ...Object.entries(medallionArt)];
    return Promise.all(
      entries.map(async ([id, file]) => {
        const img = await readAsset("./assets/" + file + ".webp");
        const name = file.replace(/^Icon/, "").replace(/^Medallion/, "M");
        const kind3 = id === "atziri" ? "anchor" : file.startsWith("Medallion") ? "medal" : "room";
        return {
          ...img,
          id,
          kind: kind3,
          name,
          pts: sampleIcon(img),
          smoothed: sampleIcon(img, 16, Math.max(1, Math.floor(img.w / 42))),
          color: chroma(img, img.w / 2, img.h / 2, img.w * 0.26)
        };
      })
    );
  }
  function chroma(image, x, y, radius) {
    let red = 0, blue = 0, total = 0;
    const { w, pixels } = image;
    for (let j = -Math.floor(radius); j <= radius; j++)
      for (let i = -Math.floor(radius); i <= radius; i++) {
        if (i * i + j * j > radius * radius) continue;
        const k = (Math.round(y + j) * w + Math.round(x + i)) * 4;
        const r = pixels[k], g = pixels[k + 1], b = pixels[k + 2], a = pixels[k + 3];
        red += (r - g) * a;
        blue += (b - g) * a;
        total += (r + g + b) * a;
      }
    return [red * 3 / Math.max(total, 1), blue * 3 / Math.max(total, 1)];
  }
  function level(points) {
    const mean = points.reduce((sum, p) => sum + p.lv, 0) / points.length;
    const rms = Math.sqrt(points.reduce((sum, p) => sum + (p.lv - mean) ** 2, 0));
    return points.map((p) => ({ ...p, lv: (p.lv - mean) / rms }));
  }
  function sampleIcon(t, n = 16, blur = 0) {
    const points = [];
    for (let v = 0; v < n; v++)
      for (let u = 0; u < n; u++) {
        let x = (u + 0.5) / n - 0.5, y = (v + 0.5) / n - 0.5;
        if (x * x + y * y > 0.242) continue;
        let j = Math.floor(t.w * (x + 0.5)) + Math.floor(t.h * (y + 0.5)) * t.w;
        let lv = t.g[j];
        if (blur) {
          let sum = 0;
          for (let b = -blur; b <= blur; b++) for (let a = -blur; a <= blur; a++) sum += t.g[j + b * t.w + a];
          lv = sum / (2 * blur + 1) ** 2;
        }
        points.push({ x, y, lv });
      }
    return level(points);
  }
  function playerStandsAt({ w, h, pixels }, x, y, dx) {
    if (x < dx * 0.1 || y < dx * 0.44 || x + dx * 0.1 >= w || y >= h) return false;
    let green = 0;
    let samples = 0;
    for (let row = Math.round(y - dx * 0.44); row <= y - dx * 0.12; row++) {
      for (let col = Math.round(x - dx * 0.1); col <= x + dx * 0.1; col++) {
        const k = 4 * (row * w + col);
        if (pixels[k + 1] > pixels[k] + 8 && pixels[k + 1] > pixels[k + 2] + 35) green++;
        samples++;
      }
    }
    return green > samples * 0.35;
  }
  function colorSettles(color, best, next) {
    const gap = (t) => Math.hypot(color[0] - t.color[0], color[1] - t.color[1]);
    return gap(best) < 0.15 && gap(next) - gap(best) > 0.2;
  }
  function edgeScore(image, points, cx, cy, size) {
    let count2 = 0, sum = 0, squared = 0, weight = 0, norm = 0, dot = 0;
    for (const p of points) {
      const x = cx + Math.round(p.x * size);
      const y = cy + Math.round(p.y * size);
      if (x < 0 || x >= image.w || y < 0 || y >= image.h) continue;
      const light = image.g[y * image.w + x];
      sum += light;
      squared += light * light;
      weight += p.lv;
      norm += p.lv * p.lv;
      dot += p.lv * light;
      count2++;
    }
    if (count2 < points.length * 0.6) return -1;
    const contrast = Math.max(20 * count2, squared - sum * sum / count2);
    const energy = norm - weight * weight / count2;
    if (energy < 0.26) return -1;
    return (dot - sum * weight / count2) / Math.sqrt(contrast * energy) - 0.1 * (1 - count2 / points.length);
  }
  function scan(s, t, x, y, size) {
    const n = t.pts.length, weights2 = new Float32Array(n), offsets = new Int32Array(n);
    const edge = Math.round(size * 15 / 32);
    const right2 = Math.min(s.w - 1, x[1]), bottom = Math.min(s.h - 1, y[1]);
    let best = -1, bx, by;
    for (let i = 0; i < n; i++) {
      const p = t.pts[i];
      weights2[i] = p.lv;
      offsets[i] = Math.round(p.x * size) + s.w * Math.round(p.y * size);
    }
    for (let j = Math.max(0, y[0]); j <= bottom; j++)
      for (let k = Math.max(0, x[0]); k <= right2; k++) {
        if (k < edge || j < edge || k + edge >= s.w || j + edge >= s.h) {
          const score = edgeScore(s, t.pts, k, j, size);
          if (score > best) {
            best = score;
            bx = k;
            by = j;
          }
          continue;
        }
        const offset = j * s.w + k;
        let sum = 0, squared = 0, dot = 0;
        for (let i = 0; i < n; i++) {
          const light = s.g[offsets[i] + offset];
          sum += light;
          squared += light * light;
          dot += weights2[i] * light;
        }
        const val = dot / Math.sqrt(Math.max(20 * n, squared - sum * sum / n));
        if (val > best) {
          best = val;
          bx = k;
          by = j;
        }
      }
    return [best, bx, by, size];
  }
  function bestMatch(s, types, x, y, sizes, rad, color) {
    const ranked = types.map((t) => {
      let best = [-1, x, y, 0];
      for (const size of sizes) {
        const r = scan(
          s,
          t,
          [Math.round(x) - rad, Math.round(x) + rad],
          [Math.round(y) - rad, Math.round(y) + rad],
          size
        );
        if (r[0] > best[0]) best = r;
      }
      if (color && t.color)
        best[0] -= Math.min(0.028, 0.08 * Math.hypot(color[0] - t.color[0], color[1] - t.color[1]));
      return [t.name, ...best];
    }).sort((a, b) => b[1] - a[1]);
    return [...ranked[0], ...ranked[1]?.slice(0, 2) ?? [null, -1]];
  }
  function tooltip(image, geometry) {
    const { g, w, h } = image;
    const { x, y, dx, dy } = geometry;
    const left2 = Math.max(0, Math.round(x - 12 * dx)), right2 = Math.min(w, Math.round(x + 12 * dx));
    const height = Math.max(2, Math.round(0.08 * dy));
    const top = Math.max(height, Math.round(y - dy));
    const bottom = Math.min(h - height, Math.round(y + 17 * dy));
    const stride = Math.max(1, Math.round(dx / 16));
    for (let row = bottom - 1; row >= top; row--) {
      let start2 = left2, misses = 0, hits = 0;
      for (let col = left2; col < right2; col += stride) {
        const k = row * w + col;
        const shade = g[k];
        if (shade < 15 && Math.abs(g[k - w] - shade) < 4 && g[k + height * w] - shade >= 2) {
          hits++;
          misses = 0;
          continue;
        }
        if (++misses * stride < dx * 0.6 && col + stride < right2) continue;
        const end = col - misses * stride;
        if (end - start2 > dx * 5 && hits * stride > (end - start2) * 0.63) {
          const first = Math.max(1, Math.round(row - dy * 9));
          const last = row - Math.round(dy * 1.85);
          for (let j = first; j < last; j++) {
            let edge = 0, samples = 0;
            for (let u = start2; u < end; u += stride) {
              const idx = j * w + u;
              if (g[idx + 2 * w] - g[idx - w] > 6) edge++;
              samples++;
            }
            if (edge > samples * 0.45) return { left: start2, right: end, top: j, bottom: row + height };
          }
        }
        hits = 0;
        start2 = col + stride;
        misses = 0;
      }
    }
  }
  function readLayout(image, geometry, templates, readGround2, readTier2, raisedByMedallion2) {
    const board = {}, uncertain = [], rivals = {};
    if (!geometry) return { board: null, uncertain };
    const { x, y, dx, dy } = geometry;
    const covered = tooltip(image, geometry);
    const hidden = [];
    const types = templates.filter((t) => t.kind === "room" && t.id !== "sacrificial").map((t) => ({ ...t, pts: t.smoothed }));
    const sides = types.map((t) => ({ ...t, pts: level(t.pts.filter((p) => Math.abs(p.x) > 0.22)) }));
    const sizes = [0.72, 0.78, 0.84, 0.9, 0.96, 1].map((z) => z * dx);
    const radius = Math.ceil(dx * 0.075);
    for (let i = 0; i < 81; i++) {
      const row = Math.floor(i / 9), col = i % 9;
      const cx = x + (col - row) * dx, cy = y + (col + row) * dy;
      if (cx < dx * 0.15 || cy < dy * 0.15 || cx >= image.w - dx * 0.15 || cy >= image.h - dy * 0.15) continue;
      const ground = readGround2(image, cx, cy, dx, dy);
      const marginX = (ground === void 0 ? 0.12 : 0.6) * dx;
      const marginY = (ground === void 0 ? 0.33 : 0.6) * dy;
      if (covered && cx > covered.left - marginX && cx < covered.right + marginX && cy > covered.top - marginY && cy < covered.bottom + marginY) {
        hidden.push(i);
        continue;
      }
      const clipped = cx < dx * 0.6 || cy < dy * 0.6 || cx >= image.w - dx * 0.6 || cy >= image.h - dy * 0.6;
      if (ground !== void 0 && (i !== 76 || ground?.mask & 4)) {
        board[i] = ground;
        continue;
      }
      const color = clipped ? null : chroma(image, cx, cy, dx * 0.21);
      let match = bestMatch(image, types, cx, cy, sizes, radius, color);
      const standing = playerStandsAt(image, cx, cy, dx);
      const unsure = match[1] > 0.5 && (match[1] < 0.65 || match[1] - match[6] < 0.07);
      if (standing || unsure && !clipped) {
        const beside = bestMatch(image, sides, cx, cy, sizes, radius);
        if (standing || beside[1] > 0.8 && beside[1] - beside[6] > 0.2) match = beside;
      }
      const [name, score, , , , next, second] = match;
      if (clipped && (score < 0.61 || score - second < 0.08)) continue;
      const best = types.find((t) => t.name === name);
      const rival = types.find((t) => t.name === next);
      const alike = score - second < 0.07 && !(score > 0.6 && color && rival && colorSettles(color, best, rival));
      if (score < (alike ? 0.7 : 0.49) || i === 76) {
        uncertain.push(i);
        continue;
      }
      const { id } = best;
      const level2 = rooms[id].max > 1 ? readTier2(image, cx, cy, dx, dy) : 1;
      const tier = level2 >= minimum(id) && level2 <= rooms[id].max ? level2 : null;
      board[i] = { id, t: tier };
      if (tier > minimum(id) && raisedByMedallion2(image, cx, cy, dx, dy)) board[i].upgraded = true;
      if (alike) rivals[i] = rival.id;
      if (!tier || alike) uncertain.push(i);
    }
    return { board, uncertain, hidden, rivals };
  }

  // temple/temple-solver/capture-board.mjs
  var pitch = 6 / 7;
  var entranceTile = 76;
  function diamondFraction({ w, h, pixels }, cx, cy, dx, dy, inner, match) {
    if (cx < dx || cy < dy || cx + dx >= w || cy + dy >= h) return;
    let hits = 0;
    let samples = 0;
    for (let y = Math.ceil(cy - dy); y <= cy + dy; y++) {
      const v = Math.abs(y - cy) / dy;
      for (let x = Math.ceil(cx - dx); x <= cx + dx; x++) {
        const d = v + Math.abs(x - cx) / dx;
        if (d < inner || d > 1) continue;
        const k = 4 * (y * w + x);
        if (match(pixels[k], pixels[k + 1], pixels[k + 2])) hits++;
        samples++;
      }
    }
    return hits / samples;
  }
  function selectedCard(image, { items, positions }) {
    const gold = (r, g, b) => r > 135 && g > 90 && b < g * 0.8;
    const frames = positions.map(
      ({ x, y, size }) => diamondFraction(image, x, y, size * 0.64, size * 0.55, 0.58, gold)
    );
    const [brightest, next = 0.075] = [...frames].sort((a, b) => b - a);
    return brightest > Math.max(0.05, 1.6 * next) ? items[frames.indexOf(brightest)] : null;
  }
  function readRebuilt(image, geometry, board, hand) {
    const card = board && hand && selectedCard(image, hand);
    if (card?.id !== "path") return {};
    const { x, y, dx, dy } = geometry;
    const active = reachable(board);
    const green = (r, g, b) => g > r + 6 && g > b + 7;
    const rebuilt = /* @__PURE__ */ new Set();
    const lit = [];
    for (let i = 0; i < 81; i++) {
      if (board[i] !== null) continue;
      const cx = x + (i % 9 - Math.floor(i / 9)) * dx;
      const cy = y + (i % 9 + Math.floor(i / 9)) * dy;
      const color = diamondFraction(image, cx, cy, dx * 0.94, dy * 0.94, 0, green);
      const facing = adj[i].filter((j) => card.mask & direction(i, j) && (board[j] === void 0 || board[j]?.id === "path"));
      if (color > 0.06) lit.push(facing);
      else if (color < 0.01) {
        for (const j of facing) if (active.has(j)) rebuilt.add(j);
      }
    }
    const sources = lit.map((facing) => facing.filter((j) => !rebuilt.has(j)));
    const plausible = !rebuilt.has(entranceTile) && sources.every((left2) => left2.length);
    if (!plausible || lit.length < 3 && !sources.some((left2) => left2.includes(entranceTile))) return {};
    const facts2 = Object.fromEntries([...rebuilt].map((j) => [j, { converted: true }]));
    for (const [j, ...others] of sources)
      if (!others.length && j !== entranceTile && active.has(j)) facts2[j] = { converted: false, proven: true };
    return facts2;
  }
  function rimLight({ w, h, pixels }, cx, cy, dx, dy) {
    let green = 0;
    let tint = 0;
    let samples = 0;
    let hidden = 0;
    for (let y = Math.ceil(cy - dy * 0.92); y <= cy + dy * 0.92; y++) {
      const v = Math.abs(y - cy) / dy;
      for (let x = Math.ceil(cx - dx * 0.92); x <= cx + dx * 0.92; x++) {
        if (v + Math.abs(x - cx) / dx < 0.84 || v + Math.abs(x - cx) / dx > 0.92) continue;
        if (x < 0 || y < 0 || x >= w || y >= h) {
          hidden++;
          continue;
        }
        const k = 4 * (y * w + x);
        green += pixels[k + 1];
        tint += pixels[k + 1] - pixels[k + 2];
        samples++;
      }
    }
    return samples > hidden ? { green: green / samples, tint: tint / samples } : null;
  }
  function readLit(image, geometry, board, offered2 = []) {
    const { x, y, dx, dy } = geometry;
    const rims = Object.keys(board).flatMap((key) => {
      const i = Number(key);
      const rim = rimLight(image, x + (i % 9 - Math.floor(i / 9)) * dx, y + (i % 9 + Math.floor(i / 9)) * dy, dx, dy);
      return rim && board[i]?.id !== "path" ? [{ i, ...rim }] : [];
    });
    if (!rims.length) return [];
    const middle = (key) => rims.map((rim) => rim[key]).sort((a, b) => a - b)[Math.floor(rims.length / 2)];
    const [green, tint] = [middle("green"), middle("tint")];
    return rims.flatMap((rim) => {
      if (board[rim.i] && !offered2.includes(board[rim.i].id)) return [];
      return rim.green > green * 1.5 && rim.tint > tint + 6 ? [rim.i] : [];
    });
  }
  function diagonalEdges({ w, h, g }) {
    const span = w + Math.ceil(h / pitch);
    const rows = new Float32Array(span);
    const columns = new Float32Array(span);
    for (let y = 1; y < h - 1; y++) {
      const offset = Math.round(y / pitch);
      for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
        const a = g[i + 1] - g[i - 1];
        const b = g[i + w] - g[i - w];
        const edge = Math.abs(a + b) - Math.abs(a - b);
        if (edge > 0) columns[offset + x] += Math.min(15, edge);
        else rows[offset + w - x] -= Math.max(-15, edge);
      }
    }
    return [rows, columns];
  }
  function period(edges, limit) {
    const corr = new Float64Array(limit * 3 + 1);
    for (const signal of edges) {
      const residual = new Float32Array(signal.length);
      let sum = 0;
      for (let i = -7; i < signal.length; i++) {
        if (i + 7 < signal.length) sum += signal[i + 7];
        if (i >= 8) sum -= signal[i - 8];
        if (i >= 0) residual[i] = signal[i] - sum / 15;
      }
      for (let lag = 0; lag < corr.length; lag++) {
        let sum2 = 0;
        for (let i = lag; i < signal.length; i++) sum2 += residual[i] * signal[i - lag];
        corr[lag] += sum2;
      }
    }
    if (!(corr[0] > 0)) return null;
    let quality = 0;
    let step = 0;
    for (let n = 30; n < limit; n += 0.25) {
      const score = (3 * corr[Math.round(n)] + 2 * corr[Math.round(n * 2)] + corr[Math.round(n * 3)]) / (6 * corr[0]);
      if (score > quality) {
        quality = score;
        step = n;
      }
    }
    return quality > 0.12 ? step : null;
  }
  function axisOrigin(signal, step) {
    const omega = 2 * Math.PI / step;
    let a = 0;
    let b = 0;
    for (let i = 0; i < signal.length; i++) {
      a += Math.cos(i * omega) * signal[i];
      b += Math.sin(i * omega) * signal[i];
    }
    const offset = Math.atan2(b, a) / omega;
    const bars = [];
    for (let i = offset; i < signal.length; i += step) {
      let weight = 0;
      for (let k = -1; k <= 1; k += 2) {
        for (let j = 0.025; j <= 0.085; j += 0.01) {
          weight += signal[Math.round(i + step * j * k)] || 0;
          weight -= signal[Math.round(i + step * (j + 0.2) * k)] || 0;
        }
      }
      bars.push(weight);
    }
    let best = -Infinity;
    let start2 = 0;
    for (let i = 0; i + 9 < bars.length; i++) {
      let score = 0;
      for (let j = 0; j <= 9; j++) score += bars[i + j];
      if (score > best) {
        best = score;
        start2 = i;
      }
    }
    const strong = bars.slice(start2, start2 + 10).filter((v) => v > best * 0.025).length;
    return { pos: offset + (start2 + 0.5) * step, strong };
  }
  var lighting = /* @__PURE__ */ new WeakMap();
  function calibrate(image, x, y, dx, dy) {
    const { g, w, h } = image;
    const shadows = [];
    const highlights = [];
    for (let i = 0; i < 81; i++) {
      const row = Math.floor(i / 9);
      const col = i % 9;
      const cx = x + (col - row) * dx;
      const cy = y + (col + row) * dy;
      if (cx < dx || cx >= w - dx || cy < dy || cy >= h - dy) continue;
      for (const u of [-1, 1]) {
        for (const v of [-1, 1]) {
          for (const t of [-0.31, 0.31]) {
            let dark = Infinity;
            let bright = 0;
            for (let d = 0.32; d <= 0.48; d += 0.012) {
              const px = Math.round(cx + u * (d + t) * dx);
              const py = Math.round(cy + v * (d - t) * dy);
              const level2 = g[py * w + px];
              dark = Math.min(dark, level2);
              bright = Math.max(bright, level2);
            }
            shadows.push(dark);
            highlights.push(bright);
          }
        }
      }
    }
    shadows.sort((a, b) => a - b);
    highlights.sort((a, b) => b - a);
    const floor = shadows[Math.floor(shadows.length * 0.14)];
    const border = highlights[Math.floor(highlights.length * 0.018)];
    const scale = (border - floor) / 82;
    if (scale > 0.5 && scale < 1.7 && floor < 26) lighting.set(image, { floor, scale });
    else lighting.delete(image);
  }
  function tone(image, value) {
    const exposure2 = lighting.get(image);
    return exposure2 ? exposure2.floor + (value - 4) * exposure2.scale : value;
  }
  function entrance4(image, x, y, dx, dy) {
    const { g, w, h } = image;
    if (x < 0.75 * dx || y < 0.75 * dy || x >= w - 0.75 * dx || y >= h - 0.75 * dy) return false;
    if (!readGround(image, x + dx, y - dy, dx, dy)) return false;
    const minimum2 = tone(image, 23);
    const maximum = tone(image, 65);
    const contrast = 7 * (lighting.get(image)?.scale ?? 1);
    let ring = 0;
    for (let i = 0; i < 40; i++) {
      const angle = i * 0.12;
      const u = dx * Math.cos(angle);
      const v = dy * Math.sin(angle);
      const sample = (r) => g[Math.round(y + r * v) * w + Math.round(x + r * u)];
      let peak = 0;
      for (let r = 0.52; r < 0.69; r += 0.015) peak = Math.max(peak, sample(r));
      if (peak > minimum2 && peak < maximum && peak > Math.max(sample(0.45), sample(0.72)) + contrast) ring++;
    }
    return ring >= 24;
  }
  function shrink({ w, h, g }, ratio) {
    const [width2, height] = [Math.floor(w * ratio), Math.floor(h * ratio)];
    const columns = Array.from({ length: width2 + 1 }, (_, i) => Math.round(i / ratio));
    const rows = Array.from({ length: height + 1 }, (_, i) => Math.round(i / ratio));
    const small = new Float32Array(width2 * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width2; x++) {
        let sum = 0;
        for (let j = rows[y]; j < rows[y + 1]; j++) {
          for (let i = columns[x]; i < columns[x + 1]; i++) sum += g[j * w + i];
        }
        small[y * width2 + x] = sum / ((rows[y + 1] - rows[y]) * (columns[x + 1] - columns[x]));
      }
    }
    return { w: width2, h: height, g: small };
  }
  function anchorBoard(image, edges, step, marker, bestMatch2) {
    const rows = axisOrigin(edges[0], step);
    const columns = axisOrigin(edges[1], step);
    if (Math.min(rows.strong, columns.strong) < 5) return null;
    const dx = step / 2;
    const dy = dx * pitch;
    const x = (columns.pos - rows.pos + image.w) / 2;
    const y = (columns.pos + rows.pos - image.w) * pitch / 2;
    calibrate(image, x, y, dx, dy);
    let fallback = null;
    for (let off = 0; off <= 2; off++) {
      for (let r = -off; r <= off; r++) {
        for (let c = -off; c <= off; c++) {
          if (Math.max(Math.abs(c), Math.abs(r)) !== off) continue;
          const origin = { x: x + (c - r) * dx, y: y + (c + r) * dy, dx, dy };
          if (!fallback && entrance4(image, origin.x - 5 * dx, origin.y + 13 * dy, dx, dy)) fallback = origin;
          if (findPortrait(image, origin, marker, bestMatch2, 0.075)?.score > 0.53)
            return centerBoard(image, origin, marker, bestMatch2);
        }
      }
    }
    return fallback && centerBoard(image, fallback, marker, bestMatch2);
  }
  function findPortrait(image, { x, y, dx, dy }, marker, bestMatch2, radius) {
    const [px, py] = [x + 5 * dx, y + 3 * dy];
    if (px < dx * 0.5 || py < dy * 0.5 || px > image.w - dx * 0.5 || py > image.h - dy * 0.5) return null;
    const sizes = [0.73, 0.77, 0.8, 0.83, 0.87].map((f) => f * dx);
    const [, score, col, row] = bestMatch2(image, marker, px, py, sizes, Math.max(2, Math.ceil(dx * radius)));
    return { score, x: col - px - dx * 0.01, y: row - py + dx * 0.013 };
  }
  function centerBoard(image, board, marker, bestMatch2) {
    const { x, y, dx, dy } = board;
    const portrait = findPortrait(image, board, marker, bestMatch2, 0.16);
    const off = portrait?.score > 0.7 && Math.hypot(portrait.x, portrait.y) > dx * 0.045;
    if (!off) return board;
    const centered = { x: x + portrait.x, y: y + portrait.y, dx, dy };
    calibrate(image, centered.x, centered.y, dx, dy);
    return centered;
  }
  function locateBoard(image, templates, bestMatch2) {
    const edges = diagonalEdges(image);
    const step = period(edges, Math.floor(Math.min(image.w, image.h) / 3));
    if (!step) return null;
    const marker = templates.filter((t) => t.name === "Atziri");
    const board = anchorBoard(image, edges, step, marker, bestMatch2);
    if (board || step < 80) return board;
    const ratio = 70 / step;
    const draft = locateBoard(shrink(image, ratio), templates, bestMatch2);
    if (!draft || Math.abs(draft.dx - 35) > 1) return null;
    const [x, y, dx] = [draft.x / ratio, draft.y / ratio, step / 2];
    calibrate(image, x, y, dx, dx * pitch);
    return centerBoard(image, { x, y, dx, dy: dx * pitch }, marker, bestMatch2);
  }
  var stoneShares = [0.1, 0.25, 0.5, 0.75, 0.9, 0.95];
  var stoneLight = [11, 16, 23, 32, 42, 50];
  function readStone({ g, w, h }, { x, y, dx, dy }) {
    const samples = [];
    for (let k = 0; k < 9; k++) {
      for (const [col, row] of [
        [k, -1],
        [k, 9],
        [-1, k],
        [9, k]
      ]) {
        if (row === -1 && k > 2 || row === 9 && k > 2 && k < 6) continue;
        const cx = x + (col - row) * dx;
        const cy = y + (col + row) * dy;
        if (cx < dx || cy < dy || cx >= w - dx || cy >= h - dy) continue;
        for (let v = -12; v <= 12; v++) {
          for (let u = Math.abs(v) - 12; u <= 12 - Math.abs(v); u++)
            samples.push(g[Math.round(cy + v / 20 * dy) * w + Math.round(cx + u / 20 * dx)]);
        }
      }
    }
    if (samples.length < 2e3) return null;
    samples.sort((a, b) => a - b);
    const seen = stoneShares.map((share) => samples[Math.floor(share * samples.length)]);
    return { seen, off: seen[2] < 17 || seen[2] > 32 };
  }
  function evenLight({ w, h, pixels }, stone) {
    const seen = stone.seen.slice();
    for (let i = 1; i < seen.length; i++) seen[i] = Math.max(seen[i], seen[i - 1] + 0.5);
    const slope = (a, b) => (stoneLight[b] - stoneLight[a]) / (seen[b] - seen[a]);
    const last = seen.length - 1;
    const curve = Uint8ClampedArray.from({ length: 256 }, (_, level2) => {
      const i = seen.findIndex((v) => level2 < v);
      if (i === 0) return stoneLight[0] - (seen[0] - level2) * slope(0, 1);
      if (i < 0) return stoneLight[last] + (level2 - seen[last]) * slope(2, last);
      return stoneLight[i - 1] + (level2 - seen[i - 1]) * slope(i - 1, i);
    });
    const data = new Uint8ClampedArray(pixels.length);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = curve[pixels[i]];
      data[i + 1] = curve[pixels[i + 1]];
      data[i + 2] = curve[pixels[i + 2]];
      data[i + 3] = pixels[i + 3];
    }
    return { width: w, height: h, data };
  }
  function visibleEdges({ g, w }, x, y, dx, dy, floor) {
    let edges = 0;
    for (const u of [-1, 1]) {
      for (const v of [-1, 1]) {
        let peak = 0;
        for (let d = 0.38; d <= 0.51; d += 0.012) {
          for (const t of [-0.08, 0, 0.08]) {
            const px = Math.round(x + u * dx * (d + t));
            const py = Math.round(y + v * dy * (d - t));
            peak = Math.max(peak, g[py * w + px]);
          }
        }
        if (peak > floor + 2.5) edges++;
      }
    }
    return edges >= 2;
  }
  function pathExits(image, x, y, dx, dy) {
    const { g, w } = image;
    const rail = tone(image, 38);
    let mask = 0;
    let rails = 0;
    for (const [u, v, bit] of [
      [1, -1, 1],
      [1, 1, 2],
      [-1, 1, 4],
      [-1, -1, 8]
    ]) {
      let wall = 0;
      for (let d = 0.13; d <= 0.44; d += 0.01) {
        let total = 0;
        for (let j = -5; j <= 5; j++) {
          const px = Math.round(x + u * dx * (d + j * 0.02));
          const py = Math.round(y + v * dy * (d - j * 0.02));
          total += g[py * w + px];
        }
        wall = Math.max(wall, total / 11);
      }
      if (wall >= tone(image, 49)) continue;
      mask |= bit;
      for (const side of [-1, 1]) {
        for (let j = 0.11; j < 0.29; j += 0.012) {
          const px = Math.round(x + u * dx * (0.3 + j * side));
          const py = Math.round(y + v * dy * (0.3 - j * side));
          if (g[py * w + px] > rail) {
            rails++;
            break;
          }
        }
      }
    }
    return rails >= 2 ? mask : 0;
  }
  function readGround(image, x, y, dx, dy) {
    const { g, w, h } = image;
    if (x < dx * 0.6 || x >= w - dx * 0.6 || y < dy * 0.6 || y >= h - dy * 0.6) return;
    let sum = 0;
    let peak = 0;
    let count2 = 0;
    for (let a = Math.round(y - dy * 0.13); a <= y + dy * 0.13; a++) {
      for (let b = Math.round(x - dx * 0.13); b <= x + dx * 0.13; b++) {
        const value = g[a * w + b];
        sum += value;
        peak = Math.max(peak, value);
        count2++;
      }
    }
    const level2 = sum / count2;
    if (level2 > tone(image, 35) || peak > tone(image, 56)) return;
    if (level2 >= tone(image, 12)) {
      const mask = pathExits(image, x, y, dx, dy);
      if (mask && mask & mask - 1) return { id: "path", t: 1, mask };
    }
    if (level2 >= 1 && level2 < tone(image, 15) && peak < tone(image, 24) && visibleEdges(image, x, y, dx, dy, level2))
      return null;
  }
  function digitPeaks(profile, offset, dx, threshold) {
    const radius = Math.round(0.04 * dx);
    const peaks = [];
    for (let i = radius; i < profile.length - radius; i++) {
      const x = i + offset;
      const v = profile[i];
      if (x <= 0.14 * dx || x >= 0.49 * dx || v <= threshold) continue;
      let isPeak = true;
      for (let j = 1; j <= radius; j++) {
        if (profile[i - j] > v || profile[i + j] >= v) isPeak = false;
      }
      if (isPeak) peaks.push(x);
    }
    return peaks;
  }
  function romanVScore(rows, offset, dx, dy) {
    const depth = Math.max(1, Math.round(0.064 * dy));
    const average = (start2) => {
      const band = rows.slice(start2, start2 + depth);
      const profile = rows[0].map((_, i) => band.reduce((sum, row) => sum + row[i], 0) / depth);
      const peak = Math.max(
        1,
        ...profile.slice(Math.round(0.16 * dx - offset), Math.round(0.46 * dx - offset) + 1)
      );
      return profile.map((v) => v / peak);
    };
    const top = average(0);
    const bottom = average(rows.length - depth);
    const gain = bottom.map((v, i) => v - top[i]);
    const radius = Math.max(1, Math.round(0.08 * dx));
    let score = 0;
    for (let center2 = Math.round(0.32 * dx - offset); center2 <= 0.46 * dx - offset; center2++) {
      const left2 = Math.min(...gain.slice(center2 - radius, center2));
      const right2 = Math.min(...gain.slice(center2 + 1, center2 + radius + 1));
      score = Math.max(score, gain[center2] - Math.max(left2, right2));
    }
    return score;
  }
  function readTier(image, x, y, dx, dy) {
    const { pixels, w, h } = image;
    const start2 = Math.round(x + 0.08 * dx);
    const end = Math.floor(x + 0.57 * dx);
    const first = Math.round(y + 0.225 * dy);
    const baseline = Math.round(y + 0.376 * dy);
    const last = Math.max(Math.floor(y + 0.39 * dy), baseline);
    if (start2 < 0 || end >= w || first < 0 || last >= h || last <= first) return null;
    const rows = [];
    for (let j = first; j <= last; j++) {
      const row = [];
      for (let i = start2; i <= end; i++) row.push(pixels[(j * w + i) * 4 + 1]);
      rows.push(row);
    }
    const peaks = (values2) => digitPeaks(values2, start2 - x, dx, tone(image, 50));
    const top = peaks(rows[0]);
    const bottom = peaks(rows.at(-1));
    if (top.length === 3 && bottom.length >= 2 && bottom.at(-1) < top[2] - dx * 0.035 && bottom[1] > top[1] + dx * 0.025)
      return 4;
    const candidates = peaks(
      rows[0].map((_, i) => {
        const column = rows.map((row) => row[i]).sort((a, b) => a - b);
        const position = (column.length - 1) * 0.3;
        const low = Math.floor(position);
        return column[low] + (column[low + 1] - column[low]) * (position - low);
      })
    );
    if (!candidates.some((px) => px > 0.16 * dx)) return 1;
    if (dx < 21) return null;
    const slope = romanVScore(rows.slice(0, baseline - first + 1), start2 - x, dx, dy);
    if (slope > 0.75 && candidates.some((px) => px < dx * 0.275)) return 4;
    if (slope > 0.65) return null;
    const bars = candidates.filter((px) => rows.some((row) => peaks(row).includes(px)));
    if (dx < 31 && bars.length === 2 && bars[1] > 0.38 * dx) return null;
    if (bars.length !== 2 && bars.length !== 3) return null;
    if (bars.some((v, i) => i && v - bars[i - 1] > 0.158 * dx)) return null;
    return bars.length;
  }
  function raisedByMedallion({ pixels, w, h }, x, y, dx, dy) {
    const samples = [];
    const [left2, right2] = [Math.round(x + 0.16 * dx), Math.floor(x + 0.5 * dx)];
    const [first, last] = [Math.round(y + 0.225 * dy), Math.round(y + 0.39 * dy)];
    if (left2 < 0 || right2 >= w || first < 0 || last >= h) return false;
    for (let j = first; j <= last; j++)
      for (let i = left2; i <= right2; i++) {
        const k = (j * w + i) * 4;
        samples.push([pixels[k + 1], pixels[k]]);
      }
    samples.sort(([a], [b]) => a - b);
    const bright = samples[Math.floor(samples.length * 0.97)][0];
    const tints = samples.filter(([green]) => green && green >= bright * 0.82).map(([green, red]) => 1 - red / green);
    tints.sort((a, b) => a - b);
    return tints[Math.floor(tints.length / 2)] > 0.14;
  }

  // temple/temple-solver/capture-trays.mjs
  var directions = [
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1]
  ];
  function diamond({ w, h, g }, x, y, radius) {
    let count2 = 0;
    let edge = 0;
    let inside = 0;
    for (const [sx, sy] of directions) {
      for (let i = 1; i < 8; i++) {
        const u = sx * i / 8;
        const v = sy * (8 - i) * 0.84 / 8;
        const col = Math.round(x + u * radius);
        const row = Math.round(y + v * radius);
        if (col < 0 || col >= w || row < 0 || row >= h) continue;
        count2++;
        edge += Math.min(66, g[row * w + col]);
        inside += g[Math.round(y + v * radius * 0.84) * w + Math.round(x + u * radius * 0.84)];
      }
    }
    return count2 >= 14 ? (edge - inside) / count2 : 0;
  }
  function cardFrame(image, dx, row, left2, right2) {
    let best = null;
    const step = Math.max(1, Math.round(dx / 43));
    for (let y = Math.round(row - dx * 0.12); y <= row + dx * 0.12; y += step) {
      if (y < 0 || y >= image.h) continue;
      for (let x = Math.ceil(left2); x <= right2; x += step) {
        for (let ratio = 1.06; ratio <= 1.16; ratio += 0.025) {
          const score = diamond(image, x, y, dx * ratio);
          if (score > (best?.score ?? 21)) best = { x, y, score, size: 2.2 * dx };
        }
      }
    }
    return best;
  }
  function cardColumn(image) {
    const { w, h } = image;
    const candidates = [];
    for (let dx = Math.max(17, h / 26); dx < Math.min(w / 2, h / 3.6, 130); dx *= 1.05) {
      const step = Math.max(1, Math.round(dx / 24));
      for (let y = Math.ceil(dx); y < h - dx; y += step) {
        for (let x = Math.ceil(dx * 1.05); x < Math.min(w - dx, dx * 1.6); x += step) {
          const score = diamond(image, x, y, dx * 1.09);
          if (score > 24) candidates.push({ x, y, dx, score });
          if (candidates.length > 2e3) return;
        }
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    for (const a of candidates.slice(0, 40)) {
      const b = candidates.find(
        (b2) => Math.abs(a.x - b2.x) < a.dx * 0.1 && Math.abs(a.dx - b2.dx) < a.dx * 0.1 && Math.abs(Math.abs(a.y - b2.y) - a.dx * 2.07) < a.dx * 0.18
      );
      if (b) return { dx: Math.abs(a.y - b.y) / 2.07, center: Math.round((a.y + b.y) / 2), x: a.x };
    }
  }
  function cardFrames(image, geometry) {
    const column = geometry ? { dx: geometry.dx, center: geometry.y + 8 * geometry.dy } : cardColumn(image);
    if (!column) return [];
    const { dx, center: center2 } = column;
    const left2 = geometry ? 0 : Math.max(0, column.x - dx * 0.16);
    const right2 = geometry ? geometry.x - 9.75 * dx : column.x + dx * 0.16;
    if (left2 > right2) return [];
    const centers = [];
    for (const i of [-1, 0, 1]) {
      const frame = cardFrame(image, dx, center2 + i * 1.035 * dx, left2, right2);
      if (frame) centers.push({ ...frame, i });
    }
    if (!centers.length) return [];
    const anchor = centers.reduce((a, b) => a.score > b.score ? a : b);
    const minX = Math.max(0, anchor.x - dx * 0.13);
    const maxX = Math.min(image.w - 1, anchor.x + dx * 0.13);
    const rows = [];
    for (let i = -11; i <= 11; i++) {
      if ((i - anchor.i) % 2) continue;
      const frame = i === anchor.i ? anchor : cardFrame(image, dx, center2 + i * 1.035 * dx, minX, maxX);
      if (frame) rows.push({ ...frame, i });
    }
    return rows;
  }
  function addCovered(slots, center2, height) {
    const last = Math.max(...slots.map(({ i: i2 }) => Math.abs(i2)));
    const missing = Array.from({ length: last + 1 }, (_, n) => 2 * n - last).filter((i2) => slots.every((p) => p.i !== i2));
    if (missing.length !== 1) return slots;
    const [i] = missing;
    const { x, size } = slots[0];
    const y = Math.round(center2 + i * 1.035 * size / 2.2);
    if (y < size / 2 || y > height - size / 2) return slots;
    return [...slots, { x, y, size, i, covered: true }].sort((a, b) => a.i - b.i);
  }
  function pathMask({ w, h, g }, { x, y, size }) {
    if (Math.min(x, w - x, y, h - y) < size * 0.27) return null;
    let mask = 0;
    const radius = size / 4.4;
    for (const [bit, [sx, sy]] of directions.entries()) {
      let sample = function(along, offset) {
        const u = x + sx * (along + offset) * radius / 20;
        const v = y + sy * (along - offset) * radius * 0.84 / 20;
        return g[Math.round(u) + Math.round(v) * w];
      };
      let peak = 0;
      let base = Infinity;
      for (let j = 4; j <= 13; j++) {
        let sum = 0;
        for (let i = -3; i <= 3; i++) sum += sample(j, i);
        peak = Math.max(peak, sum / 7);
        base = Math.min(base, sum / 7);
      }
      if (peak - base >= 17) continue;
      if (peak - base > 10) return null;
      for (const side of [-1, 1]) {
        let edge = 0;
        for (let i = 6; i <= 11; i++) {
          let line = 0;
          for (let j = 6; j <= 12; j++) line += sample(j, i * side);
          edge = Math.max(edge, line / 7);
        }
        if (edge < peak + 8) return null;
      }
      mask |= 1 << bit;
    }
    return mask & mask - 1 ? mask : null;
  }
  function slotEdges({ w, g }, x, top, dx) {
    let hits = 0;
    for (const sign of [-1, 1]) {
      for (let i = 1; i < 9; i++) {
        const row = (top + Math.round(i * dx * 0.19)) * w;
        let edge = 0;
        for (let p = Math.floor(dx * 0.83); p <= Math.ceil(dx * 0.98); p++) {
          const col = x + p * sign;
          if (col >= 0 && col < w) edge = Math.max(edge, g[row + col]);
        }
        const inner = x + Math.round(0.73 * dx) * sign;
        if (inner < 0 || inner >= w) continue;
        const inside = g[row + inner];
        if (edge > 9 && edge > inside + 3.5) hits++;
      }
    }
    return hits;
  }
  function medallionFrames(image, geometry, recognize) {
    const { w, h, g } = image;
    const left2 = geometry ? Math.max(0, Math.round(geometry.x + 9 * geometry.dx)) : Math.max(0, w - Math.min(h, 640));
    const center2 = geometry ? geometry.y + geometry.dy * 8 : 0;
    const d = geometry ? Math.max(2, Math.round(geometry.dx * 0.08)) : 4;
    const min = geometry ? Math.max(d, Math.floor(center2 - geometry.dx)) : d;
    const max = geometry ? Math.min(h, center2 + 6 * geometry.dx) : h;
    const rows = [];
    for (let j = min; j < max; j++) {
      let start2 = left2;
      let gap = 0;
      for (let i = left2; i <= w; i++) {
        const k = i + w * j;
        if (i < w && g[k] - g[k - w * d] > 3.5) {
          gap = 0;
          continue;
        }
        if (++gap < 2 && i < w) continue;
        const width2 = i - start2 - 1;
        const x = Math.round((start2 + i - 2) / 2);
        start2 = i + 1;
        const dx = geometry?.dx ?? width2 / 1.82;
        if (dx < 16 || dx > 130 || width2 < dx * 1.58 || width2 > dx * 1.99 || j + 1.7 * dx >= h) continue;
        if (x < dx * 0.94 || x >= w - dx * 0.94 || slotEdges(image, x, j, dx) < 10) continue;
        const y = Math.round(j + 0.73 * dx);
        if (geometry) {
          const line = ((y - center2) / dx - 0.54) / 1.035;
          if (line < -0.12 || line > 4.12 || Math.abs(line - Math.round(line)) > 0.12) continue;
        }
        if (!rows.some(
          (p) => Math.abs(p.size - dx * 1.82) < dx * 0.12 && Math.abs(p.y - y) < dx && Math.abs(p.x - x) < dx
        )) {
          rows.push({ x, y, size: dx * 1.82 });
          if (rows.length > 48) return [];
        }
      }
    }
    const aligned = geometry ? medalLattice(image, geometry, rows, recognize) : rows.filter(
      (p) => rows.some((q) => {
        if (Math.abs(p.size - q.size) > p.size * 0.08) return false;
        const gap = Math.abs(p.y - q.y);
        return Math.abs(p.x - q.x) < 0.08 * p.size && Math.abs(gap - p.size * 1.14) < p.size * 0.1;
      })
    );
    if (aligned.length > 6 || aligned.some((row) => Math.abs(row.x - aligned[0].x) > row.size * 2.4)) return [];
    return aligned.sort((a, b) => Math.abs(a.y - b.y) < a.size / 2 ? a.x - b.x : a.y - b.y);
  }
  function medalLattice(image, { dx, dy, y }, frames, recognize) {
    if (!frames.length) return [];
    const center2 = y + 8 * dy;
    const stride = 2.07 * dx;
    const line = (p) => Math.round(((p.y - center2) / dx - 0.54) / 1.035);
    const rowSets = [0, 1].map((parity) => frames.filter((p) => line(p) % 2 === parity));
    const firstRow = rowSets[0].length >= rowSets[1].length ? 0 : 1;
    const slots = rowSets[firstRow];
    const columns = firstRow === 0 ? 2 : 3;
    const first = Math.min(...slots.map((p) => p.x));
    const last = Math.max(...slots.map((p) => p.x));
    if (slots.length > 6 || last - first > (columns - 0.8) * stride) return [];
    for (let col = 1 - columns; col < columns && slots.length < 6; col++) {
      const x = Math.round(last + col * stride);
      if (x < dx * 0.3 || x >= image.w - dx * 0.3 || x - first > (columns - 0.8) * stride) continue;
      for (let row = firstRow; row <= 4; row += 2) {
        const cy = Math.round(center2 + 0.54 * dx + row * stride / 2);
        if (cy < dx * 0.3 || cy >= image.h - dx * 0.3) continue;
        if (slots.some((p) => Math.abs(x - p.x) < dx && Math.abs(cy - p.y) < dx)) continue;
        const slot = { x, y: cy, size: 1.82 * dx };
        const top = Math.round(cy - 0.73 * dx);
        if (recognize(slot) || slotEdges(image, x, top, dx) >= 11 && diamond(image, x, cy, 0.78 * dx) > 10)
          slots.push(slot);
      }
    }
    return slots;
  }
  function brightCenter({ g, w, h }, x, y, dx) {
    const radius = Math.max(2, Math.round(dx * 0.19));
    let sum = 0;
    for (let i = -radius; i <= radius; i++) {
      for (let j = -radius; j <= radius; j++) sum += g[(y + i) * w + x + j];
    }
    const mean = sum / (2 * radius + 1) ** 2;
    let lighter = 0;
    let total = 0;
    const bound = Math.ceil(dx * 0.87);
    for (let i = -bound; i <= bound; i++) {
      for (let j = -bound; j <= bound; j++) {
        const d = Math.abs(i) / 0.84 + Math.abs(j);
        if (d < 0.5 * dx || d > 0.87 * dx) continue;
        if (x + j < 0 || x + j >= w || y + i < 0 || y + i >= h) continue;
        lighter += g[(y + i) * w + x + j] > mean;
        total++;
      }
    }
    return lighter < total * 0.205;
  }
  var bagLines = [[2], [1, 3], [0, 2, 4]];
  function incompleteBag(image, geometry, positions) {
    if (!geometry || !positions.length) return true;
    if (positions.length === 6) return false;
    const { dx, dy, y } = geometry;
    const center2 = y + 8 * dy;
    if (center2 < 1.4 * dx || center2 + 5.8 * dx >= image.h) return true;
    const end = Math.max(...positions.map((p) => p.x));
    const margin = image.w - end;
    if (margin < dx * 3.1 && Math.abs(margin - dx * 1.15) > dx * 0.23) return true;
    const head = Math.min(...positions.map((p) => p.y)) - 0.54 * dx;
    const backdrop = [];
    for (let i = Math.max(0, Math.round(head - 2 * dx)); i < head - 1.4 * dx; i++) {
      for (let j = Math.round(end + 0.76 * dx); j < Math.min(image.w, end + 1.07 * dx); j++)
        backdrop.push(image.g[i * image.w + j]);
    }
    backdrop.sort((a, b) => a - b);
    const threshold = backdrop[Math.floor(backdrop.length * 0.6)] + 4;
    let bright = 0;
    let samples = 0;
    for (let i = Math.round(head - 1.1 * dx); i < head - 0.5 * dx; i++) {
      for (let j = Math.round(end + 0.76 * dx); j < Math.min(image.w, end + 1.07 * dx); j++) {
        bright += image.g[i * image.w + j] > threshold;
        samples++;
      }
    }
    if (bright < samples * 0.5) return true;
    const rows = bagLines[Math.min(3, positions.length) - 1];
    const slots = [0, 1].flatMap((column) => rows.map((row) => ({ column, row }))).slice(0, positions.length);
    return !slots.every(
      ({ column, row }) => positions.some(
        (p) => Math.abs((end - p.x) / (2.07 * dx) - column) < 0.1 && Math.abs(((p.y - center2) / dx - 0.54) / 1.035 - row) < 0.2
      )
    );
  }
  function screenEdges({ w, h }, { x, y, dx }, cards, medals) {
    const slack = 0.3 * dx;
    const top = y - 3.16 * dx;
    if (top < -slack || top + 20.77 * dx > h + slack) return null;
    let half = w / 2;
    if (cards.length) half = x - cards[0].x + 5.45 * dx;
    else if (medals.length) half = Math.max(...medals.map((p) => p.x)) + 1.16 * dx - x;
    const [left2, right2] = [x - half, x + half];
    return half < 16 * dx || left2 < -slack || right2 > w + slack ? null : { left: left2, right: right2 };
  }
  function isPlain({ w, h, pixels }, [left2, right2], [top, bottom], step) {
    let marks = 0;
    let samples = 0;
    for (let row = Math.max(0, Math.round(top)); row < Math.min(h, bottom); row += step) {
      for (let col = Math.max(0, Math.round(left2)); col < Math.min(w, right2); col += step) {
        const k = 4 * (row * w + col);
        if (pixels[k] > 45 && pixels[k] > pixels[k + 2] - 10) marks++;
        samples++;
      }
    }
    return marks < samples * 4e-3;
  }
  function emptyTrays(image, geometry, cards, medals) {
    const edges = geometry && screenEdges(image, geometry, cards, medals);
    if (!edges) return {};
    const { y, dx, dy } = geometry;
    const center2 = y + 8 * dy;
    const step = Math.max(1, Math.round(dx / 26));
    const without2 = (columns, rows) => isPlain(image, columns, rows.map((row) => center2 + row * dx), step) ? { items: [], partial: false, positions: [] } : null;
    return {
      cards: !cards.length && without2([edges.left, edges.left + 6.7 * dx], [-7.5, 5]),
      medals: !medals.length && without2([edges.right - 4.4 * dx, edges.right], [-1.1, 5])
    };
  }
  function tray(items, positions, partial) {
    if (!items.some(Boolean)) return null;
    return { items, partial, positions: positions.map(({ x, y, size }) => ({ x, y, size })) };
  }
  function readTrays(image, geometry, templates, bestMatch2) {
    const rooms2 = templates.filter((t) => t.kind === "room").map((t) => ({ ...t, pts: t.smoothed ?? t.pts }));
    const medals = templates.filter((t) => t.kind === "medal");
    const uromoti = rooms2.filter((t) => medallionRooms.includes(t.id));
    const ids = new Map(templates.map((t) => [t.name, t.id]));
    function roomIcon(x, y, dx, types = rooms2) {
      const sizes = [0.74, 0.8, 0.86, 0.92, 0.98].map((r) => r * dx);
      const [name, score, , , , , next] = bestMatch2(image, types, x, y, sizes, Math.ceil(dx * 0.1));
      return [ids.get(name), score, score - next];
    }
    const frames = cardFrames(image, geometry);
    const cardSlots = geometry && frames.length ? addCovered(frames, geometry.y + 8 * geometry.dy, image.h) : frames;
    const partialHand = !geometry || !cardSlots.length || cardSlots.some((p, i) => p.i !== 1 - cardSlots.length + 2 * i) || cardSlots.length < 6 && Math.max(cardSlots[0].y, image.h - cardSlots.at(-1).y) < geometry.dx * 2.1;
    const cards = cardSlots.length > 12 ? [] : cardSlots.map((position) => {
      if (position.covered) return null;
      const { x, y, size } = position;
      const [id, score, lead] = roomIcon(x, y, size / 2.2);
      if (score > 0.6) return restricted.includes(id) && lead < 0.05 ? null : tile(id);
      if (score > 0.54) return null;
      const mask = pathMask(image, position);
      return mask ? tile("path", 1, mask) : null;
    });
    const known = cards.filter(Boolean);
    const rewards = known.filter((c) => restricted.includes(c.id)).length > known.length / 2;
    const allowed = rewards ? restricted : [...offered, "sacrificial"];
    const column = tray(
      cards.map((c) => allowed.includes(c?.id) ? c : null),
      cardSlots,
      partialHand
    );
    function readMedallion({ x, y, size }) {
      const dx = size / 1.82;
      const sizes = [1.74, 1.8, 1.86, 1.92, 1.98].map((r) => r * dx);
      const [name, score] = bestMatch2(image, medals, x, y + 0.17 * dx, sizes, Math.ceil(dx * 0.1));
      if (score < 0.52) return null;
      const medal = ids.get(name);
      if (medal === "add" || medal === "lock" || medal === "upgrade") {
        const [id, strength, lead] = roomIcon(x, y, dx, uromoti);
        if (medal === "add" || !brightCenter(image, x, y, dx))
          return strength > 0.58 && !(lead < 0.04) ? "add:" + id : null;
        if (strength > 0.72 && lead > 0.08) return "add:" + id;
      }
      return score > 0.61 ? medal : null;
    }
    const slots = medallionFrames(image, geometry, readMedallion);
    const inventory = slots.map(readMedallion);
    const empty2 = emptyTrays(image, geometry, cardSlots, slots);
    return {
      hand: rewards ? null : column || empty2.cards || null,
      rewards: rewards ? column : null,
      inventory: tray(inventory, slots, incompleteBag(image, geometry, slots)) || empty2.medals || null
    };
  }

  // temple/temple-solver/capture-read.mjs
  function readOnce(image, templates) {
    const geometry = locateBoard(image, templates, bestMatch);
    const layout = readLayout(image, geometry, templates, readGround, readTier, raisedByMedallion);
    return { ...layout, ...readTrays(image, geometry, templates, bestMatch), geometry };
  }
  function fullerTray(second, first) {
    const known = (tray2) => tray2?.items.filter(Boolean).length ?? 0;
    return known(first) > known(second) ? first : second;
  }
  function readCorrected(image, first, templates) {
    const stone = first.geometry && readStone(image, first.geometry);
    const open = first.uncertain.length;
    if (!stone || !stone.off && open <= 5) return null;
    const corrected = imageData(evenLight(image, stone));
    const second = readOnce(corrected, templates);
    if (!second.geometry || second.uncertain.length > (stone.off ? open + 3 : open - 1)) return null;
    const [hand, rewards, inventory] = ["hand", "rewards", "inventory"].map((key) => fullerTray(second[key], first[key]));
    const cards = fullerTray(rewards, hand);
    return [corrected, { ...second, hand: cards === hand ? hand : null, rewards: cards === hand ? null : rewards, inventory }];
  }
  function readScreenshot(source, templates) {
    const first = readOnce(source, templates);
    const [image, result] = readCorrected(source, first, templates) ?? [source, first];
    const { geometry, board, uncertain, hand, rewards } = result;
    const lit = board ? readLit(image, geometry, board, rewards?.items.map((c) => c?.id)) : [];
    if (rewards) for (const i of lit) board[i] = null;
    for (const [i, facts2] of Object.entries(readRebuilt(image, geometry, board, hand))) Object.assign(board[i], facts2);
    return {
      ...result,
      lit,
      uncertain: rewards ? uncertain.filter((i) => !lit.includes(i)) : uncertain,
      width: source.w,
      height: source.h
    };
  }

  // temple/temple-solver/capture-state.mjs
  var singleRooms = /* @__PURE__ */ new Set(["architect", "access", "sacrifice"]);
  var facts = ["id", "t", "mask", "upgraded", "converted", "seen", "proven"];
  var inventoryItems = /* @__PURE__ */ new Set([
    ...Object.keys(medallions).filter((key) => key !== "add"),
    ...medallionRooms.map((id) => "add:" + id)
  ]);
  function readTile(card, previous) {
    if (card === null) return null;
    const id = card?.id;
    if (typeof id !== "string" || !Object.hasOwn(rooms, id) || id === "sacrificial") return;
    const same = previous?.id === id ? previous : null;
    const t = card.t ?? same?.t ?? minimum(id);
    const mask = id === "path" ? card.mask ?? same?.mask : 15;
    if (!paths.includes(mask) || !Number.isInteger(t) || t < minimum(id) || t > rooms[id].max) return;
    if (id === "path" && previous && !same) return { ...tile(id, t, mask), converted: true };
    return recordedRoom({ ...same ?? tile(id), t, mask, ...card.upgraded === true ? { upgraded: true } : {} });
  }
  function readPath(board, card, previous, next, i) {
    const { proven, ...path } = previous?.id === "path" ? matchExits(board, previous, i, next.mask) : next;
    if (card.mask) path.seen = true;
    if (card.converted) return rebuild(path);
    if (card.converted === false) return { ...clearRebuilt(path), ...card.proven ? { proven: true } : {} };
    return path;
  }
  function readBoard(state, cells) {
    const board = state.run ? Object.assign(state.board.slice(), state.run.edits) : state.board;
    const edits = {};
    const seen = /* @__PURE__ */ new Set();
    for (const [key, card] of Object.entries(cells ?? {})) {
      const i = Number(key);
      if (!Number.isInteger(i) || i < 0 || i >= board.length || key !== String(i)) return;
      const old = state.board[i];
      const corrected = old && old.id === card?.id && (board[i]?.id !== card.id || card.t === old.t && board[i].t !== old.t);
      const previous = corrected ? old : board[i];
      let next = readTile(card, previous);
      if (i === 76 && !(next?.id === "path" && next.mask & 4)) continue;
      if (next === void 0) return;
      if (i !== 76 && next?.id === "path") next = readPath(state.board, card, previous, next, i);
      if (singleRooms.has(next?.id)) {
        if (seen.has(next.id)) return;
        seen.add(next.id);
      }
      edits[i] = next;
    }
    board.forEach((card, i) => {
      if (seen.has(card?.id) && !Object.hasOwn(edits, i)) edits[i] = null;
    });
    return edits;
  }
  function updateRun(state, edits) {
    const run = { ...state.run, edits: { ...state.run.edits } };
    const retain = [];
    for (const [i, card] of Object.entries(edits)) {
      const old = state.board[i];
      if (facts.every((key) => card?.[key] === old?.[key])) {
        delete run.edits[i];
        if (card) retain.push(i);
      } else run.edits[i] = card;
    }
    const projected = runLayout({ ...state, run }).board;
    for (const i of retain) {
      const card = edits[i];
      if (projected[i]?.id !== card.id || projected[i].t !== card.t) run.edits[i] = card;
    }
    return run;
  }
  var earlyRewards = ["reward", "augments", "uniques"];
  var sorted = (list) => JSON.stringify([...new Set(list)].sort());
  function offeredCards({ cards }, rewards, placed) {
    const known = cards.map(({ id }) => id);
    const spent = placed.map(({ id }) => id);
    if (!rewards || rewards.partial && known.length) return known.length ? known : spent;
    const seen = [...spent, ...rewards.items.flatMap((c) => c ? [c.id] : [])];
    return JSON.stringify(known.slice().sort()) === JSON.stringify(seen.slice().sort()) ? known : seen;
  }
  function litTiles({ tiles }, lit, placed) {
    const seen = [...placed.map(({ i }) => i), ...lit.length ? lit : tiles];
    return sorted(seen) === sorted(tiles) ? tiles : [...new Set(seen)];
  }
  function fillConsole(state, rewards, lit, placed = []) {
    const { encounter, board } = state;
    const early2 = state.run?.step === "atziri" && !meetsArchitect(board);
    if (!encounter && (early2 || !canUseConsole(state))) return null;
    const known = { ...newEncounter("console", state.atlasReady), ...encounter };
    const ids = offeredCards(known, rewards, placed);
    const same = ids.length === known.cards.length && known.cards.every(({ id }, n) => id === ids[n]);
    const event = { ...known, review: false, picks: same ? known.picks : void 0, placed: placed.length ? placed : void 0 };
    if (ids.some((id) => biomes.includes(id))) event.secrets = true;
    if (ids.includes("access")) event.area = "75+";
    else if (event.area === "Present" && ids.some((id) => !earlyRewards.includes(id))) event.area = "Below 75";
    const allowed = pool(board, event);
    if (!allowed.length) return null;
    event.cards = ids.filter((id, i) => allowed.includes(id) && (id !== "access" || ids.indexOf(id) === i)).slice(0, 12).map((id) => ({ id }));
    event.tiles = litTiles(event, lit, placed).filter((i) => canMark(board, i));
    return { ...state, phase: "plan", encounter: event };
  }
  function openedTurn(state, plan) {
    if (state.phase !== "review" || !plan || plan.reroll) return state;
    return { ...state, ...finishTurn(state, plan) };
  }
  function applyRewards(state, { board, uncertain = [], rewards, lit = [] }, placed = []) {
    const skip = /* @__PURE__ */ new Set([...uncertain, ...placed.map(({ i }) => i)]);
    const cells = Object.fromEntries(Object.entries(board ?? {}).filter(([i]) => !skip.has(Number(i))));
    const edits = readBoard({ ...state, run: null }, cells);
    const seen = { ...state, board: Object.assign(state.board.slice(), edits) };
    const kept = ([i]) => seen.board[i]?.id === state.board[i]?.id;
    if (state.run) seen.run = { ...state.run, edits: Object.fromEntries(Object.entries(state.run.edits).filter(kept)) };
    if (state.pending) seen.pending = { ...state.pending, sent: forecast(seen.board).count };
    return fillConsole(seen, rewards, lit, placed) ?? fillConsole(state, rewards, lit, placed);
  }
  function applyCapture(state, capture) {
    if (state.encounter || state.run && state.run.step !== "update") return state;
    const { board, hand, inventory } = capture;
    const edits = readBoard(state, board);
    if (!edits) return state;
    const hasBoard = Object.keys(edits).length > 0;
    if (!hasBoard && !hand && !inventory) return state;
    const next = { ...state, skipReroll: false };
    if (inventory != null) {
      if (!Array.isArray(inventory) || inventory.length > 6) return state;
      next.inventory = [...inventory];
      if (!next.inventory.every((k) => inventoryItems.has(k))) return state;
    }
    if (state.run) next.run = updateRun(state, edits);
    else {
      next.board = Object.assign(state.board.slice(), edits);
      const ready = next.board[76]?.id === "path" && next.board[76].mask & 4;
      const missing = state.rush && !next.board.some((c) => c?.id === "architect" || c?.id === "access");
      next.phase = ready && !missing && (state.phase !== "setup" || hasBoard) ? "plan" : "setup";
    }
    if (hand != null) {
      if (!Array.isArray(hand) || hand.length > 12) return state;
      const cards = Array.from(hand).filter((card) => card?.id !== "sacrificial").map((card) => readTile(card));
      if (!cards.every((card) => offered.includes(card?.id))) return state;
      const sacrifices = cards.filter((card) => card.id === "sacrifice").length;
      const standing = (next.run ? runLayout(next).board : next.board).some((c) => c?.id === "sacrifice");
      if (sacrifices > 1 || sacrifices && standing) return state;
      next.hand = cards;
      next.redraw = 0;
      next.sacrifice = standing && cards.length < hand.length;
    }
    if (capture.rewards && next.phase === "plan" && !next.run)
      return fillConsole(next, capture.rewards, capture.lit ?? []) ?? next;
    return next;
  }

  // temple/temple-solver/capture-story.mjs
  var newHand = 5;
  var fullHand2 = 6;
  var entrance5 = 76;
  var barracks = ["legion", "transcendent"];
  var kind2 = ({ id, mask }) => id === "path" ? id + mask : id;
  var amount = (list, item) => list.filter((k) => k === item).length;
  var some = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  var joined2 = (words) => [words.slice(0, -1).join(", "), words.at(-1)].filter(Boolean).join(" and ");
  var counted = (pairs) => joined2(pairs.flatMap(([list, word]) => list?.length ? [some(list.length, word)] : []));
  var isRed = (c) => c?.id === "sacrificial";
  var isOwnRoom = ({ id }) => id !== "architect" && !restricted.includes(id);
  var nothing = { moves: [], cards: [], spend: [] };
  var storedCard3 = (item) => item.startsWith("add:") ? [{ card: tile(item.slice(4)), item }] : [];
  var hasOpenTurn = ({ phase, solved, run, encounter }) => !run && !encounter && (phase === "review" || !!solved);
  function without(list, known) {
    const left2 = known.slice();
    return list.filter((k) => {
      const n = left2.indexOf(k);
      if (n >= 0) left2.splice(n, 1);
      return n < 0;
    });
  }
  function compare(board, seen) {
    const added = [];
    const lost = [];
    for (const [key, card] of Object.entries(seen)) {
      const i = Number(key);
      const before = board[i];
      if (!before && card) added.push(i);
      else if (before && (!card || before.id !== "path" && card.id === "path")) lost.push(i);
    }
    return { added, lost };
  }
  function cameFrom({ card }, seen) {
    if (card.id === "path") return seen.id === "path" && (card.mask & seen.mask) === card.mask;
    return card.id === seen.id || card.id === "garrison" && barracks.includes(seen.id);
  }
  function placedCards(pool2, plan, added, seen) {
    const left2 = pool2.slice();
    const placed = added.flatMap((i) => {
      const move = plan.moves.find((m) => m.i === i);
      const told = move && plan.cards[move.index];
      const fits3 = left2.filter((entry) => cameFrom(entry, seen[i]));
      const rank = ({ card, item }) => 2 * (told && kind2(told) === kind2(card) && !!told.source === !!item) + (kind2(card) === kind2(seen[i]));
      const [best] = fits3.sort((a, b) => rank(b) - rank(a));
      if (best) left2.splice(left2.indexOf(best), 1);
      return best ? [best] : [];
    });
    return { placed, left: left2 };
  }
  function coveredMoves(plan, seen, gone) {
    const left2 = gone.slice();
    return plan.moves.filter(({ index, i }) => {
      const n = seen[i] ? -1 : left2.indexOf(kind2(plan.cards[index]));
      if (n < 0 || seen[i] === null) return false;
      return left2.splice(n, 1);
    });
  }
  function outOfOrder(shown, known) {
    let longest = Array(known.length + 1).fill(0);
    for (const card of shown) {
      const next = [0];
      for (const [n, other] of known.entries())
        next.push(other === card ? longest[n] + 1 : Math.max(next[n], longest[n + 1]));
      longest = next;
    }
    return shown.length - longest.at(-1);
  }
  function contradicts(state, plan, { seen, used, cards, hand, strange, shown }) {
    const covered = state.board.filter((c, i) => !c && seen[i] === void 0).length;
    const thrownIn = plan.moves.some(({ i, after }) => !after && i === plan.sacrifice?.i);
    const vanished = hand.length - cards.length + strange - covered - Number(thrownIn);
    const bought = used.flatMap(storedCard3).length;
    const shuffled = outOfOrder(shown, state.hand.map(kind2)) > strange + bought;
    return { misfit: strange > 0 || vanished > 0, shuffled };
  }
  function readTurn(state, plan, picture) {
    const { board, uncertain = [] } = picture;
    const seen = Object.fromEntries(Object.entries(board ?? {}).filter(([i]) => !uncertain.includes(Number(i))));
    const { added, lost } = compare(state.board, seen);
    const gone = lost.filter((i) => i !== plan.sacrifice?.i).length;
    const items = picture.inventory?.filter(Boolean);
    const missing = items ? without(state.inventory, items) : [];
    const used = missing.length > (picture.inventory?.length ?? 0) - (items?.length ?? 0) ? missing : [];
    const cards = picture.hand?.filter((c) => !isRed(c));
    const shown = (cards ?? []).filter(Boolean).map(kind2);
    const drawn = state.hand.map((card) => ({ card }));
    const pool2 = [...drawn, ...(items ? used : state.inventory).flatMap(storedCard3)];
    const { placed, left: left2 } = placedCards(pool2, plan, added, seen);
    const hand = left2.filter(({ item }) => !item || items).map(({ card }) => card);
    const strange = without(shown, pool2.map(({ card }) => kind2(card))).length;
    const found = items ? without(items, state.inventory).length : 0;
    const rerolled = strange > 0 && !found && (items ? used.includes("reroll") : plan.reroll);
    const stray = added.filter((i) => isOwnRoom(seen[i])).length - placed.length;
    return { seen, added, gone, used, found, cards, shown, placed, hand, strange, stray, rerolled };
  }
  function matchesTyped({ hand: typed }, { cards, shown, placed, hand, gone }, bought) {
    const absent = without(hand.map(kind2), shown).length;
    const tooMany = cards.length + placed.length > fullHand2 + bought;
    return !tooMany && (!typed.length || absent * 2 < typed.length) && (gone < 2 || typed.length > 2);
  }
  function isSameTurn(state, plan, read) {
    const { added, gone, used, found, cards, strange, stray, rerolled } = read;
    const bought = used.flatMap(storedCard3).length;
    const held = state.typed ? Math.max(fullHand2, state.hand.length) : state.hand.length;
    const most = held + bought - added.length;
    if (cards && rerolled) return !gone && stray < 2 && cards.length <= most;
    if (cards && state.typed) return matchesTyped(state, read, bought);
    if (gone > 1 || stray > 1) return false;
    if (!cards) return !gone;
    const { misfit, shuffled } = contradicts(state, plan, read);
    return strange < 2 && cards.length < most + 2 && !(misfit && (found || shuffled));
  }
  function settleTiles(picture, known, cap) {
    const { uncertain = [], rivals = {} } = picture;
    const board = { ...picture.board };
    const layout = Array.from({ length: 81 }, (_, i) => board[i] === void 0 ? known?.[i] ?? null : board[i]);
    const ask = [];
    for (const i of uncertain) {
      const guess = board[i];
      const expected = known?.[i];
      if (expected && (guess?.id !== expected.id || !guess.t)) delete board[i];
      else if (guess ? rivals[i] && !expected : !known && i !== entrance5) ask.push(["board", i]);
      else if (guess && !guess.t) board[i] = { ...guess, t: naturalTier(layout, i, cap) };
    }
    return { board, ask };
  }
  function settleList(key, shown, expected) {
    const open = shown.flatMap((item, n) => item ? [] : [n]);
    const name = (item) => typeof item === "string" ? item : kind2(item);
    const seen = shown.filter(Boolean).map(name);
    const missing = without(expected.map(name), seen);
    const settled = missing.length === open.length || missing.length > open.length && new Set(missing).size === 1;
    if (open.length && !settled) return { ask: open.map((n) => [key, n]) };
    const fill = (n) => expected.find((item) => name(item) === missing[open.indexOf(n)]);
    return { items: shown.map((item, n) => item ?? fill(n)), ask: [] };
  }
  function bagIn({ inventory }, known) {
    const { items, ask } = settleList("inventory", inventory ?? [], known);
    return inventory && !ask.length ? items : known;
  }
  function usedOn(state, plan, picture, { seen, used }, item) {
    const targets = plan.spend.filter(({ n }) => state.inventory[n] === item);
    const raised2 = ({ i }) => Number(!!seen[i]?.upgraded && !state.board[i]?.upgraded);
    if (!picture.inventory) return targets.filter(raised2);
    return targets.sort((a, b) => raised2(b) - raised2(a)).slice(0, amount(used, item));
  }
  function heldRed(state, plan, { hand }, seen, placed) {
    if (hand) return hand.some(isRed);
    const { i } = plan.sacrifice ?? {};
    const cut = state.board[i] && seen[i] !== void 0 && seen[i]?.id !== state.board[i].id;
    return !cut && (state.sacrifice || placed.some(({ card }) => card.id === "sacrifice"));
  }
  function doneSteps(state, plan, picture, read, covered) {
    const { seen, added, placed } = read;
    const moves2 = plan.moves.filter(
      (m) => covered.includes(m) || added.includes(m.i) && cameFrom({ card: plan.cards[m.index] }, seen[m.i])
    );
    const red = heldRed(state, plan, picture, seen, placed);
    const stands = [...state.board, ...moves2.map(({ index }) => plan.cards[index])].some((c) => c?.id === "sacrifice");
    const [locks, upgrades] = ["lock", "upgrade"].map((item) => usedOn(state, plan, picture, read, item));
    const done = { ...plan, moves: moves2, spend: [...upgrades, ...locks], sacrifice: stands && !red ? plan.sacrifice : void 0 };
    return { red, locks, upgrades, known: carryOut(state, done) ?? state.board };
  }
  function takeUsed(state, plan, next, { locks, upgrades, known }) {
    const gone = (item) => Math.max(0, amount(state.inventory, item) - amount(next.inventory, item));
    const board = next.board.slice();
    const mark = (i, fact) => board[i] && (board[i] = { ...board[i], ...fact });
    const applied = (item) => roomMedallions(state, plan).filter((a) => a.item === item).slice(0, gone(item));
    for (const { i } of locks) mark(i, { locked: true });
    for (const { i } of upgrades) if (board[i]?.t === known[i]?.t) mark(i, { upgraded: true });
    for (const { i } of applied("extra")) mark(i, { extra: true });
    for (const { i } of applied("reward")) mark(i, { wanted: true });
    for (const [i, c] of board.entries())
      if (c?.id === "path" && !c.converted && (!state.board[i] || state.board[i].proven)) board[i] = { ...c, seen: true, proven: true };
    const added = Math.min(gone("waystone"), medallionUse(state, plan).added);
    return { board, waystones: { ...state.waystones, active: state.waystones.active + added } };
  }
  var essence = ({ board, hand, inventory, sacrifice }) => JSON.stringify([
    board.map((c) => c && [c.id, c.t, c.mask, !!c.converted, !!c.proven]),
    hand.map(kind2).sort(),
    [...inventory].sort(),
    !!sacrifice
  ]);
  function turnNote(state, next, { rerolled }, placed) {
    if (rerolled) return "New cards from Puhuarte. Here’s the rest of your turn.";
    if (placed) return some(placed, "card") + " placed. Here’s what’s left.";
    const used = state.inventory.length - next.inventory.length;
    return used > 0 ? some(used, "medallion") + " gone. Here’s what’s left." : "Updated from your screenshot.";
  }
  function bagLeft(state, picture, { placed }, upgrades) {
    if (picture.inventory) return settleList("inventory", picture.inventory, state.inventory);
    return { items: without(state.inventory, [...placed.flatMap(({ item }) => item ?? []), ...upgrades.map(() => "upgrade")]), ask: [] };
  }
  function sameTurn(state, plan, picture, read) {
    const { cards, rerolled, seen, added, strange, found, used } = read;
    const shown = cards ?? read.hand;
    const open = shown.filter((c) => !c).length;
    const missing = rerolled ? [] : without(read.hand.map(kind2), shown.filter(Boolean).map(kind2));
    const covered = coveredMoves(plan, seen, missing).slice(0, missing.length - open);
    const done = doneSteps(state, plan, picture, read, covered);
    const { red, known } = done;
    const tiles = settleTiles(picture, known, atlasRules(state).cap);
    for (const [i, c] of known.entries())
      if (tiles.board[i] === void 0 && (c?.id !== state.board[i]?.id || c?.t !== state.board[i]?.t)) tiles.board[i] = c;
    const hidden = without(missing, covered.map(({ index }) => kind2(plan.cards[index])));
    const left2 = read.hand.filter((c) => hidden.includes(kind2(c)));
    const hand = settleList("hand", shown, [...shown.filter(Boolean), ...left2]);
    const bag = bagLeft(state, picture, read, done.upgrades);
    const ask = [...tiles.ask, ...hand.ask, ...bag.ask];
    if (ask.length) return { ask };
    const taken = applyCapture(state, {
      ...picture,
      board: tiles.board,
      hand: red ? [...hand.items, { id: "sacrificial" }] : hand.items,
      inventory: bag.items
    });
    if (taken === state) return null;
    if (essence(taken) === essence(state))
      return { next: state, note: state.typed && cards ? "Your cards match the screenshot." : "Nothing new since your last screenshot." };
    const placed = added.length + covered.length;
    const next = {
      ...taken,
      ...takeUsed(state, plan, taken, done),
      phase: "review",
      skipReroll: state.skipReroll && !rerolled,
      turnStart: state.turnStart ?? (placed || rerolled ? forecast(state.board).count : null)
    };
    const incomplete = state.typed && strange > 0 || found > 0 && (state.typed || !used.length);
    const rest = rerolled || incomplete ? null : restOfTurn(state, plan, next);
    next.begun = rest ? state.begun ?? beginning(state) : null;
    return { next, note: turnNote(state, next, read, placed), plan: rest };
  }
  function sentTurn(state, plan, { board: seen }, { added, placed, gone }) {
    const told = plan.moves.filter(({ i, after }) => !after && i !== plan.sacrifice?.i).map(({ i }) => i);
    const elsewhere = added.filter((i) => isOwnRoom(seen[i]) && !told.includes(i)).slice(0, placed.length);
    const missing = told.filter((i) => seen[i] === null);
    const likely = 1 + Math.ceil(plan.board.filter(Boolean).length / 9);
    const skipped = missing.length > 1 && (missing.length > likely || missing.length === told.length && !gone);
    const board = plan.board.slice();
    for (const i of skipped ? missing : missing.slice(0, elsewhere.length)) board[i] = null;
    for (const i of elsewhere) board[i] ??= seen[i];
    return { ...plan, reroll: false, board, spend: plan.spend.filter(({ i }) => board[i]) };
  }
  function playTurn(state, plan, picture, read) {
    if (state.encounter) {
      const solved = state.encounter.review && plan;
      return { ...state, ...applyEncounter(state, solved ? plan.board : state.board) };
    }
    if (state.run) return state;
    const told = sentTurn(state, plan, picture, read);
    return { ...state, ...finishTurn(state, told) ?? submitHand(state, told.board) };
  }
  function placedRewards({ board }, { board: seen, uncertain = [] }) {
    return Object.entries(seen ?? {}).flatMap(([key, c]) => {
      const i = Number(key);
      return !board[i] && restricted.includes(c?.id) && !uncertain.includes(i) ? [{ i, id: c.id }] : [];
    });
  }
  var bossIn = (seen) => Object.keys(seen).map(Number).find((i) => seen[i]?.id === "architect");
  function findBoss({ board }, picture) {
    const { board: seen, uncertain = [], hidden = [] } = picture;
    const home = architect(board);
    if (home < 0 || bossIn(seen) !== void 0 || seen[home] === void 0) return picture;
    const spots3 = [...uncertain, ...hidden].filter((i2) => !seen[i2] && !board[i2]);
    if (spots3.length !== 1) return picture;
    const [i] = spots3;
    return { ...picture, board: { ...seen, [i]: tile("architect") }, uncertain: uncertain.filter((j) => j !== i) };
  }
  function leaveTemple(played, seen) {
    const { board } = played;
    const [boss, home] = [bossIn(seen), architect(board)];
    const rewarded = placedRewards(played, { board: seen }).length > 0;
    let { run } = played;
    const down = run.architectDefeated || rewarded || home >= 0 && boss !== void 0 && boss !== home;
    while (run.step !== "update")
      run = run.step === "atziri" ? leaveBoss({ ...played, run }, !skipFight(board, { ...played, run }, "atziri")) : { ...run, step: "update" };
    return { ...run, architectDefeated: down };
  }
  function isOtherTemple({ board }, { board: seen }) {
    const known = board.flatMap((c, i) => c && i !== entrance5 && c.id !== "architect" && seen[i] !== void 0 ? [i] : []);
    return known.filter((i) => seen[i]?.id === board[i].id).length * 2 < known.length;
  }
  function nextTurn(state, plan, photo) {
    if (!photo.board) return null;
    const waiting = hasOpenTurn(state);
    const played = playTurn(state, plan, photo, waiting && readTurn(state, plan, photo));
    const picture = findBoss(played, photo);
    const cards = picture.hand?.length ?? 0;
    const { stray, used } = readTurn(waiting ? state : { ...played, hand: [] }, waiting ? plan : nothing, picture);
    const drawn = Math.max(0, fullHand2 - cards) + (used.includes("reroll") ? fullHand2 : 0);
    const missed = stray > drawn + 1;
    if (missed && isOtherTemple(state, picture)) return takeOver(emptyTemple(state), photo);
    const run = leaveTemple(played, picture.board);
    const closed = { ...played, run, ...missed ? { pending: null } : {} };
    const tiles = settleTiles(picture, runLayout(closed).board, atlasRules(state).cap);
    const bag = settleList("inventory", picture.inventory ?? [], played.inventory);
    const hand = settleList("hand", picture.hand ?? [], []);
    const ask = [...tiles.ask, ...hand.ask, ...bag.ask];
    if (ask.length) return { ask };
    const taken = applyCapture(closed, {
      ...picture,
      board: tiles.board,
      inventory: picture.inventory && bag.items
    });
    if (!taken.run || taken.run === run) return null;
    const { board } = runLayout(taken);
    const next = { ...taken, ...completeRun(taken, board), phase: cards ? "review" : "plan" };
    const lost = played.board.filter(
      (c, i) => c && c.id !== "architect" && (!board[i] || board[i].id === "path" && (c.id !== "path" || board[i].converted && !c.converted))
    ).length;
    if (missed) return { next, note: "Some turns are missing, so this starts from your temple as it is now." };
    const covered = [...picture.uncertain ?? [], ...picture.hidden ?? []].filter((i) => tiles.board[i] === void 0 && board[i] && i !== entrance5);
    const names = covered.length > 3 ? covered.length + " tiles" : joined2(covered.map(coord));
    const doubt = names && ` The picture doesn’t show ${names}. If you lost ${covered.length > 1 ? "them" : "it"}, paste again without the tooltip.`;
    const bosses = joined2([run.architectDefeated && "Architect", run.atziri && "Atziri"].filter(Boolean));
    const facts2 = [`Turn ${played.turn - 1} done`, bosses && bosses + " down", lost ? some(lost, "tile") + " lost" : "nothing lost"];
    return { next, note: facts2.filter(Boolean).join(", ") + (cards ? "." : ". Paste your new cards next.") + doubt };
  }
  function takeOver(state, picture) {
    const fresh = state.phase === "setup" && state.board.filter(Boolean).length < 2;
    const tiles = picture.board && settleTiles(picture, fresh ? null : state.board, atlasRules(state).cap);
    const hand = settleList("hand", picture.hand ?? [], []);
    const bag = settleList("inventory", picture.inventory ?? [], state.inventory);
    const ask = [...tiles?.ask ?? [], ...hand.ask, ...bag.ask];
    if (ask.length) return { ask };
    const taken = applyCapture(state, { ...picture, board: tiles?.board ?? null, inventory: picture.inventory && bag.items });
    if (taken === state) return null;
    const cards = taken.hand.length > 0 || taken.sacrifice;
    const waiting = taken.phase === "plan" && !taken.run;
    const next = { ...taken, begun: null, ...waiting && cards ? { phase: "review", redraw: 0 } : {} };
    const seen = counted([
      [Object.values(tiles?.board ?? {}).filter(Boolean), "tile"],
      [picture.hand, "card"],
      [picture.inventory, "medallion"]
    ]);
    return { next, note: `Read ${seen}.` + (waiting && !cards ? " Paste your new cards next." : "") };
  }
  function stillRunning(state, picture) {
    const { added, lost } = compare(state.board, picture.board ?? {});
    if (lost.length || (picture.hand?.length ?? 0) >= newHand) return null;
    const board = state.board.slice();
    for (const i of added) board[i] = picture.board[i];
    const next = added.length ? { ...state, board } : state;
    return { next: { ...next, inventory: bagIn(picture, state.inventory) }, note: "Same temple as before. Run it, then paste your next cards." };
  }
  function sameVisit(state, plan, picture) {
    const { board, encounter } = state;
    const waiting = hasOpenTurn(state) && plan;
    const { stray, gone } = readTurn(waiting ? state : { ...state, hand: [] }, waiting ? plan : nothing, picture);
    if (board.filter(Boolean).length < 2 || gone > 1 || stray > 1) return false;
    const offered2 = (picture.rewards?.items ?? []).flatMap((c) => c?.id ?? []);
    return !encounter || without(offered2, encounter.cards.map(({ id }) => id)).length < 2;
  }
  function isConsole(state, plan, picture) {
    if (picture.rewards) return true;
    if (picture.hand?.length) return false;
    if (picture.lit?.length && (state.encounter || state.run)) return true;
    return placedRewards(openedTurn(state, plan), picture).length > 0 && !compare(state.board, picture.board).lost.length;
  }
  function readConsole(state, plan, picture) {
    const current = openedTurn(state, plan);
    const same = sameVisit(state, plan, picture);
    const opened = same ? current : { ...current, run: null, encounter: null, pending: null, consoleUsed: false };
    const placed = same ? placedRewards(opened, picture) : [];
    const inventory = bagIn(picture, opened.inventory);
    const read = applyRewards({ ...opened, inventory }, picture, placed);
    if (!read) return null;
    const { cards, tiles } = read.encounter;
    const { rewards, hidden = [], uncertain = [] } = picture;
    const clear = rewards?.items.every(Boolean) && !rewards.partial && [...hidden, ...uncertain].every((i) => read.board[i]);
    const solved = { ...read, encounter: { ...read.encounter, review: true } };
    const known = !!cards.length && !!tiles.length && !!(clear || opened.encounter?.review || !rewards);
    if (!known) return { next: read, note: "" };
    const { moves: moves2, board } = planEncounter(solved);
    if (placed.length && !moves2.length)
      return { next: { ...solved, ...applyEncounter(solved, board) }, note: "Rewards placed. Close the temple, then paste your next cards." };
    const before = opened.encounter?.placed?.length ?? 0;
    if (JSON.stringify([solved.encounter, inventory]) === JSON.stringify([state.encounter, state.inventory]))
      return { next: state, note: "Nothing new since your last screenshot." };
    const seen = counted([
      [rewards?.items, "reward"],
      [picture.lit, "lit tile"]
    ]);
    const news = placed.length - before;
    return { next: solved, note: news > 0 ? some(news, "reward") + " placed. Here’s what’s left." : seen && `Read ${seen}.` };
  }
  function unseen({ phase, hand, inventory }, picture) {
    if (phase !== "review" || !picture.board) return "";
    const missing = [picture.hand === null && hand.length && "cards", picture.inventory === null && inventory.length && "medallions"];
    const names = joined2(missing.filter(Boolean));
    return names && ` Your ${names} weren’t in the picture.`;
  }
  function printOf({ board, hand, inventory, rewards, lit }) {
    const tiles = Object.entries(board ?? {}).map(([i, c]) => [i, c && [c.id, c.t, c.mask]]);
    let print = 7;
    for (const letter of JSON.stringify([tiles, hand, inventory, rewards, lit])) print = (print * 31 + letter.charCodeAt(0)) % 2147483629;
    return print;
  }
  var remember = (next, print, hand) => ({
    ...next,
    seen: [...next.seen, print].slice(-10),
    typed: !hand && next.typed,
    solved: next.phase === "review" || next.solved
  });
  function understand(current, plan, picture) {
    const example = { ...emptyTemple(current), turn: 1, farm: defaultFarm };
    const state = current.example ? example : current;
    const { seen = [] } = state;
    const print = picture.print ?? printOf(picture);
    if ((picture.hand?.length || picture.rewards) && seen.slice(0, -1).includes(print))
      return { next: state, note: "You already used this screenshot. Take a new one." };
    const story = tell(state, plan, picture);
    if (!story?.next) return story;
    const confirmed = story.next === state && state.typed && picture.hand ? { plan } : null;
    const next = story.next === state && !confirmed ? state : remember(story.next, print, picture.hand);
    return { ...story, ...confirmed, next, note: story.note + unseen(next, picture) };
  }
  function tell(state, plan, picture) {
    if (isConsole(state, plan, picture)) return readConsole(state, plan, picture);
    if (state.encounter || state.run) return stillRunning(playTurn(state, plan), picture) ?? nextTurn(state, plan, picture);
    if (!hasOpenTurn(state)) return takeOver(state, picture);
    const known = plan ?? planTurn(state);
    const read = readTurn(state, known, picture);
    return isSameTurn(state, known, read) ? sameTurn(state, known, picture, read) : nextTurn(state, known, picture);
  }

  // temple/moteur.mjs
  var ENTREE = 76;
  var PORTE_ATZIRI = 4;
  var MEDAILLONS = [...Object.keys(medallions).filter((k) => k !== "add"), ...medallionRooms.map((k) => "add:" + k)];
  var BUTS = ["butin", "infusers", "atziri", "plan"];
  var neuf = () => ({ ...initial(), phase: "plan" });
  function reprendre(texte) {
    try {
      return restore(texte);
    } catch {
      return neuf();
    }
  }
  function regler(etat, r) {
    const plan = r.but === "plan" && !!r.plan && !!readCode(r.plan).cells;
    return {
      ...etat,
      rush: r.but === "atziri",
      smithies: r.but === "infusers",
      custom: plan,
      layout: plan ? r.plan : "",
      snake: r.chaine !== false,
      atlasReady: !!r.atlas,
      progress: !!(r.atlas || r.palier4),
      prerogative: !!(r.atlas || r.prerogative)
    };
  }
  function calculer(etat) {
    if (etat.encounter) {
      if (!etat.encounter.cards.length || !etat.encounter.tiles.length) return null;
      return planEncounter({ ...etat, encounter: { ...etat.encounter, review: true } });
    }
    return etat.run || !(etat.hand.length || etat.inventory.length || etat.sacrifice) ? null : completer(etat, planTurn(etat));
  }
  var but = (b) => {
    const acces = b.findIndex((c) => c?.id === "access");
    return acces >= 0 ? acces : b.findIndex((c) => c?.id === "architect");
  };
  function dernieres(b, cible, actif = reachable(b)) {
    const r = {}, ile = cible < 0 || actif.has(cible) ? [] : [...reachable(b, cible)];
    for (const i of new Set(ile.flatMap((j) => adj[j]))) {
      const pres = b[i] ? [] : adj[i].filter((j) => actif.has(j));
      if (!pres.length) continue;
      const l = possibleDraws.filter((c) => eligible(b, i, c, pres, actif) && reachable(place(b, i, c)).has(cible)).map((c) => c.id);
      if (l.length) r[i] = l;
    }
    return r;
  }
  function pourPorte(b, actif = reachable(b)) {
    const pres = b[atziriDoor] ? [] : adj[atziriDoor].filter((j) => actif.has(j)), l = pres.length ? possibleDraws.filter((c) => eligible(b, atziriDoor, c, pres, actif)).map((c) => c.id) : [];
    return l.length ? { [atziriDoor]: l } : {};
  }
  var facons = (b, actif) => [dernieres(b, but(b), actif), pourPorte(b, actif)].reduce((n, o) => {
    const l = Object.values(o).flat();
    return n + 400 * new Set(l).size + 30 * l.length;
  }, 0);
  var PAYANTES = /* @__PURE__ */ new Set(["sacrifice", "corruption", "smithy"]);
  var PRIX = [0, 8, 20, 50, 60];
  function rapport(b, actif, regles) {
    let n = lootValue(totals(b, actif, regles)) + rewardValue(b, actif);
    for (const i of actif) n += (b[i].id === "path" ? 0 : 6) + (PAYANTES.has(b[i].id) ? PRIX[b[i].t] : 0);
    return n;
  }
  var aNous = (c) => c.id !== "architect" && !restricted.includes(c.id);
  function ferme(b, i) {
    const l = linked(b, i);
    if (l.length < 2) return false;
    const sans = b.slice();
    sans[i] = null;
    const vus = /* @__PURE__ */ new Set();
    for (const j of l) {
      if (vus.has(j)) return true;
      for (const k of reachable(sans, j)) vus.add(k);
    }
    return false;
  }
  var trous = (r) => r.cost < 1e6 && r.gaps ? r.gaps.length : 99;
  function sansBoucle(etat, plan, route) {
    for (const m of plan.moves.slice().reverse()) {
      if (!ferme(plan.board, m.i) || plan.spend.some((s) => s.i === m.i)) continue;
      const p = { ...plan, moves: plan.moves.filter((x) => x !== m) }, board = carryOut(etat, p);
      if (!board || [...reachable(plan.board)].some((j) => j !== m.i && !reachable(board).has(j)) || trous(route(board)) > trous(route(plan.board))) continue;
      plan = { ...p, board, skipped: plan.cards[m.index].source ? plan.skipped : [...plan.skipped, m.index] };
    }
    return plan;
  }
  function sacrifier(etat, plan, route, regles) {
    const a = chamber(plan.board);
    if (plan.sacrifice || !etat.sacrifice || a < 0 || plan.board[a].t !== 2) return plan;
    const actif = reachable(plan.board), r = route(plan.board), risque = royalAtRisk(plan.board), base = rapport(plan.board, actif, regles);
    let choix = null;
    for (const i of sacrificable(plan.board)) {
      const c = plan.board[i];
      if (i === a || i === ENTREE || i === atziriDoor || !aNous(c) || c.locked) continue;
      const p = { ...plan, sacrifice: { i, card: c } }, b = carryOut(etat, p);
      if (!b) continue;
      const s = reachable(b), rb = route(b);
      if ([...actif].some((j) => j !== i && !s.has(j)) || rb.cost > r.cost || doorsNeed(b) > doorsNeed(plan.board) || !risque && royalAtRisk(b, s)) continue;
      const gain = rapport(b, s, regles) - base;
      if (gain > (choix ? choix.gain : 0)) choix = { gain, p: { ...p, board: b } };
    }
    return choix ? choix.p : plan;
  }
  function completer(etat, plan) {
    const libre2 = !etat.rush && !etat.snake && !etat.smithies && !etat.custom;
    if (!plan || plan.reroll) return plan;
    if (!(etat.rush || libre2)) return etat.custom ? plan : sacrifier(etat, plan, () => ({ cost: 0 }), atlasRules(etat));
    const regles = atlasRules(etat), { cap } = regles, salles = companions(plan.board), route = (b2) => {
      const r = libre2 ? { tiles: [], ready: true } : bossRoute(b2, salles);
      return r.tiles.length ? r : { ...r, cost: 1e6 };
    }, brut = plan;
    plan = sacrifier(etat, libre2 ? plan : sansBoucle(etat, plan, route), route, regles);
    const r0 = route(plan.board), apres = plan.sacrifice ? { after: true } : {};
    const risque = royalAtRisk(plan.board);
    const perdrait = (b2, i, r) => {
      const x = b2.slice();
      x[i] = null;
      return route(x).cost > r.cost + 5e3;
    };
    const noter = (b2, actif, r) => {
      const bouts = looseTiles(b2, actif), sur = new Set(r.tiles);
      return (r.ready ? 0 : facons(b2, actif) - 300 * bouts.filter((i) => sur.has(i) && perdrait(b2, i, r)).length) - (r.cost - r0.cost) - ((libre2 || r0.stage === "atziri") && actif.has(architect(b2)) ? 60 : 0) + rapport(b2, actif, regles) + 4 * bouts.filter((i) => !sur.has(i)).length + 4 * Math.min(8, [...options(b2, actif)].filter(([, pres]) => pres.some((j) => b2[j].id === "path")).length);
    };
    let faisceau = [{ b: plan.board, actif: reachable(plan.board), reste: plan.skipped, poses: [], r: r0 }], mieux2 = faisceau[0];
    while (faisceau.length) {
      const suite = /* @__PURE__ */ new Map();
      for (const s of faisceau) for (const [i, pres] of options(s.b, s.actif)) {
        if (i === atziriDoor && r0.stage === "architect") continue;
        const vues = /* @__PURE__ */ new Set();
        for (const n of s.reste) {
          const c = plan.cards[n], cle = c.id + c.mask;
          if (vues.has(cle)) continue;
          vues.add(cle);
          if (!eligible(s.b, i, c, pres, s.actif)) continue;
          const b2 = place(s.b, i, c, cap), actif = reachable(b2);
          if (!actif.has(i) || [...s.actif].some((j) => !actif.has(j)) || lowersTier(s.b, b2) || sealsLab(s.b, b2, i) || !risque && royalAtRisk(b2, actif)) continue;
          if ([...actif].some((j) => !s.actif.has(j) && j !== i && waitsForAtziri(b2[j])) || doorsNeed(b2) > doorsNeed(s.b)) continue;
          const poses2 = [...s.poses, { index: n, i, side: true, ...apres }], id = poses2.map((m) => plan.cards[m.index].id + plan.cards[m.index].mask + "@" + m.i).sort().join();
          if (suite.has(id)) continue;
          const r = route(b2);
          if (r.cost > s.r.cost || !libre2 && trous(r) >= trous(s.r) && ferme(b2, i) || r.detour && !s.r.detour) continue;
          suite.set(id, { b: b2, actif, r, poses: poses2, reste: s.reste.filter((k) => k !== n), note: noter(b2, actif, r) });
        }
      }
      faisceau = [...suite.values()].sort((x, y) => y.note - x.note).slice(0, 6);
      if (faisceau.length) mieux2 = faisceau[0];
    }
    const ouverte = libre2 || mieux2.r.ready && !doorsNeed(mieux2.b), SEUIL = 12;
    let stock = etat.inventory.length - plan.spend.length - plan.moves.filter((m) => plan.cards[m.index].source).length;
    const poses = mieux2.poses.slice(), dispo = new Set(plan.cards.flatMap((c, n) => c.source && !plan.moves.some((m) => m.index === n) ? [n] : []));
    while (dispo.size && (ouverte || stock > 2)) {
      const { b: b2, r } = mieux2, actif = reachable(b2), base = rapport(b2, actif, regles), note = noter(b2, actif, r);
      let choix = null;
      for (const [i, pres] of options(b2, actif)) for (const n of dispo) {
        if (i === atziriDoor && r0.stage === "architect" || !eligible(b2, i, plan.cards[n], pres, actif)) continue;
        const x = place(b2, i, plan.cards[n], cap), a = reachable(x), rx = route(x), gain = rapport(x, a, regles) - base, plus = noter(x, a, rx) - note;
        if (!a.has(i) || [...actif].some((j) => !a.has(j)) || lowersTier(b2, x) || sealsLab(b2, x, i) || !risque && royalAtRisk(x, a) || rx.cost > r.cost || !libre2 && trous(rx) >= trous(r) && ferme(x, i) || rx.detour && !r.detour || doorsNeed(x) > doorsNeed(b2)) continue;
        if ([...a].some((j) => !actif.has(j) && j !== i && waitsForAtziri(x[j])) || gain <= (stock > 2 ? 0 : SEUIL) || plus <= (choix ? choix.plus : 0)) continue;
        choix = { n, i, plus, b: x, r: rx };
      }
      if (!choix) break;
      mieux2 = { ...mieux2, b: choix.b, r: choix.r };
      poses.push({ index: choix.n, i: choix.i, ...apres });
      dispo.delete(choix.n);
      stock--;
    }
    const spend = plan.spend.slice(), boss = !!etat.rush && ouverte;
    let b = mieux2.b;
    etat.inventory.forEach((k, n) => {
      if (k !== "upgrade" || spend.some((x) => x.n === n)) return;
      const actif = reachable(b), base = rapport(b, actif, regles), plein = etat.inventory.length - spend.length >= 4;
      const choix = [...actif].filter((i) => b[i].id !== "path" && !b[i].upgraded && !b[i].locked && b[i].t < Math.min(cap, rooms[b[i].id].max) && !(b[i].id === "alchemy" && b[i].t > 1) && (plein || boss || PAYANTES.has(b[i].id) && b[i].t > 1)).map((i) => {
        const x = raiseRoom(b, i, cap);
        return { i, x, gain: rapport(x, actif, regles) - base };
      }).sort((x, y) => y.gain - x.gain)[0];
      if (choix?.gain > (boss && !plein && !(PAYANTES.has(b[choix.i].id) && b[choix.i].t > 1) ? SEUIL : 0)) {
        b = choix.x;
        spend.push({ n, i: choix.i });
      }
    });
    if (!libre2) etat.inventory.forEach((k, n) => {
      if (k !== "lock" || spend.some((x) => x.n === n)) return;
      const actif = reachable(b), sur = mieux2.r.tiles.filter((i) => actif.has(i) && i !== ENTREE && aNous(b[i])), deja = /* @__PURE__ */ new Set();
      const tient = (i) => sur.filter((j) => {
        if (j === i) return true;
        const x = b.slice();
        x[j] = null;
        return !reachable(x).has(i);
      });
      for (const i of actif) if (b[i].locked) for (const j of tient(i)) deja.add(j);
      const choix = sur.filter((i) => b[i].id !== "path" && !b[i].locked).map((i) => ({ i, n: tient(i).filter((j) => !deja.has(j)).length })).sort((x, y) => y.n - x.n)[0];
      if (choix?.n > 1) {
        b = b.with(choix.i, { ...b[choix.i], locked: true });
        spend.push({ n, i: choix.i });
      }
    });
    if (!poses.length && spend.length === plan.spend.length) return plan;
    const p = { ...plan, board: b, moves: [...plan.moves, ...poses], skipped: mieux2.reste, spend, ...libre2 ? {} : { route: mieux2.r } }, fin = carryOut(etat, p);
    return fin && !lowersTier(plan.board, fin) ? { ...p, board: fin } : brut;
  }
  function routeVers(b) {
    const actif = reachable(b), cible = but(b), acces = b.findIndex((c) => c?.id === "access"), r = bossRoute(b);
    if (r.stage === "missing") return null;
    return { etape: r.stage, cible, porte: actif.has(atziriDoor), reliee: cible >= 0 && actif.has(cible), ouverte: r.ready && !doorsNeed(b), rapport: doorsNeed(b), trous: r.gaps, manque: { ...dernieres(b, cible, actif), ...acces >= 0 ? pourPorte(b, actif) : {} } };
  }
  var totaux = (board, etat = {}) => displayedTotals(board, reachable(board), atlasRules(etat));
  var libre = (e) => ({ ...e, phase: e.hand.length || e.inventory.length ? "review" : "plan", run: null, encounter: null, pending: null, begun: null, turnStart: null, skipReroll: false, typed: true, solved: false, example: false });
  function poserCase(etat, i, carte) {
    if (i === ENTREE && carte?.id !== "path") return etat;
    if (carte && ["architect", "access", "sacrifice"].includes(carte.id)) etat = { ...etat, board: etat.board.map((c, j) => c?.id === carte.id && j !== i ? null : c) };
    return libre({ ...etat, board: editTile(etat.board, i, carte && { ...tile(carte.id, Math.max(minimum(carte.id), Math.min(rooms[carte.id].max, carte.t || 1)), carte.mask || 15), ...carte.locked ? { locked: true } : {} }, atlasRules(etat).cap) });
  }
  var changerMain = (etat, hand, sacrifice = false) => libre({ ...etat, hand: hand.filter((c) => offered.includes(c?.id)).slice(0, 12).map((c) => tile(c.id, 1, c.mask || 15)), sacrifice: !!sacrifice && etat.board.some((c) => c?.id === "sacrifice") });
  var changerSac = (etat, l) => libre({ ...etat, inventory: l.filter((k) => MEDAILLONS.includes(k)).slice(0, 6) });
  var vider = (etat) => ({ ...emptyTemple(etat), phase: "plan" });
  function valider(etat, plan) {
    if (!plan || etat.encounter) return etat;
    const poses = estazunti(etat, plan), pris = new Set(poses.map((a) => a.n)), board = plan.board.slice();
    for (const { i } of poses) board[i] = { ...board[i], extra: true };
    return libre({ ...etat, board, hand: [], sacrifice: false, inventory: medallionUse(etat, { ...plan, reroll: false }).left.filter((x) => !pris.has(x.n)).map((x) => x.item) });
  }
  function ouvrirModeles(b) {
    const v = new DataView(b.buffer, b.byteOffset), n = v.getUint32(0, true), t = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), m = /* @__PURE__ */ new Map();
    let o = 4 + n;
    for (const [nom, width2, height] of t) {
      m.set(nom, { width: width2, height, data: b.subarray(o, o + width2 * height * 4) });
      o += width2 * height * 4;
    }
    return loadTemplates(async (p) => imageData(m.get(p.replace(/^.*\/|\.webp$/g, ""))));
  }
  function carteRouge({ width: w, height: h, data: d }, { geometry: g, hand }) {
    const l = hand?.items;
    if (!l || !g) return;
    l.forEach((c, k) => {
      if (c?.id === "path") return;
      const x0 = 0.262 * h, y0 = g.y + 8 * g.dy + (2 * k - l.length + 1) * 1.035 * g.dx;
      let clairs = 0, rouges = 0;
      for (let y = Math.round(y0 - g.dx / 2); y < y0 + g.dx / 2; y++) for (let x = Math.round(x0 - 0.3 * g.dx); x < x0 + 0.3 * g.dx; x++) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const i = (y * w + x) * 4, r = d[i];
        if (r < 70) continue;
        clairs++;
        if (r > 3 * d[i + 1] && r > 3 * d[i + 2]) rouges++;
      }
      if (clairs > 0.05 * g.dx * g.dx && rouges > 0.45 * clairs) l[k] = tile("sacrificial");
    });
  }
  function lire(image, modeles) {
    const r = readScreenshot(imageData(image), modeles);
    if (!r.geometry || !r.board) return null;
    carteRouge(image, r);
    return r;
  }
  function photoDe(r) {
    const p = { ...r, hand: r.hand?.items ?? null, inventory: r.inventory?.items ?? null };
    return { ...p, print: printOf(p) };
  }
  function suivre(etat, plan, photo) {
    if (photo.hand?.length && photo.uncertain.length > 15) return { doute: [] };
    if (photo.inventory?.includes(null) && photo.inventory.length !== etat.inventory.length) photo = { ...photo, inventory: photo.inventory.filter(Boolean) };
    const h = understand(etat, plan, photo);
    if (!h) return { doute: [] };
    if (h.ask) return { doute: h.ask };
    const compte = (l, k) => l.filter((x) => x === k).length, neuf2 = h.next.inventory.some((k) => compte(h.next.inventory, k) > compte(etat.inventory, k));
    return { etat: h.next, plan: neuf2 ? null : h.plan ?? (h.next === etat ? plan : null) };
  }
  var PERTE = { normal: 0.1, architect: 0.3, atziri: 0.5 };
  function pertes(board, boss = false, garde = 0, essais = 200) {
    const depart = reachable(board), nombre = Math.round(depart.size * PERTE[boss || "normal"]), n = new Map([...depart].map((i) => [i, 0]));
    let g = 7;
    const hasard = (l) => {
      g = Math.imul(g, 1103515245) + 12345 & 2147483647;
      return l[Math.floor(g / 2147483648 * l.length)];
    };
    const jouee = (c) => c.id !== "architect" && !restricted.includes(c.id) && !c.locked;
    for (let k = 0; k < essais; k++) {
      const b = board.slice(), partis = /* @__PURE__ */ new Set();
      let actif = depart;
      const oter = (i) => {
        partis.add(i);
        b[i] = null;
        actif = reachable(b);
        for (const j of depart) if (b[j] && !actif.has(j) && jouee(b[j])) {
          partis.add(j);
          b[j] = null;
        }
      };
      for (const i of depart) if (b[i] && restricted.includes(b[i].id) && !b[i].locked && hasard(CENT) >= garde * 100) oter(i);
      const avant = partis.size;
      while (partis.size - avant < nombre) {
        const l = [...actif].filter((i2) => i2 !== ENTREE && jouee(b[i2])), tenus = [...actif].filter((i2) => aNous(b[i2]));
        const libres = new Set(l.filter((i2) => {
          const x = b.slice();
          x[i2] = null;
          const a = reachable(x);
          return tenus.every((j) => j === i2 || a.has(j));
        })), choix = l.filter((i2) => libres.has(i2) || b[i2].id !== "path");
        if (!choix.length) break;
        const i = hasard(choix);
        if (libres.has(i)) oter(i);
        else {
          partis.add(i);
          b[i] = tile("path", 1, b[i].mask);
        }
      }
      for (const i of partis) n.set(i, n.get(i) + 1);
    }
    n.delete(ENTREE);
    return { nombre, boss, cases: Object.fromEntries([...n].filter(([i]) => board[i].id !== "architect").map(([i, x]) => [i, Math.round(100 * x / essais)])) };
  }
  var CENT = Array.from({ length: 100 }, (_, i) => i);
  var mieux = (a, b) => Object.keys(b).map((k) => ({ k, de: a[k] || 0, a: b[k] })).filter((x) => x.a - x.de >= 1).sort((x, y) => y.a - y.de - (x.a - x.de));
  function raisons(avant, apres, m, carte, etat) {
    const l = [], { i } = m, moi = apres[i], a0 = reachable(avant), a1 = reachable(apres);
    if (!moi) return l;
    if (moi.id !== carte.id) l.push({ k: "devient", id: moi.id, t: moi.t });
    for (const j of avant.keys()) {
      const x = avant[j], y = apres[j];
      if (j === i || !x || !y) continue;
      if (x.id !== y.id) l.push({ k: "transforme", j, de: x.id, id: y.id, t: y.t });
      else if (y.t > x.t) l.push({ k: "monte", j, id: y.id, t: y.t });
    }
    if (moi.id === carte.id && moi.t > minimum(moi.id)) l.push({ k: "palier", t: moi.t });
    const relies = [...a1].filter((j) => j !== i && !a0.has(j) && apres[j].id !== "path");
    if (relies.length) l.push({ k: "relie", l: relies.map((j) => ({ j, id: apres[j].id })) });
    const b = mieux(displayedTotals(avant, a0, atlasRules(etat)), displayedTotals(apres, a1, atlasRules(etat)))[0];
    if (b) l.push({ k: "bonus", stat: b.k, de: b.de, a: b.a });
    if (etat.rush && !m.side) l.push({ k: "route" });
    else if (m.side) {
      const neuves = etat.rush ? Object.entries(dernieres(apres, but(apres), a1)).filter(([j]) => !dernieres(avant, but(avant), a0)[j]) : [];
      if (neuves.length) l.unshift({ k: "prepare", i: +neuves[0][0], ids: neuves[0][1], id: apres[but(apres)].id });
      else l.push({ k: "perte", route: !!etat.rush });
    } else if (carte.id === "path") l.push({ k: "ouvre" });
    else if (!l.length) l.push({ k: "chaine" });
    return l;
  }
  function aussiArchitecte(etat, plan) {
    const cible = architect(plan.board);
    if (cible < 0 || plan.sacrifice || plan.reroll) return null;
    if (reachable(plan.board).has(cible)) return { deja: true };
    const regles = atlasRules(etat), { cap } = regles, { cards, moves: moves2 } = plan;
    const jouer = (l) => {
      let b = etat.board;
      for (const { index, i } of l) {
        const c = cards[index], a = reachable(b), pres = adj[i].filter((j) => a.has(j));
        if (!eligible(b, i, c, pres, a)) return null;
        b = place(b, i, tile(c.id, c.t, c.mask), cap);
      }
      return b;
    };
    const base = jouer(moves2);
    if (!base) return null;
    const a0 = reachable(base), t0 = displayedTotals(base, a0, regles), cases = adj[cible].filter((i) => !base[i]);
    const bon = (b, quitte) => {
      if (!b || royalAtRisk(b)) return false;
      const a = reachable(b), t = displayedTotals(b, a, regles), r = routeVers(b);
      return a.has(cible) && r?.etape === "atziri" && r.ouverte && Object.keys(t0).every((k) => (t[k] ?? 0) >= t0[k]) && [...a0].every((j) => j === quitte || a.has(j) && b[j].id === base[j].id && b[j].t >= base[j].t);
    };
    const rend = (n, i) => ({ id: cards[n].id, i, medaillon: !!cards[n].source });
    for (const m of moves2.toReversed()) for (const i of cases) if (!plan.spend.some((s) => s.i === m.i) && bon(jouer([...moves2.filter((x) => x !== m), { ...m, i }]), m.i)) return { ...rend(m.index, i), de: m.i };
    const libres = [...cards.keys()].filter((n) => !moves2.some((m) => m.index === n)).sort((x, y) => !!cards[x].source - !!cards[y].source);
    for (const n of libres) for (const i of cases) if (bon(jouer([...moves2, { index: n, i }]))) return rend(n, i);
    return null;
  }
  var estazunti = (etat, plan) => roomMedallions(etat, plan).filter((a) => a.item === "extra");
  var salle = (b, i) => ({ i, id: b[i].id, t: b[i].t });
  function vue(etat, plan) {
    const board = etat.board, regles = atlasRules(etat), v = {
      board,
      main: etat.hand,
      sac: etat.inventory,
      sacrifice: etat.sacrifice,
      apres: null,
      poses: [],
      medaillons: [],
      garder: [],
      zantipi: false,
      relancer: false,
      gardees: [],
      eviter: [],
      piller: [],
      ordre: [],
      jeter: [],
      route: [],
      recompenses: null,
      course: !!etat.run,
      boss: null,
      deplacer: false,
      avant: totaux(board, etat),
      total: null,
      reliees: [...reachable(board)].filter((i) => board[i].id !== "path" && board[i].id !== "architect").length
    };
    if (etat.encounter) {
      v.recompenses = { cartes: etat.encounter.cards.map((c) => c.id), cases: etat.encounter.tiles };
      if (plan) v.poses = plan.moves.map((m, n) => ({ n: n + 1, i: m.i, id: m.card.id, mask: 15, dessin: artwork[m.card.id], pourquoi: [] }));
      return v;
    }
    const fin = plan ? plan.board : board, actif = reachable(fin);
    if (plan) {
      let b = board;
      v.apres = fin;
      v.total = totaux(fin, etat);
      let cede = !plan.sacrifice;
      const avantCede = plan.moves.filter((m) => !m.after).length, autel = plan.sacrifice ? chamber(fin) : -1;
      plan.moves.forEach((m, n) => {
        if (m.after && !cede) {
          cede = true;
          const a = chamber(b);
          if (a >= 0) b = cleared(b, plan.sacrifice.i, a, regles.cap);
        }
        const c = plan.cards[m.index], libreIci = !b[m.i], apres = libreIci ? place(b, m.i, tile(c.id, c.t, c.mask), regles.cap) : b;
        v.poses.push({ n: n + 1 + (plan.sacrifice && m.after ? 1 : 0), i: m.i, id: c.id, mask: c.mask, dessin: artwork[c.id], medaillon: !!c.source, apresSacrifice: !!m.after, perte: !!m.side, pourquoi: libreIci ? raisons(b, apres, m, c, etat) : [] });
        b = apres;
      });
      if (plan.sacrifice) v.cede = { n: avantCede + 1, i: plan.sacrifice.i, id: plan.sacrifice.card.id, t: plan.sacrifice.card.t, posee: plan.moves.some((m) => !m.after && m.i === plan.sacrifice.i), monte: autel >= 0 ? { ...salle(fin, autel), t: fin[autel].t - plan.spend.filter((s) => s.i === autel && etat.inventory[s.n] === "upgrade").length } : null };
      const suite = () => v.poses.length + v.medaillons.length + (v.cede ? 2 : 1);
      for (const s of plan.spend) {
        const k = etat.inventory[s.n];
        if (k === "upgrade" || k === "lock") v.medaillons.push({ k, n: suite(), ...salle(fin, s.i), de: k === "upgrade" ? Math.max(1, fin[s.i].t - 1) : 0 });
      }
      const surBoss = estazunti(etat, plan);
      for (const a of surBoss) v.medaillons.push({ k: "extra", n: suite(), ...salle(fin, a.i), de: 0 });
      const pris = /* @__PURE__ */ new Set([...surBoss.map((a) => a.n), ...plan.spend.map((s) => s.n), ...plan.moves.map((m) => plan.cards[m.index].source - 1)]), reste = plan.reroll ? [] : etat.inventory.filter((_, n) => !pris.has(n));
      v.zantipi = reste.includes("waystone");
      v.garder = reste.filter((k) => k !== "waystone");
      v.relancer = !!plan.reroll;
      v.gardees = plan.skipped.map((n) => etat.hand[n]).filter(Boolean);
      v.route = plan.route?.tiles ?? [];
    }
    if (!etat.run || plan) {
      for (const i of afterRun(fin, regles, actif).avoid) if (!etat.rush) v.eviter.push({ ...salle(fin, i), quoi: fin[i].id });
    }
    if (plan && !plan.reroll) try {
      const a = advise(etat, plan);
      v.boss = a.boss ?? null;
      v.ordre = a.rooms ? a.rooms.map((r) => r.i) : null;
      v.jeter = a.discards.map((d) => d.item);
      for (const i of actif) if (restricted.includes(fin[i].id) && !biomes.includes(fin[i].id) || fin[i].id === "smithy" && fin[i].t >= 3 && !etat.rush) v.piller.push(salle(fin, i));
    } catch (e) {
      v.erreur = String(e?.message || e);
    }
    if (etat.rush && !etat.run && !v.relancer) v.atziri = routeVers(fin);
    if (plan && v.atziri?.etape === "atziri" && v.atziri.ouverte) v.atziri.architecte = aussiArchitecte(etat, plan);
    if (!v.relancer) v.pertes = { calme: pertes(fin, false, regles.retention), boss: pertes(fin, v.atziri?.etape === "atziri" ? "atziri" : "architect", regles.retention) };
    v.architecte = architect(board);
    v.deplacer = !etat.rush && !!layoutFor(etat)?.moveBoss;
    return v;
  }
  var poserCarte = (board, i, carte, cap = 3) => place(board, i, carte, cap);
  return __toCommonJS(moteur_exports);
})();
if (typeof module !== "undefined") module.exports = Temple;
