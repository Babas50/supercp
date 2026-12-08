// Règles du puzzle : une image découpée en pièces à encoches, que l'enfant
// glisse vers la bonne case. Comme les autres moteurs, ce fichier ne touche
// pas à l'écran : il est testable sans navigateur.
//
// L'image fait LARGEUR x HAUTEUR (format 4:3). Toutes les positions (pièces,
// encoches, point où l'enfant lâche une pièce) sont dans ces unités.

import { melanger } from "../aleatoire.js";

export const LARGEUR = 1200;
export const HAUTEUR = 900;

// Découpage selon le niveau : 6, 9 puis 12 pièces.
export const GRILLES = {
  1: { colonnes: 3, lignes: 2 },
  2: { colonnes: 3, lignes: 3 },
  3: { colonnes: 4, lignes: 3 },
};

// Pièces bien placées à un niveau pour ouvrir le niveau suivant
// (3 puzzles de 6 pièces au niveau 1, 2 puzzles de 9 pièces au niveau 2).
export const PIECES_POUR_DEBLOQUER = 18;

// Une chance sur CHANCE_DINO d'avoir un dinosaure (jamais deux de suite).
export const CHANCE_DINO = 5;
// Nombre de puzzles récents qu'on évite de reproposer.
export const SCENES_RECENTES = 5;

// Taille d'une encoche, par rapport au plus petit côté d'une pièce.
const TAILLE_ENCOCHE = 0.24;

/**
 * Crée un puzzle. Chaque bord intérieur reçoit une encoche, tournée d'un côté
 * ou de l'autre au hasard (les pièces ont donc des formes variées).
 * - horizontaux[l][c] : bord sous la pièce (l, c) ; +1 = la bosse descend.
 * - verticaux[l][c]   : bord à droite de la pièce (l, c) ; +1 = la bosse va à droite.
 */
export function creerPuzzle(niveau, hasard = Math.random) {
  const grille = GRILLES[niveau];
  if (!grille) throw new Error(`Niveau inconnu : ${niveau}`);
  const { colonnes, lignes } = grille;
  const signe = () => (hasard() < 0.5 ? -1 : 1);
  const horizontaux = Array.from({ length: lignes - 1 }, () => Array.from({ length: colonnes }, signe));
  const verticaux = Array.from({ length: lignes }, () => Array.from({ length: colonnes - 1 }, signe));
  const nombre = colonnes * lignes;
  return {
    niveau,
    colonnes,
    lignes,
    horizontaux,
    verticaux,
    posees: Array(nombre).fill(false),
    // Les pièces du bac, mélangées (numéro de pièce = numéro de sa case).
    bac: melanger([...Array(nombre).keys()], hasard),
  };
}

/** Largeur et hauteur d'une case. */
export function tailleCase(puzzle) {
  return { l: LARGEUR / puzzle.colonnes, h: HAUTEUR / puzzle.lignes };
}

/** Place réservée autour d'une case pour que ses bosses ne soient pas coupées. */
export function marge(puzzle) {
  const { l, h } = tailleCase(puzzle);
  return Math.min(l, h) * TAILLE_ENCOCHE * 1.1;
}

/** Rectangle qui contient la pièce n° k, bosses comprises (unités de l'image). */
export function cadrePiece(puzzle, k) {
  const { l, h } = tailleCase(puzzle);
  const m = marge(puzzle);
  const c = k % puzzle.colonnes;
  const ligne = Math.floor(k / puzzle.colonnes);
  return { x: c * l - m, y: ligne * h - m, l: l + 2 * m, h: h + 2 * m };
}

// Forme d'une bosse, dessinée pour un bord horizontal de centre (0, 0) :
// x le long du bord, y vers l'extérieur, en unités "taille d'encoche".
const BOSSE = [
  [-0.3, 0],
  [[-0.22, 0.18], [-0.58, 0.36], [-0.46, 0.66]],
  [[-0.34, 1.02], [0.34, 1.02], [0.46, 0.66]],
  [[0.58, 0.36], [0.22, 0.18], [0.3, 0]],
];

const arrondi = (n) => Math.round(n * 10) / 10;

/**
 * Un bord de A à B. "dehors" est la direction vers l'extérieur de la pièce,
 * "sens" vaut 0 (bord droit), +1 (bosse vers l'extérieur) ou -1 (creux).
 */
function bord(a, b, dehors, sens, taille) {
  if (sens === 0) return `L${arrondi(b[0])} ${arrondi(b[1])}`;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const milieu = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const point = ([x, y]) => {
    const px = milieu[0] + d[0] * x * taille + dehors[0] * sens * y * taille;
    const py = milieu[1] + d[1] * x * taille + dehors[1] * sens * y * taille;
    return `${arrondi(px)} ${arrondi(py)}`;
  };
  const [depart, ...courbes] = BOSSE;
  return (
    `L${point(depart)}` +
    courbes.map((pts) => `C${pts.map(point).join(" ")}`).join("") +
    `L${arrondi(b[0])} ${arrondi(b[1])}`
  );
}

