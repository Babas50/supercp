// Lecture à voix haute avec la synthèse vocale de l'appareil.
// La qualité dépend des voix installées sur le téléphone ou l'ordinateur :
// on choisit la meilleure disponible pour chaque langue.

// Mots qui signalent en général une voix de meilleure qualité.
const MOTS_QUALITE = /premium|enhanced|améliorée|natural|neural|google|siri|samantha|daniel|serena|amélie|thomas/i;

/**
 * Donne une note à une voix pour une langue demandée (ex. "en-GB").
 * Plus la note est haute, meilleure est la voix. Fonction pure : testable.
 */
export function noterVoix(voix, langue) {
  const demandee = langue.toLowerCase();
  const sienne = (voix.lang || "").toLowerCase().replace("_", "-");
  const prefixe = demandee.split("-")[0]; // "en" pour "en-GB"
  if (!sienne.startsWith(prefixe)) return -1; // mauvaise langue : exclue
  let note = 1;
  if (sienne === demandee) note += 3; // exactement la langue voulue (en-GB)
  else if (prefixe === "en" && sienne === "en-us") note += 2; // anglais américain : bien aussi
  if (MOTS_QUALITE.test(voix.name || "")) note += 4; // voix de qualité supérieure
  if (voix.localService) note += 1; // installée sur l'appareil : marche hors connexion
  return note;
}

/** Choisit la meilleure voix d'une liste pour une langue, ou null s'il n'y en a pas. */
export function choisirVoix(voix, langue) {
  let meilleure = null;
  let meilleureNote = -1;
  for (const v of voix) {
    const note = noterVoix(v, langue);
    if (note > meilleureNote) {
      meilleure = v;
      meilleureNote = note;
    }
  }
  return meilleureNote >= 0 ? meilleure : null;
}

// Vitesse de lecture : 1 = normal. Plus lent pour un enfant, encore plus en anglais.
export function vitesse(langue, lentement = false) {
  const base = langue.startsWith("en") ? 0.8 : 0.9;
  return lentement ? base - 0.25 : base;
}

// Silence entre deux morceaux d'une lecture (ex. à la place d'un mot caché).
export const PAUSE_MS = 700;

/**
 * Durée maximale qu'on laisse à un morceau pour être lu. Certains navigateurs
 * oublient de signaler la fin de la lecture : passé ce délai, on continue
 * quand même, pour que l'appli ne reste jamais bloquée.
 */
export function dureeMaxLecture(texte, debit = 1) {
  return 1500 + (String(texte).length * 120) / debit;
}

/** Transforme ce qu'il faut lire en liste de morceaux non vides. */
export function morceauxALire(texte) {
  const liste = Array.isArray(texte) ? texte : [texte];
  return liste.map((t) => String(t ?? "").trim()).filter((t) => t !== "");
}

// Numéro de la lecture en cours : une nouvelle lecture arrête l'enchaînement de la précédente.
let lectureEnCours = 0;

/**
 * Lit un texte. langue : "fr-FR" ou "en-GB".
 * lentement : true pour relire plus doucement (bouton Écouter).
 * texte peut être une liste de morceaux : ils sont lus l'un après l'autre,
 * avec un petit silence (PAUSE_MS) entre chaque.
 *
 * Renvoie une promesse tenue quand tout est lu (ou abandonné). Elle ne
 * échoue jamais : un souci de voix ne doit pas bloquer le jeu.
 */
export function lire(texte, langue = "fr-FR", lentement = false) {
  const morceaux = morceauxALire(texte);
  const numero = ++lectureEnCours;
  return new Promise((termine) => {
    let synthese;
    let voix = null;
    try {
      // Certains navigateurs anciens n'ont pas de synthèse vocale : on ne fait rien.
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return termine();
      synthese = window.speechSynthesis;
      synthese.cancel(); // coupe la phrase précédente
      voix = choisirVoix(synthese.getVoices() || [], langue);
    } catch {
      return termine();
    }
    const debit = vitesse(langue, lentement);

    const lireMorceau = (i) => {
      // Fini, ou remplacé par une autre lecture : on s'arrête là.
      if (numero !== lectureEnCours || i >= morceaux.length) return termine();
      let fait = false;
      let garde = null;
      const suite = () => {
        if (fait) return; // fin signalée deux fois (événement + délai de secours)
        fait = true;
        clearTimeout(garde);
        if (i + 1 < morceaux.length) setTimeout(() => lireMorceau(i + 1), PAUSE_MS);
        else termine();
      };
      try {
        const phrase = new SpeechSynthesisUtterance(morceaux[i]);
        phrase.lang = langue;
        phrase.rate = debit;
        if (voix) phrase.voice = voix;
        phrase.onend = suite;
        phrase.onerror = suite;
        garde = setTimeout(suite, dureeMaxLecture(morceaux[i], debit));
        synthese.speak(phrase);
      } catch {
        // Voix en panne : on abandonne la lecture sans bloquer l'écran.
        clearTimeout(garde);
        fait = true;
        termine();
      }
    };
    lireMorceau(0);
  });
}

/** Arrête toute lecture en cours (retour à l'accueil, par exemple). */
export function arreterLecture() {
  lectureEnCours++;
  try {
    window.speechSynthesis?.cancel(); // "?." : seulement si la synthèse vocale existe
  } catch {
    // Synthèse vocale capricieuse : sans importance.
  }
}

// Sur certains appareils, la liste des voix arrive un peu après le chargement :
// demander la liste tout de suite la fait se charger plus tôt.
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
}
