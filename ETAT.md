# État de L'Établi

À tenir à jour après chaque livraison. Dernier relevé : 29 décembre 2026, 21 h, sur l'app installée ; langues : 29 décembre 2026, 22 h 30, sur ces sources.

## Versions
| Élément | Version | Remarque |
|---|---|---|
| App (`package.json`) | 2.7.6 | Temple : risque de perte avec Juatalotli |
| Builds (`labo`) | 2.1.2 | moteur Path of Building PoE2 v0.28.1, jeu 1.0.1 |
| Craft | 2.18.1 | moteur POE2HTC, commit 5268259 ; règles corrigées dans `regles.ts` ; données du jeu 1.0.1 |
| Suivi Campagne | 1.7.0 | |
| Valeur du coffre | 0.4.2 | signets de Sevira reconnus |
| Prix de Ritual (`rituel`) | 0.2.1 | dessins de RePoE, prix de poe.ninja |
| Temple d'Atziri (`temple`) | 0.3.6 | Temple Solver, commit 0736c57 (MPL-2.0) ; règles du jeu 1.0 |
| Electron | 45.8.2 | |

## Ce que fait chaque module
**Base** : accueil en cases, barre de gauche (modules seulement), écran Modules, langue de l'app et langue du jeu séparées (fr/en), valables dans tous les modules et leurs overlays.

**Builds** : guide interactif, laboratoire, bac à sable, formules, lexique. Onglets du laboratoire : Vue d'ensemble, Curseurs, Leviers, Objets et tiers, Page Calculs, Compétence et réglages. Import d'un code PoB ou 7 builds préfaits ; choix de la compétence, de la variante et du set d'armes. Objets : affixes reconnus, limite 3 préfixes / 3 suffixes, gains nets, lignes fracturées. Calculs : carte animée, et les tableaux d'origine.

**Craft** : la recette la moins chère pour un objet voulu, un affixe à la fois. Onglets Schéma, Liste et Étape par étape. Prix de poe.ninja, images de RePoE.

