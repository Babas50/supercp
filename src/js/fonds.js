// Fonds animés des activités : chaque activité a son décor, en rapport avec son thème
// (lettres qui montent, boulier, livre d'où s'envolent des syllabes...).
// L'heure garde son ciel (voir ciel.js) ; l'accueil garde ses emoji flottants.
//
// Règles communes :
// - décor purement décoratif (aria-hidden), derrière tout, jamais cliquable ;
// - pâle, pour que le texte reste lisible ;
// - animé en CSS seulement, avec "transform" et "opacity" (fluide sur téléphone) ;
// - mouvement réduit : le décor reste visible mais immobile (voir styles.css).
//
// Ce fichier ne fait que fabriquer du HTML à partir de valeurs écrites ici
// (aucune donnée venant de l'utilisateur) : il est testé sans navigateur.

const COULEURS = ["#e74c3c", "#e67e22", "#d4a20b", "#2ecc71", "#1abc9c", "#3498db", "#9b59b6", "#e84393"];

/** Un nombre arrondi, pour garder le HTML court. */
const r = (x) => Math.round(x * 100) / 100;

/**
 * Une "particule" animée : un petit élément qui suit l'animation "k".
 * o : { x, y, taille, duree, delai, s (écart), opacite, couleur }
 * Sans y, l'élément part du bas de l'écran.
 */
function particule(contenu, k, o) {
  const styles = [
    `--k:${k}`,
    `left:${r(o.x)}%`,
    o.y === undefined ? "bottom:-3.5rem" : `top:${r(o.y)}%`,
    `font-size:${r(o.taille ?? 2.4)}rem`,
    `--d:${r(o.duree)}s`,
    `--a:-${r(o.delai)}s`,
    `--s:${o.s ?? "1.5rem"}`,
    `--o:${o.opacite ?? 0.22}`,
  ];
  if (o.couleur) styles.push(`color:${o.couleur}`);
  if (o.e) styles.push(`--e:${o.e}`);
  return `<span class="f-p" style="${styles.join(";")}">${contenu}</span>`;
}

// ---------- Les décors ----------

function lettres() {
  return [..."AbCdeMoRsT"]
    .map((l, i) =>
      particule(l, "f-monte", {
        x: 4 + i * 9.6,
        duree: 24 + ((i * 7) % 13),
        delai: (i * 5.3) % 24,
        taille: 2.4 + (i % 3) * 0.7,
        couleur: COULEURS[i % 8],
        opacite: 0.28,
      }),
    )
    .join("");
}

function chiffres() {
  const flottants = [..."123456789"]
    .map((c, i) =>
      particule(c, "f-monte", {
        x: 6 + i * 10.5,
        duree: 28 + ((i * 5) % 11),
        delai: (i * 6.1) % 28,
        taille: 2.2,
        couleur: COULEURS[i % 8],
        opacite: 0.18,
      }),
    )
    .join("");
  // Boulier : 3 tiges de 5 perles ; les perles glissent à tour de rôle.
  const tiges = [0, 1, 2]
    .map((ligne) => {
      const perles = [0, 1, 2, 3, 4]
        .map(
          (b) =>
            `<span class="f-perle" style="left:${r(b * 1.4)}rem;background:${COULEURS[(ligne * 2 + b) % 8]};` +
            `--x:calc(92cqw - ${r((5 - b) * 1.4)}rem - 8%);--a:-${r(ligne * 4 + (4 - b) * 0.4)}s"></span>`,
        )
        .join("");
      return `<div class="f-tige" style="top:${20 + ligne * 30}%">${perles}</div>`;
    })
    .join("");
  return `${flottants}<div class="f-boulier">${tiges}</div>`;
}

function mots() {
  const livre = `<svg class="f-livre" viewBox="0 0 200 70">
<path d="M100 18 C70 4 30 6 8 14 V64 C30 56 70 56 100 66Z" fill="#fff" stroke="#d4a20b" stroke-width="3"/>
<path d="M100 18 C130 4 170 6 192 14 V64 C170 56 130 56 100 66Z" fill="#fff" stroke="#d4a20b" stroke-width="3"/>
<path d="M24 26h56M24 36h56M24 46h44M120 26h56M120 36h56M120 46h40" stroke="#e8d9a0" stroke-width="3"/>
</svg>`;
  const syllabes = ["ma", "pa", "lu", "ri", "to", "ché", "li", "bo"]
    .map(
      (s, i) =>
        `<span class="f-p f-syllabe" style="--k:f-envol;--d:7s;--e:ease-out;--a:-${r(i * 0.9)}s;` +
        `--s:${r((i % 2 ? -1 : 1) * (2 + (i % 3) * 2.5))}rem;--o:.45;color:${COULEURS[i % 8]}">${s}</span>`,
    )
    .join("");
  return livre + syllabes;
}

