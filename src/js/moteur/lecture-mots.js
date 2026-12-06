// Moteur du jeu « Lis les mots ».
// Trois mécaniques mélangées :
// - "reconstituer" : les syllabes sont mélangées, l'enfant les touche dans l'ordre ;
// - "image"        : un mot est écrit, l'enfant choisit la bonne image parmi 3 ;
// - "ecouter"      : la voix dit le mot, l'enfant choisit la bonne écriture parmi 3
//                    (dont une écriture proche, avec une petite faute).
// Jamais deux fois le même mot : les mots déjà vus sont retenus sur l'appareil.
// Une erreur ne retire jamais d'étoile.
// Comme les autres moteurs, ce fichier ne touche pas à l'écran : il est testable.

import { entierAleatoire, melanger } from "../aleatoire.js";
import { creerQuestion, repondre, DELAI_BLOCAGE_MS, ERREURS_MAX } from "./question.js";

export const CLE_LECTURE = "supercp-lecture-mots";
export const MECANIQUES = ["reconstituer", "image", "ecouter"];

// ---------- Les mots ----------

/** Une entrée du fichier de données → { mot, syllabes: [...], image }. */
export function preparerMot({ syllabes, image = "" }) {
  const liste = syllabes.split("-");
  return { mot: liste.join(""), syllabes: liste, image };
}

/** Tous les mots d'un niveau, prêts à l'emploi. */
export function motsDuNiveau(niveaux, niveau) {
  const liste = niveaux[niveau];
  if (!liste) throw new Error(`Niveau inconnu : ${niveau}`);
  return liste.map(preparerMot);
}

function auHasard(tableau, hasard) {
  return tableau[entierAleatoire(0, tableau.length - 1, hasard)];
}

// ---------- Mémoire des mots vus (sur l'appareil) ----------

export function memoireInitiale() {
  return { version: 1, niveaux: {} };
}

/** Lit la mémoire ; absente ou abîmée : on repart de zéro sans planter. */
export function chargerMemoire(stockage) {
  try {
    const texte = stockage.getItem(CLE_LECTURE);
    if (!texte) return memoireInitiale();
    const donnees = JSON.parse(texte);
    if (donnees?.version !== 1 || typeof donnees.niveaux !== "object" || donnees.niveaux === null) {
      return memoireInitiale();
    }
    return donnees;
  } catch {
    return memoireInitiale();
  }
}

export function sauvegarderMemoire(stockage, memoire) {
  try {
    stockage.setItem(CLE_LECTURE, JSON.stringify(memoire));
  } catch {
    // Navigation privée ou stockage plein : le jeu continue, sans sauvegarde.
  }
}

/** Efface la mémoire des mots vus (avec l'effacement de la progression). */
export function effacerMemoire(stockage) {
  try {
    stockage.removeItem(CLE_LECTURE);
  } catch {
    // Stockage interdit : rien à effacer.
  }
  return memoireInitiale();
}

function etatNiveau(memoire, niveau) {
  const e = memoire.niveaux[niveau] ?? {};
  return {
    vus: Array.isArray(e.vus) ? e.vus : [], // mots déjà montrés dans ce tour
    rates: Array.isArray(e.rates) ? e.rates : [], // mots ratés, reproposés en priorité au tour suivant
    tour: Number.isInteger(e.tour) && e.tour > 0 ? e.tour : 1,
    dernier: typeof e.dernier === "string" ? e.dernier : null,
  };
}

function avecNiveau(memoire, niveau, etat) {
  return { ...memoire, niveaux: { ...memoire.niveaux, [niveau]: etat } };
}

/** Combien de mots restent à voir dans le tour en cours. */
export function motsRestants(memoire, niveau, mots) {
  const vus = new Set(etatNiveau(memoire, niveau).vus);
  return mots.filter((m) => !vus.has(m.mot)).length;
}

/**
 * Tire le prochain mot d'un niveau. Il est aussitôt noté « vu » :
 * il ne reviendra pas avant que tous les autres mots aient été vus.
 * Quand tout est vu, un nouveau tour commence (nouveauTour = true) :
 * les mots ratés passent en premier, puis les autres, mélangés.
 * Le dernier mot du tour précédent n'ouvre jamais le tour suivant.
 * Renvoie { memoire, mot, nouveauTour } (la mémoire reçue n'est pas modifiée).
 */
