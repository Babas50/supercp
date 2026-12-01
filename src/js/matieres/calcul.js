// Générateur de questions d'additions et de soustractions.
// Niveau 1 : résultats jusqu'à 5, niveau 2 : jusqu'à 10, niveau 3 : jusqu'à 20.

import { entierAleatoire } from "../aleatoire.js";
import { creerQuestion } from "../moteur/question.js";

export const MAX_PAR_NIVEAU = { 1: 5, 2: 10, 3: 20 };

/** Renvoie le plus grand nombre autorisé pour un niveau (erreur si niveau inconnu). */
function maxDuNiveau(niveau) {
  const max = MAX_PAR_NIVEAU[niveau];
  if (max === undefined) throw new Error(`Niveau inconnu : ${niveau}`);
  return max;
}

/**
 * Fabrique "combien" mauvaises réponses proches de la bonne
 * (les erreurs crédibles sont à 1 ou 2 près), comprises entre min et max.
 */
export function distracteursProches(bonne, max, combien = 3, hasard = Math.random, min = 0) {
  const resultat = new Set();
  let ecart = 1;
  // On essaie bonne+1, bonne-1, bonne+2, bonne-2... dans un ordre un peu mélangé.
  while (resultat.size < combien && ecart <= max - min + 1) {
    const candidats = hasard() < 0.5 ? [bonne + ecart, bonne - ecart] : [bonne - ecart, bonne + ecart];
    for (const c of candidats) {
      if (c >= min && c <= max && c !== bonne && resultat.size < combien) resultat.add(c);
    }
    ecart += 1;
  }
  return [...resultat];
}

/**
 * Probabilité qu'une opération contienne un zéro (0 + 4, 5 − 0, 3 − 3...).
 * Avant, on tirait les nombres au hasard entre 0 et le maximum : au niveau 1,
 * environ une opération sur deux contenait un zéro. On garde le zéro (il fait
 * partie du programme du CP), mais il devient rare : environ 1 fois sur 10.
 */
export const PROBA_ZERO = 0.1;

/** Crée une addition dont le résultat ne dépasse pas le maximum du niveau. */
export function genererAddition(niveau, hasard = Math.random) {
  const max = maxDuNiveau(niveau);
  let a;
  let b;
  if (hasard() < PROBA_ZERO) {
    // Cas rare : un des deux nombres vaut 0 (0 + 3 ou 3 + 0).
    const n = entierAleatoire(1, max, hasard);
    [a, b] = hasard() < 0.5 ? [0, n] : [n, 0];
  } else {
    // Cas normal : deux nombres d'au moins 1, donc une somme d'au moins 2.
    const total = entierAleatoire(2, max, hasard);
    a = entierAleatoire(1, total - 1, hasard);
    b = total - a;
  }
  const somme = a + b;
  return creerQuestion({
    enonce: `${a} + ${b} = ?`,
    aLire: `Combien font ${a} plus ${b} ?`,
    bonneReponse: somme,
    distracteurs: distracteursProches(somme, max, 3, hasard),
    hasard,
  });
}

/** Crée une soustraction dont le résultat n'est jamais négatif. */
export function genererSoustraction(niveau, hasard = Math.random) {
  const max = maxDuNiveau(niveau);
  let a;
  let b;
  if (hasard() < PROBA_ZERO) {
    // Cas rare : on enlève 0 (4 − 0) ou on enlève tout (4 − 4 = 0).
    a = entierAleatoire(1, max, hasard);
    b = hasard() < 0.5 ? 0 : a;
  } else {
    // Cas normal : 0 < b < a, donc ni "− 0" ni résultat nul.
    a = entierAleatoire(2, max, hasard);
    b = entierAleatoire(1, a - 1, hasard);
  }
  const difference = a - b;
  return creerQuestion({
    enonce: `${a} − ${b} = ?`,
    aLire: `Combien font ${a} moins ${b} ?`,
    bonneReponse: difference,
    distracteurs: distracteursProches(difference, max, 3, hasard),
    hasard,
  });
}
