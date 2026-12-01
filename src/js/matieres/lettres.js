// Activité Lettres.
// Niveau 1 : retrouver la même lettre majuscule.
// Niveau 2 : retrouver la minuscule d'une majuscule.
// Niveau 3 : trouver la première lettre d'un mot illustré.

import { entierAleatoire, melanger } from "../aleatoire.js";
import { creerQuestion } from "../moteur/question.js";
import { MOTS } from "../donnees/mots.js";

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

// Nom de chaque lettre, écrit pour que la voix le prononce bien.
// Donner la lettre seule ne suffit pas : la voix lit "Y" comme le mot "y"
// (donc "i"), et certaines voix lisent d'autres lettres comme un son ou un mot.
export const NOMS_LETTRES = {
  A: "a", B: "bé", C: "cé", D: "dé", E: "eu", F: "effe", G: "gé", H: "ache",
  I: "i", J: "ji", K: "ka", L: "elle", M: "emme", N: "enne", O: "o", P: "pé",
  Q: "cu", R: "erre", S: "esse", T: "té", U: "u", V: "vé", W: "double vé",
  X: "ixe", Y: "i grec", Z: "zède",
};

/** Nom d'une lettre (majuscule ou minuscule) à faire dire par la voix. */
export function nomLettre(lettre) {
  return NOMS_LETTRES[lettre.toUpperCase()] ?? lettre;
}

// Choisit un élément au hasard dans un tableau.
function auHasard(tableau, hasard) {
  return tableau[entierAleatoire(0, tableau.length - 1, hasard)];
}

// "combien" lettres de l'alphabet, toutes différentes de "sauf".
function autresLettres(sauf, combien, hasard) {
  return melanger(ALPHABET.filter((l) => l !== sauf), hasard).slice(0, combien);
}

// Mots qui commencent par une lettre sans accent (pas de "é" : trop difficile au CP).
const MOTS_SANS_ACCENT_INITIAL = MOTS.filter(({ mot }) => /^[a-z]/.test(mot));

export function genererLettre(niveau, hasard = Math.random) {
  if (niveau === 1) {
    const lettre = auHasard(ALPHABET, hasard);
    return creerQuestion({
      consigne: "Trouve la même lettre",
      enonce: lettre,
      aLire: `Trouve la lettre ${nomLettre(lettre)}`,
      bonneReponse: lettre,
      reponseALire: nomLettre(lettre),
      distracteurs: autresLettres(lettre, 3, hasard),
      hasard,
    });
  }
  if (niveau === 2) {
    const lettre = auHasard(ALPHABET, hasard);
    return creerQuestion({
      consigne: "Trouve la même lettre en minuscule",
      enonce: lettre,
      aLire: `Trouve la lettre ${nomLettre(lettre)} en minuscule`,
      bonneReponse: lettre.toLowerCase(),
      reponseALire: nomLettre(lettre),
      distracteurs: autresLettres(lettre, 3, hasard).map((l) => l.toLowerCase()),
      hasard,
    });
  }
  if (niveau === 3) {
    const { mot, image } = auHasard(MOTS_SANS_ACCENT_INITIAL, hasard);
    const initiale = mot[0].toUpperCase();
    return creerQuestion({
      consigne: "Par quelle lettre commence ce mot ?",
      enonce: image,
      cle: mot,
      aLire: `Par quelle lettre commence le mot ${mot} ?`,
      bonneReponse: initiale,
      reponseALire: nomLettre(initiale),
      distracteurs: autresLettres(initiale, 3, hasard),
      hasard,
    });
  }
  throw new Error(`Niveau inconnu : ${niveau}`);
}
