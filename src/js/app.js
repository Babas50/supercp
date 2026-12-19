// Point d'entrée de l'application : gère les écrans et le déroulement du jeu.

import { repondre, sansRepetition, DELAI_BLOCAGE_MS } from "./moteur/question.js";
import {
  charger,
  sauvegarder,
  niveauDebloque,
  reussitesManquantes,
  enregistrerResultat,
  etatStickers,
  etoilesAvantSticker,
  medailles,
  etoilesDuPalier,
  enregistrerColoriage,
  reinitialiser,
  questionParent,
  reponseParentJuste,
  impressionReserveeAdulte,
  STICKERS_PAR_SERIE,
  ETOILES_PAR_MEDAILLE,
} from "./moteur/progression.js";
import { scenePourSerie, svgDessin } from "./donnees/dessins.js";
import { genererAddition, genererSoustraction } from "./matieres/calcul.js";
import { genererLettre } from "./matieres/lettres.js";
import { genererChiffre } from "./matieres/chiffres.js";
import { genererMot } from "./matieres/mots.js";
import { genererPhrase } from "./matieres/phrases.js";
import { genererAnglais } from "./matieres/anglais.js";
import { genererDictee } from "./matieres/dictee.js";
import { genererHeure } from "./matieres/heure.js";
import { genererForme } from "./matieres/formes.js";
import { genererCalendrier } from "./matieres/calendrier.js";
import { creerPartie, toucherCarte, cacherRatees } from "./moteur/memory.js";
import {
  LARGEUR as LARGEUR_PUZZLE,
  HAUTEUR as HAUTEUR_PUZZLE,
  PIECES_POUR_DEBLOQUER,
  creerPuzzle,
  cadrePiece,
  cheminPiece,
  caseSousPoint,
  deposerPiece,
  tirerScene,
} from "./moteur/puzzle.js";
import { SCENES_PUZZLE, nomScene } from "./donnees/puzzle.js";
import {
  chargerMemoire,
  sauvegarderMemoire,
  effacerMemoire,
  motsDuNiveau,
  tirerMot,
  noterResultat,
  choisirMecanique,
  creerExercice,
  repondreExercice,
  reussiDuPremierCoup,
  completerMot,
} from "./moteur/lecture-mots.js";
import { NIVEAUX_LECTURE, MOTS_POUR_DEBLOQUER } from "./donnees/lecture-mots.js";
import { lire, arreterLecture } from "./voix.js";
import { sonBravo, sonErreur } from "./son.js";
import {
  activerHorsConnexion,
  preparerInstallation,
  chercherMiseAJour,
  versionInstallee,
} from "./installation.js";
import { creerCiel } from "./ciel.js";
import { montrerFond } from "./fonds.js";
import { creerCadrePouki } from "./jeu-pouki.js";
import { entrerPleinEcran, sortirPleinEcran } from "./plein-ecran.js";
import {
  charger as chargerTempsJeu,
  sauvegarder as sauvegarderTempsJeu,
  reinitialiser as reinitialiserTempsJeu,
  ajouterMinutes,
  changerPlafond,
  secondesJouables,
  raisonArret,
  consommer,
  formaterChrono,
  formaterMinutes,
  nouvelleSerie,
  compterExercice,
  minutesDessinGagne,
} from "./moteur/temps-jeu.js";
import {
  EXERCICES_PAR_SERIE,
  MINUTES_SERIE_TERMINEE,
  MINUTES_SERIE_PARFAITE,
  MINUTES_DESSIN_GAGNE,
  CHOIX_PLAFOND,
  CHOIX_OFFRIR,
  ALERTE_FIN_SECONDES,
} from "./moteur/reglages-jeu.js";

// Liste des matières : nom affiché, icône (emoji), couleur de la tuile
// et "generer" = la fonction qui fabrique une question,
// ou "jeu" pour un jeu à part (memory). Sans les deux : pas encore prête.
const MATIERES = [
  { id: "lettres", nom: "Lettres", icone: "🔤", couleur: "#e74c3c", generer: genererLettre },
  { id: "chiffres", nom: "Chiffres", icone: "🔢", couleur: "#e67e22", generer: genererChiffre },
  { id: "mots", nom: "Mots", icone: "📖", couleur: "#d4a20b", generer: genererMot },
  // Jeu « Lis les mots » : 3 mécaniques mélangées, jamais deux fois le même mot.
  {
    id: "lecture-mots",
    nom: "Lis les mots",
    icone: "📚",
    couleur: "#e17055",
    jeu: "lecture",
    seuil: MOTS_POUR_DEBLOQUER,
    detailNiveaux: { 1: "2 syllabes", 2: "3 syllabes", 3: "4 syllabes" },
  },
  { id: "phrases", nom: "Phrases", icone: "✏️", couleur: "#2ecc71", generer: genererPhrase },
  { id: "additions", nom: "Additions", icone: "➕", couleur: "#1abc9c", generer: genererAddition },
  { id: "soustractions", nom: "Soustractions", icone: "➖", couleur: "#3498db", generer: genererSoustraction },
  { id: "anglais", nom: "Anglais", icone: "🇬🇧", couleur: "#9b59b6", generer: genererAnglais },
  { id: "memory", nom: "Memory", icone: "🃏", couleur: "#e84393", jeu: "memory" },
  // Puzzle : une image d'animal (ou de dinosaure) dans son paysage, avec son nom à lire.
  {
    id: "puzzle",
    nom: "Puzzle",
    icone: "🧩",
    couleur: "#b5651d",
    jeu: "puzzle",
    seuil: PIECES_POUR_DEBLOQUER,
    unite: ["pièce bien placée", "pièces bien placées"],
    detailNiveaux: { 1: "6 pièces", 2: "9 pièces", 3: "12 pièces" },
  },
  { id: "dictee", nom: "Dictée", icone: "👂", couleur: "#16a085", generer: genererDictee },
  { id: "heure", nom: "L'heure", icone: "🕒", couleur: "#d35400", generer: genererHeure, ciel: true },
  { id: "formes", nom: "Formes", icone: "🔺", couleur: "#2980b9", generer: genererForme },
  { id: "calendrier", nom: "Jours et mois", icone: "📅", couleur: "#8e44ad", generer: genererCalendrier },
];

const NIVEAUX = [
  { numero: 1, nom: "Niveau 1 🐣", couleur: "#2ecc71" },
  { numero: 2, nom: "Niveau 2 🐥", couleur: "#f39c12" },
  { numero: 3, nom: "Niveau 3 🦅", couleur: "#e74c3c" },
];

const BRAVOS = ["Bravo !", "Super !", "Génial !", "Excellent !", "Trop fort !"];

// Raccourci pour trouver un élément de la page par son id.
const $ = (id) => document.getElementById(id);

// Progression enregistrée sur l'appareil (localStorage = petit espace de
// stockage du navigateur, propre à cet appareil, qui survit à la fermeture).
let progression = charger(window.localStorage);

// Temps de jeu gagné (récompense « Jeu »), lui aussi gardé sur l'appareil.
let tempsJeu = chargerTempsJeu(window.localStorage);
// Série d'exercices en cours (EXERCICES_PAR_SERIE exercices = des minutes de jeu).
let serieEnCours = nouvelleSerie();

// État de la partie en cours.
let matiereEnCours = null;
let niveauEnCours = 1;
let questionSuivante = null; // fonction qui donne la prochaine question
let question = null; // question affichée
let minuteur = null; // délai en attente (passage à la question suivante, déblocage)

// Ciel animé (L'heure) : fabriqué la première fois qu'on en a besoin.
let ciel = null;

// Fond animé de l'activité (lettres, boulier...) ; null = pas de fond (accueil, L'heure).
function choisirFond(id) {
  montrerFond($("fond"), id);
}

function montrerCiel(oui) {
  document.body.classList.toggle("avec-ciel", oui);
  $("ciel").hidden = !oui;
  if (oui) {
    ciel ??= creerCiel($("ciel"));
    ciel.demarrer(); // chaque partie commence la nuit, avant le lever du soleil
  } else if (ciel) {
    ciel.arreter();
  }
}

// ---------- Navigation entre les écrans ----------

// Vrai quand on a ajouté une étape dans l'historique du navigateur en quittant
// l'accueil : le geste ou le bouton « retour » du téléphone ramène alors à
// l'accueil au lieu de fermer l'appli.
let etapeHistorique = false;

