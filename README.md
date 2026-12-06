# Super CP

Application d'apprentissage pour les enfants de CP : lettres, chiffres, mots,
phrases, additions, soustractions, anglais, memory, dictée, heure, formes,
jours et mois, écriture au stylet. Fun, colorée, avec niveaux de difficulté et récompenses.

Elle fonctionne dans un navigateur et s'**installe** sur Android, iPhone,
iPad, tablettes et PC Windows (technologie PWA), puis marche sans connexion.

Adresse : **https://babas50.github.io/supercp/**

## Structure du projet

```
supercp/
├── .github/workflows/
│   ├── ci.yml                ← vérification automatique sur GitHub
│   └── deploy.yml            ← publication sur GitHub Pages
├── src/                      ← l'application (ce que voit l'enfant)
│   ├── index.html            ← la page
│   ├── styles.css            ← couleurs et mise en page
│   ├── manifest.webmanifest  ← nom, icônes, couleurs pour l'installation
│   ├── sw.js                 ← service worker (fonctionnement hors connexion)
│   ├── icones/               ← icônes de l'appli
│   ├── jeux/pouki/           ← copie du jeu Pouki (récompense « Jeu », voir LISEZMOI.md)
│   └── js/
│       ├── app.js            ← écrans et déroulement du jeu
│       ├── aleatoire.js      ← hasard et anti-répétition
│       ├── voix.js           ← lecture à voix haute
│       ├── son.js            ← sons de réussite et d'erreur
│       ├── installation.js   ← bouton Installer et guide iPhone/iPad
│       ├── ciel.js           ← ciel animé de L'heure (soleil, lune, coq)
│       ├── fonds.js          ← fonds animés des autres activités (lettres, boulier...)
│       ├── ecriture.js       ← écran d'écriture au stylet (tracé, un seul contact)
│       ├── jeu-pouki.js      ← cadre intégré du jeu Pouki
│       ├── moteur/
│       │   ├── question.js   ← règles d'une question et anti-triche
│       │   ├── memory.js     ← règles du memory
│       │   ├── progression.js← étoiles, médailles, niveaux, stickers, sauvegarde
│       │   ├── trace.js      ← vérification d'un tracé (sens, ordre, tolérance)
│       │   ├── reglages-ecriture.js ← réglages de l'écriture (tolérance, paume...)
│       │   ├── temps-jeu.js  ← temps de jeu gagné, plafond du jour, séries
│       │   └── reglages-jeu.js ← barème du temps de jeu (minutes par série...)
│       ├── donnees/
│       │   ├── mots.js       ← liste des mots et images (à relire)
│       │   ├── phrases.js    ← phrases et images (à relire)
│       │   ├── anglais.js    ← vocabulaire anglais (à relire)
│       │   ├── dessins.js    ← dessins à colorier (une scène par série de stickers)
│       │   └── cursive.js    ← modèles des lettres cursives et mots (à relire)
│       └── matieres/
│           ├── calcul.js     ← additions et soustractions
│           ├── lettres.js    ← lettres
│           ├── chiffres.js   ← compter, nombre suivant
│           ├── mots.js       ← lire et écouter des mots
│           ├── phrases.js    ← mot manquant, phrase de l'image, ordre des mots
│           ├── anglais.js    ← couleurs, animaux, nombres (voix anglaise)
│           ├── dictee.js     ← mot ou phrase entendus, bonne orthographe
│           ├── heure.js      ← horloge à aiguilles, matin et après-midi (avec ciel.js)
│           ├── formes.js     ← reconnaître et compter des formes
│           ├── calendrier.js ← jours de la semaine et mois
│           └── ecriture.js   ← lettres et mots à tracer
├── tests/                    ← tests unitaires
├── eslint.config.js          ← règles du linter
├── package.json              ← nom du projet, commandes, dépendances
└── package-lock.json         ← versions exactes des dépendances
```

## Prérequis (Windows 11)

1. Installer **Node.js** version 22 (LTS) depuis https://nodejs.org
2. Installer **Git** depuis https://git-scm.com
3. Vérifier dans un terminal (PowerShell) :
   ```
   node -v
   git --version
   ```

## Commandes

À lancer dans le dossier du projet :