/** Contour de la pièce n° k (attribut "d" d'un chemin SVG, unités de l'image). */
export function cheminPiece(puzzle, k) {
  const { l, h } = tailleCase(puzzle);
  const taille = Math.min(l, h) * TAILLE_ENCOCHE;
  const c = k % puzzle.colonnes;
  const li = Math.floor(k / puzzle.colonnes);
  const x0 = c * l;
  const y0 = li * h;
  const x1 = x0 + l;
  const y1 = y0 + h;
  // Sens de chaque bord, vu de cette pièce (0 = bord de l'image, droit).
  const haut = li > 0 ? -puzzle.horizontaux[li - 1][c] : 0;
  const bas = li < puzzle.lignes - 1 ? puzzle.horizontaux[li][c] : 0;
  const gauche = c > 0 ? -puzzle.verticaux[li][c - 1] : 0;
  const droite = c < puzzle.colonnes - 1 ? puzzle.verticaux[li][c] : 0;
  return (
    `M${arrondi(x0)} ${arrondi(y0)}` +
    bord([x0, y0], [x1, y0], [0, -1], haut, taille) +
    bord([x1, y0], [x1, y1], [1, 0], droite, taille) +
    bord([x1, y1], [x0, y1], [0, 1], bas, taille) +
    bord([x0, y1], [x0, y0], [-1, 0], gauche, taille) +
    "Z"
  );
}

/** Numéro de la case sous le point (x, y) de l'image, ou null en dehors. */
export function caseSousPoint(puzzle, x, y) {
  if (!(x >= 0 && x < LARGEUR && y >= 0 && y < HAUTEUR)) return null;
  const { l, h } = tailleCase(puzzle);
  return Math.floor(y / h) * puzzle.colonnes + Math.floor(x / l);
}

export function puzzleFini(puzzle) {
  return puzzle.posees.every(Boolean);
}

/**
 * L'enfant lâche la pièce "piece" sur la case "caseVisee" (null = hors de l'image).
 * Renvoie { type, etoiles } :
 * - "ignore"   : pièce inconnue ou déjà posée, puzzle fini
 * - "dehors"   : lâchée hors de l'image ; elle retourne dans le bac, sans reproche
 * - "occupee"  : case déjà remplie ; elle retourne dans le bac, sans reproche
 * - "mauvaise" : case vide mais pas la bonne ; elle retourne dans le bac
 * - "bonne"    : bien placée, +1 étoile
 * - "fini"     : dernière pièce bien placée, +1 étoile
 *
 * Choix : comme au memory, se tromper ne coûte pas d'étoile (essayer fait
 * partie du jeu). Une étoile par pièce bien placée.
 */
export function deposerPiece(puzzle, piece, caseVisee) {
  const ignore = { type: "ignore", etoiles: 0 };
  if (puzzle.posees[piece] !== false || puzzleFini(puzzle)) return ignore;
  if (caseVisee === null || puzzle.posees[caseVisee] === undefined) return { type: "dehors", etoiles: 0 };
  if (caseVisee !== piece) {
    return { type: puzzle.posees[caseVisee] ? "occupee" : "mauvaise", etoiles: 0 };
  }
  puzzle.posees[piece] = true;
  puzzle.bac = puzzle.bac.filter((p) => p !== piece);
  return { type: puzzleFini(puzzle) ? "fini" : "bonne", etoiles: 1 };
}

/**
 * Choisit la prochaine image. "recentes" = identifiants des dernières images
 * (la plus récente à la fin). De temps en temps un dinosaure, jamais deux de
 * suite ; jamais une image vue parmi les SCENES_RECENTES dernières.
 */
export function tirerScene(scenes, recentes = [], hasard = Math.random) {
  const evitees = new Set(recentes.slice(-SCENES_RECENTES));
  const derniere = scenes.find((s) => s.id === recentes.at(-1));
  const veutDino = !derniere?.dino && hasard() < 1 / CHANCE_DINO;
  const dispo = (filtre) => scenes.filter((s) => filtre(s) && !evitees.has(s.id));
  let choix = dispo((s) => Boolean(s.dino) === veutDino);
  if (choix.length === 0) choix = dispo((s) => !s.dino);
  if (choix.length === 0) choix = scenes.filter((s) => s.id !== recentes.at(-1));
  if (choix.length === 0) choix = scenes;
  return choix[Math.floor(hasard() * choix.length)];
}
