/* =========================================================================
   Mondes et niveaux de Pouki : tout est décrit en données.

   1) POUKI_CHUNKS : bibliothèque de "morceaux" de 12 lignes.
   2) POUKI_WORLDS : 5 mondes ; chaque niveau = une liste de noms de morceaux,
      collés de gauche à droite. Le dernier niveau d'un monde contient "boss".

   Légende des morceaux :
     #  sol plein            -  nuage (traversable par dessous)
     o  gemme                h  cœur bonus
     e  Grisou qui marche    f  Grisou volant
     ^  ressort              c  point de contrôle (fleur)
     m  plateforme mobile ↔  v  plateforme mobile ↕
     P  départ de Pouki      B  arène du boss (le boss arrive quand on la passe)
     g  arc-en-ciel d'arrivée

   Pour créer un niveau : ajouter une liste de morceaux dans "niveaux".
   Pour créer un morceau : 12 lignes de même largeur, sol sur les lignes 11 et 12.
   ========================================================================= */
window.POUKI_CHUNKS = {
  depart: [
    "                ", "                ", "                ", "                ",
    "                ", "                ", "                ", "                ",
    "                ", "  P   o o o     ", "################", "################"
  ],
  plat: [
    "              ", "              ", "              ", "              ",
    "              ", "              ", "              ", "      ooo     ",
    "     -----    ", "  o        o  ", "##############", "##############"
  ],
  trou1: [
    "              ", "              ", "              ", "              ",
    "              ", "              ", "              ", "              ",
    "      oo      ", "              ", "######  ######", "######  ######"
  ],
  trou2: [
    "                ", "                ", "                ", "                ",
    "                ", "                ", "                ", "       o        ",
    "     o   o      ", "                ", "######   #######", "######   #######"
  ],
  marche: [
    "                  ", "                  ", "                  ", "                  ",
    "                  ", "                  ", "          oo      ", "      oo          ",
    "         ####     ", "     ########     ", "##################", "##################"
  ],
  nuages: [
    "                        ", "                        ", "                        ", "               o o o    ",
    "             -------    ", "         o o            ", "        -----           ", "   o o                  ",
    "  -----                 ", "           e            ", "########################", "########################"
  ],
  grisou: [
    "                ", "                ", "                ", "                ",
    "                ", "                ", "                ", "                ",
    "                ", "    o o    e    ", "################", "################"
  ],
  grisou2: [
    "                          ", "                          ", "                          ", "                          ",
    "                          ", "                          ", "                          ", "    o o                   ",
    "   -----       ooo        ", "     e         e          ", "##########################", "##########################"
  ],
  ressort: [
    "                    ", "                    ", "                    ", "         oo         ",
    "        ####        ", "       o####        ", "       o####        ", "       o####   o    ",
    "        ####  o o   ", "       ^####        ", "####################", "####################"
  ],
  cp: [
    "        ", "        ", "        ", "        ", "        ", "        ",
    "        ", "        ", "        ", "   c    ", "########", "########"
  ],
  coeur: [
    "          ", "          ", "          ", "          ", "          ", "          ",
    "          ", "          ", "   o o    ", "    h     ", "##########", "##########"
  ],
  arrivee: [
    "                ", "                ", "                ", "                ",
    "                ", "                ", "                ", "                ",
    "                ", "    g           ", "################", "################"
  ],
  mobile1: [
    "                  ", "                  ", "                  ", "                  ",
    "                  ", "                  ", "         o        ", "                  ",
    "         m        ", "                  ", "####          ####", "####          ####"
  ],
  mobiles: [
    "                            ", "                            ", "                            ", "                            ",
    "                            ", "                            ", "       o    o     o         ", "                            ",
    "       m          m         ", "            o               ", "####        ###        #####", "####        ###        #####"
  ],
  ascenseur: [
    "                  ", "                  ", "                  ", "                  ",
    "       oooo       ", "      ######      ", "                  ", "   v              ",
    "                  ", "                  ", "##################", "##################"
  ],
  dash: [
    "                ", "                ", "                ", "                ",
    "                ", "                ", "                ", "                ",
    "     o o o      ", "                ", "#####     ######", "#####     ######"
  ],
  volant: [
    "                  ", "                  ", "                  ", "                  ",
    "                  ", "                  ", "         f        ", "    oo        oo  ",
    "   ----      ---- ", "                  ", "##################", "##################"
  ],
  ressorts: [
    "                        ", "                        ", "                        ", "      oo          oo    ",
    "     ####        ####   ", "     ####        ####   ", "     ####        ####   ", "     ####        ####   ",
    "     ####        ####   ", "    ^####       ^####   ", "########################", "########################"
  ],
  piliers: [
    "                      ", "                      ", "                      ", "                      ",
    "                      ", "                      ", "                      ", "         oo  oo       ",
    "         ##  ##       ", "     ##  ##  ##  ##   ", "###  ##  ##  ##  ## ##", "###  ##  ##  ##  ## ##"
  ],
  ciel1: [
    "                          ", "                          ", "                          ", "                          ",
    "                          ", "                          ", "                          ", "     o    o    o    o     ",
    "         ---       ---    ", "    ---       ---         ", "###                    ###", "###                    ###"
  ],
  ciel2: [
    "                            ", "                            ", "                            ", "                            ",
    "                            ", "                            ", "      o       o      o      ", "                            ",
    "      m      ---     m      ", "                            ", "###                       ##", "###                       ##"
  ],
  tunnel: [
    "  ##################  ", "  ##################  ", "  ##################  ", "  ##################  ",
    "  ##################  ", "  ##################  ", "  ##################  ", "                      ",
    "    o o o o o o o     ", "       e        e     ", "######################", "######################"
  ],
  boss: [ // arène : doit rester la fin du niveau et faire au moins 22 de large
    "                        ", "                        ", "                        ", "                        ",
    "                        ", "                        ", "                        ", "                        ",
    "                        ", "    c h B               ", "########################", "########################"
  ]
};

