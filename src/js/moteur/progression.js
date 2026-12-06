// Progression de l'enfant : étoiles, niveaux débloqués et stickers gagnés.
// Tout est enregistré UNIQUEMENT sur l'appareil (localStorage du navigateur).
// Comme le moteur de question, ce fichier ne touche pas à l'écran : il est testable.

import { ajouterEtoiles } from "./question.js";

// Nom de la "case" dans laquelle on range les données sur l'appareil.
export const CLE_STOCKAGE = "supercp-progression";

// Nombre de bonnes réponses à un niveau pour débloquer le niveau suivant.
export const SEUIL_DEBLOCAGE = 10;

// ---------- Stickers et dessins à colorier ----------
// Les stickers se gagnent par SÉRIES. Chaque série correspond à un dessin
// (voir donnees/dessins.js) : chaque sticker gagné fait apparaître un élément
// du dessin. Série complète = dessin gagné, puis une nouvelle série commence.

// Nombre de stickers dans une série (8 au maximum : un dessin a 8 éléments).
export const STICKERS_PAR_SERIE = 8;

// Étoiles pour un sticker : 5 dans la 1re série, puis 2 de plus à chaque
// série, sans dépasser ETOILES_PAR_STICKER_MAX. Les séries suivantes demandent
// donc un peu plus d'efforts. "serie" commence à 0.
export const ETOILES_PAR_STICKER = 5;
export const ETOILES_EN_PLUS_PAR_SERIE = 2;
export const ETOILES_PAR_STICKER_MAX = 15;

export function etoilesParSticker(serie) {
  return Math.min(ETOILES_PAR_STICKER + ETOILES_EN_PLUS_PAR_SERIE * serie, ETOILES_PAR_STICKER_MAX);
}

// ---------- Médailles ----------
// Toutes les 100 étoiles, une médaille 🏅 : le compteur d'étoiles repart de zéro
// pour un nouveau palier. Une médaille n'est jamais perdue, et les étoiles ne
// redescendent jamais sous le dernier palier atteint.
export const ETOILES_PAR_MEDAILLE = 100;

/** Progression d'un enfant qui commence. */
export function etatInitial() {
  return {
    version: 1, // permettra de faire évoluer le format plus tard
    etoiles: 0, // étoiles actuelles (montent et descendent)
    etoilesRecord: 0, // plus haut total atteint (ne descend jamais)
    reussites: {}, // ex. { additions: { 1: 12, 2: 3 } } = bonnes réponses par niveau
    coloriages: {}, // ex. { 0: ["#e74c3c", null, ...] } = couleurs posées sur le dessin n° 0
  };
}

/**
 * Lit la progression enregistrée.
 * "stockage" est window.localStorage dans l'appli, un faux stockage dans les tests.
 * Si les données sont absentes ou abîmées, on repart de zéro sans planter.
 */
export function charger(stockage) {
  try {
    const texte = stockage.getItem(CLE_STOCKAGE);
    if (!texte) return etatInitial();
    const donnees = JSON.parse(texte); // JSON : format texte pour ranger des objets
    if (donnees?.version !== 1) return etatInitial();
    const etat = { ...etatInitial(), ...donnees };
    // Les étoiles ne descendent jamais sous le dernier palier de médaille.
    etat.etoiles = Math.max(etat.etoiles, plancherEtoiles(etat));
    return etat;
  } catch {
    return etatInitial();
  }
}

/** Enregistre la progression (sans planter si le stockage est plein ou interdit). */
export function sauvegarder(stockage, etat) {
  try {
    stockage.setItem(CLE_STOCKAGE, JSON.stringify(etat));
  } catch {
    // Navigation privée ou stockage plein : le jeu continue, sans sauvegarde.
  }
}

/** Nombre de bonnes réponses d'une matière à un niveau. */
export function reussitesNiveau(etat, matiere, niveau) {
  return etat.reussites[matiere]?.[niveau] ?? 0;
}

/**
 * Le niveau 1 est toujours ouvert ; les autres demandent des réussites au niveau d'avant.
 * "seuil" : nombre de réussites demandées (une activité peut avoir le sien).
 */
export function niveauDebloque(etat, matiere, niveau, seuil = SEUIL_DEBLOCAGE) {
  if (niveau <= 1) return true;
  return reussitesNiveau(etat, matiere, niveau - 1) >= seuil;
}

/** Combien de bonnes réponses manquent pour débloquer ce niveau. */
export function reussitesManquantes(etat, matiere, niveau, seuil = SEUIL_DEBLOCAGE) {
  if (niveau <= 1) return 0;
  return Math.max(0, seuil - reussitesNiveau(etat, matiere, niveau - 1));
}

/** Nombre de médailles gagnées (une toutes les 100 étoiles, jamais perdue). */
export function medailles(etat) {
  return Math.floor(etat.etoilesRecord / ETOILES_PAR_MEDAILLE);
}

/** Les étoiles ne peuvent pas redescendre sous ce nombre (dernier palier atteint). */
export function plancherEtoiles(etat) {
  return medailles(etat) * ETOILES_PAR_MEDAILLE;
}

/** Étoiles du palier en cours, de 0 à 99 : c'est le compteur affiché à côté des médailles. */
export function etoilesDuPalier(etat) {
  return Math.max(0, etat.etoiles - plancherEtoiles(etat));
}

/**
 * Où en sont les stickers, d'après le plus haut total d'étoiles atteint
 * (un sticker gagné n'est donc jamais perdu). Renvoie :
 * - total : nombre de stickers gagnés depuis le début
 * - serie : numéro de la série en cours (0, 1, 2...) = nombre de dessins gagnés
 * - dansSerie : stickers déjà gagnés dans la série en cours (0 à STICKERS_PAR_SERIE - 1)
 * - seuilSuivant : total d'étoiles à atteindre pour le prochain sticker
 */
