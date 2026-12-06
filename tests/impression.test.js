// Tests de l'impression : une feuille A4 portrait, le dessin paysage tourné
// d'un quart de tour (Safari sur iPhone et iPad ignore la demande de paysage).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CSS = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");
const APP = readFileSync(fileURLToPath(new URL("../src/js/app.js", import.meta.url)), "utf8");

// Le contenu du bloc @media print (accolades équilibrées).
function blocImpression() {
  const debut = CSS.indexOf("@media print");
  assert.ok(debut >= 0, "pas de bloc @media print");
  let profondeur = 0;
  for (let i = CSS.indexOf("{", debut); i < CSS.length; i++) {
    if (CSS[i] === "{") profondeur++;
    if (CSS[i] === "}" && --profondeur === 0) return CSS.slice(debut, i + 1);
  }
  throw new Error("bloc @media print mal fermé");
}

// Une valeur en mm dans une règle CSS (ex. "width" de ".impression {").
function mm(bloc, selecteur, propriete) {
  const regle = bloc.match(new RegExp(`${selecteur.replace(".", "\\.")}\\s*\\{([^}]*)\\}`))[1];
  return Number(regle.match(new RegExp(`(?:^|[\\s;])${propriete}:\\s*([\\d.]+)mm`))[1]);
}

test("la feuille est demandée en A4 portrait, plus en paysage", () => {
  const bloc = blocImpression();
  assert.match(bloc, /size:\s*A4 portrait/);
  assert.doesNotMatch(CSS, /landscape/);
});

test("le dessin est tourné d'un quart de tour, seulement à l'impression", () => {
  assert.match(blocImpression(), /\.impression-pivot\s*\{[^}]*rotate\(90deg\)/);
  const horsImpression = CSS.replace(blocImpression(), "");
  assert.doesNotMatch(horsImpression, /rotate\(90deg\)/);
});

test("la page tient dans la zone imprimable : pas de page blanche en trop", () => {
  const bloc = blocImpression();
  const marge = Number(bloc.match(/margin:\s*([\d.]+)mm;/)[1]);
  const largeur = mm(bloc, ".impression", "width");
  const hauteur = mm(bloc, ".impression", "height");
  assert.ok(largeur <= 210 - 2 * marge, `largeur ${largeur} mm`);
  assert.ok(hauteur < 297 - 2 * marge, `hauteur ${hauteur} mm`);
  // Une fois tourné, le bloc paysage occupe exactement la page portrait.
  assert.equal(mm(bloc, ".impression-pivot", "width"), hauteur);
  assert.equal(mm(bloc, ".impression-pivot", "height"), largeur);
  assert.match(bloc, new RegExp(`translateX\\(${largeur}mm\\)`));
});

test("la page imprimée met le titre et le dessin dans le bloc tourné", () => {
  assert.match(APP, /<div class="impression-pivot"><p class="impression-titre">/);
});

// Verrou adulte : seul un dessin colorié sur l'appareil demande la multiplication.
const HTML = readFileSync(fileURLToPath(new URL("../src/index.html", import.meta.url)), "utf8");

test("les deux boutons Imprimer passent par le contrôle, jamais directement par imprimer()", () => {
  assert.match(APP, /"imprimer-vierge"\)\.addEventListener\("click", \(\) => demanderImpression\(false\)\)/);
  assert.match(APP, /"imprimer-colorie"\)\.addEventListener\("click", \(\) => demanderImpression\(true\)\)/);
  // window.print() n'est appelé qu'à un seul endroit : la fonction imprimer().
  assert.equal(APP.match(/window\.print\(\)/g).length, 1);
});

test("un coloriage ouvre le même verrou adulte que l'effacement", () => {
  assert.match(APP, /impressionReserveeAdulte\(progression\.coloriages\[dessinOuvert\], avecCouleurs\)/);
  assert.match(APP, /creerVerrouAdulte\(\{\s*prefixe: "imprimer"/);
  assert.match(APP, /creerVerrouAdulte\(\{\s*prefixe: "effacer"/);
  for (const role of ["confirmation", "question", "saisie", "confirmer", "annuler", "message"]) {
    for (const prefixe of ["imprimer", "effacer"]) {
      assert.match(HTML, new RegExp(`id="${role}-${prefixe}"`), `${role}-${prefixe} manquant`);
    }
  }
});

test("le raccourci Ctrl+P / Cmd+P passe par le même contrôle que le bouton", () => {
  assert.match(APP, /evenement\.ctrlKey \|\| evenement\.metaKey/);
  assert.match(APP, /evenement\.preventDefault\(\);\s*if \(!\$\("ecran-dessin"\)\.hidden\) demanderImpression\(true\)/);
});

test("la page à imprimer est vidée à chaque changement d'écran", () => {
  const afficherEcran = APP.slice(APP.indexOf("function afficherEcran"), APP.indexOf("function quitterPartie"));
  assert.match(afficherEcran, /\$\("impression"\)\.innerHTML = ""/);
});

test("l'espace parents explique le verrou et ses limites", () => {
  assert.match(HTML, /Le dessin vierge s'imprime librement/);
  assert.match(HTML, /simple dissuasion/);
});