| Commande          | Rôle                                                  |
| ----------------- | ----------------------------------------------------- |
| `npm install`     | télécharge les outils (une seule fois)                |
| `npm run lint`    | vérifie le code avec ESLint                           |
| `npm test`        | lance les tests unitaires                             |
| `npm start`       | ouvre l'application sur http://localhost:3000         |

## Règles du jeu (anti-triche)

- Bonne réponse : +1 étoile, son joyeux, animation.
- Mauvaise réponse : -1 étoile (jamais sous zéro), message doux, la réponse
  cliquée est grisée.
- Après une erreur, tous les boutons sont bloqués 1 seconde.
- Après 2 erreurs, la bonne réponse est montrée, sans étoile.
- La bonne réponse change de place à chaque question.
- Jamais deux fois la même question de suite, jamais deux réponses identiques.

## Progression et récompenses

- 3 niveaux par matière. Le niveau 1 est ouvert ; le niveau suivant s'ouvre
  après 10 bonnes réponses au niveau d'avant.
- **Médailles** : à 100 étoiles, une médaille 🏅 et le compteur d'étoiles
  repart de zéro. En haut de l'écran : médailles, étoiles du palier en cours
  et nombre total de stickers (📒). Une médaille n'est jamais perdue, et les
  étoiles ne redescendent jamais sous le dernier palier.
- **Stickers par séries** : chaque série de 8 stickers correspond à un dessin
  (ferme, plage, forêt, espace, mare, dinosaures, puis on recommence).
  Chaque sticker gagné fait apparaître un morceau du dessin (les autres sont
  en pointillé). Série complète = dessin gagné, puis une nouvelle série
  commence. Un sticker gagné n'est jamais perdu.
- Prix d'un sticker : 5 étoiles dans la 1re série, puis 2 de plus à chaque
  série (7, 9, 11...), 15 au maximum.
- Les dessins gagnés restent dans « Mon album » : on peut les colorier à
  l'écran ou les **imprimer** en A4 (vierges, ou coloriés avec l'accord d'un adulte).
- Réglages faciles à changer dans `src/js/moteur/progression.js` :
  `STICKERS_PAR_SERIE`, `ETOILES_PAR_STICKER`, `ETOILES_EN_PLUS_PAR_SERIE`,
  `ETOILES_PAR_STICKER_MAX`, `ETOILES_PAR_MEDAILLE`.

## Récompense « Jeu » : Pouki le petit dragon

Tuile « 🎮 Jeu » sur l'accueil : le jeu de plate-forme Pouki (copie du dépôt
`Pouki-aventure`, dans `src/jeux/pouki/`) s'ouvre dans un cadre intégré,
avec la flèche retour et la maison habituelles. Il marche sans connexion.

- L'enfant **gagne des minutes de jeu** : série de 15 exercices terminée
  dans une activité = 2 min, série sans erreur = 3 min (au lieu de 2),
  dessin à colorier gagné = 4 min en plus. Un exercice = une question finie,
  une paire au memory (pas de série parfaite au memory) ou une lettre tracée.
  Quitter l'activité recommence la série.
