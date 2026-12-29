"use strict";
(function(root){
/* ---------- DONNEES ---------- */
const ZONES={
1:[["G1_1","The Riverbank"],["G1_2","Clearfell"],["G1_3","Mud Burrow"],["G1_4","The Grelwood"],["G1_5","The Red Vale"],["G1_6","The Grim Tangle"],["G1_7","Cemetery of the Eternals"],["G1_9","Tomb of the Consort"],["G1_8","Mausoleum of the Praetor"],["G1_11","Hunting Grounds"],["G1_12","Freythorn"],["G1_13_1","Ogham Farmlands"],["G1_13_2","Ogham Village"],["G1_14","The Manor Ramparts"],["G1_15","Ogham Manor"]],
2:[["G2_1","Vastiri Outskirts"],["G2_10_1","Mawdun Quarry"],["G2_10_2","Mawdun Mine"],["G2_2","Traitor's Passage"],["G2_3","The Halani Gates"],["G2_13","Trial of the Sekhemas"],["G2_5_1","Mastodon Badlands"],["G2_5_2","The Bone Pits"],["G2_4_1","Keth"],["G2_4_2","The Lost City"],["G2_4_3","Buried Shrines"],["G2_6","Valley of the Titans"],["G2_7","The Titan Grotto"],["G2_8","Deshar"],["G2_9_1","Path of Mourning"],["G2_9_2","The Spires of Deshar"],["G2_12","Dreadnought"]],
3:[["G3_1","Sandswept Marsh"],["G3_3","Jungle Ruins"],["G3_4","The Venom Crypts"],["G3_2_1","Infested Barrens"],["G3_5","Chimeral Wetlands"],["G3_10","The Trial of Chaos"],["G3_6_1","Jiquani's Machinarium"],["G3_6_2","Jiquani's Sanctum"],["G3_2_2","The Matlan Waterways"],["G3_7","The Azak Bog"],["G3_8","The Drowned City"],["G3_9","The Molten Vault"],["G3_11","Apex of Filth"],["G3_12","Temple of Kopec"],["G3_14","Utzaal"],["G3_16","Aggorat"],["G3_17","The Black Chambers"]],
4:[["G4_1_1","Isle of Kin"],["G4_1_2","Volcanic Warrens"],["G4_2_1","Kedge Bay"],["G4_2_2","Journey's End"],["G4_5_1","Abandoned Prison"],["G4_5_2","Solitary Confinement"],["G4_3_1","Whakapanu Island"],["G4_3_2","Singing Caverns"],["G4_7","Shrike Island"],["G4_4_1","Eye of Hinekora"],["G4_4_2","Halls of the Dead"],["G4_4_3","Trial of the Ancestors"],["G4_8b","Arastas"],["G4_10","The Excavation"],["G4_13","Plunder's Point"],["G4_11_1b","Ngakanu"],["G4_11_2","Heart of the Tribe"]],
5:[["G5_1","Oriath Harbour"],["G5_2","Slums of Theopolis"],["G5_3_1","The Cisterns"],["G5_5","Plaza of Patrons"],["G5_6","The Grand Arena"],["G5_7","Eternal Pantheon"],["G5_8_1","The Hallowed Tombs"],["G5_8_2","Blighted Crypt"],["G5_9","Gardens of Cecilia"],["G5_10","Fallen Estates"],["G5_11","Estate of the High Templar"],["G5_12","The Undercroft"],["G5_4","Den of Pleasure"],["G5_13","Cradle of the Nine"],["G5_14","The Procession Hall"],["G5_15","Noble Terraces"],["G5_16","Square of the Saviour"]],
6:[["G6_1","Corrupted Expanse"],["G6_3","Doryani's Dream"],["G6_4","Tavakai's Dream"],["G6_2","Asala's Dream"],["G6_5","Oriana's Dream"],["G6_6_1","Domain of the Beast"],["G6_6_2","Nexus of Nightmare"]]};
const CATS=[["R","Récompenses facultatives","showSide"],["C","Coffres et combats facultatifs","showLoot"],["T","Ligue Conquerors : troupes et missions","showTroops"]];
const TOWNS={G1_town:"Clearfell Encampment",G2_town:"The Ardura Caravan",G3_town:"Ziggurat Encampment",G4_town:"Kingsmarch",G5_town:"The Hideaway",G6_town:"All That Remains",G3_10_Airlock:"The Temple of Chaos",G_Endgame_Town:"The Ziggurat Refuge"};
/* det: "passive" = message de points ; npc = boss qui parle (end = replique finale certaine) ; asc = ascendance ; sinon manuel */
const ITEMS=[
["beira",1,"G1_2","+10 % résistance froid","Tuer Beira of the Rotten Pack",{npc:"Beira of the Rotten Pack"}],
["crowbell",1,"G1_11","+2 points de passif","Tuer The Crowbell, puis utiliser le livre","passive"],
["king",1,"G1_12","+30 esprit","Activer les autels de Rituel, puis battre The King in the Mists",{npc:"The King in the Mists",end:"We will meet again"}],
["lute",1,"G1_13_1","+2 points de passif","Ramasser le luth","passive"],
["candle",1,"G1_15","+20 vie maximale","Tuer Candlemass, the Living Rite"],
["asc1",2,"G2_13","1re ascendance","Finir l'Épreuve des Sekhemas, puis choisir sa classe","asc"],
["kabala",2,"G2_4_1","+2 points de passif","Tuer Kabala, puis utiliser le livre","passive"],
["titans",2,"G2_6","Emplacement de charme + bonus au choix","Poser une relique (Kabala ou Sun Clan) sur l'autel"],
["letter",2,"G2_8","+2 points de passif","Trouver la Final Letter, puis la donner à Shambrin en ville","passive"],
["garukhan",2,"G2_9_2","+10 % résistance foudre","Activer l'autel des Sisters of Garukhan"],
["silver",3,"G3_3","+2 points de passif","Tuer Mighty Silverfist, puis utiliser le livre","passive"],
["venom",3,"G3_4","Bonus au choix (définitif)","Rapporter la Venom Vial à Servi : régén. de mana, seuil d'altération ou d'étourdissement"],
["blackjaw",3,"G3_6_1","+10 % résistance feu","Tuer Blackjaw, the Remnant",{npc:"BlackJaw"}],
["asc2",3,"G3_10","2e palier d'ascendance","Finir l'Épreuve du Chaos",{npc:"The Trialmaster",end:["Your merits are not without reward","A trial well completed"]}],
["ignagduk",3,"G3_7","+30 esprit","Tuer Ignagduk, the Bog Witch",{npc:"Ignagduk, the Bog Witch"}],
["heart",3,"G3_16","+2 points de passif","Sacrificial Heart (tombe sur les Vaal Goliaths d'Utzaal et d'Aggorat) à sacrifier sur l'autel","passive"],
["omni",4,"G4_2_2","+2 points de passif","Quête Dark Mists : revenir avec les Verisium Spikes et tuer Omniphobia","passive"],
["prison",4,"G4_5_1","Bonus de flasque au choix","Bénédiction de la Goddess of Justice"],
["shark",4,"G4_3_1","Bonus défensif au choix (définitif)","Tuer le Great White One et donner la Shark Fin à Kaimana"],
["silent",4,"G4_4_1","+5 % mana maximal","Se recueillir dans le Silent Hall"],
["tatT",4,"G4_4_2","Tatouage : +5 Dex ou +5 % foudre","Épreuve de Tawhoa, puis utiliser le tatouage",{npc:"Hinekora",end:"The cycle of life continues",sure:0}],
["tatS",4,"G4_4_2","Tatouage : +5 Int ou +5 % froid","Épreuve de Tasalio, puis utiliser le tatouage",{npc:"Hinekora",end:"The sea holds many secrets",sure:0}],
["tatN",4,"G4_4_2","Tatouage : +5 For ou +5 % feu","Épreuve de Ngamahu, puis utiliser le tatouage",{npc:"Hinekora",end:"The warrior emerges",sure:0}],
["yama",4,"G4_4_3","+2 points de passif","Battre Yama The White, puis parler à Hinekora","passive"],
["cistern",5,"G5_3_1","+5 % vie maximale","Dégager l'obstruction dans les Cisterns"],
["thrax",5,"G5_6","+2 points de passif","Tuer Thrax, Cyclops of Trarthus","passive"],
["skull",5,"G5_8_2","+40 esprit","Prendre le Gemcrust Skull",{npc:"Elwynian",end:"Let's not tell Cedrus",sure:0}],
["armando",5,"G5_4","+2 points de passif","Tuer Armando, the Showman","passive"],
["oriana",6,"G6_5","+2 points de passif","Tuer Oriana, the Fractured","passive"],
["beast",6,"G6_6_2","+2 points de passif","Tuer The Beast, puis parler à Doryani au Ziggurat Refuge","passive"]
].map(a=>({id:a[0],act:a[1],zone:a[2],gain:a[3],how:a[4],det:a[5]||null}));
const BASE=["Warrior","Ranger","Witch","Sorceress","Mercenary","Monk","Huntress","Druid","Knight","Shadow","Templar","Duelist","Marauder"];
const ZN={...TOWNS},ZA={};for(const a in ZONES)for(const[z,n]of ZONES[a]){ZN[z]=n;ZA[z]=+a}
for(const t in TOWNS){const m=t.match(/^G(\d)_/);if(m)ZA[t]=+m[1]}
/* objectifs de zone : [zone, texte, PNJ, repliques de fin]. Sans replique de fin : "a confirmer" si on quitte la zone vivant apres le combat */
/* The Hooded One commente chaque piece de l'arme, quel que soit l'ordre des iles */
const PIECE=["we must find the others","Look for the last piece","This is the final piece"];
const OBJ=[
["G1_1","Tuer The Bloated Miller","The Bloated Miller"],
["G1_4","Trouver Una","Una",["I'll wait here"]],
["G1_4","Activer les runes pour Una","Una",["Good. Now the others"]],
["G1_5","Tuer The Rust King","The Rust King"],
["G1_6","Una ouvre le passage","Una",["The old magicks still thrive"]],
["G1_7","Parler à Lachlann the Lost","Lachlann the Lost",["Quickly! My family"]],
["G1_7","Tuer Lachlann of Endless Lament","Lachlann of Endless Lament",["Together... at last"]],
["G1_9","Tuer Asinia, the Praetor's Consort","Asinia, the Praetor's Consort"],
["G1_8","Tuer Draven, the Eternal Praetor","Draven, the Eternal Praetor"],
["G1_11","Course avec Delwyn","Delwyn"],
["G1_13_2","Libérer Leitis","Leitis",["Greatwolf take you"]],
["G1_13_2","Tuer The Executioner","The Executioner"],
["G1_15","Vaincre Count Geonor","Geonor, the Putrid Wolf",["Yes... Find her. Kill her"]],
["G2_10_2","Tuer Rudja","Rudja, the Dread Engineer,Rudja, Dread Engineer"],
["G2_10_2","Sauver Risu","Risu, Faridun Defector",["Winds praise you"]],
["G2_2","Vaincre Balbala, the Traitor","Balbala, the Traitor,Balbala"],
["G2_3","Affronter Jamanra, puis prendre les escaliers","Sekhema Asala",["This is no natural sandstorm"]],
["G2_5_2","Tuer Iktab et Ekbab","Iktab, the Deathlord"],
["G2_4_3","Tuer Azarian, the Forsaken Son","Azarian, the Forsaken Son",["She didn't... want me"]],
["G2_4_3","Parler à The Water Goddess","The Water Goddess",["At last... death... Thank you"]],
["G2_12","Tuer Jamanra, the Abomination","Jamanra, the Abomination",["You have accomplished... nothing"]],
["G3_6_2","Charger le Soul Core","Alva",["The Soul Core is charged"]],
["G3_9","Tuer Mektul, the Forgemaster","Mektul, the Forgemaster"],
["G3_11","Tuer The Queen of Filth","The Queen of Filth,Queen of Filth"],
["G3_12","Tuer Ketzuli, High Priest of the Sun","Ketzuli, High Priest of the Sun"],
["G3_12","Ouvrir l'apex avec Alva","Alva",["The apex - it's opening"]],
["G3_14","Tuer Viper Napuatzi","Viper Napuatzi"],
["G3_17","Vaincre Doryani et le ramener","Alva",["Best you start talking then"]],
["G4_1_2","Tuer Krutog, Lord of Kin","Krutog, Lord of Kin"],
["G4_1_2","Libérer Matiki","Matiki",["Open this bloody cage"]],
["G4_2_2","Tuer Captain Hartlin","Captain Hartlin",["Do not... believe his lies"]],
["G4_3_2","Tuer Diamora, the Song of Death","Diamora, the Song of Death,The Hooded One",["We could have been... so much more",...PIECE]],
["G4_4_1","Épreuve de Maata (Tawhoa)","Maata",["The forest smiles upon your bravery"]],
["G4_4_1","Épreuve de Rakiata (Tasalio)","Rakiata",["Tasalio smiles upon your fluidity"]],
["G4_4_1","Épreuve de Kaom (Ngamahu)","Kaom",["Ngamahu smiles upon your strength"]],
["G4_4_1","Entrer dans les Halls of the Dead","Hinekora",["The Ancestors see you"]],
["G4_4_2","Battre Yama The White","Yama The White",["Yama sees you. You are worthy"]],
["G4_5_2","Vaincre The Prisoner","The Prisoner,The Hooded One",["You cannot wound me... I cannot die",...PIECE]],
["G4_7","Tuer Scourge of the Skies","The Hooded One",PIECE],
["G4_8b","Suivre Benedictus et Kanu","Benedictus, First Herald of Utopia",["Come, Kanu"]],
["G4_13","The Runeseeker : explorer le Deserted Post","Farrow",["get it back to Kingsmarch"]],
["G4_10","Vaincre Benedictus","Benedictus, First Herald of Utopia",["My lady... you must take your leave"]],
["G4_11_2","Vaincre Tavakai","Tavakai",["Do... what you must"]],
["G5_1","Tuer Odyg, the Watch Sergeant","Odyg, the Watch Sergeant"],
["G5_7","Parler à Innocence","Innocence",["I know."]],
["G5_10","Tuer Ayon, Gemling Commander","Ayon, Gemling Commander"],
["G5_12","Tuer Rafe, the Pleasant","Rafe, the Pleasant"],
["G5_14","Affronter Sicarius, Hand of Truth","Sicarius, Hand of Truth",["Enough!"]],
["G5_15","Tuer Magnus et Sicarius","Magnus, Gavel of the Saviour"],
["G5_16","Tuer Lumerius, the Saviour","Lumerius, the Saviour",["Ugh! I have failed you"]],
["G6_2","Vaincre Asala, the Divine Sekhema","Asala, the Divine Sekhema",["No! The waters are mine"]],
["G6_3","Vaincre Doryani, the Prodigium","Doryani, the Prodigium",["What have you done!? I must"]],
["G6_4","Vaincre Tavakai, The Ngakuramakoi","Tavakai, The Ngakuramakoi",["This... this cannot be"]],
["G6_6_2","Tuer The Beast","The Hooded One",["And so at last... it is done"]],
["G1_7","Ouvrir le Memorial Gate","Lachlann the Lost",["At last! It's open"]],
["G4_2_2","Libérer Freya","Freya Hartlin",["I am finally free"]],
["G4_5_1","Tuer Veron, Eternal Vivisector","Veron, Eternal Vivisector"],
["G4_8b","Tuer Missionary Lorandis","Missionary Lorandis",["Why did it come to this"]],
["G4_10","Laisser The Hooded One ouvrir la voie","The Hooded One",["This will take most of my strength"]],
["G5_1","Libérer Cedrus","Cedrus",["Much appreciated"]],
["G5_2","Tuer Ursea (facultatif)","Ursea, Matron of the Slumborn"],
["G5_5","Rendre Veronica à Cedrus","Cedrus",["Oh, how I've missed you, Veronica"]],
["G5_8_1","Tuer Derian (facultatif)","Derian, Plagued Groundskeeper"],
["G5_11","Placer les bustes","Elwynian",["you woke him up"]],
["G5_14","Tuer Nero, Pontifex of Utopia","Nero, Pontifex of Utopia",["I will not yield"]],
["G5_13","Écouter Innocence une dernière fois","Innocence",["You... are the best of us"]],
["G5_15","Ouvrir la Sea Gate","Cedrus",["We made it. Now... let's drop"]],
["G6_1","Ouvrir le passage vers Oriana","The Hooded One",["It is done. Go. Face her nightmare"]],
["G6_2","Libérer Kaladi (facultatif)","Kaladi, the Water Priestess"],
/* boss obligatoires muets : valides quand on atteint la zone suivante de la route */
["G2_1","Tuer Rathbreaker","",null,"G2_10_1"],
["G2_7","Tuer Zalmarath","",null,"G2_8"],
["G2_9_2","Tuer Tor Gul","",null,"G2_12"],
["G3_3","Trouver The Venom Crypts","",null,"G3_4"],
["G3_5","Tuer Xyclucian","",null,"G3_6_1"],
["G3_6_2","Tuer Zicoatl","",null,"G3_8"],
["G4_8b","Tuer Torvian, Hand of the Saviour","",null,"G4_10"],
["G5_3_1","Tuer The Vermin Lord","",null,"G5_5"],
["G5_11","Tuer Siro","",null,"G5_12"],
["G5_13","Tuer Paulius","",null,"G5_14"]
].map(a=>({id:"o:"+a[0]+":"+a[1],zone:a[0],gain:a[1],how:"",npcs:a[2]?a[2].split(/,(?=[A-Z])/):[],end:a[3]||null,proof:a[4]||null}));
/* facultatif, invisible dans le journal : [zone, objectif, recompense] */
const LOOT=new Set(["Interrupteur caché derrière le pilier (Forgotten Riches)","Ouvrir l'Armoury avec le levier","Tuer l'Admiral, puis ouvrir le coffre du Fair Marylene","Trouver Rafe's Confession","Ring of Statues","Hedge Maze et Unfinished Match","Wine Cellar","Bureau d'Oriana"]);
/* cat : R recompense garantie, C coffre ou combat, T renforts de la ligue Conquerors */
const SIDE=[
["G1_2","Fouiller l'Abandoned Stash","Gemme brute de compétence"],
["G1_3","Tuer The Devourer","Gemme brute de support"],
["G1_4","Tuer Brambleghast","Gemme brute de compétence"],
["G1_4","Chaudron de la hutte d'Areagne","Gemme brute de support, flasques"],
["G1_6","Tuer le Rotten Druid","Gemme brute de support"],
["G1_7","Fouiller les Ancient Ruins, au bord de la zone","Un anneau"],
["G1_9","Embuscade de l'Embattled Trove","Gemme brute de support"],
["G1_8","Interrupteur caché derrière le pilier (Forgotten Riches)","Or et coffres rares"],
["G1_11","Dryadic Ritual, au bord de la zone","Gemme brute de support"],
["G1_12","Quête de Finn","Un charme au choix"],
["G1_13_1","Crop Circle : tuer Feral Mutt","Gemme brute de compétence"],
["G1_13_2","Prendre les outils de Renly","Banc de recyclage en ville"],
["G1_13_2","Coffre du forgeron, à côté des outils","Artificer's Orb, Blank Rune"],
["G1_14","Prendre The Gallows Count's Decree","Gemme brute de support"],
["G2_10_1","Faridun War Cache, après un pont","Artificer's Orb"],
["G2_2","Ouvrir le Bell Chest","Gemme brute de compétence"],
["G2_5_2","Faire tomber la Sun Clan Relic","Pour l'autel de Valley of the Titans"],
["G2_4_1","Faire tomber la Kabala Clan Relic","Pour l'autel de Valley of the Titans"],
["G2_4_2","The Galleria : tuer le scarabée rare","Un joyau"],
["G2_4_2","Sarcophage du Golden Tomb","Gemme brute d'esprit"],
["G2_4_3","Salle Elemental Offering, avant le boss","Un anneau de résistance au choix"],
["G2_7","Titan's Sword","Une rune"],
["G3_1","Orok Campfire : tuer Garkam et Ranbu","Lesser Jeweller's Orb"],
["G3_1","Tuer Rootdredge","Gemme brute de compétence"],
["G3_6_2","Paquate's Mechanism","Autel de corruption, comme un Vaal Orb"],
["G3_2_2","Hutte de Narag","Arme rare"],
["G3_9","Rapporter le Hammer of Kamasa à Oswald","Gemme brute de compétence, Artificer's Orb, banc de reforge"],
["G3_11","Champignons rouge, vert et bleu dans le chaudron","Flasques de vie et de mana"],
["G4_1_1","Tuer The Blind Beast","Blank Greater Rune, à échanger avec Dannig"],
["G4_1_1","Fossilised Formation","Lesser Jeweller's Orb"],
["G4_1_1","Beast Pen : tuer la bête rare","Gemme brute de support"],
["G4_1_2","Volcanic Nest : tuer les deux golems","Un anneau par golem"],
["G4_5_1","Ouvrir l'Armoury avec le levier","Une salle d'équipement"],
["G4_3_1","Crabshell Cavern : tuer le crabe rare","Gemme brute de support"],
["G4_3_2","Ouvrir le Beckoning Clam","Perle, que Rog transforme en amulette rare"],
["G4_8b","Sonner la Morning Bell","3 Regal Orbs"],
["G4_8b","Sonner l'Evening Bell","3 Exalted Orbs"],
["G5_1","Tuer l'Admiral, puis ouvrir le coffre du Fair Marylene","Coffre verrouillé"],
["G5_3_1","Trouver Rafe's Confession","Mène à la cachette de Rafe"],
["G5_7","Ring of Statues","Coffre d'énigme"],
["G5_9","Hedge Maze et Unfinished Match","Coffres"],
["G5_10","Wine Cellar","Un coffre"],
["G5_13","Bureau d'Oriana","Un coffre"],
["G1_4","Dead Courier","Renforts : 8 Ezomyte Soldiers","T"],
["G1_5","Tarnished Skeletons","Renforts : 9 Soldiers, 7 Sharpshooters","T"],
["G1_7","Knight's Sword (butin de la zone) à rendre à la Knight's Grave","Orb of Alchemy, et 5 Hedge Knights en renfort"],
["G1_8","Rite of Blood (pilier hors de la salle)","Renforts : 41 Skulking Ghouls","T"],
["G1_11","Terminer le Ritual Altar","Gemme brute de compétence"],
["G1_13_1","The Winter Henge","Renforts : 17 Ezomyte Cleavers","T"],
["G1_13_2","Tuer Yseld, the Burning Sister","Renforts : 7 Iron Thaumaturgists","T"],
["G2_10_1","Tuer Rashida, the Punisher","Renforts : 8 Drudge Osseodons","T"],
["G2_10_2","Entombed Acolyte, derrière la paroi à faire sauter","Renforts : 23 Winged Horrors","T"],
["G2_5_1","Shrine of Bones, au bord de la zone","Gemme brute de support"],
["G2_5_1","Suivre l'Abysse jusqu'au Well of Souls","Débloque l'artisanat des Abysses","R","Abyss_Hub"],
["G2_4_1","Abandoned Shrine, par la porte d'un bâtiment intact","Amulette magique"],
["G2_4_1","Sauver l'Imperilled Merchant","Renforts : 19 Spearwomen, 15 Swordsmen","T"],
["G2_4_3","Guarded Sarcophagus","Gemme brute de support"],
["G2_9_1","Shifting Vases","Gemme brute de support"],
["G2_9_2","Locust Master of Lelag Leng","Renforts : 7 Faridun Corpse Striders","T"],
["G3_1","Hanging Tree : fouiller les corps","Anneau magique"],
["G3_4","Fermer l'Abysse","Butin d'Abysse","C"],
["G3_2_1","Ant's Nest","Renforts : 19 Hedge Knights","T"],
["G3_5","Ritual of the Lost","Renforts : 21 Cultist Archers, 18 Cultist Witches","T"],
["G3_6_2","Colossus of Corruption","Renforts : 39 Azak Throatcutters","T"],
["G3_2_2","Grave Findings : appeler Servi près de la tombe","Une ceinture rare au choix"],
["G3_2_2","Chained Beast","Récompense non documentée","C"],
["G3_7","Rapporter la lance d'Ignagduk à Servi","Un charme au choix"],
["G3_9","Molten Flow : le trésor derrière la lave","Butin","C"],
["G3_11","Gnawing Alcove","Quête de ligue avec Varric","T"],
["G3_14","Golden Idol, Napuatzi's Quarters","500 d'or chez Oswald"],
["G3_14","Grand Idol, Azcapa's Quarters","1 000 d'or chez Oswald"],
["G3_14","Glorious Idol, Uromoti's Quarters","1 500 d'or chez Oswald"],
["G3_14","Chaos Statue","Une épreuve de Chaos proposée par The Trialmaster","C"],
["G4_1_1","Torn Map Piece : fouiller le Flayed Sailor, près du Wrecked Boat","1 des 4 morceaux pour Plunder's Point, à rapporter à Kingsmarch","Q","G4_13"],
["G4_2_1","Ripped Map Piece : ouvrir le Dead Man's Chest, au Smuggler's Stash","1 des 4 morceaux pour Plunder's Point, à rapporter à Kingsmarch","Q","G4_13"],
["G4_3_1","Frayed Map Piece : fouiller le Petrified Pirate","1 des 4 morceaux pour Plunder's Point, à rapporter à Kingsmarch","Q","G4_13"],
["G4_7","Ragged Map Piece : fouiller le Corpse Nest","1 des 4 morceaux pour Plunder's Point, à rapporter à Kingsmarch","Q","G4_13"],
["G4_2_1","Coffre de l'Abandoned Ship","Lesser Jeweller's Orb"],
["G4_2_1","Marooned Bathysphere","Renforts : 49 Ezomyte Cleavers","T"],
["G4_3_1","Bloated Whale Carcass","Butin","C"],
["G4_3_2","Shoreline Hideout","Débloque ce repaire"],
["G4_5_1","Forgotten Cells","Combat et butin","C"],
["G4_5_2","Ichor of Isolation","Renforts : 40 Spined Necromancers","T"],
["G4_13","Remote Station","Renforts : 44 Soldiers, 53 Sharpshooters","T"],
["G4_11_1b","Tuer le Mad Butcher","Renforts : 31 Ancestral Hornbearers","T"],
["G4_11_1b","Fermer l'Abysse","Butin d'Abysse","C"],
["G4_11_2","Meeting House","Butin","C"],
["G5_2","Humble Convent","Combat et butin","C"],
["G5_2","Hanging Yard","Combat et butin","C"],
["G5_2","Thieves' Hollows","Butin","C"],
["G5_3_1","Tuer le Skittering Horror","Mini-boss","C"],
["G5_3_1","Smugglers' Stashes","Butin","C"],
["G5_5","Reverent Fountain : tuer The Profane Colossus","Boss facultatif","C"],
["G5_5","Gallery of Heroes","Mini-boss","C"],
["G5_6","Cassius et l'Undead Gladiator","Combat et butin","C"],
["G5_6","Beasts of the Arena","Renforts : 11 Chained Chimeras","T"],
["G5_7","Tuer Auria's Last Disciple","Boss facultatif","C"],
["G5_7","Dark Descent : l'échelle cachée","Combat et butin","C"],
["G5_8_1","Cemetery Block : le cercueil piégé","Un coffre","C"],
["G5_8_1","Sanguar Tomb","Renforts : 11 Wyvern Bats","T"],
["G5_8_2","Finir la quête The Blighted avec Elwynian","Gemme brute de compétence"],
["G5_8_2","Guarded Nest","Combat et butin","C"],
["G5_8_2","Notable Sarcophagus","Combat et butin","C"],
["G5_9","Tuer Anatolia, the Dawn Artist","Boss facultatif","C"],
["G5_9","Overgrown Greenhouse","Combat et butin","C"],
["G5_11","Gemling Apparatus","Butin de la machine à gemmes","C"],
["G5_11","Dominus' Bedchamber","Coffre de la garde-robe","C"],
["G5_11","Exhibit of Wealth","Vitrines à ouvrir","C"],
["G5_11","Hidden Room, derrière les murs","Curiosité, un Map Device inerte","C"],
["G5_4","Madam's Quarters","Renforts : 49 Karui Warriors","T"],
["G5_12","Shuddering Pit","Combat et butin","C"],
["G5_12","Makeshift Prison : parler à Rafe","Renforts : 65 Ezomyte Cleavers","T"],
["G5_12","Suspicious Vase","Butin","C"],
["G5_12","Smuggler's Stash","La cachette de Rafe","C"],
["G5_13","Children's Library : prendre la Twilight Doctrine","De l'expérience"],
["G5_13","Tuer Rector Austerus, Headmaster","Mini-boss","C"],
["G5_14","Truth's Hand","Renforts : Thaumaturgists, Tormentors et Channelers","T"],
["G5_14","Forgotten Tithings","Butin","C"],
["G5_15","Sonner les Tolling Bells","Butin","C"],
["G5_16","Twilight Bureaus","Coffres de ravitaillement","C"],
["G6_2","Parler à Kaladi, près de la cascade","Un objet unique au choix"],
["G6_2","Ivory Allegiance","Combat et butin","C"],
["G6_4","Jade Legacy : libérer Akoya","Récompense non documentée","C"],
["G6_6_1","Monstres d'Essence","Des essences","C"],
["G6_6_2","Ouvrir les coffres-forts après The Beast","Butin","C"],
["G1_town","Mission : Forest Outpost","Renforts : 9 Ezomyte Sharpshooters","T","Conquerors_ForestCamp"],
["G1_town","Mission : Corrupted Hamlet","Renforts : 15 Soldiers, 11 Sharpshooters","T","Conquerors_Village_Offense"],
["G1_town","Mission : Crimson Cemetery","Suite de la quête The Restless Dead","T","Conquerors_NobleCemetery"],
["G1_town","Mission : Threatened Village","Renforts : 23 Soldiers, 9 Thaumaturgists","T","Conquerors_Village_Defence"],
["G1_town","Mission : Ogham Prison","Renforts : 14 Hedge Knights","T","Conquerors_Prison"],
["G2_town","Mission : Bandit Caravan","Renforts : 21 Javelineers","T","Conquerors_Caravan"],
["G2_town","Mission : Fortified Gate","Renforts : 21 Spearwomen","T","Conquerors_FaridunGates"],
["G2_town","Mission : Serpent Clan Stronghold","Renforts : 18 Serpent Clan, 9 Bewitching Serpents","T","Conquerors_SerpentClan"],
["G2_town","Mission : Sacred Temple","Renforts : 14 Swordsmen, 13 Tormentors","T","Conquerors_WaterTemple"],
["G2_town","Mission : Arid Reservoir","Renforts : 12 Faridun Butchers","T","Conquerors_FaridunQimah"],
["G3_town","Mission : Menacing Ritual Site","Renforts : 13 Quadrillas","T","Conquerors_Picts_Ritual"],
["G3_town","Mission : Foreboding Village","Renforts : 27 Archers, 29 Witches","T","Conquerors_Picts_Village"],
["G3_town","Mission : Azak Village","Renforts : 33 Spriggans, 29 Azak Shamans","T","Conquerors_Carver"],
["G3_town","Mission : Imperilled Encampment","Renforts : 27 Soldiers, 25 Sharpshooters","T","Conquerors_Ziggurat"],
["G4_town","Mission : Kinfolk Bestiary","Renforts : 142 Feral Kin, 27 Wardrum Kin","T","Conquerors_GoblinCamp"],
["G4_town","Mission : Lost Men Ritual Site","Renforts : 26 Lost Men Zealots","T","Conquerors_LostMen_Ritual"],
["G4_town","Mission : Embattled Tribe","Renforts : 30 Ancestral Warriors","T","Conquerors_Karui_Defence"],
["G4_town","Mission : Raider Village","Renforts : 33 Ancestral Hornbearers","T","Conquerors_Karui_Offence"],
["G5_town","Mission : Twilight Watchtower","Renforts : 77 Soldiers, 73 Sharpshooters","T"],
["G5_town","Mission : Heretical Temple","Renforts : 31 Gemling Snipers, 35 Shieldbearers","T"],
["G5_town","Mission : Enslavement Quarry","Renforts : 81 Soldiers, 76 Sharpshooters","T"]
].map(a=>({id:"s:"+a[0]+":"+a[1],act:ZA[a[0]]||null,zone:a[0],gain:a[1],how:a[2],cat:a[3]||(LOOT.has(a[1])?"C":"R"),proof:a[4]||null}));
/* ---------- QUETE PRINCIPALE, dans l'ordre ----------
   [type, zone, texte, detail, branche]
   R : atteindre la zone (faite des qu'on y entre)      O : objectif de OBJ ou bonus de ITEMS (#id)
   T : passage en ville (fait quand on en repart)        U : invisible dans le journal, valide par la suite de la route
   branche "groupe:nom" : branches independantes, ecrites dans l'ordre naturel. Le niveau de ces zones s'adapte
   au nombre de branches deja faites, donc il ne donne pas l'ordre : c'est celui des campagnes passees. "?" = facultative */
const ROUTE=[
["O","G1_1","Tuer The Bloated Miller","Il garde l'entrée de Clearfell Encampment"],
["R","G1_2"],["R","G1_4"],
["O","G1_4","Trouver Una","Elle attend près du Tree of Souls"],
["R","G1_5","","Il faut y récupérer de quoi activer les runes de The Grelwood"],
["O","G1_5","Tuer The Rust King","Activer les 3 Obelisks of Rust et prendre les 3 Runes of Power ; il apparaît au dernier"],
["T","G1_town","Donner les Runes of Power à Renly","Il en fait les Runed Spikes, à planter dans The Grelwood"],
["O","G1_4","Activer les runes pour Una","Planter les Runed Spikes dans les 3 sceaux du Tree of Souls"],
["O","G1_6","Una ouvre le passage","Suivre la Mysterious Shade jusqu'au passage bloqué"],
["R","G1_7"],
["O","G1_7","Parler à Lachlann the Lost","Le Memorial Gate demande deux morceaux de clé"],
["O","G1_9","Tuer Asinia, the Praetor's Consort","Un des deux morceaux de clé du Memorial Gate","cle:a"],
["O","G1_8","Tuer Draven, the Eternal Praetor","Un des deux morceaux de clé du Memorial Gate","cle:b"],
["O","G1_7","Ouvrir le Memorial Gate","Avec les deux morceaux de clé"],
["O","G1_7","Tuer Lachlann of Endless Lament","Prendre son anneau, à donner à Una en ville"],
["R","G1_11"],["R","G1_13_1"],["R","G1_13_2"],
["O","G1_13_2","Tuer The Executioner","Puis libérer Leitis"],
["R","G1_14"],["R","G1_15"],
["O","G1_15","Vaincre Count Geonor","Tout au bout du manoir"],
["T","G1_town","Parler à The Hooded One","Puis partir vers l'est, pour l'acte 2"],
["R","G2_1"],
["O","G2_1","Tuer Rathbreaker","Le chef des hyènes, puis revenir voir Zarka à la caravane"],
["R","G2_town"],
["T","G2_town","Parler à The Hooded One et Sekhema Asala","Pour débloquer la Desert Map"],
["R","G2_10_1"],["R","G2_10_2"],
["O","G2_10_2","Tuer Rudja"],
["O","G2_10_2","Sauver Risu","Casser le cadenas de sa cage"],
["T","G2_town","Parler à Risu","Elle indique Traitor's Passage, l'accès aux portes"],
["R","G2_2"],["R","G2_3"],
["O","G2_3","Affronter Jamanra, puis prendre les escaliers","Au bout des trois portes à ouvrir avec Asala"],
["T","G2_town","Parler à Zarka","Il faut recréer la Horn of the Vastiri : trois ingrédients, dans l'ordre que tu veux"],
["R","G2_5_1","","Sur la route des Mastodon Tusks","corne:a"],["R","G2_5_2","","Sur la route des Mastodon Tusks","corne:a"],
["O","G2_5_2","Tuer Iktab et Ekbab","Prendre les Mastodon Tusks, à rapporter à Zarka","corne:a"],
["R","G2_4_1","","Sur la route de l'Essence of Water","corne:b"],["R","G2_4_2","","Sur la route de l'Essence of Water","corne:b"],["R","G2_4_3","","Sur la route de l'Essence of Water","corne:b"],
["O","G2_4_3","Tuer Azarian, the Forsaken Son","Il garde l'accès à The Water Goddess","corne:b"],
["O","G2_4_3","Parler à The Water Goddess","Prendre l'Essence of Water, à rapporter à Zarka","corne:b"],
["R","G2_6","","Pour la Flame Ruby. En dernier, avec les reliques des deux autres routes","corne:c"],["R","G2_7","","Activer les 3 Ancient Seals de la vallée pour l'ouvrir","corne:c"],
["O","G2_7","Tuer Zalmarath","Prendre la Flame Ruby, à rapporter à Zarka","corne:c"],
["U","G2_town","Sonner la Horn of the Vastiri","Donner les trois ingrédients à Zarka, retourner à la tempête par la Desert Map, sonner à l'avant de la caravane"],
["R","G2_8"],["R","G2_9_1"],["R","G2_9_2"],
["O","G2_9_2","Tuer Tor Gul","Puis parler à Asala"],
["R","G2_12","","Embarquer avec Asala"],
["O","G2_12","Tuer Jamanra, the Abomination"],
["T","G2_town","Parler à The Hooded One et Asala","Puis partir pour l'acte 3"],
["R","G3_1"],["R","G3_town"],
["T","G3_town","Parler à Alva"],
["R","G3_3"],["R","G3_2_1"],["R","G3_5"],
["O","G3_5","Tuer Xyclucian","Puis trouver Jiquani's Machinarium"],
["R","G3_6_1"],["R","G3_6_2","","Poser les Small Soul Cores du Machinarium pour ouvrir la voie"],
["O","G3_6_2","Charger le Soul Core","Alimenter les deux générateurs avec les Medium Soul Cores"],
["O","G3_6_2","Tuer Zicoatl","Prendre le Large Soul Core"],
["U","G3_3","Poser le Large Soul Core sur l'autel de pierre","Il ouvre The Matlan Waterways"],
["R","G3_2_2"],
["U","G3_2_2","Drainer les Waterways","Dalles, puis dernier levier"],
["R","G3_8","","Demander le chemin à Alva, en ville"],["R","G3_11"],
["O","G3_11","Tuer The Queen of Filth","Prendre la Temple Door Idol"],
["T","G3_town","Donner la Temple Door Idol à Alva","Elle ouvre Temple of Kopec"],
["R","G3_12"],
["O","G3_12","Tuer Ketzuli, High Priest of the Sun"],
["O","G3_12","Ouvrir l'apex avec Alva","L'appeler au sommet, puis revenir au campement"],
["R","G3_14","","Par le portail vers le passé, au campement"],
["O","G3_14","Tuer Viper Napuatzi"],
["R","G3_16"],["R","G3_17"],
["O","G3_17","Vaincre Doryani et le ramener"],
["T","G3_town","Parler à Doryani","Puis partir pour l'acte 4"],
["R","G4_town"],
["T","G4_town","Parler à Rog, puis à Makoru au quai","Le Boat Charter de Rog ouvre la carte des îles"],
["R","G4_1_1","","Pour Matiki, qui ouvre l'Eye of Hinekora","iles:d?"],
["R","G4_1_2","","Pour Matiki, qui ouvre l'Eye of Hinekora","iles:d?"],
["O","G4_1_2","Tuer Krutog, Lord of Kin","Il retient Matiki","iles:d?"],
["O","G4_1_2","Libérer Matiki","Il ouvre l'Eye of Hinekora","iles:d?"],
["R","G4_2_1","","Sur la route de la quête Dark Mists : +2 points de passif","iles:e?"],
["R","G4_2_2","","Quête Dark Mists : +2 points de passif","iles:e?"],
["O","G4_2_2","Tuer Captain Hartlin","Prendre les Verisium Ingots et les donner à Dannig, à Kingsmarch","iles:e?"],
["O","G4_2_2","Libérer Freya","Avec les Verisium Spikes de Dannig, puis tuer Omniphobia","iles:e?"],
["R","G4_5_1","","Sur la route de The Prisoner : une des trois pièces de l'arme","iles:a"],
["R","G4_5_2","","Une des trois pièces de l'arme","iles:a"],
["O","G4_5_2","Vaincre The Prisoner","Une des trois pièces de l'arme","iles:a"],
["R","G4_3_1","","Sur la route de Diamora : une des trois pièces de l'arme","iles:b"],
["R","G4_3_2","","Une des trois pièces de l'arme","iles:b"],
["O","G4_3_2","Tuer Diamora, the Song of Death","Une des trois pièces de l'arme","iles:b"],
["R","G4_7","","Une des trois pièces de l'arme","iles:c"],
["O","G4_7","Tuer Scourge of the Skies","Une des trois pièces de l'arme","iles:c"],
["R","G4_4_1","","Mana, tatouages et +2 points de passif","iles:f?"],
["O","G4_4_1","Entrer dans les Halls of the Dead","Réussir les trois épreuves","iles:f?"],
["O","G4_4_2","Battre Yama The White","Puis parler à Hinekora pour les +2 points de passif","iles:f?"],
["O","G4_8b","Suivre Benedictus et Kanu","Une fois les trois pièces réunies, voir Makoru"],
["O","G4_8b","Tuer Missionary Lorandis"],
["O","G4_8b","Tuer Torvian, Hand of the Saviour","Puis entrer dans The Excavation"],
["R","G4_10"],
["O","G4_10","Vaincre Benedictus"],
["O","G4_10","Laisser The Hooded One ouvrir la voie"],
["T","G4_town","Parler à The Hooded One, puis à Rhodri","Rhodri emmène à Ngakanu"],
["U","G4_11_1b","Traverser Ngakanu","Jusqu'au Heart of the Tribe"],
["R","G4_11_2"],
["O","G4_11_2","Vaincre Tavakai"],
["T","G4_town","Parler à The Hooded One","Puis prendre le bateau pour Oriath, l'acte 5"],
["R","G5_1"],
["O","G5_1","Libérer Cedrus","Sur la croix, près des remparts"],
["O","G5_1","Tuer Odyg, the Watch Sergeant"],
["R","G5_town"],
["T","G5_town","Parler à Cedrus et The Hooded One"],
["R","G5_2"],["R","G5_3_1"],
["O","G5_3_1","Tuer The Vermin Lord","Puis monter à Plaza of Patrons"],
["R","G5_5"],["R","G5_7"],
["O","G5_7","Parler à Innocence","Au Temple of Innocence, après avoir appelé Cedrus et The Hooded One"],
["R","G5_8_1"],["R","G5_9"],["R","G5_10"],["R","G5_11","","Appeler Cedrus et Elwynian devant l'entrée"],
["O","G5_11","Placer les bustes","Les 4 bustes sur leurs socles, dans la salle à manger"],
["O","G5_11","Tuer Siro","Puis descendre dans The Undercroft"],
["R","G5_12"],["R","G5_13"],
["O","G5_13","Tuer Paulius","Appeler Cedrus, suivre la cérémonie et parler à Essie"],
["O","G5_13","Écouter Innocence une dernière fois","Regarder dans l'Ancient Sarcophagus"],
["R","G5_14"],
["O","G5_14","Tuer Nero, Pontifex of Utopia"],
["R","G5_15"],
["O","G5_15","Tuer Magnus et Sicarius"],
["O","G5_15","Ouvrir la Sea Gate","Tirer le levier après le combat"],
["R","G5_16"],
["O","G5_16","Tuer Lumerius, the Saviour"],
["R","G6_town"],["R","G6_1","","Parler à The Hooded One"],
["O","G6_2","Vaincre Asala, the Divine Sekhema","Puis ouvrir son cocon","reves:a"],
["O","G6_3","Vaincre Doryani, the Prodigium","Puis ouvrir son cocon","reves:b"],
["O","G6_4","Vaincre Tavakai, The Ngakuramakoi","Puis ouvrir son cocon","reves:c"],
["O","G6_1","Ouvrir le passage vers Oriana","Parler à The Hooded One, les trois dormeurs libérés"],
["R","G6_5"],
["O","G6_5","#oriana","Puis utiliser le livre qu'elle laisse"],
["R","G6_6_1"],["R","G6_6_2"],
["O","G6_6_2","Tuer The Beast"],
["R","G_Endgame_Town","","Parler à Doryani, puis prendre la carte : la campagne est finie"]
].map(([type,zone,text,how,b])=>{const it=text&&text[0]==="#"?ITEMS.find(i=>i.id===text.slice(1)):null,opt=!!b&&b.endsWith("?"),[grp,br]=b?b.split(":"):[null,null];
  return{type,zone,act:ZA[zone]||6,grp,br,opt,how:how||(it?it.how:""),gain:it?it.how.split(",")[0]:text||"Aller à "+ZN[zone],
    id:it?it.id:type==="O"?"o:"+zone+":"+text:"m:"+type+":"+zone+":"+(text||"")}});
/* Etapes muettes dans le journal : supposees faites quand on rentre en ville depuis la zone, annulees si on y retourne.
   zone : [ville, etape, etape qui doit etre faite avant] */
const QUIET={G2_7:["G2_town","o:G2_7:Tuer Zalmarath"],G2_9_2:["G2_town","o:G2_9_2:Tuer Tor Gul"],
  G3_6_2:["G3_town","o:G3_6_2:Tuer Zicoatl","o:G3_6_2:Charger le Soul Core"],G3_2_2:["G3_town","m:U:G3_2_2:Drainer les Waterways"],
  G4_1_2:["G4_town","o:G4_1_2:Libérer Matiki","o:G4_1_2:Tuer Krutog, Lord of Kin"]};
/* Ou en est la quete principale. man : coches faites a la main (true / false), prioritaires.
   now : etape(s) a faire maintenant ; locked : objectifs qui dependent d'une etape a faire ailleurs avant */
function route(st,man={}){
  const n=ROUTE.length,done=ROUTE.map(s=>man[s.id]??(!!st.done[s.id]||s.type==="R"&&!!st.first[s.zone]));
  const alone=(a,b)=>a.grp&&a.grp===b.grp&&a.br!==b.br&&!(a.br==="d?"&&b.br==="f?"); /* sauf Matiki, qui ouvre l'Eye of Hinekora */ /* deux branches du meme groupe ne prouvent rien l'une sur l'autre */
  /* une etape faite prouve celles d'avant, sauf refus explicite */
  const prove=()=>{for(let j=n-1;j>0;j--)if(done[j])for(let i=0;i<j;i++)if(!done[i]&&man[ROUTE[i].id]!==false&&!alone(ROUTE[i],ROUTE[j]))done[i]=true};
  prove();
  for(let i=1;i<n;i++){const s=ROUTE[i],p=ROUTE[i-1];if(s.type!=="T"||done[i]||man[s.id]===false||!done[i-1])continue;
    const at=p.type==="R"?st.first[p.zone]:st.at[p.id]??st.visited[p.zone];if(st.left[s.zone]>(at??0))done[i]=true}
  prove();
  const all=ROUTE.map((s,i)=>({...s,done:done[i]})),k=all.findIndex(s=>!s.done&&!s.opt),now=[],seen=new Set();
  /* branches encore ouvertes : celles du groupe en cours, ou les facultatives du groupe qu'on vient de finir */
  all.forEach((s,i)=>{if(s.done)return;if(!s.grp){if(i===k)now.push(s);return}
    const g=all.findIndex(x=>x.grp===s.grp);if(k>=0&&g>k)return;
    if(!seen.has(s.grp+s.br)){seen.add(s.grp+s.br);now.push(s)}});
  /* une branche entamee passe devant ; l'etape d'apres le groupe passe devant ses facultatives une fois sa zone vue */
  const begun=s=>s.grp&&all.some(x=>x.grp===s.grp&&x.br===s.br&&x.done),rank=s=>k>=0&&s===all[k]&&!s.grp?(st.first[s.zone]?0:3):begun(s)?1:2;
  now.sort((a,b)=>rank(a)-rank(b));
  /* sur place, seule la branche de la zone compte */
  const near=now.filter(s=>s.zone===st.zone||s.grp&&all.some(x=>x.grp===s.grp&&x.br===s.br&&x.zone===st.zone));
  const locked=new Set();all.forEach((s,i)=>{if(!s.done&&s.type==="O"&&all.some((p,j)=>j<i&&!p.done&&!p.opt&&p.zone!==s.zone&&!alone(p,s)))locked.add(s.id)});
  const cur=(near.length?near:now)[0];
  /* discussion en ville : donner aussi la destination, sans attendre que le joueur reparte */
  if(cur&&cur.type==="T"&&cur.zone===st.zone){const r=route(st,{...man,[cur.id]:true});return{all,now:[cur,...r.now],next:r.next,locked}}
  /* etape suivante au meme endroit : montree en fleche sous l'objectif */
  const i=all.indexOf(cur),f=all[i+1],then=cur&&cur.type==="O"&&cur.zone===st.zone&&f&&!f.done&&f.type==="O"&&f.zone===cur.zone&&f.br===cur.br?f:null;
  return{all,then,now:cur?[cur]:[],next:near.length?[]:now.slice(1),locked}}
const PROOF=[...OBJ,...SIDE].filter(o=>o.proof);
const WATCH=[...OBJ.filter(o=>o.npcs.length),...ITEMS.filter(i=>i.det&&i.det.npc).map(i=>({id:i.id,zone:i.zone,npcs:[i.det.npc],end:i.det.end?[].concat(i.det.end):null,prob:i.det.sure===0}))];
/* a Kingsmarch, The Hooded One appelle le joueur quand les trois pieces sont reunies */
WATCH.push({id:"o:G4_7:Tuer Scourge of the Skies",zone:"G4_town",npcs:["The Hooded One"],end:["I would speak with you. Come"],prob:true});
/* Jamanra enfui : suppose fait en quittant la zone, meme sans la replique d'Asala en haut des escaliers. Risu parle : Rudja est morte */
WATCH.push({id:"o:G2_3:Affronter Jamanra, puis prendre les escaliers",zone:"G2_3",npcs:["Jamanra, the Risen King"],end:["We will finish this, but not today"],leave:true},
  {id:"o:G2_10_2:Tuer Rudja",zone:"G2_10_2",npcs:["Risu, Faridun Defector"],end:["Winds praise you"]});
const NPCS=new Set(WATCH.flatMap(w=>w.npcs));
const clean=t=>t.replace(/<<[^>]*>>|<[^>]*>|[{}]/g,"");
/* ---------- LECTURE DU JOURNAL ---------- */
function newLog(){return{sessions:[{name:null,ev:[]}],focus:null}}
function feed(log,line){
  let s=log.sessions[log.sessions.length-1],m;
  if(line.includes("] [WINDOW] ")){if(line.includes("Lost focus"))log.focus=false;else if(line.includes("Gained focus"))log.focus=true;return}
  if(line.includes("] Async connecting to ")){if(s.ev.length||s.name)log.sessions.push({name:null,ev:[]});return}
  if(line.includes('Generating level ')){m=line.match(/\] Generating level (\d+) area "([^"]+)"/);if(m){const d=line.match(/^\d{4}\/(\d\d)\/(\d\d) (\d\d:\d\d)/);s.ev.push({k:"z",z:m[2],l:+m[1],d:d?d[2]+"/"+d[1]+" "+d[3]:""})}return}
  const i=line.indexOf("[INFO Client ");if(i<0)return;
  const t=line.slice(line.indexOf("] ",i)+2).trim();
  if(t.startsWith(": ")){
    const x=t.slice(2);
    if(m=x.match(/^(\S+) \(([^)]+)\) is now level (\d+)$/)){
      if(s.name&&s.name!==m[1])return; /* un membre du groupe */
      s.name=m[1];s.ev.push({k:"l",c:m[2],l:+m[3]})
    }else if(m=x.match(/^(\S+) has been slain\.$/)){if(!s.name||s.name===m[1])s.ev.push({k:"d"})}
    else if(m=x.match(/^You have received (\d+|a) Passive Skill Points?\.$/))s.ev.push({k:"p",n:m[1]==="a"?1:+m[1]});
    return}
  const c=t.indexOf(": ");if(c>0){const n=t.slice(0,c);if(NPCS.has(n))s.ev.push({k:"n",n,t:clean(t.slice(c+2))})}
}
const NEW="Nouveau personnage";
/* A qui est chaque session ? Le journal ne donne le nom qu'au premier passage de niveau.
   Un depart a The Riverbank sans nom est un perso a part, date pour ne jamais heriter d'un autre.
   alias : nom provisoire -> vrai nom, quand il finit par apparaitre. */
