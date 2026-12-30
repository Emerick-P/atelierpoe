/* Assistant de craft de L'Établi. Contient le moteur POE2HTC de Dboire9, licence AGPL-3.0-only. Voir MOTEUR.txt. */
(() => {
  // ../dboire9/poe2_htc/packages/engine/src/types.ts
  var TABLET_CATEGORY = "Tablets";
  var CURRENCY_FLOOR = {
    transmute: { base: 0, greater: 55, perfect: 70 },
    augment: { base: 0, greater: 55, perfect: 70 },
    regal: { base: 0, greater: 35, perfect: 50 },
    exalt: { base: 0, greater: 35, perfect: 50 }
  };
  var FORGEMARK_FLOOR = { base: 0, greater: 35, perfect: 50 };
  var FORGEMARK_MAX_LEVEL = { base: 64, greater: Infinity, perfect: Infinity };

  // regles.ts
  var F = CURRENCY_FLOOR;
  F.transmute.greater = F.augment.greater = 44;

  // ../dboire9/poe2_htc/packages/engine/src/pool.ts
  function resolveMod(data2, id) {
    const m = data2.mods.get(id);
    if (!m) throw new Error(`unknown mod id: ${id}`);
    return m;
  }
  function floorFor(mod, floor, cap) {
    if (floor <= 0 || floor > cap) return floor;
    let best = -1;
    for (const t of mod.tiers) if (t.ilvl <= cap && t.weight > 0 && t.ilvl > best) best = t.ilvl;
    return best >= 0 && best < floor ? best : floor;
  }
  function modTierWeight(mod, floor, cap, minIndex = 0) {
    let w = 0;
    floor = floorFor(mod, floor, cap);
    for (let i = minIndex; i < mod.tiers.length; i++) {
      const t = mod.tiers[i];
      if (t.ilvl >= floor && t.ilvl <= cap) w += t.weight;
    }
    return w;
  }
  function poolTotalWeight(data2, modIds, floor, cap, exclude) {
    let total = 0;
    for (const id of modIds) {
      const mod = resolveMod(data2, id);
      if (exclude && excluded(mod, exclude)) continue;
      total += modTierWeight(mod, floor, cap);
    }
    return total;
  }
  function familiesOf(mod) {
    return mod.families && mod.families.length > 0 ? mod.families : mod.family ? [mod.family] : [];
  }
  var CRAFTED_SOURCES = /* @__PURE__ */ new Set(["essence", "perfect_essence"]);
  function excluded(mod, occupied) {
    return familiesOf(mod).some((f) => occupied.has(f));
  }

  // ../dboire9/poe2_htc/packages/engine/src/item.ts
  var DEFAULT_LIMITS = { prefixes: 3, suffixes: 3, crafted: 1 };
  var MAX_AFFIXES_PER_SIDE = DEFAULT_LIMITS.prefixes;
  function limitsOf(base) {
    return base?.limits ?? DEFAULT_LIMITS;
  }

  // ../dboire9/poe2_htc/packages/engine/src/probability.ts
  var ALCHEMY_MOD_COUNT = 4;
  var sameEssence = (a, b) => a.source === b.source && a.type === b.type && a.tiers[0]?.name !== void 0 && a.tiers[0].name === b.tiers[0]?.name;
  var RIVALS = /* @__PURE__ */ new WeakMap();
  function essenceRivals(data2, pool, mod) {
    if (!isEssenceMod(mod)) return [];
    let byMod = RIVALS.get(pool);
    if (!byMod) RIVALS.set(pool, byMod = /* @__PURE__ */ new Map());
    const cached = byMod.get(mod.id);
    if (cached) return cached;
    const out = (mod.type === "prefix" ? pool.prefixes : pool.suffixes).filter((id) => id !== mod.id).map((id) => resolveMod(data2, id)).filter((m) => sameEssence(m, mod));
    byMod.set(mod.id, out);
    return out;
  }
  var DES_BOSS_TAG = {
    blackblooded: "kurgal_mod",
    liege: "amanamu_mod",
    sovereign: "ulaman_mod"
  };
  var BONE_BY_CATEGORY = {
    // "Weapon or Quiver". One and Two Hand Swords and Daggers joined with 1.0.0 (2026-12-13): the 1.0.0.2.8
    // dump's bone text is unchanged, "Desecrates a Rare Weapon or Quiver", and they are weapons.
    Bows: "jawbone",
    Crossbows: "jawbone",
    OneHand_Maces: "jawbone",
    Quarterstaves: "jawbone",
    Sceptres: "jawbone",
    Spears: "jawbone",
    Staves: "jawbone",
    TwoHand_Maces: "jawbone",
    OneHand_Swords: "jawbone",
    TwoHand_Swords: "jawbone",
    Daggers: "jawbone",
    Wands: "jawbone",
    Quivers: "jawbone",
    // "Armour" — shields, bucklers and foci included: all carry armour/evasion/energy-shield. 1.0.0 split
    // `Shields` into three classes; the bone text did not change, so each takes what Shields took.
    // (`Shields` stays for the frozen 0.5.0 data the exact-value tests read.)
    Body_Armours: "rib",
    Boots: "rib",
    Gloves: "rib",
    Helmets: "rib",
    Shields: "rib",
    Tower_Shields: "rib",
    Targes: "rib",
    Crest_Shields: "rib",
    Bucklers: "rib",
    Foci: "rib",
    // "Amulet, Ring or Belt"
    // Belts were listed in this comment for weeks before the category existed, and the fallthrough was
    // NOT harmless: `?? 'rib'` would have charged a belt the armour bone (0.41ex against the
    // collarbone's 4.69ex on the 2026-09-02 sheet, ~11x under) and, because `bossOmenAllowed` is
    // defined as "not rib", silently refused the boss omens the game does allow on a belt.
    Amulets: "collarbone",
    Rings: "collarbone",
    Belts: "collarbone"
  };
  var NO_BONE = /* @__PURE__ */ new Set([TABLET_CATEGORY]);
  function desecrationBoneFor(category) {
    if (NO_BONE.has(category)) return void 0;
    return BONE_BY_CATEGORY[category] ?? "rib";
  }
  var FORGEMARK_BY_CATEGORY = {
    Bows: "iron",
    Crossbows: "iron",
    OneHand_Maces: "iron",
    Quarterstaves: "iron",
    Sceptres: "iron",
    Spears: "iron",
    Staves: "iron",
    TwoHand_Maces: "iron",
    OneHand_Swords: "iron",
    TwoHand_Swords: "iron",
    Daggers: "iron",
    Wands: "iron",
    Quivers: "iron",
    Body_Armours: "hide",
    Boots: "hide",
    Gloves: "hide",
    Helmets: "hide",
    Shields: "hide",
    Tower_Shields: "hide",
    Targes: "hide",
    Crest_Shields: "hide",
    Bucklers: "hide",
    Foci: "hide",
    Belts: "hide",
    Amulets: "gold",
    Rings: "gold"
  };
  function forgemarkMaterialFor(category) {
    return Object.prototype.hasOwnProperty.call(FORGEMARK_BY_CATEGORY, category) ? FORGEMARK_BY_CATEGORY[category] : void 0;
  }
  function bossOmenAllowed(category) {
    const bone = desecrationBoneFor(category);
    return bone !== void 0 && bone !== "rib";
  }
  function isEssenceMod(mod) {
    return CRAFTED_SOURCES.has(mod.source);
  }
  function desecrationOmenForMod(mod) {
    for (const omen of ["blackblooded", "liege", "sovereign"]) {
      if (mod.tags.includes(DES_BOSS_TAG[omen])) return omen;
    }
    return void 0;
  }
  var DESECRATION_OFFER_COUNT = 3;
  var ANCIENT_BONE_FLOOR = 40;
  function carvedInReach(mod, level) {
    return (mod.tiers[0]?.ilvl ?? Infinity) <= level;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/cost.ts
  var ECHOES_OMEN = "OmenofAbyssalEchoes";
  function orbCount(step) {
    return step.currency === "forgemark" ? Math.max(1, step.marks?.length ?? 1) : 1;
  }
  var CATALYSING_OMEN = "OmenofCatalysingExaltation";
  var catalystKey = (tag) => `catalyst_${tag}`;
  var CATALYSTS_TO_FULL = (() => {
    const left = [0];
    for (let q = 1; q <= 20; q++) left[q] = 1 + (left[q - 1] + left[Math.max(0, q - 2)]) / 2;
    return left[20];
  })();
  function indexPrices(file) {
    const estimated = file.estimated ?? true;
    const meta = {
      ...file.patch !== void 0 ? { patch: file.patch } : {},
      ...file.generated !== void 0 ? { generated: file.generated } : {},
      ...file.updated !== void 0 ? { updated: file.updated } : {},
      ...file.updatedAt !== void 0 ? { updatedAt: file.updatedAt } : {},
      ...file.source !== void 0 ? { source: file.source } : {},
      ...file.unit !== void 0 ? { unit: file.unit } : {},
      ...file.league !== void 0 ? { league: file.league } : {},
      ...file.caveat !== void 0 ? { caveat: file.caveat } : {},
      ...file.basis === "found" ? { basis: "found" } : {},
      estimated
    };
    return {
      currency: file.prices,
      omens: file.omens ?? {},
      ...file.bones ? { bones: file.bones } : {},
      ...file.forgemarks ? { forgemarks: file.forgemarks } : {},
      meta
    };
  }
  function currencyKey(step) {
    if (step.currency === "perfect-essence" || step.currency === "essence") {
      const level = step.currency === "perfect-essence" ? "perfect" : step.essenceLevel ?? "normal";
      return step.add ? `essence:${level}:${step.add}` : legacyEssenceKey(step);
    }
    if (step.currency === "desecrate" && step.ancient) return "desecrate_ancient";
    if (step.currency === "forgemark") return !step.tier || step.tier === "base" ? "forgemark" : `forgemark_${step.tier}`;
    if (step.currency === "throwaway" && step.orb === void 0) throw new Error("a throwaway step must name its orb");
    const orb = step.currency === "greater-exalt" ? "exalt" : step.currency === "throwaway" ? step.orb : step.currency;
    const hasStrengths = orb === "transmute" || orb === "augment" || orb === "regal" || orb === "exalt" || orb === "chaos";
    if (hasStrengths && step.tier && step.tier !== "base") return `${orb}_${step.tier}`;
    return orb;
  }
  function stepOmenIds(step) {
    switch (step.currency) {
      case "exalt":
        if (step.catalyst !== void 0) return [CATALYSING_OMEN];
        if (step.constrainTo === "prefix") return ["OmenofSinistralExaltation"];
        if (step.constrainTo === "suffix") return ["OmenofDextralExaltation"];
        return [];
      // A throwaway Exalt forced onto one side spends the same Exaltation omen. A Regal takes no side
      // omen here — none is modelled for a named Regal either — and its odds ignore the field to match.
      case "throwaway":
        if (step.orb !== "exalt") return [];
        if (step.constrainTo === "prefix") return ["OmenofSinistralExaltation"];
        if (step.constrainTo === "suffix") return ["OmenofDextralExaltation"];
        return [];
      case "annul":
        if (step.omen === "sinistral") return ["OmenofSinistralAnnulment"];
        if (step.omen === "dextral") return ["OmenofDextralAnnulment"];
        if (step.omen === "light") return ["OmenofLight"];
        return [];
      case "perfect-essence":
        if (step.omen === "sinistral") return ["OmenofSinistralCrystallisation"];
        if (step.omen === "dextral") return ["OmenofDextralCrystallisation"];
        return [];
      // The Omen of Whittling: "your next Chaos Orb will remove the lowest level modifier". A CHAOS
      // omen — traced to poe2db 2026-09-02, internal id OmenOnChaosLowestLevelMod.
      //
      // `constrainTo` on a chaos step is deliberately NOT priced here, and must not be "fixed" by
      // treating it as an Erasure omen. The two traced chaos side-omens — Sinistral and Dextral Erasure
      // — constrain what a Chaos Orb REMOVES ("will remove only prefix modifiers"), whereas this field
      // tunes what the step ADDS (`addOpts` feeds it to the exalt half). They are different mechanics
      // that happen to share a word. Nothing emits a chaos `constrainTo` today, so the field is inert;
      // pricing it as Erasure would charge for an omen that does something else. (Erasure itself is
      // `omen: 'sinistral' | 'dextral'`, priced below.)
      case "chaos":
        if (step.omen === "whittling") return ["OmenofWhittling"];
        if (step.omen === "sinistral") return ["OmenofSinistralErasure"];
        if (step.omen === "dextral") return ["OmenofDextralErasure"];
        if (step.omen === "whittling-sinistral") return ["OmenofWhittling", "OmenofSinistralErasure"];
        if (step.omen === "whittling-dextral") return ["OmenofWhittling", "OmenofDextralErasure"];
        return [];
      // The Omen of Greater Exaltation is not optional on this step — it IS the step. A `greater-exalt`
      // without it is just an Exalt, which the plan vocabulary already has, so there is no unomened
      // variant to branch on the way `constrainTo` branches above.
      case "greater-exalt":
        return ["OmenofGreaterExaltation"];
      case "desecrate": {
        const ids = [];
        if (step.boss === "blackblooded") ids.push("OmenoftheBlackblooded");
        else if (step.boss === "liege") ids.push("OmenoftheLiege");
        else if (step.boss === "sovereign") ids.push("OmenoftheSovereign");
        if (step.constrainTo === "prefix") ids.push("OmenofSinistralNecromancy");
        else if (step.constrainTo === "suffix") ids.push("OmenofDextralNecromancy");
        if (step.echoes) ids.push(ECHOES_OMEN);
        return ids;
      }
      default:
        return [];
    }
  }
  function pricesForBase(prices, base) {
    return withForgemarks(withBone(prices, base), base);
  }
  var FORGEMARK_KEYS = ["forgemark", "forgemark_greater", "forgemark_perfect"];
  function withForgemarks(prices, base) {
    const material = forgemarkMaterialFor(base.category);
    const drop = new Set(FORGEMARK_KEYS);
    const currency = Object.fromEntries(Object.entries(prices.currency).filter(([k]) => !drop.has(k)));
    if (material !== void 0 && prices.forgemarks !== void 0) {
      for (const [key, grade] of [["forgemark", ""], ["forgemark_greater", "_greater"], ["forgemark_perfect", "_perfect"]]) {
        const v = prices.forgemarks[`${material}${grade}`];
        if (v !== void 0) currency[key] = v;
      }
    }
    return { ...prices, currency };
  }
  function withBone(prices, base) {
    const bone = desecrationBoneFor(base.category);
    if (bone === void 0) {
      const { desecrate: _preserved2, desecrate_ancient: _ancient2, ...currency2 } = prices.currency;
      return { ...prices, currency: currency2 };
    }
    if (prices.bones === void 0) return prices;
    const preserved = prices.bones[bone];
    const ancient = prices.bones[`${bone}_ancient`];
    const { desecrate: _preserved, desecrate_ancient: _ancient, ...currency } = prices.currency;
    return {
      ...prices,
      currency: {
        ...currency,
        ...preserved === void 0 ? {} : { desecrate: preserved },
        ...ancient === void 0 ? {} : { desecrate_ancient: ancient }
      }
    };
  }
  function allowsStep(policy2, step) {
    if (!policy2 || policy2.excluded.size === 0) return true;
    const key = currencyKey(step);
    if (policy2.excluded.has(key)) return false;
    if (key.startsWith("essence:") && policy2.excluded.has(legacyEssenceKey(step))) return false;
    if (step.catalyst !== void 0 && policy2.excluded.has(catalystKey(step.catalyst))) return false;
    return !stepOmenIds(step).some((id) => policy2.excluded.has(id));
  }
  function stepIsPriced(prices, step) {
    const key = currencyKey(step);
    const orb = prices.currency[key] !== void 0 || key.startsWith("essence:") && prices.currency[legacyEssenceKey(step)] !== void 0;
    return orb && (step.catalyst === void 0 || prices.currency[catalystKey(step.catalyst)] !== void 0) && stepOmenIds(step).every((id) => prices.omens[id] !== void 0);
  }
  function stepAvailable(prices, policy2, step) {
    return stepIsPriced(prices, step) && allowsStep(policy2, step);
  }
  function essenceLevelOf(tierName) {
    const n = (tierName ?? "").toLowerCase();
    if (n.startsWith("lesser")) return "lesser";
    if (n.startsWith("greater")) return "greater";
    return "normal";
  }
  function cheapestEssenceLevel(prices, mod, minIndex, itemLevel, policy2) {
    const lo = Math.max(0, Math.min(mod.tiers.length - 1, minIndex));
    let best = lo;
    let bestCost = Infinity;
    for (let j = lo; j < mod.tiers.length; j++) {
      const tier = mod.tiers[j];
      if (tier === void 0 || tier.ilvl > itemLevel) continue;
      const step = { currency: "essence", add: mod.id, essenceLevel: essenceLevelOf(tier.name) };
      if (!stepAvailable(prices, policy2, step)) continue;
      const c = stepCost(prices, step);
      if (c < bestCost) {
        best = j;
        bestCost = c;
      }
    }
    return bestCost === Infinity ? lo : best;
  }
  function legacyEssenceKey(step) {
    if (step.currency === "perfect-essence") return "perfect_essence";
    const lvl = step.essenceLevel;
    return lvl === "lesser" || lvl === "greater" ? `essence_${lvl}` : "essence";
  }
  function orbPrice(prices, step, key) {
    return prices.currency[key] ?? (key.startsWith("essence:") ? prices.currency[legacyEssenceKey(step)] ?? 0 : 0);
  }
  function stepCost(prices, step) {
    const base = orbPrice(prices, step, currencyKey(step)) * orbCount(step);
    const omens = stepOmenIds(step).reduce((sum, id) => id === ECHOES_OMEN ? sum : sum + (prices.omens[id] ?? 0), 0);
    const catalysts = step.catalyst === void 0 ? 0 : (prices.currency[catalystKey(step.catalyst)] ?? 0) * CATALYSTS_TO_FULL;
    return base + omens + catalysts;
  }
  function stepPriceParts(prices, step) {
    const key = currencyKey(step);
    const parts = Array.from({ length: orbCount(step) }, () => ({ key, kind: "orb", price: orbPrice(prices, step, key) }));
    for (const id of stepOmenIds(step)) if (id !== ECHOES_OMEN) parts.push({ key: id, kind: "omen", price: prices.omens[id] ?? 0 });
    if (step.catalyst !== void 0) {
      const catalyst = catalystKey(step.catalyst);
      parts.push({ key: catalyst, kind: "orb", price: prices.currency[catalyst] ?? 0, count: CATALYSTS_TO_FULL });
    }
    return parts;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/slots.ts
  var NO_SPARE = { prefixes: 0, suffixes: 0 };
  function slotIndexGroups(targets) {
    const groups = [];
    const at = /* @__PURE__ */ new Map();
    for (let i = 0; i < targets.length; i++) {
      const slot = targets[i].slot;
      if (slot === void 0) {
        groups.push([i]);
        continue;
      }
      const found = at.get(slot);
      if (found === void 0) {
        at.set(slot, groups.length);
        groups.push([i]);
      } else groups[found].push(i);
    }
    return groups;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovState.ts
  var MAX_PER_SIDE = 3;
  var RARITY_CODE = { normal: 0, magic: 1, rare: 2 };
  var RARITY_BY_CODE = ["normal", "magic", "rare"];
  var perSideCap = (r, rareCap = MAX_PER_SIDE) => r === "rare" ? rareCap : r === "magic" ? 1 : 0;
  var representative = (t) => t.mods[0].mod;
  var succWeightOf = (t, floor, level) => t.mods.reduce((w, m) => w + modTierWeight(m.mod, floor, level, m.minIndex), 0);
  var anyWeightOf = (t, floor, level) => t.mods.reduce((w, m) => w + modTierWeight(m.mod, floor, level, 0), 0);
  var bit = (i) => 1 << i;
  var has = (mask, i) => (mask & bit(i)) !== 0;
  var popcount = (m) => {
    let c = 0;
    for (let x = m; x; x >>= 1) c += x & 1;
    return c;
  };
  var FLAG_NONE = 0;
  var FLAG_JUNK_PREFIX = 1;
  var FLAG_JUNK_SUFFIX = 2;
  var FLAG_TARGET = 3;
  var flagTarget = (i) => FLAG_TARGET + i;
  var flaggedTarget = (f) => f >= FLAG_TARGET ? f - FLAG_TARGET : -1;
  var flagJunkSide = (side) => side === "prefix" ? FLAG_JUNK_PREFIX : FLAG_JUNK_SUFFIX;
  var forgedKey = (base, tag) => `${base}:f${tag.fp}.${tag.fjp}.${tag.fjs}`;
  var BRICK_TAG = { fp: -1, fjp: 0, fjs: 0 };
  var isBrick = (s) => s.forge !== void 0 && s.forge.fp < 0;
  var forgeSuffixOf = (k) => {
    const i = k.indexOf(":f");
    return i < 0 ? "" : k.slice(i + 1);
  };
  var encodeState = (present, blocked, jp, js, flagged = FLAG_NONE, rarity = "rare") => `${present}:${blocked}:${jp}:${js}:${flagged}:${RARITY_CODE[rarity]}`;
  var BRICK_KEY = forgedKey(encodeState(0, 0, 0, 0, FLAG_NONE, "rare"), BRICK_TAG);
  var decodeState = (k) => {
    const f = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    let at = 0;
    let value = 0;
    let negative = false;
    let seen = false;
    for (let i = 0; i < k.length; i++) {
      const c = k.charCodeAt(i);
      if (c === 119) seen = true;
      else if (c >= 48 && c <= 57) value = value * 10 + c - 48;
      else if (c === 45) negative = true;
      else if (c === 58 || c === 46) {
        f[at++] = negative ? -value : value;
        value = 0;
        negative = false;
      }
    }
    f[at] = negative ? -value : value;
    const base = {
      present: f[0],
      blocked: f[1],
      jp: f[2],
      js: f[3],
      flagged: f[4],
      rarity: RARITY_BY_CODE[f[5]]
    };
    if (seen) return { ...base, seen: { at: f[6], p: f[7], s: f[8] } };
    return at < 6 ? base : { ...base, forge: { fp: f[6], fjp: f[7], fjs: f[8] } };
  };
  function addTo(d, k, p) {
    d.set(k, (d.get(k) ?? 0) + p);
  }
  var countSide = (mask, sideIdx) => sideIdx.filter((i) => has(mask, i)).length;
  function sideIndexOf(list) {
    return {
      prefix: list.map((t, i) => t.type === "prefix" ? i : -1).filter((i) => i >= 0),
      suffix: list.map((t, i) => t.type === "suffix" ? i : -1).filter((i) => i >= 0)
    };
  }
  var prefUsed = (s, side) => countSide(s.present, side.prefix) + countSide(s.blocked, side.prefix) + s.jp;
  var sufUsed = (s, side) => countSide(s.present, side.suffix) + countSide(s.blocked, side.suffix) + s.js;
  function occupiedFamilies(present, blocked, list) {
    const s = /* @__PURE__ */ new Set();
    for (let i = 0; i < list.length; i++) {
      if (has(present, i) || has(blocked, i)) for (const f of familiesOf(representative(list[i]))) s.add(f);
    }
    return s;
  }
  function enumerateStates(n, side, desecratable = false, rarities = ["rare"], conflicts = [], canonical, limits = { prefixes: MAX_PER_SIDE, suffixes: MAX_PER_SIDE }) {
    const out = [];
    for (const rarity of rarities) {
      const capP = perSideCap(rarity, limits.prefixes);
      const capS = perSideCap(rarity, limits.suffixes);
      for (let present = 0; present < bit(n); present++) {
        for (let blocked = 0; blocked < bit(n); blocked++) {
          if ((present & blocked) !== 0) continue;
          if (conflicts.length > 0) {
            const held = present | blocked;
            let clash = false;
            for (const m of conflicts) if (popcount(held & m) > 1) {
              clash = true;
              break;
            }
            if (clash) continue;
          }
          if (canonical && !canonical(present, blocked, rarity)) continue;
          const tp = countSide(present, side.prefix) + countSide(blocked, side.prefix);
          const ts = countSide(present, side.suffix) + countSide(blocked, side.suffix);
          if (tp > capP || ts > capS) continue;
          const onItem = present | blocked;
          for (let jp = 0; jp + tp <= capP; jp++) {
            for (let js = 0; js + ts <= capS; js++) {
              const flags = [FLAG_NONE];
              if (desecratable) {
                if (jp > 0) flags.push(FLAG_JUNK_PREFIX);
                if (js > 0) flags.push(FLAG_JUNK_SUFFIX);
                for (let i = 0; i < n; i++) if (has(onItem, i)) flags.push(flagTarget(i));
              }
              for (const flagged of flags) out.push(encodeState(present, blocked, jp, js, flagged, rarity));
            }
          }
        }
      }
    }
    return out;
  }
  function isAccepting(s, slotMasks, spare = NO_SPARE, obstacles = NO_OBSTACLES, magicCounts = false) {
    if (s.rarity !== "rare" && !(magicCounts && s.rarity === "magic") || isBrick(s)) return false;
    const jp = s.jp + popcount(s.present & obstacles.prefix) + popcount(s.blocked & obstacles.onPrefix) + (s.forge?.fjp ?? 0);
    const js = s.js + popcount(s.present & obstacles.suffix) + popcount(s.blocked & ~obstacles.onPrefix) + (s.forge?.fjs ?? 0);
    if (jp > spare.prefixes || js > spare.suffixes) return false;
    for (const m of slotMasks) if ((s.present & m) === 0) return false;
    return true;
  }
  var NO_OBSTACLES = { prefix: 0, suffix: 0, onPrefix: 0 };
  function hasDesecrated(s) {
    return s.flagged !== FLAG_NONE;
  }
  function classifyStart(data2, item, list, idxOf, blocks = /* @__PURE__ */ new Map(), forged = false) {
    let present = 0;
    let blocked = 0;
    let jp = 0;
    let js = 0;
    let flagged = FLAG_NONE;
    let fp = 0;
    let fjp = 0;
    let fjs = 0;
    let bricks = 0;
    const place = (arr, side) => {
      for (const p of arr) {
        const fromDesecration = p.desecrated === true || data2.mods.get(p.modId)?.source === "desecrated";
        const i = idxOf.get(p.modId);
        const locked = forged && p.fractured === true && !(i !== void 0 && list[i].fractured);
        if (i === void 0) {
          const sibOf = blocks.get(p.modId);
          if (sibOf !== void 0) {
            blocked |= bit(sibOf);
            if (locked) bricks++;
            if (fromDesecration && flagged === FLAG_NONE) flagged = flagTarget(sibOf);
            continue;
          }
          if (locked) {
            if (side === "prefix") fjp++;
            else fjs++;
            continue;
          }
          if (p.fractured === true) continue;
          if (side === "prefix") jp++;
          else js++;
          if (fromDesecration && flagged === FLAG_NONE) flagged = flagJunkSide(side);
          continue;
        }
        const member = list[i].mods.find((m) => m.mod.id === p.modId) ?? list[i].mods[0];
        const tierIdx = member.mod.tiers.findIndex((tt) => tt.name === p.tierName);
        if (tierIdx < 0 || tierIdx >= member.minIndex) {
          present |= bit(i);
          if (locked) fp |= bit(i);
        } else {
          blocked |= bit(i);
          if (locked) bricks++;
        }
        if (fromDesecration && flagged === FLAG_NONE) flagged = flagTarget(i);
      }
    };
    place(item.prefixes, "prefix");
    place(item.suffixes, "suffix");
    const s = { present, blocked, jp, js, flagged, rarity: item.rarity };
    if (bricks > 0) return decodeState(BRICK_KEY);
    return fp === 0 && fjp === 0 && fjs === 0 ? s : { ...s, forge: { fp, fjp, fjs } };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovActionTypes.ts
  function pricedStepOf(action) {
    const asOmen = (side) => side === "prefix" ? "sinistral" : side === "suffix" ? "dextral" : void 0;
    switch (action.currency) {
      case "exalt":
        return { currency: "exalt", tier: action.strength, ...action.side ? { constrainTo: action.side } : {}, ...action.catalyst ? { catalyst: action.catalyst } : {} };
      case "annul": {
        const omen = action.light ? "light" : asOmen(action.side);
        return { currency: "annul", ...omen ? { omen } : {} };
      }
      case "desecrate":
        return {
          currency: "desecrate",
          ...action.boss ? { boss: action.boss } : {},
          ...action.side ? { constrainTo: action.side } : {},
          ...action.ancient ? { ancient: true } : {},
          ...action.echoes ? { echoes: true } : {}
        };
      case "perfect-essence": {
        const omen = asOmen(action.side);
        return { currency: "perfect-essence", add: action.target, ...omen ? { omen } : {} };
      }
      case "essence":
        return { currency: "essence", add: action.target, essenceLevel: action.level };
      case "forgemark":
        return { currency: "forgemark", tier: action.strength, marks: { length: forgemarkCount(action) } };
      case "transmute":
      case "augment":
      case "regal":
        return { currency: action.currency, tier: action.strength };
      case "alchemy":
        return { currency: "alchemy" };
      case "fracture":
        return { currency: "fracture" };
      case "chaos":
        return { currency: "chaos", ...action.strength ? { tier: action.strength } : {}, ...action.whittling ? { omen: "whittling" } : {} };
      default:
        return { currency: "chaos" };
    }
  }
  var forgemarkCount = (a) => a.markJp + a.markJs + popcount(a.markBlocked);
  function actionCostOf(prices, action) {
    if (action.currency === "restart") return action.cost;
    return stepCost(prices, pricedStepOf(action));
  }
  function allowsAction(policy2, action) {
    if (action.currency === "restart") return true;
    return allowsStep(policy2, pricedStepOf(action));
  }
  var REACHABLE_FLOORS = [.../* @__PURE__ */ new Set([
    0,
    ANCIENT_BONE_FLOOR,
    ...Object.values(CURRENCY_FLOOR).flatMap((ladder) => Object.values(ladder))
  ])];
  var strengthPriceKey = (s) => s === "base" ? "exalt" : s === "greater" ? "exalt_greater" : "exalt_perfect";
  var addPriceKey = (c, s) => s === "base" ? c : `${c}_${s}`;

  // ../dboire9/poe2_htc/packages/optimizer/src/markovWhittling.ts
  function levelDistOf(pairs) {
    const byLevel = /* @__PURE__ */ new Map();
    for (const [v, w] of pairs) if (w > 0) byLevel.set(v, (byLevel.get(v) ?? 0) + w);
    if (byLevel.size === 0) return void 0;
    const levels = [...byLevel.keys()].sort((a, b) => a - b);
    let total = 0;
    for (const w of byLevel.values()) total += w;
    return { levels, probs: levels.map((v) => byLevel.get(v) / total) };
  }
  function* tiersOf(mod, level, from, to = mod.tiers.length) {
    for (let k = Math.max(0, from); k < Math.min(to, mod.tiers.length); k++) {
      const t = mod.tiers[k];
      if (t.ilvl <= level) yield [t.ilvl, t.weight];
    }
  }
  function presentLevels(t, level, forced) {
    const weighted = levelDistOf(t.mods.flatMap((m) => [...tiersOf(m.mod, level, m.minIndex)]));
    if (weighted) return weighted;
    if (forced !== void 0) {
      const tier = representative(t).tiers[forced];
      if (tier) return { levels: [tier.ilvl], probs: [1] };
    }
    return levelDistOf(t.mods.flatMap((m) => [...tiersOf(m.mod, level, m.minIndex)].map(([v]) => [v, 1]))) ?? levelDistOf(t.mods.map((m) => [m.mod.tiers[Math.min(m.minIndex, m.mod.tiers.length - 1)]?.ilvl ?? 0, 1]));
  }
  function blockedLevels(t, level, siblings = []) {
    const own = t.mods.flatMap((m) => [...tiersOf(m.mod, level, 0, m.minIndex)]);
    const sib = (src) => siblings.filter(src).flatMap((m) => [...tiersOf(m, level, 0)]);
    return levelDistOf([...own, ...sib((m) => m.source === "normal")]) ?? levelDistOf(sib((m) => m.source !== "normal")) ?? levelDistOf(own.map(([v]) => [v, 1])) ?? levelDistOf(t.mods.map((m) => [m.mod.tiers[0]?.ilvl ?? 0, 1]));
  }
  function whittles(prices, policy2) {
    return ["base", "greater", "perfect"].flatMap((strength) => {
      const action = { currency: "chaos", whittling: true, ...strength === "base" ? {} : { strength } };
      return stepIsPriced(prices, pricedStepOf(action)) && allowsAction(policy2, action) ? [{ action, cost: actionCostOf(prices, action), floor: CURRENCY_FLOOR.exalt[strength] }] : [];
    });
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovCatalyst.ts
  var CATALYST_TAGS = [
    "life",
    "mana",
    "defences",
    "physical",
    "fire",
    "cold",
    "lightning",
    "chaos",
    "attack",
    "caster",
    "speed",
    "attribute",
    "minion"
  ];
  var CATALYST_TIMES = 4;
  var takesCatalysts = (category) => category === "Rings" || category === "Amulets";
  function catalystWeights(data2, level, tag, times) {
    const tagged = (m) => m.tags.includes(tag);
    const more = times - 1;
    const taggedOf = /* @__PURE__ */ new Map();
    return {
      extraOf: (t, floor) => {
        let succ = 0;
        let any = 0;
        for (const m of t.mods) if (tagged(m.mod)) {
          succ += modTierWeight(m.mod, floor, level, m.minIndex);
          any += modTierWeight(m.mod, floor, level);
        }
        return { succ: more * succ, any: more * any };
      },
      extraOfSiblings: (siblings, floor) => more * (siblings ?? []).reduce((w, m) => m.source === "normal" && tagged(m) ? w + modTierWeight(m, floor, level) : w, 0),
      extraOfPool: (ids, floor, occ) => {
        let own = taggedOf.get(ids);
        if (own === void 0) taggedOf.set(ids, own = ids.filter((id) => tagged(resolveMod(data2, id))));
        return more * poolTotalWeight(data2, own, floor, level, occ);
      }
    };
  }
  function usefulTags(offered, list, slotMasks, present, blocked, room) {
    if (offered.length === 0) return [];
    let wanted = 0;
    for (const slot of slotMasks) if ((slot & present) === 0) wanted |= slot;
    wanted &= ~blocked;
    return offered.filter((tag) => list.some((t, i) => has(wanted, i) && room[t.type] && t.mods.some((m) => m.mod.source === "normal" && m.mod.tags.includes(tag))));
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/removerPick.ts
  var isAbyssalMark = (m) => m.family === "EssenceAbyss";
  function removerSides(data2, start, craftedWanted) {
    const heldOff = (side) => ["prefix", "suffix"].some((sd) => (sd === "prefix" ? start.prefixes : start.suffixes).some((p) => p.throwaway !== true && isEssenceMod(resolveMod(data2, p.modId)) && (sd !== side || p.fractured === true)));
    return { prefix: !craftedWanted && !heldOff("prefix"), suffix: !craftedWanted && !heldOff("suffix") };
  }
  function cheapestRemover(data2, prices, policy2, ids, level) {
    let best;
    const pool = { prefixes: ids, suffixes: ids };
    for (const id of ids) {
      const m = data2.mods.get(id);
      if (!m || m.source !== "perfect_essence" || isAbyssalMark(m) || m.fractures || (m.tiers[0]?.ilvl ?? Infinity) > level) continue;
      if (essenceRivals(data2, pool, m).length > 0) continue;
      const step = { currency: "perfect-essence", add: id };
      if (!stepAvailable(prices, policy2, step)) continue;
      const cost = stepCost(prices, step);
      if (!best || cost < best.cost) best = { id, cost };
    }
    return best?.id;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/essenceFillers.ts
  function essenceFillers(o) {
    const wanted = new Set(o.targets.flatMap((m) => [...familiesOf(m)]));
    const pick = (side) => {
      if ((side === "prefix" ? o.spare.prefixes : o.spare.suffixes) <= 0) return void 0;
      let best;
      for (const id of side === "prefix" ? o.pool.prefixes : o.pool.suffixes) {
        const m = o.data.mods.get(id);
        if (!m || m.source !== "essence" || familiesOf(m).some((f) => wanted.has(f))) continue;
        if (essenceRivals(o.data, o.pool, m).length > 0) continue;
        const tierIndex = cheapestEssenceLevel(o.prices, m, 0, o.level, o.policy);
        const tier = m.tiers[tierIndex];
        if (tier === void 0 || tier.ilvl > o.level) continue;
        const level = essenceLevelOf(tier.name);
        const step = { currency: "essence", add: id, essenceLevel: level };
        if (!stepAvailable(o.prices, o.policy, step)) continue;
        const cost = stepCost(o.prices, step);
        if (!best || cost < best.cost) best = { filler: { target: id, tierIndex, level }, cost };
      }
      return best?.filler;
    };
    const prefix = pick("prefix");
    const suffix = pick("suffix");
    if (!prefix && !suffix) return void 0;
    return { ...prefix ? { prefix } : {}, ...suffix ? { suffix } : {}, spare: o.spare, anywhere: o.anywhere, isGoal: o.isGoal };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovAlchemy.ts
  function alchemyOutcomes(encode, draw) {
    let dist = /* @__PURE__ */ new Map([[encode(0, 0, 0, 0, FLAG_NONE, "rare"), 1]]);
    for (let k = 0; k < ALCHEMY_MOD_COUNT; k++) {
      const next = /* @__PURE__ */ new Map();
      for (const [key, p] of dist) {
        const adds = draw(decodeState(key));
        if (adds.size === 0) {
          addTo(next, key, p);
          continue;
        }
        for (const [to, q] of adds) addTo(next, to, p * q);
      }
      dist = next;
    }
    return dist;
  }

  // ../dboire9/poe2_htc/packages/engine/src/bone.ts
  var BONE_CARVED_CHANCE = 0.08;
  function bonePools(data2, pools, level, floor, occupied, open) {
    const out = {};
    for (const side of ["prefix", "suffix"]) {
      if (!open[side]) continue;
      const at = side === "prefix" ? "prefixes" : "suffixes";
      const free = (ids) => ids.flatMap((id) => {
        const mod = data2.mods.get(id);
        return mod === void 0 || excluded(mod, occupied) ? [] : [mod];
      });
      const ordinary = free(pools.normal[at]).map((mod) => ({ mod, weight: modTierWeight(mod, floor, level) })).filter((m) => m.weight > 0);
      const carved = free(pools.desecrated[at]).filter((mod) => (mod.tiers[0]?.ilvl ?? Infinity) <= level);
      if (ordinary.length + carved.length > 0) out[side] = { ordinary, carved };
    }
    return out;
  }
  function carvedCounts(available) {
    const c = BONE_CARVED_CHANCE;
    if (available === 0) return [1, 0, 0, 0];
    if (available === 1) return [0, 1, 0, 0];
    const none = (1 - c) ** 2;
    return available === 2 ? [0, none, 1 - none, 0] : [0, none, 2 * c * (1 - c), c * c];
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovBone.ts
  var sameHands = (a, b) => a === b || a !== void 0 && b !== void 0 && a.p.length === b.p.length && a.sides.length === b.sides.length && a.p.every((x, i) => x === b.p[i]) && a.cards.every((x, i) => x === b.cards[i]) && a.sides.every((s, i) => s.side === b.sides[i].side && s.to === b.sides[i].to && s.chance === b.sides[i].chance);
  function createBone({ data: data2, pools, level, list, blocks, junkHolds }) {
    const JUNK = 2 * list.length;
    const B = JUNK + 1;
    const LOOSE = [[JUNK, 1]];
    const landing = (id, floor) => {
      for (let i = 0; i < list.length; i++) {
        const m = list[i].mods.find((c) => c.mod.id === id);
        if (m === void 0) continue;
        if (m.mod.source === "desecrated") return [[2 * i, 1]];
        const hit = modTierWeight(m.mod, floor, level, m.minIndex) / modTierWeight(m.mod, floor, level);
        return hit >= 1 ? [[2 * i, 1]] : hit <= 0 ? [[2 * i + 1, 1]] : [[2 * i, hit], [2 * i + 1, 1 - hit]];
      }
      const blocked = blocks.get(id);
      return blocked === void 0 ? LOOSE : [[2 * blocked + 1, 1]];
    };
    const carvedSets = (named, loose, k) => {
      const choose2 = (n, r) => {
        let c = 1;
        for (let x = 0; x < r; x++) c *= (n - x) / (x + 1);
        return n < r ? 0 : c;
      };
      const all = choose2(named.length + loose, k);
      const out = [];
      const pick = (from, got) => {
        const rest = k - got.length;
        const ways = choose2(loose, rest);
        if (ways > 0) out.push([[...got, ...Array.from({ length: rest }, () => LOOSE)], ways / all]);
        if (rest > 0) for (let x = from; x < named.length; x++) pick(x + 1, [...got, named[x]]);
      };
      pick(0, []);
      return out;
    };
    const drawOrdinary = (named, loose, k, at) => {
      const N = named.length + 1;
      const usedNamed = new Uint8Array(named.length);
      const usedLoose = new Uint8Array(loose.length);
      const go = (left, code, p, total, looseLeft) => {
        if (left === 0) {
          at(code, p);
          return;
        }
        for (let x = 0; x < named.length; x++) {
          if (usedNamed[x] === 1) continue;
          const { w } = named[x];
          usedNamed[x] = 1;
          go(left - 1, code * N + x, p * w / total, total - w, looseLeft);
          usedNamed[x] = 0;
        }
        if (left === 1) {
          if (looseLeft > 0) at(code * N + named.length, p * looseLeft / total);
          return;
        }
        for (let x = 0; x < loose.length; x++) {
          if (usedLoose[x] === 1) continue;
          const w = loose[x];
          usedLoose[x] = 1;
          go(left - 1, code * N + named.length, p * w / total, total - w, looseLeft - w);
          usedLoose[x] = 0;
        }
      };
      const looseAll = loose.reduce((s, w) => s + w, 0);
      go(k, 0, 1, named.reduce((s, m) => s + m.w, 0) + looseAll, looseAll);
    };
    let dealtSoFar = 0;
    const deal = (pool, side, floor, held, looped) => {
      const ordinary = pool.ordinary.map(({ mod, weight }) => ({ w: weight, to: landing(mod.id, floor), families: familiesOf(mod) }));
      const carved = pool.carved.map((mod) => ({ to: landing(mod.id, floor), families: familiesOf(mod) }));
      const found = new Float64Array(B * B * B);
      const add = (offers, p2, a = -1, b = -1, c = -1) => {
        const [next, ...rest] = offers;
        if (next !== void 0) {
          for (const [card, share] of next) add(rest, p2 * share, card, a, b);
          return;
        }
        if (a < 0) return;
        const [x, y, z] = [a, b < 0 ? a : b, c < 0 ? a : c].sort((m, n) => m - n);
        found[(x * B + y) * B + z] += p2;
      };
      const holdings = held === 0 || junkHolds === void 0 ? [{ families: /* @__PURE__ */ new Set(), share: 1 }] : junkHolds(side, floor, held, looped);
      for (const { families, share } of holdings) {
        const free = (from) => from.filter((m) => !m.families.some((f) => families.has(f)));
        const [plain, desecrated] = [free(ordinary), free(carved)];
        const named = plain.filter((m) => m.to !== LOOSE);
        const loose = plain.filter((m) => m.to === LOOSE).map((m) => m.w);
        const namedCarved = desecrated.filter((m) => m.to !== LOOSE).map((m) => m.to);
        const N = named.length + 1;
        carvedCounts(desecrated.length).forEach((chance, k) => {
          if (chance === 0) return;
          const draws = Math.min(3 - k, plain.length);
          const falls = new Float64Array(N ** draws);
          drawOrdinary(named, loose, draws, (code, p2) => {
            falls[code] += p2;
          });
          const sets = carvedSets(namedCarved, desecrated.length - namedCarved.length, k);
          falls.forEach((p2, code) => {
            if (p2 === 0) return;
            const rest = [];
            for (let d = 0, x = code; d < draws; d++, x = Math.floor(x / N)) rest.push(named[x % N]?.to ?? LOOSE);
            for (const [offers, q] of sets) add([...offers, ...rest], share * chance * p2 * q);
          });
        });
      }
      const cards = [];
      const p = [];
      found.forEach((q, key) => {
        if (q === 0) return;
        cards.push([Math.floor(key / (B * B)), Math.floor(key / B) % B, key % B]);
        p.push(q);
      });
      return { id: ++dealtSoFar, cards, p };
    };
    const reaches = (side) => {
      const at = side === "prefix" ? "prefixes" : "suffixes";
      const own = new Set([...pools.normal[at], ...pools.desecrated[at]].flatMap((id) => {
        const m = data2.mods.get(id);
        return m === void 0 ? [] : familiesOf(m);
      }));
      return list.reduce((mask, _, i) => [...occupiedFamilies(1 << i, 0, list)].some((f) => own.has(f)) ? mask | 1 << i : mask, 0);
    };
    const reach = { prefix: reaches("prefix"), suffix: reaches("suffix") };
    const dealt = /* @__PURE__ */ new Map();
    const sideHands = (side, { taken, junk, looped, floor }) => {
      const held = junkHolds === void 0 ? 0 : junk[side];
      const id = `${side}|${floor}|${taken & reach[side]}|${held}|${held > 0 && looped}`;
      let hands = dealt.get(id);
      if (hands === void 0) {
        const pool = bonePools(data2, pools, level, floor, occupiedFamilies(taken, 0, list), { prefix: side === "prefix", suffix: side === "suffix" })[side];
        const found = pool === void 0 ? null : deal(pool, side, floor, held, looped);
        dealt.set(id, hands = found !== null && found.p.length > 0 ? found : null);
      }
      return hands;
    };
    const known = /* @__PURE__ */ new Map();
    return (roll, keyOf) => {
      const sides = ["prefix", "suffix"].flatMap((side) => {
        const hands = roll.open[side] ? sideHands(side, roll) : null;
        return hands === null ? [] : [{ side, hands }];
      });
      if (sides.length === 0) return void 0;
      const places = /* @__PURE__ */ new Map();
      const at = [];
      for (const { side, hands } of sides) {
        const seen = /* @__PURE__ */ new Set();
        for (const hand of hands.cards) {
          for (const card of hand) {
            if (seen.has(card)) continue;
            seen.add(card);
            const key = keyOf(card, side);
            let place = places.get(key);
            if (place === void 0) places.set(key, place = places.size);
            at.push(card, place);
          }
        }
      }
      const id = `${sides.map((s) => s.hands.id).join()}|${at.join()}`;
      let shape = known.get(id);
      if (shape === void 0) known.set(id, shape = shapeOf(sides, at, places.size));
      const dist = /* @__PURE__ */ new Map();
      for (const [key, place] of places) dist.set(key, shape.odds[place]);
      return { dist, hands: shape.hands };
    };
  }
  function shapeOf(sides, at, size) {
    const count = sides.reduce((n, s) => n + s.hands.p.length, 0);
    const cards = new Uint8Array(3 * count);
    const p = new Float64Array(count);
    const odds = new Float64Array(size);
    const chance = 1 / sides.length;
    const spans = [];
    let h = 0;
    let read = 0;
    for (const { side, hands } of sides) {
      const from = h;
      const place = /* @__PURE__ */ new Map();
      const own = new Set(hands.cards.flat()).size;
      for (let k = 0; k < own; k++, read += 2) place.set(at[read], at[read + 1]);
      hands.cards.forEach((hand, j) => {
        p[h] = hands.p[j] * chance;
        hand.forEach((card, k) => {
          const to = place.get(card);
          cards[3 * h + k] = to;
          odds[to] += p[h] / 3;
        });
        h++;
      });
      spans.push({ side, from, to: h, chance });
    }
    return { hands: { cards, p, sides: spans }, odds };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovJunk.ts
  function createJunk(data2, pools, level, positionFamilies) {
    const junkPools = /* @__PURE__ */ new Map();
    const familiesOn = (sd, floor, carved) => {
      const key = `${sd}:${floor}:${carved}`;
      const cached = junkPools.get(key);
      if (cached !== void 0) return cached;
      const byFamily = /* @__PURE__ */ new Map();
      const read = (ids, ordinary) => {
        for (const id of ids) {
          const mod = data2.mods.get(id);
          if (!mod) continue;
          const fams = [...familiesOf(mod)];
          if (fams.some((f) => positionFamilies.has(f))) continue;
          const w = modTierWeight(mod, floor, level);
          if (w <= 0) continue;
          const landed = carved && ordinary ? modTierWeight(mod, 0, level) : w;
          const k = fams.sort().join("|");
          const fam = byFamily.get(k) ?? { families: fams, rolls: 0, drawn: 0 };
          if (ordinary) fam.rolls += w;
          fam.drawn += ordinary ? landed : 1;
          byFamily.set(k, fam);
        }
      };
      read(sd === "prefix" ? pools.normal.prefixes : pools.normal.suffixes, true);
      if (carved) {
        const ids = (sd === "prefix" ? pools.desecrated.prefixes : pools.desecrated.suffixes).filter((id) => {
          const m = data2.mods.get(id);
          return m !== void 0 && carvedInReach(m, level);
        });
        const desecrated = carvedCounts(ids.length).reduce((n, p, k) => n + p * k, 0);
        const ordinary = [...byFamily.values()].reduce((s, f) => s + f.drawn, 0);
        if (ordinary > 0) for (const f of byFamily.values()) f.drawn *= (3 - desecrated) / ordinary;
        const before = new Map([...byFamily].map(([k, f]) => [k, f.drawn]));
        read(ids, false);
        const added = [...byFamily].reduce((s, [k, f]) => s + f.drawn - (before.get(k) ?? 0), 0);
        if (added > 0) for (const [k, f] of byFamily) f.drawn = (before.get(k) ?? 0) + (f.drawn - (before.get(k) ?? 0)) * desecrated / added;
      }
      const families = [...byFamily.values()];
      junkPools.set(key, families);
      return families;
    };
    const takenOut = /* @__PURE__ */ new Map();
    const takesOut = (roll) => {
      const { side, floor, held, carved, grand } = roll;
      const looped = roll.looped && !carved;
      const refill = looped && roll.refill;
      const key = `${side}:${floor}:${held}:${carved}:${grand}:${looped}:${refill}`;
      const cached = takenOut.get(key);
      if (cached !== void 0) return cached;
      const ordinary = familiesOn(side, floor, false);
      const first = carved ? familiesOn(side, floor, true) : ordinary;
      let odds = 0;
      let seen = 0;
      const used = [];
      const loopShare = () => {
        let share = 1;
        for (const i of used) share *= ordinary[i].drawn;
        if (used.length !== 1) return share;
        let others = 0;
        for (let i = 0; i < ordinary.length; i++) if (i !== used[0]) others += ordinary[i].drawn;
        return share * others;
      };
      const draw = (left, p, rest) => {
        if (rest <= 0) return;
        const pool = used.length === 0 ? first : ordinary;
        let sum = 0;
        if (left > 0) {
          for (let i = 0; i < pool.length; i++) if (!used.includes(i)) sum += pool[i].drawn;
        }
        if (left === 0 || sum <= 0) {
          const share = refill ? used.reduce((s, i) => s * ordinary[i].drawn, rest) : looped ? loopShare() : p;
          odds += share / rest;
          seen += share;
          return;
        }
        for (let i = 0; i < pool.length; i++) {
          if (used.includes(i)) continue;
          used.push(i);
          draw(left - 1, p * pool[i].drawn / sum, rest - pool[i].rolls);
          used.pop();
        }
      };
      draw(held, 1, grand);
      const out = odds > 0 ? grand - seen / odds : grand;
      takenOut.set(key, out);
      return out;
    };
    const holds = (side, floor, held, looped) => {
      const families = familiesOn(side, floor, false);
      const n = Math.min(held, families.length);
      const all = families.reduce((s, f) => s + f.drawn, 0);
      const found = [];
      const pick = (from, on) => {
        if (on.length < n) {
          for (let i = from; i < families.length; i++) pick(i + 1, [...on, families[i]]);
          return;
        }
        const drawn = (rest, left) => rest.length === 0 ? 1 : rest.reduce((s, f) => s + f.drawn / left * drawn(rest.filter((g2) => g2 !== f), left - f.drawn), 0);
        const share = !looped ? drawn(on, all) : on.reduce((s, f) => s * f.drawn, on.length === 1 ? all - on[0].drawn : 1);
        found.push({ families: new Set(on.flatMap((f) => f.families)), share });
      };
      pick(0, []);
      const sum = found.reduce((s, h) => s + h.share, 0);
      return found.map((h) => ({ families: h.families, share: sum > 0 ? h.share / sum : 1 / found.length }));
    };
    return { takesOut, holds };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovRoll.ts
  var NO_EXTRA = { succ: 0, any: 0 };
  function createRolls({ data: data2, pools, level, list, sameSide, junkTakesOut, catalysts }) {
    const n = list.length;
    const boosts = new Map((catalysts?.tags ?? []).map((tag) => [tag, catalystWeights(data2, level, tag, catalysts.times)]));
    const rollable = (t) => representative(t).source === "normal";
    const workOut = ({ taken, junk, carved, looped, refill, floor, open, catalyst }) => {
      const boost = catalyst === void 0 ? void 0 : boosts.get(catalyst);
      const occ = occupiedFamilies(taken, 0, list);
      const draws = [];
      const positionWeight = { prefix: 0, suffix: 0 };
      const positionExtra = { prefix: 0, suffix: 0 };
      for (let i = 0; i < n; i++) {
        if (has(taken, i)) continue;
        const t = list[i];
        if (excluded(representative(t), occ)) continue;
        const can = rollable(t);
        const any = can ? anyWeightOf(t, floor, level) : 0;
        let sib = 0;
        for (const m of sameSide[i] ?? []) if (m.source === "normal") sib += modTierWeight(m, floor, level);
        const more = boost && can ? boost.extraOf(t, floor) : NO_EXTRA;
        const sibExtra = boost?.extraOfSiblings(sameSide[i], floor) ?? 0;
        positionWeight[t.type] += any + sib;
        positionExtra[t.type] += more.any + sibExtra;
        draws.push({ i, type: t.type, succ: (can ? succWeightOf(t, floor, level) : 0) + more.succ, any: any + more.any, sib: sib + sibExtra });
      }
      const ids = { prefix: pools.normal.prefixes, suffix: pools.normal.suffixes };
      const whole = (sd) => open[sd] ? poolTotalWeight(data2, ids[sd], floor, level, occ) : 0;
      const withoutJunk = (sd, total2, other) => {
        if (!junkTakesOut || junk[sd] === 0 || total2 === 0) return total2;
        const loose = Math.max(0, total2 - positionWeight[sd]);
        return total2 - Math.min(loose, junkTakesOut({ side: sd, floor, held: junk[sd], carved: carved === sd, grand: total2 + other, looped, refill }));
      };
      const wholeSuffix = whole("suffix");
      const wholePrefix = whole("prefix");
      const plainPrefix = withoutJunk("prefix", wholePrefix, wholeSuffix);
      const plainSuffix = withoutJunk("suffix", wholeSuffix, plainPrefix);
      const lifted = (sd, total2, full) => {
        if (!boost || full === 0) return total2;
        const loose = full - positionWeight[sd];
        const left = loose > 0 ? (total2 - positionWeight[sd]) / loose : 1;
        const extra = boost.extraOfPool(ids[sd], floor, occ);
        return total2 + positionExtra[sd] + Math.max(0, extra - positionExtra[sd]) * left;
      };
      const total = { prefix: lifted("prefix", plainPrefix, wholePrefix), suffix: lifted("suffix", plainSuffix, wholeSuffix) };
      const grand = total.prefix + total.suffix;
      const out = [];
      if (grand <= 0) return out;
      const claimed = { prefix: 0, suffix: 0 };
      for (const { i, type, succ, any, sib } of draws) {
        if (!open[type]) continue;
        if (succ > 0) out.push({ as: "present", i, p: succ / grand });
        const below = any - succ + sib;
        if (below > 0) out.push({ as: "blocked", i, p: below / grand });
        claimed[type] += any + sib;
      }
      for (const sd of ["prefix", "suffix"]) {
        const loose = Math.max(0, total[sd] - claimed[sd]);
        if (loose > 0) out.push({ as: sd, i: -1, p: loose / grand });
      }
      return out;
    };
    const known = /* @__PURE__ */ new Map();
    return (roll) => {
      const { taken, junk, carved, looped, refill, floor, open, catalyst } = roll;
      const kind = `${floor}|${catalyst ?? ""}|${refill}`;
      let same = known.get(kind);
      if (same === void 0) known.set(kind, same = /* @__PURE__ */ new Map());
      const id = taken * 2048 + (junk.prefix << 8) + (junk.suffix << 5) + ((carved === void 0 ? 0 : carved === "prefix" ? 1 : 2) << 3) + (looped ? 4 : 0) + (open.prefix ? 2 : 0) + (open.suffix ? 1 : 0);
      let landings = same.get(id);
      if (landings === void 0) same.set(id, landings = workOut(roll));
      return landings;
    };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovActions.ts
  function createActionSpace(params) {
    const {
      data: data2,
      prices,
      level,
      pools,
      list,
      side,
      desecratable,
      policy: policy2,
      bossTargetable,
      restart,
      limits = { prefixes: perSideCap("rare"), suffixes: perSideCap("rare") }
    } = params;
    const n = list.length;
    const encodeState2 = params.encode ?? encodeState;
    const fixedJunk = params.fixedJunk ?? { prefix: 0, suffix: 0 };
    const sameSide = params.siblings?.sameSide ?? [];
    const blocks = params.siblings?.blocks ?? /* @__PURE__ */ new Map();
    const notExcluded = (key) => !policy2?.excluded.has(key);
    const strengths = ["base", "greater", "perfect"].filter((s) => s === "base" || prices.currency[strengthPriceKey(s)] !== void 0).filter((s) => notExcluded(strengthPriceKey(s)));
    const omenOk = (id) => prices.omens[id] !== void 0 && notExcluded(id);
    const sinistralExaltOk = omenOk("OmenofSinistralExaltation");
    const dextralExaltOk = omenOk("OmenofDextralExaltation");
    const lightOk = omenOk("OmenofLight");
    const necromancyOk = (sd) => omenOk(sd === "prefix" ? "OmenofSinistralNecromancy" : "OmenofDextralNecromancy");
    const echoesPrice = prices.omens[ECHOES_OMEN];
    const echoesOk = echoesPrice !== void 0 && notExcluded(ECHOES_OMEN);
    const bonesOffered = [
      {},
      ...prices.currency.desecrate_ancient !== void 0 && notExcluded("desecrate_ancient") ? [{ ancient: true }] : []
    ];
    const prefixOpenIn = (s, into = s.rarity) => prefUsed(s, side) < perSideCap(into, limits.prefixes);
    const suffixOpenIn = (s, into = s.rarity) => sufUsed(s, side) < perSideCap(into, limits.suffixes);
    const junkOnItem = createJunk(data2, pools, level, occupiedFamilies((1 << n) - 1, 0, list));
    const looped = (s) => restart === void 0 && s.rarity === "rare";
    const rolls = params.rolls ?? createRolls({
      data: data2,
      pools,
      level,
      list,
      sameSide,
      junkTakesOut: params.junkFamilies ? junkOnItem.takesOut : void 0,
      catalysts: params.catalysts
    });
    const tagsWorth = (s) => params.catalysts === void 0 ? [] : usefulTags(params.catalysts.tags, list, params.catalysts.slotMasks, s.present, s.blocked, { prefix: prefixOpenIn(s), suffix: suffixOpenIn(s) });
    const addOutcomes = (s, floor, constrainTo, into = s.rarity, catalyst, refill = false) => {
      const out = /* @__PURE__ */ new Map();
      if (landing.from !== s || landing.into !== into) {
        landing.from = s;
        landing.into = into;
        landing.keys.fill(void 0);
      }
      for (const { as, i, p } of landingsOf(s, floor, constrainTo, into, catalyst, refill)) {
        const at = as === "present" ? i : as === "blocked" ? n + i : as === "prefix" ? 2 * n : 2 * n + 1;
        addTo(out, landing.keys[at] ??= encodeState2(
          as === "present" ? s.present | bit(i) : s.present,
          as === "blocked" ? s.blocked | bit(i) : s.blocked,
          as === "prefix" ? s.jp + 1 : s.jp,
          as === "suffix" ? s.js + 1 : s.js,
          s.flagged,
          into
        ), p);
      }
      return out;
    };
    const landingsOf = (s, floor, constrainTo, into = s.rarity, catalyst, refill = false) => rolls({
      taken: s.present | s.blocked,
      junk: { prefix: s.jp + fixedJunk.prefix, suffix: s.js + fixedJunk.suffix },
      carved: s.flagged === FLAG_JUNK_PREFIX ? "prefix" : s.flagged === FLAG_JUNK_SUFFIX ? "suffix" : void 0,
      looped: looped(s),
      refill: refill && looped(s),
      floor,
      open: { prefix: constrainTo !== "suffix" && prefixOpenIn(s, into), suffix: constrainTo !== "prefix" && suffixOpenIn(s, into) },
      catalyst
    });
    const landing = { from: void 0, into: void 0, keys: new Array(2 * n + 2).fill(void 0) };
    const removeOutcomes = (s, constrainTo) => {
      const presentRem = [];
      const blockedRem = [];
      for (let i = 0; i < n; i++) {
        const t = list[i];
        if (constrainTo && t.type !== constrainTo) continue;
        if (has(s.present, i) && !t.fractured) presentRem.push(i);
        if (has(s.blocked, i)) blockedRem.push(i);
      }
      const jpRem = constrainTo === "suffix" ? 0 : s.jp;
      const jsRem = constrainTo === "prefix" ? 0 : s.js;
      const total = presentRem.length + blockedRem.length + jpRem + jsRem;
      const out = /* @__PURE__ */ new Map();
      if (total <= 0) return out;
      const flaggedIdx = flaggedTarget(s.flagged);
      const after = (i) => flaggedIdx === i ? FLAG_NONE : s.flagged;
      const pick = 1 / total;
      for (const i of presentRem) addTo(out, encodeState2(s.present & ~bit(i), s.blocked, s.jp, s.js, after(i), s.rarity), pick);
      for (const i of blockedRem) addTo(out, encodeState2(s.present, s.blocked & ~bit(i), s.jp, s.js, after(i), s.rarity), pick);
      const junk = (count, side2) => {
        if (count <= 0) return;
        const jp = side2 === "prefix" ? s.jp - 1 : s.jp;
        const js = side2 === "suffix" ? s.js - 1 : s.js;
        const share = count / total;
        if (s.flagged === flagJunkSide(side2)) {
          addTo(out, encodeState2(s.present, s.blocked, jp, js, FLAG_NONE, s.rarity), share / count);
          if (count > 1) addTo(out, encodeState2(s.present, s.blocked, jp, js, s.flagged, s.rarity), share * (count - 1) / count);
          return;
        }
        addTo(out, encodeState2(s.present, s.blocked, jp, js, s.flagged, s.rarity), share);
      };
      junk(jpRem, "prefix");
      junk(jsRem, "suffix");
      return out;
    };
    const lightOutcomes = (s) => {
      const out = /* @__PURE__ */ new Map();
      if (s.flagged === FLAG_NONE) return out;
      if (s.flagged === FLAG_JUNK_PREFIX) {
        addTo(out, encodeState2(s.present, s.blocked, s.jp - 1, s.js, FLAG_NONE, s.rarity), 1);
        return out;
      }
      if (s.flagged === FLAG_JUNK_SUFFIX) {
        addTo(out, encodeState2(s.present, s.blocked, s.jp, s.js - 1, FLAG_NONE, s.rarity), 1);
        return out;
      }
      const i = flaggedTarget(s.flagged);
      if (i < 0 || i >= n) return out;
      if (list[i].fractured) return out;
      if (has(s.present, i)) addTo(out, encodeState2(s.present & ~bit(i), s.blocked, s.jp, s.js, FLAG_NONE, s.rarity), 1);
      else if (has(s.blocked, i)) addTo(out, encodeState2(s.present, s.blocked & ~bit(i), s.jp, s.js, FLAG_NONE, s.rarity), 1);
      return out;
    };
    const chaosOutcomes = (s) => {
      const removals = removeOutcomes(s);
      const out = /* @__PURE__ */ new Map();
      for (const [midKey, pRem] of removals) {
        const mid = decodeState(midKey);
        const adds = addOutcomes(mid, 0, void 0, mid.rarity, void 0, true);
        if (adds.size === 0) {
          addTo(out, midKey, pRem);
          continue;
        }
        for (const [toKey, pAdd] of adds) addTo(out, toKey, pRem * pAdd);
      }
      return out;
    };
    const bossPool = {
      blackblooded: { prefix: [], suffix: [] },
      liege: { prefix: [], suffix: [] },
      sovereign: { prefix: [], suffix: [] }
    };
    if (desecratable) {
      for (const sd of ["prefix", "suffix"]) {
        for (const id of sd === "prefix" ? pools.desecrated.prefixes : pools.desecrated.suffixes) {
          const mod = data2.mods.get(id);
          if (!mod || !carvedInReach(mod, level)) continue;
          const boss = desecrationOmenForMod(mod);
          if (boss) bossPool[boss][sd].push(id);
        }
      }
    }
    const bossesWanted = /* @__PURE__ */ new Set();
    for (const t of list) {
      for (const m of t.mods) {
        const boss = m.mod.source === "desecrated" ? desecrationOmenForMod(m.mod) : void 0;
        if (boss) bossesWanted.add(boss);
      }
    }
    const desecrateDraw = (s, boss, constrainTo) => {
      const out = /* @__PURE__ */ new Map();
      if (!desecratable || hasDesecrated(s)) return out;
      const occ = occupiedFamilies(s.present, s.blocked, list);
      const sides = (constrainTo ? [constrainTo] : ["prefix", "suffix"]).filter(
        (sd) => sd === "prefix" ? prefixOpenIn(s) : suffixOpenIn(s)
      );
      const candidates = [];
      for (const sd of sides) {
        for (const id of bossPool[boss][sd]) {
          const mod = data2.mods.get(id);
          if (excluded(mod, occ)) continue;
          candidates.push({ id, sd });
        }
      }
      if (candidates.length === 0) return out;
      const p = 1 / candidates.length;
      for (const { id, sd } of candidates) {
        const i = list.findIndex((t) => t.mods.some((m) => m.mod.id === id));
        const blocked = blocks.get(id);
        if (i >= 0) {
          addTo(out, encodeState2(s.present | bit(i), s.blocked, s.jp, s.js, flagTarget(i), s.rarity), p);
        } else if (blocked !== void 0) {
          addTo(out, encodeState2(s.present, s.blocked | bit(blocked), s.jp, s.js, flagTarget(blocked), s.rarity), p);
        } else if (sd === "prefix") {
          addTo(out, encodeState2(s.present, s.blocked, s.jp + 1, s.js, FLAG_JUNK_PREFIX, s.rarity), p);
        } else {
          addTo(out, encodeState2(s.present, s.blocked, s.jp, s.js + 1, FLAG_JUNK_SUFFIX, s.rarity), p);
        }
      }
      return out;
    };
    const dealBone = createBone({
      data: data2,
      pools,
      level,
      list,
      blocks,
      junkHolds: params.junkFamilies ? junkOnItem.holds : void 0
    });
    const desecrateAnyDraw = (s, constrainTo, floor = 0) => {
      if (!desecratable || hasDesecrated(s)) return void 0;
      return dealBone({
        taken: s.present | s.blocked,
        looped: looped(s),
        floor,
        junk: { prefix: s.jp + fixedJunk.prefix, suffix: s.js + fixedJunk.suffix },
        open: { prefix: constrainTo !== "suffix" && prefixOpenIn(s), suffix: constrainTo !== "prefix" && suffixOpenIn(s) }
      }, (card, sd) => {
        const i = card >> 1;
        return i >= n ? encodeState2(s.present, s.blocked, sd === "prefix" ? s.jp + 1 : s.jp, sd === "suffix" ? s.js + 1 : s.js, flagJunkSide(sd), s.rarity) : card % 2 === 0 ? encodeState2(s.present | bit(i), s.blocked, s.jp, s.js, flagTarget(i), s.rarity) : encodeState2(s.present, s.blocked | bit(i), s.jp, s.js, flagTarget(i), s.rarity);
      });
    };
    const replacing = (s, constrainTo, draw) => {
      if (!desecratable || hasDesecrated(s)) return void 0;
      const full = constrainTo === "prefix" ? !prefixOpenIn(s) : constrainTo === "suffix" ? !suffixOpenIn(s) : !prefixOpenIn(s) && !suffixOpenIn(s);
      if (!full) return draw(s);
      if (params.fullSideRules === false) return void 0;
      const removals = removeOutcomes(s, constrainTo);
      if (removals.size !== 1) return void 0;
      const [midKey] = [...removals.keys()];
      return draw(decodeState(midKey));
    };
    const desecrateOutcomes = (s, boss, constrainTo) => replacing(s, constrainTo, (mid) => desecrateDraw(mid, boss, constrainTo));
    const desecrateAnyOutcomes = (s, constrainTo, floor = 0) => replacing(s, constrainTo, (mid) => desecrateAnyDraw(mid, constrainTo, floor));
    const removerSide = (() => {
      const r = params.remover;
      if (!r || params.fullSideRules === false) return void 0;
      const lockedOn = (sd2) => (sd2 === "prefix" ? r.baseLimits.prefixes - limits.prefixes : r.baseLimits.suffixes - limits.suffixes) + list.filter((t) => t.fractured && t.type === sd2).length;
      const lp = lockedOn("prefix");
      const ls = lockedOn("suffix");
      const sd = lp > ls ? "prefix" : ls > lp ? "suffix" : void 0;
      return sd !== void 0 && r.mods[sd] !== void 0 ? sd : void 0;
    })();
    const removerOutcomes = (s, sd) => {
      const out = /* @__PURE__ */ new Map();
      if (s.rarity !== "rare" || !hasDesecrated(s)) return out;
      if (sd === "prefix" ? prefixOpenIn(s) : suffixOpenIn(s)) return out;
      const removals = removeOutcomes(s, sd);
      if (removals.size !== 1) return out;
      const mid = decodeState([...removals.keys()][0]);
      if (hasDesecrated(mid)) return out;
      addTo(out, encodeState2(
        mid.present,
        mid.blocked,
        mid.jp + (sd === "prefix" ? 1 : 0),
        mid.js + (sd === "suffix" ? 1 : 0),
        FLAG_NONE,
        s.rarity
      ), 1);
      return out;
    };
    const craftedPositions = list.reduce((m, t, i) => isEssenceMod(representative(t)) ? m | bit(i) : m, 0);
    const rivalsAt = (i) => {
      const ids = new Set(essenceRivals(data2, pools.essence, representative(list[i])).map((m) => m.id));
      return ids.size === 0 ? [] : list.flatMap((t, j) => ids.has(representative(t).id) ? [j] : []);
    };
    const perfectEssenceOutcomes = (s, i, constrainTo) => {
      const out = /* @__PURE__ */ new Map();
      const t = list[i];
      if (has(s.present, i) || has(s.blocked, i)) return out;
      if (excluded(representative(t), occupiedFamilies(s.present, s.blocked, list))) return out;
      const sideOpen = t.type === "prefix" ? prefixOpenIn(s) : suffixOpenIn(s);
      if (!sideOpen && constrainTo !== void 0 && constrainTo !== t.type) return out;
      if (!sideOpen && constrainTo === void 0 && params.fullSideRules === false) return out;
      const removals = removeOutcomes(s, sideOpen ? constrainTo : t.type);
      if (removals.size === 0) {
        const empty = s.present === 0 && s.blocked === 0 && s.jp === 0 && s.js === 0 && s.flagged === FLAG_NONE;
        const gives = empty ? [i, ...rivalsAt(i)] : [];
        for (const j of gives) addTo(out, encodeState2(bit(j), 0, 0, 0, FLAG_NONE, s.rarity), 1 / gives.length);
        return out;
      }
      const mids = [...removals].map(([k, p]) => ({ mid: decodeState(k), p }));
      if (mids.some(({ mid }) => popcount(mid.present & craftedPositions) >= (limits.crafted ?? 1))) return /* @__PURE__ */ new Map();
      for (const { mid, p } of mids) {
        const occ = occupiedFamilies(mid.present, mid.blocked, list);
        const gives = [i, ...rivalsAt(i).filter((j) => !has(mid.present, j) && !excluded(representative(list[j]), occ))];
        for (const j of gives) {
          addTo(out, encodeState2(mid.present | bit(j), mid.blocked, mid.jp, mid.js, mid.flagged, s.rarity), p / gives.length);
        }
      }
      return out;
    };
    const pickOdds = (rivals, junk, occ) => {
      const even = 1 / (1 + rivals.length);
      if (rivals.length === 0 || junk === 0) return { own: even, each: rivals.map(() => even) };
      const ids = pools.normal[rivals[0].type === "prefix" ? "prefixes" : "suffixes"];
      const mine = occupiedFamilies((1 << n) - 1, 0, list);
      const could = ids.filter((id) => {
        const m = resolveMod(data2, id);
        return !excluded(m, occ) && !excluded(m, mine);
      });
      const all = poolTotalWeight(data2, could, 0, level);
      const share = rivals.map((r) => {
        const fams = new Set(familiesOf(r));
        return all === 0 ? 0 : poolTotalWeight(data2, could.filter((id) => excluded(resolveMod(data2, id), fams)), 0, level) / all;
      });
      const gone = share.reduce((a, b) => a + b, 0);
      const oneLess = 1 / rivals.length;
      return { own: (1 - gone) * even + gone * oneLess, each: share.map((x) => (1 - gone) * even + (gone - x) * oneLess) };
    };
    const essencePositions = list.reduce((m, t, i) => representative(t).source === "essence" ? m | bit(i) : m, 0);
    const essenceOutcomes = (s, i, tierIndex) => {
      const out = /* @__PURE__ */ new Map();
      if (s.rarity !== "magic") return out;
      const t = list[i];
      if (has(s.present, i) || has(s.blocked, i)) return out;
      if (essencePositions & s.present) return out;
      const mod = representative(t);
      const occ = occupiedFamilies(s.present, s.blocked, list);
      if (excluded(mod, occ)) return out;
      const open = t.type === "prefix" ? prefixOpenIn(s, "rare") : suffixOpenIn(s, "rare");
      if (!open) return out;
      const tier = mod.tiers[tierIndex];
      if (tier === void 0 || tier.ilvl > level) return out;
      const rivals = essenceRivals(data2, pools.essence, mod).filter((r) => !excluded(r, occ));
      const { own, each } = pickOdds(rivals, mod.type === "prefix" ? s.jp : s.js, occ);
      addTo(out, encodeState2(s.present | bit(i), s.blocked, s.jp, s.js, s.flagged, "rare"), own);
      for (const [k, r] of rivals.entries()) {
        const p = each[k];
        const j = list.findIndex((x) => representative(x).id === r.id);
        if (j < 0) {
          const pre = r.type === "prefix" ? 1 : 0;
          addTo(out, encodeState2(s.present, s.blocked, s.jp + pre, s.js + 1 - pre, s.flagged, "rare"), p);
        } else if (list[j].mods[0].minIndex > tierIndex) return /* @__PURE__ */ new Map();
        else addTo(out, encodeState2(s.present | bit(j), s.blocked, s.jp, s.js, s.flagged, "rare"), p);
      }
      return out;
    };
    const essenceTargets = list.map((t, i) => {
      const mod = representative(t);
      if (mod.source !== "essence") return void 0;
      const tierIndex = cheapestEssenceLevel(prices, mod, t.mods[0].minIndex, level, policy2);
      return { i, tierIndex, level: essenceLevelOf(mod.tiers[tierIndex]?.name), target: mod.id };
    }).filter((e) => e !== void 0);
    const fillers = params.fillers;
    const fillerOutcomes = (s, sd) => {
      const out = /* @__PURE__ */ new Map();
      const f = fillers;
      if (s.rarity !== "magic" || (craftedPositions & s.present) !== 0) return out;
      if ((sd === "prefix" ? s.jp : s.js) > 0) return out;
      if (!(sd === "prefix" ? prefixOpenIn(s, "rare") : suffixOpenIn(s, "rare"))) return out;
      const to = { ...s, jp: s.jp + (sd === "prefix" ? 1 : 0), js: s.js + (sd === "suffix" ? 1 : 0), rarity: "rare" };
      if (!f.anywhere && !f.isGoal(to)) return out;
      addTo(out, encodeState2(to.present, to.blocked, to.jp, to.js, to.flagged, "rare"), 1);
      return out;
    };
    const perfectTargets = list.map((t, i) => !t.obstacle && representative(t).source === "perfect_essence" ? i : -1).filter((i) => i >= 0);
    const crystallisationOk = (sd) => omenOk(sd === "prefix" ? "OmenofSinistralCrystallisation" : "OmenofDextralCrystallisation");
    const sameMove = (a, b) => {
      if (a.action.currency === "restart" !== (b.action.currency === "restart") || (a.offer ?? 1) !== (b.offer ?? 1) || a.reroll === void 0 !== (b.reroll === void 0) || a.dist.size !== b.dist.size) return false;
      for (const [k, p] of a.dist) if (b.dist.get(k) !== p) return false;
      return sameHands(a.hands, b.hands);
    };
    const pusher = (acts) => {
      const seen = /* @__PURE__ */ new Map();
      return (action, dist, offer, reroll, hands) => {
        if (dist.size === 0) return;
        if (!allowsAction(policy2, action)) return;
        if (action.currency !== "restart" && !stepIsPriced(prices, pricedStepOf(action))) return;
        const cost = actionCostOf(prices, action);
        const def = {
          action,
          cost,
          dist,
          ...offer === void 0 ? {} : { offer },
          ...reroll ? { reroll } : {},
          ...hands ? { hands } : {}
        };
        let likeliest = 0;
        for (const p of dist.values()) if (p > likeliest) likeliest = p;
        const near = seen.get(likeliest);
        const at = near?.find((k) => sameMove(acts[k], def));
        if (at !== void 0) {
          const kept = acts[at];
          if (cost < kept.cost) acts[at] = { ...def, aliases: [...kept.aliases ?? [], kept.action] };
          else if (kept.aliases) kept.aliases.push(action);
          else acts[at] = { ...kept, aliases: [action] };
          return;
        }
        if (near) near.push(acts.length);
        else seen.set(likeliest, [acts.length]);
        acts.push(def);
      };
    };
    let alchemised;
    const strengthsFor = (c) => ["base", "greater", "perfect"].filter((st) => st === "base" || prices.currency[addPriceKey(c, st)] !== void 0).filter((st) => notExcluded(addPriceKey(c, st)));
    const actionsOf = (s) => {
      const acts = [];
      const push = pusher(acts);
      if (s.rarity !== "rare") {
        const chain = s.rarity === "normal" ? ["transmute"] : ["augment", "regal"];
        if (params.alchemy) push({ currency: "alchemy" }, alchemised ??= alchemyOutcomes(encodeState2, (it) => addOutcomes(it, 0)));
        for (const currency of chain) {
          const into = currency === "regal" ? "rare" : "magic";
          for (const strength of strengthsFor(currency)) {
            push({ currency, strength }, addOutcomes(s, CURRENCY_FLOOR[currency][strength], void 0, into));
          }
        }
        for (const e of essenceTargets) {
          push(
            { currency: "essence", target: e.target, tierIndex: e.tierIndex, level: e.level },
            essenceOutcomes(s, e.i, e.tierIndex)
          );
        }
        for (const sd of ["prefix", "suffix"]) {
          const e = fillers?.[sd];
          if (e) push({ currency: "essence", ...e, filler: true }, fillerOutcomes(s, sd));
        }
        for (const constrainTo of [void 0, "prefix", "suffix"]) {
          push({ currency: "annul", ...constrainTo ? { side: constrainTo } : {} }, removeOutcomes(s, constrainTo));
        }
        if (restart) push({ currency: "restart", cost: restart.cost }, restart.dist);
        return acts;
      }
      const exaltSides = [void 0];
      if (sinistralExaltOk) exaltSides.push("prefix");
      if (dextralExaltOk) exaltSides.push("suffix");
      for (const constrainTo of exaltSides) {
        for (const strength of strengths) {
          push(
            { currency: "exalt", strength, ...constrainTo ? { side: constrainTo } : {} },
            addOutcomes(s, CURRENCY_FLOOR.exalt[strength], constrainTo)
          );
        }
      }
      for (const catalyst of tagsWorth(s)) {
        for (const strength of strengths) {
          push(
            { currency: "exalt", strength, catalyst },
            addOutcomes(s, CURRENCY_FLOOR.exalt[strength], void 0, s.rarity, catalyst)
          );
        }
      }
      for (const constrainTo of [void 0, "prefix", "suffix"]) {
        push({ currency: "annul", ...constrainTo ? { side: constrainTo } : {} }, removeOutcomes(s, constrainTo));
      }
      if (lightOk) push({ currency: "annul", light: true }, lightOutcomes(s));
      push({ currency: "chaos" }, chaosOutcomes(s));
      if (desecratable) {
        const offerDraw = (action, draw) => {
          if (draw === void 0) return;
          if (echoesOk) push({ ...action, echoes: true }, draw.dist, DESECRATION_OFFER_COUNT, { cost: echoesPrice }, draw.hands);
          else push(action, draw.dist, DESECRATION_OFFER_COUNT, void 0, draw.hands);
        };
        const bossDraw = (action) => {
          const dist = desecrateOutcomes(s, action.boss, action.side);
          offerDraw(action, dist && { dist });
        };
        for (const grade of bonesOffered) {
          const floor = grade.ancient ? ANCIENT_BONE_FLOOR : 0;
          offerDraw({ currency: "desecrate", ...grade }, desecrateAnyOutcomes(s, void 0, floor));
          for (const sd of ["prefix", "suffix"]) {
            if (necromancyOk(sd)) {
              offerDraw({ currency: "desecrate", ...grade, side: sd }, desecrateAnyOutcomes(s, sd, floor));
            }
          }
        }
        if (bossTargetable) {
          for (const boss of ["blackblooded", "liege", "sovereign"]) {
            if (!bossesWanted.has(boss)) continue;
            bossDraw({ currency: "desecrate", boss });
            for (const sd of ["prefix", "suffix"]) {
              if (necromancyOk(sd)) bossDraw({ currency: "desecrate", boss, side: sd });
            }
          }
        }
      }
      for (const i of perfectTargets) {
        const target = representative(list[i]).id;
        push({ currency: "perfect-essence", target }, perfectEssenceOutcomes(s, i));
        for (const sd of ["prefix", "suffix"]) {
          if (crystallisationOk(sd)) {
            push({ currency: "perfect-essence", target, side: sd }, perfectEssenceOutcomes(s, i, sd));
          }
        }
      }
      if (removerSide !== void 0) {
        push({ currency: "perfect-essence", target: params.remover.mods[removerSide], remover: true }, removerOutcomes(s, removerSide));
      }
      if (restart) push({ currency: "restart", cost: restart.cost }, restart.dist);
      return acts;
    };
    return { actionsOf, addOutcomes: (s, floor) => addOutcomes(s, floor, void 0, s.rarity), rolls, landingsOf };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovForgemark.ts
  var FORGEMARK_MAX_MARKS = 1;
  function loopSides(remover, fullSideRules, spare, list) {
    const on = (sd, free) => fullSideRules !== false && remover?.mods[sd] !== void 0 && free >= 2 && list.some((t) => t.type === sd);
    return { prefix: on("prefix", spare.prefixes), suffix: on("suffix", spare.suffixes) };
  }
  var FORGEMARK_GRADES = [
    { strength: "base", key: "forgemark" },
    { strength: "greater", key: "forgemark_greater" },
    { strength: "perfect", key: "forgemark_perfect" }
  ];
  function createForgemark(params) {
    const { list, side, limits, twoMarks, grades, material, prices, policy: policy2, restart, ...rest } = params;
    const n = list.length;
    const raw = createActionSpace({ ...rest, list, side, limits, prices, ...policy2 ? { policy: policy2 } : {}, encode: encodeState });
    const markableBlocked = (s) => {
      const out = [];
      const flaggedIdx = flaggedTarget(s.flagged);
      for (let i = 0; i < n; i++) {
        if (!has(s.blocked, i) || i === flaggedIdx) continue;
        if (representative(list[i]).source !== "normal") continue;
        out.push(i);
      }
      return out;
    };
    const reveal = (s, a, b, marks, floor) => {
      const k = a + b + popcount(marks);
      const pre = { ...s, blocked: s.blocked & ~marks, jp: s.jp - a, js: s.js - b };
      let frontier = /* @__PURE__ */ new Map([[encodeState(pre.present, pre.blocked, pre.jp, pre.js, pre.flagged, pre.rarity), 1]]);
      let brick = 0;
      for (let draw = 0; draw < k; draw++) {
        const next = /* @__PURE__ */ new Map();
        for (const [key, p] of frontier) {
          const st = decodeState(key);
          const kept = [];
          let mass = 0;
          for (const [toKey, q] of raw.addOutcomes(st, floor)) {
            kept.push([toKey, decodeState(toKey), q]);
            mass += q;
          }
          if (mass <= 0) return null;
          for (const [toKey, to, q] of kept) {
            const pq = p * q / mass;
            if ((to.blocked & ~st.blocked) !== 0) brick += pq;
            else addTo(next, toKey, pq);
          }
        }
        frontier = next;
      }
      const dist = /* @__PURE__ */ new Map();
      for (const [key, p] of frontier) {
        const f = decodeState(key);
        const tag = { fp: f.present & ~s.present, fjp: f.jp - pre.jp, fjs: f.js - pre.js };
        addTo(dist, forgedKey(encodeState(f.present, pre.blocked, pre.jp, pre.js, s.flagged, "rare"), tag), p);
      }
      return { dist, brick };
    };
    const forgemarkActions = (s) => {
      if (s.rarity !== "rare" || s.forge !== void 0 || grades.length === 0) return [];
      if (list.some((t, i2) => t.fractured && has(s.present, i2))) return [];
      const acts = marking(s, false);
      const i = flaggedTarget(s.flagged);
      if (s.flagged === FLAG_JUNK_PREFIX || s.flagged === FLAG_JUNK_SUFFIX || i >= 0 && has(s.blocked, i)) {
        acts.push(...marking(s, true));
      }
      return acts;
    };
    const marking = (s, flagged) => {
      const flagJp = s.flagged === FLAG_JUNK_PREFIX ? 1 : 0;
      const flagJs = s.flagged === FLAG_JUNK_SUFFIX ? 1 : 0;
      const flagIdx = flagged && !flagJp && !flagJs ? flaggedTarget(s.flagged) : -1;
      const [minA, minB] = flagged ? [flagJp, flagJs] : [0, 0];
      const [maxA, maxB] = flagged ? [s.jp, s.js] : [s.jp - flagJp, s.js - flagJs];
      const blocked = markableBlocked(s);
      const from = flagged ? { ...s, flagged: FLAG_NONE } : s;
      const acts = [];
      for (let m = 0; m < 1 << blocked.length; m++) {
        let marks = flagIdx >= 0 ? bit(flagIdx) : 0;
        blocked.forEach((i, j) => {
          if (m & 1 << j) marks |= bit(i);
        });
        const nb = popcount(marks);
        for (let a = minA; a <= maxA; a++) {
          for (let b = minB; b <= maxB; b++) {
            const k = a + b + nb;
            const pair = nb === 0 && (twoMarks.prefix && a === 2 && b === 0 || twoMarks.suffix && a === 0 && b === 2);
            if (k < 1 || k > FORGEMARK_MAX_MARKS && !pair) continue;
            for (const strength of grades) {
              const action = {
                currency: "forgemark",
                strength,
                markJp: a,
                markJs: b,
                markBlocked: marks,
                material,
                ...flagged ? { markFlagged: true } : {}
              };
              if (!allowsAction(policy2, action) || !stepIsPriced(prices, pricedStepOf(action))) continue;
              const r = reveal(from, a, b, marks, FORGEMARK_FLOOR[strength]);
              if (!r || r.dist.size + (r.brick > 0 ? 1 : 0) === 0) continue;
              if (r.brick > 0) {
                if (!restart) continue;
                addTo(r.dist, BRICK_KEY, r.brick);
              }
              acts.push({ action, cost: actionCostOf(prices, action), dist: r.dist });
            }
          }
        }
      }
      return acts;
    };
    const classes = /* @__PURE__ */ new Map();
    const classOf = (tag) => {
      const id = `${tag.fp}.${tag.fjp}.${tag.fjs}`;
      const known = classes.get(id);
      if (known) return known;
      const classLimits = { ...limits, prefixes: limits.prefixes - tag.fjp, suffixes: limits.suffixes - tag.fjs };
      const { actionsOf } = createActionSpace({
        ...params,
        list: list.map((t, i) => has(tag.fp, i) ? { ...t, fractured: true } : t),
        limits: classLimits,
        fixedJunk: { prefix: tag.fjp, suffix: tag.fjs },
        encode: (present, blocked, jp, js, flagged, rarity) => forgedKey(encodeState(present, blocked, jp, js, flagged, rarity), tag)
      });
      const made = { tag, actionsOf, limits: classLimits };
      classes.set(id, made);
      return made;
    };
    return { forgemarkActions, classOf };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovFracture.ts
  var FRACTURE_MIN_MODS = 4;
  var FRACTURE_KEY = "fracture";
  var ORB = { currency: "fracture" };
  function fractureActions(s, list, prices, canRestart) {
    if (s.rarity !== "rare" || s.forge !== void 0) return [];
    if (list.some((t, i) => t.fractured && has(s.present, i))) return [];
    const flaggedIdx = flaggedTarget(s.flagged);
    const lockable = (mask) => list.flatMap((t, i) => has(mask, i) && i !== flaggedIdx && representative(t).source !== "desecrated" ? [i] : []);
    const present = lockable(s.present);
    const blocked = lockable(s.blocked);
    const jp = s.jp - (s.flagged === FLAG_JUNK_PREFIX ? 1 : 0);
    const js = s.js - (s.flagged === FLAG_JUNK_SUFFIX ? 1 : 0);
    const n = present.length + blocked.length + jp + js;
    if (n < FRACTURE_MIN_MODS || blocked.length > 0 && !canRestart) return [];
    const dist = /* @__PURE__ */ new Map();
    const lock = (tag, junkP, junkS, p) => {
      addTo(dist, forgedKey(encodeState(s.present, s.blocked, junkP, junkS, s.flagged, "rare"), tag), p);
    };
    for (const i of present) lock({ fp: bit(i), fjp: 0, fjs: 0 }, s.jp, s.js, 1 / n);
    if (jp > 0) lock({ fp: 0, fjp: 1, fjs: 0 }, s.jp - 1, s.js, jp / n);
    if (js > 0) lock({ fp: 0, fjp: 0, fjs: 1 }, s.jp, s.js - 1, js / n);
    if (blocked.length > 0) addTo(dist, BRICK_KEY, blocked.length / n);
    return [{ action: ORB, cost: actionCostOf(prices, ORB), dist }];
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovSymmetry.ts
  function mergeKey(c, index) {
    const fams = familiesOf(c.mod);
    if (fams.length === 0 || c.mod.source === "perfect_essence" || c.twin) return `alone:${index}`;
    return [c.mod.type, c.mod.source, c.fractured, [...fams].sort().join("+")].join("|");
  }
  function mergeSlots(cands, slotGroups) {
    const slotOf = /* @__PURE__ */ new Map();
    slotGroups.forEach((g2, s) => {
      for (const i of g2) slotOf.set(i, s);
    });
    const at = /* @__PURE__ */ new Map();
    const mods = [];
    const targets = [];
    const slots = slotGroups.map(() => []);
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      const s = slotOf.get(i);
      const key = `${s}#${mergeKey(c, i)}`;
      const found = at.get(key);
      if (found !== void 0) {
        mods[found].push({ mod: c.mod, minIndex: c.minIndex });
        continue;
      }
      at.set(key, targets.length);
      slots[s].push(targets.length);
      const members = [{ mod: c.mod, minIndex: c.minIndex }];
      mods.push(members);
      targets.push({ mods: members, type: c.mod.type, fractured: c.fractured, ...c.twin ? { twin: true } : {} });
    }
    return { targets, slots };
  }
  var slotMasksOf = (slots) => slots.map((g2) => g2.reduce((m, i) => m | bit(i), 0));
  var familiesOfTarget = (t) => familiesOf(representative(t));
  function encoderFor(classes) {
    const real = classes.filter((c) => c.length > 1);
    if (real.length === 0) return encodeState;
    return (present, blocked, jp, js, flagged = FLAG_NONE, rarity = "rare") => {
      let p = present;
      let b = blocked;
      let f = flagged;
      const marked = flaggedTarget(flagged);
      for (const cls of real) {
        const pres = [];
        const blk = [];
        for (const i of cls) {
          if (has(present, i)) pres.push(i);
          else if (has(blocked, i)) blk.push(i);
        }
        if (pres.length + blk.length === 0) continue;
        for (const i of cls) {
          p &= ~bit(i);
          b &= ~bit(i);
        }
        let slot = 0;
        for (const i of pres) {
          const to = cls[slot++];
          p |= bit(to);
          if (i === marked) f = flagTarget(to);
        }
        for (const i of blk) {
          const to = cls[slot++];
          b |= bit(to);
          if (i === marked) f = flagTarget(to);
        }
      }
      return encodeState(p, b, jp, js, f, rarity);
    };
  }
  function canonicalFilterFor(classes) {
    const encode = encoderFor(classes);
    if (encode === encodeState) return void 0;
    return (present, blocked) => encode(present, blocked, 0, 0) === encodeState(present, blocked, 0, 0);
  }
  function permutationClasses(ctx, list, slots) {
    const { data: data2, pools, level } = ctx;
    const famsOf = list.map(familiesOfTarget);
    const shared = famsOf.map((f, i) => f.some((x) => famsOf.some((g2, j) => j !== i && g2.includes(x))));
    const poolLists = [
      [...pools.normal.prefixes],
      [...pools.normal.suffixes],
      [...pools.desecrated.prefixes],
      [...pools.desecrated.suffixes],
      [...pools.essence.prefixes],
      [...pools.essence.suffixes]
    ];
    const bossLists = [];
    for (const sd of ["prefixes", "suffixes"]) {
      for (const boss of ["blackblooded", "liege", "sovereign"]) {
        bossLists.push(pools.desecrated[sd].filter((id) => {
          const m = data2.mods.get(id);
          return m !== void 0 && desecrationOmenForMod(m) === boss;
        }));
      }
    }
    const signature = (i) => {
      const t = list[i];
      const occ = new Set(famsOf[i]);
      const parts = [t.type, representative(t).source, String(t.fractured), String(t.twin === true)];
      for (const floor of REACHABLE_FLOORS) {
        parts.push(succWeightOf(t, floor, level), anyWeightOf(t, floor, level));
        for (const ids of poolLists) parts.push(poolTotalWeight(data2, ids, floor, level, occ));
      }
      for (const floor of [0, ANCIENT_BONE_FLOOR]) {
        parts.push(t.mods.map((m) => `${modTierWeight(m.mod, floor, level, m.minIndex)}/${modTierWeight(m.mod, floor, level)}`).sort().join());
        for (const ids of [pools.normal.prefixes, pools.normal.suffixes]) {
          parts.push(ids.flatMap((id) => excluded(data2.mods.get(id), occ) ? [modTierWeight(data2.mods.get(id), floor, level)] : []).sort((x, y) => x - y).join());
        }
      }
      for (const tag of ctx.catalysts ?? []) {
        const tagged = (m) => m.tags.includes(tag);
        const own = { ...t, mods: t.mods.filter((m) => tagged(m.mod)) };
        for (const floor of REACHABLE_FLOORS) {
          parts.push(succWeightOf(own, floor, level), anyWeightOf(own, floor, level));
          for (const ids of [pools.normal.prefixes, pools.normal.suffixes]) {
            parts.push(poolTotalWeight(data2, ids.filter((id) => tagged(data2.mods.get(id))), floor, level, occ));
          }
        }
      }
      for (const ids of bossLists) {
        parts.push(ids.filter((id) => excluded(data2.mods.get(id), occ)).length);
      }
      if (ctx.whittling) {
        const levels = (d) => d ? d.levels.map((v, k) => `${v}=${d.probs[k]}`).join(",") : "-";
        parts.push(levels(presentLevels(t, level)), levels(blockedLevels(t, level)));
      }
      return parts.join("|");
    };
    const out = [];
    for (const slot of slots) {
      const bySig = /* @__PURE__ */ new Map();
      for (const i of slot) {
        if (famsOf[i].length > 0 && shared[i]) continue;
        if ((ctx.sameSide?.[i]?.length ?? 0) > 0) continue;
        const sig = signature(i);
        const found = bySig.get(sig);
        if (found) found.push(i);
        else bySig.set(sig, [i]);
      }
      for (const cls of bySig.values()) if (cls.length > 1) out.push(cls);
    }
    return out;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovRoute.ts
  function flagFieldsOf(st, positions, obstacles) {
    if (st.flagged === FLAG_JUNK_PREFIX) return { desecratedJunk: "prefix" };
    if (st.flagged === FLAG_JUNK_SUFFIX) return { desecratedJunk: "suffix" };
    const i = flaggedTarget(st.flagged);
    if (i >= 0 && has(obstacles.prefix, i)) return { desecratedJunk: "prefix" };
    if (i >= 0 && has(obstacles.suffix, i)) return { desecratedJunk: "suffix" };
    return i >= 0 ? { desecratedTarget: positions[i] } : {};
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovSiblings.ts
  function resolveSiblings(data2, pools, targets, desecratable, rivals = [], held = []) {
    const members = /* @__PURE__ */ new Set([...targets.flatMap((t) => t.mods.map((m) => m.mod.id)), ...rivals.map((m) => m.id)]);
    const famsOf = targets.map((t) => familiesOf(representative(t)));
    const sameSide = targets.map(() => []);
    const wantedIds = new Set(targets.flatMap((t) => t.mods.map((m) => m.mod.id)));
    const loneRivals = rivals.filter((m) => !wantedIds.has(m.id));
    const rivalBlocks = /* @__PURE__ */ new Map();
    const blocks = /* @__PURE__ */ new Map();
    const groups = /* @__PURE__ */ new Map();
    const rollable = [.../* @__PURE__ */ new Set([
      ...pools.normal.prefixes,
      ...pools.normal.suffixes,
      ...desecratable ? [...pools.desecrated.prefixes, ...pools.desecrated.suffixes] : []
    ])];
    const oneBlock = (hit) => {
      const key = (i) => `${targets[i].type}|${[...famsOf[i]].sort().join("+")}`;
      if (hit.some((i) => key(i) !== key(hit[0]))) return -1;
      return hit.find((i) => representative(targets[i]).source === "normal") ?? hit[0];
    };
    for (const mod of [...rollable.map((id) => resolveMod(data2, id)), ...held]) {
      const { id } = mod;
      if (members.has(id)) continue;
      const fams = familiesOf(mod);
      const hit = famsOf.flatMap((f, i) => f.some((x) => fams.includes(x)) ? [i] : []);
      if (hit.length === 0) {
        const of = loneRivals.filter((m) => m.type === mod.type && familiesOf(m).some((x) => fams.includes(x)));
        if (of.length === 1) (rivalBlocks.get(of[0].id) ?? rivalBlocks.set(of[0].id, []).get(of[0].id)).push(mod);
        continue;
      }
      const only = oneBlock(hit);
      if (only >= 0 && mod.type === targets[only].type) {
        sameSide[only].push(mod);
        blocks.set(id, only);
        continue;
      }
      const key = `${mod.type}|${mod.source}|${[...fams].sort().join("+")}`;
      (groups.get(key) ?? groups.set(key, []).get(key)).push(mod);
    }
    for (const mod of loneRivals) groups.set(mod.id, [mod]);
    const list = [...targets];
    let prefix = 0;
    let suffix = 0;
    for (const mods of groups.values()) {
      const type = mods[0].type;
      if (type === "prefix") prefix |= bit(list.length);
      else suffix |= bit(list.length);
      const over = rivalBlocks.get(mods[0].id) ?? [];
      for (const m of over) blocks.set(m.id, list.length);
      list.push({ mods: mods.map((mod) => ({ mod, minIndex: 0 })), type, fractured: false, obstacle: true });
      sameSide.push(over);
    }
    const onPrefix = list.reduce((m, t, i) => t.type === "prefix" ? m | bit(i) : m, 0);
    return { list, obstacles: { prefix, suffix, onPrefix }, sameSide, blocks };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/essenceTwins.ts
  var MAX_POSITIONS = 9;
  var sameRanges = (a, b) => JSON.stringify(a.ranges) === JSON.stringify(b.ranges);
  function essenceTwinOf(data2, base, mod, minIndex, itemLevel, available = () => true) {
    if (mod.source !== "normal" || !mod.family) return void 0;
    const pool = mod.type === "prefix" ? base.pools.essence.prefixes : base.pools.essence.suffixes;
    for (const id of pool) {
      const e = resolveMod(data2, id);
      if (e.source !== "essence" || e.family !== mod.family || e.type !== mod.type) continue;
      for (let k = 0; k < e.tiers.length; k++) {
        const tier = e.tiers[k];
        const j = mod.tiers.findIndex((r) => sameRanges(r, tier));
        if (j < minIndex) continue;
        const buyable = e.tiers.slice(k).some((t) => t.ilvl <= itemLevel && available(e.id, t.name));
        return buyable ? { modId: e.id, minTierIndex: k } : void 0;
      }
    }
    return void 0;
  }
  function withEssenceTwins(data2, base, targets, itemLevel, craftedCap, available) {
    const groups = slotIndexGroups(targets);
    const crafted = (i) => isEssenceMod(resolveMod(data2, targets[i].modId));
    const craftedOnly = groups.filter((g2) => g2.every(crafted)).length;
    if (craftedOnly >= craftedCap) return [...targets];
    let next = Math.max(-1, ...targets.map((t) => t.slot ?? -1)) + 1;
    const out = targets.map((t) => t.slot === void 0 ? { ...t, slot: next++ } : t);
    const twins = [];
    for (const g2 of groups) {
      const slot = out[g2[0]].slot;
      const seen = new Set(g2.map((i) => targets[i].modId));
      for (const i of g2) {
        const t = targets[i];
        const twin = essenceTwinOf(data2, base, resolveMod(data2, t.modId), t.minTierIndex ?? 0, itemLevel, available);
        if (!twin || seen.has(twin.modId)) continue;
        seen.add(twin.modId);
        twins.push({ ...twin, slot, essenceTwin: true });
      }
    }
    return [...out, ...twins];
  }
  function rollWeight(cands, members, level) {
    let w = 0;
    for (const i of members) {
      const c = cands[i];
      if (c.twin || c.mod.source !== "normal") continue;
      c.mod.tiers.forEach((t, j) => {
        if (j >= c.minIndex && t.ilvl <= level) w += t.weight;
      });
    }
    return w;
  }
  function fitTwins(data2, pools, level, targets, cands, desecratable) {
    const isTwin = targets.map((t) => t.essenceTwin === true);
    if (!isTwin.some(Boolean)) return { targets: [...targets], cands: [...cands] };
    const named = targets.map((_, i) => i).filter((i) => !isTwin[i]);
    const namedTargets = named.map((i) => targets[i]);
    const namedCands = named.map((i) => cands[i]);
    const positions = resolveSiblings(
      data2,
      pools,
      mergeSlots(namedCands, slotIndexGroups(namedTargets)).targets,
      desecratable
    ).list.length;
    const room = Math.max(0, Math.min(MAX_POSITIONS - positions, MAX_POSITIONS - namedCands.length));
    const groups = slotIndexGroups(targets);
    const groupOf = /* @__PURE__ */ new Map();
    for (const g2 of groups) for (const i of g2) groupOf.set(i, g2);
    const ranked = targets.map((_, i) => i).filter((i) => isTwin[i]).map((i) => ({ i, w: rollWeight(cands, groupOf.get(i), level) })).sort((a, b) => a.w - b.w || a.i - b.i).slice(0, room).map((x) => x.i);
    const keep = new Set(ranked);
    const idx = targets.map((_, i) => i).filter((i) => !isTwin[i] || keep.has(i));
    return { targets: idx.map((i) => targets[i]), cands: idx.map((i) => cands[i]) };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovProblem.ts
  var answered = (answer) => ({ answer });
  var MAX_CANDIDATES = MAX_POSITIONS;
  function resolveProblem(data2, rawPrices, start, targets, opts, bones, fail) {
    const prices = pricesForBase(rawPrices, start.base);
    const level = start.level;
    const baseLimits = limitsOf(start.base);
    const askedSpare = opts.spare ?? NO_SPARE;
    const fracturedIds = new Set([...start.prefixes, ...start.suffixes].filter((p) => p.fractured).map((p) => p.modId));
    const targetIds = new Set(targets.map((t) => t.modId));
    const locked = [
      ...start.prefixes.map((p) => ({ p, side: "prefix" })),
      ...start.suffixes.map((p) => ({ p, side: "suffix" }))
    ].filter(({ p }) => p.fractured === true && !targetIds.has(p.modId)).map(({ p, side: side2 }) => {
      const mod = resolveMod(data2, p.modId);
      return { mod, side: side2, carved: p.desecrated === true || mod.source === "desecrated" };
    });
    const lockedCarved = locked.find((l) => l.carved);
    if (lockedCarved) {
      const needsBone = targets.find((t) => resolveMod(data2, t.modId).source === "desecrated");
      if (needsBone) {
        return fail(`${lockedCarved.mod.id} is fractured and was placed by a Desecration, so this item can never be desecrated again \u2014 and ${needsBone.modId} can only arrive by bone`);
      }
    }
    const lockedFamilies = new Set(locked.flatMap(({ mod }) => familiesOf(mod)));
    for (const t of targets) {
      const want = resolveMod(data2, t.modId);
      const by = locked.find(({ mod }) => familiesOf(mod).some((f) => familiesOf(want).includes(f)));
      if (by) {
        return fail(`${by.mod.id} is fractured, so it can never be removed \u2014 and it shares a family with ${want.id}, which can therefore never be added to this item`);
      }
    }
    for (const t of targets) {
      const held = [...start.prefixes, ...start.suffixes].find((p) => p.modId === t.modId && p.fractured === true);
      if (!held) continue;
      const mod = resolveMod(data2, t.modId);
      const tierIdx = mod.tiers.findIndex((tt) => tt.name === held.tierName);
      if (tierIdx >= 0 && tierIdx < (t.minTierIndex ?? 0)) {
        return fail(`${t.modId} is fractured below the tier asked for, and a fractured mod can never be removed or rerolled`);
      }
    }
    const lockedOn = (side2) => locked.filter((l) => l.side === side2).length;
    for (const side2 of ["prefix", "suffix"]) {
      const free = side2 === "prefix" ? askedSpare.prefixes : askedSpare.suffixes;
      if (lockedOn(side2) > free) {
        const ids = locked.filter((l) => l.side === side2).map((l) => l.mod.id).join(", ");
        return fail(`${ids} is fractured, so the finished item keeps it \u2014 leave a ${side2} free for it ("Any ${side2}") or include it in the target`);
      }
    }
    const limits = { ...baseLimits, prefixes: baseLimits.prefixes - lockedOn("prefix"), suffixes: baseLimits.suffixes - lockedOn("suffix") };
    const spare = locked.length === 0 ? askedSpare : { prefixes: askedSpare.prefixes - lockedOn("prefix"), suffixes: askedSpare.suffixes - lockedOn("suffix") };
    const unlocked = (ids) => ids.filter((id) => !excluded(resolveMod(data2, id), lockedFamilies));
    const pools = locked.length === 0 ? start.base.pools : {
      normal: { prefixes: unlocked(start.base.pools.normal.prefixes), suffixes: unlocked(start.base.pools.normal.suffixes) },
      desecrated: { prefixes: unlocked(start.base.pools.desecrated.prefixes), suffixes: unlocked(start.base.pools.desecrated.suffixes) },
      essence: { prefixes: unlocked(start.base.pools.essence.prefixes), suffixes: unlocked(start.base.pools.essence.suffixes) }
    };
    const cands = [];
    for (const t of targets) {
      const mod = resolveMod(data2, t.modId);
      if (mod.source !== "normal" && mod.source !== "desecrated" && mod.source !== "perfect_essence" && mod.source !== "essence") {
        return fail(`${t.modId} is not a rollable, desecrated or essence mod (the MDP handles those)`);
      }
      if (mod.source === "desecrated") {
        const inPool = pools.desecrated.prefixes.includes(mod.id) || pools.desecrated.suffixes.includes(mod.id);
        if (!inPool) return fail(`${t.modId} isn't in ${start.base.id}'s desecrated pool`);
      }
      if (mod.source === "perfect_essence" || mod.source === "essence") {
        const inPool = pools.essence.prefixes.includes(mod.id) || pools.essence.suffixes.includes(mod.id);
        if (!inPool) return fail(`${t.modId} isn't in ${start.base.id}'s essence pool`);
      }
      cands.push({
        mod,
        minIndex: t.minTierIndex ?? 0,
        fractured: fracturedIds.has(mod.id) || mod.fractures === true,
        ...t.essenceTwin ? { twin: true } : {}
      });
    }
    const desecratable = bones !== void 0 && lockedCarved === void 0;
    const forgemarkGrades = opts.forgemarks === false || fracturedIds.size > 0 || forgemarkMaterialFor(start.base.category) === void 0 ? [] : FORGEMARK_GRADES.filter((g2) => start.level <= FORGEMARK_MAX_LEVEL[g2.strength] && prices.currency[g2.key] !== void 0 && !opts.policy?.excluded.has(g2.key)).map((g2) => g2.strength);
    const fracturing = opts.fracturing !== false && fracturedIds.size === 0 && forgemarkMaterialFor(start.base.category) !== void 0 && prices.currency[FRACTURE_KEY] !== void 0 && !opts.policy?.excluded.has(FRACTURE_KEY);
    const tags = opts.catalysts === false || !takesCatalysts(start.base.category) || prices.omens[CATALYSING_OMEN] === void 0 || opts.policy?.excluded.has(CATALYSING_OMEN) ? [] : CATALYST_TAGS.filter((tag) => prices.currency[catalystKey(tag)] !== void 0 && !opts.policy?.excluded.has(catalystKey(tag)) && targets.some((t) => {
      const m = resolveMod(data2, t.modId);
      return m.source === "normal" && m.tags.includes(tag);
    }));
    const catalysts = tags.length === 0 ? void 0 : { tags, times: opts.catalysts === void 0 || opts.catalysts === false ? CATALYST_TIMES : opts.catalysts };
    const fitted = fitTwins(data2, pools, level, targets, cands, desecratable);
    const kept = fitted.targets;
    cands.length = 0;
    cands.push(...fitted.cands);
    if (cands.length === 0) return fail("no target mods");
    if (cands.length > MAX_CANDIDATES) {
      return fail(`this craft names ${cands.length} modifiers, counting every \u201Cor\u201D choice, and the solver takes ${MAX_CANDIDATES} at most \u2014 take ${cands.length - MAX_CANDIDATES} out to get a cost`, { tooMany: true });
    }
    const merged = mergeSlots(cands, slotIndexGroups(kept));
    const slots = merged.slots;
    const rivals = [...new Set(cands.filter((c) => c.mod.source === "perfect_essence").flatMap((c) => essenceRivals(data2, pools.essence, c.mod)))];
    const heldCrafted = [...start.prefixes, ...start.suffixes].filter((p) => p.fractured !== true).map((p) => resolveMod(data2, p.modId)).filter(isEssenceMod);
    const siblings = resolveSiblings(data2, pools, merged.targets, desecratable, rivals, heldCrafted);
    const list = siblings.list;
    const n = list.length;
    if (n > MAX_CANDIDATES) {
      return fail(`this base can also roll ${n - merged.targets.length} other modifiers that can block the ones you want, and the solver takes ${MAX_CANDIDATES} in all, those included \u2014 take one of yours out to get a cost`, { tooMany: true });
    }
    const slotMasks = slotMasksOf(slots);
    const idsOf = (t) => t.mods.map((m) => m.mod.id);
    const desecratedBit = (i) => representative(list[i]).source === "desecrated";
    const slotSides = [];
    for (const mask of slotMasks) {
      const members = list.filter((_, i) => has(mask, i));
      const type = members[0].type;
      if (members.some((m) => m.type !== type)) {
        return fail(`alternatives for one slot must be all prefixes or all suffixes (${members.flatMap(idsOf).join(", ")})`);
      }
      slotSides.push(type);
    }
    for (const sideName of ["prefix", "suffix"]) {
      const used = slotSides.filter((t) => t === sideName).length;
      const cap = sideName === "prefix" ? limits.prefixes : limits.suffixes;
      if (used > cap) return fail(`target needs ${used} ${sideName}es, and an item holds ${cap}`);
    }
    const famSlot = /* @__PURE__ */ new Map();
    const famBits = /* @__PURE__ */ new Map();
    for (let k = 0; k < slotMasks.length; k++) {
      for (let i = 0; i < n; i++) {
        if (!has(slotMasks[k], i)) continue;
        for (const fam of familiesOfTarget(list[i])) {
          const owner = famSlot.get(fam);
          if (owner !== void 0 && owner !== k) {
            return fail(`two different slots both want family "${fam}" \u2014 an item holds one mod per family`);
          }
          famSlot.set(fam, k);
          famBits.set(fam, (famBits.get(fam) ?? 0) | bit(i));
        }
      }
    }
    for (let i = 0; i < n; i++) {
      if (!list[i].obstacle) continue;
      for (const fam of familiesOfTarget(list[i])) famBits.set(fam, (famBits.get(fam) ?? 0) | bit(i));
    }
    const conflicts = [...famBits.values()].filter((m) => popcount(m) > 1);
    const forcedCarved = slotMasks.filter((m) => {
      let any = false;
      for (let i = 0; i < n; i++) if (has(m, i)) {
        if (!desecratedBit(i)) return false;
        any = true;
      }
      return any;
    }).length;
    if (forcedCarved > 1) {
      return fail("an item holds at most one desecrated mod, and this target needs two");
    }
    const craftedTargets = list.filter((t) => !t.twin && !t.obstacle && isEssenceMod(representative(t))).length;
    if (craftedTargets > limits.crafted) {
      return fail(limits.crafted === 1 ? "an item can hold at most one crafted modifier (Essence, Perfect Essence or Alloy) \u2014 pick one, or socket Astrid\u2019s Creativity for a second" : `an item can hold at most ${limits.crafted} crafted modifiers (Essence, Perfect Essence or Alloy)`);
    }
    const idxOf = /* @__PURE__ */ new Map();
    list.forEach((t, i) => {
      for (const m of t.mods) idxOf.set(m.mod.id, i);
    });
    if (craftedTargets > 0) {
      const strays = [...start.prefixes, ...start.suffixes].map((p) => data2.mods.get(p.modId)).filter((m) => m !== void 0 && isEssenceMod(m) && !idxOf.has(m.id));
      const stray = craftedTargets + strays.length > limits.crafted ? strays[0] : void 0;
      if (stray) {
        return fail(`${stray.id} is already on the item, and an item holds ${limits.crafted} crafted modifier(s) \u2014 Essence, Perfect Essence or Alloy \u2014 so remove it, or make it the target`);
      }
    }
    const ungettable = cands.find((c) => c.mod.source === "normal" && modTierWeight(c.mod, 0, level, c.minIndex) === 0 || c.mod.source === "desecrated" && !carvedInReach(c.mod, level));
    if (ungettable) return fail(`${ungettable.mod.id} can't roll at item level ${level}`);
    const side = sideIndexOf(list);
    const exaltPrice = prices.currency["exalt"];
    if (opts.fillOnFinish && !(exaltPrice !== void 0 && Number.isFinite(exaltPrice) && exaltPrice >= 0)) {
      return fail("filling the finished item needs an Exalted Orb price, and the sheet has none");
    }
    const fillCostOf = (s) => opts.fillOnFinish ? (limits.prefixes - prefUsed(s, side) + (limits.suffixes - sufUsed(s, side))) * exaltPrice : 0;
    const classes = permutationClasses(
      { data: data2, pools, level, sameSide: siblings.sameSide, whittling: opts.whittling === true && whittles(prices, opts.policy).length > 0, ...catalysts ? { catalysts: catalysts.tags } : {} },
      list,
      slots
    );
    const encode = encoderFor(classes);
    const twinMask = list.reduce((m, t, i) => t.twin ? m | bit(i) : m, 0);
    const canonical = canonicalFilterFor(classes);
    const isRival = (t) => t.obstacle === true && isEssenceMod(representative(t));
    const rivalMask = list.reduce((m, t, i) => isRival(t) ? m | bit(i) : m, 0);
    const craftedMask = rivalMask === 0 ? 0 : list.reduce((m, t, i) => isEssenceMod(representative(t)) ? m | bit(i) : m, 0);
    const onlyCanonical = twinMask === 0 && rivalMask === 0 ? canonical : (present, blocked, rarity) => (blocked & twinMask) === 0 && popcount(present & twinMask) <= (rarity === "rare" ? 1 : 0) && popcount(present & craftedMask) <= limits.crafted && (canonical ? canonical(present, blocked) : true);
    const s0 = classifyStart(data2, start, list, idxOf, siblings.blocks);
    const isGoal = (s) => isAccepting(s, slotMasks, spare, siblings.obstacles, opts.magicCounts === true);
    if (start.rarity === "rare") {
      const stuck = list.findIndex((t, i) => representative(t).source === "essence" && !has(s0.present, i));
      if (stuck >= 0) {
        const mod = representative(list[stuck]);
        return fail(`${mod.id} can only be added by a regular Essence, which needs a Magic item \u2014 this one is already Rare, so no route reaches it (a Perfect Essence works on a Rare, a regular one does not)`);
      }
    }
    if (opts.restartCost === void 0 && start.rarity !== "rare") {
      const gamble = slotMasks.find((m) => list.every((t, i) => !has(m, i) || representative(t).source === "essence" && essenceRivals(data2, pools.essence, representative(t)).length > 0));
      if (gamble !== void 0) {
        const mod = representative(list.find((_, i) => has(gamble, i)));
        return fail(`the Essence that gives ${mod.id} picks its attribute at random, and a miss leaves this item Rare \u2014 one try only, so there is no plan sure to finish unless you can start over on another base`);
      }
    }
    const restartKey = encode(s0.present, s0.blocked, s0.jp, s0.js, s0.flagged, s0.rarity);
    if (isGoal(s0)) {
      return answered({
        expectedCost: fillCostOf(s0),
        feasible: true,
        converged: true,
        bound: "exact",
        nodes: [{
          key: restartKey,
          present: list.filter((t, i) => !t.obstacle && has(s0.present, i)).map(idsOf),
          blocked: list.filter((_, i) => has(s0.blocked, i)).map(idsOf),
          ...list.some((t, i) => t.obstacle && has(s0.present, i)) ? { obstacles: list.filter((t, i) => t.obstacle && has(s0.present, i)).map(idsOf) } : {},
          junkPrefixes: s0.jp,
          junkSuffixes: s0.js,
          rarity: s0.rarity,
          ...flagFieldsOf(s0, list.map(idsOf), siblings.obstacles),
          isStart: true,
          isGoal: true,
          depth: 0,
          expectedCost: fillCostOf(s0),
          visitRate: 1
        }],
        edges: [],
        policy: /* @__PURE__ */ new Map()
      });
    }
    const listFamilies = new Set(list.flatMap((t) => [...familiesOfTarget(t)]));
    const removable = removerSides(data2, start, list.some((t) => t.twin === true || isEssenceMod(representative(t))));
    const removerOn = (sd) => !removable[sd] ? void 0 : cheapestRemover(
      data2,
      prices,
      opts.policy,
      pools.essence[sd === "prefix" ? "prefixes" : "suffixes"].filter((id) => !excluded(resolveMod(data2, id), listFamilies)),
      level
    );
    const removerMods = desecratable ? { prefix: removerOn("prefix"), suffix: removerOn("suffix") } : {};
    const remover = removerMods.prefix === void 0 && removerMods.suffix === void 0 ? void 0 : {
      mods: {
        ...removerMods.prefix === void 0 ? {} : { prefix: removerMods.prefix },
        ...removerMods.suffix === void 0 ? {} : { suffix: removerMods.suffix }
      },
      baseLimits: { prefixes: baseLimits.prefixes, suffixes: baseLimits.suffixes }
    };
    const fillers = opts.essenceFillers === false || start.rarity === "rare" ? void 0 : essenceFillers({
      data: data2,
      prices,
      policy: opts.policy,
      level,
      pool: pools.essence,
      spare,
      isGoal,
      targets: list.flatMap((t) => t.mods.map((m) => m.mod)),
      // A second crafted mod can only come from a target's own Essence or from the remover's Alloy.
      anywhere: remover === void 0 && !list.some((t) => t.twin === true || isEssenceMod(representative(t)))
    });
    return {
      remover,
      fillers,
      catalysts,
      data: data2,
      start,
      prices,
      level,
      baseLimits,
      limits,
      spare,
      pools,
      locked,
      list,
      n,
      slots,
      slotMasks,
      siblings,
      idsOf,
      desecratedBit,
      conflicts,
      idxOf,
      side,
      exaltPrice,
      fillCostOf,
      classes,
      encode,
      onlyCanonical,
      s0,
      restartKey,
      isGoal,
      desecratable,
      // Not where positions are interchangeable: a mark names a position, and the canonical spelling of a
      // state may hold a different one than the real item (markovSymmetry.ts) — the replay could not follow.
      forgemarkGrades: encode === encodeState ? forgemarkGrades : [],
      // Nor a Fracturing Orb there: the locked position is spelled raw for the same reason.
      fracturing: encode === encodeState && fracturing
    };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovCompile.ts
  var NO_ORDER = new Int32Array(0);
  function oddsPool() {
    const buckets = /* @__PURE__ */ new Map();
    let read;
    let halves = new Uint32Array(0);
    return (prob, n = prob.length) => {
      if (read !== prob) {
        read = prob;
        halves = new Uint32Array(prob.buffer, prob.byteOffset, prob.length * 2);
      }
      let h = n;
      for (let j = 0; j < 2 * n; j += 2) {
        h = Math.imul(h ^ halves[j], 16777619);
        h = Math.imul(h ^ halves[j + 1], 16777619) ^ h >>> 15;
      }
      const bucket = buckets.get(h);
      if (bucket) {
        next: for (const known of bucket) {
          if (known.length !== n) continue;
          for (let j = 0; j < n; j++) if (known[j] !== prob[j]) continue next;
          return known;
        }
      }
      const kept = prob.slice(0, n);
      if (bucket) bucket.push(kept);
      else buckets.set(h, [kept]);
      return kept;
    };
  }
  function sameAction(a, b) {
    if (a === b) return true;
    let fields = 0;
    for (const k in a) {
      if (a[k] !== b[k]) return false;
      fields++;
    }
    for (const _ in b) fields--;
    return fields === 0;
  }
  function sameDef(a, b) {
    return a.cost === b.cost && a.offer === b.offer && a.reroll?.cost === b.reroll?.cost && sameAction(a.action, b.action) && (a.aliases?.length ?? 0) === (b.aliases?.length ?? 0) && (a.aliases ?? []).every((x, i) => sameAction(x, b.aliases[i]));
  }
  function createCompiler(idxOfState) {
    const compiled = [];
    const share = oddsPool();
    const defs = /* @__PURE__ */ new Map();
    const keys = [];
    let odds = new Float64Array(64);
    let cheapestAction = Infinity;
    let widestOffer = 0;
    let near = [];
    const sameTo = (n) => {
      next: for (const known of near) {
        if (known.keys.length !== n) continue;
        for (let j = 0; j < n; j++) if (known.keys[j] !== keys[j]) continue next;
        return known.to;
      }
      return void 0;
    };
    const compile = (key, def) => {
      const offer = def.offer ?? 1;
      const isRestart = def.action.currency === "restart";
      let selfProb = 0;
      let selfAt = -1;
      let n = 0;
      if (def.dist.size > odds.length) odds = new Float64Array(2 * def.dist.size);
      for (const [toKey, p] of def.dist) {
        if (toKey === key && offer === 1) {
          selfProb = p;
          selfAt = n;
          continue;
        }
        keys[n] = toKey;
        odds[n++] = p;
      }
      let to = sameTo(n);
      if (!to) {
        const found = new Array(n);
        for (let j = 0; j < n; j++) {
          const toIdx = idxOfState.get(keys[j]);
          if (toIdx === void 0) return keys[j];
          found[j] = toIdx;
        }
        near.push({ keys: keys.slice(0, n), to: to = found });
      }
      if (n > widestOffer && offer > 1) widestOffer = n;
      if (!isRestart && def.cost > 0 && def.cost < cheapestAction) cheapestAction = def.cost;
      let priced = defs.get(def.cost);
      if (!priced) defs.set(def.cost, priced = []);
      let kept = priced.find((d) => sameDef(d, def));
      if (!kept) {
        const { dist: _dist, hands: _hands, ...rest } = def;
        priced.push(kept = rest);
      }
      return {
        def: kept,
        cost: def.cost,
        selfProb,
        selfAt,
        offer,
        hands: def.hands,
        rerollCost: def.reroll?.cost ?? Infinity,
        isRestart,
        to,
        prob: share(odds, n),
        order: offer > 1 ? Int32Array.from({ length: n }, (_, j) => j) : NO_ORDER
      };
    };
    return {
      /** The moves of state `i`, in this order. Says what is wrong if one leads to no state there is. */
      add(i, key, defs2) {
        const out = compiled[i] = [];
        near = [];
        for (const def of defs2) {
          const c = compile(key, def);
          if (typeof c === "string") return `internal: ${def.action.currency} from ${key} leads to ${c}, which is not in the lattice`;
          out.push(c);
        }
        return void 0;
      },
      result: () => ({ compiled, cheapestAction, widestOffer })
    };
  }
  function forEachOutcome(a, self2, visit) {
    for (let j = 0; j <= a.to.length; j++) {
      if (j === a.selfAt) visit(self2, a.selfProb);
      if (j < a.to.length) visit(a.to[j], a.prob[j]);
    }
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovLattice.ts
  var PROGRESS_STRIDE = 64;
  var FORGING_SHARE = 0.1;
  function buildLattice(p, opts, fail) {
    const {
      data: data2,
      start,
      prices,
      level,
      limits,
      spare,
      pools,
      list,
      n,
      siblings,
      desecratedBit,
      conflicts,
      side,
      fillCostOf,
      encode,
      isGoal,
      onlyCanonical,
      restartKey,
      desecratable,
      forgemarkGrades,
      fracturing,
      exaltPrice,
      remover,
      fillers,
      catalysts
    } = p;
    const spaceParams = {
      data: data2,
      prices,
      level,
      pools,
      list,
      side,
      desecratable,
      limits,
      siblings,
      ...remover ? { remover } : {},
      ...catalysts ? { catalysts: { ...catalysts, slotMasks: p.slotMasks } } : {},
      ...fillers ? { fillers } : {},
      junkFamilies: opts.junkFamilies !== false,
      fullSideRules: opts.fullSideRules !== false,
      alchemy: ![...start.prefixes, ...start.suffixes].some((m) => m.fractured),
      bossTargetable: bossOmenAllowed(start.base.category),
      ...opts.policy ? { policy: opts.policy } : {},
      ...opts.restartCost === void 0 ? {} : { restart: { cost: opts.restartCost, dist: /* @__PURE__ */ new Map([[restartKey, 1]]) } }
    };
    const { actionsOf, rolls, landingsOf } = createActionSpace({ ...spaceParams, encode });
    const material = forgemarkMaterialFor(start.base.category);
    const forge = forgemarkGrades.length === 0 && !fracturing || material === void 0 ? void 0 : createForgemark({
      ...spaceParams,
      rolls,
      grades: forgemarkGrades,
      material,
      twoMarks: loopSides(remover, opts.fullSideRules, spare, list)
    });
    const rarities = start.rarity === "rare" ? ["rare"] : start.rarity === "magic" ? ["magic", "rare"] : ["normal", "magic", "rare"];
    const allStates = enumerateStates(n, side, desecratable, rarities, conflicts, onlyCanonical, limits);
    const unforgedCount = allStates.length;
    const carvedMask = list.reduce((m, _, i) => desecratedBit(i) ? m | bit(i) : m, 0);
    const goalKeys = /* @__PURE__ */ new Set();
    const forgedFill = /* @__PURE__ */ new Map();
    for (const k of allStates) {
      const st = decodeState(k);
      if (popcount(st.present & carvedMask) > 1) continue;
      if (isGoal(st)) goalKeys.add(k);
    }
    if (goalKeys.size === 0) return fail("no legal item satisfies every slot of this target");
    const bareGoal = (k) => {
      const s = decodeState(k);
      return s.flagged === FLAG_NONE && s.blocked === 0 && s.jp === 0 && s.js === 0;
    };
    const barest = (keys) => keys.find(bareGoal) ?? keys.find((k) => decodeState(k).flagged === FLAG_NONE) ?? keys[0];
    const [magicGoals, rareGoals] = [true, false].map((magic) => [...goalKeys].filter((k) => decodeState(k).rarity === "magic" === magic));
    const magicGoalKey = barest(magicGoals);
    const goalKey = barest(rareGoals) ?? magicGoalKey;
    const report = opts.onProgress;
    const giveUpAt = opts.buildMillis === void 0 ? Infinity : Date.now() + opts.buildMillis;
    const late = (i) => giveUpAt !== Infinity && i % PROGRESS_STRIDE === 0 && Date.now() > giveUpAt;
    const tooSlow = () => fail("the clock ran out before every move of this craft was worked out", { stoppedEarly: true });
    const idxOfState = /* @__PURE__ */ new Map();
    for (let i = 0; i < unforgedCount; i++) idxOfState.set(allStates[i], i);
    const forging = [];
    const classes = [];
    let brickAt = -1;
    const restartOnly = opts.restartCost === void 0 ? void 0 : [{ action: { currency: "restart", cost: opts.restartCost }, cost: opts.restartCost, dist: /* @__PURE__ */ new Map([[restartKey, 1]]) }];
    if (forge) {
      const perSlot = opts.fillOnFinish ? exaltPrice ?? 0 : 0;
      const tags = /* @__PURE__ */ new Map();
      let brick = false;
      for (let i = 0; i < unforgedCount; i++) {
        if (report && i % PROGRESS_STRIDE === 0) report({ phase: "actions", done: FORGING_SHARE * i, total: unforgedCount });
        if (late(i)) return tooSlow();
        const key = allStates[i];
        if (goalKeys.has(key)) continue;
        const s = decodeState(key);
        const defs = [...forge.forgemarkActions(s), ...fracturing ? fractureActions(s, list, prices, opts.restartCost !== void 0) : []];
        if (defs.length === 0) continue;
        forging[i] = defs;
        for (const def of defs) {
          for (const k of def.dist.keys()) {
            const t = decodeState(k).forge;
            if (t.fp < 0) brick = true;
            else tags.set(`${t.fp}.${t.fjp}.${t.fjs}`, t);
          }
        }
      }
      for (const tag of tags.values()) {
        const cls = forge.classOf(tag);
        const first = allStates.length;
        let finishes = false;
        for (const base of enumerateStates(n, side, desecratable, ["rare"], conflicts, void 0, cls.limits)) {
          const st = decodeState(base);
          if ((st.present & tag.fp) !== tag.fp || (st.blocked & tag.fp) !== 0) continue;
          const key = forgedKey(base, tag);
          const s = { ...st, forge: tag };
          idxOfState.set(key, allStates.length);
          allStates.push(key);
          const goal = popcount(s.present & carvedMask) <= 1 && isGoal(s);
          if (goal) {
            finishes = true;
            goalKeys.add(key);
            forgedFill.set(key, Math.max(0, fillCostOf(s) - (tag.fjp + tag.fjs) * perSlot));
          }
        }
        classes.push({ first, end: allStates.length, actionsOf: finishes || !restartOnly ? cls.actionsOf : () => restartOnly });
      }
      if (brick) {
        brickAt = allStates.length;
        idxOfState.set(BRICK_KEY, brickAt);
        allStates.push(BRICK_KEY);
      }
    }
    const N = allStates.length;
    const compiler = createCompiler(idxOfState);
    const found = forge ? FORGING_SHARE : 0;
    const clock = { ranOut: false };
    const build = (first, end, movesOf) => {
      for (let i = first; i < end; i++) {
        clock.ranOut = clock.ranOut || late(i);
        if (clock.ranOut) return void 0;
        const key = allStates[i];
        const wrong2 = compiler.add(i, key, goalKeys.has(key) ? [] : movesOf(decodeState(key), i));
        if (wrong2) return wrong2;
        if (report && i % PROGRESS_STRIDE === 0) report({ phase: "actions", done: found * N + (1 - found) * i, total: N });
      }
      return void 0;
    };
    let wrong = build(0, unforgedCount, (s, i) => {
      const locking = forging[i];
      forging[i] = void 0;
      return locking ? [...actionsOf(s), ...locking] : actionsOf(s);
    });
    for (const c of classes) wrong ??= build(c.first, c.end, c.actionsOf);
    if (brickAt >= 0) {
      wrong ??= build(brickAt, N, () => restartOnly ?? []);
    }
    if (wrong) return fail(wrong);
    if (clock.ranOut) return tooSlow();
    const { compiled, cheapestAction, widestOffer } = compiler.result();
    report?.({ phase: "actions", done: N, total: N });
    const isGoalIdx = new Uint8Array(N);
    const finishCost = new Float64Array(N);
    for (const k of goalKeys) {
      const gi = idxOfState.get(k);
      if (gi !== void 0) {
        isGoalIdx[gi] = 1;
        finishCost[gi] = forgedFill.get(k) ?? fillCostOf(decodeState(k));
      }
    }
    const canRestart = opts.restartCost !== void 0;
    const canReachPushForward = prob1(N, compiled, isGoalIdx, false);
    const canReach = canRestart ? prob1(N, compiled, isGoalIdx, true) : canReachPushForward;
    return {
      rarities,
      allStates,
      goalKeys,
      goalKey,
      magicGoalKey,
      idxOfState,
      N,
      compiled,
      cheapestAction,
      widestOffer,
      isGoalIdx,
      finishCost,
      canRestart,
      canReachPushForward,
      canReach,
      landingsOf
    };
  }
  function prob1(N, compiled, isGoalIdx, withRestart) {
    const inS = new Uint8Array(N).fill(1);
    const reachable = new Uint8Array(N);
    for (let round = 0; round < N; round++) {
      reachable.fill(0);
      for (let i = 0; i < N; i++) if (isGoalIdx[i] === 1 && inS[i] === 1) reachable[i] = 1;
      for (let changed = true; changed; ) {
        changed = false;
        for (let i = 0; i < N; i++) {
          if (reachable[i] === 1 || inS[i] !== 1) continue;
          for (const act of compiled[i]) {
            if (act.isRestart && !withRestart) continue;
            let escapes = false;
            let touches = false;
            for (let j = 0; j < act.to.length; j++) {
              const to = act.to[j];
              if (inS[to] !== 1) {
                escapes = true;
                break;
              }
              if (reachable[to] === 1) touches = true;
            }
            if (!escapes && touches) {
              reachable[i] = 1;
              changed = true;
              break;
            }
          }
        }
      }
      let shrank = false;
      for (let i = 0; i < N; i++) {
        if (inS[i] === 1 && reachable[i] !== 1) {
          inS[i] = 0;
          shrank = true;
        }
      }
      if (!shrank) break;
    }
    return inS;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovLoop.ts
  var TABLE_STATES = 200;
  var CLOCK_EVERY = 32;
  function eliminate(chain, loop, at, c, q, late) {
    const m = loop.length;
    loop.forEach((i, r) => {
      at[i] = r;
    });
    const e = { out: new Float64Array(m), paid: new Float64Array(m), over: new Float64Array(m) };
    const x = new Float64Array(m);
    const y = new Float64Array(m);
    if (m <= TABLE_STATES) {
      const P = new Float64Array(m * m);
      for (let r = 0; r < m; r++) readRow(chain, loop[r], r, at, c, q, e, (col, p) => {
        P[r * m + col] = P[r * m + col] + p;
      });
      solveTable(P, m, e, x, y);
    } else if (!solveSparse(chain, loop, at, c, q, e, x, y, late)) return false;
    for (let r = 0; r < m; r++) {
      const i = loop[r];
      at[i] = -1;
      c[i] = x[r];
      q[i] = y[r];
    }
    return true;
  }
  function readRow(chain, i, r, at, c, q, e, inside) {
    const to = chain.to[i];
    const prob = chain.prob[i];
    let out = 0;
    let paid = chain.cost[i];
    let over = 0;
    for (let j = 0; j < to.length; j++) {
      const t = to[j];
      const p = prob[j];
      if (p <= 0 || t === i) continue;
      const col = at[t];
      if (col >= 0) {
        inside(col, p);
        continue;
      }
      out += p;
      paid += p * c[t];
      over += p * q[t];
    }
    e.out[r] = out;
    e.paid[r] = paid;
    e.over[r] = over;
  }
  function inherit(e, r, k, f) {
    e.out[r] = e.out[r] + f * e.out[k];
    e.paid[r] = e.paid[r] + f * e.paid[k];
    e.over[r] = e.over[r] + f * e.over[k];
  }
  function solveTable(P, m, e, x, y) {
    const leave = new Float64Array(m);
    for (let k = m - 1; k >= 0; k--) {
      const kk = k * m;
      let s = e.out[k];
      for (let j = 0; j < k; j++) s += P[kk + j];
      leave[k] = s;
      if (s <= 0) continue;
      for (let r = 0; r < k; r++) {
        const rr = r * m;
        const f = P[rr + k] / s;
        if (f === 0) continue;
        for (let j = 0; j < k; j++) P[rr + j] = P[rr + j] + f * P[kk + j];
        inherit(e, r, k, f);
      }
    }
    for (let k = 0; k < m; k++) {
      if (leave[k] <= 0) {
        x[k] = Infinity;
        y[k] = 1;
        continue;
      }
      let paid = e.paid[k];
      let over = e.over[k];
      for (let j = 0; j < k; j++) {
        const p = P[k * m + j];
        if (p > 0) {
          paid += p * x[j];
          over += p * y[j];
        }
      }
      x[k] = paid / leave[k];
      y[k] = over / leave[k];
    }
  }
  function solveSparse(chain, loop, at, c, q, e, x, y, late) {
    const m = loop.length;
    const cols = new Array(m);
    const vals = new Array(m);
    const len = new Int32Array(m);
    const into = Array.from({ length: m }, () => []);
    const ways = new Int32Array(m);
    const pos = new Int32Array(m).fill(-1);
    const unmark = (r) => {
      for (let j = 0; j < len[r]; j++) pos[cols[r][j]] = -1;
    };
    for (let r = 0; r < m; r++) {
      const width = chain.to[loop[r]].length;
      const cc = cols[r] = new Int32Array(width);
      const vv = vals[r] = new Float64Array(width);
      let n = 0;
      readRow(chain, loop[r], r, at, c, q, e, (col, p) => {
        const h = pos[col];
        if (h >= 0) {
          vv[h] = vv[h] + p;
          return;
        }
        pos[col] = n;
        cc[n] = col;
        vv[n++] = p;
        into[col].push(r);
        ways[col] = ways[col] + 1;
      });
      len[r] = n;
      unmark(r);
    }
    const degree = (k) => ways[k] * len[k];
    const heap = new LowestFirst();
    for (let k = 0; k < m; k++) heap.push(degree(k), k);
    const gone = new Uint8Array(m);
    const leave = new Float64Array(m);
    const order = [];
    while (heap.size > 0) {
      const was = heap.lowest;
      const k = heap.pop();
      const now = degree(k);
      if (now > was) {
        heap.push(now, k);
        continue;
      }
      const left = m - order.length;
      if (left > 1 && now * 4 > left * left) {
        heap.push(now, k);
        break;
      }
      if (order.length % CLOCK_EVERY === 0 && late()) return false;
      gone[k] = 1;
      order.push(k);
      const ck = cols[k];
      const vk = vals[k];
      const lk = len[k];
      let s = e.out[k];
      for (let j = 0; j < lk; j++) {
        s += vk[j];
        ways[ck[j]] = ways[ck[j]] - 1;
      }
      leave[k] = s;
      if (s <= 0) continue;
      for (const r of into[k]) {
        if (gone[r] === 1) continue;
        let n = len[r];
        if (cols[r].length < n + lk) {
          const room = Math.max(n + lk, 2 * n);
          const [cc, vv] = [new Int32Array(room), new Float64Array(room)];
          cc.set(cols[r].subarray(0, n));
          vv.set(vals[r].subarray(0, n));
          cols[r] = cc;
          vals[r] = vv;
        }
        const cr = cols[r];
        const vr = vals[r];
        for (let j = 0; j < n; j++) pos[cr[j]] = j;
        const here = pos[k];
        const f = vr[here] / s;
        pos[k] = -1;
        n--;
        if (here !== n) {
          cr[here] = cr[n];
          vr[here] = vr[n];
          pos[cr[n]] = here;
        }
        for (let j = 0; j < lk; j++) {
          const t = ck[j];
          if (t === r) continue;
          const h = pos[t];
          if (h >= 0) {
            vr[h] = vr[h] + f * vk[j];
            continue;
          }
          pos[t] = n;
          cr[n] = t;
          vr[n++] = f * vk[j];
          into[t].push(r);
          ways[t] = ways[t] + 1;
        }
        len[r] = n;
        unmark(r);
        inherit(e, r, k, f);
      }
    }
    const core = [];
    for (let k = 0; k < m; k++) if (gone[k] === 0) {
      pos[k] = core.length;
      core.push(k);
    }
    const w = core.length;
    if (w > 0) {
      const P = new Float64Array(w * w);
      core.forEach((k, r) => {
        for (let j = 0; j < len[k]; j++) P[r * w + pos[cols[k][j]]] = vals[k][j];
      });
      const of = (all) => Float64Array.from(core, (k) => all[k]);
      const [cx, cy] = [new Float64Array(w), new Float64Array(w)];
      solveTable(P, w, { out: of(e.out), paid: of(e.paid), over: of(e.over) }, cx, cy);
      core.forEach((k, r) => {
        x[k] = cx[r];
        y[k] = cy[r];
      });
    }
    for (let o = order.length - 1; o >= 0; o--) {
      const k = order[o];
      if (leave[k] <= 0) {
        x[k] = Infinity;
        y[k] = 1;
        continue;
      }
      let paid = e.paid[k];
      let over = e.over[k];
      for (let j = 0; j < len[k]; j++) {
        const t = cols[k][j];
        paid += vals[k][j] * x[t];
        over += vals[k][j] * y[t];
      }
      x[k] = paid / leave[k];
      y[k] = over / leave[k];
    }
    return true;
  }
  var LowestFirst = class {
    constructor() {
      this.keys = [];
      this.ids = [];
    }
    get size() {
      return this.keys.length;
    }
    get lowest() {
      return this.keys[0];
    }
    push(key, id) {
      let i = this.keys.length;
      while (i > 0) {
        const up = i - 1 >> 1;
        if (this.keys[up] <= key) break;
        this.put(i, this.keys[up], this.ids[up]);
        i = up;
      }
      this.put(i, key, id);
    }
    pop() {
      const top = this.ids[0];
      const key = this.keys.pop();
      const id = this.ids.pop();
      const n = this.keys.length;
      if (n === 0) return top;
      let i = 0;
      for (; ; ) {
        let down = 2 * i + 1;
        if (down >= n) break;
        if (down + 1 < n && this.keys[down + 1] < this.keys[down]) down++;
        if (this.keys[down] >= key) break;
        this.put(i, this.keys[down], this.ids[down]);
        i = down;
      }
      this.put(i, key, id);
      return top;
    }
    put(i, key, id) {
      this.keys[i] = key;
      this.ids[i] = id;
    }
  };

  // ../dboire9/poe2_htc/packages/optimizer/src/markovChain.ts
  var LOOP_MAX_STATES = 3e4;
  var isCheaper = (cost, held) => cost < held * (1 - 1e-12);
  function solveChain(chain, c, q, limits) {
    if (limits.late()) return false;
    const { n, isTerm, to, prob } = chain;
    const seen = new Int32Array(n).fill(-1);
    const low = new Int32Array(n);
    const open = new Uint8Array(n);
    const next = new Int32Array(n);
    const at = new Int32Array(n).fill(-1);
    const stack = [];
    const path = [];
    let met = 0;
    const meet = (i) => {
      seen[i] = low[i] = met++;
      open[i] = 1;
      stack.push(i);
      path.push(i);
    };
    for (let root = 0; root < n; root++) {
      if (isTerm[root] === 1 || seen[root] !== -1) continue;
      meet(root);
      while (path.length > 0) {
        const v = path[path.length - 1];
        const e = next[v];
        if (e < to[v].length) {
          next[v] = e + 1;
          const w = to[v][e];
          if (isTerm[w] === 1 || prob[v][e] <= 0) continue;
          if (seen[w] === -1) meet(w);
          else if (open[w] === 1 && seen[w] < low[v]) low[v] = seen[w];
          continue;
        }
        path.pop();
        const parent = path[path.length - 1];
        if (parent !== void 0 && low[v] < low[parent]) low[parent] = low[v];
        if (low[v] !== seen[v]) continue;
        const loop = stack.splice(stack.lastIndexOf(v));
        for (const i of loop) open[i] = 0;
        if (loop.length > 32 && limits.late()) return false;
        const ok = loop.length <= LOOP_MAX_STATES ? eliminate(chain, loop, at, c, q, limits.late) : sweep(chain, loop, c, q, limits);
        if (!ok) return false;
      }
    }
    return true;
  }
  function sweep(chain, loop, c, q, limits) {
    const { to, prob, cost } = chain;
    for (const i of loop) {
      c[i] = 0;
      q[i] = 0;
    }
    for (let pass = 0; pass < limits.sweeps; pass++) {
      if (pass % 64 === 63 && limits.late()) return false;
      let moved = 0;
      for (const i of loop) {
        let x = cost[i];
        let y = 0;
        let s = 0;
        for (let j = 0; j < to[i].length; j++) {
          const t = to[i][j];
          const p = prob[i][j];
          if (p <= 0 || t === i) continue;
          s += p;
          x += p * c[t];
          y += p * q[t];
        }
        x /= s;
        y /= s;
        moved = Math.max(moved, Math.abs(x - c[i]), Math.abs(y - q[i]));
        c[i] = x;
        q[i] = y;
      }
      if (moved <= limits.tol) return true;
    }
    return false;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovSeed.ts
  function projectPlan(seed2, positions, keys) {
    const at = new Map(seed2.keys.map((k, j) => [k, j]));
    const name = (ids) => [...ids].sort().join(",");
    const theirs = new Map(seed2.positions.map((ids, j) => [name(ids), j]));
    const to = positions.map((ids) => theirs.get(name(ids)) ?? -1);
    const remap = (mask) => {
      let m = 0;
      for (let p = 0; p < to.length; p++) {
        if (!has(mask, p)) continue;
        if (to[p] < 0) return void 0;
        m |= bit(to[p]);
      }
      return m;
    };
    return (i) => {
      const s = decodeState(keys[i]);
      if (s.flagged !== FLAG_NONE) return void 0;
      const present = remap(s.present);
      const blocked = remap(s.blocked);
      if (present === void 0 || blocked === void 0) return void 0;
      const fp = s.forge === void 0 ? 0 : s.forge.fp < 0 ? void 0 : remap(s.forge.fp);
      if (fp === void 0) return void 0;
      const plain = encodeState(present, blocked, s.jp, s.js, FLAG_NONE, s.rarity);
      const j = at.get(s.forge === void 0 ? plain : forgedKey(plain, { fp, fjp: s.forge.fjp, fjs: s.forge.fjs }));
      const a = j === void 0 ? -1 : seed2.act[j];
      return a < 0 ? void 0 : seed2.actions[a];
    };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovOffer.ts
  function offerValuer(V, widestOffer) {
    const scratch = new Float64Array(widestOffer);
    const last = { throw: 0, bar: { prefix: Infinity, suffix: Infinity } };
    const powOffer = (x, m) => m === 3 ? x * x * x : x ** m;
    const worth = new Float64Array(widestOffer);
    const ofSide = new Float64Array(widestOffer);
    const keepOfHands = (a, { cards, p, sides }, w, splitTies) => {
      const K = a.to.length;
      for (let j = 0; j < K; j++) {
        worth[j] = V[a.to[j]];
        w[j] = 0;
      }
      last.throw = 0;
      last.bar.prefix = last.bar.suffix = Infinity;
      let value = 0;
      for (const { side, from, to, chance } of sides) {
        for (let j = 0; j < K; j++) ofSide[j] = 0;
        let fresh = 0;
        for (let h = from; h < to; h++) {
          const x = cards[3 * h];
          const y = cards[3 * h + 1];
          const z = cards[3 * h + 2];
          let best = x;
          let v = worth[x];
          if (worth[y] < v || worth[y] === v && y < best) {
            best = y;
            v = worth[y];
          }
          if (worth[z] < v || worth[z] === v && z < best) {
            best = z;
            v = worth[z];
          }
          fresh += p[h] * v;
          if (splitTies) {
            const n = (worth[x] === v ? 1 : 0) + (worth[y] === v ? 1 : 0) + (worth[z] === v ? 1 : 0);
            if (worth[x] === v) ofSide[x] += p[h] / n;
            if (worth[y] === v) ofSide[y] += p[h] / n;
            if (worth[z] === v) ofSide[z] += p[h] / n;
          } else ofSide[best] += p[h];
        }
        let thrown = 0;
        let bar = Infinity;
        if (a.rerollCost !== Infinity) {
          bar = fresh / chance + a.rerollCost;
          for (let j = 0; j < K; j++) if (worth[j] > bar) thrown += ofSide[j];
          if (thrown > 0) last.bar[side] = bar;
        }
        if (thrown === 0) {
          value += fresh;
          for (let j = 0; j < K; j++) w[j] += ofSide[j];
          continue;
        }
        last.throw += thrown;
        value += thrown * a.rerollCost;
        for (let j = 0; j < K; j++) {
          const q = (worth[j] > bar ? 0 : ofSide[j]) + thrown / chance * ofSide[j];
          w[j] += q;
          if (q > 0) value += q * worth[j];
        }
      }
      return value;
    };
    const keepWeights = (a, w, fromStart = false, splitTies = false) => {
      const K = a.to.length;
      if (a.hands !== void 0) return keepOfHands(a, a.hands, w, splitTies);
      const order = a.order;
      if (fromStart) for (let j = 0; j < K; j++) order[j] = j;
      for (let j = 1; j < K; j++) {
        const cur = order[j];
        const cv = V[a.to[cur]];
        let q = j - 1;
        while (q >= 0 && V[a.to[order[q]]] > cv) {
          order[q + 1] = order[q];
          q--;
        }
        order[q + 1] = cur;
      }
      let tail = 0;
      for (let j = 0; j < K; j++) tail += a.prob[j];
      let tailPow = powOffer(tail, a.offer);
      let fresh = 0;
      for (let j = 0; j < K; j++) {
        const idx = order[j];
        tail -= a.prob[idx];
        const nextPow = tail <= 0 ? 0 : powOffer(tail, a.offer);
        w[idx] = tailPow - nextPow;
        fresh += V[a.to[idx]] * w[idx];
        tailPow = nextPow;
      }
      if (splitTies) {
        for (let j = 0; j < K; ) {
          const v = V[a.to[order[j]]];
          let e = j + 1;
          while (e < K && V[a.to[order[e]]] === v) e++;
          if (e - j > 1) {
            let kept2 = 0;
            let drawn = 0;
            for (let q = j; q < e; q++) {
              kept2 += w[order[q]];
              drawn += a.prob[order[q]];
            }
            if (drawn > 0) for (let q = j; q < e; q++) w[order[q]] = kept2 * (a.prob[order[q]] / drawn);
          }
          j = e;
        }
      }
      last.throw = 0;
      last.bar.prefix = last.bar.suffix = Infinity;
      if (a.rerollCost === Infinity) return fresh;
      const bar = fresh + a.rerollCost;
      last.bar.prefix = last.bar.suffix = bar;
      let thrown = 0;
      for (let j = 0; j < K; j++) if (V[a.to[j]] > bar) thrown += w[j];
      if (thrown === 0) return fresh;
      let kept = 0;
      for (let j = 0; j < K; j++) {
        const v = V[a.to[j]];
        w[j] = (v > bar ? 0 : w[j]) + thrown * w[j];
        kept += w[j] * v;
      }
      last.throw = thrown;
      return kept + thrown * a.rerollCost;
    };
    const offerValue = (a) => a.cost + keepWeights(a, scratch);
    const valueOf = (a) => {
      if (a.offer > 1) return offerValue(a);
      if (a.selfProb >= 1 - 1e-12) return Infinity;
      let s = 0;
      for (let j = 0; j < a.to.length; j++) s += a.prob[j] * V[a.to[j]];
      return (a.cost + s) / (1 - a.selfProb);
    };
    return { keepWeights, valueOf, scratch, last };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovSolve.ts
  function solveLattice(p, l, opts, fail, plan2) {
    const { list, idsOf, restartKey } = p;
    const {
      N,
      allStates,
      canReach,
      canReachPushForward,
      canRestart,
      cheapestAction,
      compiled,
      finishCost,
      idxOfState,
      isGoalIdx,
      widestOffer
    } = l;
    const report = opts.onProgress;
    const scaleAware = Number.isFinite(cheapestAction) && cheapestAction > 0;
    const tol = opts.tolerance ?? (scaleAware ? cheapestAction / 1e3 : 1e-9);
    const maxIters = opts.maxIters ?? 1e5;
    const maxRounds = opts.maxRounds ?? 200;
    const ROUNDS = 10;
    const V = new Float64Array(N);
    const seedGoals = () => {
      for (let i = 0; i < N; i++) if (isGoalIdx[i] === 1) V[i] = finishCost[i];
    };
    seedGoals();
    for (let i = 0; i < N; i++) if (canReachPushForward[i] !== 1) V[i] = Infinity;
    if (plan2) V.set(plan2.costs);
    const offers = offerValuer(V, widestOffer);
    const { keepWeights, valueOf, last } = offers;
    const began = Date.now();
    const deadline = opts.maxMillis === void 0 ? Infinity : began + opts.maxMillis;
    const DEADLINE_CHECK = 32;
    const late = () => deadline !== Infinity && Date.now() > deadline;
    const SETTLED = 1e-9;
    let lastPermille = -1;
    const emitSolve = (permille) => {
      if (!report || permille <= lastPermille) return;
      lastPermille = permille;
      report({ phase: "solve", done: permille, total: 1e3 });
    };
    const forgedInA = new Uint8Array(N);
    if (canRestart) {
      for (let i = 0; i < N; i++) if (isGoalIdx[i] !== 1 && forgeSuffixOf(allStates[i]) !== "") forgedInA[i] = 1;
    }
    const iterate = (withRestart, pLo, pHi) => {
      let decades = 0;
      let byClock = 0;
      for (let iter = 0; iter < maxIters; iter++) {
        if (deadline !== Infinity && iter % DEADLINE_CHECK === 0) {
          const now = Date.now();
          if (now > deadline) return false;
          byClock = (now - began) / (deadline - began);
        }
        let delta = 0;
        for (let i = 0; i < N; i++) {
          if (isGoalIdx[i] === 1) continue;
          if ((withRestart ? canReach[i] : canReachPushForward[i]) !== 1) continue;
          if (!withRestart && forgedInA[i] === 1) continue;
          const acts = compiled[i];
          let best = Infinity;
          for (let k = 0; k < acts.length; k++) {
            const a = acts[k];
            if (a.isRestart && !withRestart) continue;
            const v = valueOf(a);
            if (v < best) best = v;
          }
          if (!Number.isFinite(best)) continue;
          const prev = V[i];
          V[i] = best;
          const d = Math.abs(best - prev);
          if (d > delta) delta = d;
        }
        if (delta <= tol) return true;
        if (report) {
          const remaining = Math.log10(Math.max(delta, tol) / tol);
          if (iter === 0) decades = remaining;
          const byResidual = decades > 0 ? (decades - remaining) / decades : 0;
          const byBudget = (iter + 1) / maxIters;
          emitSolve(Math.round(pLo + Math.max(byResidual, byBudget, byClock) * (pHi - pLo)));
        }
      }
      return false;
    };
    let costed = false;
    const evaluateClosedForm = (pol, evalCap) => {
      const wTo = new Array(N);
      const wPr = new Array(N);
      const moveCost = new Float64Array(N);
      const isTerm = new Uint8Array(N);
      const cOf = new Float64Array(N);
      const qOf2 = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        if (isGoalIdx[i] === 1) {
          isTerm[i] = 1;
          cOf[i] = finishCost[i];
          continue;
        }
        if (canReach[i] !== 1) {
          isTerm[i] = 1;
          continue;
        }
        const k = pol[i];
        if (k < 0) {
          isTerm[i] = 1;
          cOf[i] = Infinity;
          continue;
        }
        const a = compiled[i][k];
        if (a.isRestart) {
          isTerm[i] = 1;
          cOf[i] = a.cost;
          qOf2[i] = 1;
          continue;
        }
        if (a.offer <= 1) {
          wTo[i] = a.to;
          wPr[i] = a.prob;
          moveCost[i] = a.cost;
        } else {
          const w = new Float64Array(a.to.length);
          keepWeights(a, w, true);
          wTo[i] = a.to;
          wPr[i] = w;
          moveCost[i] = a.cost + (last.throw > 0 ? last.throw * a.rerollCost : 0);
        }
      }
      const settled = solveChain({ n: N, isTerm, to: wTo, prob: wPr, cost: moveCost }, cOf, qOf2, {
        tol,
        sweeps: Math.min(evalCap ?? maxIters, maxIters),
        late
      });
      if (!settled) return false;
      const si = idxOfState.get(restartKey);
      const qs = qOf2[si];
      if (!(qs < 1)) return false;
      const lambda = cOf[si] / (1 - qs);
      if (!Number.isFinite(lambda)) return false;
      for (let i = 0; i < N; i++) {
        if (isGoalIdx[i] === 1) {
          V[i] = finishCost[i];
          continue;
        }
        if (canReach[i] !== 1) continue;
        V[i] = cOf[i] + qOf2[i] * lambda;
      }
      costed = true;
      return true;
    };
    const heuristicPolicy = () => {
      const level = new Int32Array(N).fill(-1);
      const queue = [];
      for (let i = 0; i < N; i++) if (isGoalIdx[i] === 1) {
        level[i] = 0;
        queue.push(i);
      }
      const preds = Array.from({ length: N }, () => []);
      for (let i = 0; i < N; i++) {
        for (const a of compiled[i] ?? []) {
          if (a.isRestart) continue;
          for (let j = 0; j < a.to.length; j++) preds[a.to[j]].push(i);
        }
      }
      for (let head = 0; head < queue.length; head++) {
        const t = queue[head];
        for (const from of preds[t]) if (level[from] === -1) {
          level[from] = level[t] + 1;
          queue.push(from);
        }
      }
      const startLevel = level[idxOfState.get(restartKey)] ?? -1;
      const pol = new Int32Array(N).fill(-1);
      for (let i = 0; i < N; i++) {
        if (isGoalIdx[i] === 1 || canReach[i] !== 1) continue;
        const acts = compiled[i];
        let bestK = -1, bestP = -1, bestCost = Infinity, restartK = -1;
        for (let k = 0; k < acts.length; k++) {
          const a = acts[k];
          if (a.isRestart) {
            restartK = k;
            continue;
          }
          const mine = level[i];
          let progress = 0;
          for (let j = 0; j < a.to.length; j++) {
            const lt = level[a.to[j]];
            if (lt !== -1 && (mine === -1 || lt < mine)) progress += a.prob[j];
          }
          if (progress > bestP || progress === bestP && a.cost < bestCost) {
            bestP = progress;
            bestCost = a.cost;
            bestK = k;
          }
        }
        const worthContinuing = bestP > 0 && level[i] !== -1 && startLevel !== -1 && level[i] <= startLevel;
        pol[i] = worthContinuing ? bestK : restartK >= 0 ? restartK : bestK;
      }
      return pol;
    };
    const surePolicy = () => {
      const pol = new Int32Array(N).fill(-1);
      const level = new Int32Array(N).fill(-1);
      const preds = Array.from({ length: N }, () => []);
      const safe = (a) => !a.isRestart && a.to.every((t, j) => a.prob[j] <= 0 || canReachPushForward[t] === 1);
      for (let i = 0; i < N; i++) {
        if (isGoalIdx[i] === 1 || canReachPushForward[i] !== 1) continue;
        for (const a of compiled[i]) if (safe(a)) {
          for (let j = 0; j < a.to.length; j++) if (a.prob[j] > 0) preds[a.to[j]].push(i);
        }
      }
      const queue = [];
      for (let i = 0; i < N; i++) if (isGoalIdx[i] === 1) {
        level[i] = 0;
        queue.push(i);
      }
      for (let head = 0; head < queue.length; head++) {
        const t = queue[head];
        for (const from of preds[t]) if (level[from] === -1) {
          level[from] = level[t] + 1;
          queue.push(from);
        }
      }
      for (let i = 0; i < N; i++) {
        if (isGoalIdx[i] === 1 || level[i] < 0) continue;
        let best = Infinity;
        compiled[i].forEach((a, k) => {
          if (!safe(a)) return;
          let closer = 0;
          for (let j = 0; j < a.to.length; j++) if (level[a.to[j]] < level[i]) closer += a.prob[j];
          if (closer > 0 && (pol[i] < 0 || a.cost / closer < best)) {
            best = a.cost / closer;
            pol[i] = k;
          }
        });
      }
      return pol;
    };
    const SWEEPS_DOWN = 10;
    const sweepDown = (pol) => {
      for (let i = 0; i < N; i++) {
        if (isGoalIdx[i] === 1 || canReach[i] !== 1) continue;
        const acts = compiled[i];
        let best = V[i];
        for (let k = 0; k < acts.length; k++) {
          const v = valueOf(acts[k]);
          if (isCheaper(v, best)) {
            best = v;
            pol[i] = k;
          }
        }
        V[i] = best;
      }
    };
    const iteratePolicy = (pLo, pHi, seedPol2, evalCap) => {
      const pol = seedPol2 ?? new Int32Array(N).fill(-1);
      let evaluated = 0;
      let settled = false;
      if (seedPol2) {
        settled = evaluateClosedForm(pol, evalCap);
        if (!settled) return false;
      }
      for (let round = 0; round < maxRounds; round++) {
        let changed = 0;
        for (let i = 0; i < N; i++) {
          if (isGoalIdx[i] === 1 || canReach[i] !== 1) continue;
          const acts = compiled[i];
          let best = Infinity, bestK = -1;
          for (let k = 0; k < acts.length; k++) {
            const v = valueOf(acts[k]);
            if (v < best) {
              best = v;
              bestK = k;
            }
          }
          const held = pol[i];
          if (bestK !== held && (held < 0 || isCheaper(best, valueOf(acts[held])))) {
            pol[i] = bestK;
            changed++;
          } else if (!opts.iterativeEval && best < V[i] * (1 - SETTLED)) changed++;
        }
        if (round > 0 && changed === 0 && settled) return true;
        if (!canRestart && !opts.iterativeEval) for (let k = 0; k < SWEEPS_DOWN && !late(); k++) sweepDown(pol);
        if (!opts.iterativeEval) {
          settled = evaluateClosedForm(pol, evalCap);
          if (!settled) return false;
          emitSolve(Math.round(pLo + Math.min(0.98, (round + 1) / ROUNDS) * (pHi - pLo)));
          continue;
        }
        settled = false;
        for (let k = 0; k < maxIters; k++) {
          if (deadline !== Infinity && evaluated % DEADLINE_CHECK === 0 && Date.now() > deadline) return false;
          evaluated++;
          let delta = 0;
          for (let i = 0; i < N; i++) {
            if (isGoalIdx[i] === 1 || canReach[i] !== 1) continue;
            const kk = pol[i];
            if (kk < 0) continue;
            const next = valueOf(compiled[i][kk]);
            if (!Number.isFinite(next)) continue;
            const d = Math.abs(next - V[i]);
            V[i] = next;
            if (d > delta) delta = d;
          }
          if (delta <= tol) {
            settled = true;
            break;
          }
        }
        emitSolve(Math.round(pLo + Math.min(0.98, round / ROUNDS) * (pHi - pLo)));
      }
      return false;
    };
    const seededPolicy = (seed2) => {
      const pol = heuristicPolicy();
      const moveAt = projectPlan(seed2, list.map(idsOf), allStates);
      for (let i = 0; i < N; i++) {
        if (isGoalIdx[i] === 1 || canReach[i] !== 1) continue;
        const m = moveAt(i);
        if (!m) {
          if (forgeSuffixOf(allStates[i]) !== "") {
            const r = compiled[i].findIndex((a) => a.isRestart);
            if (r >= 0) pol[i] = r;
          }
          continue;
        }
        const want = JSON.stringify(m);
        const k = compiled[i].findIndex((a) => JSON.stringify(a.def.action) === want);
        if (k >= 0) pol[i] = k;
      }
      return pol;
    };
    const guess = () => {
      if (canRestart && opts.seedFrom) return seededPolicy(opts.seedFrom);
      if (opts.heuristicSeed === false) return void 0;
      return canRestart ? heuristicPolicy() : surePolicy();
    };
    const seedPol = plan2?.moves ?? (opts.solver === "policy" && !opts.iterativeEval ? guess() : void 0);
    const fastSeeded = seedPol ? iteratePolicy(0, 1e3, seedPol, 2e4) : false;
    if (plan2 && !costed) return fail("the plan it started from could not be costed");
    let converged;
    let bound;
    if (fastSeeded) {
      converged = true;
      bound = "exact";
      emitSolve(1e3);
    } else if (costed && (plan2 || late())) {
      converged = false;
      bound = "upper";
      emitSolve(1e3);
    } else {
      V.fill(0);
      seedGoals();
      for (let i = 0; i < N; i++) if (canReachPushForward[i] !== 1 || forgedInA[i] === 1) V[i] = Infinity;
      const seedConverged = iterate(false, 0, canRestart ? 500 : 1e3);
      converged = seedConverged;
      bound = seedConverged ? "exact" : "lower";
      if (canRestart) {
        if (!seedConverged) {
          return fail(deadline === Infinity ? "this craft needs more value-iteration sweeps than the solver allows \u2014 the step routes still cover it" : "the solver stopped before it could put a number on this craft \u2014 raise Search effort and try again (the rarest crafts need the longest setting)", { stoppedEarly: true });
        }
        const startsStuck = !Number.isFinite(V[idxOfState.get(restartKey)]);
        const seed2 = startsStuck ? heuristicPolicy() : void 0;
        if (seed2 && opts.solver !== "policy" && !evaluateClosedForm(seed2)) {
          return fail(opts.policy ? "no route reaches this target with the currencies you have \u2014 allow more and try again" : "no policy reaches the target");
        }
        converged = opts.solver === "policy" ? iteratePolicy(500, 1e3, seed2) : iterate(true, 500, 1e3);
        bound = converged ? "exact" : "upper";
      }
      emitSolve(1e3);
    }
    return { V, converged, bound, offers };
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/denseSolve.ts
  function solveDenseInPlace(A, m, rhs) {
    for (let k = 0; k < m; k++) {
      let p = k;
      for (let r = k + 1; r < m; r++) if (Math.abs(A[r * m + k]) > Math.abs(A[p * m + k])) p = r;
      if (!(Math.abs(A[p * m + k]) > 1e-300)) return false;
      if (p !== k) {
        for (let col = k; col < m; col++) {
          const x = A[k * m + col];
          A[k * m + col] = A[p * m + col];
          A[p * m + col] = x;
        }
        for (const b of rhs) {
          const x = b[k];
          b[k] = b[p];
          b[p] = x;
        }
      }
      const pivot = A[k * m + k];
      for (let r = k + 1; r < m; r++) {
        const f = A[r * m + k] / pivot;
        if (f === 0) continue;
        for (let col = k; col < m; col++) A[r * m + col] = A[r * m + col] - f * A[k * m + col];
        for (const b of rhs) b[r] = b[r] - f * b[k];
      }
    }
    for (let r = m - 1; r >= 0; r--) {
      for (const b of rhs) {
        let x = b[r];
        for (let col = r + 1; col < m; col++) x -= A[r * m + col] * b[col];
        b[r] = x / A[r * m + r];
        if (!Number.isFinite(b[r])) return false;
      }
    }
    return true;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovUses.ts
  var DENSE_MAX = 1e3;
  var SWEEP_TOL = 1e-13;
  var SWEEP_CAP = 1e6;
  function markovVisits(table, opts = {}) {
    const denseMax = opts.denseMax ?? DENSE_MAX;
    const n = table.keys.length;
    const start = table.restartIdx;
    const { act, actions, outStart, outTo, outProb, goal } = table;
    const isRestartIdx = (i) => act[i] >= 0 && actions[act[i]].currency === "restart";
    const terminal = (i) => goal[i] === 1 || isRestartIdx(i);
    const reached = new Uint8Array(n);
    const order = [];
    reached[start] = 1;
    for (const stack = [start]; stack.length > 0; ) {
      const i = stack.pop();
      order.push(i);
      if (terminal(i)) continue;
      if (act[i] < 0) return void 0;
      for (let o = outStart[i]; o < outStart[i + 1]; o++) {
        const j = outTo[o];
        if (reached[j] === 0) {
          reached[j] = 1;
          stack.push(j);
        }
      }
    }
    const index = new Int32Array(n).fill(-1);
    const low = new Int32Array(n);
    const onStack = new Uint8Array(n);
    const sccStack = [];
    const pieces = [];
    let counter = 0;
    for (const root of order) {
      if (terminal(root) || index[root] !== -1) continue;
      const work = [[root, outStart[root]]];
      index[root] = low[root] = counter++;
      sccStack.push(root);
      onStack[root] = 1;
      while (work.length > 0) {
        const top = work[work.length - 1];
        const v = top[0];
        if (top[1] < outStart[v + 1]) {
          const w = outTo[top[1]++];
          if (w === v || terminal(w)) continue;
          if (index[w] === -1) {
            index[w] = low[w] = counter++;
            sccStack.push(w);
            onStack[w] = 1;
            work.push([w, outStart[w]]);
          } else if (onStack[w] === 1) low[v] = Math.min(low[v], index[w]);
          continue;
        }
        work.pop();
        if (work.length > 0) {
          const u = work[work.length - 1][0];
          low[u] = Math.min(low[u], low[v]);
        }
        if (low[v] === index[v]) {
          const piece = [];
          let w;
          do {
            w = sccStack.pop();
            onStack[w] = 0;
            piece.push(w);
          } while (w !== v);
          pieces.push(piece);
        }
      }
    }
    const inflow = new Float64Array(n);
    inflow[start] = 1;
    const x = new Float64Array(n);
    const inPiece = new Int32Array(n).fill(-1);
    for (let p = pieces.length - 1; p >= 0; p--) {
      const piece = pieces[p];
      const m = piece.length;
      for (let r = 0; r < m; r++) inPiece[piece[r]] = r;
      if (m === 1) {
        const i = piece[0];
        let self2 = 0;
        for (let o = outStart[i]; o < outStart[i + 1]; o++) if (outTo[o] === i) self2 += outProb[o];
        if (!(1 - self2 > 1e-12)) return void 0;
        x[i] = inflow[i] / (1 - self2);
      } else if (m <= denseMax) {
        const A = new Float64Array(m * m);
        const b = new Float64Array(m);
        for (let r = 0; r < m; r++) {
          A[r * m + r] = 1;
          b[r] = inflow[piece[r]];
        }
        for (let c = 0; c < m; c++) {
          const u = piece[c];
          for (let o = outStart[u]; o < outStart[u + 1]; o++) {
            const r = inPiece[outTo[o]];
            if (r >= 0) A[r * m + c] = A[r * m + c] - outProb[o];
          }
        }
        if (!solveDenseInPlace(A, m, [b])) return void 0;
        for (let r = 0; r < m; r++) x[piece[r]] = b[r];
      } else if (!sweepPiece(table, piece, inPiece, inflow, x)) {
        return void 0;
      }
      for (const u of piece) {
        for (let o = outStart[u]; o < outStart[u + 1]; o++) {
          const t = outTo[o];
          if (inPiece[t] === -1) inflow[t] = inflow[t] + x[u] * outProb[o];
        }
      }
      for (const u of piece) inPiece[u] = -1;
    }
    for (const i of order) if (terminal(i)) x[i] = inflow[i];
    let q = 0;
    for (const i of order) if (isRestartIdx(i)) q += x[i];
    if (!(q < 1 - 1e-15)) return void 0;
    const attempts = 1 / (1 - q);
    const visits2 = new Float64Array(n);
    for (const i of order) visits2[i] = x[i] * attempts;
    return { visits: visits2, order };
  }
  function sweepPiece(table, piece, inPiece, inflow, x) {
    const { outStart, outTo, outProb } = table;
    const m = piece.length;
    const preds = piece.map(() => ({ from: [], prob: [], self: 0 }));
    for (let c = 0; c < m; c++) {
      const u = piece[c];
      for (let o = outStart[u]; o < outStart[u + 1]; o++) {
        const r = inPiece[outTo[o]];
        if (r < 0) continue;
        if (r === c) preds[r].self += outProb[o];
        else {
          preds[r].from.push(c);
          preds[r].prob.push(outProb[o]);
        }
      }
    }
    const v = new Float64Array(m);
    for (let sweep2 = 0; sweep2 < SWEEP_CAP; sweep2++) {
      let worst = 0;
      for (let r = 0; r < m; r++) {
        const pr = preds[r];
        if (!(1 - pr.self > 1e-12)) return false;
        let acc = inflow[piece[r]];
        for (let k = 0; k < pr.from.length; k++) acc += pr.prob[k] * v[pr.from[k]];
        const next = acc / (1 - pr.self);
        const change = Math.abs(next - v[r]) / Math.max(Math.abs(next), 1e-300);
        if (change > worst) worst = change;
        v[r] = next;
      }
      if (worst <= SWEEP_TOL) {
        for (let r = 0; r < m; r++) x[piece[r]] = v[r];
        return true;
      }
    }
    return false;
  }

  // ../dboire9/poe2_htc/packages/optimizer/src/markovWhittled.ts
  var NO_ORDER2 = new Int32Array(0);

  // ../dboire9/poe2_htc/packages/optimizer/src/markovFromItem.ts
  var BONE_KEYS = ["desecrate", "desecrate_ancient"];
  function boneRole(data2, rawPrices, start, targets, policy2) {
    const prices = pricesForBase(rawPrices, start.base);
    const allowed = BONE_KEYS.some((k) => !policy2?.excluded.has(k));
    const priced = BONE_KEYS.some((k) => prices.currency[k] !== void 0 && !policy2?.excluded.has(k));
    const needs = targets.some((t) => data2.mods.get(t.modId)?.source === "desecrated") || [...start.prefixes, ...start.suffixes].some((p) => p.desecrated === true || data2.mods.get(p.modId)?.source === "desecrated");
    if (!allowed || !(needs || priced)) return void 0;
    return needs ? "required" : "optional";
  }

  // ../dboire9/poe2_htc/packages/engine/src/indexPatch.ts
  function indexPatch(modsFile, basesFile) {
    if (modsFile.patch !== basesFile.patch) {
      throw new Error(`mixed-patch data: mods=${modsFile.patch} bases=${basesFile.patch}`);
    }
    const mods = /* @__PURE__ */ new Map();
    for (const m of modsFile.mods) mods.set(m.id, m);
    const bases = /* @__PURE__ */ new Map();
    for (const b of basesFile.items) bases.set(b.id, b);
    const renamed = basesFile.renamedBases;
    return {
      patch: modsFile.patch,
      mods,
      bases,
      ...renamed && Object.keys(renamed).length > 0 ? { renamedBases: new Map(Object.entries(renamed)) } : {}
    };
  }

  // guide.ts
  var ORB_S = 1.5;
  var BASE_S = 30;
  var baseEffort = (cfg) => (cfg.tick ?? 0) * BASE_S + (cfg.hunt ?? 0);
  var WHY_NOT = "Aucun plan possible avec ces r\xE9glages.";
  var COVERS = [[/Level of all Attack Skills/, /Level of all (Melee|Projectile|Attack) Skills/], [/Level of all Spell Skills/, /Level of all (\w+ )?Spell Skills/]];
  function perfectTwins(data2, base, t, cfg, buyable) {
    const mod = data2.mods.get(t.modId);
    if (mod?.source !== "normal" || cfg.targets.some((q) => data2.mods.get(q.modId)?.source === "perfect_essence")) return [];
    const want = mod.text.split("\n"), need = mod.tiers[t.minTierIndex].ranges, out = [];
    if (want.length !== 1 || need.length !== 1) return [];
    for (const e of data2.mods.values()) {
      if (e.source !== "perfect_essence" || e.type !== mod.type || e.family !== mod.family || !e.id.startsWith(base.id + "/")) continue;
      const tier = e.tiers[0];
      let z = 0, ok = false;
      for (const line of e.text.split("\n")) {
        const fixed = /^\+?(\d+)/.exec(line), same = line.replace(/^(\+?)\d+/, "$1#"), low = line.includes("#") ? tier.ranges[z++]?.[0] : fixed ? +fixed[1] : NaN;
        if (low >= need[0][0] && (same === want[0] || COVERS.some(([a, b]) => a.test(line) && b.test(want[0])))) ok = true;
      }
      if (ok && tier.ilvl <= cfg.ilvl && buyable(e.id, tier.name)) out.push({ modId: e.id, minTierIndex: 0, slot: t.slot });
    }
    return out;
  }
  function model(data2, rawPrices, cfg) {
    const base = data2.bases.get(cfg.base), prices = pricesForBase(rawPrices, base);
    const start = { base, level: cfg.ilvl, rarity: "normal", prefixes: [], suffixes: [] };
    const side = cfg.targets.map((t) => data2.mods.get(t.modId).type);
    const count = (d) => side.filter((x) => x === d).length, lim = limitsOf(base);
    const excluded2 = new Set(cfg.excluded ?? []);
    const opts = {
      restartCost: cfg.cost + baseEffort(cfg),
      solver: "policy",
      maxIters: 2e7,
      magicCounts: true,
      forgemarks: false,
      spare: cfg.clean ? { prefixes: 0, suffixes: 0 } : { prefixes: lim.prefixes - count("prefix"), suffixes: lim.suffixes - count("suffix") },
      ...excluded2.size ? { policy: { excluded: excluded2 } } : {}
    };
    const buyable = (id, tier) => stepAvailable(rawPrices, opts.policy, { currency: "essence", add: id, essenceLevel: essenceLevelOf(tier) });
    const asked = cfg.targets.map((t, slot) => ({ ...t, slot }));
    const targets = withEssenceTwins(data2, base, [...asked, ...asked.flatMap((t) => perfectTwins(data2, base, t, cfg, buyable))], cfg.ilvl, lim.crafted, buyable);
    const refuse = (reason) => ({ answer: { reason } });
    const problem = resolveProblem(data2, rawPrices, start, targets, opts, boneRole(data2, rawPrices, start, targets, opts.policy), refuse);
    if ("answer" in problem) return { error: problem.answer.reason ?? WHY_NOT };
    const lat = buildLattice(problem, opts, refuse);
    if ("answer" in lat) return { error: lat.answer.reason ?? WHY_NOT };
    const slotOf = cfg.targets.map((t) => problem.slotMasks.findIndex((mask) => problem.list.some((x, i) => mask >> i & 1 && x.mods.some((m) => m.mod.id === t.modId))));
    const masks = slotOf.map((s) => problem.slotMasks[s]);
    const n = masks.length, N = lat.N, startIdx = lat.idxOfState.get(problem.restartKey);
    const fam = (i) => problem.list[i].mods.flatMap((m) => [m.mod.family, ...m.mod.families ?? []]);
    const obstacles = problem.list.map((x, i) => x.obstacle ? masks.map((mask, s) => problem.list.some((_, j) => mask >> j & 1 && fam(j).some((f) => fam(i).includes(f))) ? s : -1).filter((s) => s >= 0) : []);
    const bones = problem.side;
    const S = lat.allStates.map((k, i) => {
      const s = decodeState(k), f = s.forge, brick = !!f && f.fp < 0;
      const t = masks.map((mask, sl) => s.present & mask ? 2 : s.blocked & mask || obstacles.some((o, j) => s.present >> j & 1 && o.includes(sl)) ? 1 : 0);
      const cap = s.rarity === "rare" ? null : s.rarity === "magic" ? 1 : 0;
      const used = { prefix: prefUsed(s, bones) + (brick || !f ? 0 : f.fjp), suffix: sufUsed(s, bones) + (brick || !f ? 0 : f.fjs) };
      const max = { prefix: cap ?? problem.baseLimits?.prefixes ?? lim.prefixes, suffix: cap ?? problem.baseLimits?.suffixes ?? lim.suffixes };
      const good = f && !brick && f.fp ? masks.findIndex((m) => m & f.fp) : -1;
      return {
        r: s.rarity === "normal" ? 0 : s.rarity === "magic" ? 1 : 2,
        t,
        used,
        max,
        brick,
        goal: lat.isGoalIdx[i] === 1,
        fr: !f || brick ? 0 : good >= 0 ? good + 1 : n + 1,
        junk: { prefix: s.jp, suffix: s.js },
        fjp: brick || !f ? 0 : f.fjp,
        fjs: brick || !f ? 0 : f.fjs,
        flag: s.flagged === 0 ? 0 : s.flagged === 1 ? -1 : s.flagged === 2 ? -2 : 1 + Math.max(0, masks.findIndex((m) => m >> s.flagged - 3 & 1))
      };
    });
    for (let i = 0; i < lat.N; i++) {
      const s = S[i], open = (d) => s.used[d] < s.max[d];
      if (s.r === 2 && open("prefix") !== open("suffix")) lat.compiled[i] = lat.compiled[i].filter((c) => {
        const a = c.def.action;
        return a.currency !== "desecrate" || !a.side || open(a.side);
      });
    }
    const sol = solveLattice(problem, lat, opts, refuse);
    if ("answer" in sol) return { error: sol.answer.reason ?? WHY_NOT };
    const acts = [], actIdx = /* @__PURE__ */ new Map();
    const actOf = (a) => {
      const k = JSON.stringify(a);
      let i = actIdx.get(k);
      if (i === void 0) {
        i = acts.length;
        actIdx.set(k, i);
        acts.push(a);
      }
      return i;
    };
    const restart = actOf({ currency: "restart" });
    const moves = lat.compiled.map((L, i) => L.map((c) => {
      if (c.isRestart) return { a: restart, r: 1, cost: 0, to: [], p: [], c };
      const { currency, ...rest } = c.def.action;
      return { a: actOf({ currency, ...rest }), r: 0, cost: c.cost, to: [], p: [], c, thrown: 0, i };
    }));
    const WHITTLE = { currency: "chaos", whittling: true };
    if (rawPrices.omens?.OmenofWhittling > 0 && stepAvailable(rawPrices, opts.policy, pricedStepOf(WHITTLE)) && !excluded2.has("OmenofWhittling")) {
      const lv = cfg.targets.map((t, k) => {
        const T = data2.mods.get(t.modId).tiers;
        return { need: Math.min(...problem.list.filter((x, i) => masks[k] >> i & 1).flatMap((x) => x.mods.map((m) => m.mod.tiers[m.minIndex].ilvl))), low: T.slice(0, t.minTierIndex).filter((x) => x.ilvl <= cfg.ilvl).reduce((a, x) => Math.max(a, x.ilvl), 0) };
      });
      const under = (d, L) => {
        let u = 0, w = 0;
        for (const m of data2.mods.values()) if (m.type === d && m.source === "normal" && m.id.startsWith(base.id + "/")) {
          for (const t of m.tiers) if (t.ilvl <= cfg.ilvl) {
            w += t.weight || 0;
            if (t.ilvl < L) u += t.weight || 0;
          }
        }
        return w ? u / w : 0.7;
      };
      const share = lv.map((v) => ({ prefix: under("prefix", v.low), suffix: under("suffix", v.low) })), cost = actionCostOf(prices, WHITTLE), wa = actOf(WHITTLE), an = actOf({ currency: "annul" }), ex = actOf({ currency: "exalt", strength: "base" });
      const outs = (i, a) => {
        const m = moves[i].find((m2) => m2.a === a), L = [];
        if (m) forEachOutcome(m.c, i, (j, p) => {
          if (p > 0) L.push([j, p]);
        });
        return L;
      };
      for (let i = 0; i < N; i++) {
        const s = S[i], b = s.t.indexOf(1), raw = decodeState(lat.allStates[i]);
        if (s.r !== 2 || b < 0 || s.t.lastIndexOf(1) !== b || s.flag || s.brick || s.goal || !(raw.blocked & masks[b])) continue;
        if (s.t.some((v, k) => v === 2 && s.fr !== k + 1 && !problem.list.some((x, z) => masks[k] >> z & 1 && x.fractured) && lv[k].need <= lv[b].low)) continue;
        const gone = outs(i, an).map(([j]) => ({ j, d: S[j].t[b] === 0 ? "low" : S[j].t.some((v, k) => v !== s.t[k]) ? "" : S[j].junk.prefix < s.junk.prefix ? "prefix" : "suffix" })), at = (d) => gone.find((g2) => g2.d === d)?.j;
        if (at("low") === void 0) continue;
        const q = share[b], P = { low: 0, prefix: 0, suffix: 0 };
        const bin = (k, m, p) => {
          let c = 1;
          for (let z = 0; z < k; z++) c = c * (m - z) / (z + 1);
          return c * p ** k * (1 - p) ** (m - k);
        };
        for (let x = 0; x <= s.junk.prefix; x++) for (let y = 0; y <= s.junk.suffix; y++) {
          const p = bin(x, s.junk.prefix, q.prefix) * bin(y, s.junk.suffix, q.suffix);
          if (x + y) {
            P.prefix += p * x / (x + y);
            P.suffix += p * y / (x + y);
          } else P.low += p;
        }
        const mix = /* @__PURE__ */ new Map();
        let ok = true;
        for (const d of ["low", "prefix", "suffix"]) {
          if (!(P[d] > 0)) continue;
          const j = at(d), L = j === void 0 ? [] : outs(j, ex);
          if (!L.length) {
            ok = false;
            break;
          }
          for (const [z, p] of L) mix.set(z, (mix.get(z) ?? 0) + P[d] * p);
        }
        if (ok) moves[i].push({ a: wa, r: 0, cost, to: [...mix.keys()], p: [...mix.values()], c: { offer: 1, cost, def: { action: WHITTLE, cost } }, thrown: 0, i });
      }
    }
    for (const d of ["prefix", "suffix"]) for (const strength of ["base", "greater", "perfect"]) {
      const E = { currency: "chaos", strength, erase: 1, side: d }, id = d === "prefix" ? "OmenofSinistralErasure" : "OmenofDextralErasure", st = pricedOf(E);
      if (!(rawPrices.omens?.[id] > 0) || excluded2.has(id) || !stepAvailable(rawPrices, opts.policy, st)) continue;
      const cost = stepCost(prices, st), an = actOf({ currency: "annul" }), ex = actOf({ currency: "exalt", strength });
      if (!isFinite(cost)) continue;
      let ea = -1;
      const ix = moves.map((L) => new Map(L.map((m) => [m.a, m]))), memo = /* @__PURE__ */ new Map();
      const outs = (i, a) => {
        const m = ix[i].get(a), L = [];
        if (m) forEachOutcome(m.c, i, (j, p) => {
          if (p > 0) L.push([j, p]);
        });
        return L;
      };
      const adds = (j) => {
        let L = memo.get(j);
        if (!L) memo.set(j, L = outs(j, ex));
        return L;
      };
      for (let i = 0; i < N; i++) {
        const s = S[i];
        if (s.r !== 2 || s.brick || s.goal || !s.used[d] || !s.t.some((v, k) => v === 2 && s.fr !== k + 1 && side[k] !== d)) continue;
        const gone = outs(i, an).filter(([j]) => S[j].used[d] < s.used[d]), q = gone.reduce((a, [, p]) => a + p, 0);
        if (!(q > 0)) continue;
        const mix = /* @__PURE__ */ new Map();
        let ok = true;
        for (const [j, p] of gone) {
          const L = adds(j);
          if (!L.length) {
            ok = false;
            break;
          }
          for (const [z, w] of L) mix.set(z, (mix.get(z) ?? 0) + p / q * w);
        }
        if (ok) {
          if (ea < 0) ea = actOf(E);
          moves[i].push({ a: ea, r: 0, cost, to: [...mix.keys()], p: [...mix.values()], c: { offer: 1, cost, def: { action: E, cost } }, thrown: 0, i });
        }
      }
    }
    const M0 = {};
    function reweigh(V) {
      M0.Vkeep = V;
      const val = offerValuer(V, lat.widestOffer), w = new Float64Array(lat.widestOffer);
      for (const L of moves) for (const m of L) {
        if (m.r) continue;
        if (m.c.offer > 1) {
          if (m.c.to.every((j) => !isFinite(V[j]))) {
            m.dead = 1;
            continue;
          }
          val.keepWeights(m.c, w, true, true);
          m.thrown = val.last.throw;
          m.to = [];
          m.p = [];
          m.c.to.forEach((j, k) => {
            if (w[k] > 0) {
              m.to.push(j);
              m.p.push(w[k]);
            }
          });
          m.cost = m.c.cost + (m.thrown > 0 ? m.thrown * m.c.rerollCost : 0);
        } else if (!m.to.length) forEachOutcome(m.c, m.i, (j, p2) => {
          if (p2 > 0) {
            m.to.push(j);
            m.p.push(p2);
          }
        });
        let self2 = 0;
        const to = [], p = [];
        m.to.forEach((j, k) => {
          if (j === m.i) self2 += m.p[k];
          else {
            to.push(j);
            p.push(m.p[k]);
          }
        });
        m.stuck = self2 > 1 - 1e-12;
        const q = 1 - self2;
        m.xto = to;
        m.xp = Float64Array.from(p, (x) => x / q);
        m.xreal = m.cost / q;
        m.xcost = (m.cost + (cfg.tick ?? 0) * ORB_S) / q;
      }
    }
    reweigh(sol.V);
    const wt = cfg.targets.map((t) => data2.mods.get(t.modId).tiers.slice(t.minTierIndex).reduce((a, x) => a + (x.weight || 0), 0)), srt = wt.slice().sort((a, b) => b - a);
    M0.weightless = wt.map((w) => !w);
    M0.rare = wt.map((w) => w ? srt.indexOf(w) : 0);
    return Object.assign(M0, { cfg, data: data2, base, prices, problem, n, side, masks, S, N, acts, moves, start: startIdx, restart, reweigh, Vfree: sol.V, free: sol.V[startIdx] + cfg.cost + baseEffort(cfg), exact: sol.bound === "exact", keys: lat.allStates, lat });
  }
  var NOWHERE = [];
  var NOPROB = new Float64Array(0);
  var never = () => false;
  function evaluate(M, pol, real = false) {
    const { N, moves } = M, isTerm = new Uint8Array(N), to = new Array(N), prob = new Array(N), cost = new Float64Array(N), c = new Float64Array(N), q = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const m = pol[i] < 0 ? void 0 : moves[i][pol[i]];
      if (!m || m.r || m.stuck || m.dead) {
        isTerm[i] = 1;
        to[i] = NOWHERE;
        prob[i] = NOPROB;
        if (m && m.r) q[i] = 1;
        else if (!M.S[i].goal) c[i] = Infinity;
        continue;
      }
      to[i] = m.xto;
      prob[i] = m.xp;
      cost[i] = real ? m.xreal : m.xcost;
    }
    if (!solveChain({ n: N, isTerm, to, prob, cost }, c, q, { tol: 1e-6, sweeps: 1e6, late: never })) return null;
    const s = M.start, R = (M.cfg.cost + (real ? 0 : baseEffort(M.cfg)) + c[s]) / (1 - q[s]);
    if (!(isFinite(R) && R > 0)) return null;
    const V = new Float64Array(N);
    for (let i = 0; i < N; i++) V[i] = c[i] + q[i] * R;
    return { pol, V, R };
  }
  var qOf = (m, V, R) => {
    if (m.r) return R;
    if (m.stuck || m.dead) return Infinity;
    let v = m.xcost;
    for (let k = 0; k < m.xto.length; k++) v += m.xp[k] * V[m.xto[k]];
    return v;
  };
  function visits(M, pol) {
    const { N, moves } = M, at = M.at ??= new Int32Array(N).fill(-1), L = [M.start], outStart = [0], outTo = [], outProb = [], act = [], goal = [];
    at[M.start] = 0;
    for (let k = 0; k < L.length; k++) {
      const i = L[k], m = pol[i] < 0 ? void 0 : moves[i][pol[i]];
      goal.push(M.S[i].goal ? 1 : 0);
      act.push(m ? m.r ? 1 : 0 : -1);
      if (m && !m.r && !M.S[i].goal) for (let z = 0; z < m.to.length; z++) {
        const j = m.to[z];
        if (at[j] < 0) {
          at[j] = L.length;
          L.push(j);
        }
        outTo.push(at[j]);
        outProb.push(m.p[z]);
      }
      outStart.push(outTo.length);
    }
    for (const i of L) at[i] = -1;
    const v = markovVisits({ keys: L.map((i) => M.keys[i]), act: Int32Array.from(act), actions: [{ currency: "chaos" }, { currency: "restart", cost: 0 }], outStart: Int32Array.from(outStart), outTo: Int32Array.from(outTo), outProb: Float64Array.from(outProb), goal: Uint8Array.from(goal), restartIdx: 0 }), x = new Float64Array(N);
    if (v) L.forEach((i, k) => {
      x[i] = v.visits[k];
    });
    return x;
  }
  function frame(M, ords, fine = false) {
    const main = ords[0];
    const { N, S, n, side } = M, of = new Int32Array(N).fill(-1), info = [], keys = /* @__PURE__ */ new Map();
    for (let i = 0; i < N; i++) {
      const s = S[i];
      if (s.goal || s.brick) continue;
      const ord = ords.find((o2) => s.fr === o2[0] + 1) ?? ords.find((o2) => s.t[o2[0]] === 2) ?? main, on = s.t[ord[0]] === 2 || s.fr >= 1 && s.fr <= n;
      const have = on ? ord.filter((t) => s.t[t] === 2) : [], aim = ord.find((t) => !have.includes(t)) ?? -1, d = aim < 0 ? s.junk.suffix ? "suffix" : "prefix" : side[aim];
      const low = s.t[aim] === 1, c = s.used.prefix + s.used.suffix, room = s.used[d] < s.max[d], four = s.r === 2 && !s.fr && c >= 4;
      const ph = have.slice().sort().join("") + "/" + s.fr;
      const many = !!M.cfg.clean && s.r === 2 && s.fr > 0 && s.fr <= n && s.junk.prefix + s.junk.suffix + s.t.filter((v) => v === 1).length >= 2;
      const two = fine && s.r === 2 && s.max[d] - s.used[d] >= 2;
      const oj = s.r === 2 && s.junk[d === "prefix" ? "suffix" : "prefix"] > 0;
      const o = d === "prefix" ? "suffix" : "prefix", cap = s.r === 2 && !room && s.used[o] >= s.max[o];
      const cell = [s.r, room ? 1 : 0, low ? 1 : 0, s.flag ? 1 : 0, s.r === 1 ? c : four ? 1 : 0, s.r === 2 && !room && s.junk[d] ? 1 : 0, two ? 1 : 0, many ? 1 : 0, oj ? 1 : 0, aim < 0 ? (s.junk.prefix ? 2 : 0) + (s.junk.suffix ? 1 : 0) : 0, cap ? 1 : 0].join("|");
      const k = ph + "#" + cell;
      let g2 = keys.get(k);
      if (g2 === void 0) {
        g2 = info.length;
        keys.set(k, g2);
        info.push({ k, ph, cell, have, aim, r: s.r, room, low, four, two, many, oj, cap, c, flag: !!s.flag, fc: s.fr, st: [] });
      }
      of[i] = g2;
      info[g2].st.push(i);
    }
    const twins = M.twins ??= M.acts.flatMap((a, i) => {
      if (!a.side || !["exalt", "desecrate"].includes(a.currency)) return [];
      const k = JSON.stringify({ ...a, side: void 0 }), j = M.acts.findIndex((b) => !b.side && JSON.stringify(b) === k);
      return j < 0 ? [] : [[i, j]];
    });
    const table = M.table ??= M.moves.map((L, i) => {
      const t = /* @__PURE__ */ new Map(), s = S[i];
      L.forEach((v, j) => {
        if (!t.has(v.a)) t.set(v.a, j);
      });
      for (const [a, b] of twins) {
        const d = M.acts[a].side, o = d === "prefix" ? "suffix" : "prefix";
        if (!t.has(a) && t.has(b) && s.r === 2 && s.used[d] < s.max[d] && s.used[o] >= s.max[o]) t.set(a, t.get(b));
      }
      return t;
    });
    for (const g2 of info) {
      const c = /* @__PURE__ */ new Map();
      for (const i of g2.st) for (const a of table[i].keys()) c.set(a, (c.get(a) ?? 0) + 1);
      g2.opts = [...c].filter(([a, x]) => (x >= g2.st.length * 0.5 || M.acts[a].light) && (g2.have.length || !slotAim(M, a) || slotAim(M, a) === g2.aim + 1)).map(([a]) => a);
      g2.era = g2.opts.filter((a) => M.acts[a].erase);
      g2.opts = g2.opts.filter((a) => !M.acts[a].erase);
      if (!g2.opts.length) g2.opts = [M.restart];
    }
    return { ords, ord: main, of, info, table, keys };
  }
  var slotAim = (M, a) => (M.slotAim ??= M.acts.map((x) => x.target ? 1 + M.masks.findIndex((m) => M.problem.list.some((t, i) => m >> i & 1 && t.mods.some((y) => y.mod.id === x.target))) : 0))[a];
  function step1(M, F2, ch, i) {
    if (M.S[i].goal || !M.moves[i].length) return -1;
    const t = F2.table[i], c = F2.of[i] >= 0 ? ch[F2.of[i]] : -1;
    return t.get(c) ?? (c >= 0 && M.acts[c].light ? t.get(M.plainAnnul ??= M.acts.findIndex((a) => a.currency === "annul" && !a.light && !a.side)) : void 0) ?? t.get(M.restart) ?? 0;
  }
  function policy(M, F2, ch) {
    const pol = new Int32Array(M.N).fill(-1);
    for (let i = 0; i < M.N; i++) pol[i] = step1(M, F2, ch, i);
    return pol;
  }
  function quick(M, F2, ch) {
    const at = M.at ??= new Int32Array(M.N).fill(-1), L = [M.start], to = [], prob = [], cost = [], term = [], q0 = [], bad = [];
    at[M.start] = 0;
    for (let k = 0; k < L.length; k++) {
      const i = L[k], a = step1(M, F2, ch, i), m = a < 0 ? void 0 : M.moves[i][a];
      if (!m || m.r || m.stuck || m.dead) {
        term.push(1);
        to.push(NOWHERE);
        prob.push(NOPROB);
        cost.push(0);
        q0.push(m?.r ? 1 : 0);
        bad.push(!m?.r && !M.S[i].goal ? 1 : 0);
        continue;
      }
      const T = new Int32Array(m.xto.length);
      for (let z = 0; z < T.length; z++) {
        const j = m.xto[z];
        if (at[j] < 0) {
          at[j] = L.length;
          L.push(j);
        }
        T[z] = at[j];
      }
      term.push(0);
      to.push(T);
      prob.push(m.xp);
      cost.push(m.xcost);
      q0.push(0);
      bad.push(0);
    }
    for (const i of L) at[i] = -1;
    const n = L.length, c = Float64Array.from(bad, (b) => b ? Infinity : 0), q = Float64Array.from(q0);
    if (!solveChain({ n, isTerm: Uint8Array.from(term), to, prob, cost: Float64Array.from(cost) }, c, q, { tol: 1e-6, sweeps: 1e6, late: never })) return null;
    const R = (M.cfg.cost + baseEffort(M.cfg) + c[0]) / (1 - q[0]);
    return isFinite(R) && R > 0 ? R : null;
  }
  var evalChoice = (M, F2, ch) => {
    const R = quick(M, F2, ch);
    return R === null ? null : lazy(M, F2, ch, R);
  };
  var lazy = (M, F2, ch, R) => {
    let p, V;
    const o = { ch, F: F2, R };
    const pol = () => p ??= policy(M, F2, ch);
    Object.defineProperty(o, "pol", { enumerable: true, get: pol });
    Object.defineProperty(o, "V", { enumerable: true, get: () => V ??= evaluate(M, pol()).V });
    return o;
  };
  var also = (o, x) => {
    const z = lazyCopy(o);
    return Object.assign(z, x);
  };
  var lazyCopy = (o) => Object.create(Object.getPrototypeOf(o), Object.getOwnPropertyDescriptors(o));
  var qAt = (M, F2, i, a, V, R) => {
    const j = F2.table[i].get(a);
    return j === void 0 ? R : Math.min(1e13, qOf(M.moves[i][j], V, R));
  };
  function freePolicy(M) {
    const pol = new Int32Array(M.N).fill(-1);
    for (let i = 0; i < M.N; i++) {
      if (M.S[i].goal) continue;
      let bv = Infinity;
      M.moves[i].forEach((m, j) => {
        const v = qOf(m, M.Vfree, M.free);
        if (v < bv) {
          bv = v;
          pol[i] = j;
        }
      });
    }
    return pol;
  }
  function seed(M, ords) {
    const F2 = frame(M, ords);
    const pickOn = (states, w) => F2.info.map((g2) => {
      let b = g2.opts[0], bv = Infinity;
      for (const a of g2.opts) {
        let v = 0;
        for (const i of states(g2)) v += (w ? w[i] : 1) * qAt(M, F2, i, a, M.Vfree, M.free);
        if (v < bv) {
          bv = v;
          b = a;
        }
      }
      return b;
    });
    const ch = pickOn((g2) => g2.st);
    let e = evalChoice(M, F2, ch);
    {
      const w = M.freeVisits ??= visits(M, freePolicy(M)), on = F2.info.map((g2) => g2.st.some((i) => w[i] > 0)), c2 = pickOn((g2) => g2.st.filter((i) => w[i] > 0), w), e2 = evalChoice(M, F2, F2.info.map((_, q) => on[q] ? c2[q] : ch[q]));
      if (e2 && (!e || e2.R < e.R)) e = e2;
    }
    for (const list of e ? [] : [["transmute", "augment", "essence", "regal", "desecrate", "exalt"], ["alchemy", "perfect-essence", "desecrate", "exalt", "chaos"], ["alchemy", "desecrate", "exalt", "chaos"], ["transmute", "essence", "regal", "perfect-essence", "desecrate", "exalt", "chaos"]]) {
      const strict = list[0] === "transmute";
      e = evalChoice(M, F2, F2.info.map((g2) => {
        if (strict && g2.r === 1 && !g2.have.length && !g2.room) return M.restart;
        for (const k of list) {
          if (k === "exalt" && !g2.room) continue;
          const L = g2.opts.filter((x) => M.acts[x].currency === k), a = L.find((x) => M.acts[x].side === M.side[g2.aim]) ?? L[0];
          if (a !== void 0) return a;
        }
        return M.restart;
      }));
      if (e) break;
    }
    return e;
  }
  function improve(M, cur, rounds) {
    const F2 = cur.F;
    for (let it = 0; it < rounds; it++) {
      const x = visits(M, cur.pol), cand = [];
      F2.info.forEach((g2, q) => {
        const w0 = g2.st.map((i) => x[i]), any = w0.some((v) => v > 1e-12);
        if (!any && it % 3) return;
        const st = any ? g2.st.filter((_, z) => w0[z] > 1e-12) : g2.st, w = any ? w0.filter((v) => v > 1e-12) : w0;
        let now = 0, b = null;
        st.forEach((i, z) => {
          const p = any ? w[z] : 1;
          if (p) now += p * Math.min(1e13, cur.V[i]);
        });
        for (const a of g2.opts) {
          if (a === cur.ch[q]) continue;
          let v = 0;
          st.forEach((i, z) => {
            const p = any ? w[z] : 1;
            if (p) v += p * qAt(M, F2, i, a, cur.V, cur.R);
          });
          if (v < now - 1e-6 * (1 + now) && (!b || v < b.v)) b = { v, a, q, d: any ? now - v : 0 };
        }
        if (b) cand.push(b);
      });
      if (!cand.length) break;
      const all = cur.ch.slice();
      cand.forEach((b) => {
        all[b.q] = b.a;
      });
      let nx = evalChoice(M, F2, all);
      if (!nx || nx.R >= cur.R * (1 - 1e-7)) {
        nx = null;
        const idle = cand.filter((b) => !b.d);
        for (const b of cand.filter((c) => c.d).sort((p, q) => q.d - p.d).slice(0, 6)) {
          const one = cur.ch.slice();
          idle.forEach((c) => {
            one[c.q] = c.a;
          });
          one[b.q] = b.a;
          const e = evalChoice(M, F2, one);
          if (e && e.R < cur.R * (1 - 1e-7)) {
            nx = e;
            break;
          }
        }
      }
      if (!nx) break;
      cur = nx;
    }
    return cur;
  }
  var TOL = globalThis.TOL ?? [3e-3, 8e-3, 0.015];
  var CAP = globalThis.CAP ?? 1.05;
  function tidy(M, cur) {
    const F2 = cur.F, cap = cur.R * CAP, alias = /* @__PURE__ */ new Map(), alch = M.acts.findIndex((a) => a.currency === "alchemy");
    const look = (c) => {
      const x = visits(M, c.pol), P = /* @__PURE__ */ new Map();
      let k = 0;
      F2.info.forEach((g2, q) => {
        const u = g2.st.reduce((a, i) => a + x[i], 0);
        let p = P.get(g2.ph);
        if (!p) P.set(g2.ph, p = { ph: g2.ph, have: g2.have, fc: g2.fc, aim: g2.aim, u: 0, L: [], A: /* @__PURE__ */ new Map() });
        if (u > 0 && c.ch[q] !== M.restart) {
          p.u += u;
          p.A.set(c.ch[q], (p.A.get(c.ch[q]) ?? 0) + u);
        }
        p.L.push([q, u, g2]);
      });
      for (const p of P.values()) {
        const c2 = P.get(alias.get(p.ph) ?? "")?.A;
        for (const a of p.A.keys()) if (!c2?.has(a)) k++;
      }
      return { P, k };
    };
    let now = look(cur);
    const take = (ch, tol, link) => {
      if (link) {
        if (alias.get(link[0]) === link[1]) return false;
      } else if (ch.every((a, i) => a === cur.ch[i])) return false;
      const e = evalChoice(M, F2, ch);
      if (!e || e.R > Math.min(cap, cur.R * (1 + tol))) return false;
      const old = link && alias.get(link[0]);
      if (link) alias.set(link[0], link[1]);
      const l = look(e);
      const win = 1 - e.R / cur.R;
      if (l.k > now.k + (win > 8e-3 ? 1 : 0) || l.k === now.k && win < 1e-6) {
        if (link) {
          if (old) alias.set(link[0], old);
          else alias.delete(link[0]);
        }
        return false;
      }
      cur = e;
      now = l;
      return true;
    };
    const swap = (f) => cur.ch.map((a, q) => {
      const g2 = F2.info[q], b = f(g2, a);
      return b !== void 0 && (b === M.restart || g2.opts.includes(b)) ? b : a;
    });
    const copy = (from, to) => cur.ch.map((a, q) => {
      const g2 = F2.info[q];
      if (g2.ph !== from) return a;
      const j = F2.keys.get(to + "#" + g2.cell);
      return j !== void 0 && g2.opts.includes(cur.ch[j]) ? cur.ch[j] : a;
    });
    for (const tol of TOL) for (let pass = 0; pass < 2; pass++) {
      const was = now.k;
      take(swap((g2) => g2.fc && !F2.ords.some((o) => g2.fc === o[0] + 1) ? M.restart : void 0), tol * 1.5);
      take(swap((g2) => g2.fc > M.n ? M.restart : void 0), tol * 1.5);
      if (alch >= 0) take(swap((g2) => g2.r === 0 ? alch : void 0), tol);
      for (const p of [...now.P.values()].filter((p2) => p2.u > 0 && p2.have.length > 1 && !alias.has(p2.ph)).sort((a, b) => a.u - b.u)) for (const q of [...now.P.values()].filter((q2) => q2.u > 0 && q2.ph !== p.ph && !alias.has(q2.ph) && q2.fc === p.fc && q2.aim === p.aim && q2.have.length && q2.have.length < p.have.length && q2.have.every((t) => p.have.includes(t)) && p.have.every((t) => q2.have.includes(t) || !M.weightless[t])).sort((a, b) => a.have.length - b.have.length)) if (take(copy(p.ph, q.ph), tol, [p.ph, q.ph])) break;
      const heirs = (ph) => [ph, ...[...alias].filter(([, b]) => b === ph).map(([a]) => a)];
      for (const p of [...now.P.values()].filter((p2) => p2.u > 0 && !alias.has(p2.ph)).sort((a, b) => a.u - b.u)) {
        const H = heirs(p.ph), U = /* @__PURE__ */ new Map();
        for (const h of H) for (const [a, u] of now.P.get(h).A) U.set(a, (U.get(a) ?? 0) + u);
        const A = [...U].sort((a, b) => a[1] - b[1]).map((z) => z[0]);
        if (p.have.length && !(F2.ords.some((o) => p.have.includes(o[0])) && p.have.length === 1) && p.u < 1 && take(swap((g2) => H.includes(g2.ph) ? M.restart : void 0), tol)) continue;
        if (A.length > 1) {
          for (const from of A) for (const to of [...A.slice().reverse(), M.restart]) if (from !== to && take(swap((g2, a) => H.includes(g2.ph) && a === from ? to : void 0), tol)) break;
        }
      }
      if (now.k === was) break;
    }
    for (const [a, b] of alias) if (alias.has(b)) alias.set(a, alias.get(b));
    for (const [a, b] of alias) if (F2.info.some((g2, q) => {
      const j = g2.ph === a ? F2.keys.get(b + "#" + g2.cell) : void 0;
      return j !== void 0 && cur.ch[j] !== cur.ch[q];
    })) alias.delete(a);
    return also(cur, { alias, k: now.k });
  }
  function combos(M, cur) {
    const F2 = cur.F, A = M.acts, find = (f) => A.map((a, i) => f(a) ? i : -1).filter((i) => i >= 0), light = find((a) => a.currency === "annul" && a.light)[0];
    if (light === void 0) return cur;
    for (let pass = 0; pass < 2; pass++) {
      const x = visits(M, cur.pol), use = /* @__PURE__ */ new Map();
      F2.info.forEach((g2, q) => {
        const h = cur.alias.get(g2.ph) ?? g2.ph;
        use.set(h, (use.get(h) ?? 0) + g2.st.reduce((a, i) => a + x[i], 0));
      });
      let top = cur;
      for (const [ph, u] of use) {
        const g0 = F2.info.find((g2) => g2.ph === ph);
        if (!(u > 0.05) || !g0.have.length || g0.aim < 0) continue;
        const d = M.side[g0.aim], mine = (g2) => g2.r === 2 && (g2.ph === ph || cur.alias.get(g2.ph) === ph);
        const clean = find((a) => a.currency === "annul" && !a.light && (!a.side || a.side === d));
        for (const bone of find((a) => a.currency === "desecrate" && !a.boss && (!a.side || a.side === d))) for (const off of [-1, ...clean]) {
          const ch = cur.ch.map((c, q) => {
            const g2 = F2.info[q];
            if (!mine(g2)) return c;
            const w = g2.flag ? light : g2.room && !g2.low ? bone : off;
            return w >= 0 && g2.opts.includes(w) ? w : c;
          });
          const e = evalChoice(M, F2, ch);
          if (e && e.R < top.R * 0.998) top = also(e, { alias: cur.alias, k: cur.k });
        }
      }
      if (top === cur) break;
      cur = top;
    }
    return cur;
  }
  function finish(M, cur) {
    const A = M.acts, O = cur.F, F2 = frame(M, O.ords, true), find = (f) => A.map((a, i) => f(a) ? i : -1).filter((i) => i >= 0), light = find((a) => a.currency === "annul" && a.light)[0], wh = find((a) => a.whittling)[0];
    const e0 = evalChoice(M, F2, F2.info.map((g2) => {
      const c = cur.ch[O.of[g2.st[0]]];
      return c === M.restart || g2.opts.includes(c) ? c : M.restart;
    }));
    if (!e0) return cur;
    const start = also(e0, { alias: cur.alias, k: cur.k });
    let top = start;
    const x = visits(M, top.pol), use = /* @__PURE__ */ new Map();
    F2.info.forEach((g2) => {
      const h = cur.alias.get(g2.ph) ?? g2.ph;
      use.set(h, (use.get(h) ?? 0) + g2.st.reduce((a, i) => a + x[i], 0));
    });
    for (const [ph, u] of use) {
      const g0 = F2.info.find((g2) => g2.ph === ph);
      if (!(u > 0.02) || g0.have.length < 2 || g0.aim < 0) continue;
      const d = M.side[g0.aim], mine = (g2) => g2.r === 2 && (g2.ph === ph || cur.alias.get(g2.ph) === ph), ok = (a) => !a.side || a.side === d;
      const put = (f, from) => {
        const ch = from.ch.map((c, q) => {
          const g2 = F2.info[q], w = mine(g2) ? f(g2) : void 0;
          return w !== void 0 && w >= 0 && g2.opts.includes(w) ? w : c;
        });
        if (ch.every((c, q) => c === from.ch[q])) return;
        const e = evalChoice(M, F2, ch);
        if (e && e.R < top.R * 0.9998) top = also(e, { alias: cur.alias, k: cur.k });
      };
      if (wh !== void 0) put((g2) => g2.low && !g2.flag ? wh : void 0, top);
      if (light === void 0) continue;
      const bones = find((a) => a.currency === "desecrate" && !a.boss && ok(a)), exs = find((a) => a.currency === "exalt" && ok(a) && a.strength !== "base");
      if (!bones.length) continue;
      const go = (bone, ex, lo) => {
        const ch = start.ch.map((c, q) => {
          const g2 = F2.info[q], w = !mine(g2) ? -1 : g2.flag ? light : g2.low ? lo : g2.two && ex >= 0 ? ex : g2.room ? bone : -1;
          return w >= 0 && g2.opts.includes(w) ? w : c;
        }), e = evalChoice(M, F2, ch);
        return e ? { e: also(e, { alias: cur.alias, k: cur.k }), bone, ex, lo } : null;
      };
      const pick = (L) => L.filter(Boolean).sort((a, b2) => a.e.R - b2.e.R)[0], lo0 = wh ?? -1;
      let b = pick(bones.map((z) => go(z, -1, lo0)));
      if (b) b = pick([b, ...exs.map((z) => go(b.bone, z, lo0))]);
      if (b && b.ex >= 0) b = pick([b, ...bones.filter((z) => z !== b.bone).map((z) => go(z, b.ex, lo0))]);
      if (b && b.e.R < top.R * 0.9998) top = b.e;
      for (const a of find((a2) => a2.currency === "annul" && !a2.light && ok(a2))) {
        const ch = top.ch.map((c, q) => {
          const g2 = F2.info[q];
          return mine(g2) && !g2.room && !g2.flag && !g2.low && c === M.restart && g2.opts.includes(a) ? a : c;
        }), e = ch.some((c, q) => c !== top.ch[q]) && evalChoice(M, F2, ch);
        if (e && e.R < top.R * 1.0005) top = also(e, { alias: cur.alias, k: cur.k });
      }
    }
    return top;
  }
  function protect(M, cur) {
    const F2 = cur.F, x = visits(M, cur.pol), use = /* @__PURE__ */ new Map();
    F2.info.forEach((g2) => {
      const h = cur.alias.get(g2.ph) ?? g2.ph;
      use.set(h, (use.get(h) ?? 0) + g2.st.reduce((a, i) => a + x[i], 0));
    });
    let top = cur;
    for (const [ph, u] of use) {
      const mine = F2.info.map((g2) => g2.r === 2 && g2.have.length > 0 && g2.aim >= 0 && (g2.ph === ph || cur.alias.get(g2.ph) === ph)), eras = new Set(F2.info.flatMap((g2, q) => mine[q] ? g2.era : []));
      if (!(u > 0.02)) continue;
      const from = top;
      for (const a of eras) for (const f of [(g2) => !g2.room && !g2.flag, (g2) => !g2.room, (g2) => !g2.flag, (g2, c) => M.acts[c].currency === "chaos", () => true]) {
        const ch = from.ch.map((c, q) => mine[q] && F2.info[q].era.includes(a) && f(F2.info[q], c) ? a : c), e = ch.some((c, q) => c !== from.ch[q]) && evalChoice(M, F2, ch);
        if (e && e.R < top.R * 0.998) top = also(e, { alias: cur.alias, k: cur.k });
      }
    }
    if (top === cur) return cur;
    F2.info.forEach((g2) => {
      g2.opts = [...g2.opts, ...g2.era];
    });
    const fine = tidy(M, improve(M, top, 8));
    return fine.R < top.R ? fine : top;
  }
  function waste(M, cur) {
    const x = visits(M, cur.pol);
    let w = 0;
    for (let i = 0; i < M.N; i++) {
      const a = F0(cur, i);
      if (!(x[i] > 0) || !a) continue;
      const m = M.moves[i][cur.pol[i]];
      if (m.r || !slotAim(M, m.a)) continue;
      m.to.forEach((j, z) => {
        if (!M.S[j].goal && M.moves[j][cur.pol[j]]?.r) w += x[i] * m.p[z];
      });
    }
    return w / x[M.start];
  }
  function recast(M, cur, ords) {
    const F2 = frame(M, ords), x = visits(M, cur.pol);
    return evalChoice(M, F2, F2.info.map((g2) => {
      const w = /* @__PURE__ */ new Map();
      for (const i of g2.st) {
        const q = cur.F.of[i], a = q >= 0 ? cur.ch[q] : M.restart;
        w.set(a, (w.get(a) ?? 0) + x[i] + 1e-9);
      }
      return [...w].sort((a, b) => b[1] - a[1]).map(([a]) => a).find((a) => a === M.restart || g2.opts.includes(a)) ?? M.restart;
    }));
  }
  function undo(M, cur) {
    const x = visits(M, cur.pol), have = (g2) => {
      const h = cur.alias?.get(g2.ph);
      return h ? cur.F.info.find((z) => z.ph === h).have : g2.have;
    };
    let w = 0;
    for (let i = 0; i < M.N; i++) {
      const a = F0(cur, i);
      if (!(x[i] > 0) || !a || !have(a).length) continue;
      const m = M.moves[i][cur.pol[i]];
      if (m.r) continue;
      m.to.forEach((j, z) => {
        const b = F0(cur, j);
        if (b && !M.moves[j][cur.pol[j]]?.r && have(a).some((t) => !have(b).includes(t))) w += x[i] * m.p[z];
      });
    }
    return w;
  }
  var perms = (a) => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
  var F0 = (cur, i) => cur.F.of[i] >= 0 ? cur.F.info[cur.F.of[i]] : null;
  function choose(M, tell = () => {
  }) {
    const T0 = Date.now(), lap = (n, L = []) => globalThis.DBG && console.log("   ", n, Date.now() - T0, L.map((z) => z.o.join("") + " " + (z.r.R / 1e3).toFixed(1) + (z.r.k ? "k" + z.r.k : "")).join(", "));
    const all = perms([...Array(M.n).keys()]).map((o, i, P) => {
      const r = seed(M, [o]);
      tell(0.45 * (i + 1) / P.length);
      return r && { o, r };
    }).filter(Boolean);
    if (!all.length) return null;
    const by = () => all.sort((a, b) => a.r.R - b.r.R), starts = /* @__PURE__ */ new Map();
    by();
    for (const z of all) if (!starts.has(z.o[0])) starts.set(z.o[0], z);
    lap("seed", all.slice(0, 5));
    const deep = [.../* @__PURE__ */ new Set([...all.slice(0, 5), ...starts.values()])];
    deep.forEach((z, i) => {
      z.r = improve(M, z.r, 6);
      z.bad = waste(M, z.r) > 0.1 ? 1.5 : 1;
      tell(0.45 + 0.3 * (i + 1) / deep.length);
    });
    deep.sort((a, b) => a.r.R * a.bad - b.r.R * b.bad);
    lap("deep", deep.slice(0, 5));
    const near = deep.filter((z) => z.r.R * z.bad <= deep[0].r.R * deep[0].bad * 1.08).slice(0, 4), rare = (o) => o.reduce((a, t, i) => a + (M.rare?.[t] ?? 0) * (M.n - i), 0);
    {
      const lead2 = near[0], tail = lead2.o.slice(1), sure = (t) => !(M.rare?.[t] > 0) && M.cfg.targets[t] && M.weightless?.[t], o2 = [lead2.o[0], ...tail.filter(sure), ...tail.filter((t) => !sure(t)).sort((a, b) => M.rare[b] - M.rare[a])], k = o2.join(), z = all.find((z2) => z2.o.join() === k);
      if (z && z !== lead2) {
        if (!z.bad) {
          z.r = improve(M, z.r, 12);
          z.bad = waste(M, z.r) > 0.1 ? 1.5 : 1;
        }
        const w = improve(M, recast(M, lead2.r, [z.o]) ?? z.r, 12);
        if (w.R < z.r.R) z.r = w;
        near.splice(0, near.length, lead2, ...z.r.R < lead2.r.R * 1.12 ? [z] : []);
      }
    }
    lap("ordre", near);
    near.slice(0, 2).forEach((z) => {
      for (let g2 = 0; g2 < 2; g2++) {
        const tr = [];
        for (const t of starts.keys()) {
          if (z.r.F.ords.some((o) => o[0] === t)) continue;
          const mix = all.filter((q) => q.o[0] === t).map((q) => {
            const F2 = frame(M, [...z.r.F.ords, q.o]);
            return evalChoice(M, F2, F2.info.map((c) => {
              const mine = !c.have.length || z.r.F.ords.some((o) => c.have.includes(o[0])) && c.fc !== t + 1, i = (mine ? z.r : q.r).F.keys.get(c.k), v = i === void 0 ? M.restart : (mine ? z.r : q.r).ch[i];
              return v === M.restart || c.opts.includes(v) ? v : M.restart;
            }));
          }).filter(Boolean).sort((a, b) => a.R - b.R).slice(0, 2);
          for (const e of mix) tr.push(improve(M, e, 8));
        }
        tr.sort((a, b) => a.R - b.R);
        if (!tr.length || tr[0].R > z.r.R * (g2 ? 0.85 : 0.93)) break;
        z.r = tr[0];
      }
    });
    near.splice(2);
    lap("d\xE9parts", near);
    near.forEach((z, i) => {
      z.r = tidy(M, z.r);
      lap("tidy", [z]);
      z.r = combos(M, z.r);
      lap("combos", [z]);
      z.r = tidy(M, z.r);
      lap("tidy", [z]);
      z.r = combos(M, z.r);
      lap("combos", [z]);
      z.r = protect(M, finish(M, z.r));
      lap("finish", [z]);
      z.score = z.r.R * (1 + 0.012 * z.r.k) * (1 - 0.015 * rare(z.o)) * (waste(M, z.r) > 0.1 ? 1.5 : 1) * (undo(M, z.r) > 4 ? 1.1 : 1);
      tell(0.75 + 0.15 * (i + 1) / near.length);
    });
    lap("rangement");
    near.sort((a, b) => a.score - b.score);
    let cur = near[0].r;
    if (cur.F.ords.length > 1) {
      const x = visits(M, cur.pol), hit = /* @__PURE__ */ new Map();
      for (let i = 0; i < M.N; i++) {
        const g2 = F0(cur, i);
        if (!(x[i] > 0) || !g2 || g2.have.length || g2.fc) continue;
        const m = M.moves[i][cur.pol[i]];
        if (m.r) continue;
        m.to.forEach((j, k) => {
          const h = F0(cur, j);
          if (h?.have.length) {
            const o = cur.F.ords.find((o2) => h.have.includes(o2[0]));
            if (o) hit.set(o[0], (hit.get(o[0]) ?? 0) + x[i] * m.p[k]);
          }
        });
      }
      cur.lead = [...hit].sort((a, b) => b[1] - a[1])[0]?.[0];
    }
    const lead = cur.lead;
    const V0 = cur.V.map((v) => isFinite(v) ? v : 1e13);
    M.reweigh(V0);
    let again = evalChoice(M, cur.F, cur.ch);
    if (again && again.R <= cur.R * 1.001) cur = also(again, { alias: cur.alias });
    else {
      M.reweigh(M.Vfree);
      cur = also(evalChoice(M, cur.F, cur.ch), { alias: cur.alias });
    }
    const best1 = /* @__PURE__ */ new Map();
    for (const z of deep) best1.set(z.o[0], Math.min(best1.get(z.o[0]) ?? Infinity, z.r.R));
    return { sol: cur, lead: lead ?? cur.F.ord[0], starts: [...best1].map(([t, R]) => ({ t, R })) };
  }
  var G = { base: "", greater: "Greater ", perfect: "Perfect " };
  var OMEN = (id) => id.replace(/^Omen(of)?(the)?/, (_, o, t) => "Omen " + (o ? "of " : "") + (t ? "the " : "")).replace(/([a-z])([A-Z])/g, "$1 $2");
  var CAT = { life: "Flesh", mana: "Neural", defences: "Carapace", physical: "Uul-Netol's", fire: "Xoph's", cold: "Tul's", lightning: "Esh's", chaos: "Chayula's", attack: "Reaver", caster: "Sibilant", speed: "Skittering", attribute: "Adaptive", minion: "Necrotic" };
  function pricedOf(a) {
    return a.erase ? { currency: "chaos", tier: a.strength, omen: a.side === "prefix" ? "sinistral" : "dextral" } : pricedStepOf(a);
  }
  function describe(M, a) {
    const { data: data2, prices } = M, bone = desecrationBoneFor(M.base.category), B = bone ? bone[0].toUpperCase() + bone.slice(1) : "Bone";
    if (a.currency === "restart") return { kind: "restart", use: [] };
    const orb = { transmute: "Orb of Transmutation", augment: "Orb of Augmentation", regal: "Regal Orb", exalt: "Exalted Orb", chaos: "Chaos Orb", annul: "Orb of Annulment", alchemy: "Orb of Alchemy", fracture: "Fracturing Orb" };
    const mod = a.target ? data2.mods.get(a.target) : null;
    const main = a.currency === "essence" ? mod.tiers[a.tierIndex].name : a.currency === "perfect-essence" ? mod.tiers[0].name : a.currency === "desecrate" ? (a.ancient ? "Ancient " : "Preserved ") + B : (G[a.strength ?? "base"] ?? "") + orb[a.currency];
    const parts = stepPriceParts(prices, pricedOf(a));
    const use = parts.map((p) => ({ id: p.key, n: p.count ?? 1, price: p.price, name: p.kind === "omen" ? OMEN(p.key) : p.key.startsWith("catalyst_") ? CAT[p.key.slice(9)] + " Catalyst" : main }));
    use.sort((x, y) => (x.name === main ? 1 : 0) - (y.name === main ? 1 : 0));
    if (a.echoes) use.unshift({ id: "OmenofAbyssalEchoes", n: -1, price: prices.omens.OmenofAbyssalEchoes, name: "Omen of Abyssal Echoes" });
    const kind = { transmute: "trans", augment: "aug", essence: "ess", "perfect-essence": "pess", desecrate: "bone", fracture: "frac", alchemy: "alch" };
    const lv = a.currency === "desecrate" ? a.ancient ? 40 : 0 : CURRENCY_FLOOR[a.currency === "chaos" ? "exalt" : a.currency]?.[a.strength ?? "base"] ?? 0;
    const slot = a.target ? M.masks.findIndex((m) => M.problem.list.some((t, i) => m >> i & 1 && t.mods.some((x) => x.mod.id === a.target))) : -1;
    return { kind: kind[a.currency] ?? a.currency, side: a.side ?? "", use, lv: lv ?? 0, light: !!a.light, whittle: !!a.whittling, erase: !!a.erase, echoes: !!a.echoes, boss: !!a.boss, catalyst: a.catalyst ?? "", target: slot };
  }
  function rng(s) {
    return () => {
      s |= 0;
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function luck(M, pol, per) {
    const r = rng(7), out = [], runs = Math.max(150, Math.min(3e3, Math.floor(25e6 / per)));
    for (let k = 0; k < runs; k++) {
      let i = M.start, c = M.cfg.cost;
      while (!M.S[i].goal) {
        const m = M.moves[i][pol[i]];
        if (m.r) {
          c += M.cfg.cost;
          i = M.start;
          continue;
        }
        c += m.cost;
        let u = r(), j = 0;
        while (j < m.p.length - 1 && (u -= m.p[j]) > 0) j++;
        i = m.to[j];
      }
      out.push(c);
    }
    return out.sort((a, b) => a - b);
  }
  function plan(data2, prices, cfg, tell = () => {
  }) {
    let M = model(data2, prices, cfg);
    if (M.error) return { error: M.error };
    tell(0.05);
    const max = cfg.maxBases > 0 ? Math.max(1, cfg.maxBases) : Infinity, probe = (m) => {
      const p = freePolicy(m), e = evaluate(m, p, true);
      return { hunt: m.cfg.hunt ?? 0, bases: visits(m, p)[m.start], total: e ? e.R : Infinity, m };
    };
    let offers = [];
    const p0 = max < Infinity ? probe(M) : null;
    if (p0 && p0.bases > max * 1.1) {
      const seen = [p0], at = (hunt) => {
        const p = probe(model(data2, prices, { ...cfg, hunt }));
        seen.push(p);
        return p;
      };
      let lo2 = p0, hi2 = at(p0.total / max);
      for (let i = 0; i < 4 && hi2.bases > max * 1.1; i++) {
        lo2 = hi2;
        hi2 = at(hi2.hunt * 4);
        tell(0.06 + 0.01 * i);
      }
      for (let i = 0; i < 6 && hi2.bases <= max * 1.1; i++) {
        const h = lo2.hunt ? Math.sqrt(lo2.hunt * hi2.hunt) : hi2.hunt / 12;
        if (h > hi2.hunt * 0.8) break;
        const p = at(h);
        if (p.bases > max * 1.1) lo2 = p;
        else hi2 = p;
        tell(0.1 + 0.01 * i);
      }
      M = hi2.m;
      cfg = M.cfg;
      seen.sort((a, b) => b.bases - a.bases);
      for (const p of seen) if (p.bases > max * 1.15 && (!offers.length || p.bases < offers.at(-1).bases * 0.6)) offers.push({ bases: p.bases, total: p.total });
    }
    tell(0.15);
    const tried = [], few = M.n <= 3 ? 4 : 2, trial = (hunt, m) => {
      const Q = m ?? model(data2, prices, { ...cfg, hunt }), p = choose(Q, (f) => tell(tried.length ? 0.8 + 0.03 * tried.length : 0.15 + 0.65 * f));
      if (!p) return null;
      const bases = visits(Q, p.sol.pol)[Q.start], t = { M: Q, pick: p, hunt, bases, cost: p.sol.R - hunt * bases, total: evaluate(Q, p.sol.pol, true).R, ok: bases <= max * 1.3 };
      tried.push(t);
      return t;
    };
    const one = trial(cfg.hunt ?? 0, M);
    if (!one) return { error: WHY_NOT };
    if (one.ok && one.bases > 8 && M.n <= 3) trial(one.hunt + one.cost / one.bases / 12);
    let lo = one.ok ? 0 : one.hunt, hi = one.ok ? one.hunt : 0;
    if (!one.ok || one.hunt && one.bases < max * 0.6) for (let k = 0; k < few; k++) {
      const h = hi && lo ? Math.sqrt(lo * hi) : hi ? hi / 6 : Math.max(lo * 4, one.cost / max / (k ? 1 : 8));
      if (hi && lo && hi < lo * 1.3) break;
      const t = trial(h);
      if (!t) break;
      if (t.ok) hi = h;
      else lo = h;
    }
    const fit = tried.filter((t) => t.ok), top = (fit.length ? fit : tried).reduce((a, b) => (fit.length ? b.cost < a.cost && b.total <= a.total : b.bases < a.bases) ? b : a), pick = top.pick;
    M = top.M;
    cfg = M.cfg;
    const { sol } = pick, { pol, F: F2, alias } = sol, x = visits(M, pol), n = M.n, S = M.S, desc = M.acts.map((a) => describe(M, a));
    const real = evaluate(M, pol, true), canon = new Map(F2.info.map((g2) => [g2.ph, g2]));
    const phase = (i) => {
      const g2 = F2.info[F2.of[i]];
      return canon.get(alias.get(g2.ph) ?? g2.ph);
    };
    const twinOf = (a) => M.twins.find((z) => z[0] === a)?.[1];
    const rows = /* @__PURE__ */ new Map(), rowOf = /* @__PURE__ */ new Map();
    let per = 0;
    for (const v of x) per += v;
    for (let i = 0; i < M.N; i++) {
      if (!(x[i] > 0) || S[i].goal) continue;
      const m = M.moves[i][pol[i]];
      if (m.r) continue;
      const ca = sol.ch[F2.of[i]], act = M.acts[ca]?.side && twinOf(ca) === m.a ? ca : m.a, g2 = phase(i), k = g2.ph + "|" + act;
      let r = rows.get(k);
      if (!r) rows.set(k, r = { k, g: g2, a: act, st: [], uses: 0, spend: 0, thrown: 0, id: rows.size });
      r.st.push(i);
      r.uses += x[i];
      r.spend += x[i] * m.cost;
      r.thrown += x[i] * (m.thrown || 0);
      rowOf.set(i, r);
    }
    const R = [...rows.values()], first = rowOf.get(M.start), link = R.map(() => /* @__PURE__ */ new Set());
    for (const r of R) for (const i of r.st) for (const j of M.moves[i][pol[i]].to) {
      const q = rowOf.get(j);
      if (q && q.g === r.g) link[r.id].add(q.id);
      else if (!q && !S[j].goal && !r.g.have.length && !r.g.fc) link[r.id].add(first.id);
    }
    const reach = link.map((_, i) => {
      const seen = /* @__PURE__ */ new Set([i]), st = [i];
      while (st.length) for (const j of link[st.pop()]) if (!seen.has(j)) {
        seen.add(j);
        st.push(j);
      }
      return seen;
    });
    const steps = [];
    for (const r of R) {
      let s = steps.find((s2) => s2.g === r.g && (r.g.fc > 0 && r.g.have.length > 1 || reach[r.id].has(s2.rows[0].id) && reach[s2.rows[0].id].has(r.id)));
      if (!s) steps.push(s = { g: r.g, rows: [] });
      s.rows.push(r);
      r.step = s;
    }
    const flow = (s) => {
      const out = /* @__PURE__ */ new Map(), H = s.g.have;
      s.uses = s.spend = s.back = 0;
      let stay = 0;
      for (const r of s.rows) {
        s.uses += r.uses;
        s.spend += r.spend;
        r.hit = 0;
        r.stay = 0;
        r.out = /* @__PURE__ */ new Map();
        for (const i of r.st) {
          const m = M.moves[i][pol[i]];
          m.to.forEach((j, z) => {
            const w = x[i] * m.p[z], t = S[j], q = rowOf.get(j), end = t.goal;
            if (!(w > 0)) return;
            const to = end ? "done" : q ? q.step : "restart", H2 = end ? M.side.map((_, k2) => k2) : q ? q.g.have : [];
            if (to === s || to === "restart" && s.rows.includes(first)) {
              stay += w;
              r.stay += w;
              if (to === "restart") s.back += w;
              return;
            }
            const gain = H2.filter((k2) => !H.includes(k2)), gone = end ? [] : H.filter((k2) => t.t[k2] !== 2), loss = gone.length || end ? gone : H.filter((k2) => q && !H2.includes(k2)), fr = !s.g.fc && t.fr ? t.fr : 0;
            if (to !== "restart") {
              const E = end ? s.endM ??= /* @__PURE__ */ new Map() : to.inM ??= /* @__PURE__ */ new Map(), extra = (d) => Math.max(0, t.used[d] - H2.filter((k2) => M.side[k2] === d).length), ab = t.flag || (M.acts[m.a].currency === "desecrate" && gain.length === 1 ? gain[0] + 1 : 0), key = [t.r, extra("prefix"), extra("suffix"), ab].join();
              E.set(key, (E.get(key) ?? 0) + w);
            }
            if (gain.length || end) r.hit += w;
            const gg0 = !end && F2.of[j] >= 0 ? F2.info[F2.of[j]] : null;
            const k = [end ? "done" : to === "restart" ? "restart" : steps.indexOf(to), gain.join(), loss.join(), fr].join("|");
            const mineO = r.out.get(k);
            if (mineO) mineO.p += w;
            else r.out.set(k, { to, gain, loss, fr, p: w, low: gg0?.low ? 1 : 0, full: gg0 && !gg0.room ? 1 : 0, four: gg0?.four ? 1 : 0 });
            let o = out.get(k);
            if (!o) out.set(k, o = { to, gain, loss, fr, p: 0, low: 0, full: 0, four: 0 });
            o.p += w;
            const gg = !end && F2.of[j] >= 0 ? F2.info[F2.of[j]] : null;
            if (gg) {
              if (gg.low) o.low += w;
              if (!gg.room) o.full += w;
              if (gg.four) o.four += w;
            }
          });
        }
      }
      s.out = [...out.values()].map((o) => ({ ...o, low: o.low / o.p, full: o.full / o.p, four: o.four / o.p, p: o.p / s.uses })).sort((a, b) => b.p - a.p);
      s.stay = stay / s.uses;
    };
    steps.forEach(flow);
    const usual = (E) => {
      const k = E ? [...E].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number) : [0, 0, 0, 0];
      return { r: k[0], p: k[1], s: k[2], ab: k[3] };
    };
    const line = [], good = (o) => o.to === "done" ? 1 : o.to === "restart" || line.includes(o.to) || o.loss.length || o.fr > n ? 0 : 1;
    for (let s = first.step; s && s !== "done"; ) {
      line.push(s);
      s = s.out.filter(good).sort((a, b) => b.p - a.p)[0]?.to;
    }
    const rest = steps.filter((s) => !line.includes(s)).sort((a, b) => a.g.have.length - b.g.have.length || b.uses - a.uses), order = [...line, ...rest], no = (t) => typeof t === "object" ? order.indexOf(t) : t;
    const cellText = (r) => {
      const c = /* @__PURE__ */ new Map();
      for (const i of r.st) {
        const g2 = F2.info[F2.of[i]], k = [g2.r, +g2.room, +g2.low, +g2.four, +g2.flag, +!!g2.two, +!!g2.many, +!!g2.oj, +!!g2.cap, g2.r === 1 ? g2.c : 0].join("");
        c.set(k, (c.get(k) ?? 0) + x[i]);
      }
      return [...c].filter(([, v]) => v > r.uses * 2e-3).map(([k, v]) => ({ p: v / r.uses, r: +k[0], room: +k[1], low: +k[2], four: +k[3], flag: +k[4], two: +k[5], many: +k[6], oj: +k[7], cap: +k[8], c: +k[9] }));
    };
    const outSteps = order.map((s, no0) => {
      const sweep2 = (r) => M.acts[r.a].currency === "annul" && !M.acts[r.a].light && s.g.aim >= 0 && r.st.every((i) => F2.info[F2.of[i]].many), two = (r) => sweep2(r) || s.g.fc && r.st.every((i) => F2.info[F2.of[i]].two) ? 0 : 1, rw = s.rows.sort((a, b) => S[a.st[0]].r - S[b.st[0]].r || two(a) - two(b) || b.uses - a.uses).map((r) => {
        const d = desc[r.a], thr = r.thrown / r.uses;
        return { ...d, sweep: sweep2(r), use: d.use.map((u2) => u2.n < 0 ? { ...u2, n: thr } : u2), cost: r.spend / r.uses, uses: r.uses, spend: r.spend, hit: r.hit / r.uses, when: cellText(r), stay: r.stay / r.uses, out: [...r.out.values()].map((o) => ({ ...o, to: no(o.to), p: o.p / r.uses })) };
      });
      const all = s.rows.flatMap((r) => r.st), rep = all.reduce((a, b) => x[b] > x[a] ? b : a), u = s.uses, avg = (V) => all.reduce((a, i) => a + x[i] * V[i], 0) / u;
      return {
        rows: rw,
        have: s.g.have,
        aim: s.g.have.length ? s.g.aim : pick.lead,
        f: s.g.fc,
        r: Math.min(...all.map((i) => S[i].r)),
        r2: Math.max(...all.map((i) => S[i].r)),
        start: s === first.step,
        main: no0 < line.length,
        uses: u,
        spend: s.spend,
        stay: s.stay,
        back: s.back / s.uses,
        left: avg(real.V),
        worth: Math.max(0, real.R - avg(real.V)),
        arr: s === first.step ? usual(null) : usual(s.inM),
        end: usual(s.endM),
        rep,
        free: { p: all.some((i) => S[i].used.prefix < S[i].max.prefix), s: all.some((i) => S[i].used.suffix < S[i].max.suffix) },
        out: s.out.map((o) => ({ ...o, to: no(o.to) }))
      };
    });
    const buy = /* @__PURE__ */ new Map();
    for (const s of outSteps) for (const r of s.rows) for (const u of r.use) {
      const b = buy.get(u.name) ?? { name: u.name, id: u.id, n: 0, ex: 0 };
      b.n += r.uses * u.n;
      b.ex += r.uses * u.n * u.price;
      buy.set(u.name, b);
    }
    if (cfg.keep) cfg.keep.tried = tried, cfg.keep.M = M, cfg.keep.sol = sol;
    const clicks = outSteps.reduce((a, s) => a + s.uses, 0);
    if (offers.length) {
      const e = evaluate(M, freePolicy(M), true), k = Math.min(1.4, Math.max(1, e ? real.R / e.R : 1.15), 1.4);
      offers = offers.map((o) => ({ ...o, total: o.total * Math.max(1.1, k) }));
    }
    const over = tried.filter((t) => !t.ok).map((t) => ({ bases: t.bases, total: t.total })).sort((a, b) => a.total - b.total).filter((t, i, L) => !L.slice(0, i).some((u) => u.bases <= t.bases * 1.5));
    offers = [...offers.filter((o) => !over.some((t) => t.bases < o.bases * 2 && o.bases < t.bases * 2)), ...over].sort((a, b) => a.bases - b.bases).reduce((L, o) => L.length && o.total > L.at(-1).total * 0.95 ? L : [...L, o], []).reverse();
    return { total: real.R, withTime: sol.R, best: Math.min(M.free, sol.R), bases: x[M.start], offers, limited: (cfg.hunt ?? 0) > 0, clicks, hours: (clicks * ORB_S + x[M.start] * BASE_S) / 3600, steps: outSteps, order: F2.ords.find((o) => o[0] === pick.lead), alts: F2.ords.map((o) => o[0]).filter((t) => t !== pick.lead), starts: pick.starts, buy: [...buy.values()], luck: luck(M, pol, per), sides: M.side, count: M.N };
  }

  // worker.ts
  var g = self;
  var data = null;
  g.CRAFT_CALCUL = (msg, tell) => {
    if (msg.donnees) data = indexPatch(msg.donnees.mods, msg.donnees.bases);
    if (!msg.cfg) return null;
    const P = indexPrices(msg.sheet);
    return plan(data, P, msg.cfg, tell);
  };
  if (typeof g.document === "undefined") g.onmessage = (e) => {
    let r;
    try {
      let t = 0;
      r = g.CRAFT_CALCUL(e.data, (f) => {
        if (Date.now() - t > 150) {
          t = Date.now();
          g.postMessage({ f });
        }
      });
    } catch (x) {
      r = { error: String(x?.message ?? x) };
    }
    if (r) g.postMessage({ r });
  };
})();
