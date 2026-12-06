// Réglages de l'exercice d'écriture au stylet (ou au doigt).
// Tout ce qui se règle est ici, dans un seul fichier : marges de tolérance,
// taille des traits, détection de la paume. Changer une valeur ici suffit.
//
// Les distances "_PX" sont en pixels d'écran (px CSS) : elles restent les mêmes
// quelle que soit la taille du modèle à l'écran. C'est voulu : l'imprécision
// vient de la pointe du stylet et de la main de l'enfant, pas du modèle.

// Distance maximale entre le tracé de l'enfant et le modèle, par niveau.
// Plus grand = plus facile. Un stylet capacitif à pointe ronde est imprécis :
// on reste large. Si l'enfant échoue trop souvent sur un tracé correct,
// augmenter ces valeurs (par pas de 4).
export const TOLERANCE_PX = { 1: 34, 2: 30, 3: 26 };

// Le premier point du tracé peut être un peu plus loin du point de départ
// que le reste du tracé (multiplié par la tolérance).
export const TOLERANCE_DEPART = 1.4;

// Part des repères du modèle que le tracé doit toucher, dans l'ordre (0 à 1).
// 0.85 = l'enfant peut "rater" 15 % des repères (petit écart, tremblement).
export const COUVERTURE_MIN = 0.85;

// Part maximale du tracé de l'enfant qui peut sortir franchement du modèle
// (au-delà de HORS_TRACE_DISTANCE fois la tolérance). Empêche de gribouiller
// toute la zone ou d'ajouter des morceaux qui ne sont pas dans la lettre.
export const HORS_TRACE_MAX = 0.12;
export const HORS_TRACE_DISTANCE = 2;

// Un tracé plus long que ce nombre de fois le modèle est refusé (gribouillis).
export const LONGUEUR_MAX = 2;

// Contact plus court que ça (en px) : effleurement accidentel, ignoré sans
// compter d'erreur. Sauf pour un point (le point du i ou du j).
export const CONTACT_MIN_PX = 10;

// Contact plus large que ça (en px) : c'est la paume ou un doigt posé à plat,
// pas la pointe du stylet. Il est ignoré. Les tablettes qui ne mesurent pas
// la taille du contact donnent 0 ou 1 : on ne peut alors rien en déduire.
export const CONTACT_LARGE_PX = 60;

// Si un premier contact est resté presque immobile (moins que ça, en px)
// quand un second arrive, le premier était sans doute la paume posée :
// on suit le second (le stylet). Sinon le second est ignoré.
export const IMMOBILE_PX = 12;

// Après ce nombre d'essais ratés sur le même trait, l'appli montre le geste
// (animation), puis l'enfant réessaie. La lettre ne rapporte alors pas d'étoile.
export const ESSAIS_AVANT_DEMO = 3;

// Taille maximale du modèle : hauteur d'une lettre courte (a, e, i...) en px.
// Sans limite, une lettre seule remplirait toute la feuille (trop grande à tracer).
export const HAUTEUR_LETTRE_MAX_PX = 150;

// Épaisseur de l'encre de l'enfant et du modèle en pointillé (px).
export const EPAISSEUR_ENCRE_PX = 11;
export const EPAISSEUR_MODELE_PX = 13;

// Écart entre deux repères vérifiés le long du modèle (unités du modèle :
// la hauteur d'une lettre courte comme "a" vaut 100).
export const PAS_REPERES = 12;
