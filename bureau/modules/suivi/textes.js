"use strict";
/* Affichage de la campagne dans les deux langues. core.js garde ses textes français : ils servent d'identifiants aux coches et aux notes, ne pas les traduire là-bas.
   Une ligne : texte de core.js => anglais [=> français]. Entre accolades, un terme du jeu : son nom officiel vient de fr.js (web/i18n/modules.mjs), sinon il reste en anglais.
   Les phrases courantes (Tuer X, Parler à X, Renforts, Mission…) suivent RÈGLES ; un texte sans traduction est signalé par tests/navigateur/suivi-textes.js. */
(function(root){
const TABLE=`
+10 % résistance froid => +10% Cold Resistance
+10 % résistance foudre => +10% Lightning Resistance
+10 % résistance feu => +10% Fire Resistance
+2 points de passif => +2 Passive Skill Points
+30 esprit => +30 {Spirit} => +30 {Spirit}
+40 esprit => +40 {Spirit} => +40 {Spirit}
+20 vie maximale => +20 maximum Life
+5 % vie maximale => +5% maximum Life
+5 % mana maximal => +5% maximum Mana
1re ascendance => First Ascendancy
2e palier d'ascendance => Second Ascendancy tier
Emplacement de charme + bonus au choix => Charm slot + a bonus of your choice
Bonus au choix (définitif) => Bonus of your choice (permanent)
Bonus défensif au choix (définitif) => Defensive bonus of your choice (permanent)
Bonus de flasque au choix => Flask bonus of your choice
Tatouage : +5 Dex ou +5 % foudre => Tattoo: +5 Dex or +5% Lightning
Tatouage : +5 Int ou +5 % froid => Tattoo: +5 Int or +5% Cold
Tatouage : +5 For ou +5 % feu => Tattoo: +5 Str or +5% Fire
Tuer The Crowbell, puis utiliser le livre => Kill {The Crowbell}, then use the book
Tuer Kabala, puis utiliser le livre => Kill {Kabala}, then use the book
Tuer Mighty Silverfist, puis utiliser le livre => Kill {Mighty Silverfist}, then use the book
Activer les autels de Rituel, puis battre The King in the Mists => Activate the {Ritual} altars, then defeat {The King in the Mists} => Activer les autels de {Ritual}, puis battre {The King in the Mists}
Ramasser le luth => Pick up the lute
Finir l'Épreuve des Sekhemas, puis choisir sa classe => Complete the {Trial of the Sekhemas}, then choose your class => Finir {Trial of the Sekhemas}, puis choisir sa classe
Poser une relique (Kabala ou Sun Clan) sur l'autel => Place a relic on the altar ({Kabala Clan Relic} or {Sun Clan Relic}) => Poser une relique sur l'autel ({Kabala Clan Relic} ou {Sun Clan Relic})
Trouver la Final Letter, puis la donner à Shambrin en ville => Find the {Final Letter}, then give it to {Shambrin} in town
Activer l'autel des Sisters of Garukhan => Activate the {Sisters of Garukhan} altar
Rapporter la Venom Vial à Servi : régén. de mana, seuil d'altération ou d'étourdissement => Bring the {Venom Vial} to {Servi}: mana regeneration, ailment threshold or stun threshold
Finir l'Épreuve du Chaos => Complete {The Trial of Chaos} => Finir {The Trial of Chaos}
Sacrificial Heart (tombe sur les Vaal Goliaths d'Utzaal et d'Aggorat) à sacrifier sur l'autel => Sacrifice the {Sacrificial Heart} on the altar (dropped by the {Vaal Goliaths} in {Utzaal} and {Aggorat}) => {Sacrificial Heart} à sacrifier sur l'autel (tombe sur les {Vaal Goliaths} d'{Utzaal} et d'{Aggorat})
Quête Dark Mists : revenir avec les Verisium Spikes et tuer Omniphobia => {Dark Mists} quest: come back with the {Verisium Spikes} and kill {Omniphobia} => Quête « {Dark Mists} » : revenir avec les {Verisium Spikes} et tuer {Omniphobia}
Bénédiction de la Goddess of Justice => Blessing of the {Goddess of Justice}
Tuer le Great White One et donner la Shark Fin à Kaimana => Kill the {Great White One} and give the {Shark Fin} to {Kaimana}
Se recueillir dans le Silent Hall => Pay your respects in the {Silent Hall}
Épreuve de Tawhoa, puis utiliser le tatouage => {Tawhoa}'s trial, then use the tattoo
Épreuve de Tasalio, puis utiliser le tatouage => {Tasalio}'s trial, then use the tattoo
Épreuve de Ngamahu, puis utiliser le tatouage => {Ngamahu}'s trial, then use the tattoo
Battre Yama The White, puis parler à Hinekora => Defeat {Yama The White}, then talk to {Hinekora}
Dégager l'obstruction dans les Cisterns => Clear the blockage in {The Cisterns} => Dégager l'obstruction dans {The Cisterns}
Prendre le Gemcrust Skull => Take the {Gemcrust Skull}
Tuer The Beast, puis parler à Doryani au Ziggurat Refuge => Kill {The Beast}, then talk to {Doryani} at {The Ziggurat Refuge} => Tuer {The Beast}, puis parler à {Doryani} au {The Ziggurat Refuge}
Activer les runes pour Una => Activate the runes for {Una}
Una ouvre le passage => {Una} opens the way
Course avec Delwyn => Race with {Delwyn}
Affronter Jamanra, puis prendre les escaliers => Fight {Jamanra}, then take the stairs
Charger le Soul Core => Charge the {Soul Core}
Ouvrir l'apex avec Alva => Open the apex with {Alva}
Vaincre Doryani et le ramener => Defeat {Doryani} and bring him back
Épreuve de Maata (Tawhoa) => {Maata}'s trial ({Tawhoa})
Épreuve de Rakiata (Tasalio) => {Rakiata}'s trial ({Tasalio})
Épreuve de Kaom (Ngamahu) => {Kaom}'s trial ({Ngamahu})
Entrer dans les Halls of the Dead => Enter {Halls of the Dead} => Entrer dans {Halls of the Dead}
Suivre Benedictus et Kanu => Follow {Benedictus} and {Kanu}
The Runeseeker : explorer le Deserted Post => {The Runeseeker}: explore the {Deserted Post}
Affronter Sicarius, Hand of Truth => Fight {Sicarius, Hand of Truth}
Ouvrir le Memorial Gate => Open the {Memorial Gate}
Laisser The Hooded One ouvrir la voie => Let {The Hooded One} open the way
Rendre Veronica à Cedrus => Return {Veronica} to {Cedrus}
Placer les bustes => Place the busts
Écouter Innocence une dernière fois => Listen to {Innocence} one last time
Ouvrir la Sea Gate => Open the {Sea Gate}
Ouvrir le passage vers Oriana => Open the way to {Oriana}
Trouver The Venom Crypts => Find {The Venom Crypts}
Fouiller l'Abandoned Stash => Search the {Abandoned Stash}
Gemme brute de compétence => {Uncut Skill Gem} => {Uncut Skill Gem}
Gemme brute de support => {Uncut Support Gem} => {Uncut Support Gem}
Gemme brute d'esprit => {Uncut Spirit Gem} => {Uncut Spirit Gem}
Tuer le Rotten Druid => Kill the {Rotten Druid}
Chaudron de la hutte d'Areagne => Cauldron in {Areagne}'s hut
Gemme brute de support, flasques => {Uncut Support Gem}, flasks => {Uncut Support Gem}, flasques
Fouiller les Ancient Ruins, au bord de la zone => Search the {Ancient Ruins}, at the edge of the zone
Un anneau => A ring
Embuscade de l'Embattled Trove => {Embattled Trove} ambush
Interrupteur caché derrière le pilier (Forgotten Riches) => Hidden switch behind the pillar ({Forgotten Riches})
Or et coffres rares => Gold and rare chests
Dryadic Ritual, au bord de la zone => {Dryadic Ritual}, at the edge of the zone
Quête de Finn => {Finn}'s quest
Un charme au choix => A charm of your choice
Crop Circle : tuer Feral Mutt => {Crop Circle}: kill {Feral Mutt}
Prendre les outils de Renly => Take {Renly}'s tools
Banc de recyclage en ville => Salvage bench in town
Coffre du forgeron, à côté des outils => Blacksmith's chest, next to the tools
Artificer's Orb, Blank Rune => {Artificer's Orb}, {Blank Rune}
Prendre The Gallows Count's Decree => Take {The Gallows Count's Decree}
Faridun War Cache, après un pont => {Faridun War Cache}, past a bridge
Ouvrir le Bell Chest => Open the {Bell Chest}
Faire tomber la Sun Clan Relic => Get the {Sun Clan Relic} to drop
Faire tomber la Kabala Clan Relic => Get the {Kabala Clan Relic} to drop
Pour l'autel de Valley of the Titans => For the altar in {Valley of the Titans}
The Galleria : tuer le scarabée rare => {The Galleria}: kill the rare scarab
Un joyau => A jewel
Sarcophage du Golden Tomb => Sarcophagus in the {Golden Tomb}
Salle Elemental Offering, avant le boss => {Elemental Offering} room, before the boss
Un anneau de résistance au choix => A resistance ring of your choice
Une rune => A rune
Orok Campfire : tuer Garkam et Ranbu => {Orok Campfire}: kill {Garkam} and {Ranbu}
Autel de corruption, comme un Vaal Orb => Corruption altar, like a {Vaal Orb} => Autel de corruption, comme un {Vaal Orb}
Hutte de Narag => {Narag}'s hut
Arme rare => Rare weapon
Rapporter le Hammer of Kamasa à Oswald => Bring the {Hammer of Kamasa} to {Oswald}
Gemme brute de compétence, Artificer's Orb, banc de reforge => {Uncut Skill Gem}, {Artificer's Orb}, reforging bench => {Uncut Skill Gem}, {Artificer's Orb}, banc de reforge
Champignons rouge, vert et bleu dans le chaudron => Red, green and blue mushrooms in the cauldron
Flasques de vie et de mana => Life and mana flasks
Blank Greater Rune, à échanger avec Dannig => {Blank Greater Rune}, to trade with {Dannig}
Beast Pen : tuer la bête rare => {Beast Pen}: kill the rare beast
Volcanic Nest : tuer les deux golems => {Volcanic Nest}: kill both golems
Un anneau par golem => One ring per golem
Crabshell Cavern : tuer le crabe rare => {Crabshell Cavern}: kill the rare crab
Ouvrir le Beckoning Clam => Open the {Beckoning Clam}
Perle, que Rog transforme en amulette rare => A pearl, which {Rog} turns into a rare amulet
Sonner la Morning Bell => Ring the {Morning Bell}
Sonner l'Evening Bell => Ring the {Evening Bell}
3 Regal Orbs => {Regal Orb} x3 => {Regal Orb} x3
3 Exalted Orbs => {Exalted Orb} x3 => {Exalted Orb} x3
Tuer l'Admiral, puis ouvrir le coffre du Fair Marylene => Kill the {Admiral}, then open the chest on the {Fair Marylene}
Coffre verrouillé => Locked chest
Trouver Rafe's Confession => Find {Rafe's Confession} => Trouver la {Rafe's Confession}
Mène à la cachette de Rafe => Leads to {Rafe}'s stash
Coffre d'énigme => Puzzle chest
Hedge Maze et Unfinished Match => {Hedge Maze} and {Unfinished Match}
Vaincre Count Geonor => Defeat {Count Geonor} => Vaincre le {Count Geonor}
Coffres => Chests
Un coffre => A chest
Bureau d'Oriana => {Oriana}'s office
Knight's Sword (butin de la zone) à rendre à la Knight's Grave => Return the {Knight's Sword} (drops in the zone) to the {Knight's Grave}
Orb of Alchemy, et 5 Hedge Knights en renfort => {Orb of Alchemy}, and 5 {Hedge Knights} as reinforcements
Rite of Blood (pilier hors de la salle) => {Rite of Blood} (pillar outside the room)
Terminer le Ritual Altar => Complete the {Ritual Altar}
Entombed Acolyte, derrière la paroi à faire sauter => {Entombed Acolyte}, behind the wall to blow up
Shrine of Bones, au bord de la zone => {Shrine of Bones}, at the edge of the zone
Suivre l'Abysse jusqu'au Well of Souls => Follow the {Abyss} to {The Well of Souls} => Suivre l'{Abyss} jusqu'au {The Well of Souls}
Débloque l'artisanat des Abysses => Unlocks {Abyss} crafting => Débloque l'artisanat d'{Abyss}
Fermer l'Abysse => Close the {Abyss} => Fermer l'{Abyss}
Butin d'Abysse => {Abyss} loot => Butin d'{Abyss}
Abandoned Shrine, par la porte d'un bâtiment intact => {Abandoned Shrine}, through the door of an intact building
Amulette magique => Magic amulet
Anneau magique => Magic ring
Sauver l'Imperilled Merchant => Rescue the {Imperilled Merchant}
Hanging Tree : fouiller les corps => {Hanging Tree}: search the bodies
Grave Findings : appeler Servi près de la tombe => {Grave Findings}: call {Servi} near the grave
Une ceinture rare au choix => A rare belt of your choice
Récompense non documentée => Undocumented reward
Rapporter la lance d'Ignagduk à Servi => Bring {Ignagduk}'s spear to {Servi}
Molten Flow : le trésor derrière la lave => {Molten Flow}: the treasure behind the lava
Butin => Loot
Quête de ligue avec Varric => League quest with {Varric}
Golden Idol, Napuatzi's Quarters => {Golden Idol}, {Napuatzi's Quarters}
Grand Idol, Azcapa's Quarters => {Grand Idol}, {Azcapa's Quarters}
Glorious Idol, Uromoti's Quarters => {Glorious Idol}, {Uromoti's Quarters}
500 d'or chez Oswald => 500 gold from {Oswald}
1 000 d'or chez Oswald => 1,000 gold from {Oswald}
1 500 d'or chez Oswald => 1,500 gold from {Oswald}
Une épreuve de Chaos proposée par The Trialmaster => A Chaos trial offered by {The Trialmaster}
Torn Map Piece : fouiller le Flayed Sailor, près du Wrecked Boat => {Torn Map Piece}: search the {Flayed Sailor}, near the {Wrecked Boat}
Ripped Map Piece : ouvrir le Dead Man's Chest, au Smuggler's Stash => {Ripped Map Piece}: open the {Dead Man's Chest}, at the {Smuggler's Stash}
Frayed Map Piece : fouiller le Petrified Pirate => {Frayed Map Piece}: search the {Petrified Pirate}
Ragged Map Piece : fouiller le Corpse Nest => {Ragged Map Piece}: search the {Corpse Nest}
1 des 4 morceaux pour Plunder's Point, à rapporter à Kingsmarch => 1 of the 4 pieces for {Plunder's Point}, to bring back to {Kingsmarch} => 1 des 4 morceaux pour la {Plunder's Point}, à rapporter à {Kingsmarch}
Coffre de l'Abandoned Ship => Chest on the {Abandoned Ship}
Débloque ce repaire => Unlocks this hideout
Tuer le Mad Butcher => Kill the {Mad Butcher}
Tuer le Skittering Horror => Kill the {Skittering Horror}
Combat et butin => Fight and loot
Mini-boss => Mini-boss => Mini-boss
Boss facultatif => Optional boss
Reverent Fountain : tuer The Profane Colossus => {Reverent Fountain}: kill {The Profane Colossus}
Cassius et l'Undead Gladiator => {Cassius} and the {Undead Gladiator}
Dark Descent : l'échelle cachée => {Dark Descent}: the hidden ladder
Cemetery Block : le cercueil piégé => {Cemetery Block}: the trapped coffin
Finir la quête The Blighted avec Elwynian => Finish the quest {The Blighted} with {Elwynian} => Finir la quête « {The Blighted} » avec {Elwynian}
Butin de la machine à gemmes => Loot from the gem machine
Coffre de la garde-robe => Wardrobe chest
Vitrines à ouvrir => Display cases to open
Hidden Room, derrière les murs => {Hidden Room}, behind the walls
Curiosité, un Map Device inerte => A curiosity: an inert {Map Device}
Makeshift Prison : parler à Rafe => {Makeshift Prison}: talk to {Rafe}
La cachette de Rafe => {Rafe}'s stash
Children's Library : prendre la Twilight Doctrine => {Children's Library}: take the {Twilight Doctrine}
De l'expérience => Experience
Sonner les Tolling Bells => Ring the {Tolling Bells}
Coffres de ravitaillement => Supply chests
Parler à Kaladi, près de la cascade => Talk to {Kaladi}, near the waterfall
Un objet unique au choix => A unique item of your choice
Jade Legacy : libérer Akoya => {Jade Legacy}: free {Akoya}
Monstres d'Essence => {Essence} monsters
Des essences => Essences
Ouvrir les coffres-forts après The Beast => Open the strongboxes after {The Beast}
Suite de la quête The Restless Dead => Continues the quest {The Restless Dead} => Suite de la quête « {The Restless Dead} »
Renforts : Thaumaturgists, Tormentors et Channelers => Reinforcements: {Thaumaturgists}, {Tormentors} and {Channelers}
Il garde l'entrée de Clearfell Encampment => He guards the entrance to {Clearfell Encampment}
Elle attend près du Tree of Souls => She waits near the {Tree of Souls}
Il faut y récupérer de quoi activer les runes de The Grelwood => Get what you need there to activate the runes in {The Grelwood}
Activer les 3 Obelisks of Rust et prendre les 3 Runes of Power ; il apparaît au dernier => Activate the 3 {Obelisks of Rust} and take the 3 {Runes of Power}; he appears at the last one
Donner les Runes of Power à Renly => Give the {Runes of Power} to {Renly}
Il en fait les Runed Spikes, à planter dans The Grelwood => He makes the {Runed Spikes} from them, to plant in {The Grelwood}
Planter les Runed Spikes dans les 3 sceaux du Tree of Souls => Plant the {Runed Spikes} in the 3 seals of the {Tree of Souls}
Suivre la Mysterious Shade jusqu'au passage bloqué => Follow the {Mysterious Shade} to the blocked passage
Le Memorial Gate demande deux morceaux de clé => The {Memorial Gate} needs two key pieces
Un des deux morceaux de clé du Memorial Gate => One of the two key pieces for the {Memorial Gate}
Avec les deux morceaux de clé => With both key pieces
Prendre son anneau, à donner à Una en ville => Take his ring and give it to {Una} in town
Puis libérer Leitis => Then free {Leitis}
Tout au bout du manoir => At the very end of the manor
Puis partir vers l'est, pour l'acte 2 => Then head east, for act 2
Le chef des hyènes, puis revenir voir Zarka à la caravane => The hyena leader, then go back to {Zarka} at the caravan
Pour débloquer la Desert Map => To unlock the {Desert Map}
Casser le cadenas de sa cage => Break the padlock on her cage
Elle indique Traitor's Passage, l'accès aux portes => She points you to {Traitor's Passage}, the way to the gates
Au bout des trois portes à ouvrir avec Asala => Past the three gates to open with {Asala}
Il faut recréer la Horn of the Vastiri : trois ingrédients, dans l'ordre que tu veux => The {Horn of the Vastiri} must be remade: three ingredients, in any order you like
Sur la route des Mastodon Tusks => On the way to the {Mastodon Tusks}
Prendre les Mastodon Tusks, à rapporter à Zarka => Take the {Mastodon Tusks} and bring them to {Zarka}
Sur la route de l'Essence of Water => On the way to the {Essence of Water}
Il garde l'accès à The Water Goddess => He guards the way to {The Water Goddess}
Prendre l'Essence of Water, à rapporter à Zarka => Take the {Essence of Water} and bring it to {Zarka}
Pour la Flame Ruby. En dernier, avec les reliques des deux autres routes => For the {Flame Ruby}. Last, with the relics from the other two routes
Activer les 3 Ancient Seals de la vallée pour l'ouvrir => Activate the 3 {Ancient Seals} in the valley to open it
Prendre la Flame Ruby, à rapporter à Zarka => Take the {Flame Ruby} and bring it to {Zarka}
Sonner la Horn of the Vastiri => Sound the {Horn of the Vastiri}
Donner les trois ingrédients à Zarka, retourner à la tempête par la Desert Map, sonner à l'avant de la caravane => Give the three ingredients to {Zarka}, return to the storm with the {Desert Map}, sound the horn at the front of the caravan
Puis parler à Asala => Then talk to {Asala}
Embarquer avec Asala => Board with {Asala}
Puis partir pour l'acte 3 => Then leave for act 3
Puis partir pour l'acte 4 => Then leave for act 4
Puis trouver Jiquani's Machinarium => Then find {Jiquani's Machinarium} => Puis trouver le {Jiquani's Machinarium}
Poser les Small Soul Cores du Machinarium pour ouvrir la voie => Place the {Small Soul Cores} from the Machinarium to open the way
Alimenter les deux générateurs avec les Medium Soul Cores => Power both generators with the {Medium Soul Cores}
Prendre le Large Soul Core => Take the {Large Soul Core}
Poser le Large Soul Core sur l'autel de pierre => Place the {Large Soul Core} on the stone altar
Il ouvre The Matlan Waterways => It opens {The Matlan Waterways}
Drainer les Waterways => Drain {The Matlan Waterways} => Drainer {The Matlan Waterways}
Dalles, puis dernier levier => Slabs, then the last lever
Demander le chemin à Alva, en ville => Ask {Alva} for the way, in town
Prendre la Temple Door Idol => Take the {Temple Door Idol}
Donner la Temple Door Idol à Alva => Give the {Temple Door Idol} to {Alva}
Elle ouvre Temple of Kopec => She opens {Temple of Kopec} => Elle ouvre le {Temple of Kopec}
L'appeler au sommet, puis revenir au campement => Call her at the top, then return to the camp
Par le portail vers le passé, au campement => Through the portal to the past, at the camp
Parler à Rog, puis à Makoru au quai => Talk to {Rog}, then to {Makoru} at the dock
Le Boat Charter de Rog ouvre la carte des îles => {Rog}'s {Boat Charter} opens the island map
Pour Matiki, qui ouvre l'Eye of Hinekora => For {Matiki}, who opens {Eye of Hinekora} => Pour {Matiki}, qui ouvre l'{Eye of Hinekora}
Il retient Matiki => He is holding {Matiki}
Il ouvre l'Eye of Hinekora => He opens {Eye of Hinekora} => Il ouvre l'{Eye of Hinekora}
Sur la route de la quête Dark Mists : +2 points de passif => On the way to the {Dark Mists} quest: +2 Passive Skill Points => Sur la route de la quête « {Dark Mists} » : +2 points de passif
Quête Dark Mists : +2 points de passif => {Dark Mists} quest: +2 Passive Skill Points => Quête « {Dark Mists} » : +2 points de passif
Prendre les Verisium Ingots et les donner à Dannig, à Kingsmarch => Take the {Verisium Ingots} and give them to {Dannig}, in {Kingsmarch}
Avec les Verisium Spikes de Dannig, puis tuer Omniphobia => With {Dannig}'s {Verisium Spikes}, then kill {Omniphobia}
Sur la route de The Prisoner : une des trois pièces de l'arme => On the way to {The Prisoner}: one of the three weapon pieces
Une des trois pièces de l'arme => One of the three weapon pieces
Sur la route de Diamora : une des trois pièces de l'arme => On the way to {Diamora}: one of the three weapon pieces
Mana, tatouages et +2 points de passif => Mana, tattoos and +2 Passive Skill Points
Réussir les trois épreuves => Complete the three trials
Puis parler à Hinekora pour les +2 points de passif => Then talk to {Hinekora} for the +2 Passive Skill Points
Une fois les trois pièces réunies, voir Makoru => Once you have the three pieces, see {Makoru}
Puis entrer dans The Excavation => Then enter {The Excavation}
Parler à The Hooded One, puis à Rhodri => Talk to {The Hooded One}, then to {Rhodri}
Rhodri emmène à Ngakanu => {Rhodri} takes you to {Ngakanu}
Traverser Ngakanu => Cross {Ngakanu}
Jusqu'au Heart of the Tribe => All the way to {Heart of the Tribe} => Jusqu'au {Heart of the Tribe}
Puis prendre le bateau pour Oriath, l'acte 5 => Then take the boat to {Oriath}, act 5
Sur la croix, près des remparts => On the cross, near the ramparts
Puis monter à Plaza of Patrons => Then go up to {Plaza of Patrons}
Au Temple of Innocence, après avoir appelé Cedrus et The Hooded One => At the {Temple of Innocence}, after calling {Cedrus} and {The Hooded One}
Appeler Cedrus et Elwynian devant l'entrée => Call {Cedrus} and {Elwynian} at the entrance
Les 4 bustes sur leurs socles, dans la salle à manger => The 4 busts on their pedestals, in the dining room
Puis descendre dans The Undercroft => Then go down into {The Undercroft}
Appeler Cedrus, suivre la cérémonie et parler à Essie => Call {Cedrus}, follow the ceremony and talk to {Essie}
Regarder dans l'Ancient Sarcophagus => Look inside the {Ancient Sarcophagus}
Tirer le levier après le combat => Pull the lever after the fight
Puis ouvrir son cocon => Then open the cocoon
Parler à The Hooded One, les trois dormeurs libérés => Talk to {The Hooded One} once the three sleepers are free
Puis utiliser le livre qu'elle laisse => Then use the book she leaves behind
Parler à Doryani, puis prendre la carte : la campagne est finie => Talk to {Doryani}, then take the map: the campaign is over
`;
const T={};for(const l of TABLE.split("\n"))if(l){const[s,en,fr]=l.split(" => ");T[s]=[fr||null,en]}
/* RÈGLES : début de phrase, le reste est un ou deux noms du jeu */
const REGLES=[[/^Tuer /,"Kill "],[/^Vaincre /,"Defeat "],[/^Battre /,"Defeat "],[/^Libérer /,"Free "],[/^Parler à /,"Talk to "],[/^Trouver /,"Find "],[/^Sauver /,"Rescue "],[/^Aller à /,"Go to "],[/^Mission : /,"Mission: "]];
const OPT=" (facultatif)",MOTS=/[éèêàùçîâ]|\b(le|la|les|des|du|une?|puis|avec|dans|pour|chez)\b|\b[dl]'/i;
function regle(s){
  if(s.startsWith("Renforts : "))return"Reinforcements: "+s.slice(11).replace(/(\d+) ([^,]+)/g,"$1 {$2}");
  for(const[r,en]of REGLES)if(r.test(s)){let x=s.replace(r,""),o="";if(x.endsWith(OPT)){x=x.slice(0,-OPT.length);o=" (optional)"}
    return MOTS.test(x)?null:en+x.split(" et ").map(n=>"{"+n+"}").join(" and ")+o}
  return MOTS.test(s)?null:"{"+s+"}"}
const memo={},ech=x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
/** [modèle français, modèle anglais] ; le français reprend le texte de core.js, avec les mêmes termes entre accolades */
function modeles(s){
  if(memo[s])return memo[s];
  let[fr,en]=T[s]||[null,regle(s)];const inconnu=!en;if(inconnu)en=s;
  if(!fr){const L=[...new Set([...en.matchAll(/\{([^}]+)\}/g)].map(m=>m[1]))].sort((a,b)=>b.length-a.length);
    fr=L.length?s.replace(new RegExp(L.map(ech).join("|"),"g"),"{$&}"):s}
  return memo[s]={fr,en,inconnu}}
const q=root.location?new URLSearchParams(root.location.search):new URLSearchParams(),app=q.get("app")==="en"?"en":"fr",jeu=q.get("jeu")==="fr"?"fr":"en";
const FR=()=>jeu==="fr"&&root.SUIVI_FR||{},nom=n=>FR()[n]||n;
/* un nom français remplace un nom anglais : l'article de la phrase suit le nom (« le Bell Chest » => « le Coffre cloche », « à La Clairière » => « à la Clairière »).
   GENRE : noms sans article propre que core.js fait précéder d'un article (m, f, p) */
const GENRE={"Final Letter":"f","Goddess of Justice":"f","Sun Clan Relic":"f","Kabala Clan Relic":"f","Beckoning Clam":"f","Knight's Grave":"f","Smuggler's Stash":"f","Skittering Horror":"f","Twilight Doctrine":"f","Desert Map":"f","Boat Charter":"f","Sisters of Garukhan":"p","Vaal Goliaths":"p","Verisium Spikes":"p","Runed Spikes":"p","Small Soul Cores":"p","Medium Soul Cores":"p","Verisium Ingots":"p","Ancient Seals":"p","Obelisks of Rust":"p","Mastodon Tusks":"p","Gemcrust Skull":"m","Soul Core":"m","Deserted Post":"m","Embattled Trove":"m","Bell Chest":"m","Golden Tomb":"m","Petrified Pirate":"m","Corpse Nest":"m","Undead Gladiator":"m","Large Soul Core":"m","Clearfell Encampment":"m","Ziggurat Encampment":"m","Cemetery of the Eternals":"m","Tomb of the Consort":"m","Mausoleum of the Praetor":"m","Ogham Village":"m","Ogham Manor":"m","Dreadnought":"m","Jiquani's Machinarium":"m","Jiquani's Sanctum":"m","Temple of Kopec":"m","Heart of the Tribe":"m","Plaza of Patrons":"m","Eternal Pantheon":"m","Estate of the High Templar":"m","Cradle of the Nine":"m","Apex of Filth":"m","Eye of Hinekora":"m","Den of Pleasure":"m","Count Geonor":"m","Mawdun Quarry":"f","Mawdun Mine":"f","Valley of the Titans":"f","Plunder's Point":"f","Blighted Crypt":"f","Square of the Saviour":"f","Corrupted Expanse":"f","Rafe's Confession":"f","Hunting Grounds":"p","Ogham Farmlands":"p","Vastiri Outskirts":"p","Mastodon Badlands":"p","Buried Shrines":"p","Jungle Ruins":"p","Infested Barrens":"p","The Hallowed Tombs":"p","Gardens of Cecilia":"p","Fallen Estates":"p"};
const PREP={"le ":"","la ":"","l'":"","les ":"","du ":"de","de la ":"de","de l'":"de","des ":"de","au ":"à","à la ":"à","à l'":"à","aux ":"à","de ":"de?","d'":"de?","à ":"à?"},VOY=/^[aeiouyéèêàâôîœ]|^Hinekora|^Halani|^Horreur/i;
function accord(avant,art,n){
  const v=nom(n),p=PREP[art.toLowerCase()],det=p!==undefined&&!p.endsWith("?");
  if(!FR()[n])return avant+(det&&!p&&GENRE[n]&&/'s /.test(n)?"":art)+(det?v.replace(/^The /,""):v);
  const m=v.match(/^(Le |La |L'|Les )/),nu=m?v.slice(m[1].length):v,voy=VOY.test(nu);
  let d=m?{"Le ":"m","La ":"f","L'":"v","Les ":"p"}[m[1]]:p===undefined||p.endsWith("?")&&!GENRE[n]?"":voy&&GENRE[n]!=="p"?"v":GENRE[n]||"?";
  if(!art&&(!m||!avant||avant.endsWith("« ")))return avant+v;
  const k=(p||"").replace("?",""),A={"":{"":"",m:"le ",f:"la ",v:"l'",p:"les "},de:{"":voy?"d'":"de ",m:"du ",f:"de la ",v:"de l'",p:"des "},"à":{"":"à ",m:"au ",f:"à la ",v:"à l'",p:"aux "}}[k][d];
  if(A===undefined){if(root.SUIVI_MANQUE)root.SUIVI_MANQUE.add(n);return avant+art+v}
  return avant+(avant?A:A[0].toUpperCase()+A.slice(1))+nu}
const dire=s=>!s?s:app==="en"?modeles(s).en.replace(/(the )?\{([^}]+)\}/g,(_,t,n)=>{const v=nom(n);return(t&&!/^(Le |La |L'|Les |The )/.test(v)?t:"")+v}):modeles(s).fr.replace(/^(.*)$/,x=>{let o="",r=x,m;while(m=r.match(/^(.*?)((?:(?<=^|[ (:'])(?:de la |de l'|du |des |de |d'|à la |à l'|aux |au |à |les |le |la |l'))?)\{([^}]+)\}/i)){o=accord(o+m[1],m[2],m[3]);r=r.slice(m[0].length)}return o+r});
/** tous les termes du jeu affichés, pour le générateur et les contrôles */
function termes(C){const S=new Set(Object.values(C.ZN));for(const x of textes(C)){const m=modeles(x);for(const t of(m.fr+m.en).matchAll(/\{([^}]+)\}/g))S.add(t[1])}return[...S].sort()}
function textes(C){const S=new Set();for(const x of[...C.ITEMS,...C.OBJ,...C.SIDE,...C.ROUTE]){S.add(x.gain);if(x.how)S.add(x.how)}return[...S]}
const api={app,jeu,vers:n=>dire("Aller à "+n),tx:(fr,en)=>app==="fr"?fr:en,dire,nom,modeles,termes,textes};
if(typeof module==="object"&&module.exports)module.exports=api;else root.Textes=api;
})(typeof self!=="undefined"?self:globalThis);
