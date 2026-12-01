// Ciel animé de l'activité L'heure : le fond d'écran montre le moment de la journée.
// Le soleil se lève, monte plus ou moins selon l'heure, se couche ; le soir la lune
// et les étoiles arrivent. Le coq, les poules et les poussins arrivent le matin
// (le coq chante « Cocorico ! » dans une bulle, sans son) et s'endorment le soir.
//
// La première partie (calculs) ne touche pas à l'écran : elle est testée.
// La seconde (creerCiel) fabrique le décor et l'anime.

// ---------- Calculs (testés) ----------

export const LEVER = 6; // le soleil se lève à 6 h...
export const COUCHER = 20; // ... et se couche à 20 h
export const REVEIL = 6.75; // la basse-cour se réveille à 6 h 45
export const DODO = 20; // et s'endort à 20 h

const borner = (x) => Math.min(1, Math.max(0, x));
const rampe = (t, a, b) => borner((t - a) / (b - a));
const bosse = (t, a, m, b) => (t <= m ? rampe(t, a, m) : 1 - rampe(t, m, b));

/** Ramène une heure entre 0 et 24 (26 h -> 2 h). */
export function heureDuJour(t) {
  return ((t % 24) + 24) % 24;
}

/** Lumière du jour : 0 la nuit, 1 en pleine journée. */
export function lumiere(t) {
  const h = heureDuJour(t);
  return Math.min(rampe(h, 5.5, 8), 1 - rampe(h, 18, 20.5));
}

/** Opacité des couches de ciel rose du matin et orange du soir. */
export function couleursCiel(t) {
  const h = heureDuJour(t);
  return { aube: 0.9 * bosse(h, 5, 6.8, 8.6), soir: 0.9 * bosse(h, 17.2, 19.2, 21) };
}

/**
 * Position de gauche à droite (en %) : l'astre reste longtemps sur les côtés
 * de l'écran (là où il n'y a pas l'horloge) et passe au-dessus vers le milieu.
 */
export function versBords(p) {
  const u = 2 * p - 1;
  return 50 + 44 * Math.sign(u) * Math.abs(u) ** 0.4;
}

/** Position du soleil en % de l'écran : { x, y } (y = 0 en haut). Sous la colline la nuit. */
export function positionSoleil(t) {
  const p = (heureDuJour(t) - LEVER) / (COUCHER - LEVER);
  const hauteur = Math.sin(Math.PI * borner(p));
  return { x: versBords(p), y: 92 - 86 * hauteur };
}

/** Position de la lune : elle monte à 19 h et redescend à 7 h ; le soleil la pousse vers la droite. */
export function positionLune(t) {
  const p = heureDuJour(t - 19) / 12;
  const hauteur = p <= 1 ? Math.sin(Math.PI * p) : 0;
  // Racine carrée : la lune monte vite, pour ne pas rester cachée derrière les réponses.
  return { x: versBords(Math.min(p, 1.2)), y: 92 - 84 * Math.sqrt(hauteur) };
}

/**
 * Heure d'arrivée quand on avance jusqu'à "cible" (de 0 à 24) : la journée
 * avance toujours vers l'avant (après 18 h, 9 h c'est le lendemain).
 */
export function prochainMoment(maintenant, cible) {
  let fin = Math.floor(maintenant / 24) * 24 + cible;
  while (fin <= maintenant + 0.01) fin += 24;
  return fin;
}

/** Ce qui se passe quand le temps va de "de" à "a" : ["reveil"], ["dodo"], les deux… dans l'ordre. */
export function evenements(de, a) {
  const liste = [];
  for (let jour = Math.floor(de / 24) * 24; jour <= a; jour += 24) {
    if (de < jour + REVEIL && a >= jour + REVEIL) liste.push({ heure: jour + REVEIL, type: "reveil" });
    if (de < jour + DODO && a >= jour + DODO) liste.push({ heure: jour + DODO, type: "dodo" });
  }
  return liste.sort((x, y) => x.heure - y.heure).map((e) => e.type);
}

/** Durée de l'animation (ms) pour avancer de "heures" : rapide, sans jamais traîner. */
export function dureeAnimation(heures) {
  return Math.min(4500, Math.max(1200, heures * 260));
}

// ---------- Dessins ----------