function afficherEcran(id) {
  for (const ecran of document.querySelectorAll("main > section")) {
    ecran.hidden = ecran.id !== id;
  }
  // Plus rien de prêt à imprimer quand on change d'écran (menu du navigateur).
  $("impression").innerHTML = "";
  // Flèche retour et maison en haut : partout sauf sur l'accueil.
  const surAccueil = id === "ecran-accueil";
  $("navigation").hidden = surAccueil;
  // Petit écran : le titre laisse sa place aux boutons (voir styles.css).
  document.querySelector(".entete").classList.toggle("avec-navigation", !surAccueil);
  window.scrollTo(0, 0); // chaque écran commence en haut
  if (id !== "ecran-accueil" && !etapeHistorique) {
    history.pushState({ supercp: "activite" }, "");
    etapeHistorique = true;
  }
  // Retour à l'accueil avec une nouvelle version en attente : on recharge,
  // après le « retour » dans l'historique que fait retourAccueil.
  if (surAccueil) setTimeout(rechargerSiNouvelleVersion, 300);
}

// Arrête ce qui tourne encore dans une partie : délai, ciel, voix.
function quitterPartie() {
  clearTimeout(minuteur);
  lacherPiece(); // une pièce de puzzle tenue au doigt retourne dans le bac
  fermerJeu();
  montrerCiel(false);
  arreterLecture(); // ne lève jamais d'erreur
}

function retourAccueil() {
  // D'abord afficher l'accueil : même si la suite échoue sur un appareil,
  // l'enfant revient bien à l'accueil.
  afficherEcran("ecran-accueil");
  quitterPartie();
  choisirFond(null);
  // On retire l'étape ajoutée dans l'historique, pour que le « retour »
  // du téléphone, depuis l'accueil, se comporte normalement.
  if (etapeHistorique) {
    etapeHistorique = false;
    history.back();
  }
}

// L'écran d'avant de chaque écran (les autres reviennent à l'accueil).
// jeu ou memory -> choix du niveau ; dessin -> album ; le reste -> accueil.
function retourArriere() {
  const ecran = document.querySelector("main > section:not([hidden])")?.id;
  const ecransDePartie = ["ecran-jeu", "ecran-memory", "ecran-lecture", "ecran-puzzle"];
  if (ecransDePartie.includes(ecran) && matiereEnCours) {
    quitterPartie();
    afficherNiveaux(matiereEnCours); // niveaux à jour (un niveau a pu s'ouvrir)
  } else if (ecran === "ecran-dessin") {
    afficherAlbum();
  } else if (ecran === "ecran-pouki-jeu") {
    afficherEcranPouki(); // le jeu se ferme, le temps restant est gardé
  } else {
    retourAccueil();
  }
}

$("bouton-retour").addEventListener("click", retourArriere);
$("bouton-accueil").addEventListener("click", retourAccueil);

// Geste ou bouton « retour » du téléphone : même effet que la flèche.
// Si on n'est pas encore à l'accueil, afficherEcran remet une étape dans
// l'historique (etapeHistorique vient de passer à false), pour que le geste
// suivant fonctionne aussi.
// Pendant le jeu Pouki, le « retour » du téléphone ne fait rien (au plus,
// il quitte le plein écran) : un appui par accident ne coupe pas la partie.
// Pour sortir : la flèche ou la maison de l'en-tête, ou la porte du jeu.
window.addEventListener("popstate", () => {
  etapeHistorique = false;
  if (!$("ecran-accueil").hidden) return;
  if (cadrePouki.ouvert()) {
    history.pushState({ supercp: "activite" }, "");
    etapeHistorique = true;
    return;
  }
  retourArriere();
});

// ---------- Écran d'accueil ----------

for (const matiere of MATIERES) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "tuile";
  bouton.style.background = matiere.couleur;
  // aria-hidden : l'icône décorative n'est pas lue par les lecteurs d'écran.
  bouton.innerHTML = `<span class="icone" aria-hidden="true">${matiere.icone}</span>${matiere.nom}`;
  bouton.addEventListener("click", () => afficherNiveaux(matiere));
  $("matieres").appendChild(bouton);
}

$("bouton-album").addEventListener("click", afficherAlbum);
$("bouton-jeu").addEventListener("click", () => afficherEcranPouki());

// ---------- Choix du niveau ----------

function afficherNiveaux(matiere) {
  $("titre-niveaux").textContent = `${matiere.icone} ${matiere.nom} : choisis ton niveau`;
  const zone = $("niveaux");
  zone.innerHTML = ""; // vide les boutons de la matière précédente
  for (const niveau of NIVEAUX) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "tuile";
    const ouvert = niveauDebloque(progression, matiere.id, niveau.numero, matiere.seuil);
    const detail = matiere.detailNiveaux?.[niveau.numero];
    if (ouvert) {
      bouton.style.background = niveau.couleur;
      bouton.textContent = detail ? `${niveau.nom} : ${detail}` : niveau.nom;
      bouton.addEventListener("click", () => demarrer(matiere, niveau.numero));
    } else {
      // Niveau verrouillé : on explique combien de bonnes réponses il manque.
      const manque = reussitesManquantes(progression, matiere.id, niveau.numero, matiere.seuil);
      bouton.classList.add("verrouille");
      bouton.disabled = true;
      const [un, plusieurs] = matiere.unite ?? ["bonne réponse", "bonnes réponses"];
      bouton.textContent = `🔒 ${niveau.nom} : encore ${manque} ${manque > 1 ? plusieurs : un} au niveau ${niveau.numero - 1}`;
    }
    zone.appendChild(bouton);
  }
  // L'heure n'a pas de fond : son ciel n'apparaît qu'une fois la partie lancée.
  choisirFond(matiere.ciel ? null : matiere.id);
  afficherEcran("ecran-niveaux");
}

// ---------- Jeu ----------

function demarrer(matiere, niveau) {
  matiereEnCours = matiere;
  niveauEnCours = niveau;
  // Nouvelle série d'exercices (pas de série « parfaite » au memory ni au puzzle :
  // y essayer fait partie du jeu).
  serieEnCours = nouvelleSerie(matiere.jeu !== "memory" && matiere.jeu !== "puzzle");
  if (matiere.jeu === "memory") {
    demarrerMemory(niveau);
    return;
  }
  if (matiere.jeu === "lecture") {
    demarrerLecture(niveau);
    return;
  }
  if (matiere.jeu === "puzzle") {
    demarrerPuzzle(niveau);
    return;
  }
  // sansRepetition : jamais deux fois la même question de suite.
  questionSuivante = sansRepetition(() => matiere.generer(niveau));
  choisirFond(matiere.ciel ? null : matiere.id);
  montrerCiel(Boolean(matiere.ciel));
  afficherEcran("ecran-jeu");
  poserQuestion();
}

function poserQuestion() {
  question = questionSuivante();
  $("consigne-jeu").textContent = question.consigne;
  $("enonce").textContent = question.enonce;
  $("enonce").hidden = question.enonce === "";
  // Dessin (horloge, forme) : SVG fabriqué par l'appli elle-même, donc sans risque.
  $("illustration").innerHTML = question.illustration;
  $("illustration").hidden = question.illustration === "";
  $("message-jeu").textContent = "";
  const zone = $("reponses");
  zone.innerHTML = "";
  zone.classList.remove("bloquee");
  // Réponses longues (des mots) : police plus petite pour tenir dans le bouton.
  // (sauf si les boutons montrent des dessins, comme les carrés de couleur)
  const reponsesLongues = !question.dessins && question.choix.some((c) => String(c).length > 3);
  // Des phrases entières : une seule colonne pour qu'elles restent lisibles.
  zone.classList.toggle("reponses-phrases", !question.dessins && question.choix.some((c) => String(c).length > 12));
  for (const choix of question.choix) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = reponsesLongues ? "reponse reponse-mot" : "reponse";
    if (question.dessins) {
      // Dessin SVG fabriqué par l'appli elle-même (pas par l'utilisateur), donc sans risque.
      bouton.innerHTML = question.dessins[choix];
    } else {
      bouton.textContent = choix;
    }
    bouton.dataset.valeur = String(choix); // garde la valeur pour la retrouver plus tard
    bouton.addEventListener("click", () => cliquer(choix, bouton));
    zone.appendChild(bouton);
  }
  lire(question.aLire, question.langue);
  // L'heure : le ciel avance jusqu'au moment de la journée de la question.
  if (ciel && !$("ciel").hidden && question.moment !== undefined) ciel.allerA(question.moment);
}

function boutonsReponse() {
  return [...$("reponses").querySelectorAll(".reponse")];
}

