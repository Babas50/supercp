// Moteur d'une question à choix multiples, avec les règles anti-triche.
// Ce fichier ne touche pas à l'écran : il ne fait que des calculs,
// ce qui permet de le tester entièrement avec des tests unitaires.

import { melanger } from "../aleatoire.js";

// Après une erreur, tous les boutons sont bloqués pendant ce temps (en millisecondes).
// Empêche de cliquer très vite sur toutes les réponses.
export const DELAI_BLOCAGE_MS = 1000;

// Au bout de ce nombre d'erreurs, on montre la bonne réponse, sans étoile gagnée.
export const ERREURS_MAX = 2;

/**
 * Crée une question.
 * - enonce : le texte affiché (ex. "3 + 4")
 * - aLire : le texte lu à voix haute (par défaut, l'énoncé) ; peut être une liste
 *           de morceaux lus avec un petit silence entre chacun
 * - enonceTrouve, aLireTrouve : facultatifs, énoncé affiché et texte lu une fois
 *           la réponse trouvée ou montrée (ex. la phrase complète)
 * - illustration : dessin SVG affiché sous l'énoncé (horloge, formes), facultatif
 * - dessins : facultatif, associe à une réponse le dessin SVG à montrer sur son bouton
 *             à la place du texte (ex. { orange: "<svg>…</svg>" } pour les couleurs)
 * - langue : langue de la voix ("fr-FR" par défaut, "en-GB" pour l'anglais)
 * - consigne : petite phrase affichée au-dessus (ex. "Combien y en a-t-il ?")
 * - cle : ce qui identifie la question pour éviter les répétitions
 *         (par défaut, l'énoncé ; utile quand l'énoncé est juste "🔊")
 * - bonneReponse : la réponse attendue
 * - reponseALire : facultatif, la bonne réponse telle que la voix doit la dire
 *           (ex. "i grec" pour "Y") ; par défaut, la bonne réponse elle-même
 * - distracteurs : les mauvaises réponses proposées
 *
 * Les doublons sont supprimés : l'enfant ne voit jamais deux boutons identiques.
 */
export function creerQuestion({
  enonce,
  aLire = enonce,
  enonceTrouve = null,
  aLireTrouve = null,
  consigne = "",
  cle = enonce,
  langue = "fr-FR",
  illustration = "",
  dessins = null,
  bonneReponse,
  reponseALire = String(bonneReponse),
  distracteurs,
  hasard = Math.random,
}) {
  // On compare les réponses sous forme de texte : 7 et "7" sont la même réponse.
  const texte = (valeur) => String(valeur);
  const dejaVues = new Set([texte(bonneReponse)]);
  const mauvaises = [];
  for (const d of distracteurs) {
    if (!dejaVues.has(texte(d))) {
      dejaVues.add(texte(d));
      mauvaises.push(d);
    }
  }
  if (mauvaises.length === 0) {
    throw new Error(`Question "${enonce}" : il faut au moins une mauvaise réponse différente.`);
  }

  return {
    enonce,
    aLire,
    enonceTrouve,
    aLireTrouve,
    consigne,
    cle,
    langue,
    illustration,
    dessins,
    bonneReponse,
    reponseALire,
    // Mélange : la bonne réponse n'est jamais toujours à la même place.
    choix: melanger([bonneReponse, ...mauvaises], hasard),
    desactives: new Set(), // réponses fausses déjà cliquées
    erreurs: 0,
    terminee: false,
    bloqueeJusqua: 0, // instant (en ms) jusqu'auquel les clics sont ignorés
  };
}

/** Vrai si les boutons sont momentanément bloqués après une erreur. */
export function estBloquee(question, maintenant = Date.now()) {
  return maintenant < question.bloqueeJusqua;
}

/**
 * Traite un clic de l'enfant sur une réponse.
 * Renvoie un objet { type, etoiles } :
 * - type "bonne"    : bonne réponse, etoiles = +1
 * - type "mauvaise" : erreur, etoiles = -1, la réponse est désactivée
 * - type "revelee"  : 2e erreur, etoiles = -1, la question est finie
 * - type "ignore"   : clic refusé (question finie, boutons bloqués,
 *                     réponse déjà désactivée ou inconnue), etoiles = 0
 *
 * "maintenant" est passé en paramètre pour que les tests contrôlent le temps.
 */
export function repondre(question, reponse, maintenant = Date.now()) {
  const ignore = { type: "ignore", etoiles: 0 };
  const cle = String(reponse);

  if (question.terminee) return ignore;
  if (estBloquee(question, maintenant)) return ignore;
  if (question.desactives.has(cle)) return ignore;
  if (!question.choix.some((c) => String(c) === cle)) return ignore;

  if (cle === String(question.bonneReponse)) {
    question.terminee = true;
    return { type: "bonne", etoiles: 1 };
  }

  question.erreurs += 1;
  question.desactives.add(cle);
  question.bloqueeJusqua = maintenant + DELAI_BLOCAGE_MS;

  if (question.erreurs >= ERREURS_MAX) {
    question.terminee = true;
    return { type: "revelee", etoiles: -1 };
  }
  return { type: "mauvaise", etoiles: -1 };
}

