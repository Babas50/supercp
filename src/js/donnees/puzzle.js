// Images du puzzle : des animaux dans leur paysage, et de temps en temps un dinosaure.
// Contenu à relire par un adulte (noms et découpage en syllabes).
//
// Comment écrire une image :
// - article : « le », « la » ou « l' » (affiché en gris devant le nom) ;
// - syllabes : découpage oral scolaire, comme dans « Lis les mots » (va-che) ;
//   en recollant les syllabes, on retrouve le nom ;
// - dino : true pour un dinosaure (tiré de temps en temps, voir moteur/puzzle.js) ;
// - decor : le paysage, en quelques mots (pour les adultes et les tests) ;
// - dessin : une fonction qui fabrique l'image en SVG, 1200 x 900 (format 4:3).
//   Formes simples et couleurs pleines : rien à télécharger, net sur tous les
//   écrans, et le puzzle marche sans connexion.

// ---------- Petits outils de dessin ----------

const W = 1200;
const H = 900;

/** Dégradé vertical (ou horizontal) ; "id" doit être unique dans toute l'appli. */
const degrade = (id, haut, bas, horizontal = false) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">` +
  `<stop offset="0" stop-color="${haut}"/><stop offset="1" stop-color="${bas}"/></linearGradient>`;

/** Le ciel : un dégradé sur toute l'image. */
const ciel = (id, haut, bas) =>
  `<defs>${degrade(id, haut, bas)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;

const nuage = (x, y, t = 1, couleur = "#fff", opacite = 0.9) =>
  `<g transform="translate(${x} ${y}) scale(${t})" fill="${couleur}" opacity="${opacite}">` +
  `<ellipse cx="0" cy="0" rx="60" ry="34"/><ellipse cx="50" cy="-22" rx="52" ry="42"/>` +
  `<ellipse cx="105" cy="0" rx="58" ry="32"/><rect x="-10" y="0" width="125" height="30" rx="15"/></g>`;

const soleil = (x, y, r, couleur = "#ffd166", halo = "#fff3c4") =>
  `<circle cx="${x}" cy="${y}" r="${r * 1.35}" fill="${halo}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${couleur}"/>`;

/** Un œil brillant. */
const oeil = (x, y, r = 10) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#2d2a32"/>` +
  `<circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;

/** Une colline : de x0 à x1, sommet en y, base en bas de l'image. */
const sol = (d, couleur) => `<path d="${d} V${H} H0Z" fill="${couleur}"/>`;

const sapin = (x, y, t, couleur) =>
  `<g transform="translate(${x} ${y}) scale(${t})"><rect x="-12" y="0" width="24" height="50" fill="#6b4226"/>` +
  `<path d="M0 -230 L80 -110 H40 L100 -10 H-100 L-40 -110 H-80Z" fill="${couleur}"/></g>`;

const fleur = (x, y, t = 1, petale = "#fff", coeur = "#f1c40f") =>
  `<g transform="translate(${x} ${y}) scale(${t})"><path d="M0 0 V40" stroke="#3c8d3a" stroke-width="5"/>` +
  [0, 72, 144, 216, 288]
    .map((a) => `<ellipse cx="0" cy="-12" rx="8" ry="13" fill="${petale}" transform="rotate(${a})"/>`)
    .join("") +
  `<circle r="8" fill="${coeur}"/></g>`;

const touffe = (x, y, couleur, t = 1) =>
  `<path transform="translate(${x} ${y}) scale(${t})" d="M0 0 l10 -70 l8 70 l12 -55 l6 55 l14 -80 l4 80Z" fill="${couleur}"/>`;

const palmier = (x, y, t = 1) =>
  `<g transform="translate(${x} ${y}) scale(${t})"><path d="M0 0 Q-10 -90 15 -170" stroke="#8b5a2b" stroke-width="18" fill="none" stroke-linecap="round"/>` +
  `<path d="M15 -170 q-80 -10 -120 40 M15 -170 q80 -15 125 30 M15 -170 q-30 -60 -90 -60 M15 -170 q40 -60 100 -50" stroke="#2e9e4a" stroke-width="26" fill="none" stroke-linecap="round"/></g>`;

const fougere = (x, y, t, angle) =>
  `<g transform="translate(${x} ${y}) scale(${t}) rotate(${angle})"><path d="M0 0 Q10 -120 0 -220" stroke="#2c7a3b" stroke-width="10" fill="none"/>` +
  Array.from({ length: 7 }, (_, k) => {
    const cx = k % 2 ? 30 : -30;
    const cy = -30 - k * 27;
    return `<ellipse cx="${cx}" cy="${cy}" rx="38" ry="12" fill="#3f9b4d" transform="rotate(${k % 2 ? -25 : 25} ${cx} ${cy})"/>`;
  }).join("") +
  "</g>";

const vagues = (ys, opacite = 0.35) =>
  ys
    .map(
      (y, i) =>
        `<path d="M0 ${y} ${Array.from({ length: 13 }, () => `q50 ${i % 2 ? 18 : -18} 100 0`).join(" ")}" stroke="#fff" stroke-opacity="${opacite}" stroke-width="7" fill="none"/>`,
    )
    .join("");

// ---------- Les animaux ----------

function lion() {
  const criniere = Array.from({ length: 14 }, (_, k) => {
    const a = (k / 14) * Math.PI * 2;
    return `<circle cx="${(-150 + Math.cos(a) * 150).toFixed(1)}" cy="${(40 + Math.sin(a) * 150).toFixed(1)}" r="45" fill="#a0521d"/>`;
  }).join("");
  return (
    ciel("pz-lion-ciel", "#ffb347", "#ffe29a") +
    soleil(930, 230, 82) +
    nuage(120, 150, 1.1, "#fff", 0.8) +
    nuage(520, 110, 0.8, "#fff", 0.7) +
    sol("M0 520 Q200 470 400 510 T800 500 T1200 490", "#d9a441") +
    sol("M0 600 Q300 560 600 600 T1200 590", "#d09232") +
    // Acacia
    `<path d="M190 600 L205 400 L230 400 L240 600Z" fill="#7a4b26"/>` +
    `<path d="M215 420 L150 360 M222 410 L300 350" stroke="#7a4b26" stroke-width="14" stroke-linecap="round"/>` +
    `<ellipse cx="220" cy="345" rx="190" ry="45" fill="#5b8a2b"/><ellipse cx="200" cy="320" rx="130" ry="35" fill="#6ea03a"/>` +
    // Girafe au loin
    `<g transform="translate(1010 455) scale(0.55)" fill="#e8a33a"><rect x="0" y="40" width="80" height="45" rx="20"/><rect x="58" y="-60" width="16" height="110"/><ellipse cx="72" cy="-62" rx="22" ry="12"/><rect x="5" y="80" width="10" height="60"/><rect x="60" y="80" width="10" height="60"/></g>` +
    [60, 340, 520, 760, 1100].map((x) => touffe(x, 860, "#a8742a")).join("") +
    // Le lion
    `<g transform="translate(600 560)">` +
    `<ellipse cx="60" cy="150" rx="230" ry="110" fill="#e9a23b"/>` +
    `<rect x="-130" y="190" width="55" height="120" rx="25" fill="#e9a23b"/><rect x="-40" y="200" width="55" height="115" rx="25" fill="#e9a23b"/>` +
    `<rect x="120" y="200" width="55" height="115" rx="25" fill="#e9a23b"/><rect x="210" y="190" width="55" height="120" rx="25" fill="#e9a23b"/>` +
    `<path d="M280 120 Q380 60 360 -10" stroke="#e9a23b" stroke-width="18" fill="none" stroke-linecap="round"/><ellipse cx="360" cy="-20" rx="22" ry="30" fill="#a0521d"/>` +
    `<circle cx="-150" cy="40" r="165" fill="#b4601f"/>${criniere}` +
    `<circle cx="-150" cy="45" r="115" fill="#f2b84b"/>` +
    `<circle cx="-235" cy="-50" r="28" fill="#f2b84b"/><circle cx="-65" cy="-50" r="28" fill="#f2b84b"/>` +
    oeil(-190, 20, 13) +
    oeil(-110, 20, 13) +
    `<ellipse cx="-150" cy="85" rx="55" ry="40" fill="#fff1d0"/><path d="M-172 62 L-128 62 L-150 85Z" fill="#6b3a1e"/>` +
    `<path d="M-150 85 V100 M-150 100 Q-170 118 -185 104 M-150 100 Q-130 118 -115 104" stroke="#6b3a1e" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    "</g>"
  );
}

