# L'Établi

Application de bureau (Windows) pour comprendre et optimiser un build **Path of Exile 2** : un laboratoire qui utilise le vrai moteur de Path of Building, un guide interactif, un assistant de craft, un suivi de campagne et la valeur du coffre.

Projet de fan, non affilié à Grinding Gear Games et non approuvé par eux. Aucune action automatisée en jeu, aucune lecture de la mémoire du jeu.

## Télécharger (Windows 10 ou 11, 64 bits)
1. Prends le fichier `Etabli-PoE2-…-windows.zip` dans la [dernière version](https://github.com/Emerick-P/atelierpoe/releases/latest).
2. Clic droit, « Extraire tout », dans un dossier à toi (pas « Program Files »).
3. Lance `Etabli PoE2.exe`. L'app n'est pas signée : Windows peut afficher un avertissement.

Le fichier `LISEZMOI.txt` du dossier explique les modules, la mise à jour et quoi envoyer en cas de panne.

## Lancer depuis les sources
Sous Linux (Debian ou Ubuntu), avec Node.js :

```bash
bash installer.sh
```

Les commandes et les tests sont dans `CLAUDE.md`, l'état du projet dans `ETAT.md`.

## Origine et licences
- **Module Craft** (`bureau/modules/craft`, `craft`) : GNU AGPL v3, d'après [POE2HTC](https://github.com/Dboire9/POE2_HTC). Détails dans `bureau/modules/craft/MOTEUR.txt`.
- **Moteur de calcul** (`engine`) : [Path of Building Community pour PoE2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2), licence MIT. Composants tiers dans `bureau/LICENCES.txt`.
- **Textes, icônes, images et données du jeu** : propriété de Grinding Gear Games.
