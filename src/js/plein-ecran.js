// Plein écran pendant le jeu Pouki.
// Sur une tablette Android, le plein écran cache la barre du bas (retour,
// accueil, applis récentes) : l'enfant ne l'appuie plus par accident.
// C'est toute la page Super CP qui passe en plein écran (pas seulement le
// cadre du jeu) : le chronomètre et les boutons de l'en-tête restent visibles.
//
// Le navigateur n'accepte le plein écran qu'après un geste de l'enfant (un
// appui) : on le demande quand il touche « Jouer », puis de nouveau au
// premier appui dans le jeu s'il a été quitté (geste « retour » d'Android).
// iPhone : pas de plein écran possible pour une page ; rien ne se passe.

/** Élément actuellement en plein écran (ou null), avec l'ancien nom Safari. */
export function elementPleinEcran(doc) {
  return doc.fullscreenElement || doc.webkitFullscreenElement || null;
}

/** Demande le plein écran pour toute la page. Ne lève jamais d'erreur. */
export function entrerPleinEcran(doc) {
  if (elementPleinEcran(doc)) return;
  const racine = doc.documentElement;
  const demander = racine.requestFullscreen || racine.webkitRequestFullscreen;
  if (!demander) return; // iPhone, vieux navigateur
  try {
    // navigationUI "hide" : cacher aussi la barre de navigation du système.
    const promesse = demander.call(racine, { navigationUI: "hide" });
    promesse?.catch?.(() => {}); // refus (pas de geste, réglage) : on joue quand même
  } catch {
    // Même chose pour les navigateurs qui lèvent l'erreur directement.
  }
}

/** Quitte le plein écran s'il est actif. Ne lève jamais d'erreur. */
export function sortirPleinEcran(doc) {
  if (!elementPleinEcran(doc)) return;
  const quitter = doc.exitFullscreen || doc.webkitExitFullscreen;
  try {
    quitter?.call(doc)?.catch?.(() => {});
  } catch {
    // Rien à faire : le plein écran reste, l'enfant peut le quitter lui-même.
  }
}
