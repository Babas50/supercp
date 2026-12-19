// Le jeu Pouki (copie dans jeux/pouki/) affiché dans un cadre intégré (iframe).
// Ce fichier crée et retire le cadre, et écoute les messages du jeu.
// Le décompte du temps est dans app.js (avec moteur/temps-jeu.js).

// temps=0 : le jeu ne limite pas lui-même la durée (Super CP s'en charge).
// parent=0 : le cadenas « espace parent » du jeu est caché.
export const ADRESSE_JEU = "jeux/pouki/index.html?temps=0&parent=0";

/**
 * conteneur : l'élément qui reçoit le cadre.
 * surQuitter : appelé quand l'enfant quitte le jeu avec la porte rose du jeu.
 * surToucher : appelé à chaque fois que l'enfant lève le doigt dans le jeu
 *   (sert à remettre le plein écran, voir plein-ecran.js).
 */
export function creerCadrePouki(conteneur, { surQuitter, surToucher = () => {} }) {
  let cadre = null;

  window.addEventListener("message", (evenement) => {
    if (!cadre || evenement.source !== cadre.contentWindow) return;
    if (evenement.data?.type === "pouki:quitter") surQuitter();
  });

  // La taille du cadre est donnée par la feuille de style (body.jeu-actif) :
  // il prend toute la hauteur sous l'en-tête. En portrait, le jeu place
  // lui-même ses boutons tactiles sous l'image ; en paysage, sur les côtés.

  return {
    ouvrir() {
      if (cadre) return;
      cadre = document.createElement("iframe");
      cadre.src = ADRESSE_JEU;
      cadre.title = "Jeu Pouki le petit dragon";
      // Pas de plein écran pour le cadre seul : c'est toute la page Super CP
      // qui passe en plein écran (voir plein-ecran.js), chronomètre compris.
      cadre.allow = "autoplay; gamepad";
      cadre.addEventListener("load", () => {
        // Même adresse que Super CP : on peut cacher le bouton plein écran du jeu
        // (il ne marcherait pas dans le cadre) et donner le clavier au jeu.
        try {
          cadre.contentDocument.getElementById("fullscreen")?.remove();
          // touchend : un appui qui autorise le navigateur à repasser en plein
          // écran (un appui dans le cadre compte aussi pour la page Super CP).
          cadre.contentDocument.addEventListener("touchend", () => surToucher(), {
            capture: true,
            passive: true,
          });
        } catch {
          // Accès refusé (ne devrait pas arriver) : le bouton reste, sans effet.
        }
        cadre.focus();
      });
      conteneur.appendChild(cadre);
      window.scrollTo(0, 0); // la page ne défile pas pendant le jeu
    },
    // Retirer le cadre arrête tout le jeu (image, musique). Le jeu a déjà
    // enregistré sa progression (niveau, point de contrôle) sur l'appareil.
    fermer() {
      cadre?.remove();
      cadre = null;
    },
    ouvert: () => cadre !== null,
  };
}
