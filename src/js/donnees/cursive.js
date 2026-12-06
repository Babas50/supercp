// Modèles des lettres en écriture cursive (attachée), pour l'exercice d'écriture.
// À RELIRE par un adulte : forme, sens et ordre des traits doivent correspondre
// à ce qui est appris en classe (cursive scolaire française, lettres avec attaque).
//
// Unités : la ligne d'écriture (ligne de base) est à y = 0, le haut des lettres
// courtes (a, e, i...) à y = -100 (en SVG, y grandit vers le bas). Les lettres
// hautes (l, b, h, k, f) montent à -250, le t et le d à -190 ; les jambages
// (g, j, p, q, y, z, f) descendent à +150.
//
// Chaque lettre :
// - largeur : avancée jusqu'à la lettre suivante ;
// - traits : les traits dans l'ordre où on les fait, chacun dans le sens du
//   geste (commandes SVG absolues M, L, Q, C). Le 1er trait commence à (0, 0)
//   par l'attaque et finit en (largeur, 0) par la sortie, prêt pour la lettre
//   suivante. Les traits suivants (point du i, barre du t...) se font après.
// - sortieHaute : la lettre se termine en haut (b, o, v, w) ; on ne l'attache
//   pas à une suivante dans les mots de l'exercice.

export const LETTRES_CURSIVES = {
  a: {
    largeur: 100,
    traits: [
      "M0 0 C8 -30 18 -90 44 -98 C54 -100 62 -96 66 -88 C58 -100 30 -102 20 -70 C12 -40 22 -4 42 -4 C58 -4 68 -40 72 -98 C70 -62 68 -22 74 -8 C79 2 90 2 100 0",
    ],
  },
  b: {
    largeur: 90,
    sortieHaute: true,
    traits: [
      "M0 0 C22 -36 52 -120 54 -190 C55 -238 32 -252 26 -214 C20 -160 22 -60 26 -12 C40 4 64 -4 70 -40 C74 -70 66 -96 58 -92 C60 -80 72 -76 90 -84",
    ],
  },
  c: {
    largeur: 85,
    traits: [
      "M0 0 C8 -30 18 -90 44 -98 C54 -100 62 -96 66 -88 C58 -100 30 -102 20 -70 C12 -40 24 -4 44 -4 C60 -4 72 -4 85 0",
    ],
  },
  d: {
    largeur: 100,
    traits: [
      "M0 0 C8 -30 18 -90 44 -98 C54 -100 62 -96 66 -88 C58 -100 30 -102 20 -70 C12 -40 22 -4 42 -4 C58 -4 66 -50 70 -110 L74 -190 C72 -120 68 -30 74 -8 C79 2 90 2 100 0",
    ],
  },
  e: {
    largeur: 75,
    traits: [
      "M0 0 C22 -10 52 -38 54 -68 C55 -96 26 -100 20 -70 C14 -38 26 -4 46 -4 C58 -4 66 -2 75 0",
    ],
  },
  f: {
    largeur: 75,
    traits: [
      "M0 0 C22 -36 52 -120 54 -190 C55 -238 32 -252 26 -214 C22 -150 26 -40 26 40 C26 110 26 150 18 150 C4 150 4 110 16 80 C30 46 46 10 75 0",
    ],
  },
  g: {
    largeur: 85,
    traits: [
      "M0 0 C8 -30 18 -90 44 -98 C54 -100 62 -96 66 -88 C58 -100 30 -102 20 -70 C12 -40 22 -4 42 -4 C58 -4 68 -40 72 -98 C70 -40 70 40 64 110 C60 150 30 155 28 125 C26 90 50 30 85 0",
    ],
  },
  h: {
    largeur: 100,
    traits: [
      "M0 0 C22 -36 52 -120 54 -190 C55 -238 32 -252 26 -214 C20 -160 22 -60 24 0 C26 -50 40 -98 62 -98 C82 -98 74 -50 74 -20 C74 -2 86 2 100 0",
    ],
  },
  i: {
    largeur: 65,
    traits: [
      "M0 0 C14 -22 28 -64 34 -100 C31 -62 28 -24 34 -10 C40 2 54 2 65 0",
      "M37 -150",
    ],
  },
  j: {
    largeur: 75,
    traits: [
      "M0 0 C14 -22 28 -64 34 -100 C34 -40 36 40 32 110 C30 150 6 155 4 125 C2 90 34 30 75 0",
      "M37 -150",
    ],
  },
  k: {
    largeur: 100,
    traits: [
      "M0 0 C22 -36 52 -120 54 -190 C55 -238 32 -252 26 -214 C20 -160 22 -60 24 0 C26 -50 44 -100 68 -94 C88 -88 72 -50 34 -52 C52 -46 68 -36 72 -16 C76 0 88 2 100 0",
    ],
  },
  l: {
    largeur: 75,
    traits: [
      "M0 0 C22 -36 52 -120 54 -190 C55 -238 32 -252 26 -214 C20 -160 22 -60 28 -14 C32 2 52 2 75 0",
    ],
  },
  m: {
    largeur: 140,
    traits: [
      "M0 0 C8 -40 14 -76 26 -96 C30 -64 26 -30 26 0 C28 -50 40 -98 56 -98 C72 -98 70 -50 70 0 C72 -50 84 -98 100 -98 C118 -98 114 -50 114 -20 C114 -2 126 2 140 0",
    ],
  },
  n: {
    largeur: 100,
    traits: [
      "M0 0 C8 -40 14 -76 26 -96 C30 -64 26 -30 26 0 C28 -50 40 -98 58 -98 C76 -98 74 -50 74 -20 C74 -2 86 2 100 0",
    ],
  },
  o: {
    largeur: 88,
    sortieHaute: true,
    traits: [
      "M0 0 C8 -30 18 -90 44 -98 C54 -100 62 -96 66 -88 C58 -100 30 -102 20 -70 C12 -40 22 -4 42 -4 C62 -4 72 -40 70 -70 C68 -90 62 -94 60 -92 C66 -86 76 -86 88 -90",
    ],
  },
  p: {
    largeur: 90,
    traits: [
      "M0 0 C10 -30 20 -70 26 -104 L26 150 C26 60 24 -40 30 -70 C40 -102 74 -102 74 -56 C74 -14 46 -2 28 -10 C46 -2 70 2 90 0",
    ],
  },
  q: {
    largeur: 90,
    traits: [
      "M0 0 C8 -30 18 -90 44 -98 C54 -100 62 -96 66 -88 C58 -100 30 -102 20 -70 C12 -40 22 -4 42 -4 C58 -4 68 -40 72 -98 L72 150 C72 100 74 50 78 30 C82 14 84 4 90 0",
    ],
  },
  r: {
    largeur: 85,
    traits: [
      "M0 0 C12 -30 22 -74 28 -108 C34 -96 44 -92 56 -98 C54 -60 50 -24 56 -10 C62 2 74 2 85 0",
    ],
  },
  s: {
    largeur: 80,
    traits: [
      "M0 0 C12 -30 24 -74 30 -108 C50 -76 64 -48 56 -22 C48 0 22 2 14 -12 C30 -4 50 2 80 0",
    ],
  },
  t: {
    largeur: 70,
    traits: [
      "M0 0 C14 -30 32 -120 36 -190 C34 -120 30 -30 36 -12 C42 2 56 2 70 0",
      "M10 -100 L64 -100",
    ],
  },
  u: {
    largeur: 105,
    traits: [
      "M0 0 C14 -22 28 -64 34 -100 C31 -60 26 -6 46 -6 C64 -6 72 -56 76 -100 C73 -62 70 -24 76 -10 C82 2 94 2 105 0",
    ],
  },
  v: {
    largeur: 95,
    sortieHaute: true,
    traits: [
      "M0 0 C14 -22 28 -64 34 -100 C31 -60 26 -6 46 -6 C64 -6 72 -56 72 -96 C72 -86 80 -84 95 -88",
    ],
  },
  w: {
    largeur: 135,
    sortieHaute: true,
    traits: [
      "M0 0 C14 -22 28 -64 34 -100 C31 -60 26 -6 46 -6 C64 -6 72 -56 76 -100 C73 -60 70 -6 88 -6 C106 -6 112 -56 112 -96 C112 -86 120 -84 135 -88",
    ],
  },
  x: {
    largeur: 90,
    traits: [
      "M0 0 C10 -40 20 -80 30 -96 C40 -104 52 -96 54 -60 C56 -24 60 -2 70 -2 C78 -2 84 -2 90 0",
      "M76 -96 L30 -4",
    ],
  },
  y: {
    largeur: 85,
    traits: [
      "M0 0 C14 -22 28 -64 34 -100 C31 -60 26 -6 46 -6 C64 -6 72 -56 76 -100 C74 -40 76 40 70 110 C66 150 40 155 38 125 C36 90 54 30 85 0",
    ],
  },
  z: {
    largeur: 85,
    traits: [
      "M0 0 C10 -30 20 -70 26 -96 C40 -104 60 -100 66 -92 C56 -64 40 -30 26 -4 C44 -14 72 -4 72 30 C72 90 64 150 44 150 C24 150 26 110 44 80 C56 54 70 20 85 0",
    ],
  },
};

// Lettres dans l'ordre où elles sont souvent apprises au CP.
// Niveau 1 : les lettres simples d'un seul geste ; niveau 2 : toutes.
export const LETTRES_NIVEAU_1 = ["i", "u", "t", "l", "e", "c", "o", "a"];
export const LETTRES_NIVEAU_2 = Object.keys(LETTRES_CURSIVES);

// Petits mots du niveau 3 : lettres attachées, sans lettre qui finit en haut
// (b, o, v, w) au milieu du mot, pour que chaque lettre s'enchaîne sur la ligne.
export const MOTS_ECRITURE = [
  "il", "le", "la", "lu", "un", "une", "lune", "lit", "ami", "mi", "tu", "elle", "ici",
  "rue", "pied", "papa", "mur", "nid", "lait", "rat", "sel", "tapis", "lama", "puce",
];