function afficherEtoiles() {
  const score = document.querySelector(".score");
  // Les médailles n'apparaissent qu'à partir de la première (100 étoiles).
  const nbMedailles = medailles(progression);
  $("score-medailles").hidden = nbMedailles === 0;
  $("medailles").textContent = nbMedailles;
  $("etoiles").textContent = etoilesDuPalier(progression);
  $("total-stickers").textContent = etatStickers(progression).total;
  // Relance l'animation : on retire la classe, on force le navigateur
  // à recalculer (offsetWidth), puis on la remet.
  score.classList.remove("change");
  void score.offsetWidth;
  score.classList.add("change");
}

// Met à jour la progression, l'enregistre sur l'appareil, puis fête ce qui est gagné.
function enregistrer(resultat) {
  const gain = enregistrerResultat(progression, matiereEnCours.id, niveauEnCours, resultat, 3, matiereEnCours.seuil);
  progression = gain.etat;
  sauvegarder(window.localStorage, progression);
  afficherEtoiles();
  if (gain.nouvelleMedaille) {
    feter("🏅", `${ETOILES_PAR_MEDAILLE} étoiles : une médaille ! Les étoiles repartent de zéro.`);
  }
  if (gain.nouveauSticker) {
    const { serie, rang } = gain.nouveauSticker;
    feter(scenePourSerie(serie).elements[rang].sticker, "Nouveau sticker pour ton album !");
  }
  if (gain.nouveauDessin !== null) {
    feter("🎨", `Bravo ! Tu as gagné le dessin « ${scenePourSerie(gain.nouveauDessin).titre} » ! Va le voir dans ton album.`);
  }
  if (gain.niveauDebloque) feter("🔓", `Bravo ! Le niveau ${gain.niveauDebloque} est débloqué !`);

  // Temps de jeu : une série d'exercices terminée, un dessin gagné.
  const serie = compterExercice(serieEnCours, resultat.type);
  serieEnCours = serie.serie;
  if (serie.minutes > 0) {
    gagnerTempsJeu(serie.minutes, serie.parfaite ? "Série parfaite !" : "Série terminée !");
  }
  if (gain.nouveauDessin !== null) gagnerTempsJeu(minutesDessinGagne(), "Dessin gagné !");
}

// Réponse trouvée ou montrée : affiche l'énoncé complet s'il y en a un (ex. la phrase sans trou).
function montrerReponseTrouvee() {
  if (question.enonceTrouve) $("enonce").textContent = question.enonceTrouve;
}

/**
 * Passe à la question suivante quand la lecture est finie, et au plus tôt
 * après "delaiMin" ms. La lecture finit toujours (même si la voix est en panne).
 * Rien ne se passe si l'enfant a quitté le jeu ou changé de question entre-temps.
 */
function questionSuivanteApres(lecture, delaiMin) {
  const enCours = question;
  const attente = new Promise((fini) => {
    minuteur = setTimeout(fini, delaiMin);
  });
  Promise.all([lecture, attente]).then(() => {
    if (question === enCours && !$("ecran-jeu").hidden) poserQuestion();
  });
}

function cliquer(choix, bouton) {
  const resultat = repondre(question, choix);
  if (resultat.type === "ignore") return; // clic refusé par l'anti-triche

  enregistrer(resultat);

  if (resultat.type === "bonne") {
    bouton.classList.add("juste");
    for (const b of boutonsReponse()) b.disabled = true;
    const bravo = BRAVOS[Math.floor(Math.random() * BRAVOS.length)];
    $("message-jeu").textContent = `${bravo} ⭐`;
    sonBravo();
    montrerReponseTrouvee();
    questionSuivanteApres(lire([bravo, question.aLireTrouve]), 1500);
    return;
  }

  // Mauvaise réponse : ce bouton est grisé pour de bon.
  bouton.classList.add("fausse");
  bouton.disabled = true;
  sonErreur();

  if (resultat.type === "revelee") {
    // 2e erreur : on montre la bonne réponse, puis question suivante.
    for (const b of boutonsReponse()) {
      b.disabled = true;
      if (b.dataset.valeur === String(question.bonneReponse)) b.classList.add("juste");
    }
    // Avec des dessins, le nom de la réponse (ex. "orange") n'est pas à l'écran : on montre le bouton vert.
    const texte = question.dessins
      ? "La bonne réponse est en vert."
      : `La bonne réponse était ${question.bonneReponse}.`;
    // À l'oral, on dit le nom de la réponse (ex. "i grec" et pas "Y", que la voix lit "i").
    const texteLu = question.dessins ? texte : `La bonne réponse était ${question.reponseALire}.`;
    $("message-jeu").textContent = texte;
    montrerReponseTrouvee();
    questionSuivanteApres(lire([texteLu, question.aLireTrouve]), 3000);
    return;
  }

  // 1re erreur : message doux et blocage de tous les boutons pendant 1 seconde.
  $("message-jeu").textContent = "Presque ! Essaie encore.";
  lire("Presque ! Essaie encore.");
  const zone = $("reponses");
  zone.classList.add("bloquee");
  for (const b of boutonsReponse()) b.disabled = true;
  minuteur = setTimeout(() => {
    zone.classList.remove("bloquee");
    for (const b of boutonsReponse()) {
      b.disabled = question.desactives.has(b.dataset.valeur);
    }
  }, DELAI_BLOCAGE_MS);
}

// Réécouter : plus lentement, pour bien entendre chaque son.
$("ecouter").addEventListener("click", () => lire(question.aLire, question.langue, true));

// ---------- Lis les mots ----------
// Trois mécaniques mélangées (voir moteur/lecture-mots.js). Les mots vus sont
// retenus sur l'appareil : jamais deux fois le même mot avant d'avoir tout vu.
// Une erreur ne retire jamais d'étoile.

let memoireLecture = chargerMemoire(window.localStorage);
let motsLecture = []; // mots du niveau en cours
const tousMotsLecture = Object.keys(NIVEAUX_LECTURE).flatMap((n) => motsDuNiveau(NIVEAUX_LECTURE, n));
let exercice = null; // mot affiché
let mecaniquePrecedente = null;

function demarrerLecture(niveau) {
  motsLecture = motsDuNiveau(NIVEAUX_LECTURE, niveau);
  mecaniquePrecedente = null;
  choisirFond(matiereEnCours.id);
  afficherEcran("ecran-lecture");
  poserMotLecture();
}

function poserMotLecture() {
  const tirage = tirerMot(memoireLecture, niveauEnCours, motsLecture);
  memoireLecture = tirage.memoire;
  sauvegarderMemoire(window.localStorage, memoireLecture);
  if (tirage.nouveauTour) {
    feter("🏆", "Bravo ! Tu as lu tous les mots de ce niveau ! On recommence avec les mots à revoir.");
  }
  const mecanique = choisirMecanique(tirage.mot, mecaniquePrecedente);
  mecaniquePrecedente = mecanique;
  exercice = creerExercice(tirage.mot, mecanique, motsLecture, { tousLesMots: tousMotsLecture });

  $("lecture-consigne").textContent = exercice.consigne;
  $("lecture-message").textContent = "";
  const enonce = $("lecture-enonce");
  // Image : le mot écrit ; écouter : le haut-parleur ; reconstituer : l'image du mot s'il y en a une.
  enonce.textContent = { image: exercice.mot, ecouter: "🔊", reconstituer: exercice.image }[mecanique];
  enonce.hidden = enonce.textContent === "";
  enonce.classList.toggle("lecture-mot", mecanique === "image");
  $("lecture-cases").hidden = mecanique !== "reconstituer";

  const zone = $("lecture-choix");
  zone.innerHTML = "";
  zone.classList.remove("bloquee");
  zone.dataset.mecanique = mecanique;
  const boutons = mecanique === "reconstituer"
    ? exercice.pieces.map((p) => ({ valeur: p.id, texte: p.texte }))
    : exercice.question.choix.map((c) => ({ valeur: c, texte: c }));
  for (const { valeur, texte } of boutons) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "reponse";
    bouton.textContent = texte;
    bouton.dataset.valeur = String(valeur);
    bouton.addEventListener("click", () => toucherLecture(valeur, bouton));
    zone.appendChild(bouton);
  }
  afficherCases();
  lire(exercice.aLire);
}

// Les cases du mot à reconstituer : une par syllabe, remplies dans l'ordre.
function afficherCases() {
  const zone = $("lecture-cases");
  zone.innerHTML = "";
  if (exercice.mecanique !== "reconstituer") return;
  exercice.syllabes.forEach((_, i) => {
    const caseMot = document.createElement("span");
    const id = exercice.posees[i];
    caseMot.className = id === undefined ? "lecture-case" : "lecture-case remplie";
    caseMot.textContent = id === undefined ? "" : exercice.pieces.find((p) => p.id === id).texte;
    zone.appendChild(caseMot);
  });
}

