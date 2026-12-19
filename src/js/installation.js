// Tout ce qui permet d'installer l'appli sur l'appareil.

// Case du stockage où l'on retient que l'appli a été installée (ou que le
// parent ne veut plus voir le bouton). Le navigateur ne peut pas toujours
// savoir tout seul qu'une appli est installée : on le lui dit.
export const CLE_INSTALLEE = "supercp-installee";

/**
 * Détecte un iPhone ou un iPad. Les iPad récents se présentent comme un Mac :
 * on les reconnaît à leur écran tactile.
 */
export function estAppareilApple(userAgent, plateforme = "", pointsTactiles = 0) {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  return plateforme === "MacIntel" && pointsTactiles > 1;
}

/** Firefox (sur Android : "Firefox" ; sur iPhone : "FxiOS"). */
export function estFirefox(userAgent) {
  return /Firefox|FxiOS/.test(userAgent);
}

/**
 * Décide quoi proposer pour l'installation. Fonction "pure" : testable.
 * Renvoie :
 * - "aucun"   : appli déjà installée (ou bouton masqué par le parent) : rien à montrer
 * - "apple"   : guide iPhone / iPad (bouton Partager)
 * - "firefox" : guide Firefox (menu ⋮)
 * - "invite"  : bouton qui ouvre la fenêtre d'installation du navigateur (Chrome, Edge)
 */
export function modeInstallation({ userAgent, plateforme = "", pointsTactiles = 0, installee = false }) {
  if (installee) return "aucun";
  if (estAppareilApple(userAgent, plateforme, pointsTactiles)) return "apple";
  if (estFirefox(userAgent)) return "firefox";
  return "invite";
}

/** Vrai si l'appli tourne en mode installé (ouverte depuis son icône). */
export function estEnModeAppli() {
  // Selon le navigateur, une appli installée s'affiche en "standalone",
  // "fullscreen" ou "minimal-ui" : on accepte les trois.
  const modes = ["standalone", "fullscreen", "minimal-ui"];
  return (
    modes.some((m) => window.matchMedia(`(display-mode: ${m})`).matches) ||
    window.navigator.standalone === true // ancienne façon de faire sur iPhone
  );
}

function lireInstallee() {
  try {
    return window.localStorage.getItem(CLE_INSTALLEE) === "oui";
  } catch {
    return false;
  }
}

function retenirInstallee() {
  try {
    window.localStorage.setItem(CLE_INSTALLEE, "oui");
  } catch {
    // Stockage interdit : le bouton reviendra au prochain lancement, sans gravité.
  }
}

// Toutes les combien de temps l'appli demande à GitHub s'il y a une nouvelle
// version (au retour à l'écran, et toutes les heures si elle reste ouverte).
export const ATTENTE_VERIFICATION_MS = 5 * 60 * 1000;

/**
 * Enregistre le service worker (fonctionnement hors connexion) et guette les
 * nouvelles versions publiées sur GitHub Pages.
 * surNouvelleVersion : appelé quand une nouvelle version est prête sur
 *   l'appareil ; l'appli se recharge alors au bon moment (voir app.js).
 */
export function activerHorsConnexion({ surNouvelleVersion = () => {} } = {}) {
  // Les navigateurs n'autorisent le service worker que sur https ou localhost.
  if (!("serviceWorker" in navigator)) return;
  // Première visite : le service worker prend la main sans que ce soit une
  // « nouvelle version » (rien à recharger).
  const dejaControlee = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (dejaControlee) surNouvelleVersion();
  });
  navigator.serviceWorker
    .register("./sw.js")
    .then((enregistrement) => {
      // Le navigateur vérifie sw.js à chaque ouverture de l'appli. Mais une
      // appli installée reste souvent ouverte en arrière-plan pendant des
      // jours : on vérifie aussi quand elle revient à l'écran.
      let derniere = Date.now();
      const verifier = () => {
        if (Date.now() - derniere < ATTENTE_VERIFICATION_MS) return;
        derniere = Date.now();
        enregistrement.update().catch(() => {}); // hors connexion : tant pis
      };
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") verifier();
      });
      setInterval(verifier, 60 * 60 * 1000);
    })
    .catch(() => {
      // Si ça échoue, l'appli marche quand même, mais seulement en ligne.
    });
}

/** Nom de la version rangée sur l'appareil (ex. "v25-a1b2c3d"), ou "" si inconnu. */
export async function versionInstallee() {
  try {
    const noms = await caches.keys();
    const nom = noms.find((n) => n.startsWith("supercp-"));
    return nom ? nom.slice("supercp-".length) : "";
  } catch {
    return "";
  }
}

/**
 * Bouton « Mettre à jour » de l'espace parents : demande tout de suite à
 * GitHub s'il y a une nouvelle version. Renvoie :
 * - "nouvelle"     : trouvée ; elle s'installe, puis l'appli se recharge
 * - "a-jour"       : rien de nouveau
 * - "hors-ligne"   : pas de connexion (ou GitHub ne répond pas)
 * - "indisponible" : pas de service worker (navigateur ancien, page en http)
 */
export async function chercherMiseAJour() {
  if (!("serviceWorker" in navigator)) return "indisponible";
  const enregistrement = await navigator.serviceWorker.getRegistration();
  if (!enregistrement) return "indisponible";
  if (navigator.onLine === false) return "hors-ligne";
  try {
    await enregistrement.update();
  } catch {
    return "hors-ligne";
  }
  return enregistrement.installing || enregistrement.waiting ? "nouvelle" : "a-jour";
}

/**
 * Prépare le bouton "Installer" et les guides.
 * elements : { bouton, guideApple, guideFirefox, boutonsCestFait }
 */
export function preparerInstallation({ bouton, guideApple, guideFirefox, boutonsCestFait }) {
  // Lancée depuis son icône : l'appli est forcément installée, on le retient.
  if (estEnModeAppli()) retenirInstallee();

  const mode = modeInstallation({
    userAgent: navigator.userAgent,
    plateforme: navigator.platform,
    pointsTactiles: navigator.maxTouchPoints,
    installee: lireInstallee(),
  });

  const toutCacher = () => {
    bouton.hidden = true;
    guideApple.hidden = true;
    guideFirefox.hidden = true;
  };
  toutCacher();

  // Bouton "C'est fait" sous chaque guide : on retient et on cache tout.
  for (const b of boutonsCestFait) {
    b.addEventListener("click", () => {
      retenirInstallee();
      toutCacher();
    });
  }

  if (mode === "aucun") return;

  if (mode === "apple" || mode === "firefox") {
    const guide = mode === "apple" ? guideApple : guideFirefox;
    bouton.hidden = false;
    bouton.addEventListener("click", () => {
      guide.hidden = !guide.hidden;
    });
    return;
  }

  // Chrome, Edge : le navigateur prévient quand il peut installer l'appli.
  let demande = null;
  window.addEventListener("beforeinstallprompt", (evenement) => {
    evenement.preventDefault(); // on garde la demande pour notre propre bouton
    demande = evenement;
    bouton.hidden = false;
  });
  bouton.addEventListener("click", async () => {
    if (!demande) return;
    demande.prompt(); // ouvre la fenêtre "Installer Super CP ?"
    await demande.userChoice;
    demande = null;
    bouton.hidden = true;
  });
  window.addEventListener("appinstalled", () => {
    retenirInstallee();
    toutCacher();
  });
}
