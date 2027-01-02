# L'Établi : dépôt des sources

Lis `ETAT.md` avant toute tâche : versions, vérifié / non vérifié, limites, sujets ouverts. Règles de travail : instructions du projet.

## Dossiers
| Dossier | Contenu |
|---|---|
| `bureau/socle/` | socle Electron : `main.js`, `preload.js`, `package.json` (version de l'app), `MODULES.md` (contrat des modules, à lire avant de toucher à un module) |
| `bureau/modules/{craft,coffre,suivi,rituel,temple}/` | modules autonomes : ces fichiers sont livrés tels quels |
| `bureau/modules/labo/module.json` | fiche du module Builds ; son code est dans `web/src` |
| `bureau/images/` | images de l'accueil et de la barre |
| `web/src/` | base (`base.tsx`), module Builds (`vue-builds.tsx`, `lab.tsx`, `carte.tsx`, `items.ts`, guide, bac à sable, formules, lexique), styles, textes |
| `web/i18n/` | catalogues fr/en, textes officiels du jeu (`gamefr.json`, `zonesfr.json`) et `modules.mjs`, qui en tire les noms français de Craft, Suivi et Coffre |
| `engine/` | moteur Path of Building : `api.lua` (API JSON), `families.lua`, `collect.py` + `transpile.py` (PoB vers Lua 5.2), `build.sh` (WebAssembly), `build/` (résultat, versionné) |
| `craft/` | `worker.ts` et `construire.sh` : reconstruisent `moteur.js` du module Craft |
| `rituel/` | `construire.py` : fabrique les dessins et la liste d'objets du module Prix de Ritual |
| `temple/` | `temple-solver/` (copie non modifiée de Temple Solver, MPL-2.0), `moteur.mjs` (notre couche) et `construire.sh` : fabriquent `moteur.js`, `modeles.bin` et les dessins du module Temple |
| `builds/` | les 7 builds préfaits et leurs générateurs |
| `tests/` | `navigateur/` et `electron/` (puppeteer), `parite/`, `builds-essai/`, contrôle des formules |

`dist/` et `bureau/app/` sont produits par la construction : ne jamais les modifier à la main.

## Commandes
```bash
bash installer.sh             # première fois : dépendances, liens, construction
bash installer.sh --moteur    # en plus : PoB d'origine et LuaJIT, pour la parité
cd web && npx tsc -p . && node build.mjs     # -> dist/ (navigateur) et bureau/app/ (= resources/app)
bash craft/construire.sh [--verifier]        # moteur du module Craft
bash temple/construire.sh [--verifier]       # moteur et dessins du module Temple
bash bureau/empaqueter.sh ~/paquet           # version Windows à télécharger (zip), après la construction 
```
Les tests utilisent des chemins fixes, que `installer.sh` relie : `/home/claude/{poelab,e2e,eltest,ref}`.
```bash
cd /home/claude/e2e
node hit.js                    # chaque bouton est cliquable à la souris, 4 largeurs ; seule une ligne « largeur route [..] » est un défaut
node lang.js fr/en 5           # app/jeu, n° du build ; attendu : anomalies 0
node c2.js 0,dual,vlich        # carte des calculs complète ; attendu : cartes à revoir 0
node t13.js 3 0,5              # gains d'objets prédits = obtenus, jamais plus de 3/3
node craft-choix.js            # module Craft, recherche d'un affixe ; attendu : anomalies 0
node craft-langues.js fr/en    # module Craft, une combinaison de langues : 2 min ; attendu : anomalies 0
node craft-etapes.js            # module Craft, étapes à plusieurs cas : 1 min 40 ; attendu : anomalies 0
bash "$(git rev-parse --show-toplevel)"/tests/craft/rejouer.sh hasard:30:4 3   # module Craft : joue les recettes sur de vrais objets simulés ; attendu : recettes à revoir 0
node ../poelab/tests/coffre.js  # cases libres du Coffre, quelques secondes ; attendu : tout passe
node suivi-textes.js           # chaque texte du Suivi existe dans les deux langues ; attendu : anomalies 0
node ../poelab/tests/rituel.js  # reconnaissance du module Prix de Ritual, 4 min (RITUEL_PASSE=couleur ou gris : la moitié) ; attendu : tout passe
node ../poelab/tests/temple/moteur.js  # module Temple : calcul, lecture d'une fausse console, tour suivi carte après carte, quelques secondes ; attendu : tout passe
node s1.js ; node c5.js ; node t12.js fr
cd /home/claude/eltest
xvfb-run -a -s "-screen 0 1700x1100x24" node n1.js   # app Electron : navigation, modules ; t1 (suivi), t2 (mémoire), t3
xvfb-run -a -s "-screen 0 1700x1100x24" node langues.js   # les deux langues dans tous les modules et l'overlay
xvfb-run -a -s "-screen 0 2600x1500x24" node temple.js   # module Temple : page, overlay, wiki, plan, 4 langues, 1 min ; attendu : tout passe
R=/home/claude/poelab/engine/tmp/run.sh              # parité du moteur, demande --moteur
bash $R lj /tmp/par_lj.lua ; bash $R 52 /tmp/par_52.lua ; python3 /tmp/cmp.py          # attendu : 0 écart
bash $R lj /home/claude/poelab/tests/extract.lua ; bash /home/claude/poelab/tests/check.sh   # attendu : 2 écarts connus (titan)
```
Un seul test Electron à la fois sur une machine : ils partagent des ports et des dossiers de /tmp.

## Publier une version Windows
Pousser sur `main` une version augmentée dans `bureau/socle/package.json` : `.github/workflows/publier.yml` construit le zip, le lance sous Windows (`tests/electron/neuf.js`), le fait se mettre à jour vers une fausse version (`tests/electron/maj.js`), puis crée la Release `vX.Y.Z`. La Release contient aussi `maj.json` et `maj-X.Y.Z.bin.gz` (`bureau/paquet-maj.mjs`) : les apps installées les lisent et proposent la version. Sur une pull request, la même tâche construit et essaie sans publier. Une version déjà publiée n'est jamais remplacée. Mettre à jour avant : `bureau/NOTES-VERSION.md` (texte de la Release, limites connues) et `bureau/LISEZMOI.txt`. Donc : n'augmenter la version que lorsque le travail est prêt pour les autres.

## Changer de version de Path of Building
Cloner la nouvelle version dans `/home/claude/ref/pob`, lancer `python3 collect.py` depuis `engine/`, reconstruire, refaire toute la parité, puis revoir `families.lua`, `gamefr.json` (`web/i18n/gamedata.py`) et les builds préfaits.