**Suivi** : lit le journal du jeu, coche la campagne, overlay, notes par objectif et par zone (`notes-suivi.json`, à côté de l'exe).

**Coffre** : lit l'écran, affiche les prix en jeu, total et session. Désactivé par défaut. Raccourci Ctrl+Alt+V.

**Prix de Ritual** : lit la fenêtre des faveurs, reconnaît chaque objet à son dessin où qu'il soit dans la grille, affiche le prix de la pile. Désactivé par défaut. Raccourci Ctrl+Alt+R.

**Temple d'Atziri** : lit la Temple Console à ses dessins (la langue du jeu ne compte pas), calcule où poser les cartes selon l'objectif, l'affiche en jeu avec la raison. Page : temple saisi à la main ou lu, plan à dessiner, fiches des salles, règles. Désactivé par défaut. Raccourci Ctrl+Alt+T.

## Vérifié le 29 décembre, sous Linux, à partir de ces sources
- Installation à neuf et reconstruction : interface identique à l'app installée. Seul `base/app.js` diffère de 24 octets, car il contient une copie des fiches des modules.
- Moteur contre PoB d'origine : 14 926 nombres, 0 écart.
- Formules du guide : 670 contrôles, 2 écarts connus (EHP du Titan, 0,5 %).
- Carte des calculs, sur 3 builds : 2 399 valeurs, aucune absente. Objets : 24 changements, gain prédit = obtenu à l'arrondi près.
- Clics réels à 4 largeurs, langues, démarrage Electron et navigation entre modules : aucun défaut.
- `moteur.js` du Craft : reconstruit à l'identique avec `craft/construire.sh`. `worker.ts` manquait et a été reconstitué.
- Mémoire : base 315 Mo, 1,4 Go environ avec tous les modules ouverts sauf Coffre, 290 Mo fenêtre fermée avec l'overlay du suivi.

## Confirmé en jeu par l'utilisateur
- Coffre : onglet Monnaie.
- Prix de Ritual 0.1.0 : les prix s'affichent au bon endroit et suivent les relances, en 2560 x 1440, inventaire ouvert. Les corrections de la 0.2.0 ne sont contrôlées que sur ses 7 captures.
- Temple d'Atziri 2.6.2 : « Tout a bien fonctionné » (Liargo, 2560 x 1440, sans détail par point).

## Jamais vérifié ici
- Temple d'Atziri : plan affiché pendant le passage (2.7.0) en jeu et sous Windows ; console de l'Architecte, souris ou infobulle sur le temple, autres résolutions.
- Prix de Ritual en jeu : inventaire fermé, souris posée sur un objet, autres résolutions, orbes parfaits (chiffre III), orbe différé après lecture de son chiffre.
- Le comportement sous Windows, l'overlay et les touches F1 à F9 du Suivi par-dessus le jeu depuis L'Établi.
- Les autres onglets du Coffre en jeu, et les résolutions autres que 1440 px de haut (l'image est ramenée à cette taille).
- Craft : les recettes sont contrôlées par simulation (voir plus bas), jamais en jeu.
- Les sites poe.ninja et repoe-fork.github.io : injoignables depuis l'environnement de test.

## Limites connues
- Le moteur Path of Building occupe environ 500 Mo dès qu'on ouvre le laboratoire ; ouvrir le Craft en ajoute près de 400.
- Certaines lignes d'objets ne sont pas gérées par PoB : l'app le dit au lieu d'inventer un gain.
- Craft : un affixe désécré à deux familles (Force et Dextérité, par exemple) peut être bloqué par deux affixes à la fois, POE2HTC n'en suit qu'un : la recette conseille alors, rarement, un orbe sans effet. Signalé dans les limites du module.
- Craft : pas de pièges, de talismans ni de joyaux (absents de POE2HTC). Poids estimés pour les épées et trois types de boucliers. Écart de coût jusqu'à 4 % sur quelques bases, car le moteur regroupe les affixes inutiles.
- `modules/craft/engine.js` et `data.js` (ancien moteur) ne sont plus chargés par la page.
- `modules/comprendre` : reste de l'ancienne version, ignoré par le socle, que l'utilisateur peut supprimer.

## Changements de la 2.7.6 : risque de perte (0.3.6)
- Relevé de Liargo après Atziri, Juatalotli en E1 : les Chemins et E1 restent, toutes les autres salles partent. Le Dépôt E2, au milieu de la route, est devenu un Chemin. Notre lecture le voit bien (`path`, `converted`).
- `pertes` ignorait les salles protégées, donc croyait toute la ligne retirable. Corrigé, et une salle du milieu peut maintenant être vidée. Rejoué sur ce temple : le résultat estimé est celui du jeu. Un seul relevé.

## Changements de la 2.7.5 : cadenas et raccourcis (0.3.5)
- Signalé par Liargo (tour de 5 h 14) : Chemin en E8 qui fermait une boucle. Il raccourcissait la route de deux cases, ce que la 2.7.3 comptait comme un progrès. Seules les cases manquantes comptent maintenant (`trous`).
- Juatalotli : `completer` le pose sur la salle de la route qui tient le plus de cases. Tout ce qui mène à elle reste relié : vu en jeu une fois (voir 2.7.6).
- Un médaillon illisible était complété par Temple Solver d'après l'ancien sac (cadenas pris pour un Quipolatl). Il est maintenant laissé de côté jusqu'à ce qu'il soit lu, et le plan est refait.
- Deux Chemins voisins se relient sans ouvertures face à face, dès que la nouvelle carte vise l'ancienne : confirmé en jeu par Liargo (E4 puis E3). Pourquoi l'app croyait E5 fermée (`converted`) reste inconnu.
- Carte Sacrifice Room lue comme une Guardhouse : reproduit en ramenant sa capture à 1080 points de haut, la taille envoyée par `capture.ps1`. À 1440, elle est bien lue. `carteRouge` la reconnaît à sa couleur. Toujours essayer une capture à 1080.
- Sacrifice : `sacrifier` donne la salle la moins utile quand la Chambre sacrificielle est au palier II. Le palier III ouvre l'appareil du Vaal Cultivation Orb (rankedboost.com, 1.0). Du I au II, seul le bonus de coffres rares monte (15 à 30 %) : laissé à Temple Solver. Une salle posée puis sacrifiée au même tour est dite en clair, et le sacrifice est numéroté à sa place.

## Changements de la 2.7.4 : médaillon d'Estazunti (0.3.4)
- Il était toujours « à garder ». `estazunti` (`temple/moteur.mjs`) reprend `roomMedallions` de Temple Solver : proposé sur la Chambre de l'Architecte si le combat est prévu ce tour. Effet, une carte de salle restreinte de plus : rankedboost.com (guide 1.0). Hayoxi reste « à garder ».
- Dynamo et Spymaster côte à côte ne se relient pas, d'après les listes de liens de Temple Solver et du même guide. Pas encore vu en jeu.

## Changements de la 2.7.3 : boucles du temple (0.3.3)
- Signalé par Liargo : une case de sa route, dans une boucle, est partie après Atziri. Règle retenue : ne part qu'une case dont le départ ne coupe rien. Après ses trois passages avec boss, le reste est d'un seul tenant ; au hasard, cela arriverait au mieux dans 29 % des cas (Architecte) et 2 % (Atziri). Même avis : allthings.how, « snake temple », cité pour la 1.0.1. Le jeu ne publie rien.
- `ferme` et `sansBoucle` (`temple/moteur.mjs`) : objectif Atziri seulement. Une pose qui ferme une boucle est refusée, sauf si elle rapproche du boss ; celles de Temple Solver sont reprises et la carte va ailleurs. Objectif Butin inchangé.
- 88 temples tirés au sort, 352 tours : boucles ajoutées par tour 4,5 avant, 0,3 après ; route ouverte autant de fois ; cartes non posées 0,12 par tour avant, 0,17 après. Calcul : 0,6 s au plus contre 0,2.
- `pertes` : case de boucle retirable, 30 % après l'Architecte, 50 % après Atziri (deux passages relevés : 50 et 57 %). Le calcul de Temple Solver garde son propre modèle.

## Changements de la 2.7.2 : écran « Close Temple » (0.3.2)
- Signalé par Liargo avec une capture : en fin de passage, la zone est déjà `IncursionHubEndgame` et l'overlay proposait encore des poses, sur le temple d'avant les pertes. `boutonRouge` (`lecteur.js`) reconnaît le bouton à sa couleur, donc dans toutes les langues. Sur ses captures : 56 % de points rouges pour « Close Temple », 3 % au plus pour « Run Temple » (orange au survol) et « Place a Room ». Image ignorée, comme en plein passage.
- Une seule capture de cet écran, en 2560x1440. Pas essayé : autres formats d'écran, filtres de couleur, console de l'Architecte.

## Changements de la 2.7.1 : carte du temple ouverte en plein passage (0.3.1)
- Signalé par Liargo avec une capture : la carte ouverte pendant le passage est la même console, et l'overlay proposait d'y poser des médaillons. Selon le journal (`IncursionTemple`), l'image est maintenant ignorée : ni conseil, ni changement du temple connu. Les salles finies y sont grises et mal lues (Alchimie lue Transcendent Barracks), ce qui aurait faussé aussi le petit plan.
- Exception : la console de l'Architecte, reconnue à ses récompenses. Jamais vue sur une vraie capture. Si le journal est introuvable, l'ancien comportement reste.
- Médaillons de Quipolatl : numérotés à la suite des cartes, action écrite. Si le boss de la route est accessible, `completer` les pose dès que le gain dépasse `SEUIL`, car le temple perd ensuite beaucoup de salles (50 % sur le relevé d'Atziri seule, un seul passage).

## Changements de la 2.7.0 : plan du temple pendant le passage, médaillons (0.3.0)
- `journal.js` lit `Client.txt` (trouvé comme dans le Suivi) : `IncursionTemple` à l'entrée, une autre zone à la sortie. Vu dans le vrai journal de Liargo : aucune ligne par salle, aucune position. `plan.html`, qui ne montre que les cases reliées à l'entrée, est une petite fenêtre créée à l'entrée et supprimée à la sortie, à gauche sous les bonus actifs, 22,8 % de la hauteur du jeu au plus. Elle se cache quand la console est ouverte ou le jeu en arrière-plan.
- Le plan n'est montré que s'il a été lu depuis la dernière sortie. La graine de la zone reconnaît un retour dans le même passage. Une carte posée moins d'une seconde avant de fermer la console peut manquer.
- À la place d'origine de l'overlay du Suivi, les deux peuvent se toucher : déplacer celui du Suivi.
- Position du joueur : abandonnée (Liargo), elle ne serait lisible que grande carte ouverte.
- Médaillons d'Uromoti : Temple Solver les garde jusqu'à en avoir 4. `completer` pose maintenant ceux qui rapportent nettement plus qu'une salle ordinaire (`SEUIL`, un choix), si la route est ouverte ou s'il y en a plus de 2 en réserve. Objectifs Atziri et Butin sans longue chaîne seulement. L'overlay liste ceux à garder.
- `aussiArchitecte` : ligne « Architecte aussi possible » quand Atziri est ouverte, en déplaçant une seule carte ou avec une carte ou un médaillon restant, sans perdre bonus, palier ni lien. Le cumul des pertes des deux boss est inconnu (guides 1.0 : alterner) ; Liargo fera un relevé avant/après.
- Étoiles « À piller » retirées de l'overlay à sa demande, gardées dans la page.
- Pertes, un passage réel comparé (sans boss connu) : Commandant D4 et Armurerie II D5 parties, peut-être un Chemin, sur environ 22 cases reliées, soit 9 à 14 %. Conforme à l'estimation de 10 %, mais un seul relevé.

## Changements de la 2.6.2 : overlay du Temple allégé (0.2.1)
- Demande de Liargo après essai de la 2.6.1 en jeu : ne montrer que ce qu'il y a à faire. Plus de bleu, une seule couleur pour les cartes, pas de nom sur les cases ; le panneau donne le nom et une raison courte. Le détail (cartes à espérer, pertes) reste dans la page.
- Faut-il relier E1 avant la Chambre d'accès royale ? Simulé depuis sa capture, 400 essais par cas (12 % de pertes, tirages uniformes) : route complète au tour suivant 86 à 97 % si E2 et E1 sont posées tout de suite, 80 à 86 % sinon. Si E1 est perdue ensuite : 77 %, 97 % en deux tours. Le calcul n'a donc pas changé. Le plan d'exilebuild.com pour les mêmes cartes (Commandant en E2, Garnison en E1) : 77 % contre 88 % au tour suivant, car seule une Garnison remplace alors E1. Incertain : pertes, fréquence des cartes, et protection éventuelle de E1 par la porte d'Atziri.

## Changements de la 2.6.1 : Temple 0.2.0, après le premier essai en jeu
- Vu en jeu par Liargo (2560 x 1440, console en anglais) : l'overlay s'affiche au bon endroit. Le reste de la 2.6.1 n'a pas encore été essayé en jeu.
- Sa demande : atteindre Atziri d'abord ; ensuite, par défaut, ce qui rapporte (salles qui se vendent, puis le plus de salles possible).
- `completer` (`temple/moteur.mjs`) reprend le plan de Temple Solver, non modifié, et pose les cartes qu'il laissait : ordre des critères dans `noter` et `rapport`. Les poids sont des choix, pas des chiffres du jeu. S'applique à Atziri et à Butin sans longue chaîne ; Infuseurs, Butin avec chaîne et Mon plan gardent le choix de Temple Solver.
- Sur des temples tirés au hasard, 93 % des cartes posées pour Atziri ; les autres n'ont aucune case permise.
- La Chambre d'accès royale n'est jamais reliée tant que E1 ne l'est pas : reliée, elle part à la sortie. `routeVers` dit ce qui manque.
- `pertes` : 10 % des cases reliées, 30 % après un boss, bouts d'abord. Modèle lu dans le code du planificateur exilebuild.com le 02/01/2027, mêmes taux sur poe2hub.net (jeu 0.5) ; relevés de joueurs en 1.0 : 12 à 14 % sans boss. Le jeu ne publie rien.

## Changements de la 2.6.0 : module Temple d'Atziri (0.1.0)
- Demandé par Liargo le 02/01/2027 : overlay de placement, plus un wiki des salles.
- `capture.ps1` envoie une image de 360 px de haut toutes les 0,9 s ; console trouvée, `service.js` écrit « 1 » dans `ordre.txt` et elle passe à 1080 px au plus. `lecteur.js` (worker) lit et calcule. Une lecture ne compte qu'après deux images au même contenu. L'overlay couvre tout le jeu ; son panneau tient dans le vide entre les cartes et le losange.
- Vraie capture de Liargo (2560 x 1440, pas dans le dépôt) : salles, paliers, 6 cartes, médaillon lus sans écart aux trois tailles ; les quatre bonus calculés sont ceux de « Temple Mods ». Ses 11 autres captures (coffre, Ritual...) ne sont pas prises pour un temple ; 40 à 75 ms chacune en 360 px.
- Suivi d'un tour carte après carte et d'une salle perdue : contrôlé sur une console dessinée seulement (`tests/temple/console.js`).
- Guide de joueur fourni par Liargo (Reddit, jeu 1.0), cité dans la page Règles. Il contredit Temple Solver sur deux points, écrits dans la page : les bouts isolés partent-ils en premier, et faut-il une longue chaîne. Le calcul suit Temple Solver ; le réglage « une seule longue chaîne » permet l'autre choix.
- Pas certain : salles renforcées par l'Atelier des golems et le Maître-espion (les données brutes semblent les inverser). Une infobulle en jeu tranchera.
- Pas fait : objectifs Expérience et Membres modifiés. Les noms français des paliers n'ont pas été trouvés.

## Coffre 0.4.2 : signets de Sevira (dans la 2.6.1)
- Vu en jeu par Liargo le 02/01/2027 : « ? » sur les trois signets de Sevira (First, Second, Third), rangés dans des cases libres. Leurs dessins manquaient dans `icones.json` (`couleur`). Prix : page Fragments de poe.ninja.
- Même défaut corrigé d'avance pour 13 autres objets d'une case de cette page (fragments de crise, Fates, Simulacrum et ses éclats, Raven's Reflection, Kulemak's Invitation...), s'ils sont posés dans une case libre.
- Pas faits : les clés de Reliquaire (pas de pile, donc pas de quantité à lire), Origin Core et les autres objets de plus d'une case, les runes parfaites, Perfect Flux et les minerais étoilés.
- Contrôlé sous Linux : `tests/coffre.js` (76 dessins, 0 confusion) et la capture de Liargo : trois « ? » avant, les trois bons signets x 1 après (ressemblance 0,98). Pas encore vu en jeu.

## Changements de la 2.5.3 : Vaal Siphoner (Coffre 0.4.1)
- Vu en jeu par Liargo le 02/01/2027 : « ? » sur une pile de Vaal Siphoner, dans une case libre. Son dessin manquait dans `icones.json` (`couleur`) ; c'était le seul objet de la page Currency de poe.ninja dans ce cas. Son prix y est, avec très peu d'échanges : il s'affiche avec ⚠.
- Ajouter un dessin : image RePoE (`visual_identity` dans `base_items.json`) posée sur le fond 10, 10, 40, réduite à 70 x 70 (Lanczos), placée à 2, 2 dans 74 x 74, puis moyenne par 2 x 2 : 37 x 37 x 3 octets en base64.
- Contrôlé sous Linux : `tests/coffre.js` (60 dessins, 0 confusion) et le morceau de capture, « ? » avant, Vaal Siphoner x 6 après. Pas encore vu en jeu.

## Changements de la 2.5.2 : ossement sur un côté plein (Craft 2.18.1)
- Vu en jeu par Liargo le 30/12/2026 : objet avec 3 préfixes et 2 suffixes, Omen of Sinistral Necromancy, un des 3 préfixes est retiré. La règle de POE2HTC est donc juste, le retrait fait dans la 2.5.1 est annulé. Côté suffixe avec Dextral Necromancy : même règle par symétrie, pas encore essayé en jeu.
- L'étape le dit sous l'os : « Retire d'abord un préfixe au hasard, même s'il reste un suffixe libre ». Sceptre de Liargo : 91,2 div (20 bases), 71,7 div (40 bases).
- Contrôlé sous Linux : `rejouer.sh` (sceptre, sceptre40, erasure, epee, robe, anneau, desecre : 0 à revoir), `craft-etapes.js`, `craft-choix.js`, `craft-langues.js`, `n1.js`, `langues.js`.

## Changements de la 2.5.1 : ossement et protection (Craft 2.18.0)
- (Annulé dans la 2.5.2.) Ossement avec un Omen of Necromancy : POE2HTC supposait qu'il remplace un affixe du côté visé même s'il reste une place de l'autre côté. Aucune source ne le confirme (poe2db : un affixe part « if modifiers are full »). Il n'est plus conseillé que sur un objet plein ou avec une place libre du bon côté (`model()` dans `guide.ts`). À essayer en jeu : 3 préfixes, un suffixe libre, Sinistral Necromancy. Non confirmé en jeu non plus : sur un objet plein, l'omen choisit le côté de l'affixe retiré.
- Omens of Sinistral / Dextral Erasure avec les Chaos : composés dans `model()`, essayés à la fin par `protect()`, gardés seulement si la recette devient moins chère. Sceptre de Liargo, prix du fichier : 92,3 div sans. Une fois le +4 obtenu, il reste 27 div sans protection (21 % de risque par Orb of Annulment) contre 32 div avec Dextral Annulment (déjà comparé par POE2HTC, rentable sous environ 5,4 div) et 72 div avec Dextral Erasure. Attack Speed obtenue : 50 div sans, plus de 600 avec Sinistral Annulment. Dextral Erasure devient utile sous environ 3,7 div, Sinistral Erasure sous environ 0,3 div.
- Étape à plusieurs cas : chaque Chaos ou Annulment dit ce qu'il peut retirer, et un encadré dit où reprendre si l'affixe gardé saute.
- Contrôlé sous Linux : `rejouer.sh` (sceptre, sceptre40, erasure, epee, robe, anneau, desecre : 0 à revoir), `craft-etapes.js`, `craft-choix.js`, `craft-langues.js` (fr/en, en/fr), `n1.js`, `langues.js`.

## Changements de la 2.5.0 : recherche d'affixes (Craft 2.16.0)
- Choix d'un affixe dans une fenêtre avec recherche : français et anglais quelle que soit la langue du jeu, sans accents, par début de mot, dans n'importe quel ordre. « Ajouter un affixe » n'ajoute plus rien avant le choix.
- Un affixe impossible reste dans la liste, grisé, avec la raison (3 préfixes, même famille, niveau d'objet).
- Corrigé : changer l'objectif juste quand un calcul finissait pouvait afficher l'ancienne recette ou une erreur.
- Contrôlé sous Linux : `craft-choix.js` (souris, clavier, 390 px, 4 combinaisons de langues ; 2 521 textes d'affixes retapés, tous retrouvés).

## Changements de la 2.5.0 : recettes (Craft 2.17.0)
- Étape à plusieurs cas (souvent la dernière) : un bloc par cas, titré par ce qui manque (« S'il manque… »), et non plus une liste mêlée où le nom en gras était l'affixe déjà obtenu. Chaque ligne d'un cas a sa propre condition.
- « Et si… » ne cite plus deux fois le même affixe et dit à quelle étape il tombe.
- Corrigé dans `guide.ts` : un plan à plusieurs départs pouvait arrêter le calcul par une erreur.
- Contrôlé sous Linux : `craft-etapes.js` (6 objectifs), `craft-langues.js`, `craft-choix.js`, `n1.js`. Cas `sceptre` ajouté à `rejouer.sh` : annoncé 33 598 ex, joué 33 663 ex sur 4 033 objets.
- Principe confirmé par l'utilisateur : le module propose toujours la recette la moins chère.
- « Bases à acheter, au maximum » : `plan` compare plusieurs vraies recettes (`trial`) au lieu de renchérir la base d'un coup. Le maximum est une moyenne, tolérée jusqu'à 30 % au-dessus, comme avant. Sceptre avec 40 bases : 72 div au lieu de 91. Sur 20 objectifs tirés au sort : 6 moins chers (jusqu'à 24 %), aucun plus cher de plus de 1 %. Contrepartie : calcul de 5 à 25 s à 3 affixes, jusqu'à 2 min 30 à 4.
- « Moins cher avec plus de bases » cite le prix de vraies recettes quand elles ont été calculées.
- Une étape où un affixe tombe souvent sans faire gagner grand-chose est nommée d'après le vrai but (`quest`, « Viser… ») ; l'autre affixe est annoncé comme un bonus.
- « Pourquoi commencer par… » ne compare plus avec un départ que la recette accepte déjà.

## Changements de la 2.4.1 (Rituel 0.2.1)
- La grille est réglée à l'ouverture, au demi-point près. Si l'offre change ensuite, un dessin fin pouvait passer sous le seuil (Cursecarver : 0,87 pour 0,88 demandé). Un objet non reconnu est donc réessayé avec la grille décalée d'un demi-point.
- Objets grisés, faute de tribut : comparés à des dessins gris. Deux présages de même forme n'y sont plus distincts : « ≥ », sauf si le nom a été lu en couleur juste avant dans la même case.
- Tant que la grille ne change pas à l'écran, la dernière lecture est gardée.
- Contrôlé sous Linux : 9 captures réelles, tous les objets reconnus ; dessins simulés en couleur (1 256, 0 erreur, 0 « ? ») et en gris (419, 0 erreur, 9 « ? »). Le gris n'a été vu que sur une capture recadrée et réduite.

## Changements de la 2.4.0
- Nouveau module `rituel`. `capture.ps1` envoie la bande de l'écran où s'ouvre la fenêtre, `lecture.js` la trouve par son cadre puis compare chaque case aux dessins (`icones.bin`, `objets.json`), `service.js` y met les prix.
- Les dessins sont fabriqués par `python3 -I rituel/construire.py [cache]` (RePoE et poe.ninja) : à relancer quand le jeu ajoute des uniques ou des présages.
- Ce que le jeu pose sur un dessin est ignoré : cadre doré et sceau des objets différés, châsses, flacon vide, quantité, chiffre romain.
- Chiffre romain des orbes : rien = normal, II = Greater, III = Perfect. Le sceau d'un objet différé le cache : le module retient le niveau lu juste avant, sinon il affiche « ≥ » et le prix le plus bas.
- Uniques : prix de la version ordinaire, les valeurs ne sont pas lues. Elysium et Requiem ont le même dessin.
- Contrôlé sous Linux : `tests/rituel.js` (1 256 dessins sur des images simulées, 0 confusion), 7 captures réelles (tous les objets reconnus ; elles montrent un nom de joueur, donc jamais dans le dépôt), `tests/electron/rituel.js`.
- Craft : règles corrigées, voir la ligne « Craft, 29 décembre 2026 » ci-dessous.

## Changements de la 2.3.0
- Langue de l'app et langue du jeu : réglées une fois dans la barre, appliquées à Craft, Suivi, Coffre, à leurs overlays et au menu de l'icône. Contrat dans `MODULES.md`.
- Noms officiels français des modules : `node web/i18n/modules.mjs` les tire de `gamefr.json` et de `web/i18n/zonesfr.json` (zones et classes : RePoE 1.0.1.2.2 ; personnages, boss et lieux : poe2db.tw, page anglaise et page française comparées).
- Suivi : `core.js` garde ses textes français, qui servent d'identifiants aux coches et aux notes ; `textes.js` les affiche dans les deux langues. 79 termes sur 448 n'ont pas de nom français trouvé : ils restent en anglais et les réglages du Suivi le disent.
- Craft : 56 lignes ou noms sans phrase française officielle restent en anglais.
- Builds : une ligne dont la phrase française contient un autre nombre écrit en dur reste en anglais, au lieu d'afficher un nombre faux.
- Craft, 29 décembre 2026 : 7 902 paliers comparés aux données du client 1.0.1.2.2 (RePoE), 0 erreur de côté, de famille ou de niveau ; données régénérées, identiques malgré leur étiquette « 1.0.0 ». Erreur trouvée : niveau d'affixe minimum des Greater Orb of Transmutation et Augmentation à 55 au lieu de 44 (44 depuis la 0.5.0, notes officielles et poe2db). `tests/craft/rejouer.sh` joue les recettes sur de vrais objets simulés : 14 cas choisis et 210 tirés au sort.
- Contrôlé sous Linux, dans les 4 combinaisons : `craft-langues.js`, `suivi-textes.js`, `tests/electron/langues.js` (pages, overlay du Suivi, changement en direct, coche conservée, 390 px), `lang.js` en fr/en, en/fr et fr/fr. L'overlay du Coffre et les menus de l'icône n'ont pas été vus.

## Changements de la 2.2.0
- Mises à jour depuis l'app (`bureau/socle/maj.js`). Elle lit `maj.json` dans la dernière Release, au démarrage puis toutes les 6 heures (réglage à couper dans Modules). Rien ne s'installe sans clic.
- Téléchargement d'environ 9 Mo : seul `resources/app` est remplacé. Chaque fichier est contrôlé (SHA-256) à côté avant l'échange ; en cas d'échec, l'app reste comme avant. L'ancienne version reste dans `resources/app-ancienne`. Un module ajouté à la main est conservé.
- Limites : si le numéro principal d'Electron change, l'app renvoie vers le zip. Une correction d'Electron dans le même numéro principal n'est pas installée. Le SHA-256 protège d'un fichier abîmé, pas d'un compte GitHub volé (pas de signature). Pas de retour automatique si la nouvelle version ne démarre pas : voir `LISEZMOI.txt`.
- Essai : `tests/electron/maj.js`, lancé aussi sous Windows par GitHub sur chaque pull request qui touche au socle et avant chaque publication.

## Changements de la 2.1.15
- Page Calculs, carte et tableaux : la recherche trouve une ligne en français et en anglais, quelles que soient les langues choisies, sans tenir compte des accents ni de l'ordre des mots. Contrôlé dans les 4 combinaisons de langues : mêmes résultats.
- Suivi : retrait, à la demande de l'utilisateur, de trois lignes d'Abandoned Prison (G4_5_1) : Veron, l'Armoury, Forgotten Cells.

## Version à télécharger
- Fabriquée par `bureau/empaqueter.sh`, notice dans `bureau/LISEZMOI.txt`, publiée dans les Releases du dépôt par `.github/workflows/publier.yml` à chaque nouvelle version. Première : 2.1.15.
- Avant publication, le zip est lancé à neuf sur un Windows de GitHub : chaque module s'ouvre et le moteur calcule. Cela ne prouve rien pour l'overlay, les touches ou la lecture d'écran en jeu.
- Suivi : le niveau et les phrases des personnages sont reconnus en anglais seulement.

## À faire
1. Craft : comparer quelques recettes à de vrais essais en jeu.
2. Faire essayer en jeu l'overlay et F1 à F9 du Suivi, et les autres onglets du Coffre ; Prix de Ritual dans les cas jamais vérifiés.
3. Mémoire : 1 843 Mo relevés avec Builds, Craft et Suivi ouverts (Linux, une seule mesure), plus que les 1,4 Go notés ci-dessus.

## Idées évoquées, non lancées
- Suivi en direct du craft, puis overlay de craft.

## Licences
Usage personnel aujourd'hui. Le module Craft est sous AGPL-3.0 : distribuer l'app ou la mettre en ligne oblige à fournir le code du module. Les textes et images du jeu appartiennent à Grinding Gear Games.