function boutonsLecture() {
  return [...$("lecture-choix").querySelectorAll(".reponse")];
}

// Le bouton est-il encore utilisable (syllabe pas encore posée, réponse pas déjà fausse) ?
function boutonLibre(bouton) {
  if (exercice.mecanique === "reconstituer") {
    return !exercice.posees.includes(Number(bouton.dataset.valeur));
  }
  return !exercice.question.desactives.has(bouton.dataset.valeur);
}

function motSuivantApres(lecture, delaiMin) {
  const enCours = exercice;
  const attente = new Promise((fini) => {
    minuteur = setTimeout(fini, delaiMin);
  });
  Promise.all([lecture, attente]).then(() => {
    if (exercice === enCours && !$("ecran-lecture").hidden) poserMotLecture();
  });
}

function finirMot(premierCoup) {
  memoireLecture = noterResultat(memoireLecture, niveauEnCours, exercice.mot, premierCoup);
  sauvegarderMemoire(window.localStorage, memoireLecture);
  for (const b of boutonsLecture()) b.disabled = true;
}

function toucherLecture(valeur, bouton) {
  const resultat = repondreExercice(exercice, valeur);
  if (resultat.type === "ignore") return;

  if (resultat.type === "syllabe") {
    bouton.disabled = true;
    bouton.classList.add("posee");
    afficherCases();
    return;
  }

  enregistrer(resultat); // étoiles, stickers, niveaux, série du temps de jeu

  if (resultat.type === "bonne") {
    finirMot(reussiDuPremierCoup(exercice));
    if (exercice.mecanique === "reconstituer") {
      bouton.classList.add("posee");
      afficherCases();
      $("lecture-cases").classList.add("gagne");
      setTimeout(() => $("lecture-cases").classList.remove("gagne"), 600);
    } else {
      bouton.classList.add("juste");
    }
    if (exercice.mecanique === "ecouter") $("lecture-enonce").textContent = exercice.mot;
    const bravo = BRAVOS[Math.floor(Math.random() * BRAVOS.length)];
    $("lecture-message").textContent = `${bravo} ⭐`;
    sonBravo();
    motSuivantApres(lire([bravo, exercice.mot]), 1500);
    return;
  }

  sonErreur();

  if (resultat.type === "revelee") {
    // 2e erreur : on montre le mot, sans retirer d'étoile.
    finirMot(false);
    if (exercice.mecanique === "reconstituer") {
      completerMot(exercice);
      afficherCases();
    } else {
      bouton.classList.add("fausse");
      for (const b of boutonsLecture()) {
        if (b.dataset.valeur === String(exercice.question.bonneReponse)) b.classList.add("juste");
      }
    }
    if (exercice.mecanique === "ecouter") $("lecture-enonce").textContent = exercice.mot;
    const texte = exercice.mecanique === "image" ? "La bonne image est en vert." : `Le mot était « ${exercice.mot} ».`;
    $("lecture-message").textContent = texte;
    motSuivantApres(lire(`Ce n'est pas grave. Le mot était ${exercice.mot}.`), 3000);
    return;
  }

  // 1re erreur : message doux, aucune étoile perdue, boutons bloqués 1 seconde.
  if (exercice.mecanique === "reconstituer") {
    // La syllabe servira plus tard : elle tremble mais reste utilisable.
    bouton.classList.add("secoue");
    setTimeout(() => bouton.classList.remove("secoue"), 400);
  } else {
    bouton.classList.add("fausse");
  }
  const doux = exercice.mecanique === "reconstituer" ? "Presque ! Quelle syllabe vient ensuite ?" : "Presque ! Essaie encore.";
  $("lecture-message").textContent = doux;
  lire(doux);
  const zone = $("lecture-choix");
  zone.classList.add("bloquee");
  for (const b of boutonsLecture()) b.disabled = true;
  minuteur = setTimeout(() => {
    zone.classList.remove("bloquee");
    for (const b of boutonsLecture()) b.disabled = !boutonLibre(b);
  }, DELAI_BLOCAGE_MS);
}

// Réécouter, plus lentement : la consigne, ou le mot pour « Écoute et choisis ».
$("lecture-ecouter").addEventListener("click", () => {
  if (exercice) lire(exercice.aLire, "fr-FR", true);
});

// ---------- Memory ----------

let partie = null;

function demarrerMemory(niveau) {
  partie = creerPartie(niveau);
  const zone = $("cartes");
  zone.innerHTML = "";
  // Nombre de colonnes : 3 pour 6 ou 12 cartes, 4 pour 16 cartes.
  zone.style.setProperty("--colonnes", partie.cartes.length === 16 ? 4 : 3);
  partie.cartes.forEach((carte, position) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "carte";
    bouton.setAttribute("aria-label", `Carte ${position + 1}`);
    bouton.addEventListener("click", () => toucher(position));
    zone.appendChild(bouton);
  });
  $("message-memory").textContent = "";
  afficherCartes();
  afficherEcran("ecran-memory");
  lire("Retrouve les paires d'images identiques.");
}

// Redessine les cartes d'après l'état de la partie.
function afficherCartes() {
  [...$("cartes").children].forEach((bouton, i) => {
    const carte = partie.cartes[i];
    const montree = carte.visible || carte.trouvee;
    bouton.textContent = montree ? carte.image : "?"; // dos de la carte
    bouton.classList.toggle("retournee", montree);
    bouton.classList.toggle("trouvee", carte.trouvee);
  });
}

function toucher(position) {
  const resultat = toucherCarte(partie, position);
  if (resultat.type === "ignore") return;
  afficherCartes();

  if (resultat.type === "ratee") {
    sonErreur();
    $("message-memory").textContent = "Pas pareil… Mémorise bien !";
    // Après 1 seconde, les deux cartes se retournent.
    clearTimeout(minuteur);
    minuteur = setTimeout(() => {
      cacherRatees(partie);
      afficherCartes();
    }, DELAI_BLOCAGE_MS);
    return;
  }
  if (resultat.type === "paire" || resultat.type === "finie") {
    sonBravo();
    enregistrer({ type: "bonne", etoiles: resultat.etoiles });
    $("message-memory").textContent = "Une paire ! ⭐";
  }
  if (resultat.type === "finie") {
    const texte = `Bravo, tu as tout trouvé en ${partie.coups} coups !`;
    $("message-memory").textContent = `🎉 ${texte}`;
    lire(texte);
    minuteur = setTimeout(() => demarrerMemory(niveauEnCours), 3500);
  }
}

// ---------- Puzzle ----------
// L'image est dessinée une seule fois (un <symbol> SVG), puis chaque pièce la
// réutilise, découpée par son contour à encoches (clipPath). Les pièces se
// glissent au doigt, au stylet ou à la souris (événements "pointer"). On peut
// aussi toucher une pièce puis toucher sa case (ou utiliser le clavier).

let puzzle = null; // état du puzzle en cours (voir moteur/puzzle.js)
let scenePuzzle = null; // l'image en cours
const scenesRecentes = []; // identifiants des dernières images, pour varier
let pieceChoisie = null; // pièce touchée, en attente de sa case
let glisse = null; // pièce en train d'être glissée

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

function demarrerPuzzle(niveau) {
  lacherPiece();
  puzzle = creerPuzzle(niveau);
  scenePuzzle = tirerScene(SCENES_PUZZLE, scenesRecentes);
  scenesRecentes.push(scenePuzzle.id);
  if (scenesRecentes.length > 10) scenesRecentes.shift();
  pieceChoisie = null;

  // Le nom : article en gris, puis les syllabes de deux couleurs.
  const nom = $("puzzle-nom");
  nom.innerHTML = "";
  const article = document.createElement("span");
  article.className = "puzzle-article";
  article.textContent = scenePuzzle.article;
  nom.append(article, scenePuzzle.article.endsWith("'") ? "" : " ");
  for (const syllabe of scenePuzzle.syllabes) {
    const morceau = document.createElement("span");
    morceau.className = "puzzle-syllabe";
    morceau.textContent = syllabe;
    nom.appendChild(morceau);
  }
  nom.setAttribute("aria-label", nomScene(scenePuzzle));

  dessinerPlateau();
  dessinerBac();
  $("puzzle-plateau").classList.remove("fini");
  $("puzzle-zone").classList.remove("fini");
  $("puzzle-suivant").hidden = true;
  $("puzzle-consigne").textContent = "Remets les pièces à leur place\u00a0!";
  $("puzzle-message").textContent = "";
  afficherEcran("ecran-puzzle");
  ajusterPuzzle();
  lire("Remets les pièces à leur place !");
}

