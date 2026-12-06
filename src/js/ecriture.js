// Écran de l'activité Écriture : l'enfant trace la lettre (ou le mot) sur le
// modèle en pointillé, avec un stylet capacitif ou le doigt.
//
// Le stylet universel (pointe ronde en caoutchouc) est vu par la tablette
// comme un doigt : pas de pression, pas de différence avec la paume. Donc :
// - un seul contact suivi à la fois (Pointer Events), les autres sont ignorés ;
// - les contacts très larges (paume) sont ignorés ;
// - pas de défilement ni de zoom pendant le tracé (touch-action: none en CSS),
//   pas de menu sur appui long ;
// - grande tolérance, réglable dans moteur/reglages-ecriture.js.
// La vérification du tracé est dans moteur/trace.js (testée sans navigateur).

import { verifierTrait, choisirContact, longueur, distance } from "./moteur/trace.js";
import {
  TOLERANCE_PX,
  CONTACT_MIN_PX,
  CONTACT_LARGE_PX,
  IMMOBILE_PX,
  ESSAIS_AVANT_DEMO,
  EPAISSEUR_ENCRE_PX,
  EPAISSEUR_MODELE_PX,
  HAUTEUR_LETTRE_MAX_PX,
} from "./moteur/reglages-ecriture.js";
import { LIGNES } from "./matieres/ecriture.js";

const SVG = "http://www.w3.org/2000/svg";

// Message doux selon ce qui n'a pas marché (voir verifierTrait).
export const MESSAGES_ECHEC = {
  depart: "Commence au point vert.",
  sens: "Suis la flèche : dans l'autre sens.",
  incomplet: "Continue jusqu'au bout du trait.",
  ecart: "Reste bien sur les pointillés.",
};
export const MESSAGE_PAUME = "Pose seulement la pointe du stylet, pas la main.";

/**
 * Cadre du dessin (viewBox) : tout le modèle, la ligne de base et la ligne
 * des lettres courtes, avec une marge. Le haut et le bas du cahier ne sont
 * montrés que si le modèle y va : une lettre courte est ainsi affichée plus grande.
 */
export function cadrage(modele, marge = 40) {
  const points = modele.traits.flatMap((t) => t.reperes);
  const ys = points.map((p) => p.y);
  const xs = points.map((p) => p.x);
  const haut = Math.min(...ys, LIGNES.interligne) - marge;
  const bas = Math.max(...ys, LIGNES.base) + marge;
  const gauche = Math.min(...xs, 0) - marge;
  const droite = Math.max(...xs, modele.largeur) + marge;
  return { x: gauche, y: haut, largeur: droite - gauche, hauteur: bas - haut };
}

/**
 * Agrandit le cadre (autour de son centre) pour que le modèle ne dépasse pas
 * "echelleMax" px par unité dans une zone de "largeurPx" × "hauteurPx".
 */
export function limiterEchelle(cadre, largeurPx, hauteurPx, echelleMax) {
  if (!(largeurPx > 0 && hauteurPx > 0)) return cadre;
  const echelle = Math.min(largeurPx / cadre.largeur, hauteurPx / cadre.hauteur);
  if (echelle <= echelleMax) return cadre;
  const largeur = largeurPx / echelleMax;
  const hauteur = hauteurPx / echelleMax;
  return {
    x: cadre.x - (largeur - cadre.largeur) / 2,
    y: cadre.y - (hauteur - cadre.hauteur) / 2,
    largeur,
    hauteur,
  };
}

function element(nom, attributs = {}, parent = null) {
  const el = document.createElementNS(SVG, nom);
  for (const [cle, valeur] of Object.entries(attributs)) el.setAttribute(cle, String(valeur));
  if (parent) parent.appendChild(el);
  return el;
}

