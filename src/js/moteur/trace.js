// Moteur de l'exercice d'écriture : vérifie qu'un tracé suit le modèle.
// Ce fichier ne touche pas à l'écran : il ne fait que des calculs sur des
// listes de points, ce qui permet de le tester entièrement sans navigateur.
//
// Principe (tracé guidé, pas de reconnaissance d'écriture libre) :
// le modèle est découpé en "repères" régulièrement espacés. Un trait est
// réussi s'il commence près du point de départ, passe par presque tous les
// repères DANS L'ORDRE (donc dans le bon sens), finit près du point
// d'arrivée et ne s'éloigne pas trop du modèle.

import {
  TOLERANCE_DEPART,
  COUVERTURE_MIN,
  HORS_TRACE_MAX,
  HORS_TRACE_DISTANCE,
  LONGUEUR_MAX,
  PAS_REPERES,
} from "./reglages-ecriture.js";

// ---------- Chemins du modèle ----------

/**
 * Lit un chemin écrit comme en SVG, avec seulement des commandes absolues :
 * M (aller à), L (ligne), Q (courbe à 1 point de contrôle), C (courbe à 2 points).
 * Renvoie une liste de segments { type, points } (le premier point = départ).
 */
export function lireChemin(texte) {
  const morceaux = texte.match(/[MLQC]|-?\d*\.?\d+/g) ?? [];
  const segments = [];
  let commande = null;
  let position = null;
  let i = 0;
  const nombre = () => {
    const n = Number(morceaux[i++]);
    if (Number.isNaN(n)) throw new Error(`Chemin mal écrit : ${texte}`);
    return n;
  };
  const point = () => ({ x: nombre(), y: nombre() });
  const taille = { M: 1, L: 1, Q: 2, C: 3 };
  while (i < morceaux.length) {
    if (/[MLQC]/.test(morceaux[i])) commande = morceaux[i++];
    if (!commande) throw new Error(`Chemin sans commande au début : ${texte}`);
    const pts = Array.from({ length: taille[commande] }, point);
    if (commande === "M") {
      position = pts[0];
      commande = "L"; // comme en SVG : des nombres après M sont des lignes
      continue;
    }
    if (!position) throw new Error(`Chemin sans point de départ : ${texte}`);
    segments.push({ type: commande, points: [position, ...pts] });
    position = pts.at(-1);
  }
  if (!position) throw new Error(`Chemin vide : ${texte}`);
  // Un chemin qui n'est qu'un "M" : c'est un point (le point du i).
  if (segments.length === 0) segments.push({ type: "L", points: [position, position] });
  return segments;
}

// Point d'un segment à l'instant t (0 = début, 1 = fin).
function pointSegment({ type, points: p }, t) {
  const u = 1 - t;
  if (type === "L") return { x: u * p[0].x + t * p[1].x, y: u * p[0].y + t * p[1].y };
  if (type === "Q") {
    return {
      x: u * u * p[0].x + 2 * u * t * p[1].x + t * t * p[2].x,
      y: u * u * p[0].y + 2 * u * t * p[1].y + t * t * p[2].y,
    };
  }
  return {
    x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x,
    y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y,
  };
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Longueur totale d'une suite de points. */
export function longueur(points) {
  let total = 0;
  for (let k = 1; k < points.length; k++) total += distance(points[k - 1], points[k]);
  return total;
}

/** Suite de points très serrés qui suit tout le chemin. */
export function echantillonner(segments, parSegment = 40) {
  const points = [segments[0].points[0]];
  for (const segment of segments) {
    for (let k = 1; k <= parSegment; k++) points.push(pointSegment(segment, k / parSegment));
  }
  return points;
}

/**
 * Points régulièrement espacés de "pas" le long d'une suite de points
 * (le premier et le dernier point sont toujours gardés).
 */
export function espacer(points, pas) {
  const resultat = [points[0]];
  let reste = pas; // distance à parcourir avant le prochain point
  for (let k = 1; k < points.length; k++) {
    let a = points[k - 1];
    const b = points[k];
    let d = distance(a, b);
    while (d >= reste && d > 0) {
      const t = reste / d;
      a = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      resultat.push(a);
      d = distance(a, b);
      reste = pas;
    }
    reste -= d;
  }
  const dernier = points.at(-1);
  if (distance(resultat.at(-1), dernier) > pas / 3) resultat.push(dernier);
  else resultat[resultat.length - 1] = dernier;
  return resultat;
}

/** Repères d'un trait du modèle (texte du chemin) : points espacés de PAS_REPERES. */
export function reperes(chemin, pas = PAS_REPERES) {
  return espacer(echantillonner(lireChemin(chemin)), pas);
}

// Distance d'un point au segment [a, b].
function distanceSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return distance(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy });
}

/** Distance d'un point à une suite de points reliés (la ligne du modèle). */
export function distanceLigne(p, ligne) {
  if (ligne.length === 1) return distance(p, ligne[0]);
  let min = Infinity;
  for (let k = 1; k < ligne.length; k++) min = Math.min(min, distanceSegment(p, ligne[k - 1], ligne[k]));
  return min;
}

// ---------- Vérification d'un trait ----------