/** Une pièce en SVG : l'image, découpée par le contour de la pièce. */
function svgPiece(k) {
  const c = cadrePiece(puzzle, k);
  const d = cheminPiece(puzzle, k);
  return (
    `<svg ${SVG_NS} viewBox="${c.x} ${c.y} ${c.l} ${c.h}" aria-hidden="true" focusable="false">` +
    `<clipPath id="puzzle-decoupe-${k}"><path d="${d}"/></clipPath>` +
    `<use href="#puzzle-image" width="${LARGEUR_PUZZLE}" height="${HAUTEUR_PUZZLE}" clip-path="url(#puzzle-decoupe-${k})"/>` +
    `<path class="puzzle-contour" d="${d}"/></svg>`
  );
}

// Le plateau : l'image (cachée, réutilisée par les pièces), le modèle pâle au
// niveau 1, le contour des cases en pointillés, et une case à toucher par pièce.
function dessinerPlateau() {
  const plateau = $("puzzle-plateau");
  const vue = `viewBox="0 0 ${LARGEUR_PUZZLE} ${HAUTEUR_PUZZLE}"`;
  const image = `<use href="#puzzle-image" width="${LARGEUR_PUZZLE}" height="${HAUTEUR_PUZZLE}"/>`;
  const nombre = puzzle.colonnes * puzzle.lignes;
  const contours = Array.from({ length: nombre }, (_, k) => `<path d="${cheminPiece(puzzle, k)}"/>`).join("");
  // Dessins fabriqués par l'appli elle-même (aucune donnée de l'utilisateur) : sans risque.
  plateau.innerHTML =
    `<svg ${SVG_NS} class="puzzle-source" aria-hidden="true" focusable="false">` +
    `<symbol id="puzzle-image" ${vue}>${scenePuzzle.dessin()}</symbol></svg>` +
    (puzzle.niveau === 1 ? `<svg ${SVG_NS} class="puzzle-guide" ${vue} aria-hidden="true" focusable="false">${image}</svg>` : "") +
    `<svg ${SVG_NS} class="puzzle-cases" ${vue} aria-hidden="true" focusable="false">${contours}</svg>` +
    `<div class="puzzle-poses"></div>` +
    `<svg ${SVG_NS} class="puzzle-complet" ${vue} aria-hidden="true" focusable="false">${image}</svg>`;
  plateau.style.setProperty("--colonnes", puzzle.colonnes);
  plateau.style.setProperty("--lignes", puzzle.lignes);
  // Les cases à toucher (après avoir choisi une pièce), dans l'ordre de lecture.
  const cases = document.createElement("div");
  cases.className = "puzzle-cibles";
  for (let k = 0; k < nombre; k++) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "puzzle-cible";
    const ligne = Math.floor(k / puzzle.colonnes) + 1;
    const colonne = (k % puzzle.colonnes) + 1;
    bouton.setAttribute("aria-label", `Case ligne ${ligne}, colonne ${colonne}`);
    bouton.addEventListener("click", () => {
      if (pieceChoisie !== null) essayerPiece(pieceChoisie, k);
    });
    cases.appendChild(bouton);
  }
  plateau.insertBefore(cases, plateau.querySelector(".puzzle-poses"));
}

// Les pièces encore à placer, dans l'ordre mélangé du moteur.
function dessinerBac() {
  const bac = $("puzzle-bac");
  bac.innerHTML = "";
  for (const k of puzzle.bac) {
    const c = cadrePiece(puzzle, k);
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "puzzle-piece";
    bouton.classList.toggle("choisie", k === pieceChoisie);
    bouton.dataset.piece = String(k);
    bouton.setAttribute("aria-label", `Pièce ${puzzle.bac.indexOf(k) + 1}`);
    // Taille : celle de la pièce sur l'image, réduite dans le bac (voir styles.css).
    bouton.style.setProperty("--fl", String(c.l / LARGEUR_PUZZLE));
    bouton.style.aspectRatio = `${c.l} / ${c.h}`;
    bouton.innerHTML = svgPiece(k);
    bouton.addEventListener("pointerdown", (e) => prendrePiece(e, k, bouton));
    // Clavier (Entrée, Espace) : choisir la pièce, puis choisir sa case.
    bouton.addEventListener("click", (e) => {
      if (e.detail === 0) choisirPiece(k);
    });
    bac.appendChild(bouton);
  }
}

function choisirPiece(k) {
  pieceChoisie = pieceChoisie === k ? null : k;
  for (const b of $("puzzle-bac").children) b.classList.toggle("choisie", Number(b.dataset.piece) === pieceChoisie);
  $("puzzle-plateau").classList.toggle("en-attente", pieceChoisie !== null);
}

// ----- Glisser une pièce -----

function prendrePiece(e, k, bouton) {
  if (glisse || !puzzle || e.button > 0) return;
  e.preventDefault(); // pas de sélection de texte ni de défilement
  glisse = { k, bouton, id: e.pointerId, x0: e.clientX, y0: e.clientY, bouge: false, dx: 0, dy: 0 };
  window.addEventListener("pointermove", deplacerPiece);
  window.addEventListener("pointerup", poserPieceGlissee);
  window.addEventListener("pointercancel", lacherPiece);
}

function deplacerPiece(e) {
  if (!glisse || e.pointerId !== glisse.id) return;
  const { bouton } = glisse;
  if (!glisse.bouge) {
    // Petit mouvement : c'est peut-être un simple toucher.
    if (Math.hypot(e.clientX - glisse.x0, e.clientY - glisse.y0) < 8) return;
    glisse.bouge = true;
    // La pièce prend sa vraie taille (celle de l'image) et suit le doigt.
    const avant = bouton.getBoundingClientRect();
    const largeur = $("puzzle-plateau").getBoundingClientRect().width * Number(bouton.style.getPropertyValue("--fl"));
    const hauteur = largeur * (avant.height / avant.width);
    // Le point tenu reste au même endroit de la pièce.
    glisse.dx = ((glisse.x0 - avant.left) / avant.width) * largeur;
    glisse.dy = ((glisse.y0 - avant.top) / avant.height) * hauteur;
    bouton.classList.add("glisse");
    bouton.style.width = `${largeur}px`;
    bouton.style.height = `${hauteur}px`;
  }
  bouton.style.left = `${e.clientX - glisse.dx}px`;
  bouton.style.top = `${e.clientY - glisse.dy}px`;
  // La case visée s'éclaire (sans dire si c'est la bonne).
  const visee = caseVisee(bouton);
  [...$("puzzle-plateau").querySelectorAll(".puzzle-cible")].forEach((c, i) => c.classList.toggle("survol", i === visee));
}

/** Case sous le centre de la pièce tenue (le centre de la pièce = le centre de sa case). */
function caseVisee(bouton) {
  const p = bouton.getBoundingClientRect();
  const r = $("puzzle-plateau").getBoundingClientRect();
  const x = ((p.left + p.width / 2 - r.left) / r.width) * LARGEUR_PUZZLE;
  const y = ((p.top + p.height / 2 - r.top) / r.height) * HAUTEUR_PUZZLE;
  return caseSousPoint(puzzle, x, y);
}

function poserPieceGlissee(e) {
  if (!glisse || e.pointerId !== glisse.id) return;
  const { k, bouton, bouge } = glisse;
  const visee = bouge ? caseVisee(bouton) : null;
  lacherPiece();
  if (!bouge) choisirPiece(k); // simple toucher : la pièce est choisie
  else essayerPiece(k, visee);
}

/** Arrête de suivre le doigt ; la pièce retourne à sa place dans le bac. */
function lacherPiece() {
  window.removeEventListener("pointermove", deplacerPiece);
  window.removeEventListener("pointerup", poserPieceGlissee);
  window.removeEventListener("pointercancel", lacherPiece);
  if (!glisse) return;
  const { bouton } = glisse;
  bouton.classList.remove("glisse");
  for (const prop of ["left", "top", "width", "height"]) bouton.style.removeProperty(prop);
  document.querySelectorAll(".puzzle-cible.survol").forEach((c) => c.classList.remove("survol"));
  glisse = null;
}

// ----- La pièce arrive sur une case -----

