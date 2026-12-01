// Activité L'heure : lire une horloge à aiguilles, et distinguer le matin de l'après-midi.
//
// Minutes : niveau 1 heures pile (3 h), niveau 2 et demie (3 h 30), niveau 3 quarts (3 h 15).
//
// Exercices :
// - "lire"      : lire l'horloge, sans matin ni après-midi (3 h).
// - "periode"   : « Quelle heure est l'après-midi ? » parmi 15 h, 8 h, 10 h, 7 h.
// - "lire24"    : l'horloge porte un repère matin ou après-midi ; 3 h l'après-midi, c'est 15 h.
// - "traduire"  : « 3 h de l'après-midi » = 15 h, et l'inverse (15 h = 3 h de l'après-midi).
// - "montrer"   : « Montre 15 h » : toucher la bonne horloge parmi 4 (heures de l'après-midi).
//
// Niveau 1 : lire, periode, lire24.  Niveaux 2 et 3 : lire, lire24, traduire, montrer.
//
// Le matin va de 1 h à 11 h. L'après-midi va de 13 h à 18 h : après, c'est le soir,
// on ne l'utilise donc pas. Midi et minuit (12 h, 0 h) sont laissés de côté.

import { entierAleatoire, melanger } from "../aleatoire.js";
import { creerQuestion } from "../moteur/question.js";

export const MINUTES_PAR_NIVEAU = { 1: [0], 2: [0, 30], 3: [0, 15, 30, 45] };

export const EXERCICES_PAR_NIVEAU = {
  1: ["lire", "periode", "lire24"],
  2: ["lire", "lire24", "traduire", "montrer"],
  3: ["lire", "lire24", "traduire", "montrer"],
};

export const MATIN = "matin";
export const APRES_MIDI = "après-midi";

// Heures affichées avec un repère soleil : le matin où l'enfant est réveillé
// (6 h à 11 h), et l'après-midi (13 h à 18 h).
const HEURES_MATIN_ECRAN = [6, 7, 8, 9, 10, 11];
const HEURES_APRES_MIDI = [13, 14, 15, 16, 17, 18];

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

/**
 * Repère sous l'horloge : un soleil qui se lève sur un ciel rose pour le matin,
 * un soleil haut dans un ciel bleu pour l'après-midi, avec le mot écrit.
 */
function repereSVG(periode) {
  const rayons = (cx, cy, r1, r2, angles) =>
    angles
      .map((a) => {
        const t = (a * Math.PI) / 180;
        const x1 = cx + r1 * Math.cos(t);
        const y1 = cy - r1 * Math.sin(t);
        const x2 = cx + r2 * Math.cos(t);
        const y2 = cy - r2 * Math.sin(t);
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#f39c12" stroke-width="3" stroke-linecap="round"/>`;
      })
      .join("");
  if (periode === MATIN) {
    // Soleil à moitié caché derrière l'horizon : il se lève.
    return `<g class="repere-matin">
    <rect x="10" y="206" width="180" height="40" rx="20" fill="#ffe0e9"/>
    <path d="M 26 236 A 14 14 0 0 1 54 236 Z" fill="#f39c12"/>
    ${rayons(40, 236, 18, 25, [20, 55, 90, 125, 160])}
    <line x1="18" y1="236" x2="62" y2="236" stroke="#27ae60" stroke-width="4" stroke-linecap="round"/>
    <text x="122" y="234" text-anchor="middle" font-size="22" font-weight="bold" fill="#c0392b">matin</text>
  </g>`;
  }
  // Soleil entier, bien haut dans le ciel bleu.
  return `<g class="repere-apres-midi">
    <rect x="10" y="206" width="180" height="40" rx="20" fill="#d6eefc"/>
    <circle cx="36" cy="226" r="10" fill="#f1c40f"/>
    ${rayons(36, 226, 13, 18, [0, 45, 90, 135, 180, 225, 270, 315])}
    <text x="120" y="234" text-anchor="middle" font-size="22" font-weight="bold" fill="#1f6fa8">après-midi</text>
  </g>`;
}

/**
 * Dessine une horloge en SVG (image vectorielle : nette sur tous les écrans).
 * Avec "periode" (MATIN ou APRES_MIDI), un repère est ajouté sous l'horloge.
 */