function identify(log){
  const own=[],alias={},end={},seen=[],only={};let last=null;
  const touch=n=>{const i=seen.indexOf(n);if(i>=0)seen.splice(i,1);seen.unshift(n);last=n};
  log.sessions.forEach((s,i)=>{
    const zs=s.ev.filter(e=>e.k==="z").map(e=>e.z),z=zs[0],start=z==="G1_1",tmp=last&&last.startsWith(NEW)?last:null;
    let n=s.name;const tag=start?NEW+" ("+(s.ev.find(e=>e.k==="z").d||i)+")":null;
    if(n){
      if(!seen.includes(n)&&tmp&&(!start||only[tmp])){ /* suite du perso provisoire */
        own.forEach((o,k)=>{if(o===tmp)own[k]=n});alias[tmp]=n;seen.splice(seen.indexOf(tmp),1)}
      if(tag)alias[tag]=n;
    }else{
      if(!z){own.push(null);return}
      if(start)n=last&&end[last]==="G1_1"?last:tag;
      else n=seen.find(p=>end[p]===z)||last; /* on reapparait la ou ce perso s'etait arrete */
    }
    own.push(n);if(!n)return;
    touch(n);if(zs.length)end[n]=zs[zs.length-1];
    only[n]=(only[n]??true)&&zs.every(x=>x==="G1_1")});
  return{own,alias}}
