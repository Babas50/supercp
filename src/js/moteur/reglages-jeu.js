// Réglages du temps de jeu (récompense « Jeu » : Pouki le petit dragon).
// Tout ce qui se règle est ici, dans un seul fichier. Changer une valeur ici suffit.

// Une SÉRIE = ce nombre d'exercices terminés d'affilée dans une même activité
// (une question finie, une paire trouvée au memory, une lettre tracée).
// Quitter l'activité recommence la série à zéro.
export const EXERCICES_PAR_SERIE = 15;

// Minutes de jeu gagnées :
// - série terminée (avec des erreurs) ;
export const MINUTES_SERIE_TERMINEE = 2;
// - série parfaite (aucune erreur) : ce nombre remplace le précédent (3 et non 2 + 3).
//   Le memory n'a pas de série parfaite : s'y tromper fait partie du jeu.
export const MINUTES_SERIE_PARFAITE = 3;
// - dessin à colorier gagné (série de stickers complète) : bonus en plus.
export const MINUTES_DESSIN_GAGNE = 4;

// Plafond de jeu par jour (minutes), réglable dans les réglages parents.
// 0 = pas de plafond. Le temps gagné au-delà est gardé pour les jours suivants.
export const PLAFOND_JOUR_DEFAUT = 10;
export const CHOIX_PLAFOND = [5, 10, 15, 20, 30, 0];

// Boutons « Offrir du temps » des réglages parents (minutes).
export const CHOIX_OFFRIR = [5, 10, 15];

// Dernière minute : le chronomètre clignote.
export const ALERTE_FIN_SECONDES = 60;