export function horlogeSVG(h, m, periode = null) {
  const { heures, minutes } = anglesAiguilles(h, m);
  const chiffres = [];
  for (let n = 1; n <= 12; n++) {
    const angle = (n * 30 * Math.PI) / 180;
    const x = 100 + 72 * Math.sin(angle);
    const y = 100 - 72 * Math.cos(angle) + 7; // +7 : centre le texte verticalement
    chiffres.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="20" font-weight="bold" fill="#2d2a32">${n}</text>`);
  }
  const hauteur = periode ? 250 : 200;
  const nom = periode ? `Horloge, ${periode}` : "Horloge";
  return `<svg class="horloge" viewBox="0 0 200 ${hauteur}" role="img" aria-label="${nom}">
  <circle cx="100" cy="100" r="95" fill="#fff" stroke="#ff7a59" stroke-width="8"/>
  ${chiffres.join("\n  ")}
  <line x1="100" y1="100" x2="100" y2="62" stroke="#2d2a32" stroke-width="9" stroke-linecap="round" transform="rotate(${heures} 100 100)"/>
  <line x1="100" y1="100" x2="100" y2="42" stroke="#3498db" stroke-width="5" stroke-linecap="round" transform="rotate(${minutes} 100 100)"/>
  <circle cx="100" cy="100" r="6" fill="#2d2a32"/>
  ${periode ? repereSVG(periode) : ""}
</svg>`;
}

/** Choisit un élément d'une liste au hasard. */
function piocher(liste, hasard) {
  return liste[entierAleatoire(0, liste.length - 1, hasard)];
}

/** Complète une liste de candidats et garde 3 mauvaises réponses différentes de la bonne. */
function troisDistracteurs(candidats, bonne, secours, hasard) {
  const ensemble = new Set(candidats);
  for (const s of secours) {
    if (ensemble.size >= 6) break;
    ensemble.add(s);
  }
  ensemble.delete(bonne);
  // Les 3 premiers candidats sont les erreurs les plus instructives : on les garde en priorité.
  const tries = [...ensemble];
  return melanger(tries.slice(0, 3), hasard);
}

// ----- Exercice "lire" : l'horloge seule, de 1 h à 12 h -----

function questionLire(m, minutesPossibles, hasard) {
  const h = entierAleatoire(1, 12, hasard);
  const bonne = ecrireHeure(h, m);

  // Mauvaises réponses : l'heure d'à côté, et (si possible) d'autres minutes.
  const candidats = new Set();
  const voisine = (x) => ((x + 11) % 12) + 1; // 12 -> 1, 1 -> 2...
  const precedente = (x) => ((x + 10) % 12) + 1; // 1 -> 12
  for (const autreH of [voisine(h), precedente(h)]) candidats.add(ecrireHeure(autreH, m));
  for (const autreM of minutesPossibles) if (autreM !== m) candidats.add(ecrireHeure(h, autreM));
  // Compléter avec des heures au hasard si besoin.
  while (candidats.size < 6) {
    candidats.add(ecrireHeure(entierAleatoire(1, 12, hasard), m));
  }
  candidats.delete(bonne);

  return creerQuestion({
    consigne: "Quelle heure est-il ?",
    enonce: "",
    cle: `lire-${bonne}`,
    illustration: horlogeSVG(h, m),
    aLire: "Quelle heure est-il ?",
    bonneReponse: bonne,
    distracteurs: melanger([...candidats], hasard).slice(0, 3),
    hasard,
  });
}

// ----- Exercice "periode" : quelle heure est le matin, ou l'après-midi ? -----

function questionPeriode(hasard) {
  const periode = hasard() < 0.5 ? MATIN : APRES_MIDI;
  const bonnes = periode === MATIN ? HEURES_MATIN_ECRAN : HEURES_APRES_MIDI;
  const autres = periode === MATIN ? HEURES_APRES_MIDI : HEURES_MATIN_ECRAN;
  const h24 = piocher(bonnes, hasard);
  const bonne = ecrireHeure(h24, 0);
  const consigne = periode === MATIN ? "Quelle heure est le matin ?" : "Quelle heure est l'après-midi ?";
  return creerQuestion({
    consigne,
    enonce: periode === MATIN ? "🌅" : "☀️",
    cle: `periode-${bonne}`,
    aLire: consigne,
    bonneReponse: bonne,
    distracteurs: melanger(autres, hasard).slice(0, 3).map((x) => ecrireHeure(x, 0)),
    hasard,
  });
}

/** Tire une heure de la journée (6 h à 11 h, ou 13 h à 18 h). */
function heureDeLaJournee(hasard) {
  return piocher(hasard() < 0.5 ? HEURES_MATIN_ECRAN : HEURES_APRES_MIDI, hasard);
}

/** Heure suivante ou précédente, en restant de 1 h à 23 h. */
function decaler(h24, d) {
  return ((h24 - 1 + d + 23) % 23) + 1;
}

// ----- Exercice "lire24" : l'horloge avec son repère, réponse sur 24 heures -----

function questionLire24(m, minutesPossibles, hasard) {
  const h24 = heureDeLaJournee(hasard);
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
  const consigne = periode === MATIN ? "C'est le matin. Quelle heure est-il ?" : "C'est l'après-midi. Quelle heure est-il ?";
  return creerQuestion({
    consigne,
    enonce: "",
    cle: `lire24-${bonne}`,
    illustration: horlogeSVG(cadran, m, periode),
    aLire: consigne,
    aLireTrouve: `${direHeure(cadran, m)} ${dePeriode(periode)}, c'est ${direHeure(h24, m)}.`,
    bonneReponse: bonne,
    distracteurs: troisDistracteurs(candidats, bonne, secours, hasard),
    hasard,
  });
}

// ----- Exercice "traduire" : 3 h de l'après-midi = 15 h, et l'inverse -----