// Poule et poussin : "decale" décale le moment où ils picorent.
const POULE = (decale) => `<g class="corps">
  <path d="M8 46 C0 30 6 18 16 22 C14 32 18 40 24 44Z" fill="var(--q)"/>
  <ellipse cx="32" cy="50" rx="22" ry="17" fill="var(--p)"/>
  <path d="M18 50 C26 60 40 62 48 54 C42 66 24 66 18 50Z" fill="var(--q)"/>
  <g class="picore ${decale}">
    <path d="M44 44 C44 30 48 22 54 20 C62 18 66 26 62 34 C60 40 54 46 50 50Z" fill="var(--p)"/>
    <path d="M52 17 C52 12 56 11 57 14 C58 10 62 11 61 16Z" fill="#e74c3c"/>
    <circle class="ouvert" cx="58" cy="26" r="2.2" fill="#2d2a32"/>
    <path class="ferme" d="M55.5 26 Q58 28 60.5 26" stroke="#2d2a32" stroke-width="1.6" fill="none"/>
    <path d="M62 27 L71 29 L62 32Z" fill="#f1c40f"/>
    <path d="M60 33 C62 37 59 40 57 38Z" fill="#e74c3c"/>
  </g>
</g>
<g class="patte" stroke="#f0a30a" stroke-width="3.5" stroke-linecap="round" fill="none">
  <path d="M28 66 V80 M28 80 L22 83 M28 80 L33 83"/>
  <path d="M38 66 V80 M38 80 L32 83 M38 80 L43 83"/>
</g>
<text class="zzz" x="58" y="10">z</text>`;

const POUSSIN = (decale) => `<g class="corps">
  <circle cx="14" cy="22" r="10" fill="#ffd93b"/>
  <g class="picore ${decale}">
    <circle cx="24" cy="13" r="7" fill="#ffe36b"/>
    <circle class="ouvert" cx="26" cy="12" r="1.5" fill="#2d2a32"/>
    <path class="ferme" d="M24.5 12 Q26 13.4 27.5 12" stroke="#2d2a32" stroke-width="1.2" fill="none"/>
    <path d="M30 13 L35 14.5 L30 16Z" fill="#f39c12"/>
  </g>
</g>
<g class="patte" stroke="#f0a30a" stroke-width="2" stroke-linecap="round">
  <line x1="12" y1="31" x2="12" y2="37"/><line x1="17" y1="31" x2="17" y2="37"/>
</g>`;

const COQ = `<g class="animal coq">
  <g class="corps">
    <path d="M30 70 C0 55 0 20 18 8 C14 30 22 45 36 55Z" fill="#1e6b4a"/>
    <path d="M34 72 C8 70 4 40 12 26 C16 46 26 56 40 62Z" fill="#14543a"/>
    <path d="M36 76 C16 82 10 60 14 48 C20 62 30 68 42 70Z" fill="#2c8a5f"/>
    <ellipse cx="62" cy="80" rx="32" ry="25" fill="#d35400"/>
    <path d="M44 78 C54 92 72 94 84 82 C76 100 52 102 44 78Z" fill="#a84300"/>
    <g class="tete">
      <path d="M78 70 C78 50 84 38 92 34 C102 30 108 40 104 52 C100 62 92 70 86 78Z" fill="#e67e22"/>
      <path d="M88 30 C86 22 92 18 94 24 C95 16 102 16 101 24 C104 18 110 21 106 30Z" fill="#e74c3c"/>
      <circle class="ouvert" cx="98" cy="40" r="3.2" fill="#2d2a32"/>
      <path class="ferme" d="M94.5 40 Q98 43 101.5 40" stroke="#2d2a32" stroke-width="2" fill="none"/>
      <path d="M104 42 L118 45 L104 48Z" fill="#f1c40f"/>
      <path class="bec-bas" d="M104 47 L115 49 L104 51Z" fill="#e0a800"/>
      <path d="M101 52 C104 58 100 64 96 60 C95 56 97 53 101 52Z" fill="#e74c3c"/>
    </g>
  </g>
  <g class="patte" stroke="#f0a30a" stroke-width="5" stroke-linecap="round" fill="none">
    <path d="M55 100 V124 M55 124 L46 128 M55 124 L62 128"/>
    <path d="M70 100 V124 M70 124 L61 128 M70 124 L77 128"/>
  </g>
  <text class="zzz" x="108" y="22" font-size="20">Z</text>
</g>`;

// [x, y, dessin, couleurs] des poules et poussins qui suivent le coq.
const AMIS = [
  [128, 42, POULE(""), "--p:#f5efe6;--q:#d9cbb8"],
  [212, 46, POULE("b"), "--p:#b5651d;--q:#8a4a14"],
  [196, 92, POUSSIN("c"), ""],
  [240, 94, POUSSIN("b"), ""],
  [110, 94, POUSSIN(""), ""],
];

const ETOILES = Array.from({ length: 34 }, (_, i) => {
  const x = (i * 37.7) % 100;
  const y = (i * 23.3) % 70;
  return `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;animation-delay:${((i * 0.37) % 1.8).toFixed(2)}s"></i>`;
}).join("");