function phrases() {
  return `<div class="f-cahier"></div>
<svg class="f-ecriture" viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M2 30 c10-30 20 10 26-4 s10-20 18 0 c8 16 12-22 22-6 s6 18 16 2 c10-18 14 14 24 0 s12-24 20 0 c6 14 14-14 22-2 s8 18 18 2 c10-16 12 10 22-2 s10-20 18 2 c6 12 12-6 22-2 s10 8 20 0 c8-10 14 6 26-2" fill="none" stroke="#2d2a32" stroke-width="2.6" stroke-linecap="round"/></svg>
<span class="f-crayon">✏️</span>`;
}

function additions() {
  const ecarts = [-6, 5, -3, 8];
  const departs = [-5, 6, 2, -7];
  const pommes = [0, 1, 2, 3]
    .map(
      (i) =>
        `<span class="f-p" style="--k:f-tombe;--d:8s;--e:ease-in;--a:-${i * 2}s;--s:${ecarts[i]}rem;` +
        `left:calc(50% - ${departs[i]}rem);top:-3rem;font-size:2rem">🍎</span>` +
        `<span class="f-p f-plus1" style="--k:f-plus1;--d:8s;--a:-${i * 2}s">+1</span>`,
    )
    .join("");
  return `<span class="f-panier">🧺</span>${pommes}`;
}

function soustractions() {
  const liste = [
    ["#e74c3c", 0, 0],
    ["#3498db", 2.2, -0.6],
    ["#f1c40f", 4.4, 0.2],
    ["#2ecc71", 1.1, -2.6],
    ["#9b59b6", 3.3, -2.4],
  ];
  const ballons = liste
    .map(
      ([c, x, y], i) =>
        `<svg class="f-p f-ballon" viewBox="0 0 40 90" style="--k:f-sauve;--d:15s;--e:ease-in;--a:-${i * 3}s;` +
        `--s:${(i % 2 ? -1 : 1) * 3}rem;right:${r(1 + x)}rem;bottom:${r(1.5 - y)}rem">` +
        `<ellipse cx="20" cy="18" rx="15" ry="18" fill="${c}"/><path d="M18 36h4l-2 3z" fill="${c}"/>` +
        `<path d="M20 39 q-6 15 2 25 t-2 26" stroke="#7f8c8d" fill="none" stroke-width="1.2"/></svg>`,
    )
    .join("");
  return `<div class="f-bouquet">${ballons}</div>`;
}

function anglais() {
  // La silhouette de Londres est répétée pour couvrir les grands écrans sans être étirée.
  const silhouette = `<svg viewBox="0 0 400 90"><path fill="#6c5c8a" d="M0 90V55h30V40h25v15h20V30h30v25h15V20l6-6 6 6v8h10V8l6-8 6 8v20h10v62h20V45h40V30h15v15h30V60h25V35h35v20h28v35z"/></svg>`;
  const ville = `<div class="f-ville">${silhouette.repeat(4)}</div>`;
  const bus = `<svg class="f-bus" viewBox="0 0 120 64"><rect x="2" y="4" width="114" height="48" rx="8" fill="#d63031"/><rect x="8" y="10" width="102" height="13" rx="3" fill="#dfe6e9"/><rect x="8" y="30" width="80" height="13" rx="3" fill="#dfe6e9"/><rect x="94" y="30" width="16" height="22" fill="#b71c1c"/><circle cx="26" cy="54" r="8" fill="#2d3436"/><circle cx="92" cy="54" r="8" fill="#2d3436"/></svg>`;
  const fanions = Array.from(
    { length: 9 },
    (_, i) =>
      `<svg viewBox="0 0 20 26" style="--d:${r(2.6 + (i % 3) * 0.5)}s;--a:-${r(i * 0.4)}s"><path d="M0 0h20L10 24z" fill="${["#c0392b", "#fff", "#1e3799"][i % 3]}" stroke="#ccc" stroke-width=".6"/></svg>`,
  ).join("");
  return `${ville}${bus}<div class="f-fanions">${fanions}</div>`;
}

function memory() {
  const images = ["🐶", "🍓", "🚗", "🌈", "🐸", "⚽", "🦁"];
  const x = [4, 80, 10, 84, 46, 6, 78];
  const y = [16, 8, 62, 48, 84, 38, 78];
  const angle = [-12, 9, 7, -8, 4, -5, 12];
  return images
    .map(
      (e, i) =>
        `<div class="f-carte" style="left:${x[i]}%;top:${y[i]}%;--r:${angle[i]}deg;--a:-${i * 2}s"><b></b><u>${e}</u></div>`,
    )
    .join("");
}

function dictee() {
  const ondes = [0, 1.5, 3].map((a) => `<span class="f-onde" style="--a:-${a}s"></span>`).join("");
  const notes = ["♪", "♫", "♪", "♬"]
    .map(
      (n, i) =>
        `<span class="f-p f-note" style="--k:f-envol;--d:8s;--e:ease-out;--a:-${i * 2}s;--s:${r(3 + i * 1.5)}rem;--o:.35">${n}</span>`,
    )
    .join("");
  return `${ondes}<span class="f-hautparleur">🔊</span>${notes}`;
}