export function tirerMot(memoire, niveau, mots, hasard = Math.random) {
  if (mots.length === 0) throw new Error(`Aucun mot au niveau ${niveau}.`);
  const etat = etatNiveau(memoire, niveau);
  const connus = new Set(mots.map((m) => m.mot));
  // Mots retirés du fichier entre-temps : on les oublie.
  let vus = etat.vus.filter((m) => connus.has(m));
  const rates = etat.rates.filter((m) => connus.has(m));
  let tour = etat.tour;
  let nouveauTour = false;

  let restants = mots.filter((m) => !vus.includes(m.mot));
  if (restants.length === 0) {
    nouveauTour = true;
    tour += 1;
    vus = [];
    restants = mots.length > 1 ? mots.filter((m) => m.mot !== etat.dernier) : mots;
  }
  const prioritaires = restants.filter((m) => rates.includes(m.mot));
  const choisi = auHasard(prioritaires.length > 0 ? prioritaires : restants, hasard);

  const nouvelle = avecNiveau(memoire, niveau, {
    vus: [...vus, choisi.mot],
    rates,
    tour,
    dernier: choisi.mot,
  });
  return { memoire: nouvelle, mot: choisi, nouveauTour };
}

/**
 * Note le résultat d'un mot : raté (au moins une erreur) → il sera reproposé
 * en priorité au tour suivant ; réussi du premier coup → il quitte les ratés.
 */
export function noterResultat(memoire, niveau, mot, reussiDuPremierCoup) {
  const etat = etatNiveau(memoire, niveau);
  const sansLui = etat.rates.filter((m) => m !== mot);
  const rates = reussiDuPremierCoup ? sansLui : [...sansLui, mot];
  return avecNiveau(memoire, niveau, { ...etat, rates });
}

// ---------- Choix de la mécanique ----------

/** Mécaniques possibles pour un mot : « image » seulement s'il a un émoji clair. */
export function mecaniquesPossibles(mot) {
  return MECANIQUES.filter((m) => m !== "image" || Boolean(mot.image));
}

/** Choisit une mécanique au hasard, différente de la précédente quand c'est possible. */
export function choisirMecanique(mot, precedente = null, hasard = Math.random) {
  const possibles = mecaniquesPossibles(mot);
  const autres = possibles.filter((m) => m !== precedente);
  return auHasard(autres.length > 0 ? autres : possibles, hasard);
}

// ---------- Écriture proche (mécanique « écouter ») ----------

// Confusions fréquentes au CP : lettres en miroir, sons voisins.
const CONFUSIONS = [
  ["b", "d"], ["p", "b"], ["m", "n"], ["f", "v"], ["t", "d"], ["s", "z"],
  ["ou", "on"], ["an", "on"], ["in", "un"], ["é", "è"], ["ch", "j"], ["oi", "io"],
];

/**
 * Fabrique des écritures proches d'un mot (une petite faute) :
 * une confusion de lettres ou de sons, ou deux lettres inversées dans une syllabe.
 * Jamais le mot juste, jamais un vrai mot de la liste "interdits".
 */
export function ecrituresProches(mot, interdits = new Set()) {
  const candidats = new Set();
  const texte = mot.mot;
  for (const [a, b] of CONFUSIONS) {
    for (const [de, vers] of [[a, b], [b, a]]) {
      let i = texte.indexOf(de);
      while (i !== -1) {
        candidats.add(texte.slice(0, i) + vers + texte.slice(i + de.length));
        i = texte.indexOf(de, i + 1);
      }
    }
  }
  // Deux lettres voisines inversées, à l'intérieur d'une syllabe : « lu » → « ul ».
  let debut = 0;
  for (const syllabe of mot.syllabes) {
    for (let i = 0; i + 1 < syllabe.length; i++) {
      if (syllabe[i] === syllabe[i + 1]) continue;
      const inversee = syllabe.slice(0, i) + syllabe[i + 1] + syllabe[i] + syllabe.slice(i + 2);
      candidats.add(texte.slice(0, debut) + inversee + texte.slice(debut + syllabe.length));
    }
    debut += syllabe.length;
  }
  return [...candidats].filter((c) => c !== texte && !interdits.has(c));
}

// ---------- Fabrication d'un exercice ----------

/** Mélange les syllabes ; jamais dans le bon ordre (sauf mot d'une seule syllabe). */
export function syllabesMelangees(syllabes, hasard = Math.random) {
  const pieces = syllabes.map((texte, id) => ({ id, texte }));
  const enOrdre = (liste) => liste.every((p, i) => p.texte === syllabes[i]);
  for (let essai = 0; essai < 50; essai++) {
    const melange = melanger(pieces, hasard);
    if (!enOrdre(melange)) return melange;
  }
  // Toutes les syllabes identiques : impossible de mélanger vraiment.
  return [...pieces].reverse();
}

/**
 * Crée l'exercice d'un mot pour une mécanique.
 * "mots" = tous les mots du niveau (pour les mauvaises réponses),
 * "tousLesMots" = mots de tous les niveaux (une écriture proche ne doit pas être un vrai mot).
 */