- Départ à 0 minute. Le temps non utilisé est gardé sur l'appareil.
- Pendant le jeu, un **chronomètre** décompte (seulement quand l'appli est à
  l'écran). À zéro, le jeu se ferme et un écran invite à revenir aux exercices.
  Retour, maison ou porte rose du jeu : le jeu se ferme, le temps restant est gardé.
- **Réglages parents** (en bas de l'écran Jeu, même multiplication que
  l'effacement) : plafond par jour (10 min par défaut, ou 5, 15, 20, 30,
  sans limite) et « Offrir du temps » (+5, +10, +15 min).
- Barème, taille d'une série, plafond par défaut : `src/js/moteur/reglages-jeu.js`.
- Effacer la progression remet aussi le temps gagné à zéro (le plafond est gardé).
- La progression du jeu Pouki est enregistrée par le jeu lui-même sur l'appareil,
  et elle est partagée avec la version en ligne du jeu (même site github.io).

## Écriture au stylet

Activité « ✍️ Écriture » : l'enfant trace une lettre ou un mot en cursive sur
un modèle en pointillé, avec un stylet capacitif (stylet « universel » à
pointe ronde) ou le doigt.

- Niveau 1 : i, u, t, l, e, c, o, a. Niveau 2 : toutes les lettres.
  Niveau 3 : petits mots attachés (il, lune, papa...).
- Tracé guidé, pas de reconnaissance d'écriture libre : le trait doit partir
  du point vert, suivre la flèche (bon sens), passer par le modèle et aller
  jusqu'au bout. Les traits se font dans l'ordre (numéros : le point du i
  et la barre du t après le reste).
- Trait raté : message doux, l'enfant recommence ce trait. Aucune étoile
  n'est retirée. Après 3 essais ratés, l'appli montre le geste ; la lettre
  ne rapporte alors pas d'étoile. Lettre ou mot fini = +1 étoile.
- Un seul contact suivi : la paume (contact large) et un second doigt sont
  ignorés ; pas de défilement, de zoom ni de menu pendant le tracé.
- Tous les réglages (tolérance par niveau, détection de la paume, taille
  des lettres) sont dans `src/js/moteur/reglages-ecriture.js`. Si l'enfant
  échoue trop sur des tracés corrects, augmenter `TOLERANCE_PX`.
- Les modèles des lettres sont dans `src/js/donnees/cursive.js` : à relire
  par un adulte (forme, sens et ordre des traits appris en classe).

## Navigation

- En haut à gauche de chaque écran (sauf l'accueil) : la **flèche retour**
  revient à l'écran d'avant, la **maison** 🏠 revient à l'accueil.
  Partie en cours → choix du niveau → accueil ; dessin → album → accueil.
- Le geste ou bouton « retour » du téléphone fait la même chose que la flèche.
- L'en-tête reste collé en haut quand on fait défiler (album, longues pages).

## Installer l'appli

- **Android, PC Windows (Chrome ou Edge)** : bouton « 📲 Installer l'appli »
  sur l'accueil, ou icône d'installation dans la barre d'adresse.
- **iPhone, iPad** : ouvrir l'adresse dans **Safari**, bouton Partager,
  puis « Sur l'écran d'accueil ». Le bouton de l'appli affiche ce guide.

Si le bouton « Installer » apparaît alors que l'appli est déjà installée
(le navigateur ne peut pas toujours le savoir), toucher « C'est fait, ne
plus afficher » sous le guide.

## Voix

L'appli utilise la synthèse vocale de l'appareil et choisit la meilleure voix
installée. Le bouton « 🔊 Écouter » relit plus lentement. Pour une voix
anglaise plus claire sur Android : Paramètres → Accessibilité (ou Système)
→ Synthèse vocale → moteur « Services vocaux Google » → télécharger une voix
anglaise (Royaume-Uni).

## Espace parents

En bas de « Mon album » : « ⚙️ Espace parents » permet d'effacer toute la
progression (étoiles, stickers, niveaux). Une multiplication est demandée
pour confirmer, afin qu'un enfant ne puisse pas tout effacer par accident.

La même multiplication est demandée pour imprimer un dessin colorié sur
l'appareil (bouton « Imprimer mon coloriage », marqué d'un 🔒, et raccourci
Ctrl+P). Le dessin vierge (« Imprimer pour colorier ») s'imprime librement.
C'est une dissuasion dans l'appli, pas une sécurité : le menu Imprimer du
navigateur reste accessible à qui sait s'en servir.

## Publier une nouvelle version

1. Fusionner la pull request dans `main` : le workflow **Publication**
   vérifie le code puis met l'appli en ligne (2 minutes environ).
2. **Important** : dans `src/sw.js`, augmenter le numéro `VERSION`
   (`supercp-v1` → `supercp-v2`) quand des fichiers de l'appli changent,
   sinon les appareils garderont l'ancienne version.
3. Si la publication échoue quand même (croix rouge dans **Actions** >
   **Publication**) : bouton **Run workflow** sur la branche `main`.
   Éviter « Re-run failed jobs », qui peut créer un paquet en double.

## Vérification automatique (CI)

À chaque `push` et à chaque pull request, GitHub Actions installe les
dépendances, lance le linter puis les tests. Le résultat apparaît dans
l'onglet **Actions** du dépôt (coche verte = tout va bien, croix rouge =
quelque chose à corriger).

## Données

La progression de l'enfant reste **uniquement sur l'appareil**. Aucune donnée
personnelle n'est envoyée, aucun compte n'est nécessaire.