function elephant() {
  return (
    ciel("pz-elephant-ciel", "#8fd3ff", "#e3f6ff") +
    soleil(1020, 150, 70) +
    nuage(180, 130, 1) +
    nuage(620, 90, 0.75) +
    sol("M0 470 Q300 430 600 460 T1200 450", "#9cc76a") +
    // Rivière
    `<path d="M0 640 Q300 600 600 640 T1200 620 V760 Q900 720 600 760 T0 740Z" fill="#4fb3e0"/>` +
    `<path d="M80 680 h120 M500 700 h150 M900 670 h110" stroke="#fff" stroke-opacity="0.5" stroke-width="7" stroke-linecap="round"/>` +
    palmier(110, 520, 1.2) +
    palmier(1110, 500, 1) +
    `<ellipse cx="300" cy="470" rx="90" ry="40" fill="#5f9e3d"/><ellipse cx="900" cy="460" rx="110" ry="45" fill="#5f9e3d"/>` +
    // L'éléphant
    `<g transform="translate(640 470)">` +
    `<ellipse cx="60" cy="90" rx="230" ry="150" fill="#9aa7b4"/>` +
    `<rect x="-120" y="170" width="70" height="150" rx="30" fill="#8a97a4"/><rect x="-20" y="180" width="70" height="140" rx="30" fill="#9aa7b4"/>` +
    `<rect x="130" y="170" width="70" height="150" rx="30" fill="#8a97a4"/><rect x="220" y="160" width="70" height="150" rx="30" fill="#9aa7b4"/>` +
    `<path d="M285 70 Q330 90 320 150" stroke="#9aa7b4" stroke-width="12" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="-130" cy="10" rx="115" ry="135" fill="#8a97a4"/>` +
    `<ellipse cx="-120" cy="15" rx="75" ry="95" fill="#e3b5c4"/>` +
    `<circle cx="-230" cy="0" r="110" fill="#a9b5c1"/>` +
    `<path d="M-300 40 Q-330 160 -280 230 Q-250 260 -235 220 Q-270 160 -250 60Z" fill="#a9b5c1"/>` +
    `<path d="M-285 70 Q-300 30 -330 50" stroke="#fff" stroke-width="18" fill="none" stroke-linecap="round"/>` +
    oeil(-250, -30, 12) +
    `<path d="M-200 60 Q-180 80 -165 60" stroke="#5d6b78" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    "</g>"
  );
}

function dauphin() {
  return (
    ciel("pz-dauphin-ciel", "#7fd3ff", "#d8f3ff") +
    soleil(210, 190, 70, "#fff3a6", "#fffbe0") +
    nuage(700, 140, 1) +
    nuage(980, 230, 0.7) +
    `<ellipse cx="1000" cy="470" rx="170" ry="45" fill="#f4d58d"/>` +
    palmier(985, 470, 1) +
    `<g transform="translate(330 430)"><path d="M0 30 h120 l-20 30 h-80Z" fill="#e74c3c"/><path d="M60 30 V-60 L110 25Z" fill="#fff"/><path d="M58 30 V-60" stroke="#6b4a2b" stroke-width="5"/></g>` +
    `<defs>${degrade("pz-dauphin-mer", "#1e90c8", "#0b4f8a")}</defs><rect y="480" width="${W}" height="420" fill="url(#pz-dauphin-mer)"/>` +
    vagues([520, 600, 690, 790]) +
    `<g transform="translate(560 520) rotate(-25)">` +
    `<path d="M-260 60 Q-120 -150 160 -40 Q230 -10 250 30 Q200 40 150 20 Q20 60 -120 120 Q-200 140 -260 60Z" fill="#5aa9d6"/>` +
    `<path d="M-200 90 Q-60 40 150 20 Q20 70 -120 125 Q-180 135 -200 90Z" fill="#dff1fb"/>` +
    `<path d="M-30 -75 Q10 -170 60 -60Z" fill="#4a90bd"/><path d="M-255 60 L-340 0 L-300 75 L-340 130Z" fill="#4a90bd"/>` +
    `<path d="M10 60 L40 120 L70 45Z" fill="#4a90bd"/>` +
    oeil(150, -10, 10) +
    `<path d="M200 25 Q215 35 235 30" stroke="#2d5f80" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    "</g>" +
    [[330, 700], [370, 660], [420, 690], [800, 640], [850, 600]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff" opacity="0.8"/>`)
      .join("") +
    `<g fill="#ffb02e"><ellipse cx="200" cy="800" rx="40" ry="20"/><path d="M160 800 l-30 -20 v40Z"/><ellipse cx="1050" cy="760" rx="34" ry="17"/><path d="M1084 760 l26 -18 v36Z"/></g>`
  );
}

function tortue() {
  return (
    ciel("pz-tortue-ciel", "#6ec6ff", "#d6f1ff") +
    soleil(980, 160, 75, "#ffe066") +
    nuage(160, 140, 0.9) +
    nuage(560, 100, 0.7) +
    `<rect y="380" width="${W}" height="200" fill="#2a9fd6"/>` +
    vagues([420, 480], 0.4) +
    `<path d="M0 560 Q200 520 420 545 T820 530 T1200 520 V580 H0Z" fill="#bfe9f7"/>` +
    sol("M0 570 Q300 545 600 575 T1200 560", "#f6d98b") +
    palmier(1080, 600, 1.1) +
    // Coquillages et étoile de mer
    `<path d="M180 800 l14 -40 l14 40Z M182 800 q12 12 24 0" fill="#f7a8b8"/>` +
    `<g transform="translate(980 800)" fill="#ff8a5b"><path d="M0 -40 L12 -12 L42 -12 L18 6 L28 36 L0 18 L-28 36 L-18 6 L-42 -12 L-12 -12Z"/></g>` +
    `<ellipse cx="300" cy="700" rx="22" ry="14" fill="#fff4e0"/>` +
    // La tortue
    `<g transform="translate(600 690)">` +
    `<ellipse cx="-180" cy="60" rx="55" ry="30" fill="#8fce6a" transform="rotate(-20 -180 60)"/>` +
    `<ellipse cx="170" cy="70" rx="55" ry="30" fill="#8fce6a" transform="rotate(20 170 70)"/>` +
    `<path d="M200 10 L260 0 L210 40Z" fill="#8fce6a"/>` +
    `<circle cx="-250" cy="-20" r="62" fill="#8fce6a"/>` +
    oeil(-265, -35, 11) +
    `<path d="M-290 0 Q-270 15 -250 5" stroke="#3d6b2a" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M-210 50 Q-200 -170 0 -170 Q200 -170 210 50Z" fill="#3f8f4f"/>` +
    `<path d="M-120 -40 l60 -70 h120 l60 70 l-60 70 h-120Z" fill="#62b06c"/>` +
    `<path d="M-210 50 Q0 80 210 50" stroke="#2f6e3c" stroke-width="16" fill="none" stroke-linecap="round"/>` +
    "</g>"
  );
}

function renard() {
  return (
    ciel("pz-renard-ciel", "#9ad0f5", "#e6f6ff") +
    nuage(150, 120, 0.9) +
    nuage(820, 90, 1) +
    `<path d="M0 470 L230 180 L420 470Z" fill="#8a9bb3"/><path d="M230 180 L280 245 L250 235 L230 260 L205 240 L180 245Z" fill="#fff"/>` +
    `<path d="M300 470 L600 120 L880 470Z" fill="#7186a3"/><path d="M600 120 L665 196 L630 186 L600 215 L572 190 L535 196Z" fill="#fff"/>` +
    `<path d="M760 470 L1010 210 L1200 400 V470Z" fill="#8a9bb3"/><path d="M1010 210 L1060 262 L1030 255 L1010 275 L990 255 L960 262Z" fill="#fff"/>` +
    `<defs>${degrade("pz-renard-herbe", "#7cc36b", "#4e9a43")}</defs><rect y="460" width="${W}" height="440" fill="url(#pz-renard-herbe)"/>` +
    sapin(80, 520, 1.1, "#2f7d3a") +
    sapin(260, 500, 0.8, "#3b8f45") +
    sapin(980, 520, 1.15, "#2f7d3a") +
    sapin(1130, 500, 0.9, "#3b8f45") +
    sapin(830, 495, 0.7, "#3b8f45") +
    `<g transform="translate(180 780)"><rect x="-10" y="0" width="20" height="40" rx="6" fill="#fff4e0"/><path d="M-40 5 Q0 -50 40 5Z" fill="#e74c3c"/><circle cx="-12" cy="-12" r="6" fill="#fff"/><circle cx="12" cy="-8" r="5" fill="#fff"/></g>` +
    fleur(400, 830, 0.8) +
    fleur(760, 840, 0.8) +
    fleur(1050, 820, 0.9, "#f7a8d8") +
    `<g transform="translate(600 610)">` +
    `<path d="M110 170 Q300 160 280 20 Q260 -40 220 0 Q240 100 90 120Z" fill="#e8742a"/>` +
    `<path d="M260 -10 Q285 -50 255 -60 Q215 -45 222 2Z" fill="#fff"/>` +
    `<ellipse cx="0" cy="110" rx="140" ry="130" fill="#e8742a"/><ellipse cx="0" cy="130" rx="75" ry="100" fill="#fff4e8"/>` +
    `<rect x="-80" y="200" width="50" height="60" rx="22" fill="#5a2f17"/><rect x="30" y="200" width="50" height="60" rx="22" fill="#5a2f17"/>` +
    `<path d="M-140 -150 L-100 -270 L-40 -170Z" fill="#e8742a"/><path d="M140 -150 L100 -270 L40 -170Z" fill="#e8742a"/>` +
    `<path d="M-115 -170 L-98 -235 L-65 -180Z" fill="#5a2f17"/><path d="M115 -170 L98 -235 L65 -180Z" fill="#5a2f17"/>` +
    `<path d="M-150 -130 Q0 -230 150 -130 Q120 0 0 30 Q-120 0 -150 -130Z" fill="#e8742a"/>` +
    `<path d="M-110 -70 Q-50 -40 0 30 Q50 -40 110 -70 Q90 10 0 40 Q-90 10 -110 -70Z" fill="#fff4e8"/>` +
    oeil(-55, -100, 12) +
    oeil(55, -100, 12) +
    `<ellipse cx="0" cy="25" rx="17" ry="12" fill="#2d2a32"/>` +
    "</g>"
  );
}

function ours() {
  return (
    ciel("pz-ours-ciel", "#a7d8ff", "#eef8ff") +
    nuage(900, 120, 0.9) +
    `<path d="M-50 520 L280 140 L600 520Z" fill="#7d8fa8"/><path d="M280 140 L350 222 L310 210 L280 240 L250 212 L210 222Z" fill="#fff"/>` +
    `<path d="M450 520 L800 200 L1250 520Z" fill="#94a5bb"/><path d="M800 200 L870 265 L830 258 L800 285 L772 258 L730 265Z" fill="#fff"/>` +
    // Lac de montagne
    sol("M0 500 Q600 470 1200 500", "#6fb35a") +
    `<ellipse cx="900" cy="560" rx="260" ry="45" fill="#5fb7e5"/><path d="M780 560 h90 M930 575 h70" stroke="#fff" stroke-opacity="0.6" stroke-width="6" stroke-linecap="round"/>` +
    sapin(120, 560, 1, "#2f7d3a") +
    sapin(260, 540, 0.75, "#3b8f45") +
    sapin(1120, 580, 1.1, "#2f7d3a") +
    `<ellipse cx="200" cy="820" rx="60" ry="32" fill="#9aa0a6"/><ellipse cx="1000" cy="840" rx="80" ry="38" fill="#8d939a"/>` +
    fleur(330, 840, 0.8, "#c39bd3") +
    fleur(860, 830, 0.8) +
    // L'ours
    `<g transform="translate(560 600)">` +
    `<ellipse cx="80" cy="80" rx="250" ry="150" fill="#8b5a3c"/>` +
    `<rect x="-120" y="150" width="80" height="140" rx="35" fill="#7a4d32"/><rect x="0" y="160" width="80" height="130" rx="35" fill="#8b5a3c"/>` +
    `<rect x="170" y="150" width="80" height="140" rx="35" fill="#7a4d32"/><rect x="260" y="140" width="80" height="140" rx="35" fill="#8b5a3c"/>` +
    `<circle cx="-170" cy="-10" r="125" fill="#9a6644"/>` +
    `<circle cx="-260" cy="-110" r="42" fill="#9a6644"/><circle cx="-260" cy="-110" r="22" fill="#c48b62"/>` +
    `<circle cx="-80" cy="-115" r="42" fill="#9a6644"/><circle cx="-80" cy="-115" r="22" fill="#c48b62"/>` +
    oeil(-215, -30, 12) +
    oeil(-125, -30, 12) +
    `<ellipse cx="-170" cy="45" rx="60" ry="45" fill="#d9a77c"/><ellipse cx="-170" cy="25" rx="22" ry="15" fill="#2d2a32"/>` +
    `<path d="M-170 40 V60 M-170 60 Q-188 75 -200 64 M-170 60 Q-152 75 -140 64" stroke="#2d2a32" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    "</g>"
  );
}

function grenouille() {
  const roseau = (x, y, t) =>
    `<g transform="translate(${x} ${y}) scale(${t})"><path d="M0 0 V-260" stroke="#4e8b3a" stroke-width="10"/><rect x="-14" y="-300" width="28" height="90" rx="14" fill="#8b5a2b"/>` +
    `<path d="M0 -40 Q-60 -120 -40 -200 M0 -20 Q50 -100 60 -170" stroke="#5ea34a" stroke-width="12" fill="none" stroke-linecap="round"/></g>`;
  const nenuphar = (x, y, t) =>
    `<g transform="translate(${x} ${y}) scale(${t})"><path d="M0 0 L95 -18 A95 38 0 1 1 95 18Z" fill="#4caf50"/></g>`;
  return (
    ciel("pz-grenouille-ciel", "#b5e3ff", "#f0fbff") +
    soleil(170, 150, 60) +
    nuage(700, 120, 0.9) +
    sol("M0 380 Q300 340 600 370 T1200 360", "#7cc36b") +
    sapin(1000, 380, 0.7, "#3b8f45") +
    sapin(1120, 370, 0.85, "#2f7d3a") +
    `<defs>${degrade("pz-grenouille-eau", "#56b9d6", "#2f7fa8")}</defs>` +
    `<path d="M0 450 Q600 400 1200 450 V${H} H0Z" fill="url(#pz-grenouille-eau)"/>` +
    `<path d="M120 560 h120 M780 520 h140 M300 800 h160 M900 760 h120" stroke="#fff" stroke-opacity="0.4" stroke-width="7" stroke-linecap="round"/>` +
    roseau(90, 640, 1) +
    roseau(150, 620, 0.8) +
    roseau(1110, 650, 1.05) +
    nenuphar(240, 720, 1) +
    nenuphar(880, 640, 0.8) +
    `<g transform="translate(900 610)"><circle r="18" fill="#ffb3c7"/><circle r="8" fill="#ffe066"/></g>` +
    // Libellule
    `<g transform="translate(820 260)"><ellipse cx="0" cy="0" rx="60" ry="9" fill="#3f8fd4"/><ellipse cx="-12" cy="-22" rx="34" ry="14" fill="#bfe6ff" opacity="0.8"/><ellipse cx="18" cy="-22" rx="34" ry="14" fill="#bfe6ff" opacity="0.8"/><circle cx="62" cy="0" r="12" fill="#3f8fd4"/></g>` +
    // La grenouille, assise sur un grand nénuphar
    nenuphar(570, 760, 2.3) +
    `<g transform="translate(560 650)">` +
    `<ellipse cx="0" cy="40" rx="170" ry="120" fill="#6cc04a"/>` +
    `<ellipse cx="-150" cy="120" rx="80" ry="40" fill="#5aaa3c"/><ellipse cx="150" cy="120" rx="80" ry="40" fill="#5aaa3c"/>` +
    `<ellipse cx="0" cy="70" rx="100" ry="70" fill="#d9f2b4"/>` +
    `<circle cx="-75" cy="-75" r="55" fill="#6cc04a"/><circle cx="75" cy="-75" r="55" fill="#6cc04a"/>` +
    `<circle cx="-75" cy="-78" r="36" fill="#fff"/><circle cx="75" cy="-78" r="36" fill="#fff"/>` +
    oeil(-70, -78, 18) +
    oeil(80, -78, 18) +
    `<path d="M-90 10 Q0 70 90 10" stroke="#2f6b26" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    `<circle cx="-110" cy="-10" r="14" fill="#f7a8b8" opacity="0.7"/><circle cx="110" cy="-10" r="14" fill="#f7a8b8" opacity="0.7"/>` +
    "</g>"
  );
}

function vache() {
  return (
    ciel("pz-vache-ciel", "#8fd0ff", "#e8f7ff") +
    soleil(1040, 140, 65) +
    nuage(160, 120, 1) +
    nuage(560, 160, 0.7) +
    sol("M0 430 Q250 360 500 420 T1000 400 T1200 410", "#8fcf6a") +
    // Grange
    `<g transform="translate(860 300)"><rect x="0" y="60" width="200" height="140" fill="#d64541"/><path d="M-20 70 L100 -10 L220 70Z" fill="#8e2f2b"/><rect x="70" y="110" width="60" height="90" fill="#fff"/><path d="M70 110 L130 200 M130 110 L70 200" stroke="#d64541" stroke-width="8"/></g>` +
    sol("M0 520 Q300 480 600 520 T1200 510", "#6fbf4f") +
    // Barrière
    `<g fill="#f3e2c3">${[40, 160, 280].map((x) => `<rect x="${x}" y="520" width="22" height="120" rx="6"/>`).join("")}<rect x="30" y="545" width="290" height="18" rx="6"/><rect x="30" y="595" width="290" height="18" rx="6"/></g>` +
    fleur(120, 800, 0.9) +
    fleur(260, 840, 0.8, "#ffe066", "#e67e22") +
    fleur(1000, 820, 0.9) +
    fleur(1120, 780, 0.8, "#f7a8d8") +
    // La vache
    `<g transform="translate(640 620)">` +
    `<rect x="-120" y="-60" width="380" height="200" rx="90" fill="#fff"/>` +
    `<path d="M-40 -60 Q20 0 -20 60 Q-80 40 -100 -20Z" fill="#2d2a32"/><ellipse cx="150" cy="20" rx="60" ry="50" fill="#2d2a32"/>` +
    `<rect x="-90" y="100" width="50" height="140" rx="22" fill="#fff"/><rect x="0" y="110" width="50" height="130" rx="22" fill="#fff"/>` +
    `<rect x="140" y="110" width="50" height="130" rx="22" fill="#fff"/><rect x="210" y="100" width="50" height="140" rx="22" fill="#fff"/>` +
    `<rect x="-90" y="220" width="50" height="22" rx="8" fill="#5a3a26"/><rect x="0" y="220" width="50" height="22" rx="8" fill="#5a3a26"/><rect x="140" y="220" width="50" height="22" rx="8" fill="#5a3a26"/><rect x="210" y="220" width="50" height="22" rx="8" fill="#5a3a26"/>` +
    `<ellipse cx="60" cy="140" rx="40" ry="22" fill="#f7a8b8"/>` +
    `<path d="M255 0 Q300 40 285 110" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="285" cy="115" r="14" fill="#2d2a32"/>` +
    `<path d="M-230 -150 Q-250 -200 -215 -205 M-110 -150 Q-90 -200 -125 -205" stroke="#e8d5a8" stroke-width="16" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="-245" cy="-110" rx="45" ry="22" fill="#fff" transform="rotate(-20 -245 -110)"/><ellipse cx="-95" cy="-110" rx="45" ry="22" fill="#fff" transform="rotate(20 -95 -110)"/>` +
    `<rect x="-240" y="-170" width="140" height="190" rx="70" fill="#fff"/>` +
    `<path d="M-240 -120 Q-200 -170 -170 -150 Q-200 -90 -240 -80Z" fill="#2d2a32"/>` +
    oeil(-205, -90, 11) +
    oeil(-135, -90, 11) +
    `<ellipse cx="-170" cy="-5" rx="80" ry="55" fill="#f7b6c2"/><ellipse cx="-195" cy="-10" rx="10" ry="14" fill="#c46a7a"/><ellipse cx="-145" cy="-10" rx="10" ry="14" fill="#c46a7a"/>` +
    "</g>"
  );
}

function hibou() {
  const etoile = (x, y, t) =>
    `<path transform="translate(${x} ${y}) scale(${t})" d="M0 -20 L6 -6 L20 0 L6 6 L0 20 L-6 6 L-20 0 L-6 -6Z" fill="#fff6c9"/>`;
  return (
    ciel("pz-hibou-ciel", "#14204a", "#3c4f8f") +
    `<circle cx="960" cy="180" r="90" fill="#fff6c9"/><circle cx="1000" cy="160" r="80" fill="#1c2a5c"/>` +
    [[150, 120, 1], [320, 220, 0.7], [520, 90, 0.9], [700, 200, 0.6], [1120, 320, 0.8], [80, 330, 0.6], [820, 80, 0.7]]
      .map(([x, y, t]) => etoile(x, y, t))
      .join("") +
    sol("M0 640 Q300 600 600 630 T1200 620", "#1f4d3a") +
    sapin(120, 680, 1.3, "#163d2d") +
    sapin(330, 660, 1, "#1d4a37") +
    sapin(900, 670, 1.1, "#1d4a37") +
    sapin(1100, 690, 1.35, "#163d2d") +
    // Lucioles
    [[250, 760], [480, 820], [760, 780], [1000, 830], [640, 720]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#fff59d"/><circle cx="${x}" cy="${y}" r="20" fill="#fff59d" opacity="0.25"/>`)
      .join("") +
    // La branche
    `<path d="M0 640 Q400 600 1000 650 L1000 680 Q400 640 0 690Z" fill="#6b4226"/>` +
    `<path d="M780 640 Q850 580 900 590" stroke="#6b4226" stroke-width="16" fill="none" stroke-linecap="round"/><ellipse cx="920" cy="585" rx="34" ry="16" fill="#3f8f4f"/>` +
    // Le hibou
    `<g transform="translate(560 430)">` +
    `<ellipse cx="0" cy="40" rx="160" ry="200" fill="#a0724e"/>` +
    `<path d="M-150 -110 L-110 -230 L-60 -150Z M150 -110 L110 -230 L60 -150Z" fill="#a0724e"/>` +
    `<ellipse cx="0" cy="90" rx="100" ry="130" fill="#e3c39d"/>` +
    [[-40, 40], [40, 40], [0, 90], [-50, 130], [50, 130], [0, 170]]
      .map(([x, y]) => `<path d="M${x - 15} ${y} q15 15 30 0" stroke="#b08a63" stroke-width="5" fill="none" stroke-linecap="round"/>`)
      .join("") +
    `<ellipse cx="-150" cy="60" rx="45" ry="120" fill="#8a5f3e" transform="rotate(12 -150 60)"/><ellipse cx="150" cy="60" rx="45" ry="120" fill="#8a5f3e" transform="rotate(-12 150 60)"/>` +
    `<circle cx="-65" cy="-80" r="62" fill="#f5e6c8"/><circle cx="65" cy="-80" r="62" fill="#f5e6c8"/>` +
    `<circle cx="-65" cy="-80" r="34" fill="#ffb300"/><circle cx="65" cy="-80" r="34" fill="#ffb300"/>` +
    oeil(-65, -80, 20) +
    oeil(65, -80, 20) +
    `<path d="M-18 -40 L18 -40 L0 -5Z" fill="#f39c12"/>` +
    `<path d="M-60 235 v20 M-40 235 v20 M40 235 v20 M60 235 v20" stroke="#f39c12" stroke-width="10" stroke-linecap="round"/>` +
    "</g>"
  );
}

function singe() {
  const feuille = (x, y, t, angle, couleur = "#2e8b3e") =>
    `<path transform="translate(${x} ${y}) scale(${t}) rotate(${angle})" d="M0 0 Q60 -80 0 -200 Q-60 -80 0 0Z" fill="${couleur}"/>`;
  return (
    ciel("pz-singe-ciel", "#bfe8c8", "#eefbea") +
    // Arbres de la jungle au fond
    `<rect x="60" y="0" width="70" height="${H}" fill="#7a5233"/><rect x="1020" y="0" width="80" height="${H}" fill="#7a5233"/>` +
    `<ellipse cx="200" cy="40" rx="320" ry="140" fill="#3f9b4d"/><ellipse cx="1000" cy="30" rx="340" ry="150" fill="#3f9b4d"/><ellipse cx="600" cy="-10" rx="300" ry="110" fill="#4cae5a"/>` +
    sol("M0 700 Q300 660 600 690 T1200 680", "#4f9a3d") +
    feuille(40, 900, 1.6, 30) +
    feuille(160, 900, 1.3, -20, "#3fa04e") +
    feuille(1180, 900, 1.7, -30) +
    feuille(1050, 900, 1.2, 15, "#3fa04e") +
    // Liane et bananes
    `<path d="M300 0 Q330 200 280 380" stroke="#4e8b3a" stroke-width="12" fill="none"/>` +
    `<path d="M880 0 Q850 220 900 330" stroke="#4e8b3a" stroke-width="12" fill="none"/>` +
    `<g transform="translate(900 340)" fill="#ffd93b"><path d="M0 0 Q-40 60 -10 110 Q0 60 10 0Z"/><path d="M8 0 Q40 60 20 110 Q20 60 14 0Z"/><path d="M0 0 Q-10 70 5 120 Q12 60 6 0Z"/></g>` +
    [[420, 780], [760, 800]].map(([x, y]) => fleur(x, y, 1.1, "#ff6f91", "#ffe066")).join("") +
    // Le singe, suspendu à la liane par un bras
    `<path d="M535 0 Q545 120 535 235" stroke="#4e8b3a" stroke-width="14" fill="none"/>` +
    `<g transform="translate(600 450)">` +
    `<path d="M80 150 Q240 200 230 60 Q225 10 200 30" stroke="#7b4a2a" stroke-width="22" fill="none" stroke-linecap="round"/>` +
    `<path d="M-80 10 Q-110 -110 -65 -205" stroke="#7b4a2a" stroke-width="34" fill="none" stroke-linecap="round"/><circle cx="-65" cy="-212" r="26" fill="#d9a77c"/>` +
    `<ellipse cx="0" cy="90" rx="120" ry="140" fill="#7b4a2a"/><ellipse cx="0" cy="110" rx="75" ry="100" fill="#d9a77c"/>` +
    `<path d="M80 30 Q160 80 140 160" stroke="#7b4a2a" stroke-width="34" fill="none" stroke-linecap="round"/>` +
    `<path d="M-60 200 Q-90 280 -60 330 M60 200 Q90 280 60 330" stroke="#7b4a2a" stroke-width="36" fill="none" stroke-linecap="round"/>` +
    `<circle cx="-130" cy="-100" r="40" fill="#7b4a2a"/><circle cx="-130" cy="-100" r="22" fill="#d9a77c"/>` +
    `<circle cx="130" cy="-100" r="40" fill="#7b4a2a"/><circle cx="130" cy="-100" r="22" fill="#d9a77c"/>` +
    `<circle cx="0" cy="-90" r="110" fill="#7b4a2a"/>` +
    `<path d="M-80 -90 Q-80 -150 -20 -140 Q0 -125 20 -140 Q80 -150 80 -90 Q80 0 0 10 Q-80 0 -80 -90Z" fill="#e8bf94"/>` +
    oeil(-35, -100, 13) +
    oeil(35, -100, 13) +
    `<ellipse cx="-10" cy="-60" rx="5" ry="4" fill="#5a3a26"/><ellipse cx="10" cy="-60" rx="5" ry="4" fill="#5a3a26"/>` +
    `<path d="M-35 -35 Q0 -5 35 -35" stroke="#5a3a26" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    "</g>"
  );
}

function lapin() {
  const carotte = (x, y) =>
    `<g transform="translate(${x} ${y})"><path d="M-10 -10 Q-20 -45 -5 -55 M0 -10 Q0 -50 10 -60 M10 -10 Q25 -45 15 -55" stroke="#3c8d3a" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="-4" rx="20" ry="9" fill="#e67e22"/></g>`;
  return (
    ciel("pz-lapin-ciel", "#9fd8ff", "#f0faff") +
    soleil(200, 150, 65) +
    `<path d="M300 260 a220 220 0 0 1 440 0" stroke="#ff8a80" stroke-width="18" fill="none"/>` +
    `<path d="M318 260 a202 202 0 0 1 404 0" stroke="#ffd180" stroke-width="18" fill="none"/>` +
    `<path d="M336 260 a184 184 0 0 1 368 0" stroke="#a5d6a7" stroke-width="18" fill="none"/>` +
    `<path d="M354 260 a166 166 0 0 1 332 0" stroke="#90caf9" stroke-width="18" fill="none"/>` +
    nuage(280, 260, 0.8) +
    nuage(660, 260, 0.8) +
    nuage(950, 130, 0.9) +
    sol("M0 460 Q300 400 600 450 T1200 430", "#a5d97a") +
    sol("M0 560 Q400 520 800 560 T1200 550", "#7cc65a") +
    // Potager
    `<path d="M780 640 h360 v120 h-360Z" fill="#8d6e4a"/>` +
    [830, 900, 970, 1040, 1100].map((x) => carotte(x, 700)).join("") +
    [60, 160, 260, 420, 1150].map((x, i) => fleur(x, 600 + (i % 2) * 180, 0.9, i % 2 ? "#ffd1dc" : "#fff")).join("") +
    // Le lapin
    `<g transform="translate(470 620)">` +
    `<circle cx="150" cy="140" r="38" fill="#fff"/>` +
    `<ellipse cx="60" cy="110" rx="140" ry="120" fill="#e9e3dc"/>` +
    `<ellipse cx="120" cy="200" rx="75" ry="40" fill="#e9e3dc"/><ellipse cx="-30" cy="215" rx="45" ry="25" fill="#e9e3dc"/>` +
    `<ellipse cx="-60" cy="-200" rx="34" ry="110" fill="#e9e3dc" transform="rotate(-12 -60 -200)"/>` +
    `<ellipse cx="-60" cy="-200" rx="17" ry="85" fill="#f7b6c2" transform="rotate(-12 -60 -200)"/>` +
    `<ellipse cx="30" cy="-200" rx="34" ry="110" fill="#e9e3dc" transform="rotate(14 30 -200)"/>` +
    `<ellipse cx="30" cy="-200" rx="17" ry="85" fill="#f7b6c2" transform="rotate(14 30 -200)"/>` +
    `<circle cx="-20" cy="-30" r="105" fill="#f2ede8"/>` +
    oeil(-60, -45, 13) +
    oeil(20, -45, 13) +
    `<ellipse cx="-20" cy="0" rx="14" ry="10" fill="#f48fb1"/>` +
    `<path d="M-20 10 V25 M-20 25 Q-35 38 -45 28 M-20 25 Q-5 38 5 28" stroke="#8d6e63" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M-60 5 h-60 M-60 18 l-55 12 M20 5 h60 M20 18 l55 12" stroke="#bcaaa4" stroke-width="3"/>` +
    "</g>"
  );
}

function chameau() {
  return (
    ciel("pz-chameau-ciel", "#ffcf7a", "#fff1d0") +
    soleil(960, 190, 95, "#ffb347", "#ffe0a3") +
    `<path d="M0 520 Q250 380 520 500 T1200 470 V${H} H0Z" fill="#f2c27b"/>` +
    `<path d="M0 640 Q300 560 650 640 T1200 610 V${H} H0Z" fill="#e8ad5e"/>` +
    // Oasis
    `<ellipse cx="200" cy="560" rx="150" ry="30" fill="#4fb3e0"/>` +
    palmier(120, 560, 1.1) +
    palmier(290, 560, 0.85) +
    `<path d="M0 760 Q300 730 600 770 T1200 750" stroke="#d99a48" stroke-width="10" fill="none"/>` +
    // Le chameau
    `<g transform="translate(640 620)">` +
    `<path d="M-160 20 Q-140 -110 -60 -80 Q-20 -170 40 -80 Q90 -170 150 -70 Q230 -60 220 40 Q200 90 -140 90 Q-180 70 -160 20Z" fill="#c98b4a"/>` +
    `<rect x="-140" y="60" width="40" height="190" rx="18" fill="#b97b3d"/><rect x="-70" y="70" width="40" height="180" rx="18" fill="#c98b4a"/>` +
    `<rect x="130" y="60" width="40" height="190" rx="18" fill="#b97b3d"/><rect x="185" y="50" width="40" height="190" rx="18" fill="#c98b4a"/>` +
    `<path d="M225 10 Q260 40 250 110" stroke="#c98b4a" stroke-width="12" fill="none" stroke-linecap="round"/>` +
    `<path d="M-150 30 Q-220 -20 -230 -170" stroke="#c98b4a" stroke-width="70" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="-280" cy="-190" rx="85" ry="50" fill="#c98b4a"/>` +
    `<ellipse cx="-230" cy="-238" rx="14" ry="22" fill="#b97b3d"/>` +
    oeil(-275, -205, 11) +
    `<ellipse cx="-350" cy="-185" rx="6" ry="9" fill="#5a3a26"/>` +
    `<path d="M-360 -160 Q-330 -145 -300 -158" stroke="#5a3a26" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    // Tapis coloré sur les bosses
    `<path d="M-60 -60 Q40 -40 120 -55 L130 10 Q40 30 -60 10Z" fill="#e74c3c"/><path d="M-60 -10 Q40 10 125 -10" stroke="#ffd166" stroke-width="10" fill="none"/>` +
    "</g>"
  );
}

// ---------- Les dinosaures ----------

function triceratops() {
  return (
    ciel("pz-triceratops-ciel", "#ffcf9e", "#ffeedd") +
    nuage(80, 140, 0.9, "#fff", 0.85) +
    `<path d="M560 500 L800 170 L880 170 L1140 500Z" fill="#8d6e63"/>` +
    `<path d="M800 170 L880 170 L860 250 L835 215 L815 260Z" fill="#ff7b39"/><path d="M830 175 Q870 300 900 330 Q860 320 845 260" fill="#ff7b39"/>` +
    `<circle cx="850" cy="120" r="45" fill="#b0a7a3" opacity="0.8"/><circle cx="900" cy="70" r="55" fill="#c8c0bc" opacity="0.7"/><circle cx="960" cy="30" r="45" fill="#d9d2ce" opacity="0.6"/>` +
    `<g transform="translate(320 200)" fill="#7b5ea7"><path d="M0 0 L-110 -40 L-40 10Z"/><path d="M0 0 L110 -40 L40 10Z"/><ellipse cx="0" cy="5" rx="30" ry="14"/><path d="M25 0 L65 -5 L28 12Z"/></g>` +
    `<defs>${degrade("pz-triceratops-herbe", "#9bc55a", "#6c9a37")}</defs><rect y="480" width="${W}" height="420" fill="url(#pz-triceratops-herbe)"/>` +
    `<ellipse cx="200" cy="560" rx="130" ry="30" fill="#5fb3d9"/>` +
    fougere(90, 870, 1.2, -10) +
    fougere(1110, 880, 1.3, 12) +
    fougere(1010, 600, 0.7, 5) +
    `<g transform="translate(560 590)">` +
    `<path d="M300 60 Q420 80 440 150 Q380 120 290 140Z" fill="#4fa38a"/>` +
    `<ellipse cx="120" cy="100" rx="230" ry="130" fill="#5bb89b"/>` +
    [0, 80, 160, 240].map((x) => `<circle cx="${x}" cy="80" r="20" fill="#4a9d83"/>`).join("") +
    `<rect x="-20" y="180" width="70" height="110" rx="28" fill="#4fa38a"/><rect x="200" y="180" width="70" height="110" rx="28" fill="#4fa38a"/>` +
    `<rect x="40" y="190" width="60" height="95" rx="26" fill="#5bb89b"/><rect x="260" y="185" width="60" height="100" rx="26" fill="#5bb89b"/>` +
    `<path d="M-70 -120 Q-30 -170 20 -110 Q60 -40 20 30 L-130 60Z" fill="#f2a65a"/>` +
    [[-70, -110], [-30, -105], [5, -80], [20, -40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#e67e22"/>`).join("") +
    `<ellipse cx="-130" cy="60" rx="120" ry="85" fill="#5bb89b"/>` +
    `<path d="M-235 70 Q-275 70 -260 100 Q-230 110 -210 95Z" fill="#5bb89b"/>` +
    `<path d="M-150 -10 L-185 -130 L-125 -20Z" fill="#fff6e0"/><path d="M-90 0 L-100 -125 L-60 -5Z" fill="#fff6e0"/>` +
    `<path d="M-235 40 L-262 -15 L-215 30Z" fill="#fff6e0"/>` +
    oeil(-150, 30, 12) +
    `<path d="M-235 95 Q-190 120 -150 100" stroke="#2f6b58" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    "</g>"
  );
}

function diplodocus() {
  return (
    ciel("pz-diplodocus-ciel", "#a6dcff", "#f2fbff") +
    soleil(180, 140, 60) +
    nuage(500, 110, 0.9) +
    `<path d="M600 470 L820 250 L960 380 L1060 300 L1250 470Z" fill="#9c8fb5"/>` +
    sol("M0 460 Q400 430 800 460 T1200 450", "#86c26a") +
    // Lac
    `<ellipse cx="320" cy="560" rx="300" ry="60" fill="#4fb3e0"/><path d="M180 560 h100 M380 575 h120" stroke="#fff" stroke-opacity="0.5" stroke-width="7" stroke-linecap="round"/>` +
    // Grand arbre préhistorique
    `<rect x="1020" y="250" width="50" height="420" rx="20" fill="#7a5233"/>` +
    `<ellipse cx="1045" cy="240" rx="150" ry="80" fill="#3f9b4d"/><ellipse cx="1000" cy="190" rx="100" ry="55" fill="#4cae5a"/>` +
    fougere(80, 880, 1.1, -8) +
    fougere(220, 900, 0.9, 10) +
    // Le diplodocus, qui allonge le cou vers l'arbre
    `<g transform="translate(560 640)">` +
    `<path d="M-200 60 Q-420 140 -560 40 Q-420 110 -220 10Z" fill="#a37fc9"/>` +
    `<ellipse cx="0" cy="40" rx="250" ry="140" fill="#b28ed8"/>` +
    `<rect x="-170" y="110" width="80" height="150" rx="34" fill="#9c78c2"/><rect x="-60" y="120" width="80" height="140" rx="34" fill="#b28ed8"/>` +
    `<rect x="90" y="110" width="80" height="150" rx="34" fill="#9c78c2"/><rect x="170" y="100" width="80" height="150" rx="34" fill="#b28ed8"/>` +
    `<path d="M160 -40 Q300 -200 400 -390" stroke="#b28ed8" stroke-width="80" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="430" cy="-410" rx="70" ry="45" fill="#b28ed8"/>` +
    oeil(440, -425, 11) +
    `<path d="M460 -390 Q480 -385 495 -395" stroke="#6b4d8a" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    [[-120, -20], [-20, -40], [80, -30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22" fill="#d5bdf0"/>`).join("") +
    "</g>"
  );
}

function stegosaure() {
  const plaque = (x, y, t, angle) =>
    `<path transform="translate(${x} ${y}) rotate(${angle}) scale(${t})" d="M-35 0 L0 -80 L35 0Z" fill="#e8743b"/>`;
  return (
    ciel("pz-stegosaure-ciel", "#ffd59a", "#fff3e0") +
    soleil(1000, 170, 80, "#ffb347", "#ffe0a3") +
    nuage(150, 130, 0.9) +
    // Canyon rouge
    `<path d="M0 480 V300 h140 v-60 h120 v80 h90 V480Z" fill="#c8643b"/>` +
    `<path d="M820 480 V280 h120 v-50 h130 v90 h130 V480Z" fill="#b8552f"/>` +
    sol("M0 470 Q600 440 1200 470", "#d9a05b") +
    sol("M0 590 Q400 560 800 590 T1200 580", "#9fbf5a") +
    fougere(70, 880, 1.2, -12) +
    fougere(1130, 890, 1.25, 10) +
    fougere(980, 650, 0.7, 0) +
    `<ellipse cx="300" cy="830" rx="50" ry="26" fill="#a1887f"/>` +
    // Le stégosaure
    `<g transform="translate(600 650)">` +
    plaque(-150, -60, 0.8, -40) +
    plaque(-80, -105, 1, -20) +
    plaque(0, -125, 1.15, 0) +
    plaque(90, -110, 1, 20) +
    plaque(170, -70, 0.85, 40) +
    `<path d="M230 20 Q360 40 430 -20 Q380 60 230 90Z" fill="#86b84f"/>` +
    `<path d="M400 0 l30 -40 M420 -10 l40 -25" stroke="#fff6e0" stroke-width="12" stroke-linecap="round"/>` +
    `<ellipse cx="20" cy="40" rx="240" ry="120" fill="#94c95a"/>` +
    `<rect x="-150" y="110" width="70" height="140" rx="30" fill="#86b84f"/><rect x="-60" y="120" width="70" height="130" rx="30" fill="#94c95a"/>` +
    `<rect x="90" y="110" width="70" height="140" rx="30" fill="#86b84f"/><rect x="170" y="100" width="70" height="140" rx="30" fill="#94c95a"/>` +
    `<path d="M-200 40 Q-280 30 -320 70" stroke="#94c95a" stroke-width="70" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="-340" cy="80" rx="60" ry="42" fill="#94c95a"/>` +
    oeil(-345, 65, 10) +
    `<path d="M-390 100 Q-365 115 -335 105" stroke="#4f7a2c" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    [[-80, 20], [20, 0], [120, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#b3dc7f"/>`).join("") +
    "</g>"
  );
}

// ---------- La liste ----------

export const SCENES_PUZZLE = [
  { id: "lion", article: "le", syllabes: ["li", "on"], decor: "la savane", dessin: lion },
  { id: "elephant", article: "l'", syllabes: ["é", "lé", "phant"], decor: "la rivière", dessin: elephant },
  { id: "dauphin", article: "le", syllabes: ["dau", "phin"], decor: "la mer", dessin: dauphin },
  { id: "tortue", article: "la", syllabes: ["tor", "tue"], decor: "la plage", dessin: tortue },
  { id: "renard", article: "le", syllabes: ["re", "nard"], decor: "la forêt et la montagne", dessin: renard },
  { id: "ours", article: "l'", syllabes: ["ours"], decor: "la montagne et le lac", dessin: ours },
  { id: "grenouille", article: "la", syllabes: ["gre", "nouille"], decor: "la mare", dessin: grenouille },
  { id: "vache", article: "la", syllabes: ["va", "che"], decor: "la ferme", dessin: vache },
  { id: "hibou", article: "le", syllabes: ["hi", "bou"], decor: "la forêt la nuit", dessin: hibou },
  { id: "singe", article: "le", syllabes: ["sin", "ge"], decor: "la jungle", dessin: singe },
  { id: "lapin", article: "le", syllabes: ["la", "pin"], decor: "le potager", dessin: lapin },
  { id: "chameau", article: "le", syllabes: ["cha", "meau"], decor: "le désert", dessin: chameau },
  { id: "triceratops", article: "le", syllabes: ["tri", "cé", "ra", "tops"], dino: true, decor: "le volcan", dessin: triceratops },
  { id: "diplodocus", article: "le", syllabes: ["di", "plo", "do", "cus"], dino: true, decor: "le lac", dessin: diplodocus },
  { id: "stegosaure", article: "le", syllabes: ["sté", "go", "sau", "re"], dino: true, decor: "le canyon", dessin: stegosaure },
];

/** Le nom complet, tel qu'il est lu : « le lion », « l'éléphant ». */
export function nomScene(scene) {
  const mot = scene.syllabes.join("");
  return scene.article.endsWith("'") ? `${scene.article}${mot}` : `${scene.article} ${mot}`;
}
