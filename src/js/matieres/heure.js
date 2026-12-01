// Activité L'heure : lire une horloge à aiguilles, et distinguer le matin de l'après-midi.
//
// L'horloge ne change pas. C'est le ciel animé du fond d'écran (voir ../ciel.js) qui
// montre le moment de la journée : chaque question donne ce moment dans "moment"
// (ex. 15.5 pour 15 h 30), et le ciel avance jusqu'à cette heure.
//
// Minutes : niveau 1 heures pile (3 h), niveau 2 et demie (3 h 30), niveau 3 quarts (3 h 15).
//
// Exercices :
// - "lire"     : lire l'horloge en regardant le ciel ; l'après-midi, 3 h sur l'horloge, c'est 15 h.
// - "periode"  : « Quelle heure est l'après-midi ? » parmi 15 h, 8 h, 10 h, 7 h.
// - "traduire" : « 3 h de l'après-midi » = 15 h, et l'inverse (15 h = 3 h de l'après-midi).
// - "montrer"  : « Montre 15 h » : toucher l'horloge qui montre 3 h, parmi 4.
//
// Niveau 1 : lire, periode.  Niveaux 2 et 3 : lire, traduire, montrer.
//
// Le matin va de 1 h à 11 h. L'après-midi va de 13 h à 18 h : après, c'est le soir,
// on ne l'utilise donc pas. Midi et minuit (12 h, 0 h) sont laissés de côté.

import { entierAleatoire, melanger } from "../aleatoire.js";
import { creerQuestion } from "../moteur/question.js";

export const MINUTES_PAR_NIVEAU = { 1: [0], 2: [0, 30], 3: [0, 15, 30, 45] };

// Une liste peut contenir deux fois le même exercice : il sort alors plus souvent.
export const EXERCICES_PAR_NIVEAU = {
  1: ["lire", "lire", "periode"],
  2: ["lire", "traduire", "montrer"],
  3: ["lire", "traduire", "montrer"],
};

export const MATIN = "matin";
export const APRES_MIDI = "après-midi";

// Heures montrées avec le ciel : le matin où l'enfant est réveillé (7 h à 11 h),
// et l'après-midi (13 h à 18 h).
export const HEURES_MATIN = [7, 8, 9, 10, 11];
export const HEURES_APRES_MIDI = [13, 14, 15, 16, 17, 18];

/** Écrit une heure comme à l'école : "3 h", "3 h 30", "15 h". */
export function ecrireHeure(h, m) {
  return m === 0 ? `${h} h` : `${h} h ${m}`;
}

/** Texte lu à voix haute : "15 heures 30" (la voix lit mieux "heures" que "h"). */
export function direHeure(h, m) {
  const mot = h === 1 ? "heure" : "heures";
  return m === 0 ? `${h} ${mot}` : `${h} ${mot} ${m}`;
}

/** Matin ou après-midi pour une heure de 1 h à 18 h (midi compte comme après-midi). */
export function periodeDe(h24) {
  if (h24 >= 1 && h24 <= 11) return MATIN;
  if (h24 >= 12 && h24 <= 18) return APRES_MIDI;
  throw new Error(`Heure hors du matin et de l'après-midi : ${h24}`);
}

/** L'heure sur le cadran de l'horloge (1 à 12) : 15 h -> 3. */
export function heureCadran(h24) {
  return ((h24 + 11) % 12) + 1;
}

/** "de l'après-midi" ou "du matin". */
function dePeriode(periode) {
  return periode === MATIN ? "du matin" : "de l'après-midi";
}

/** Angles des aiguilles en degrés (0 = midi, sens des aiguilles d'une montre). */
export function anglesAiguilles(h, m) {
  return {
    heures: (h % 12) * 30 + m * 0.5, // 360° / 12 heures = 30° par heure
    minutes: m * 6, // 360° / 60 minutes = 6° par minute
  };
}