function questionTraduire(m, hasard) {
  // Le matin, on peut aller de 1 h à 6 h : c'est "3 h du matin", la nuit.
  const versVingtQuatre = hasard() < 0.6;
  if (versVingtQuatre) {
    const h24 = hasard() < 0.7 ? piocher(HEURES_APRES_MIDI, hasard) : entierAleatoire(1, 6, hasard);
    const periode = periodeDe(h24);
    const cadran = heureCadran(h24);
    const bonne = ecrireHeure(h24, m);
    const autreMoitie = periode === MATIN ? h24 + 12 : cadran;
    const candidats = [ecrireHeure(autreMoitie, m), ecrireHeure(decaler(h24, 1), m), ecrireHeure(decaler(h24, -1), m)];
    const secours = [ecrireHeure(decaler(h24, 2), m), ecrireHeure(decaler(h24, -2), m), ecrireHeure(decaler(autreMoitie, 1), m)];
    return creerQuestion({
      consigne: "Comment l'écrit-on ?",
      enonce: `${ecrireHeure(cadran, m)} ${dePeriode(periode)}`,
      cle: `traduire-${bonne}`,
      aLire: `${direHeure(cadran, m)} ${dePeriode(periode)}. Comment l'écrit-on ?`,
      aLireTrouve: `${direHeure(cadran, m)} ${dePeriode(periode)}, c'est ${direHeure(h24, m)}.`,
      bonneReponse: bonne,
      distracteurs: troisDistracteurs(candidats, bonne, secours, hasard),
      hasard,
    });
  }
  // Sens inverse : 15 h, c'est quelle heure de l'après-midi ?
  const h24 = piocher(HEURES_APRES_MIDI, hasard);
  const cadran = heureCadran(h24);
  const bonne = ecrireHeure(cadran, m);
  const voisine = (x) => (x % 12) + 1;
  const precedente = (x) => ((x + 10) % 12) + 1;
  // Erreur fréquente : enlever 10 au lieu de 12 (15 h -> 5 h).
  const candidats = [ecrireHeure(cadran + 2, m), ecrireHeure(voisine(cadran), m), ecrireHeure(precedente(cadran), m)];
  const secours = [ecrireHeure(voisine(cadran + 2), m), ecrireHeure(precedente(precedente(cadran)), m)];
  return creerQuestion({
    consigne: "C'est quelle heure de l'après-midi ?",
    enonce: ecrireHeure(h24, m),
    cle: `traduire-inverse-${ecrireHeure(h24, m)}`,
    aLire: `${direHeure(h24, m)}, c'est quelle heure de l'après-midi ?`,
    aLireTrouve: `${direHeure(h24, m)}, c'est ${direHeure(cadran, m)} de l'après-midi.`,
    bonneReponse: bonne,
    distracteurs: troisDistracteurs(candidats, bonne, secours, hasard),
    hasard,
  });
}

// ----- Exercice "montrer" : toucher l'horloge qui montre 15 h -----

// On demande toujours une heure de l'après-midi (13 h à 18 h) : c'est là que l'écriture
// change. Le piège : la même horloge avec le repère du matin (3 h du matin).
function questionMontrer(m, minutesPossibles, hasard) {
  const h24 = piocher(HEURES_APRES_MIDI, hasard);
  const periode = APRES_MIDI;
  const cadran = heureCadran(h24);
  const bonne = ecrireHeure(h24, m);
  const autrePeriode = MATIN;

  // Chaque bouton a un nom interne (jamais affiché) et une horloge dessinée.
  const dessins = { [bonne]: horlogeSVG(cadran, m, periode) };
  const ajouter = (h, min, p) => {
    const nom = `${ecrireHeure(h, min)} ${p}`;
    dessins[nom] = horlogeSVG(h, min, p);
    return nom;
  };
  const voisine = (x) => (x % 12) + 1;
  const precedente = (x) => ((x + 10) % 12) + 1;
  // Même horloge mais mauvais moment de la journée : c'est l'erreur à travailler.
  const candidats = [
    ajouter(cadran, m, autrePeriode),
    ajouter(voisine(cadran), m, periode),
    ajouter(precedente(cadran), m, periode),
  ];
  const secours = minutesPossibles.filter((x) => x !== m).map((x) => ajouter(cadran, x, periode));
  return creerQuestion({
    consigne: "Touche la bonne horloge",
    enonce: bonne,
    cle: `montrer-${bonne}`,
    aLire: `Montre ${direHeure(h24, m)}.`,
    aLireTrouve: `${direHeure(h24, m)}, c'est ${direHeure(cadran, m)} ${dePeriode(periode)}.`,
    dessins,
    bonneReponse: bonne,
    distracteurs: troisDistracteurs(candidats, bonne, secours, hasard),
    hasard,
  });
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
  if (type === "lire24") return questionLire24(m, minutesPossibles, hasard);
  if (type === "traduire") return questionTraduire(m, hasard);
  if (type === "montrer") return questionMontrer(m, minutesPossibles, hasard);
  throw new Error(`Exercice inconnu : ${type}`);
}