export function creerExercice(mot, mecanique, mots, { hasard = Math.random, tousLesMots = mots } = {}) {
  const base = { mecanique, mot: mot.mot, syllabes: mot.syllabes, image: mot.image };

  if (mecanique === "reconstituer") {
    return {
      ...base,
      consigne: "Remets les syllabes dans l'ordre",
      aLire: "Remets les syllabes dans l'ordre.",
      pieces: syllabesMelangees(mot.syllabes, hasard),
      posees: [], // ids des syllabes déjà placées
      erreurs: 0,
      terminee: false,
      bloqueeJusqua: 0,
    };
  }

  if (mecanique === "image") {
    const autresImages = melanger(
      mots.filter((m) => m.image && m.image !== mot.image).map((m) => m.image),
      hasard,
    );
    const question = creerQuestion({
      enonce: mot.mot,
      cle: mot.mot,
      aLire: "Lis le mot, et touche la bonne image.",
      bonneReponse: mot.image,
      distracteurs: [...new Set(autresImages)].slice(0, 2),
      hasard,
    });
    return { ...base, consigne: "Lis le mot et touche la bonne image", aLire: question.aLire, question };
  }

  if (mecanique === "ecouter") {
    const vraisMots = new Set(tousLesMots.map((m) => m.mot));
    const proche = auHasard(ecrituresProches(mot, vraisMots), hasard);
    // Un autre mot du niveau, de préférence qui commence pareil : il faut lire tout le mot.
    const autres = mots.filter((m) => m.mot !== mot.mot && m.mot !== proche);
    const memeDebut = autres.filter((m) => m.syllabes[0][0] === mot.syllabes[0][0]);
    const autre = auHasard(memeDebut.length > 0 ? memeDebut : autres, hasard).mot;
    const question = creerQuestion({
      enonce: "🔊",
      cle: mot.mot,
      aLire: mot.mot,
      bonneReponse: mot.mot,
      distracteurs: [proche, autre],
      hasard,
    });
    return { ...base, consigne: "Écoute et touche le mot bien écrit", aLire: mot.mot, question, proche };
  }

  throw new Error(`Mécanique inconnue : ${mecanique}`);
}

/** Vrai si les boutons sont momentanément bloqués après une erreur. */
export function estBloque(exercice, maintenant = Date.now()) {
  if (exercice.question) return maintenant < exercice.question.bloqueeJusqua;
  return maintenant < exercice.bloqueeJusqua;
}

/**
 * Traite un toucher de l'enfant. "valeur" = la réponse touchée (image, écriture)
 * ou, pour « reconstituer », l'id de la syllabe touchée.
 * Renvoie { type, etoiles } :
 * - "bonne"    : mot trouvé, +1 étoile
 * - "syllabe"  : bonne syllabe placée, le mot n'est pas fini (0 étoile)
 * - "mauvaise" : erreur, 0 étoile (une erreur ne retire jamais d'étoile)
 * - "revelee"  : 2e erreur, le mot est montré, 0 étoile
 * - "ignore"   : toucher refusé (fini, bloqué, déjà utilisé, inconnu)
 */
export function repondreExercice(exercice, valeur, maintenant = Date.now()) {
  if (exercice.question) {
    const resultat = repondre(exercice.question, valeur, maintenant);
    return { type: resultat.type, etoiles: Math.max(0, resultat.etoiles) };
  }

  const ignore = { type: "ignore", etoiles: 0 };
  if (exercice.terminee || estBloque(exercice, maintenant)) return ignore;
  const piece = exercice.pieces.find((p) => p.id === valeur);
  if (!piece || exercice.posees.includes(piece.id)) return ignore;

  // Comparaison par le texte : deux syllabes identiques sont interchangeables.
  if (piece.texte === exercice.syllabes[exercice.posees.length]) {
    exercice.posees.push(piece.id);
    if (exercice.posees.length < exercice.syllabes.length) return { type: "syllabe", etoiles: 0 };
    exercice.terminee = true;
    return { type: "bonne", etoiles: 1 };
  }

  exercice.erreurs += 1;
  exercice.bloqueeJusqua = maintenant + DELAI_BLOCAGE_MS;
  if (exercice.erreurs >= ERREURS_MAX) {
    exercice.terminee = true;
    return { type: "revelee", etoiles: 0 };
  }
  return { type: "mauvaise", etoiles: 0 };
}

/** Le mot a-t-il été trouvé sans aucune erreur ? */
export function reussiDuPremierCoup(exercice) {
  const erreurs = exercice.question ? exercice.question.erreurs : exercice.erreurs;
  return erreurs === 0;
}

/** Pour « reconstituer » après la 2e erreur : les syllabes restantes, dans l'ordre. */
export function completerMot(exercice) {
  const libres = exercice.pieces.filter((p) => !exercice.posees.includes(p.id));
  for (let i = exercice.posees.length; i < exercice.syllabes.length; i++) {
    const piece = libres.find((p) => p.texte === exercice.syllabes[i]);
    libres.splice(libres.indexOf(piece), 1);
    exercice.posees.push(piece.id);
  }
  return exercice.posees;
}