/** Ajoute (ou retire) des étoiles sans jamais descendre sous zéro. */
export function ajouterEtoiles(total, delta) {
  return Math.max(0, total + delta);
}

// Mémoire anti-répétition utilisée par défaut (voir sansRepetition).
export const MEMOIRE_QUESTIONS = 8; // on évite de reposer une des 8 dernières questions
export const MEMOIRE_REPONSES = 4; // on évite de redonner une des 4 dernières bonnes réponses
const ECHANTILLON_DEPART = 50; // questions tirées au départ pour mesurer la variété possible

/**
 * Enveloppe un générateur de questions pour varier les tirages.
 *
 * Règle stricte : jamais deux fois de suite la même question (même "cle").
 * Règles souples, respectées autant que possible :
 * - éviter les dernières questions posées ("memoireQuestions") ;
 * - éviter les dernières BONNES RÉPONSES ("memoireReponses") : sinon, en calcul,
 *   « 2 + 3 », puis « 4 + 1 », puis « 3 + 2 » donnent trois fois 5 de suite.
 *
 * La mémoire s'adapte à la taille de l'activité : on ne retient jamais plus de
 * la moitié des réponses différentes déjà rencontrées (le quart pour les
 * questions). Avec seulement 4 résultats possibles, on évite les 2 derniers :
 * le tirage reste varié sans devenir un tour de rôle prévisible.
 *
 * Si aucun essai ne respecte toutes les règles souples, on garde l'essai
 * dont la réponse et la question sont les moins récentes.
 */
export function sansRepetition(
  generer,
  { essaisMax = 50, memoireQuestions = MEMOIRE_QUESTIONS, memoireReponses = MEMOIRE_REPONSES } = {},
) {
  const dernieresCles = []; // de la plus ancienne à la plus récente
  const dernieresReponses = [];
  const clesVues = new Map(); // question → nombre de fois où le générateur l'a proposée
  const reponsesVues = new Map(); // bonne réponse → nombre de fois proposée

  // Compte les valeurs "courantes" : celles qui sortent au moins quatre fois moins
  // souvent que la moyenne. Les cas rares (ex. 0 + 4) ne comptent pas : sinon la
  // mémoire grandirait trop et ferait sortir ces cas rares bien plus souvent.
  function nombreCourants(vues) {
    let total = 0;
    for (const n of vues.values()) total += n;
    let courants = 0;
    for (const n of vues.values()) if (n * vues.size * 4 >= total) courants++;
    return courants;
  }

  function compter(vues, valeur) {
    vues.set(valeur, (vues.get(valeur) ?? 0) + 1);
  }

  // Pénalité d'une valeur selon sa place parmi les "taille" derniers éléments :
  // plus elle est récente, plus la pénalité est forte. 0 = pas vue récemment.
  function penalite(derniers, valeur, taille) {
    for (let recul = 1; recul <= Math.min(taille, derniers.length); recul++) {
      if (derniers[derniers.length - recul] === valeur) return taille - recul + 1;
    }
    return 0;
  }

  return function suivante() {
    // Au premier appel, on fait un échantillon de questions (jamais montrées)
    // pour connaître tout de suite la taille de l'activité.
    if (clesVues.size === 0) {
      for (let i = 0; i < ECHANTILLON_DEPART; i++) {
        const question = generer();
        compter(clesVues, question.cle);
        compter(reponsesVues, String(question.bonneReponse));
      }
    }
    const precedent = dernieresCles.at(-1);
    let meilleure = null;
    let meilleurScore = Infinity;
    for (let i = 0; i <= essaisMax; i++) {
      const question = generer();
      const reponse = String(question.bonneReponse);
      compter(clesVues, question.cle);
      compter(reponsesVues, reponse);
      if (question.cle === precedent) continue; // règle stricte

      const tailleQ = Math.min(memoireQuestions, Math.floor(nombreCourants(clesVues) / 4));
      const tailleR = Math.min(memoireReponses, Math.floor(nombreCourants(reponsesVues) / 2));
      // La réponse compte plus que la question : c'est ce que l'enfant remarque.
      const score =
        penalite(dernieresReponses, reponse, tailleR) * 100 +
        penalite(dernieresCles, question.cle, tailleQ);
      if (score < meilleurScore) {
        meilleure = question;
        meilleurScore = score;
      }
      if (score === 0) break; // toutes les règles respectées : inutile de chercher plus
    }
    if (meilleure === null) {
      throw new Error("Impossible de trouver une question différente de la précédente.");
    }
    dernieresCles.push(meilleure.cle);
    dernieresReponses.push(String(meilleure.bonneReponse));
    // On ne garde que ce qui sert.
    if (dernieresCles.length > memoireQuestions) dernieresCles.shift();
    if (dernieresReponses.length > memoireReponses) dernieresReponses.shift();
    return meilleure;
  };
}
