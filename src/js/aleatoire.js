// Outils de hasard utilisés par tous les exercices.
// Chaque fonction accepte un paramètre "hasard" (par défaut Math.random) :
// cela permet aux tests de remplacer le hasard par des valeurs prévisibles.

/**
 * Renvoie un entier entre min et max (inclus).
 * Exemple : entierAleatoire(1, 6) se comporte comme un dé.
 */
export function entierAleatoire(min, max, hasard = Math.random) {
  // hasard() donne un nombre entre 0 (inclus) et 1 (exclu).
  // On l'étire sur la plage voulue puis on arrondit vers le bas.
  return Math.floor(hasard() * (max - min + 1)) + min;
}

/**
 * Renvoie une COPIE du tableau, mélangée (algorithme de Fisher-Yates).
 * Sert à placer la bonne réponse à une position aléatoire.
 */
export function melanger(tableau, hasard = Math.random) {
  const copie = [...tableau]; // "..." copie le tableau pour ne pas modifier l'original
  for (let i = copie.length - 1; i > 0; i--) {
    const j = entierAleatoire(0, i, hasard);
    // Échange des cases i et j en une ligne.
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}