/** Dessine une horloge en SVG (image vectorielle : nette sur tous les écrans). */
export function horlogeSVG(h, m) {
  const { heures, minutes } = anglesAiguilles(h, m);
  const chiffres = [];
  for (let n = 1; n <= 12; n++) {
    const angle = (n * 30 * Math.PI) / 180;
    const x = 100 + 72 * Math.sin(angle);
    const y = 100 - 72 * Math.cos(angle) + 7; // +7 : centre le texte verticalement
    chiffres.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="20" font-weight="bold" fill="#2d2a32">${n}</text>`);
  }
  return `<svg class="horloge" viewBox="0 0 200 200" role="img" aria-label="Horloge">
  <circle cx="100" cy="100" r="95" fill="#fff" stroke="#ff7a59" stroke-width="8"/>
  ${chiffres.join("\n  ")}
  <line x1="100" y1="100" x2="100" y2="62" stroke="#2d2a32" stroke-width="9" stroke-linecap="round" transform="rotate(${heures} 100 100)"/>
  <line x1="100" y1="100" x2="100" y2="42" stroke="#3498db" stroke-width="5" stroke-linecap="round" transform="rotate(${minutes} 100 100)"/>
  <circle cx="100" cy="100" r="6" fill="#2d2a32"/>
</svg>`;
}

/** Choisit un élément d'une liste au hasard. */
function piocher(liste, hasard) {
  return liste[entierAleatoire(0, liste.length - 1, hasard)];
}

/** Garde 3 mauvaises réponses : d'abord les erreurs les plus instructives, puis les autres. */
function troisDistracteurs(candidats, bonne, secours, hasard) {
  const ensemble = new Set(candidats);
  for (const s of secours) {
    if (ensemble.size >= 6) break;
    ensemble.add(s);
  }
  ensemble.delete(bonne);
  return melanger([...ensemble].slice(0, 3), hasard);
}

/** Heure suivante ou précédente, en restant de 1 h à 23 h. */
function decaler(h24, d) {
  return ((h24 - 1 + d + 23) % 23) + 1;
}

const voisine = (x) => (x % 12) + 1; // 12 -> 1, 3 -> 4
const precedente = (x) => ((x + 10) % 12) + 1; // 1 -> 12

/** Ajoute à la question le moment de la journée que le ciel doit montrer. */
function avecMoment(question, h24, m) {
  return Object.assign(question, { moment: h24 + m / 60 });
}

// ----- Exercice "lire" : l'horloge et le ciel, réponse sur 24 heures -----

function questionLire(m, minutesPossibles, hasard) {
  const h24 = piocher(hasard() < 0.5 ? HEURES_MATIN : HEURES_APRES_MIDI, hasard);
  const periode = periodeDe(h24);
  const cadran = heureCadran(h24);
  const bonne = ecrireHeure(h24, m);
  // L'erreur à travailler : 3 h au lieu de 15 h (ou 21 h au lieu de 9 h).
  const autreMoitie = periode === MATIN ? h24 + 12 : cadran;
  const candidats = [ecrireHeure(autreMoitie, m), ecrireHeure(decaler(h24, 1), m), ecrireHeure(decaler(h24, -1), m)];
  const secours = [
    ...minutesPossibles.filter((x) => x !== m).map((x) => ecrireHeure(h24, x)),
    ecrireHeure(decaler(h24, 2), m),
    ecrireHeure(decaler(h24, -2), m),
  ];
  const question = creerQuestion({
    consigne: "Quelle heure est-il ? Regarde le ciel !",
    enonce: "",
    cle: `lire-${bonne}`,
    illustration: horlogeSVG(cadran, m),
    aLire: "Quelle heure est-il ? Regarde le ciel !",
    aLireTrouve: `${direHeure(cadran, m)} ${dePeriode(periode)}, c'est ${direHeure(h24, m)}.`,
    bonneReponse: bonne,
    distracteurs: troisDistracteurs(candidats, bonne, secours, hasard),
    hasard,
  });
  return avecMoment(question, h24, m);
}

// ----- Exercice "periode" : quelle heure est le matin, ou l'après-midi ? -----

function questionPeriode(hasard) {
  const periode = hasard() < 0.5 ? MATIN : APRES_MIDI;
  const bonnes = periode === MATIN ? HEURES_MATIN : HEURES_APRES_MIDI;
  const autres = periode === MATIN ? HEURES_APRES_MIDI : HEURES_MATIN;
  const h24 = piocher(bonnes, hasard);
  const bonne = ecrireHeure(h24, 0);
  const consigne = periode === MATIN ? "Quelle heure est le matin ?" : "Quelle heure est l'après-midi ?";
  const question = creerQuestion({
    consigne,
    enonce: "",
    cle: `periode-${bonne}`,
    aLire: consigne,
    bonneReponse: bonne,
    distracteurs: melanger(autres, hasard).slice(0, 3).map((x) => ecrireHeure(x, 0)),
    hasard,
  });
  return avecMoment(question, h24, 0);
}

// ----- Exercice "traduire" : 3 h de l'après-midi = 15 h, et l'inverse -----

