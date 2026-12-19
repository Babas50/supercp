# Super CP

Application d'apprentissage pour les enfants de CP : lettres, chiffres, mots,
phrases, additions, soustractions, anglais, memory, puzzle, dictée, heure, formes,
jours et mois. Fun, colorée, avec niveaux de difficulté et récompenses.

Elle fonctionne dans un navigateur et s'**installe** sur Android, iPhone,
iPad, tablettes et PC Windows (technologie PWA), puis marche sans connexion.

Adresse : **https://babas50.github.io/supercp/**

## Structure du projet

```
supercp/
├── .github/workflows/
│   ├── ci.yml                ← vérification automatique sur GitHub
│   ├── deploy.yml            ← publication sur GitHub Pages
│   └── apk.yml               ← fabrication de l'APK Android
├── android/                  ← réglages de l'APK Android (voir LISEZMOI.md)
├── src/                      ← l'application (ce que voit l'enfant)
│   ├── index.html            ← la page
│   ├── styles.css            ← couleurs et mise en page
│   ├── manifest.webmanifest  ← nom, icônes, couleurs pour l'installation
│   ├── sw.js                 ← service worker (fonctionnement hors connexion)
│   ├── icones/               ← icônes de l'appli (icone.svg = modèle des PNG)
│   ├── jeux/pouki/           ← copie du jeu Pouki (récompense « Jeu », voir LISEZMOI.md)
│   └── js/
│       ├── app.js            ← écrans et déroulement du jeu
│       ├── aleatoire.js      ← hasard et anti-répétition
│       ├── voix.js           ← lecture à voix haute
│       ├── son.js            ← sons de réussite et d'erreur
│       ├── installation.js   ← bouton Installer et guide iPhone/iPad
│       ├── ciel.js           ← ciel animé de L'heure (soleil, lune, coq)
│       ├── fonds.js          ← fonds animés des autres activités (lettres, boulier...)
│       ├── jeu-pouki.js      ← cadre intégré du jeu Pouki
│       ├── moteur/
│       │   ├── question.js   ← règles d'une question et anti-triche
│       │   ├── memory.js     ← règles du memory
│       │   ├── puzzle.js     ← règles du puzzle (découpe à encoches, placement, choix des images)
│       │   ├── lecture-mots.js ← règles du jeu « Lis les mots » (mots vus, mécaniques)
│       │   ├── progression.js← étoiles, médailles, niveaux, stickers, sauvegarde
│       │   ├── temps-jeu.js  ← temps de jeu gagné, plafond du jour, séries
│       │   └── reglages-jeu.js ← barème du temps de jeu (minutes par série...)
│       ├── donnees/
│       │   ├── mots.js       ← liste des mots et images (à relire)
│       │   ├── lecture-mots.js ← mots du jeu « Lis les mots », par niveau (à relire)
│       │   ├── phrases.js    ← phrases et images (à relire)
│       │   ├── anglais.js    ← vocabulaire anglais (à relire)
│       │   ├── dessins.js    ← dessins à colorier (une scène par série de stickers)
│       │   └── puzzle.js     ← images du puzzle : animaux, dinosaures et paysages (à relire)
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
│           └── calendrier.js ← jours de la semaine et mois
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
| `npm start`       | sert l'application sur http://localhost:3000 (télécharge `serve` la 1re fois) |

## Règles du jeu (anti-triche)

- Bonne réponse : +1 étoile, son joyeux, animation.
- Mauvaise réponse : -1 étoile (jamais sous zéro), message doux, la réponse
  cliquée est grisée.
- Après une erreur, tous les boutons sont bloqués 1 seconde.
- Après 2 erreurs, la bonne réponse est montrée, sans étoile.
- La bonne réponse change de place à chaque question.
- Jamais deux fois la même question de suite, jamais deux réponses identiques.

## Jeu « Lis les mots »

Tuile « 📚 Lis les mots » sur l'accueil. Trois mécaniques mélangées :
remettre les syllabes dans l'ordre, lire un mot et choisir la bonne image,
écouter un mot et choisir la bonne écriture (dont une avec une petite faute).

- Niveau 1 : mots de 2 syllabes aux sons simples ; niveau 2 : 3 syllabes ;
  niveau 3 : 4 syllabes. Le niveau suivant s'ouvre après 10 mots réussis
  (`MOTS_POUR_DEBLOQUER`).
- Jamais deux fois le même mot : les mots vus sont retenus sur l'appareil.
  Quand tout le niveau est vu, bravo, puis un nouveau tour commence avec les
  mots ratés en premier.
- **Une erreur ne retire jamais d'étoile** dans ce jeu (contrairement aux autres
  exercices). Mêmes stickers, médailles, déblocage et temps de jeu que les autres.
- Les mots sont dans `src/js/donnees/lecture-mots.js` : syllabes séparées par
  un tiret (`lu-ne`), émoji facultatif.

## Jeu « Puzzle »

Tuile « 🧩 Puzzle » sur l'accueil. Une image d'animal dans son paysage
(savane, mer, forêt, montagne, mare, jungle, désert...) est découpée en pièces
à encoches, mélangées dans un bac. L'enfant les glisse au doigt, au stylet ou
à la souris vers leur place. On peut aussi toucher une pièce puis toucher sa
case (ou utiliser le clavier).

- Le nom de l'animal est écrit en grand, syllabes de deux couleurs
  (le li·on), avec un bouton 🔊 Écouter : c'est aussi un exercice de lecture.
- Niveau 1 : 6 pièces, avec le modèle pâle en fond ; niveau 2 : 9 pièces ;
  niveau 3 : 12 pièces. Le niveau suivant s'ouvre après 18 pièces bien placées
  (`PIECES_POUR_DEBLOQUER`).
- Une étoile par pièce bien placée. Une pièce posée au mauvais endroit retourne
  dans le bac, **sans perdre d'étoile** (comme au memory). Puzzle fini : l'image
  entière apparaît, « Bravo ! C'est le lion ! », puis « Puzzle suivant ».
- De temps en temps (une fois sur 5 environ, jamais deux de suite) un
  dinosaure, avec son vrai nom. Jamais une image vue parmi les 5 dernières.
- Les images sont dessinées en SVG dans `src/js/donnees/puzzle.js` (rien à
  télécharger : le puzzle marche sans connexion).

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
  dessin à colorier gagné = 4 min en plus. Un exercice = une question finie ou
  une paire au memory (pas de série parfaite au memory).
  Quitter l'activité recommence la série.
- Départ à 0 minute. Le temps non utilisé est gardé sur l'appareil.
- Pendant le jeu, un **chronomètre** décompte (seulement quand l'appli est à
  l'écran). À zéro, le jeu se ferme et un écran invite à revenir aux exercices.
  Retour, maison ou porte rose du jeu : le jeu se ferme, le temps restant est gardé.
- **Plein écran** pendant le jeu (Android, PC, iPad ; pas sur iPhone) : la barre
  du bas de la tablette est cachée, l'en-tête et le chronomètre restent visibles.
  Le geste « retour » du téléphone ne ferme pas le jeu (au plus, il quitte le
  plein écran, qui revient au premier appui dans le jeu). `src/js/plein-ecran.js`.
- **Réglages parents** (dans l'Espace parents, même multiplication que
  l'effacement) : plafond par jour (10 min par défaut, ou 5, 15, 20, 30,
  sans limite) et « Offrir du temps » (+5, +10, +15 min).
- Barème, taille d'une série, plafond par défaut : `src/js/moteur/reglages-jeu.js`.
- Effacer la progression remet aussi le temps gagné à zéro (le plafond est gardé).
- La progression du jeu Pouki est enregistrée par le jeu lui-même sur l'appareil,
  et elle est partagée avec la version en ligne du jeu (même site github.io).

## Navigation

- En haut à gauche de chaque écran (sauf l'accueil) : la **flèche retour**
  revient à l'écran d'avant, la **maison** 🏠 revient à l'accueil.
  Partie en cours → choix du niveau → accueil ; dessin → album → accueil.
- Le geste ou bouton « retour » du téléphone fait la même chose que la flèche,
  sauf pendant le jeu Pouki (contre les appuis par accident).
- L'en-tête reste collé en haut quand on fait défiler (album, longues pages).

## Installer l'appli

- **Android, PC Windows (Chrome ou Edge)** : bouton « 📲 Installer l'appli »
  sur l'accueil, ou icône d'installation dans la barre d'adresse.
- **iPhone, iPad** : ouvrir l'adresse dans **Safari**, bouton Partager,
  puis « Sur l'écran d'accueil ». Le bouton de l'appli affiche ce guide.

Si le bouton « Installer » apparaît alors que l'appli est déjà installée
(le navigateur ne peut pas toujours le savoir), toucher « C'est fait, ne
plus afficher » sous le guide.

### Appli Android (APK)

Un APK est aussi disponible pour les tablettes Android :
**https://github.com/Babas50/supercp/releases/latest/download/super-cp.apk**.
Il ouvre le site en plein écran et se met à jour tout seul avec lui.
Installation, fabrication et clé de signature : `android/LISEZMOI.md`.

## Voix

L'appli utilise la synthèse vocale de l'appareil et choisit la meilleure voix
installée. Le bouton « 🔊 Écouter » relit plus lentement. Pour une voix
anglaise plus claire sur Android : Paramètres → Accessibilité (ou Système)
→ Synthèse vocale → moteur « Services vocaux Google » → télécharger une voix
anglaise (Royaume-Uni).

## Espace parents

Un écran à part, ouvert par le bouton discret « ⚙️ Espace parents » tout en
bas de l'accueil. On y trouve :

- **🔄 Mettre à jour l'appli** : vérifie tout de suite s'il y a une nouvelle
  version sur GitHub Pages et, si oui, redémarre l'appli (la version installée
  est affichée au-dessus du bouton). Sans connexion, un message le dit.
- **🎮 Temps de jeu** : plafond par jour et temps offert (voir plus haut).
- **🖨️ Impression** : explications.
- **🗑️ Effacer la progression**.

Effacer remet à zéro toute la
progression (étoiles, médailles, stickers, dessins et coloriages, niveaux,
mots déjà vus de « Lis les mots », temps de jeu gagné). Une multiplication est demandée
pour confirmer, afin qu'un enfant ne puisse pas tout effacer par accident.

La même multiplication est demandée pour imprimer un dessin colorié sur
l'appareil (bouton « Imprimer mon coloriage », marqué d'un 🔒, et raccourci
Ctrl+P). Le dessin vierge (« Imprimer pour colorier ») s'imprime librement.
C'est une dissuasion dans l'appli, pas une sécurité : le menu Imprimer du
navigateur reste accessible à qui sait s'en servir.

## Publier une nouvelle version

1. Fusionner la pull request dans `main` : le workflow **Publication**
   vérifie le code puis met l'appli en ligne (2 minutes environ).
2. Les tablettes et téléphones se mettent à jour **tout seuls** : la
   publication ajoute le numéro du commit à `VERSION` dans `src/sw.js`,
   l'appli voit le changement (à l'ouverture, au retour à l'écran après
   5 minutes, ou toutes les heures), télécharge la nouvelle version, puis
   se recharge dès que l'enfant est sur l'accueil (jamais pendant un
   exercice ou le jeu). Il faut une connexion internet à ce moment-là.
   Pour forcer : fermer l'appli et la rouvrir, deux fois si besoin.
   Si un fichier est ajouté, l'ajouter à la liste `FICHIERS` de `src/sw.js`
   (un test le vérifie).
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

Ce qui est enregistré sur l'appareil (localStorage) :

| Clé                     | Contenu                                                        |
| ----------------------- | -------------------------------------------------------------- |
| `supercp-progression`   | étoiles, médailles, réussites par niveau, couleurs des dessins |
| `supercp-lecture-mots`  | mots déjà vus et ratés du jeu « Lis les mots »                 |
| `supercp-temps-jeu`     | temps de jeu gagné, temps joué aujourd'hui, plafond par jour   |
| `supercp-installee`     | « C'est fait, ne plus afficher » du guide d'installation       |
| `pouki.sauvegarde.v1`, `pouki.temps.v1` | progression du jeu Pouki (gérée par le jeu)    |

Ne jamais renommer ces clés ni changer leur format sans garder la lecture
des anciennes sauvegardes : l'enfant perdrait sa progression. Les réussites
d'une activité retirée (ancienne Écriture au stylet) restent dans
`supercp-progression` sans gêner : elles ne sont plus lues.
