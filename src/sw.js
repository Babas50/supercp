// Service worker : un petit programme que le navigateur garde en arrière-plan.
// Il enregistre les fichiers de l'appli sur l'appareil, pour qu'elle
// fonctionne même SANS connexion internet (dans la voiture, en avion...).

// Numéro de version. À la publication, le workflow (.github/workflows/deploy.yml)
// lui ajoute le numéro du commit : sw.js change donc à chaque publication, et
// les appareils téléchargent la nouvelle version tout seuls.
// Garder cette ligne telle quelle (le workflow la cherche).
const VERSION = "supercp-v25";

// Liste des fichiers à garder sur l'appareil.
const FICHIERS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./js/app.js",
  "./js/aleatoire.js",
  "./js/voix.js",
  "./js/son.js",
  "./js/installation.js",
  "./js/moteur/question.js",
  "./js/moteur/progression.js",
  "./js/moteur/memory.js",
  "./js/moteur/puzzle.js",
  "./js/moteur/lecture-mots.js",
  "./js/matieres/calcul.js",
  "./js/matieres/lettres.js",
  "./js/matieres/chiffres.js",
  "./js/matieres/mots.js",
  "./js/matieres/phrases.js",
  "./js/matieres/anglais.js",
  "./js/matieres/dictee.js",
  "./js/matieres/heure.js",
  "./js/ciel.js",
  "./js/fonds.js",
  "./js/matieres/formes.js",
  "./js/matieres/calendrier.js",
  "./js/donnees/mots.js",
  "./js/donnees/lecture-mots.js",
  "./js/donnees/phrases.js",
  "./js/donnees/anglais.js",
  "./js/donnees/dessins.js",
  "./js/donnees/puzzle.js",
  "./js/jeu-pouki.js",
  "./js/plein-ecran.js",
  "./js/moteur/temps-jeu.js",
  "./js/moteur/reglages-jeu.js",
  // Le jeu Pouki (copie, voir jeux/pouki/LISEZMOI.md)
  "./jeux/pouki/index.html",
  "./jeux/pouki/manifest.webmanifest",
  "./jeux/pouki/js/levels.js",
  "./jeux/pouki/js/audio.js",
  "./jeux/pouki/js/input.js",
  "./jeux/pouki/js/temps.js",
  "./jeux/pouki/js/game.js",
  "./jeux/pouki/icons/icon.svg",
  "./jeux/pouki/icons/icon-192.png",
  "./jeux/pouki/icons/icon-512.png",
  "./jeux/pouki/icons/icon-maskable-512.png",
  "./icones/icone-192.png",
  "./icones/icone-512.png",
  "./icones/apple-touch-icon.png",
  "./icones/favicon-32.png",
];

// 1. Installation : on télécharge et on range tous les fichiers.
self.addEventListener("install", (evenement) => {
  evenement.waitUntil(
    // cache: "reload" : on télécharge vraiment sur GitHub, pas dans le cache
    // du navigateur (qui pourrait encore avoir les anciens fichiers).
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(FICHIERS.map((f) => new Request(f, { cache: "reload" })))),
  );
  self.skipWaiting(); // la nouvelle version prend la main tout de suite
});

// 2. Activation : on supprime les anciennes versions rangées.
self.addEventListener("activate", (evenement) => {
  evenement.waitUntil(
    caches
      .keys()
      .then((noms) =>
        Promise.all(noms.filter((nom) => nom !== VERSION).map((nom) => caches.delete(nom))),
      )
      .then(() => self.clients.claim()),
  );
});

// 3. Chaque fois que l'appli demande un fichier : on le sert depuis l'appareil
//    s'il y est, sinon on va le chercher sur internet.
self.addEventListener("fetch", (evenement) => {
  if (evenement.request.method !== "GET") return;
  evenement.respondWith(
    caches
      .match(evenement.request, { ignoreSearch: true })
      .then((reponse) => reponse ?? fetch(evenement.request)),
  );
});