function questionTraduire(m, hasard) {
  if (hasard() < 0.6) {
    // Le matin, on va de 1 h à 6 h : « 3 h du matin », c'est la nuit (le ciel le montre).
    const h24 = hasard() < 0.7 ? piocher(HEURES_APRES_MIDI, hasard) : entierAleatoire(1, 6, hasard);
    const periode = periodeDe(h24);
    const cadran = heureCadran(h24);
    const bonne = ecrireHeure(h24, m);
    const autreMoitie = periode === MATIN ? h24 + 12 : cadran;
    const candidats = [ecrireHeure(autreMoitie, m), ecrireHeure(decaler(h24, 1), m), ecrireHeure(decaler(h24, -1), m)];
    const secours = [ecrireHeure(decaler(h24, 2), m), ecrireHeure(decaler(h24, -2), m), ecrireHeure(decaler(autreMoitie, 1), m)];
    const question = creerQuestion({
      consigne: "Comment l'écrit-on ?",
      enonce: `${ecrireHeure(cadran, m)} ${dePeriode(periode)}`,
      cle: `traduire-${bonne}`,
      aLire: `${direHeure(cadran, m)} ${dePeriode(periode)}. Comment l'écrit-on ?`,
      aLireTrouve: `${direHeure(cadran, m)} ${dePeriode(periode)}, c'est ${direHeure(h24, m)}.`,
      bonneReponse: bonne,
      distracteurs: troisDistracteurs(candidats, bonne, secours, hasard),
      hasard,
    });
    return avecMoment(question, h24, m);
  }
  // Sens inverse : 15 h, c'est quelle heure de l'après-midi ?
  const h24 = piocher(HEURES_APRES_MIDI, hasard);
  const cadran = heureCadran(h24);
  const bonne = ecrireHeure(cadran, m);
  // Erreur fréquente : enlever 10 au lieu de 12 (15 h -> 5 h).
  const candidats = [ecrireHeure(cadran + 2, m), ecrireHeure(voisine(cadran), m), ecrireHeure(precedente(cadran), m)];
  const secours = [ecrireHeure(voisine(cadran + 2), m), ecrireHeure(precedente(precedente(cadran)), m)];
  const question = creerQuestion({
    consigne: "C'est quelle heure de l'après-midi ?",
    enonce: ecrireHeure(h24, m),
    cle: `traduire-inverse-${ecrireHeure(h24, m)}`,
    aLire: `${direHeure(h24, m)}, c'est quelle heure de l'après-midi ?`,
    aLireTrouve: `${direHeure(h24, m)}, c'est ${direHeure(cadran, m)} de l'après-midi.`,
    bonneReponse: bonne,
    distracteurs: troisDistracteurs(candidats, bonne, secours, hasard),
    hasard,
  });
  return avecMoment(question, h24, m);
}

// ----- Exercice "montrer" : toucher l'horloge qui montre 15 h -----

// On demande toujours une heure de l'après-midi (13 h à 18 h) : c'est là que
// l'heure écrite (15 h) et l'horloge (3) ne se ressemblent pas.
function questionMontrer(m, minutesPossibles, hasard) {
  const h24 = piocher(HEURES_APRES_MIDI, hasard);
  const cadran = heureCadran(h24);
  const bonne = ecrireHeure(h24, m);

  // Chaque bouton a un nom (jamais affiché) et une horloge dessinée.
  const dessins = { [bonne]: horlogeSVG(cadran, m) };
  const ajouter = (h, min) => {
    const nom = ecrireHeure(h, min);
    dessins[nom] = horlogeSVG(h, min);
    return nom;
  };
  // Pièges : enlever 10 au lieu de 12 (15 h -> 5), et les heures d'à côté.
  const candidats = [ajouter(voisine(voisine(cadran)), m), ajouter(voisine(cadran), m), ajouter(precedente(cadran), m)];
  const secours = minutesPossibles.filter((x) => x !== m).map((x) => ajouter(cadran, x));
  const question = creerQuestion({
    consigne: "Touche la bonne horloge",
    enonce: bonne,
    cle: `montrer-${bonne}`,
    aLire: `Montre ${direHeure(h24, m)}.`,
    aLireTrouve: `${direHeure(h24, m)}, c'est ${direHeure(cadran, m)} de l'après-midi.`,
    dessins,
    bonneReponse: bonne,
    distracteurs: troisDistracteurs(candidats, bonne, secours, hasard),
    hasard,
  });
  return avecMoment(question, h24, m);
}

/**
 * Fabrique une question d'heure. "exercice" force un type d'exercice (utile aux tests) ;
 * sinon il est tiré au hasard parmi ceux du niveau.
 */
export function genererHeure(niveau, hasard = Math.random, exercice = null) {
  const minutesPossibles = MINUTES_PAR_NIVEAU[niveau];
  if (!minutesPossibles) throw new Error(`Niveau inconnu : ${niveau}`);
  const type = exercice ?? piocher(EXERCICES_PAR_NIVEAU[niveau], hasard);
  const m = piocher(minutesPossibles, hasard);
  if (type === "lire") return questionLire(m, minutesPossibles, hasard);
  if (type === "periode") return questionPeriode(hasard);
  if (type === "traduire") return questionTraduire(m, hasard);
  if (type === "montrer") return questionMontrer(m, minutesPossibles, hasard);
  throw new Error(`Exercice inconnu : ${type}`);
}