function essayerPiece(k, caseChoisie) {
  const resultat = deposerPiece(puzzle, k, caseChoisie);
  if (resultat.type === "ignore") return;
  if (resultat.type === "dehors" || resultat.type === "occupee") return; // retour au bac, sans reproche
  if (resultat.type === "mauvaise") {
    sonErreur();
    $("puzzle-message").textContent = "Pas ici… Regarde bien l'image !";
    const bouton = $("puzzle-bac").querySelector(`[data-piece="${k}"]`);
    bouton?.classList.remove("secoue");
    void bouton?.offsetWidth; // relance l'animation
    bouton?.classList.add("secoue");
    return;
  }
  // Bien placée : la pièce rejoint l'image.
  pieceChoisie = null;
  $("puzzle-plateau").classList.remove("en-attente");
  const c = cadrePiece(puzzle, k);
  const posee = document.createElement("div");
  posee.className = "puzzle-posee";
  posee.style.left = `${(c.x / LARGEUR_PUZZLE) * 100}%`;
  posee.style.top = `${(c.y / HAUTEUR_PUZZLE) * 100}%`;
  posee.style.width = `${(c.l / LARGEUR_PUZZLE) * 100}%`;
  posee.style.height = `${(c.h / HAUTEUR_PUZZLE) * 100}%`;
  posee.innerHTML = svgPiece(k);
  $("puzzle-plateau").querySelector(".puzzle-poses").appendChild(posee);
  $("puzzle-plateau").querySelectorAll(".puzzle-cible")[k].disabled = true;
  dessinerBac();
  sonBravo();
  enregistrer({ type: "bonne", etoiles: resultat.etoiles });
  $("puzzle-message").textContent = "Bien placée ! ⭐";
  if (resultat.type === "fini") finirPuzzle();
}

function finirPuzzle() {
  const nom = nomScene(scenePuzzle);
  $("puzzle-plateau").classList.add("fini"); // l'image entière apparaît, sans les traits
  $("puzzle-zone").classList.add("fini");
  $("puzzle-consigne").textContent = "🧩 Bravo, tu as fini le puzzle\u00a0!";
  const texte = `Bravo ! C'est ${nom} !`;
  $("puzzle-message").textContent = `🎉 ${texte}`;
  lire(texte);
  $("puzzle-suivant").hidden = false;
  $("puzzle-suivant").focus({ preventScroll: true });
}

$("puzzle-suivant").addEventListener("click", () => demarrerPuzzle(niveauEnCours));
$("puzzle-ecouter").addEventListener("click", () => {
  if (scenePuzzle) lire(nomScene(scenePuzzle), "fr-FR", true);
});

// Taille de l'image : la plus grande possible sans faire défiler l'écran
// (le bac et le nom doivent rester visibles). Recalculée quand l'écran tourne.
function ajusterPuzzle() {
  const ecran = $("ecran-puzzle");
  if (ecran.hidden || !puzzle) return;
  const zone = $("puzzle-zone");
  const paysage = window.matchMedia("(min-aspect-ratio: 1/1)").matches;
  const disponible = zone.parentElement.clientWidth;
  // Paysage : l'image tient dans la hauteur de l'écran (cadre blanc compris).
  const hauteurLibre = window.innerHeight - (zone.getBoundingClientRect().top + window.scrollY) - 24;
  let largeur = paysage ? Math.min(disponible * 0.6, (hauteurLibre * 4) / 3) : disponible;
  // D'abord des pièces un peu plus petites dans le bac, puis une image plus petite.
  let bac = 0.62;
  for (let essai = 0; essai < 16; essai++) {
    zone.style.setProperty("--puzzle-largeur", `${Math.floor(largeur)}px`);
    zone.style.setProperty("--puzzle-bac", String(bac));
    const bas = ecran.getBoundingClientRect().bottom + window.scrollY;
    if (bas <= window.innerHeight || largeur < 200) break;
    if (bac > 0.46) bac -= 0.08;
    else largeur *= 0.93;
  }
}

window.addEventListener("resize", () => {
  lacherPiece();
  ajusterPuzzle();
});

// ---------- Célébration (sticker gagné, niveau débloqué) ----------

function feter(image, texte) {
  const fete = document.createElement("div");
  fete.className = "fete";
  fete.setAttribute("role", "status");
  fete.innerHTML = `<span class="fete-image" aria-hidden="true">${image}</span><span>${texte}</span>`;
  // Toutes les célébrations vont dans une même zone : elles s'empilent sans se cacher.
  let zone = $("fetes");
  if (!zone) {
    zone = document.createElement("div");
    zone.id = "fetes";
    document.body.appendChild(zone);
  }
  zone.appendChild(fete);
  // La célébration disparaît toute seule après 2,5 secondes.
  setTimeout(() => fete.remove(), 2500);
}

// ---------- Album : stickers, dessin en cours, dessins gagnés ----------

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

function afficherAlbum() {
  const stickers = etatStickers(progression);
  const nbMedailles = medailles(progression);

  // Les totaux, bien visibles en haut de l'album.
  $("totaux").innerHTML = "";
  const totaux = [
    `📒 ${pluriel(stickers.total, "sticker")}`,
    `🎨 ${pluriel(stickers.serie, "dessin")}`,
    `🏅 ${pluriel(nbMedailles, "médaille")}`,
    `⭐ ${pluriel(progression.etoiles, "étoile")} en tout`,
  ];
  for (const texte of totaux) {
    const case_ = document.createElement("span");
    case_.className = "total";
    case_.textContent = texte;
    $("totaux").appendChild(case_);
  }

  // La série en cours et son dessin, qui se complète sticker après sticker.
  const scene = scenePourSerie(stickers.serie);
  $("titre-serie").textContent = `Dessin n° ${stickers.serie + 1} : ${scene.titre}`;
  // SVG fabriqué par l'appli elle-même (donnees/dessins.js), donc sans risque.
  $("dessin-en-cours").innerHTML = svgDessin(scene, stickers.dansSerie, STICKERS_PAR_SERIE);

  const zone = $("album");
  zone.innerHTML = "";
  scene.elements.slice(0, STICKERS_PAR_SERIE).forEach((element, i) => {
    const case_ = document.createElement("div");
    const gagne = i < stickers.dansSerie;
    case_.className = gagne ? "sticker" : "sticker cache";
    case_.textContent = gagne ? element.sticker : "?";
    case_.title = gagne ? element.nom : "";
    zone.appendChild(case_);
  });
  const prochain = etoilesAvantSticker(progression);
  const restants = STICKERS_PAR_SERIE - stickers.dansSerie;
  $("info-album").textContent =
    `Prochain sticker dans ${pluriel(prochain, "étoile")} ! ` +
    `Encore ${pluriel(restants, "sticker")} pour gagner ce dessin.`;

  // Les dessins déjà gagnés, en petit : on touche pour l'ouvrir.
  const galerie = $("galerie");
  galerie.innerHTML = "";
  for (let serie = 0; serie < stickers.serie; serie++) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "miniature";
    const titre = scenePourSerie(serie).titre;
    bouton.innerHTML = svgDessin(scenePourSerie(serie), STICKERS_PAR_SERIE, STICKERS_PAR_SERIE);
    const legende = document.createElement("span");
    legende.textContent = `n° ${serie + 1} : ${titre}`;
    bouton.appendChild(legende);
    poserCouleurs(bouton.querySelector("svg"), progression.coloriages[serie]);
    bouton.addEventListener("click", () => afficherDessin(serie));
    galerie.appendChild(bouton);
  }
  $("info-galerie").textContent =
    stickers.serie === 0 ? "Complète ta série de stickers pour gagner ton premier dessin !" : "";

  choisirFond("album");
  afficherEcran("ecran-album");
}

// ---------- Coloriage à l'écran ----------

const COULEURS = [
  "#e74c3c", "#ff7a59", "#f39c12", "#f1c40f", "#2ecc71", "#27ae60",
  "#74b9ff", "#2980b9", "#9b59b6", "#fd79a8", "#a0522d", "#7f8c8d",
  "#2d2a32", "#ffffff",
];

let dessinOuvert = null; // numéro du dessin gagné affiché (série)
let couleurChoisie = COULEURS[0];

// Les zones qu'on peut colorier, toujours dans le même ordre (pour les retrouver).
function zonesColoriables(svg) {
  return [...svg.querySelectorAll("path, circle, ellipse, rect")].filter(
    (forme) => !forme.classList.contains("trait") && !forme.classList.contains("plein"),
  );
}

function poserCouleurs(svg, couleurs = []) {
  zonesColoriables(svg).forEach((zone, i) => {
    zone.style.fill = couleurs[i] ?? "";
  });
}