const DECOR = `
<div class="ciel-couche ciel-nuit"></div>
<div class="ciel-couche ciel-jour"></div>
<div class="ciel-couche ciel-aube"></div>
<div class="ciel-couche ciel-soir"></div>
<div class="ciel-etoiles">${ETOILES}</div>
<div class="ciel-astre ciel-lune"></div>
<div class="ciel-astre ciel-soleil"></div>
<svg class="ciel-sol" viewBox="0 0 420 120" preserveAspectRatio="none">
  <path d="M0 40 Q90 0 190 30 T420 15 V120 H0Z" fill="#5fae4f"/>
  <path d="M0 75 Q120 40 250 70 T420 58 V120 H0Z" fill="#3f8f3a"/>
</svg>
<svg class="ciel-basse-cour" viewBox="0 0 300 130" preserveAspectRatio="xMinYMax meet">
  <g class="troupe dehors">
    <g transform="translate(6 0)">${COQ}</g>
    ${AMIS.map(([x, y, dessin, style]) => `<g class="animal" transform="translate(${x} ${y})" style="${style}">${dessin}</g>`).join("")}
  </g>
</svg>
<div class="ciel-bulle">Cocorico !</div>`;

// ---------- Le ciel à l'écran ----------

/**
 * Installe le ciel dans "conteneur" (un élément vide de la page) et renvoie
 * de quoi le piloter : demarrer(), allerA(heure), arreter().
 */
export function creerCiel(conteneur) {
  conteneur.innerHTML = DECOR; // décor fabriqué par l'appli elle-même : sans risque
  const trouver = (classe) => conteneur.querySelector(`.${classe}`);
  const jour = trouver("ciel-jour");
  const aube = trouver("ciel-aube");
  const soir = trouver("ciel-soir");
  const etoiles = trouver("ciel-etoiles");
  const soleil = trouver("ciel-soleil");
  const lune = trouver("ciel-lune");
  const sol = trouver("ciel-sol");
  const basseCour = trouver("ciel-basse-cour");
  const troupe = trouver("troupe");
  const coq = trouver("coq");
  const bulle = trouver("ciel-bulle");
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let maintenant = 4;
  let arrives = false;
  let image = null; // animation en cours (requestAnimationFrame)
  let minuteurs = [];
  const plus = (fn, ms) => minuteurs.push(setTimeout(fn, calme ? 0 : ms));

  function dessiner(t) {
    const d = lumiere(t);
    const { aube: a, soir: s } = couleursCiel(t);
    jour.style.opacity = d;
    aube.style.opacity = a;
    soir.style.opacity = s;
    etoiles.style.opacity = 1 - Math.min(1, d * 1.6);
    const ps = positionSoleil(t);
    soleil.style.left = `${ps.x}%`;
    soleil.style.top = `${ps.y}%`;
    const pl = positionLune(t);
    lune.style.left = `${pl.x}%`;
    lune.style.top = `${pl.y}%`;
    const sombre = `brightness(${(0.42 + 0.58 * d).toFixed(2)})`;
    sol.style.filter = sombre;
    basseCour.style.filter = sombre;
  }

  function chante() {
    coq.classList.add("chante");
    bulle.classList.add("vue");
    plus(() => coq.classList.remove("chante"), 1500);
    plus(() => bulle.classList.remove("vue"), 2600);
  }

  function reveil() {
    troupe.classList.remove("dort");
    if (!arrives) {
      // La première fois, la troupe arrive en marchant, puis le coq chante.
      arrives = true;
      troupe.classList.remove("dehors");
      troupe.classList.add("marche");
      plus(() => troupe.classList.remove("marche"), 2600);
      plus(chante, 2800);
    } else {
      plus(chante, 300);
    }
  }

  function dodo() {
    troupe.classList.add("dort");
    bulle.classList.remove("vue");
  }

  function arreter() {
    cancelAnimationFrame(image);
    for (const m of minuteurs) clearTimeout(m);
    minuteurs = [];
  }

  /** Recommence à 4 h du matin, la nuit, sans la basse-cour. */
  function demarrer() {
    arreter();
    maintenant = 4;
    arrives = false;
    troupe.setAttribute("class", "troupe dehors");
    coq.classList.remove("chante");
    bulle.classList.remove("vue");
    dessiner(maintenant);
  }

  /** Fait avancer la journée jusqu'à "heure" (de 0 à 24, ex. 15.5 pour 15 h 30). */
  function allerA(heure) {
    cancelAnimationFrame(image);
    const depart = maintenant;
    const fin = prochainMoment(depart, heure);
    const duree = calme ? 1 : dureeAnimation(fin - depart);
    const t0 = performance.now();
    const etape = (instant) => {
      const k = Math.min(1, (instant - t0) / duree);
      const doux = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const avant = maintenant;
      maintenant = depart + (fin - depart) * doux;
      for (const e of evenements(avant, maintenant)) (e === "reveil" ? reveil : dodo)();
      dessiner(maintenant);
      if (k < 1) image = requestAnimationFrame(etape);
    };
    image = requestAnimationFrame(etape);
  }

  demarrer();
  return { demarrer, allerA, arreter };
}
