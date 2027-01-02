# Ajouter un module à L'Établi

Un module est un dossier dans `resources/app/modules/<id>/`. Le socle le trouve au démarrage : il n'y a **rien à modifier ailleurs** (ni `main.js`, ni `base/app.js`). `<id>` : minuscules, chiffres et tirets.

## module.json
```json
{
  "nom": { "fr": "Valeur du coffre", "en": "Stash value" },
  "resume": { "fr": "Une phrase sur ce qu'il fait.", "en": "One sentence." },
  "version": "1.0.0",
  "page": "index.html",
  "service": "service.js",
  "reseau": ["poe.ninja"],
  "parDefaut": false,
  "menu": [ { "route": "coffre", "fr": "Coffre", "en": "Stash", "ordre": 60 } ]
}
```
- `page` : page affichée dans L'Établi. Tous ses fichiers restent dans le dossier du module, en chemins relatifs.
- `service` (facultatif) : code système qui tourne tant que le module est activé (overlay, lecture de fichiers, raccourcis). Sans lui, rien ne tourne en fond.
- `reseau` (facultatif) : seuls sites joignables, en https. Tout le reste est bloqué.
- `menu` : une seule entrée pour un module à `page` ; son nom s'affiche dans la barre de gauche. S'il te faut plusieurs onglets, fais-les dans ta page, en haut : la barre de gauche est réservée au passage d'un module à l'autre.
- `ordre` : le plus petit `ordre` d'un module fixe sa place dans la barre de gauche. Déjà pris : Builds 10 à 90, craft 40, suivi 50, coffre 60, rituel 70, temple 80 (le 80 de Builds ne compte pas : seul son plus petit ordre sert).
- `resume` : affiché sur la case de l'accueil. Une ou deux phrases, qui disent ce que le module fait.
- `image` (facultatif) : image de la case, dans le dossier du module (environ 992 x 560). Inutile pour labo, craft, suivi et coffre, fournis par le socle dans `base/images`.
- `vue` est réservé au module intégré (labo, affiché « Builds »).

## Les deux langues
L'utilisateur choisit dans la barre la langue de l'application et la langue des termes du jeu. Elles sont indépendantes, et chaque module doit suivre les deux.
- Page et overlay : l'adresse reçoit `?app=fr|en&jeu=fr|en`. La page est rechargée à chaque changement : enregistrer ce qui doit rester.
- Service : `ctx.langues` donne `{ app, jeu }` à l'instant, `ctx.surLangues(fn)` prévient d'un changement (menu près de l'horloge). Un message affiché dans la page s'envoie dans les deux langues, `[fr, en]`, et la page choisit.
- Termes du jeu : noms officiels seulement, tirés de `web/i18n/gamefr.json` par `web/i18n/modules.mjs`. Un terme introuvable reste en anglais, il ne s'invente pas.
- Ces langues ne disent rien de celle du jeu installé : un module qui lit le journal ou l'écran doit dire ce qu'il sait lire.

## Côté page
Pas de Node ni de `require`. Si le module a un service, la page dispose de `window.module_etabli` :
```js
const x = await module_etabli.demander("canal", a, b); // réponse du service
module_etabli.envoyer("canal", a, b);                  // sans réponse
module_etabli.ecouter("canal", x => { });              // messages du service
```
Les fenêtres d'overlay du module utilisent le même pont.

## Côté service
```js
module.exports = async function demarrer(ctx) {
  ctx.repondre("canal", (e, a, b) => valeur);
  ctx.recevoir("canal", (e, a, b) => { });
  ctx.envoyer("canal", valeur);                 // vers toutes les pages du module
  ctx.raccourci("Control+Alt+K", () => { });    // false si déjà pris ; ctx.rendre(touche) ou ctx.rendre()
  const w = ctx.fenetre({ /* options BrowserWindow */ }, "index.html?overlay=1");
  ctx.menu = [ /* entrées près de l'horloge */ ]; ctx.majMenu();
  const t = setInterval(ctx.protege(() => { }), 1000);
  return () => clearInterval(t);                // arrêt : rendre minuteries et écouteurs, enregistrer
};
```
- `ctx.donnees` : dossier où enregistrer. Ne rien écrire dans le dossier du module, il est remplacé aux mises à jour.
- Raccourcis et fenêtres sont rendus automatiquement à l'arrêt.
- Ne pas utiliser `app`, `Tray`, `globalShortcut` ou `ipcMain` directement : c'est le rôle du socle.
- Une erreur arrête le module et s'affiche dans l'écran Modules ; détail dans `journal.txt` (dossier des données).
- Exemple complet : `modules/suivi`.

## Mettre à jour
Remplacer les fichiers du module, **puis** `resources/app/package.json` (version augmentée) en dernier : L'Établi propose alors de redémarrer. Quand l'app se met à jour depuis GitHub, un module ajouté à la main (dossier absent de la version publiée) est recopié ; les fichiers modifiés d'un module fourni sont remplacés, et restent dans `resources/app-ancienne`.