function couleursDuDessin(svg) {
  return zonesColoriables(svg).map((zone) => zone.style.fill || null);
}

// La palette : un bouton rond par couleur (le blanc sert de gomme).
for (const couleur of COULEURS) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "couleur";
  bouton.style.background = couleur;
  bouton.setAttribute("role", "radio");
  bouton.setAttribute("aria-label", couleur === "#ffffff" ? "Gomme (blanc)" : `Couleur ${couleur}`);
  if (couleur === "#ffffff") bouton.textContent = "🧽";
  bouton.addEventListener("click", () => {
    couleurChoisie = couleur;
    for (const b of $("palette").children) b.setAttribute("aria-checked", String(b === bouton));
  });
  $("palette").appendChild(bouton);
}
$("palette").firstElementChild.setAttribute("aria-checked", "true");

function afficherDessin(serie) {
  dessinOuvert = serie;
  const scene = scenePourSerie(serie);
  $("titre-dessin").textContent = `🎨 ${scene.titre} : touche une zone pour la colorier`;
  $("coloriage").innerHTML = svgDessin(scene, STICKERS_PAR_SERIE, STICKERS_PAR_SERIE);
  poserCouleurs($("coloriage").querySelector("svg"), progression.coloriages[serie]);
  verrouImpression.fermer();
  afficherCadenas();
  afficherEcran("ecran-dessin");
}

// Un cadenas sur "Imprimer mon coloriage" dès qu'une zone est coloriée.
function afficherCadenas() {
  const verrouille = impressionReserveeAdulte(progression.coloriages[dessinOuvert]);
  $("imprimer-colorie").textContent = verrouille
    ? "🖨️ Imprimer mon coloriage 🔒"
    : "🖨️ Imprimer mon coloriage";
}

function enregistrerCouleurs() {
  const svg = $("coloriage").querySelector("svg");
  progression = enregistrerColoriage(progression, dessinOuvert, couleursDuDessin(svg));
  sauvegarder(window.localStorage, progression);
  afficherCadenas();
}

$("coloriage").addEventListener("click", (evenement) => {
  const svg = $("coloriage").querySelector("svg");
  const zone = evenement.target;
  if (!svg || !zonesColoriables(svg).includes(zone)) return;
  zone.style.fill = couleurChoisie === "#ffffff" ? "" : couleurChoisie;
  enregistrerCouleurs();
});

$("effacer-couleurs").addEventListener("click", () => {
  poserCouleurs($("coloriage").querySelector("svg"), []);
  enregistrerCouleurs();
});

// ---------- Impression A4 ----------
// On prépare une page à part (#impression), la seule visible à l'impression.
// Le bloc "impression-pivot" est tourné d'un quart de tour (voir styles.css)
// pour que le dessin paysage remplisse une feuille A4 portrait.

function imprimer(avecCouleurs) {
  const scene = scenePourSerie(dessinOuvert);
  const page = $("impression");
  page.innerHTML =
    `<div class="impression-pivot"><p class="impression-titre">${scene.titre}</p>` +
    svgDessin(scene, STICKERS_PAR_SERIE, STICKERS_PAR_SERIE) +
    "</div>";
  if (avecCouleurs) poserCouleurs(page.querySelector("svg"), progression.coloriages[dessinOuvert]);
  window.print();
}

// Le dessin vierge s'imprime librement ; un dessin colorié sur l'appareil
// demande d'abord la multiplication d'adulte (même verrou que l'effacement).
function demanderImpression(avecCouleurs) {
  if (impressionReserveeAdulte(progression.coloriages[dessinOuvert], avecCouleurs)) {
    verrouImpression.ouvrir();
    return;
  }
  imprimer(avecCouleurs);
}

const verrouImpression = creerVerrouAdulte({
  prefixe: "imprimer",
  messageErreur: "Ce n'est pas la bonne réponse. Demande à un adulte.",
  action: () => imprimer(true),
});

$("imprimer-vierge").addEventListener("click", () => demanderImpression(false));
$("imprimer-colorie").addEventListener("click", () => demanderImpression(true));

// Raccourci clavier Ctrl+P / Cmd+P (tablette avec clavier, ordinateur) :
// il passe par le même chemin que le bouton, donc par le verrou si besoin.
document.addEventListener("keydown", (evenement) => {
  if (!(evenement.ctrlKey || evenement.metaKey) || evenement.key.toLowerCase() !== "p") return;
  evenement.preventDefault();
  if (!$("ecran-dessin").hidden) demanderImpression(true);
});

afficherEtoiles();

// ---------- Verrou adulte ----------
// Une multiplication d'adulte (tables de 6 à 9) à résoudre avant une action
// réservée aux adultes. Sert à l'effacement et à l'impression d'un coloriage.
// Mauvaise réponse : nouvelle question, l'action n'a pas lieu.

function creerVerrouAdulte({ prefixe, messageErreur, action }) {
  const zone = $(`confirmation-${prefixe}`);
  const saisie = $(`saisie-${prefixe}`);
  const message = $(`message-${prefixe}`);
  let question = null;

  function nouvelleQuestion() {
    question = questionParent();
    $(`question-${prefixe}`).textContent = question.texte;
    saisie.value = "";
  }

  function fermer() {
    zone.hidden = true;
    message.textContent = "";
  }

  function confirmer() {
    if (!reponseParentJuste(question, saisie.value)) {
      nouvelleQuestion();
      message.textContent = messageErreur;
      return;
    }
    zone.hidden = true;
    action(message);
  }

  $(`confirmer-${prefixe}`).addEventListener("click", confirmer);
  $(`annuler-${prefixe}`).addEventListener("click", fermer);
  saisie.addEventListener("keydown", (evenement) => {
    if (evenement.key === "Enter") confirmer();
  });

  return {
    ouvrir() {
      nouvelleQuestion();
      message.textContent = "";
      zone.hidden = false;
      saisie.focus();
    },
    fermer,
  };
}

// ---------- Espace parents : effacer la progression ----------
// Deux étapes pour éviter un effacement par accident :
// 1. bouton "Effacer", 2. le verrou adulte.

const verrouEffacement = creerVerrouAdulte({
  prefixe: "effacer",
  messageErreur: "Ce n'est pas la bonne réponse. Rien n'a été effacé.",
  action(message) {
    progression = reinitialiser(window.localStorage);
    memoireLecture = effacerMemoire(window.localStorage);
    tempsJeu = reinitialiserTempsJeu(tempsJeu);
    sauvegarderTempsJeu(window.localStorage, tempsJeu);
    afficherBadgeTemps();
    message.textContent = "C'est fait : la progression est remise à zéro.";
    afficherEtoiles();
  },
});

$("bouton-effacer").addEventListener("click", () => verrouEffacement.ouvrir());

// ---------- Récompense « Jeu » : Pouki le petit dragon ----------
// L'enfant gagne des minutes de jeu (réglages dans moteur/reglages-jeu.js).
// Le jeu s'ouvre dans un cadre intégré ; un chronomètre décompte le temps
// pendant que le jeu est affiché. À zéro, le cadre se ferme.

const cadrePouki = creerCadrePouki($("cadre-jeu"), {
  // Porte rose du jeu : on revient à l'écran Jeu, le temps restant est gardé.
  surQuitter: () => afficherEcranPouki(),
  // Plein écran quitté pendant la partie (geste « retour » d'Android) :
  // il revient au premier appui dans le jeu.
  surToucher: () => entrerPleinEcran(document),
});
let chrono = null; // décompte en cours (setInterval)
let dernierTop = 0; // moment du dernier décompte

function enregistrerTempsJeu() {
  sauvegarderTempsJeu(window.localStorage, tempsJeu);
  afficherBadgeTemps();
}

function gagnerTempsJeu(minutes, raison) {
  tempsJeu = ajouterMinutes(tempsJeu, minutes);
  enregistrerTempsJeu();
  feter("🎮", `${raison} +${minutes} minute${minutes > 1 ? "s" : ""} de jeu !`);
}

// La tuile de l'accueil montre le temps gagné.
function afficherBadgeTemps() {
  $("badge-temps").textContent = formaterMinutes(tempsJeu.solde);
}

function afficherEcranPouki() {
  fermerJeu();
  majEcranPouki();
  choisirFond(null);
  afficherEcran("ecran-pouki");
}

