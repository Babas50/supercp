// Dessins à colorier : une scène par série de stickers.
// Chaque scène a un décor (toujours dessiné) et 8 éléments, un par sticker :
// l'élément apparaît en trait plein quand son sticker est gagné, sinon il est
// en pointillé. Série complète = dessin gagné, à imprimer ou colorier à l'écran.
//
// Les dessins sont en SVG (dessin vectoriel : net à toutes les tailles, donc
// aussi à l'impression A4). Format paysage 1000 × 707 (proportions d'une A4).
// Classes utiles :
// - "trait" : simple ligne, ne se colorie pas (tiges, rayons, bouches...) ;
// - "plein" : petit détail noir (yeux, narines) ;
// - "sans-trait" : zone sans contour (le ciel).
// Toutes les autres formes sont des zones à colorier.

export const LARGEUR = 1000;
export const HAUTEUR = 707;

// ---------- Petites fonctions pour écrire les formes plus vite ----------

const cl = (classe) => (classe ? ` class="${classe}"` : "");
const rond = (x, y, r, classe) => `<circle cx="${x}" cy="${y}" r="${r}"${cl(classe)}/>`;
const ovale = (x, y, rx, ry, classe, angle = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${angle ? ` transform="rotate(${angle} ${x} ${y})"` : ""}${cl(classe)}/>`;
const rect = (x, y, l, h, classe, arrondi = 0) =>
  `<rect x="${x}" y="${y}" width="${l}" height="${h}"${arrondi ? ` rx="${arrondi}"` : ""}${cl(classe)}/>`;
const chemin = (d, classe) => `<path d="${d}"${cl(classe)}/>`;
const trait = (d) => chemin(d, "trait");
const oeil = (x, y, r = 4) => rond(x, y, r, "plein");

// Le ciel : un grand rectangle sans contour, qu'on peut colorier en bleu.
const ciel = rect(0, 0, LARGEUR, HAUTEUR, "sans-trait");

// Un nuage, placé en (x, y), agrandi ou réduit par "taille".
function nuage(x, y, taille = 1) {
  return `<path transform="translate(${x} ${y}) scale(${taille})" d="M0 0 Q-8 -32 26 -34 Q36 -62 68 -50 Q92 -66 112 -40 Q144 -38 138 -8 Q142 12 116 12 L10 12 Q-14 12 0 0 Z"/>`;
}

// Un soleil souriant : un rond, 8 rayons, deux yeux et un sourire.
function soleil(x, y, r) {
  let rayons = "";
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const x1 = x + Math.cos(a) * (r + 12);
    const y1 = y + Math.sin(a) * (r + 12);
    const x2 = x + Math.cos(a) * (r + 38);
    const y2 = y + Math.sin(a) * (r + 38);
    rayons += `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} `;
  }
  return (
    trait(rayons) +
    rond(x, y, r) +
    oeil(x - r * 0.35, y - r * 0.15, 5) +
    oeil(x + r * 0.35, y - r * 0.15, 5) +
    trait(`M${x - r * 0.4} ${y + r * 0.25} Q${x} ${y + r * 0.6} ${x + r * 0.4} ${y + r * 0.25}`)
  );
}

// Une étoile à 5 branches, de centre (x, y).
function etoile(x, y, rGrand, rPetit) {
  const points = [];
  for (let k = 0; k < 10; k++) {
    const r = k % 2 === 0 ? rGrand : rPetit;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    points.push(`${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${points.join(" L")} Z`;
}

// Des pétales tout autour d'un cœur de fleur.
function fleurRonde(x, y, nombre, distance, rx, ry, rCoeur) {
  let petales = "";
  for (let k = 0; k < nombre; k++) {
    const angle = (360 / nombre) * k;
    const a = (angle * Math.PI) / 180;
    petales += ovale(
      +(x + Math.cos(a) * distance).toFixed(1),
      +(y + Math.sin(a) * distance).toFixed(1),
      rx,
      ry,
      "",
      angle,
    );
  }
  return petales + rond(x, y, rCoeur);
}

// Haut de mur avec créneaux (château) : "nombre" créneaux sur la largeur.
function mur(x, yBas, yHaut, largeur, nombre, profondeur = 12) {
  const morceaux = 2 * nombre - 1;
  const pas = largeur / morceaux;
  let d = `M${x} ${yBas} V${yHaut}`;
  for (let k = 1; k <= morceaux; k++) {
    const xk = +(x + k * pas).toFixed(1);
    const enHaut = k % 2 === 1; // on finit le créneau du haut, puis on descend
    d += ` H${xk}`;
    if (k < morceaux) d += ` V${enHaut ? yHaut + profondeur : yHaut}`;
  }
  return chemin(`${d} V${yBas} Z`);
}

// Touffes d'herbe (simple trait).
function herbe(x, y) {
  return trait(`M${x} ${y} l6 -16 l5 14 l6 -18 l5 18 l6 -14 l4 16`);
}

// ---------- Les scènes ----------

const FERME = {
  id: "ferme",
  titre: "La ferme",
  decor:
    ciel +
    nuage(110, 95) +
    nuage(440, 75, 0.85) +
    chemin("M0 430 Q250 360 500 420 T1000 400 L1000 707 L0 707 Z") +
    herbe(40, 690) +
    herbe(560, 680) +
    herbe(930, 690),
  elements: [
    {
      sticker: "🏠",
      nom: "la maison",
      svg:
        rect(100, 300, 200, 170) +
        chemin("M80 305 L200 215 L320 305 Z") +
        rond(200, 268, 20) +
        trait("M180 268 H220 M200 248 V288") +
        rect(120, 330, 32, 32) +
        rect(248, 330, 32, 32) +
        rect(165, 385, 70, 85) +
        trait("M165 385 L235 470 M235 385 L165 470"),
    },
    {
      sticker: "☀️",
      nom: "le soleil",
      svg: soleil(860, 110, 46),
    },
    {
      sticker: "🌳",
      nom: "l'arbre",
      svg:
        rect(425, 320, 30, 150) +
        chemin("M370 310 Q348 262 395 245 Q402 200 450 208 Q492 192 507 240 Q548 255 527 300 Q522 338 480 330 Q450 352 420 336 Q374 346 370 310 Z") +
        rond(410, 285, 7) +
        rond(470, 255, 7) +
        rond(490, 300, 7),
    },
    {
      sticker: "🚜",
      nom: "le tracteur",
      svg:
        rect(788, 312, 10, 36) +
        rect(650, 300, 72, 85, "", 6) +
        rect(662, 312, 48, 36, "", 4) +
        rect(720, 345, 95, 45, "", 6) +
        rond(690, 400, 40) +
        rond(690, 400, 14) +
        rond(792, 415, 25) +
        rond(792, 415, 9),
    },
    {
      sticker: "🐮",
      nom: "la vache",
      svg:
        trait("M612 530 Q590 560 600 588") +
        chemin("M600 588 Q590 600 596 606 Q606 604 604 590 Z") +
        rect(625, 558, 16, 52, "", 4) +
        rect(650, 564, 16, 48, "", 4) +
        rect(705, 564, 16, 48, "", 4) +
        rect(730, 558, 16, 52, "", 4) +
        ovale(685, 540, 75, 45) +
        chemin("M650 510 Q670 500 680 520 Q675 540 655 535 Q640 525 650 510 Z") +
        chemin("M710 545 Q730 535 742 555 Q732 574 712 566 Z") +
        chemin("M758 480 Q750 462 762 452 Q764 468 770 476 Z") +
        chemin("M788 480 Q796 462 784 452 Q782 468 776 476 Z") +
        ovale(744, 488, 15, 8, "", -20) +
        ovale(802, 488, 15, 8, "", 20) +
        ovale(773, 505, 30, 32) +
        ovale(775, 528, 24, 15) +
        oeil(768, 528, 3) +
        oeil(782, 528, 3) +
        oeil(762, 498) +
        oeil(784, 498),
    },
    {
      sticker: "🐷",
      nom: "le cochon",
      svg:
        trait("M256 595 q-16 -4 -13 -18 q5 -10 13 -2") +
        rect(275, 620, 14, 30, "", 4) +
        rect(300, 625, 14, 27, "", 4) +
        rect(328, 625, 14, 27, "", 4) +
        rect(352, 620, 14, 30, "", 4) +
        ovale(315, 605, 60, 38) +
        chemin("M357 568 L350 545 L373 560 Z") +
        chemin("M386 562 L398 543 L400 568 Z") +
        rond(377, 590, 30) +
        ovale(404, 597, 11, 15) +
        oeil(402, 591, 2.5) +
        oeil(402, 603, 2.5) +
        oeil(384, 580),
    },
    {
      sticker: "🐔",
      nom: "la poule",
      svg:
        trait("M890 622 L885 655 l-10 4 M885 655 l8 5 M906 622 L911 655 l-8 5 M911 655 l10 3") +
        chemin("M916 532 Q912 515 922 518 Q925 506 934 515 Q942 512 938 534 Z") +
        chemin("M862 596 Q834 570 846 548 Q856 570 872 576 Z") +
        chemin("M860 600 Q855 560 890 556 Q898 522 925 530 Q946 540 936 566 Q956 600 920 625 Q880 635 860 600 Z") +
        chemin("M938 547 L956 553 L938 559 Z") +
        trait("M880 590 Q900 575 916 596") +
        oeil(926, 545, 3.5),
    },
    {
      sticker: "🌻",
      nom: "le tournesol",
      svg:
        trait("M500 690 L500 585") +
        chemin("M500 650 Q470 632 462 610 Q490 614 500 640 Z") +
        chemin("M500 630 Q530 612 540 592 Q512 596 500 620 Z") +
        fleurRonde(500, 555, 10, 30, 15, 8, 20),
    },
  ],
};

// Vagues de la mer : ligne ondulée sur toute la largeur.
function mer(y) {
  let d = `M0 ${y}`;
  for (let x = 0; x < LARGEUR; x += 50) d += ` q12.5 -10 25 0 q12.5 10 25 0`;
  return chemin(`${d} L${LARGEUR} ${HAUTEUR} L0 ${HAUTEUR} Z`);
}

const PLAGE = {
  id: "plage",
  titre: "La plage",
  decor:
    ciel +
    nuage(360, 90, 0.9) +
    nuage(560, 150, 0.7) +
    mer(330) +
    trait("M30 380 q15 -8 30 0 q15 8 30 0 M560 440 q15 -8 30 0 q15 8 30 0 M600 390 q15 -8 30 0 q15 8 30 0") +
    chemin("M0 520 Q250 490 500 515 T1000 505 L1000 707 L0 707 Z"),
  elements: [
    {
      sticker: "☀️",
      nom: "le soleil",
      svg: soleil(130, 110, 46),
    },
    {
      sticker: "⛵",
      nom: "le voilier",
      svg:
        trait("M710 338 L710 160") +
        chemin("M710 160 L742 170 L710 180 Z") +
        chemin("M718 175 L718 320 L805 320 Z") +
        chemin("M702 192 L702 320 L638 320 Z") +
        chemin("M600 330 L820 330 L790 375 L630 375 Z") +
        rond(660, 350, 8) +
        rond(690, 350, 8),
    },
    {
      sticker: "🐬",
      nom: "le dauphin",
      svg:
        chemin("M418 294 Q422 258 452 260 Q440 276 446 294 Z") +
        chemin("M325 368 Q298 356 284 372 Q306 378 316 394 Q324 380 325 368 Z") +
        chemin("M536 340 Q512 296 450 290 Q368 286 322 370 Q382 322 450 330 Q500 336 536 348 Z") +
        chemin("M452 331 Q446 352 464 360 Q468 343 472 334 Z") +
        trait("M506 340 Q518 344 530 344") +
        oeil(494, 318),
    },
    {
      sticker: "🐟",
      nom: "le poisson",
      svg:
        chemin("M142 440 L108 418 L112 440 L108 462 Z") +
        ovale(178, 440, 42, 25) +
        trait("M188 424 Q180 440 188 456") +
        oeil(202, 434),
    },
    {
      sticker: "🏰",
      nom: "le château de sable",
      svg:
        mur(150, 640, 555, 100, 5, 10) +
        mur(105, 640, 505, 45, 3) +
        mur(250, 640, 505, 45, 3) +
        trait("M127 505 L127 468") +
        chemin("M127 468 L152 476 L127 484 Z") +
        rect(119, 540, 16, 22, "", 8) +
        rect(264, 540, 16, 22, "", 8) +
        chemin("M182 640 V606 Q200 584 218 606 V640 Z"),
    },
    {
      sticker: "⛱️",
      nom: "le parasol",
      svg:
        rect(700, 622, 150, 46, "", 6) +
        trait("M730 622 V668 M760 622 V668 M790 622 V668 M820 622 V668") +
        rect(816, 480, 8, 160, "", 3) +
        chemin("M700 500 Q820 400 940 500 Q910 485 880 500 Q850 485 820 500 Q790 485 760 500 Q730 485 700 500 Z") +
        trait("M820 425 L790 495 M820 425 L850 495"),
    },
    {
      sticker: "🦀",
      nom: "le crabe",
      svg:
        trait("M478 610 L450 600 M478 622 L448 628 M482 632 L456 650 M562 610 L590 600 M562 622 L592 628 M558 632 L584 650") +
        trait("M488 594 L462 572 M552 594 L578 572") +
        chemin("M462 578 Q438 568 440 546 Q452 556 462 556 Q456 544 468 538 Q484 556 462 578 Z") +
        chemin("M578 578 Q602 568 600 546 Q588 556 578 556 Q584 544 572 538 Q556 556 578 578 Z") +
        trait("M507 586 L502 566 M533 586 L538 566") +
        ovale(520, 610, 50, 32) +
        rond(502, 560, 9) +
        rond(538, 560, 9) +
        oeil(503, 561, 4) +
        oeil(537, 561, 4) +
        trait("M505 620 Q520 632 535 620"),
    },
    {
      sticker: "🐚",
      nom: "le coquillage",
      svg:
        chemin("M366 670 L394 670 L388 684 L372 684 Z") +
        chemin("M340 670 Q330 624 380 610 Q430 624 420 670 Z") +
        trait("M380 670 L380 614 M362 670 L352 626 M398 670 L408 626"),
    },
  ],
};

const FORET = {
  id: "foret",
  titre: "La forêt",
  decor:
    ciel +
    nuage(300, 80, 0.8) +
    chemin("M0 470 Q300 440 600 470 T1000 455 L1000 707 L0 707 Z") +
    // Le grand chêne et sa branche (le hibou s'y posera).
    chemin("M830 480 Q842 320 838 160 L896 160 Q892 320 908 480 Z") +
    chemin("M842 296 Q790 284 712 296 L712 312 Q790 306 840 318 Z") +
    chemin("M700 140 Q690 90 740 80 Q760 30 820 40 Q860 0 920 30 Q990 30 990 90 Q1010 140 960 170 Q920 195 870 175 Q820 200 780 175 Q710 185 700 140 Z") +
    herbe(260, 690) +
    herbe(760, 690),
  elements: [
    {
      sticker: "🌲",
      nom: "le sapin",
      svg:
        rect(130, 440, 30, 52) +
        chemin("M145 290 L235 450 L55 450 Z") +
        chemin("M145 220 L215 340 L75 340 Z") +
        chemin("M145 160 L195 250 L95 250 Z"),
    },
    {
      sticker: "🦉",
      nom: "le hibou",
      svg:
        chemin("M733 255 Q733 205 745 200 L752 215 Q765 210 778 215 L785 200 Q797 205 797 255 Q797 297 765 297 Q733 297 733 255 Z") +
        ovale(765, 274, 18, 20) +
        rond(752, 240, 12) +
        rond(778, 240, 12) +
        oeil(753, 241, 5) +
        oeil(777, 241, 5) +
        chemin("M760 252 L770 252 L765 264 Z") +
        trait("M755 297 L752 306 M775 297 L778 306"),
    },
    {
      sticker: "🦊",
      nom: "le renard",
      svg:
        chemin("M508 552 Q470 564 444 532 Q430 506 450 490 Q470 522 512 536 Z") +
        trait("M447 520 Q452 508 462 506") +
        rect(520, 574, 12, 46, "", 4) +
        rect(540, 580, 12, 40, "", 4) +
        rect(580, 580, 12, 40, "", 4) +
        rect(600, 574, 12, 46, "", 4) +
        ovale(560, 560, 60, 32) +
        chemin("M600 535 L612 492 L632 514 L648 514 L668 492 L680 535 Q688 562 640 578 Q592 562 600 535 Z") +
        trait("M612 548 Q626 558 640 562 Q654 558 668 548") +
        oeil(626, 534) +
        oeil(654, 534) +
        oeil(640, 562, 5),
    },
    {
      sticker: "🐿️",
      nom: "l'écureuil",
      svg:
        chemin("M762 604 Q822 588 814 530 Q806 486 762 494 Q794 520 778 562 Q770 586 760 600 Z") +
        ovale(745, 580, 28, 38) +
        chemin("M727 512 L728 492 L742 508 Z") +
        rond(735, 530, 22) +
        oeil(727, 526, 3.5) +
        oeil(714, 534, 3) +
        ovale(719, 568, 10, 12) +
        chemin("M708 560 Q719 548 730 560 Z") +
        ovale(735, 616, 16, 6) +
        ovale(762, 616, 16, 6),
    },
    {
      sticker: "🍄",
      nom: "le champignon",
      svg:
        chemin("M302 640 Q307 602 302 592 L338 592 Q333 602 338 640 Z") +
        chemin("M258 596 Q264 528 320 524 Q376 528 382 596 Z") +
        rond(292, 566, 10) +
        rond(330, 548, 11) +
        rond(355, 578, 9),
    },
    {
      sticker: "🦔",
      nom: "le hérisson",
      svg:
        ovale(120, 655, 12, 6) +
        ovale(170, 657, 12, 6) +
        chemin("M90 650 L84 630 L98 620 L94 600 L112 605 L118 585 L130 598 L142 580 L150 597 L165 585 L168 603 L185 598 L182 615 L198 618 L190 635 L196 650 Z") +
        chemin("M182 652 Q186 618 210 626 L238 642 Q216 658 182 652 Z") +
        oeil(239, 642, 4.5) +
        oeil(206, 634, 3.5),
    },
    {
      sticker: "🐌",
      nom: "l'escargot",
      svg:
        `<g transform="translate(250 0)">` +
        trait("M700 642 L700 616 M710 644 L718 620") +
        oeil(700, 614, 4) +
        oeil(718, 618, 4) +
        chemin("M560 685 Q560 670 600 670 L680 670 Q690 650 702 640 Q714 640 714 656 Q714 685 690 685 Z") +
        rond(625, 645, 32) +
        trait("M625 645 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a17 17 0 1 1 34 0 a24 24 0 1 1 -48 0") +
        `</g>`,
    },
    {
      sticker: "🦋",
      nom: "le papillon",
      svg:
        trait("M466 178 Q458 158 450 150 M474 178 Q482 158 490 150") +
        chemin("M470 192 Q430 130 404 150 Q384 182 466 202 Z") +
        chemin("M470 192 Q510 130 536 150 Q556 182 474 202 Z") +
        chemin("M468 202 Q420 212 424 240 Q446 256 470 208 Z") +
        chemin("M472 202 Q520 212 516 240 Q494 256 470 208 Z") +
        rond(430, 168, 9) +
        rond(510, 168, 9) +
        ovale(470, 200, 7, 26),
    },
  ],
};

// Petites étoiles scintillantes du décor de l'espace (simples traits).
function scintille(x, y) {
  return trait(`M${x - 9} ${y} H${x + 9} M${x} ${y - 9} V${y + 9}`);
}

const ESPACE = {
  id: "espace",
  titre: "L'espace",
  decor:
    ciel +
    scintille(60, 300) +
    scintille(330, 60) +
    scintille(700, 120) +
    scintille(960, 260) +
    scintille(560, 450) +
    scintille(250, 470) +
    chemin("M0 600 Q250 570 500 600 T1000 590 L1000 707 L0 707 Z") +
    ovale(150, 650, 42, 12) +
    ovale(560, 665, 52, 14) +
    ovale(930, 655, 30, 9),
  elements: [
    {
      sticker: "🚀",
      nom: "la fusée",
      svg:
        chemin("M420 470 Q440 548 460 470 Z") +
        chemin("M400 392 L362 470 L400 456 Z") +
        chemin("M480 392 L518 470 L480 456 Z") +
        chemin("M440 190 Q482 240 480 330 L480 462 L400 462 L400 330 Q398 240 440 190 Z") +
        rond(440, 312, 24) +
        rond(440, 312, 15) +
        trait("M400 400 H480") +
        rect(414, 462, 52, 14, "", 3),
    },
    {
      sticker: "🌙",
      nom: "la lune",
      svg:
        chemin("M880 45 A68 68 0 1 0 930 160 A54 54 0 1 1 880 45 Z"),
    },
    {
      sticker: "🪐",
      nom: "la planète",
      svg:
        `<g transform="rotate(-15 150 140)">` +
        ovale(150, 140, 96, 26) +
        ovale(150, 140, 70, 14) +
        rond(150, 140, 50) +
        chemin("M54 140 A96 26 0 0 0 246 140 L220 140 A70 14 0 0 1 80 140 Z") +
        `</g>` +
        trait("M120 108 Q135 100 150 104"),
    },
    {
      sticker: "⭐",
      nom: "l'étoile",
      svg: chemin(etoile(560, 92, 52, 22)) + oeil(552, 90, 3.5) + oeil(568, 90, 3.5),
    },
    {
      sticker: "🛸",
      nom: "la soucoupe volante",
      svg:
        chemin("M610 256 Q650 194 690 256 Z") +
        ovale(650, 266, 92, 22) +
        rond(592, 270, 6) +
        rond(631, 276, 6) +
        rond(669, 276, 6) +
        rond(708, 270, 6),
    },
    {
      sticker: "☄️",
      nom: "la comète",
      svg:
        chemin("M296 314 Q220 280 160 290 Q222 302 242 322 Q200 332 166 362 Q232 350 300 348 Z") +
        rond(312, 332, 24),
    },
    {
      sticker: "🛰️",
      nom: "le satellite",
      svg:
        `<g transform="rotate(20 870 360)">` +
        rect(776, 348, 64, 26) +
        rect(900, 348, 64, 26) +
        trait("M797 348 V374 M819 348 V374 M921 348 V374 M943 348 V374 M840 361 H850 M890 361 H900") +
        rect(850, 340, 40, 42, "", 4) +
        trait("M870 340 V322") +
        chemin("M852 322 Q870 300 888 322 Z") +
        `</g>`,
    },
    {
      sticker: "👽",
      nom: "l'extraterrestre",
      svg:
        trait("M786 452 L776 420 M814 452 L824 420") +
        rond(776, 416, 7) +
        rond(824, 416, 7) +
        rect(780, 572, 14, 24, "", 4) +
        rect(806, 572, 14, 24, "", 4) +
        trait("M772 520 L746 548 M828 520 L854 548") +
        chemin("M774 506 L826 506 L838 578 L762 578 Z") +
        ovale(800, 478, 40, 34) +
        ovale(784, 474, 9, 13, "plein", -20) +
        ovale(816, 474, 9, 13, "plein", 20) +
        trait("M790 496 Q800 502 810 496"),
    },
  ],
};

// Arc-en-ciel : une bande entre deux rayons, posée sur l'horizon.
function bande(x, y, rGrand, rPetit) {
  return chemin(
    `M${x - rGrand} ${y} A${rGrand} ${rGrand} 0 0 1 ${x + rGrand} ${y} L${x + rPetit} ${y} A${rPetit} ${rPetit} 0 0 0 ${x - rPetit} ${y} Z`,
  );
}

const MARE = {
  id: "mare",
  titre: "La mare",
  decor:
    ciel +
    nuage(70, 90, 0.8) +
    nuage(830, 70, 0.8) +
    chemin("M0 440 Q500 405 1000 440 L1000 707 L0 707 Z") +
    ovale(480, 580, 262, 86) +
    trait("M240 548 Q236 510 244 486 M254 552 Q258 514 268 494 M720 550 Q726 512 718 490") +
    herbe(330, 690) +
    herbe(640, 695),
  elements: [
    {
      sticker: "🌈",
      nom: "l'arc-en-ciel",
      svg: bande(500, 430, 330, 300) + bande(500, 430, 300, 270) + bande(500, 430, 270, 240) + bande(500, 430, 240, 210),
    },
    {
      sticker: "🦆",
      nom: "le canard",
      svg:
        chemin("M328 572 L308 554 L334 560 Z") +
        ovale(380, 576, 56, 26) +
        trait("M352 570 Q380 554 404 574") +
        rond(426, 536, 21) +
        chemin("M444 532 L466 540 L444 548 Z") +
        oeil(432, 530, 3.5),
    },
    {
      sticker: "🐸",
      nom: "la grenouille",
      svg:
        ovale(612, 604, 78, 22) +
        trait("M612 604 L660 588") +
        ovale(576, 592, 16, 8) +
        ovale(648, 592, 16, 8) +
        ovale(612, 578, 36, 26) +
        rond(594, 550, 13) +
        rond(630, 550, 13) +
        oeil(594, 551, 5) +
        oeil(630, 551, 5) +
        trait("M592 578 Q612 592 632 578"),
    },
    {
      sticker: "🌷",
      nom: "la tulipe",
      svg:
        trait("M60 560 L60 495") +
        chemin("M60 545 Q36 530 34 508 Q56 516 60 535 Z") +
        chemin("M38 456 L46 490 Q60 504 74 490 L82 456 L70 470 L60 450 L50 470 Z"),
    },
    {
      sticker: "🌼",
      nom: "la marguerite",
      svg:
        trait("M880 610 L880 535") +
        chemin("M880 590 Q904 576 908 556 Q884 562 880 580 Z") +
        fleurRonde(880, 515, 12, 24, 13, 6, 13),
    },
    {
      sticker: "🐝",
      nom: "l'abeille",
      svg:
        `<g transform="translate(-40 -30)">` +
        ovale(162, 212, 18, 26, "", -25) +
        ovale(190, 210, 18, 26, "", 25) +
        chemin("M140 240 L124 244 L140 250 Z") +
        ovale(172, 244, 34, 22) +
        trait("M162 223 Q156 244 162 265 M180 223 Q174 244 180 265") +
        rond(212, 238, 15) +
        trait("M210 224 Q206 208 198 204 M218 225 Q224 210 232 206") +
        oeil(217, 235, 3.5) +
        `</g>`,
    },
    {
      sticker: "🐞",
      nom: "la coccinelle",
      svg:
        chemin("M716 656 Q790 594 864 656 Q790 696 716 656 Z") +
        trait("M736 656 L846 656") +
        rond(790, 610, 13) +
        rond(790, 642, 26) +
        trait("M790 616 L790 668") +
        oeil(778, 632, 5) +
        oeil(802, 632, 5) +
        oeil(776, 652, 4) +
        oeil(804, 652, 4),
    },
    {
      sticker: "🐢",
      nom: "la tortue",
      svg:
        ovale(110, 670, 14, 8) +
        ovale(180, 670, 14, 8) +
        rond(210, 646, 16) +
        chemin("M86 664 Q92 604 145 602 Q198 604 204 664 Z") +
        trait("M120 664 L130 630 L160 630 L170 664 M130 630 L118 610 M160 630 L172 610") +
        oeil(216, 641, 3.5),
    },
  ],
};

const DINOSAURES = {
  id: "dinosaures",
  titre: "Les dinosaures",
  decor:
    ciel +
    nuage(300, 90, 0.85) +
    chemin("M0 470 Q400 440 1000 470 L1000 707 L0 707 Z") +
    chemin("M210 470 Q240 440 280 450 Q300 436 320 470 Z") +
    herbe(480, 690) +
    herbe(900, 690),
  elements: [
    {
      sticker: "🌋",
      nom: "le volcan",
      svg:
        nuage(740, 200, 0.7) +
        chemin("M640 470 L760 250 Q800 236 840 250 L960 470 Z") +
        chemin("M760 250 Q800 266 840 250 L826 282 Q812 270 802 294 Q790 270 776 286 Z"),
    },
    {
      sticker: "🦕",
      nom: "le diplodocus",
      svg:
        chemin("M272 458 Q190 468 140 520 Q210 500 276 494 Z") +
        chemin("M440 430 Q496 380 508 300 Q514 240 545 230 Q580 224 586 244 Q582 262 556 262 Q540 300 545 360 Q540 420 490 470 Z") +
        rect(310, 498, 30, 72, "", 6) +
        rect(350, 504, 30, 66, "", 6) +
        rect(412, 504, 30, 66, "", 6) +
        rect(452, 498, 30, 72, "", 6) +
        ovale(380, 470, 120, 60) +
        rond(340, 450, 12) +
        rond(390, 435, 14) +
        rond(430, 470, 11) +
        oeil(566, 241) +
        trait("M566 254 Q576 256 582 252"),
    },
    {
      sticker: "🦖",
      nom: "le tyrannosaure",
      svg:
        chemin("M732 552 Q664 560 604 604 Q684 592 742 586 Z") +
        rect(822, 572, 20, 64, "", 6) +
        chemin("M720 560 Q700 470 760 440 Q800 420 830 440 L858 402 Q870 380 900 380 Q952 382 956 410 Q956 432 930 432 L882 436 Q862 470 852 520 Q842 580 790 590 Q760 595 720 560 Z") +
        ovale(790, 560, 30, 42) +
        rect(778, 592, 22, 46, "", 6) +
        ovale(796, 640, 22, 8) +
        ovale(836, 638, 20, 7) +
        trait("M862 470 L880 480 L874 492") +
        trait("M900 432 L905 425 L910 432 L915 425 L920 432") +
        oeil(906, 398),
    },
    {
      sticker: "🌴",
      nom: "le palmier",
      svg:
        chemin("M86 482 Q76 382 104 282 L120 286 Q100 382 112 482 Z") +
        chemin("M112 282 Q64 238 22 268 Q72 256 112 290 Z") +
        chemin("M112 282 Q150 232 196 252 Q150 254 116 290 Z") +
        chemin("M112 280 Q90 222 120 196 Q112 236 120 282 Z") +
        chemin("M112 284 Q60 290 44 330 Q80 298 114 292 Z") +
        chemin("M114 284 Q166 286 186 324 Q148 298 112 292 Z") +
        rond(104, 296, 9) +
        rond(122, 298, 9),
    },
    {
      sticker: "🥚",
      nom: "l'œuf",
      svg:
        chemin("M562 580 Q594 580 598 626 Q598 656 562 656 Q526 656 526 626 Q530 580 562 580 Z") +
        trait("M530 614 L546 604 L556 618 L570 602 L582 616 L596 606"),
    },
    {
      sticker: "🌿",
      nom: "la fougère",
      svg:
        `<g transform="translate(-50 0)">` +
        trait("M300 690 Q296 620 330 572") +
        ovale(286, 666, 18, 7, "", -20) +
        ovale(314, 660, 18, 7, "", 20) +
        ovale(286, 636, 16, 6, "", -30) +
        ovale(316, 628, 16, 6, "", 15) +
        ovale(294, 608, 14, 6, "", -40) +
        ovale(324, 598, 14, 6, "", 10) +
        ovale(316, 580, 12, 5, "", -45) +
        `</g>`,
    },
    {
      sticker: "☀️",
      nom: "le soleil",
      svg: soleil(560, 100, 42),
    },
    {
      sticker: "🦎",
      nom: "le lézard",
      svg:
        trait("M400 636 L392 652 M420 636 L428 652 M440 636 L434 652 M454 634 L462 650") +
        chemin("M392 638 Q356 644 330 626 Q350 652 392 650 Z") +
        ovale(424, 642, 36, 12) +
        ovale(466, 636, 16, 10) +
        oeil(472, 632, 3),
    },
  ],
};

/** Toutes les scènes, dans l'ordre où on les gagne. Après la dernière, on recommence. */
export const SCENES = [FERME, PLAGE, FORET, ESPACE, MARE, DINOSAURES];

/** La scène de la série n° "serie" (0, 1, 2...). */
export function scenePourSerie(serie) {
  return SCENES[serie % SCENES.length];
}

/**
 * Le dessin en SVG : décor + éléments. Les "nbGagnes" premiers éléments sont
 * en trait plein, les suivants en pointillé. "nombre" = éléments à dessiner
 * (taille d'une série). Le texte est fabriqué par l'appli : sans risque.
 */
export function svgDessin(scene, nbGagnes, nombre) {
  const elements = scene.elements
    .slice(0, nombre)
    .map((el, i) => `<g class="element ${i < nbGagnes ? "gagne" : "a-gagner"}">${el.svg}</g>`)
    .join("");
  return (
    `<svg class="dessin" viewBox="0 0 ${LARGEUR} ${HAUTEUR}" role="img" aria-label="Dessin : ${scene.titre}">` +
    `<g class="paysage">${scene.decor}</g>${elements}</svg>`
  );
}