const texteDePoints = (points) => points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/**
 * Prépare l'écran d'écriture. "zone" est le conteneur du dessin.
 * Rappels (fournis par app.js) :
 * - message(texte, aLire) : affiche (et lit) un petit message ;
 * - reussite({ demoVue }) : la lettre ou le mot est entièrement tracé ;
 * - erreur() : un trait raté (son doux).
 */
export function creerEcriture(zone, { message, reussite, erreur }) {
  const svg = element("svg", { class: "feuille", role: "img" }, zone);
  const calques = {
    lignes: element("g", { class: "lignes" }, svg),
    modele: element("g", { class: "modele" }, svg),
    demo: element("g", { class: "demo" }, svg),
    encre: element("g", { class: "encre" }, svg),
    reperes: element("g", { class: "depart" }, svg),
  };

  let exercice = null; // { modele, niveau, trait (n° du trait attendu), essais, demoVue }
  let actif = null; // contact suivi : { id, points (unités du modèle), depart (px), deplacement (px) }
  let ligneEnCours = null; // polyline du tracé en cours
  let demoJusqua = 0; // pendant l'animation de démonstration, on ne trace pas
  let minuteurs = [];

  const echelle = () => svg.getScreenCTM()?.a || 1; // px d'écran par unité du modèle
  const tolerance = () => TOLERANCE_PX[exercice.niveau] / echelle();

  function attendre(fonction, ms) {
    minuteurs.push(setTimeout(fonction, ms));
  }

  function versModele(evenement) {
    const matrice = svg.getScreenCTM();
    if (!matrice) return { x: 0, y: 0 };
    const p = new DOMPoint(evenement.clientX, evenement.clientY).matrixTransform(matrice.inverse());
    return { x: p.x, y: p.y };
  }

  // ---------- Dessin du modèle ----------

  // Lignes du cahier : très longues, pour traverser la feuille même agrandie.
  function dessinerLignes(cadre) {
    calques.lignes.innerHTML = "";
    const x1 = cadre.x - 2000;
    const x2 = cadre.x + cadre.largeur + 2000;
    for (const [nom, y] of Object.entries(LIGNES)) {
      if (y < cadre.y || y > cadre.y + cadre.hauteur) continue;
      element("line", { x1, x2, y1: y, y2: y, class: `ligne-${nom}` }, calques.lignes);
    }
  }

  // Point de départ numéroté et flèche qui montre le sens, pour le trait attendu.
  function dessinerDepart() {
    calques.reperes.innerHTML = "";
    const { reperes } = exercice.modele.traits[exercice.trait];
    const depart = reperes[0];
    const r = 15; // unités du modèle (la hauteur d'un « a » vaut 100)
    if (reperes.length > 4) {
      // Flèche du sens du geste, posée à côté du modèle (pas dessus), un peu après le départ.
      const a = reperes[Math.min(5, reperes.length - 2)];
      const b = reperes[Math.min(7, reperes.length - 1)];
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const ecart = 30; // unités du modèle, à gauche du sens de la marche
      const x = a.x + Math.sin(angle) * ecart;
      const y = a.y - Math.cos(angle) * ecart;
      const t = 16;
      element("path", {
        d: `M${-t} 0 L${t} 0 M${t * 0.2} ${-t * 0.7} L${t} 0 L${t * 0.2} ${t * 0.7}`,
        class: "fleche",
        transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((angle * 180) / Math.PI).toFixed(0)})`,
      }, calques.reperes);
    }
    element("circle", { cx: depart.x, cy: depart.y, r, class: "point-depart" }, calques.reperes);
    const numero = element("text", { x: depart.x, y: depart.y, class: "numero", "font-size": r * 1.3 }, calques.reperes);
    numero.textContent = String(exercice.trait + 1);
  }

  function dessinerModele() {
    calques.modele.innerHTML = "";
    exercice.modele.traits.forEach((trait, k) => {
      const etat = k < exercice.trait ? "fait" : k === exercice.trait ? "attendu" : "plus-tard";
      if (trait.reperes.length === 1 || longueur(trait.reperes) === 0) {
        // Un point (le point du i) : un rond en pointillé.
        const p = trait.reperes[0];
        element("circle", { cx: p.x, cy: p.y, r: 9, class: `trait-modele point ${etat}` }, calques.modele);
      } else {
        element("path", { d: trait.chemin, class: `trait-modele ${etat}` }, calques.modele);
      }
    });
    if (exercice.trait < exercice.modele.traits.length) dessinerDepart();
    else calques.reperes.innerHTML = "";
  }

  // ---------- Démonstration animée ----------

  function montrer() {
    if (!exercice || exercice.trait >= exercice.modele.traits.length) return;
    calques.demo.innerHTML = "";
    const trait = exercice.modele.traits[exercice.trait];
    const duree = Math.max(700, Math.min(3500, longueur(trait.reperes) * 4));
    const chemin = element("path", { d: trait.chemin, class: "trait-demo", pathLength: 1 }, calques.demo);
    if (trait.reperes.length === 1) chemin.setAttribute("d", `M${trait.reperes[0].x} ${trait.reperes[0].y} l0.1 0`);
    chemin.style.animationDuration = `${duree}ms`;
    demoJusqua = Date.now() + duree;
    attendre(() => {
      calques.demo.innerHTML = "";
    }, duree + 900);
  }

  // ---------- Tracé ----------

  function annulerTrace() {
    actif = null;
    ligneEnCours?.remove();
    ligneEnCours = null;
  }

  function commencer(evenement) {
    if (!exercice || exercice.trait >= exercice.modele.traits.length) return;
    evenement.preventDefault();
    if (Date.now() < demoJusqua) return; // on regarde la démonstration
    const choix = choisirContact(
      { largeur: evenement.width, hauteur: evenement.height },
      actif,
      { contactLargePx: CONTACT_LARGE_PX, immobilePx: IMMOBILE_PX },
    );
    if (choix === "ignorer") {
      if (Math.max(evenement.width || 0, evenement.height || 0) > CONTACT_LARGE_PX) message(MESSAGE_PAUME, false);
      return;
    }
    annulerTrace(); // "remplacer" : le contact précédent était la paume posée
    actif = {
      id: evenement.pointerId,
      points: [versModele(evenement)],
      depart: { x: evenement.clientX, y: evenement.clientY },
      deplacement: 0,
    };
    try {
      svg.setPointerCapture(evenement.pointerId); // le tracé continue même si on sort de la zone
    } catch {
      // Sans capture, le tracé marche quand même dans la zone.
    }
    ligneEnCours = element("polyline", { class: "trace-en-cours", points: texteDePoints(actif.points) }, calques.encre);
    ligneEnCours.style.strokeWidth = `${EPAISSEUR_ENCRE_PX}px`;
  }

  function bouger(evenement) {
    if (!actif || evenement.pointerId !== actif.id) return;
    evenement.preventDefault();
    // La paume se pose en glissant : le contact devient très large, on l'abandonne.
    if (Math.max(evenement.width || 0, evenement.height || 0) > CONTACT_LARGE_PX) {
      annulerTrace();
      message(MESSAGE_PAUME, false);
      return;
    }
    // Mouvements rapides : le navigateur regroupe des points, on les récupère tous.
    const evenements = evenement.getCoalescedEvents?.() ?? [];
    for (const e of evenements.length > 0 ? evenements : [evenement]) {
      actif.points.push(versModele(e));
      actif.deplacement = Math.max(
        actif.deplacement,
        distance(actif.depart, { x: e.clientX, y: e.clientY }),
      );
    }
    ligneEnCours.setAttribute("points", texteDePoints(actif.points));
  }

  function finir(evenement) {
    if (!actif || evenement.pointerId !== actif.id) return;
    evenement.preventDefault();
    const points = actif.points;
    const ligne = ligneEnCours;
    actif = null;
    ligneEnCours = null;
    const trait = exercice.modele.traits[exercice.trait];
    const estUnPoint = trait.reperes.length === 1;
    // Simple effleurement : ignoré, sans compter d'erreur.
    if (!estUnPoint && longueur(points) * echelle() < CONTACT_MIN_PX) {
      ligne.remove();
      return;
    }
    const resultat = verifierTrait(points, trait.reperes, tolerance());
    if (resultat.ok) {
      ligne.setAttribute("class", "trace-reussi");
      if (estUnPoint) {
        // Le point du i : on dessine un joli rond, même si le stylet a un peu glissé.
        ligne.remove();
        const p = trait.reperes[0];
        element("circle", { cx: p.x, cy: p.y, r: 9, class: "point-reussi" }, calques.encre);
      }
      exercice.trait++;
      exercice.essais = 0;
      calques.demo.innerHTML = "";
      dessinerModele();
      if (exercice.trait >= exercice.modele.traits.length) {
        reussite({ demoVue: exercice.demoVue });
      } else {
        message("Bien ! Maintenant le trait numéro " + (exercice.trait + 1) + ".", true);
      }
      return;
    }
    // Trait raté : il devient rouge puis s'efface, l'enfant recommence ce trait.
    ligne.setAttribute("class", "trace-rate");
    attendre(() => ligne.remove(), 700);
    exercice.essais++;
    erreur();
    if (exercice.essais >= ESSAIS_AVANT_DEMO) {
      exercice.essais = 0;
      exercice.demoVue = true;
      message("Regarde bien comment on fait, puis essaie encore.", true);
      attendre(montrer, 600);
      return;
    }
    message(MESSAGES_ECHEC[resultat.raison] ?? MESSAGES_ECHEC.ecart, true);
  }

  // Contact perdu (appel, notification, geste du système) : on oublie ce trait, sans erreur.
  function interrompre(evenement) {
    if (actif && evenement.pointerId === actif.id) annulerTrace();
  }

  // Cadre du dessin selon la taille de la zone (qui change si on tourne la tablette).
  function cadrer() {
    if (!exercice) return;
    const { width, height } = zone.getBoundingClientRect();
    const c = limiterEchelle(exercice.cadre, width, height, HAUTEUR_LETTRE_MAX_PX / 100);
    svg.setAttribute("viewBox", [c.x, c.y, c.largeur, c.hauteur].map((v) => v.toFixed(1)).join(" "));
  }
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(cadrer).observe(zone);

  svg.addEventListener("pointerdown", commencer);
  svg.addEventListener("pointermove", bouger);
  svg.addEventListener("pointerup", finir);
  svg.addEventListener("pointercancel", interrompre);
  // Pas de menu (copier, partager...) sur un appui long du stylet.
  zone.addEventListener("contextmenu", (evenement) => evenement.preventDefault());

  return {
    /** Affiche un nouveau modèle à tracer. */
    afficher(modele, niveau) {
      arreter();
      exercice = { modele, niveau, trait: 0, essais: 0, demoVue: false };
      const cadre = cadrage(modele);
      exercice.cadre = cadre;
      cadrer();
      svg.setAttribute("aria-label", `Modèle à tracer : ${modele.texte}`);
      svg.style.setProperty("--modele", `${EPAISSEUR_MODELE_PX}px`);
      calques.encre.innerHTML = "";
      calques.demo.innerHTML = "";
      dessinerLignes(cadre);
      dessinerModele();
    },
    /** Efface ce qui a été tracé et reprend au premier trait (sans erreur comptée). */
    recommencer() {
      if (!exercice) return;
      annulerTrace();
      exercice.trait = 0;
      exercice.essais = 0;
      calques.encre.innerHTML = "";
      calques.demo.innerHTML = "";
      dessinerModele();
    },
    montrer,
    arreter,
  };

  function arreter() {
    for (const m of minuteurs) clearTimeout(m);
    minuteurs = [];
    demoJusqua = 0;
    annulerTrace();
  }
}
