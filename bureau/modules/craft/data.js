/* Données relevées les 28 et 29 décembre 2026, ligue Conquerors of Wraeclast.
   Paliers : raiddex.com. Poids : estimations de la communauté, totaux par groupe relevés sur poe2fun.com.
   Chaque palier : [niveau d'objet requis, poids, valeur], du meilleur au pire. */
(function (root) {
  // Répartit un total de groupe à parts égales quand le détail par palier n'est pas connu.
  const T = (rows, w) => rows.split(';').map((r, i) => { const k = r.indexOf(':'); return [+r.slice(0, k), Array.isArray(w) ? w[i] : w, r.slice(k + 1)]; });
  const SHORT = { physpct: '% Physical Damage', physflat: 'flat Physical Damage', hybrid: 'Physical + Accuracy', life: 'maximum Life', lifepct: '% maximum Life', mana: 'maximum Mana', manapct: '% maximum Mana', es: 'Energy Shield', espct: '% Energy Shield', melee: 'Melee Skills', spelll: 'Spell Skills', proj: 'Projectile Skills', minion: 'Minion Skills' };
  const G = (id, side, name, rows, w, ex) => ({ id, side, name, short: SHORT[id] || name.replace(/^\W*(Adds|Gain|Leeches)?[\s+#%]*(increased|reduced|to|of)?\s*/, ''), tiers: T(rows, w), ex });
  const attr = '74:31–33;66:28–30;55:25–27;44:21–24;33:17–20;22:13–16;11:9–12;1:5–8';

  // Sur les masses, les totaux publiés à partir des niveaux 35 et 50 montrent que les hauts paliers
  // élémentaires et de précision pèsent moins : on recale la répartition dessus.
  const cal = (lv, tot) => {
    const u = tot / lv.length, a = lv.map(l => l >= 50 ? u * .63 : l >= 35 ? u * 1.263 : 0);
    const rest = lv.filter(l => l < 35).length, left = tot - a.reduce((x, y) => x + y, 0);
    return a.map(x => x || left / rest);
  };
  const el = [81, 75, 65, 60, 54, 46, 33, 16, 8, 1];

  const sword = [
    G('physpct', 'P', '#% increased Physical Damage', '82:170–179;75:155–169;60:135–154;46:110–134;33:85–109;16:65–84;8:50–64;1:40–49', [25, 50, 100, 200, 400, 1000, 1000, 1000]),
    G('physflat', 'P', 'Adds # Physical Damage', '75:34–51 to 58–86;65:27–41 to 46–69;60:21–32 to 36–54;54:17–27 to 30–45;46:13–20 to 23–34;33:10–16 to 18–28;16:7–11 to 14–21;8:5–8 to 9–14;1:2–3 to 5–7', [100, 200, 400, 600, 1000, 1000, 1000, 1000, 1000]),
    G('hybrid', 'P', '#% increased Physical Damage + Accuracy', '81:75–79;70:65–74;65:55–64;54:45–54;38:35–44;23:25–34;14:20–24;8:15–19', [100, 200, 400, 600, 1000, 1000, 1000, 1000]),
    G('fire', 'P', 'Adds # Fire Damage', '81:123–143 to 187–216;75:93–119 to 142–182;65:67–89 to 102–137;60:51–64 to 77–98;54:36–49 to 54–74;46:27–34 to 41–52;33:17–25 to 27–39;16:10–16 to 17–26;8:5–9 to 9–15;1:2–4 to 5–7', cal(el, 8820)),
    G('cold', 'P', 'Adds # Cold Damage', '81:102–114 to 154–173;75:77–98 to 115–148;65:55–74 to 84–111;60:42–53 to 64–81;54:29–40 to 45–61;46:23–28 to 35–43;33:15–22 to 23–32;16:9–13 to 14–22;8:5–8 to 8–13;1:2–3 to 4–6', cal(el, 5880)),
    G('light', 'P', 'Adds # Lightning Damage', '81:1–18 to 283–328;75:1–15 to 219–275;65:1–12 to 154–212;60:1–8 to 117–149;54:1–6 to 85–112;46:1–4 to 73–81;33:1–4 to 48–70;16:1–3 to 28–40;8:1–2 to 17–25;1:1 to 6–10', cal(el, 5880)),
    G('acc', 'P', '+# to Accuracy Rating', '76:451–550;67:347–450;58:237–346;48:168–236;36:124–167;26:85–123;18:61–84;13:33–60;8:11–32', cal([76, 67, 58, 48, 36, 26, 18, 13, 8], 5700)),
    G('eledmg', 'P', '#% increased Elemental Damage with Attacks', '81:120–139;60:100–119;46:86–99;33:72–85;16:48–71;4:34–47', 500),
    G('as', 'S', '#% increased Attack Speed', '77:26–28;60:23–25;45:20–22;37:17–19;30:14–16;22:11–13;11:8–10;1:5–7', [100, 200, 500, 500, 1000, 1000, 1000, 1000]),
    G('melee', 'S', '+# to Level of all Melee Skills', '81:5;55:4;36:3;18:2', [100, 250, 500, 750]),
    G('critdmg', 'S', '+#% to Critical Damage Bonus', '73:23–25;59:20–22;44:17–19;30:14–16;21:12–13;8:10–11', [125, 250, 500, 1000, 1000, 1000]),
    G('str', 'S', '+# to Strength', attr, 1000),
    G('req', 'S', '#% reduced Attribute Requirements', '60:35;52:30;40:25;32:20;24:15', 1000),
    G('lleech', 'S', 'Leeches #% of Physical Damage as Life', '65:9–9.9;54:8–8.9;38:7–7.9;21:6–6.9', 1000),
    G('mleech', 'S', 'Leeches #% of Physical Damage as Mana', '65:8–8.9;54:7–7.9;38:6–6.9;21:5–5.9', 1000),
    G('lkill', 'S', 'Gain # Life per Enemy Killed', '77:69–84;66:54–68;55:41–53;44:29–40;33:19–28;22:10–18;11:7–9;1:4–6', 750),
    G('mkill', 'S', 'Gain # Mana per Enemy Killed', '78:36–45;67:28–35;56:21–27;45:15–20;34:10–14;23:6–9;12:4–5;1:2–3', 750),
    G('lhit', 'S', 'Gain # Life per Enemy Hit', '40:5;30:4;20:3;8:2', 1000),
    G('stun', 'S', '#% increased Stun Buildup', '74:71–80;58:61–70;44:51–60;30:41–50;20:31–40;5:21–30', 1000),
    G('lightr', 'S', '#% increased Light Radius + Accuracy', '30:15;15:10;8:5', 1000)
  ];

  const def = '65:39–44;54:33–38;46:27–32;33:21–26;16:15–20;2:10–14';
  const amulet = [
    G('spirit', 'P', '+# to Spirit', '54:47–50;46:43–46;33:38–42;25:34–37;16:30–33', [400, 500, 500, 500, 500]),
    G('life', 'P', '+# to maximum Life', '60:140–159;54:120–139;46:100–119;38:80–99;33:60–79;24:40–59;16:30–39;6:20–29;1:10–19', 1000),
    G('lifepct', 'P', '#% increased maximum Life', '75:7–8;60:5–6;33:3–4', 300),
    G('mana', 'P', '+# to maximum Mana', '82:180–189;75:165–179;70:150–164;65:125–149;60:105–124;54:90–104;46:80–89;38:65–79;33:55–64;25:35–54;16:25–34;6:15–24;1:10–14', 1000),
    G('manapct', 'P', '#% increased maximum Mana', '75:7–8;60:5–6;33:3–4', 300),
    G('es', 'P', '+# to maximum Energy Shield', '80:80–89;70:71–79;65:62–70;54:52–61;46:42–51;33:34–41;25:25–33;16:21–24;11:15–20;1:8–14', 1000),
    G('armpct', 'P', '#% increased Armour', '75:45–50;' + def, 1000),
    G('evapct', 'P', '#% increased Evasion Rating', '77:45–50;70:39–44;54:33–38;46:27–32;33:21–26;16:15–20;2:10–14', 1000),
    G('espct', 'P', '#% increased maximum Energy Shield', '75:45–50;' + def, 1000),
    G('acc', 'P', '+# to Accuracy Rating', '67:347–450;58:237–346;48:168–236;36:124–167;26:85–123;18:61–84;11:33–60;1:11–32', 750),
    G('rarp', 'P', '#% increased Rarity of Items found (prefix)', '47:16–19;29:12–15;10:8–11', 1000),
    G('spell', 'P', '#% increased Spell Damage', '75:42–48;60:35–41;46:29–34;33:24–28;16:19–23;1:14–18', 1000),
    G('melee', 'S', '+# to Level of all Melee Skills', '75:3;41:2;5:1', [100, 250, 500], 'lvl'),
    G('spelll', 'S', '+# to Level of all Spell Skills', '75:3;41:2;10:1', [100, 250, 500], 'lvl'),
    G('proj', 'S', '+# to Level of all Projectile Skills', '75:3;41:2;5:1', [100, 250, 500], 'lvl'),
    G('minion', 'S', '+# to Level of all Minion Skills', '75:3;41:2;5:1', [100, 250, 500], 'lvl'),
    G('str', 'S', '+# to Strength', attr, 1000), G('dex', 'S', '+# to Dexterity', attr, 1000), G('int', 'S', '+# to Intelligence', attr, 1000),
    G('allattr', 'S', '+# to all Attributes', '82:23–24;75:21–22;66:19–20;55:17–18;44:14–16;33:11–13;22:8–10;11:5–7;1:2–4', 800),
    G('fres', 'S', '+#% to Fire Resistance', '82:41–45;71:36–40;60:31–35;48:26–30;36:21–25;24:16–20;12:11–15;1:6–10', 1000),
    G('cres', 'S', '+#% to Cold Resistance', '82:41–45;71:36–40;60:31–35;50:26–30;38:21–25;26:16–20;14:11–15;1:6–10', 1000),
    G('lres', 'S', '+#% to Lightning Resistance', '82:41–45;71:36–40;60:31–35;49:26–30;37:21–25;25:16–20;13:11–15;1:6–10', 1000),
    G('allres', 'S', '+#% to all Elemental Resistances', '80:17–18;68:15–16;54:12–14;40:9–11;26:6–8;12:3–5', 800),
    G('chres', 'S', '+#% to Chaos Resistance', '81:24–27;68:20–23;56:16–19;44:12–15;30:8–11;16:4–7', 250),
    G('regen', 'S', '# Life Regeneration per second', '75:29.1–33;68:23.1–29;58:18.1–23;47:13.1–18;35:9.1–13;26:6.1–9;17:4.1–6;11:3.1–4;5:2.1–3;1:1–2', 1000),
    G('mregen', 'S', '#% increased Mana Regeneration Rate', '79:60–69;55:50–59;42:40–49;29:30–39;18:20–29;1:10–19', 1000),
    G('crit', 'S', '#% increased Critical Hit Chance', '72:35–40;58:30–34;44:25–29;30:20–24;20:15–19;5:10–14', [125, 250, 500, 1000, 1000, 1000]),
    G('critdmg', 'S', '#% increased Critical Damage Bonus', '74:35–39;59:30–34;45:25–29;31:20–24;21:15–19;8:10–14', [125, 250, 500, 1000, 1000, 1000]),
    G('rars', 'S', '#% increased Rarity of Items found (suffix)', '40:15–18;24:11–14;3:6–10', 1000),
    G('reclife', 'S', '#% of Damage taken Recouped as Life', '79:22–24;68:19–21;56:16–18;44:13–15;30:10–12', 500),
    G('recmana', 'S', '#% of Damage taken Recouped as Mana', '80:22–24;69:19–21;57:16–18;45:13–15;31:10–12', 500)
  ];

  // Prix poe.ninja en Divine Orbs, relevés le 28 décembre 2026.
  const div = {
    transmute: .0007641, 'greater-orb-of-transmutation': .001161, 'perfect-orb-of-transmutation': .05547,
    aug: .0007452, 'greater-orb-of-augmentation': .001204, 'perfect-orb-of-augmentation': .2139,
    regal: .002415, 'greater-regal-orb': .005838, 'perfect-regal-orb': .06773,
    exalted: .002898, 'greater-exalted-orb': .01725, 'perfect-exalted-orb': 2.40,
    chaos: .04822, 'greater-chaos-orb': .1473, 'perfect-chaos-orb': 3.65,
    annul: .3989, 'fracturing-orb': 4.10,
    'omen-of-sinistral-exaltation': .06851, 'omen-of-dextral-exaltation': .03547,
    'omen-of-sinistral-annulment': 7.45, 'omen-of-dextral-annulment': 6.26,
    'omen-of-sinistral-erasure': 7.09, 'omen-of-dextral-erasure': 5.70,
    'greater-essence-of-abrasion': .005090, 'greater-essence-of-haste': .02566,
    'greater-essence-of-the-body': .001017, 'greater-essence-of-the-mind': .000256, 'greater-essence-of-ruin': .01343
  };
  root.DATA = {
    bases: {
      sword: { name: 'Two Hand Sword', fr: 'Épée à deux mains', groups: sword, essences: [{ id: 'greater-essence-of-abrasion', name: 'Greater Essence of Abrasion', group: 'physflat', lvl: 60 }, { id: 'greater-essence-of-haste', name: 'Greater Essence of Haste', group: 'as', lvl: 60 }] },
      amulet: { name: 'Amulet', fr: 'Amulette', groups: amulet, essences: [{ id: 'greater-essence-of-the-body', name: 'Greater Essence of the Body', group: 'life', lvl: 46 }, { id: 'greater-essence-of-the-mind', name: 'Greater Essence of the Mind', group: 'mana', lvl: 54 }, { id: 'greater-essence-of-ruin', name: 'Greater Essence of Ruin', group: 'chres', lvl: 56 }] }
    }, div, exPerDiv: 345, date: '28 décembre 2026'
  };
})(typeof self !== 'undefined' ? self : globalThis);
