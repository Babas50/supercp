// Activité Écriture : tracer des lettres et des mots en cursive, au stylet ou au doigt.
// Niveau 1 : lettres simples (i, u, t, l, e, c, o, a), grande tolérance.
// Niveau 2 : toutes les lettres minuscules.
// Niveau 3 : petits mots attachés.
//
// Ce fichier fabrique le modèle à tracer (traits et repères) : pas d'écran ici.

import { entierAleatoire } from "../aleatoire.js";
import { lireChemin, espacer, echantillonner } from "../moteur/trace.js";
import { PAS_REPERES } from "../moteur/reglages-ecriture.js";
import {
  LETTRES_CURSIVES,
  LETTRES_NIVEAU_1,
  LETTRES_NIVEAU_2,
  MOTS_ECRITURE,
} from "../donnees/cursive.js";
import { nomLettre } from "./lettres.js";

// Hauteurs du cahier (voir donnees/cursive.js) : servent aussi à cadrer le dessin.
export const LIGNES = { haut: -250, interligne: -100, base: 0, bas: 150 };

const r = (x) => Math.round(x * 10) / 10;

// Réécrit un chemin décalé de dx vers la droite (sans le "M" de départ si suite = true).
function deplacer(chemin, dx, suite = false) {
  const segments = lireChemin(chemin);
  const depart = segments[0].points[0];
  const morceaux = suite ? [] : [`M${r(depart.x + dx)} ${r(depart.y)}`];
  for (const { type, points } of segments) {
    if (points.length === 2 && points[0] === points[1]) continue; // simple point
    const coords = points.slice(1).map((p) => `${r(p.x + dx)} ${r(p.y)}`);
    morceaux.push(`${type}${coords.join(" ")}`);
  }
  return morceaux.join(" ");
}

/**
 * Modèle d'un mot (ou d'une lettre seule) : les traits dans l'ordre.
 * Les grands traits des lettres sont attachés en un seul trait (on écrit le mot
 * sans lever le stylet), puis viennent les petits traits (points, barres)
 * de gauche à droite, comme en classe.
 */
export function modeleMot(texte) {
  const lettres = [...texte].map((l) => {
    const modele = LETTRES_CURSIVES[l];
    if (!modele) throw new Error(`Pas de modèle cursif pour « ${l} »`);
    return modele;
  });
  let dx = 0;
  const grandTrait = [];
  const petitsTraits = [];
  lettres.forEach((lettre, k) => {
    const [principal, ...autres] = lettre.traits;
    grandTrait.push(deplacer(principal, dx, k > 0));
    for (const trait of autres) petitsTraits.push(deplacer(trait, dx));
    dx += lettre.largeur;
  });
  const chemins = [grandTrait.join(" "), ...petitsTraits];
  return {
    texte,
    largeur: dx,
    traits: chemins.map((chemin) => ({
      chemin,
      reperes: espacer(echantillonner(lireChemin(chemin)), PAS_REPERES),
    })),
  };
}

// Choisit un élément au hasard dans un tableau.
function auHasard(tableau, hasard) {
  return tableau[entierAleatoire(0, tableau.length - 1, hasard)];
}

/**
 * Une "question" d'écriture : la lettre ou le mot à tracer.
 * Elle a une "cle" et une "bonneReponse" comme les autres questions,
 * pour profiter de la même règle anti-répétition (sansRepetition).
 */
export function genererEcriture(niveau, hasard = Math.random) {
  if (niveau === 1 || niveau === 2) {
    const lettre = auHasard(niveau === 1 ? LETTRES_NIVEAU_1 : LETTRES_NIVEAU_2, hasard);
    return {
      cle: lettre,
      bonneReponse: lettre,
      niveau,
      consigne: `Écris la lettre ${lettre}`,
      aLire: `Écris la lettre ${nomLettre(lettre)}. Commence au point vert.`,
      modele: modeleMot(lettre),
    };
  }
  if (niveau === 3) {
    const mot = auHasard(MOTS_ECRITURE, hasard);
    return {
      cle: mot,
      bonneReponse: mot,
      niveau,
      consigne: `Écris le mot ${mot}`,
      aLire: `Écris le mot ${mot}, sans lever le stylet. Commence au point vert.`,
      modele: modeleMot(mot),
    };
  }
  throw new Error(`Niveau inconnu : ${niveau}`);
}