function formes() {
  const liste = [
    ['<circle cx="50" cy="50" r="40" fill="#e74c3c"/>', 6, 14],
    ['<rect x="12" y="12" width="76" height="76" fill="#3498db"/>', 78, 10],
    ['<polygon points="50,8 92,88 8,88" fill="#2ecc71"/>', 8, 70],
    ['<polygon points="50,4 90,50 50,96 10,50" fill="#9b59b6"/>', 80, 62],
    ['<ellipse cx="50" cy="50" rx="45" ry="28" fill="#e84393"/>', 40, 86],
    ['<rect x="4" y="25" width="92" height="50" fill="#f39c12"/>', 84, 36],
    ['<circle cx="50" cy="50" r="40" fill="#1abc9c"/>', 2, 42],
  ];
  return liste
    .map(([dessin, x, y], i) => {
      const sens = i % 2 ? -1 : 1;
      return (
        `<svg class="f-p f-forme" viewBox="0 0 100 100" style="--k:f-derive;--d:${16 + i * 3}s;--e:ease-in-out;` +
        `--a:-${i * 4}s;--s:${sens * 2.5}rem;--r:${sens * (60 + i * 15)}deg;left:${x}%;top:${y}%;width:${2.6 + (i % 3)}rem">${dessin}</svg>`
      );
    })
    .join("");
}

function calendrier() {
  // Les quatre saisons se suivent (40 s le tour), chacune avec sa teinte.
  const saisons = [
    ["🌸", "#ffeef5"],
    ["🦋", "#fff9e0"],
    ["🍂", "#fff1e4"],
    ["❄️", "#eef4ff"],
  ];
  return saisons
    .map(([e, teinte], k) => {
      const chutes = Array.from({ length: 7 }, (_, i) =>
        particule(e, "f-chute", {
          x: 5 + i * 13.5,
          y: 0,
          duree: 9 + (i % 3) * 2,
          delai: i * 1.4,
          s: `${(i % 2 ? -1 : 1) * (2 + (i % 3))}rem`,
          taille: 1.6 + (i % 2) * 0.6,
        }),
      ).join("");
      return `<div class="f-saison" style="--a:-${((4 - k) % 4) * 10}s;background:${teinte}">${chutes}</div>`;
    })
    .join("");
}

function ecriture() {
  // Crayons et lettres qui montent doucement, très pâles :
  // la feuille de tracé, au centre, reste bien lisible.
  return ["✏️", "a", "✏️", "e", "✏️", "l", "✏️", "i"]
    .map((c, i) =>
      particule(c, "f-monte", {
        x: 5 + i * 12,
        duree: 26 + ((i * 7) % 11),
        delai: (i * 4.7) % 26,
        taille: 2.2 + (i % 3) * 0.6,
        couleur: COULEURS[(i * 3) % 8],
        opacite: 0.2,
      }),
    )
    .join("");
}

function album() {
  return Array.from(
    { length: 12 },
    (_, i) =>
      `<span class="f-etincelle" style="left:${(i * 37 + 7) % 96}%;top:${(i * 53 + 11) % 92}%;` +
      `font-size:${1 + (i % 3) * 0.5}rem;--d:${r(2.4 + (i % 4) * 0.7)}s;--a:-${r(i * 0.5)}s">✦</span>`,
  ).join("");
}

/** Les décors, par identifiant d'activité : teinte du fond et dessin. */
export const FONDS = {
  lettres: { teinte: "#fff4ef", dessiner: lettres },
  chiffres: { teinte: "#fff6ec", dessiner: chiffres },
  mots: { teinte: "#fffae6", dessiner: mots },
  phrases: { teinte: "#f3fbf3", dessiner: phrases },
  additions: { teinte: "#effbf8", dessiner: additions },
  soustractions: { teinte: "#eef6fd", dessiner: soustractions },
  anglais: { teinte: "#f6f0fb", dessiner: anglais },
  memory: { teinte: "#fdf0f6", dessiner: memory },
  dictee: { teinte: "#eefaf6", dessiner: dictee },
  formes: { teinte: "#eef4fb", dessiner: formes },
  calendrier: { teinte: "#f7f1fb", dessiner: calendrier },
  ecriture: { teinte: "#f2f0fd", dessiner: ecriture },
  album: { teinte: "#fff7ea", dessiner: album },
};

// ---------- Le fond à l'écran ----------

/**
 * Affiche dans "conteneur" le décor de l'activité "id" (ou rien si id est null
 * ou n'a pas de décor : accueil, L'heure). Ne redessine pas si c'est déjà le bon.
 */
export function montrerFond(conteneur, id) {
  const fond = id ? FONDS[id] : undefined;
  document.body.classList.toggle("avec-fond", Boolean(fond));
  conteneur.hidden = !fond;
  if (!fond) {
    conteneur.innerHTML = ""; // plus rien à animer
    delete conteneur.dataset.fond;
    return;
  }
  if (conteneur.dataset.fond === id) return;
  conteneur.dataset.fond = id;
  conteneur.style.background = fond.teinte;
  conteneur.innerHTML = fond.dessiner(); // décor fabriqué par l'appli elle-même : sans risque
}