/**
 * Compare le trait de l'enfant ("trace", liste de points {x, y}) au trait du
 * modèle ("modele", liste de repères). Les deux sont dans les mêmes unités.
 * "tolerance" = distance permise entre le tracé et le modèle.
 *
 * Renvoie { ok, raison, couverture } ; raison vaut :
 * - "ok"        : trait réussi
 * - "depart"    : le trait ne commence pas au point de départ
 * - "sens"      : le trait suit le modèle, mais à l'envers
 * - "incomplet" : le trait s'arrête avant la fin du modèle
 * - "ecart"     : le trait s'éloigne du modèle (ou gribouillis)
 */
export function verifierTrait(trace, modele, tolerance, reglages = {}) {
  const {
    toleranceDepart = TOLERANCE_DEPART,
    couvertureMin = COUVERTURE_MIN,
    horsTraceMax = HORS_TRACE_MAX,
    horsTraceDistance = HORS_TRACE_DISTANCE,
    longueurMax = LONGUEUR_MAX,
  } = reglages;
  const resultat = (raison, couverture = 0) => ({ ok: raison === "ok", raison, couverture });
  if (trace.length === 0) return resultat("depart");

  const longueurModele = longueur(modele);

  // Un point (le point du i) : il suffit de toucher près du point.
  if (longueurModele < tolerance / 2) {
    const centre = moyenne(trace);
    const proche = distance(centre, modele[0]) <= tolerance * toleranceDepart;
    const petit = longueur(trace) <= tolerance * 3;
    return resultat(proche && petit ? "ok" : "ecart", proche ? 1 : 0);
  }

  // Un tracé qui suit le modèle à l'envers commence près de la fin.
  const departOk = distance(trace[0], modele[0]) <= tolerance * toleranceDepart;
  if (!departOk) {
    const aLEnvers = couvertureOrdonnee([...trace].reverse(), modele, tolerance);
    if (distance(trace[0], modele.at(-1)) <= tolerance * toleranceDepart && aLEnvers >= couvertureMin) {
      return resultat("sens", aLEnvers);
    }
    return resultat("depart");
  }

  const couverture = couvertureOrdonnee(trace, modele, tolerance);
  // Gribouillis : beaucoup de points loin du modèle, ou un tracé bien trop long.
  // On mesure sur le tracé densifié : un geste rapide (points espacés) compte autant.
  const dense = trace.length > 1 ? espacer(trace, tolerance / 3) : trace;
  const loin = dense.filter((p) => distanceLigne(p, modele) > tolerance * horsTraceDistance).length;
  if (loin / dense.length > horsTraceMax || longueur(trace) > longueurModele * longueurMax + tolerance * 2) {
    return resultat("ecart", couverture);
  }
  if (couverture < couvertureMin) {
    // Le tracé a bien suivi le début du modèle, puis s'est arrêté.
    const fin = trace.at(-1);
    const finProche = distance(fin, modele.at(-1)) <= tolerance * toleranceDepart;
    return resultat(finProche ? "ecart" : "incomplet", couverture);
  }
  // Fin du trait : près du point d'arrivée.
  if (distance(trace.at(-1), modele.at(-1)) > tolerance * toleranceDepart) {
    return resultat("incomplet", couverture);
  }
  return resultat("ok", couverture);
}

function moyenne(points) {
  const s = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: s.x / points.length, y: s.y / points.length };
}

/**
 * Part des repères du modèle touchés DANS L'ORDRE par le tracé (0 à 1).
 * On avance dans le tracé : un repère n'est compté que s'il est touché après
 * le repère précédent. Un tracé à l'envers ne touche donc que peu de repères.
 * Le tracé est d'abord "densifié" : un geste rapide donne des points espacés.
 */
export function couvertureOrdonnee(trace, modele, tolerance) {
  const points = trace.length > 1 ? espacer(trace, tolerance / 3) : trace;
  let indice = 0; // position atteinte dans le tracé
  let touches = 0;
  for (const repere of modele) {
    let k = indice;
    while (k < points.length && distance(points[k], repere) > tolerance) k++;
    if (k < points.length) {
      touches++;
      indice = k;
    }
  }
  return touches / modele.length;
}

// ---------- Choix du contact à suivre (stylet, paume, doigts) ----------

/**
 * Décide quoi faire d'un nouveau contact sur la zone d'écriture.
 * Le stylet universel est capacitif : la tablette le voit comme un doigt,
 * sans pression ni distinction avec la paume. Règles :
 * - un contact très large est ignoré (paume, doigt à plat) ;
 * - sans contact en cours, le nouveau est suivi ;
 * - si le contact en cours n'a presque pas bougé, c'était sans doute la paume
 *   posée avant le stylet : on le remplace par le nouveau ;
 * - sinon le nouveau contact est ignoré (deuxième doigt, paume posée ensuite).
 *
 * "contact" : { largeur, hauteur } en px ; "enCours" : null ou { deplacement } en px.
 * Renvoie "ignorer", "suivre" ou "remplacer".
 */
export function choisirContact(contact, enCours, { contactLargePx, immobilePx }) {
  const taille = Math.max(contact.largeur || 0, contact.hauteur || 0);
  if (taille > contactLargePx) return "ignorer";
  if (!enCours) return "suivre";
  if (enCours.deplacement < immobilePx) return "remplacer";
  return "ignorer";
}
