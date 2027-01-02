L'Établi pour Windows 10 ou 11 (64 bits).

**Installer** : télécharge `Etabli-PoE2-…-windows.zip` ci-dessous, clic droit, « Extraire tout » dans un dossier à toi (pas « Program Files »), puis lance `Etabli PoE2.exe`. L'app n'est pas signée : Windows peut afficher un avertissement.

**Nouveau dans la 2.7.6**, module Temple : le « Risque de perte » tient compte du cadenas de Juatalotli, qui protège toute la ligne, et des salles du milieu de la route, que le jeu vide et remplace par un Chemin.

**Dans la 2.7.5**, module Temple : le médaillon de Juatalotli (le cadenas) est proposé sur la salle qui tient le bout de la route, et n'est plus pris pour un Quipolatl. L'aide ne place plus un Chemin en boucle sous prétexte qu'il raccourcit la route. La carte Sacrifice Room n'est plus prise pour une Guardhouse, et l'overlay dit quelle salle sacrifier pour amener la Chambre sacrificielle au palier III.

**Dans la 2.7.4** : quand l'Architecte est accessible, l'aide du Temple propose de poser le médaillon d'Estazunti sur sa chambre, au lieu de le garder.

**Dans la 2.7.3** : avec l'objectif Atziri, l'aide du Temple ne referme plus de boucle de salles ou de Chemins, sauf si c'est le moyen d'atteindre le boss. Dans une boucle, le jeu peut retirer une case au milieu de la route. Le risque de perte en tient compte, et compte environ 50 % de pertes après Atziri.

**Dans la 2.7.2** : plus de conseils sur l'écran « Close Temple » à la fin d'un passage. L'aide revient quand le temple est fermé.

**Dans la 2.7.1** : ouvrir la carte du temple pendant le passage n'affiche plus de conseils de placement ni de médaillons. L'aide revient à la console, après la sortie. Les médaillons d'amélioration ont un numéro comme les cartes et disent quelle salle améliorer. Quand un boss est accessible, l'aide les utilise au lieu de les garder, si une salle y gagne nettement.

**Dans la 2.7.0**, module Temple d'Atziri
- Le plan du temple reste affiché en petit, à gauche, pendant le passage : plus besoin d'ouvrir la carte du jeu. Ce sont les salles lues sur la console avant d'entrer, sans ta position. L'app lit le journal du jeu (Client.txt) pour savoir quand tu entres et quand tu sors. À éteindre dans les réglages du module si tu n'en veux pas.
- Médaillons : quand la route vers Atziri est ouverte, l'aide propose aussi les médaillons qui posent une salle utile. Elle dit lesquels garder.
- Quand Atziri est accessible, l'aide signale si l'Architecte peut l'être aussi sans rien retirer aux autres salles. À faire après Atziri ; vaincre les deux peut coûter plus de salles.
- Les étoiles « À piller » ne sont plus affichées en jeu.

**Dans la 2.6.2** : l'overlay du Temple ne montre plus que les cartes à poser, avec leur icône et leur numéro. Les cases déjà posées ou vides ne sont plus entourées. Les cartes qui manquent pour Atziri restent affichées dans l'app.

**Dans la 2.6.1**, module Temple d'Atziri, après un premier essai en jeu
- Objectif Atziri : la route vers Atziri passe d'abord, puis toutes les autres cartes sont posées là où elles rapportent le plus. Avant, l'aide s'arrêtait dès que la route n'avançait plus.
- L'aide dit si Atziri est accessible ce tour. Sinon, elle montre les cases qui manquent et les cartes à espérer, pour la Chambre d'accès royale comme pour sa porte.
- Chaque case à remplir montre l'icône de la carte et le nom écrit en jeu (Guardhouse au lieu de Garrison, en anglais).
- Dans l'app, nouvelle vue « Risque de perte ». C'est une estimation de joueurs : le jeu ne donne aucun chiffre.
- Corrigé : le calcul pouvait s'arrêter quand un sacrifice visait une salle posée le même tour.

**Aussi dans la 2.6.1**, module Valeur du coffre : les trois signets de Sevira et 13 autres fragments d'une case sont reconnus dans les cases libres. Ils affichaient « ? ».