export function etatStickers(etat) {
  let serie = 0;
  let debutSerie = 0; // étoiles nécessaires pour commencer la série en cours
  for (;;) {
    const fin = debutSerie + STICKERS_PAR_SERIE * etoilesParSticker(serie);
    if (etat.etoilesRecord < fin) break;
    debutSerie = fin;
    serie++;
  }
  const prix = etoilesParSticker(serie);
  const dansSerie = Math.floor((etat.etoilesRecord - debutSerie) / prix);
  return {
    total: serie * STICKERS_PAR_SERIE + dansSerie,
    serie,
    dansSerie,
    seuilSuivant: debutSerie + (dansSerie + 1) * prix,
  };
}

/** Combien d'étoiles il faut encore gagner pour le prochain sticker. */
export function etoilesAvantSticker(etat) {
  return etatStickers(etat).seuilSuivant - etat.etoiles;
}

/**
 * Enregistre le résultat d'une réponse et dit ce qui vient d'être gagné.
 * Renvoie { etat, nouveauSticker, nouveauDessin, nouvelleMedaille, niveauDebloque } :
 * - etat : la nouvelle progression (l'ancienne n'est pas modifiée)
 * - nouveauSticker : { serie, rang } du sticker gagné (rang 0 à 7 dans la série), ou null
 * - nouveauDessin : numéro de la série qui vient d'être complétée (dessin gagné), ou null
 * - nouvelleMedaille : nombre de médailles si une médaille vient d'être gagnée, sinon null
 * - niveauDebloque : le numéro du niveau qui vient de s'ouvrir, ou null
 * "seuil" : réussites demandées pour ouvrir le niveau suivant (par défaut SEUIL_DEBLOCAGE).
 */
export function enregistrerResultat(etat, matiere, niveau, resultat, niveauMax = 3, seuil = SEUIL_DEBLOCAGE) {
  const stickersAvant = etatStickers(etat);
  const medaillesAvant = medailles(etat);
  const niveauSuivantAvant = niveauDebloque(etat, matiere, niveau + 1, seuil);

  // Jamais sous le dernier palier de médaille.
  const etoiles = Math.max(ajouterEtoiles(etat.etoiles, resultat.etoiles), plancherEtoiles(etat));
  // Copie de l'objet "reussites" pour ne pas modifier l'ancien état.
  const reussites = { ...etat.reussites, [matiere]: { ...etat.reussites[matiere] } };
  if (resultat.type === "bonne") {
    reussites[matiere][niveau] = reussitesNiveau(etat, matiere, niveau) + 1;
  }

  const nouvelEtat = {
    ...etat,
    etoiles,
    etoilesRecord: Math.max(etat.etoilesRecord, etoiles),
    reussites,
  };

  const stickers = etatStickers(nouvelEtat);
  const medaillesApres = medailles(nouvelEtat);
  const vientDOuvrir =
    niveau < niveauMax && !niveauSuivantAvant && niveauDebloque(nouvelEtat, matiere, niveau + 1, seuil);

  return {
    etat: nouvelEtat,
    // Un seul sticker à la fois en pratique (1 étoile par bonne réponse) :
    // on annonce le dernier gagné.
    nouveauSticker:
      stickers.total > stickersAvant.total
        ? (stickers.dansSerie > 0
          ? { serie: stickers.serie, rang: stickers.dansSerie - 1 }
          : { serie: stickers.serie - 1, rang: STICKERS_PAR_SERIE - 1 })
        : null,
    nouveauDessin: stickers.serie > stickersAvant.serie ? stickers.serie - 1 : null,
    nouvelleMedaille: medaillesApres > medaillesAvant ? medaillesApres : null,
    niveauDebloque: vientDOuvrir ? niveau + 1 : null,
  };
}

/** Enregistre les couleurs posées à l'écran sur un dessin gagné (renvoie un nouvel état). */
export function enregistrerColoriage(etat, serie, couleurs) {
  return { ...etat, coloriages: { ...etat.coloriages, [serie]: [...couleurs] } };
}

/**
 * Efface toute la progression (étoiles, niveaux, stickers, dessins) et renvoie un état neuf.
 * L'information "appli installée" n'est pas touchée : elle est rangée ailleurs.
 */
export function reinitialiser(stockage) {
  try {
    stockage.removeItem(CLE_STOCKAGE);
  } catch {
    // Stockage interdit : rien à effacer.
  }
  return etatInitial();
}

/**
 * Question de calcul pour adulte (tables de 6 à 9), qui protège l'effacement
 * et l'impression d'un coloriage : un enfant de CP ne peut pas y répondre par hasard.
 */
export function questionParent(hasard = Math.random) {
  const a = 6 + Math.floor(hasard() * 4);
  const b = 6 + Math.floor(hasard() * 4);
  return { texte: `${a} × ${b}`, reponse: a * b };
}

/** Vérifie la réponse tapée (espaces tolérés). */
export function reponseParentJuste(question, saisie) {
  return String(saisie).trim() === String(question.reponse);
}

/**
 * L'impression d'un dessin demande-t-elle un adulte ?
 * Oui seulement si on imprime le coloriage et qu'au moins une zone a été coloriée
 * sur l'appareil. Le dessin vierge (ou un coloriage encore vide) s'imprime librement.
 */
export function impressionReserveeAdulte(couleurs, avecCouleurs = true) {
  return avecCouleurs && Array.isArray(couleurs) && couleurs.some(Boolean);
}