/* Couleurs et décors de chaque monde (les formes sont dessinées par game.js) */
window.POUKI_THEMES = {
  prairie: { ciel: ["#6fd0ff", "#c9f0ff", "#ffe3f3"], astre: "soleil", loin: { type: "montagnes", c: "#b49cff" }, milieu: "#7be38a",
    arbre: "arbre", terre: "#b9773f", terreD: "#9b5f2e", dessus: "#59d65c", dessusD: "#3fb84a", deco: "fleur",
    nuage: ["#ffffff", "#ffd1ec"], plateforme: ["#d76bb8", "#ff9ad5"], eau: null, musique: 1 },
  plage: { ciel: ["#4fc3ff", "#a8ecff", "#fff1c9"], astre: "soleil", loin: { type: "mer", c: "#2f9bff" }, milieu: "#ffd98a",
    arbre: "palmier", terre: "#f2c46d", terreD: "#dba64e", dessus: "#fff0b3", dessusD: "#f7d98a", deco: "coquillage",
    nuage: ["#ffffff", "#bfeaff"], plateforme: ["#c98a4b", "#e8a965"], eau: "#3fb6ff", musique: 1.122 },
  bonbons: { ciel: ["#ffb3e6", "#ffd6f2", "#fff0fa"], astre: "soleil", loin: { type: "collines", c: "#ff8fd0" }, milieu: "#c58bff",
    arbre: "sucette", terre: "#8b4a2b", terreD: "#6e3720", dessus: "#ff7ec8", dessusD: "#ff5fb5", deco: "bonbon",
    nuage: ["#fff0fb", "#ffb8e6"], plateforme: ["#4fc9c0", "#7ee8df"], eau: null, musique: 1.26 },
  grotte: { ciel: ["#2b1f4f", "#3d2c6b", "#4a3576"], astre: null, loin: { type: "stalactites", c: "#241a40" }, milieu: "#3a2b63",
    arbre: "cristal", terre: "#5a4a7a", terreD: "#47395f", dessus: "#7fe0ff", dessusD: "#4fb8e6", deco: "cristal",
    nuage: ["#b9a6ff", "#8e78e8"], plateforme: ["#3fa9a0", "#66e0d4"], eau: null, musique: 0.84 },
  ciel: { ciel: ["#7fb8ff", "#c7e0ff", "#ffe6f5"], astre: "soleil", loin: { type: "grosnuages", c: "#ffffff" }, milieu: "#b5f0c0",
    arbre: "nuage", terre: "#a9c6f2", terreD: "#8fb2ea", dessus: "#ffffff", dessusD: "#d6e4fb", deco: "etoile",
    nuage: ["#ffffff", "#ffe08a"], plateforme: ["#ffb84d", "#ffd27f"], eau: null, musique: 1.335 }
};

window.POUKI_WORLDS = [
  { nom: "Prairie", theme: "prairie", boss: "nuage", niveaux: [
    ["depart", "plat", "trou1", "grisou", "marche", "cp", "nuages", "trou2", "coeur", "grisou", "plat", "arrivee"],
    ["depart", "trou2", "grisou", "ressort", "cp", "nuages", "grisou2", "trou2", "cp", "marche", "trou1", "arrivee"],
    ["depart", "plat", "grisou", "trou1", "cp", "boss"]
  ] },
  { nom: "Plage", theme: "plage", boss: "crabe", niveaux: [
    ["depart", "plat", "mobile1", "grisou", "trou2", "cp", "mobile1", "marche", "coeur", "grisou2", "arrivee"],
    ["depart", "grisou", "mobiles", "cp", "nuages", "mobile1", "trou2", "cp", "ressort", "grisou", "arrivee"],
    ["depart", "mobile1", "grisou", "cp", "boss"]
  ] },
  { nom: "Forêt de bonbons", theme: "bonbons", boss: "guimauve", niveaux: [
    ["depart", "ressorts", "volant", "cp", "ascenseur", "grisou2", "coeur", "ressort", "trou2", "arrivee"],
    ["depart", "volant", "piliers", "cp", "ressorts", "mobiles", "cp", "volant", "ascenseur", "arrivee"],
    ["depart", "ressorts", "volant", "cp", "boss"]
  ] },
  { nom: "Grotte de cristal", theme: "grotte", boss: "golem", niveaux: [
    ["depart", "tunnel", "dash", "cp", "piliers", "grisou2", "coeur", "dash", "tunnel", "arrivee"],
    ["depart", "dash", "tunnel", "cp", "mobiles", "ascenseur", "cp", "piliers", "dash", "volant", "arrivee"],
    ["depart", "tunnel", "dash", "cp", "boss"]
  ] },
  { nom: "Château dans le ciel", theme: "ciel", boss: "orage", niveaux: [
    ["depart", "ciel1", "volant", "cp", "ciel2", "ressorts", "coeur", "ciel1", "arrivee"],
    ["depart", "ciel2", "piliers", "cp", "ciel1", "mobiles", "cp", "volant", "ascenseur", "dash", "arrivee"],
    ["depart", "ciel1", "volant", "cp", "boss"]
  ] }
];