**Dans la 2.6.0** : module **Temple d'Atziri**. Il est éteint au départ : active-le depuis l'accueil.
- En jeu, ouvre la console du temple : l'overlay montre où poser chaque carte, dans quel ordre et pourquoi, selon ton objectif (butin, infuseurs, Atziri, ou un plan que tu dessines). Ctrl + Alt + T le masque.
- Dans l'app : le même calcul avec les bonus avant et après, une fiche par salle (dessin, liens, synergies, bonus, butin), les règles, les médaillons et les passifs d'atlas.

**Dans la 2.5.3**, module Valeur du coffre
- Le Siphonneur vaal (Vaal Siphoner), du temple d'Atziri, est reconnu : il affichait « ? ».

**Dans la 2.5.2**, module Craft
- Un ossement avec un Omen of Necromancy remplace un affixe du côté visé quand ce côté est plein, même s'il reste une place de l'autre : vu en jeu. La 2.5.1 l'évitait. L'étape l'explique maintenant sous l'os.

**Dans la 2.5.1**, module Craft
- Dans une étape à plusieurs cas, chaque orbe dit ce qu'il peut retirer, et l'étape dit où reprendre si l'affixe gardé saute.
- Le calcul essaie aussi de protéger un affixe avec Omen of Sinistral Erasure ou Dextral Erasure, et ne le propose que si c'est moins cher.

**Dans la 2.5.0**, module Craft
- Recherche d'affixes : tape quelques lettres, en français ou en anglais. Un affixe impossible reste visible, avec la raison.
- Les étapes à plusieurs cas sont rangées par affixe manquant, avec une condition claire pour chaque orbe.
- Le maximum de bases est mieux utilisé : certaines recettes coûtent moins cher. En échange, le calcul peut durer plus longtemps, jusqu'à 2 min 30 avec 4 affixes.

**Dans la 2.4.1** : Prix de Ritual reconnaît les objets grisés, quand le tribut manque, et ne rate plus certaines armes fines.

**Dans la 2.4.0**
- Module **Prix de Ritual** : dans la fenêtre des faveurs de Ritual, affiche le prix poe.ninja des objets uniques, des présages et des monnaies. Il est éteint au départ : active-le depuis l'accueil. Ctrl + Alt + R masque ou affiche les prix.
- Craft : recettes du Craft recontrôlées avec le jeu 1.0.1. Les orbes de transmutation et d'augmentation majeurs étaient mal comptés, et le coût de certaines recettes était annoncé trop bas (jusqu'à 60 % sur nos essais).

**Dans la 2.3.0** : français ou anglais dans tous les modules. La langue de l'app et celle des termes du jeu se choisissent séparément, avec le bouton Langue.

**Mettre à jour** : depuis la 2.2.0, l'app annonce la nouvelle version et l'installe après un clic (bouton Modules). Tu as la 2.1.15 ? Télécharge ce zip une dernière fois à la main, dans un nouveau dossier, et recopies-y `notes-suivi.json` s'il existe à côté de l'exe. Les fichiers `maj…` ci-dessous sont pour l'app : inutile de les télécharger.

**Modules** : Builds, Craft, Suivi Campagne, Valeur du coffre, Prix de Ritual et Temple d'Atziri, en français et en anglais. Active seulement ceux que tu veux.

**Limites connues**
- Quelques noms sans traduction officielle trouvée restent en anglais.
- Suivi : reconnaît les phrases du jeu en anglais. Dans une autre langue, le niveau et la plupart des objectifs ne se cochent pas seuls.
- Coffre : essayé en jeu sur l'onglet Monnaie, en 1440 px de haut.
- Prix de Ritual : essayé en jeu en 2560 x 1440, inventaire ouvert. Pas encore vérifié en jeu : inventaire fermé, souris posée sur un objet, autres résolutions, orbes parfaits (chiffre III), objets grisés. En gris, deux présages de même forme ne se distinguent pas toujours. Un objet non reconnu affiche « ? ». Le prix d'un unique est celui de sa version ordinaire : ses valeurs ne sont pas lues. « ≥ » : plusieurs objets ont ce dessin, le prix est celui du moins cher.
- Temple d'Atziri : essayé en jeu en 2560 x 1440 seulement. Le plan affiché pendant le passage n'a pas encore été essayé en jeu. Le conseil est bon pour la main en cours, pas un optimum garanti : les cartes et les pertes sont tirées au hasard. Pas d'objectif pour l'expérience ni pour les membres modifiés.
- Craft : contrôlé par simulation, pas en jeu. Les fréquences des affixes sont des mesures de la communauté. Pas de recette pour les pièges, les talismans et les joyaux.

Projet de fan, non affilié à Grinding Gear Games.
