# Copie du jeu Pouki le petit dragon arc-en-ciel

Source : dépôt GitHub `Babas50/Pouki-aventure`, commit
`7f19ddf995176aa067b15569fff1e2ea9901841b` (6 décembre 2026).

Copie intégrale (sauf `sw.js`), avec **trois modifications** :

- `index.html` : la dernière balise `<script>` (enregistrement du service
  worker de Pouki) est retirée. Le service worker de Super CP (`src/sw.js`)
  met déjà tous les fichiers du jeu en cache pour le hors connexion.
- `index.html`, règle `@media (orientation: portrait)` : la taille des
  boutons tactiles (`--b`) dépend de la largeur de l'écran au lieu de 64 px
  fixes, pour que gauche, droite, dash et saut ne se chevauchent pas sur un
  téléphone étroit (à reporter aussi dans le dépôt Pouki).
- `index.html`, boutons tactiles un peu plus gros et plus espacés (demande
  de Sébastien, décembre 2026) : dans `:root`, `--b: clamp(52px, 15vmin, 70px)`
  et `--gap: 18px` (au lieu de 46/13vmin/60 et 12) ; en portrait, maximum
  82 px (au lieu de 72) et `--gap: clamp(12px, 3.5vw, 18px)`, pour qu'un
  téléphone étroit garde des boutons aussi gros qu'avant.

Super CP ouvre le jeu dans un cadre intégré (iframe) avec
`index.html?temps=0&parent=0` : le jeu ne limite pas lui-même la durée
(c'est Super CP qui décompte le temps gagné) et son cadenas parent est caché.

## Mettre à jour le jeu

1. Copier `index.html`, `manifest.webmanifest`, `js/` et `icons/` du dépôt
   Pouki dans ce dossier (pas `sw.js`).
2. Retirer à nouveau la dernière balise `<script>` de `index.html` et
   refaire les modifications de `--b` et `--gap` (si le dépôt Pouki ne les a pas déjà).
3. Si un fichier est ajouté au jeu, l'ajouter à la liste `FICHIERS` de
   `src/sw.js`, puis augmenter `VERSION` dans `src/sw.js`.
4. Noter ci-dessus le nouveau commit source.