const owners=log=>identify(log).own;
function compute(log,who){
  const st={name:who,level:1,cls:"",zone:null,zl:0,visited:{},done:{},live:{},first:{},left:{},at:{},quiet:{}};let tick=0;
  const own=owners(log);
  log.sessions.forEach((s,i)=>{if(own[i]!==who)return;st.live={};for(const e of s.ev){
    if(e.k==="z"){
      for(const id in st.live)if(st.live[id]&&!st.done[id])st.done[id]="prob";
      tick++;if(st.zone&&st.zone!==e.z)st.left[st.zone]=tick;
      const q=QUIET[st.zone],r=QUIET[e.z];
      if(q&&q[0]===e.z&&!st.done[q[1]]&&(!q[2]||st.done[q[2]])){st.done[q[1]]="prob";st.quiet[q[1]]=1}
      if(r&&st.quiet[r[1]]&&st.done[r[1]]==="prob"){delete st.done[r[1]];delete st.at[r[1]];delete st.quiet[r[1]]}
      st.live={};st.zone=e.z;st.zl=e.l;st.visited[e.z]=tick;st.first[e.z]??=tick;
      for(const o of PROOF)if(o.proof===e.z&&st.visited[o.zone])st.done[o.id]=o.cat==="T"?"prob":"auto"}
    else if(e.k==="l"){st.level=e.l;st.cls=e.c;if(!BASE.includes(e.c))st.done.asc1="auto"}
    else if(e.k==="d")st.live={};
    else if(e.k==="p"){
      const act=ITEMS.filter(x=>x.det==="passive"&&!st.done[x.id]&&st.visited[x.zone]);
      if(e.n>1&&act.length){act.sort((a,b)=>st.visited[b.zone]-st.visited[a.zone]);st.done[act[0].id]="auto"}}
    else if(e.k==="n"){for(const w of WATCH)if(w.zone===st.zone&&w.npcs.includes(e.n)&&st.done[w.id]!=="auto"){
      if(w.end){if(w.end.some(x=>e.t.includes(x))){if(w.leave){st.live[w.id]=1;continue}st.done[w.id]=w.prob?"prob":"auto";delete st.live[w.id]}else if(!(w.id in st.live)&&w.zone!=="G4_town")st.live[w.id]=0}
      else st.live[w.id]=1}}
    for(const id in st.done)st.at[id]??=e.k==="z"?tick-1:tick;
  }});
  return st}
function chars(log){const seen=[];owners(log).forEach(n=>{if(n){const i=seen.indexOf(n);if(i>=0)seen.splice(i,1);seen.unshift(n)}});return seen}

const api={CATS,ZONES,TOWNS,ITEMS,OBJ,SIDE,ZN,ZA,newLog,feed,compute,chars,identify,ROUTE,route};
if(typeof module==="object"&&module.exports)module.exports=api;else root.Core=api;
})(typeof self!=="undefined"?self:this);
