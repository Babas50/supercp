// Temps de jeu gagné par l'enfant (récompense « Jeu »).
// Les minutes gagnées s'ajoutent à un solde, gardé sur l'appareil (localStorage),
// comme la progression. Le temps non utilisé reste pour plus tard.
// Un plafond par jour (réglage parent) limite le temps joué chaque jour.
// Comme les autres moteurs, ce fichier ne touche pas à l'écran : il est testable.
// Les durées sont rangées en SECONDES.

import {
  EXERCICES_PAR_SERIE,
  MINUTES_SERIE_TERMINEE,
  MINUTES_SERIE_PARFAITE,
  MINUTES_DESSIN_GAGNE,
  PLAFOND_JOUR_DEFAUT,
} from "./reglages-jeu.js";

export const CLE_TEMPS_JEU = "supercp-temps-jeu";

/** Jour local (AAAA-MM-JJ) : le compteur du jour repart à zéro à minuit. */
export function jourDe(date = new Date()) {
  const deux = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

/** Départ : 0 minute de jeu, plafond par défaut. */
export function etatInitial(maintenant = new Date()) {
  return {
    version: 1,
    solde: 0, // secondes gagnées et pas encore jouées
    jour: jourDe(maintenant),
    joueAujourdhui: 0, // secondes jouées ce jour-là
    plafondMinutes: PLAFOND_JOUR_DEFAUT, // 0 = pas de plafond
  };
}

const nombreOk = (n) => typeof n === "number" && Number.isFinite(n) && n >= 0;

/** Passe au jour suivant si besoin (le compteur du jour repart à zéro). */
export function avecJour(etat, maintenant = new Date()) {
  const jour = jourDe(maintenant);
  return etat.jour === jour ? etat : { ...etat, jour, joueAujourdhui: 0 };
}

/** Lit l'état enregistré ; données absentes ou abîmées : on repart de zéro sans planter. */
export function charger(stockage, maintenant = new Date()) {
  try {
    const texte = stockage.getItem(CLE_TEMPS_JEU);
    if (!texte) return etatInitial(maintenant);
    const d = JSON.parse(texte);
    if (d?.version !== 1) return etatInitial(maintenant);
    const depart = etatInitial(maintenant);
    return avecJour(
      {
        version: 1,
        solde: nombreOk(d.solde) ? d.solde : 0,
        jour: typeof d.jour === "string" ? d.jour : depart.jour,
        joueAujourdhui: nombreOk(d.joueAujourdhui) ? d.joueAujourdhui : 0,
        plafondMinutes: nombreOk(d.plafondMinutes) ? d.plafondMinutes : depart.plafondMinutes,
      },
      maintenant,
    );
  } catch {
    return etatInitial(maintenant);
  }
}

/** Enregistre (sans planter si le stockage est plein ou interdit). */
export function sauvegarder(stockage, etat) {
  try {
    stockage.setItem(CLE_TEMPS_JEU, JSON.stringify(etat));
  } catch {
    // Navigation privée ou stockage plein : on continue sans sauvegarde.
  }
}

/** Ajoute des minutes au solde (gagnées ou offertes par un adulte). */
export function ajouterMinutes(etat, minutes) {
  if (!nombreOk(minutes)) return etat;
  return { ...etat, solde: etat.solde + Math.round(minutes * 60) };
}

/** Change le plafond du jour (minutes, 0 = pas de plafond). */
export function changerPlafond(etat, minutes) {
  if (!nombreOk(minutes)) return etat;
  return { ...etat, plafondMinutes: minutes };
}

/** Secondes que l'enfant peut jouer maintenant : le solde, dans la limite du plafond du jour. */
export function secondesJouables(etat, maintenant = new Date()) {
  const e = avecJour(etat, maintenant);
  if (e.plafondMinutes <= 0) return e.solde;
  return Math.max(0, Math.min(e.solde, e.plafondMinutes * 60 - e.joueAujourdhui));
}

/**
 * Pourquoi on ne peut pas (ou plus) jouer : "solde" (plus de temps gagné),
 * "plafond" (assez joué aujourd'hui), ou null (on peut jouer).
 */
export function raisonArret(etat, maintenant = new Date()) {
  if (secondesJouables(etat, maintenant) > 0) return null;
  return etat.solde <= 0 ? "solde" : "plafond";
}

/** Décompte du temps joué : retire du solde et ajoute au compteur du jour. */
export function consommer(etat, secondes, maintenant = new Date()) {
  const e = avecJour(etat, maintenant);
  const pris = Math.min(Math.max(0, secondes), e.solde);
  return { ...e, solde: e.solde - pris, joueAujourdhui: e.joueAujourdhui + pris };
}

/** Effacement de la progression : le temps gagné repart de zéro, le plafond choisi est gardé. */
export function reinitialiser(etat, maintenant = new Date()) {
  return { ...etatInitial(maintenant), plafondMinutes: etat.plafondMinutes };
}

/** Durée lisible pour le chronomètre : 3:05. */
export function formaterChrono(secondes) {
  const s = Math.max(0, Math.ceil(secondes));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Durée en minutes pour un enfant : « 4 min » (arrondi, au moins 1 min s'il reste du temps). */
export function formaterMinutes(secondes) {
  const s = Math.max(0, secondes);
  return `${s > 0 ? Math.max(1, Math.round(s / 60)) : 0} min`;
}

// ---------- Séries d'exercices ----------

/**
 * Nouvelle série. "parfaitePossible" vaut false pour le memory
 * (s'y tromper fait partie du jeu : pas de bonus « parfait »).
 */
export function nouvelleSerie(parfaitePossible = true) {
  return { faits: 0, sansErreur: parfaitePossible, parfaitePossible };
}

/**
 * Compte un résultat d'exercice dans la série. "type" est celui du moteur :
 * - "bonne"   : exercice terminé (bonne réponse, paire, lettre tracée)
 * - "revelee" : exercice terminé, mais la réponse a été montrée (erreur)
 * - "mauvaise": erreur, l'exercice continue
 * Renvoie { serie, minutes } : minutes > 0 quand la série vient d'être terminée
 * (une nouvelle série commence alors).
 */
export function compterExercice(serie, type) {
  if (type !== "bonne" && type !== "revelee" && type !== "mauvaise") return { serie, minutes: 0 };
  const sansErreur = serie.sansErreur && type === "bonne";
  if (type === "mauvaise") return { serie: { ...serie, sansErreur }, minutes: 0 };
  const faits = serie.faits + 1;
  if (faits < EXERCICES_PAR_SERIE) return { serie: { ...serie, faits, sansErreur }, minutes: 0 };
  return {
    serie: nouvelleSerie(serie.parfaitePossible),
    minutes: sansErreur ? MINUTES_SERIE_PARFAITE : MINUTES_SERIE_TERMINEE,
    parfaite: sansErreur,
  };
}

/** Bonus quand un dessin à colorier est gagné. */
export function minutesDessinGagne() {
  return MINUTES_DESSIN_GAGNE;
}