// Temps gagné, bouton Jouer et barème (aussi après un réglage parent).
function majEcranPouki() {
  const jouable = secondesJouables(tempsJeu);
  const raison = raisonArret(tempsJeu);
  $("temps-gagne").textContent =
    tempsJeu.solde > 0 ? `Tu as ⏱️ ${formaterMinutes(tempsJeu.solde)} de jeu !` : "Tu n'as pas encore de temps de jeu.";
  $("bouton-jouer").disabled = jouable <= 0;
  $("message-pouki").textContent =
    raison === "plafond"
      ? "Tu as assez joué pour aujourd'hui. Reviens demain !"
      : raison === "solde"
        ? "Fais des exercices pour gagner du temps de jeu !"
        : jouable < tempsJeu.solde
          ? `Aujourd'hui, tu peux jouer ${formaterMinutes(jouable)}.`
          : "";
  // Le barème, avec les valeurs du fichier de réglages.
  $("bareme").innerHTML = "";
  for (const [icone, texte] of [
    ["🎯", `${EXERCICES_PAR_SERIE} exercices à la suite : ${MINUTES_SERIE_TERMINEE} min`],
    ["🌟", `${EXERCICES_PAR_SERIE} exercices sans erreur : ${MINUTES_SERIE_PARFAITE} min`],
    ["🎨", `Un dessin gagné : ${MINUTES_DESSIN_GAGNE} min en plus`],
  ]) {
    const ligne = document.createElement("li");
    ligne.innerHTML = `<span aria-hidden="true">${icone}</span> `;
    ligne.append(texte);
    $("bareme").appendChild(ligne);
  }
}

function jouer() {
  if (secondesJouables(tempsJeu) <= 0) {
    afficherEcranPouki();
    return;
  }
  // En premier : le navigateur n'accepte le plein écran que pendant l'appui.
  entrerPleinEcran(document);
  arreterLecture();
  afficherEcran("ecran-pouki-jeu");
  document.body.classList.add("jeu-actif");
  afficherChrono();
  cadrePouki.ouvrir();
  dernierTop = Date.now();
  chrono = setInterval(decompter, 1000);
}

// Chaque seconde : le temps passé est retiré, seulement si l'appli est à
// l'écran (onglet caché, téléphone en veille : le temps ne compte pas).
function decompter() {
  const maintenant = Date.now();
  // Plafonné à 2 s : après une mise en veille, on ne retire pas tout d'un coup.
  const ecoule = Math.min(2, (maintenant - dernierTop) / 1000);
  dernierTop = maintenant;
  if (document.visibilityState !== "visible") return;
  tempsJeu = consommer(tempsJeu, ecoule);
  enregistrerTempsJeu();
  afficherChrono();
  if (secondesJouables(tempsJeu) <= 0) finDuJeu();
}

function afficherChrono() {
  const reste = secondesJouables(tempsJeu);
  $("chrono-temps").textContent = formaterChrono(reste);
  $("chrono").classList.toggle("alerte", reste <= ALERTE_FIN_SECONDES);
}

function fermerJeu() {
  clearInterval(chrono);
  chrono = null;
  cadrePouki.fermer();
  document.body.classList.remove("jeu-actif");
  sortirPleinEcran(document);
}

function finDuJeu() {
  const raison = raisonArret(tempsJeu);
  fermerJeu();
  $("titre-fin-jeu").textContent = "Le temps de jeu est fini !";
  const texte =
    raison === "plafond"
      ? "Tu as assez joué pour aujourd'hui. Viens faire des exercices, et tu rejoueras demain !"
      : "Fais des exercices pour gagner du temps de jeu !";
  $("texte-fin-jeu").textContent = texte;
  afficherEcran("ecran-pouki-fin");
  lire(`Le temps de jeu est fini ! ${texte}`);
}

// Quand l'appli revient à l'écran, on ne compte pas le temps passé ailleurs.
document.addEventListener("visibilitychange", () => {
  dernierTop = Date.now();
});

$("bouton-jouer").addEventListener("click", jouer);
$("bouton-exercices").addEventListener("click", retourAccueil);

// Réglages parents du temps de jeu : derrière le même verrou adulte.
const verrouTemps = creerVerrouAdulte({
  prefixe: "temps",
  messageErreur: "Ce n'est pas la bonne réponse.",
  action: () => afficherReglagesTemps(),
});

// ---------- Espace parents ----------
// Un écran à part (bouton discret en bas de l'accueil) : mise à jour, temps
// de jeu, impression, effacement. Les actions sensibles gardent leur verrou.

function afficherEspaceParents() {
  // Chaque visite repart fermée : verrous et réglages cachés, messages vides.
  verrouTemps.fermer();
  verrouEffacement.fermer();
  $("reglages-temps").hidden = true;
  $("message-mise-a-jour").textContent = "";
  $("bouton-mise-a-jour").disabled = false;
  choisirFond(null);
  afficherEcran("ecran-parents");
  versionInstallee().then((version) => {
    $("version-appli").textContent = version ? `Version installée : ${version}` : "";
  });
}

$("bouton-parents").addEventListener("click", afficherEspaceParents);

const MESSAGES_MISE_A_JOUR = {
  nouvelle: "Nouvelle version trouvée : l'appli redémarre…",
  "a-jour": "L'appli est déjà à jour.",
  "hors-ligne": "Pas de connexion internet : réessayez plus tard.",
  indisponible: "Mise à jour impossible sur ce navigateur. Fermez l'appli et rouvrez-la.",
};

$("bouton-mise-a-jour").addEventListener("click", async () => {
  const bouton = $("bouton-mise-a-jour");
  const message = $("message-mise-a-jour");
  bouton.disabled = true;
  message.textContent = "Recherche d'une mise à jour…";
  const resultat = await chercherMiseAJour();
  message.textContent = MESSAGES_MISE_A_JOUR[resultat];
  if (resultat === "nouvelle") {
    // Le rechargement se fait quand la nouvelle version a pris la main
    // (rechargerSiNouvelleVersion). Au cas où, on recharge après 10 s.
    setTimeout(() => window.location.reload(), 10000);
  } else {
    bouton.disabled = false;
  }
});

$("bouton-regler-temps").addEventListener("click", () => {
  $("reglages-temps").hidden = true;
  verrouTemps.ouvrir();
});

function afficherReglagesTemps(info = "") {
  $("reglages-temps").hidden = false;
  majEcranPouki();
  const plafond = tempsJeu.plafondMinutes;
  $("etat-temps").textContent =
    `Temps gagné : ${formaterMinutes(tempsJeu.solde)}. ` +
    `Joué aujourd'hui : ${formaterMinutes(tempsJeu.joueAujourdhui)}. ` +
    `Peut encore jouer aujourd'hui : ${formaterMinutes(secondesJouables(tempsJeu))}.` +
    (info ? ` ${info}` : "");
  const zonePlafond = $("choix-plafond");
  zonePlafond.innerHTML = "";
  for (const minutes of CHOIX_PLAFOND) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.textContent = minutes === 0 ? "Sans limite" : `${minutes} min`;
    bouton.setAttribute("aria-pressed", String(minutes === plafond));
    bouton.addEventListener("click", () => {
      tempsJeu = changerPlafond(tempsJeu, minutes);
      enregistrerTempsJeu();
      afficherReglagesTemps("Plafond enregistré.");
    });
    zonePlafond.appendChild(bouton);
  }
  const zoneOffrir = $("choix-offrir");
  zoneOffrir.innerHTML = "";
  for (const minutes of CHOIX_OFFRIR) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.textContent = `🎁 +${minutes} min`;
    bouton.addEventListener("click", () => {
      tempsJeu = ajouterMinutes(tempsJeu, minutes);
      enregistrerTempsJeu();
      afficherReglagesTemps(`${minutes} min offertes.`);
    });
    zoneOffrir.appendChild(bouton);
  }
}

afficherBadgeTemps();

// ---------- Installation sur l'appareil ----------

// Nouvelle version publiée : l'appli se recharge toute seule, mais seulement
// sur l'accueil ou l'espace parents, pour ne jamais couper un exercice, un
// dessin ou le jeu.
let nouvelleVersionPrete = false;
function rechargerSiNouvelleVersion() {
  if (!nouvelleVersionPrete) return;
  if (!$("ecran-accueil").hidden || !$("ecran-parents").hidden) window.location.reload();
}
activerHorsConnexion({
  surNouvelleVersion: () => {
    nouvelleVersionPrete = true;
    rechargerSiNouvelleVersion();
  },
});
preparerInstallation({
  bouton: $("bouton-installer"),
  guideApple: $("guide-apple"),
  guideFirefox: $("guide-firefox"),
  boutonsCestFait: document.querySelectorAll("[data-cest-fait]"),
});
