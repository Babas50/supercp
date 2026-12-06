// Tests du temps de jeu (récompense « Jeu » : Pouki) : séries, solde, plafond, sauvegarde.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  etatInitial,
  charger,
  sauvegarder,
  ajouterMinutes,
  changerPlafond,
  secondesJouables,
  raisonArret,
  consommer,
  reinitialiser,
  formaterChrono,
  formaterMinutes,
  nouvelleSerie,
  compterExercice,
  minutesDessinGagne,
  jourDe,
  CLE_TEMPS_JEU,
} from "../src/js/moteur/temps-jeu.js";
import {
  EXERCICES_PAR_SERIE,
  MINUTES_SERIE_TERMINEE,
  MINUTES_SERIE_PARFAITE,
  MINUTES_DESSIN_GAGNE,
  PLAFOND_JOUR_DEFAUT,
} from "../src/js/moteur/reglages-jeu.js";
import { ADRESSE_JEU } from "../src/js/jeu-pouki.js";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const LUNDI = new Date(2026, 11, 7, 10, 0);
const MARDI = new Date(2026, 11, 8, 9, 0);

function fauxStockage(depart = {}) {
  const donnees = { ...depart };
  return {
    getItem: (cle) => (cle in donnees ? donnees[cle] : null),
    setItem: (cle, valeur) => {
      donnees[cle] = String(valeur);
    },
    removeItem: (cle) => delete donnees[cle],
  };
}

// Joue une série complète avec ces résultats (un par exercice, erreurs comprises).
function jouerSerie(types, serie = nouvelleSerie()) {
  let minutes = 0;
  for (const type of types) {
    const r = compterExercice(serie, type);
    serie = r.serie;
    minutes += r.minutes;
  }
  return { serie, minutes };
}

test("départ : 0 minute de jeu et plafond par défaut de 10 min", () => {
  const etat = etatInitial(LUNDI);
  assert.equal(etat.solde, 0);
  assert.equal(etat.plafondMinutes, PLAFOND_JOUR_DEFAUT);
  assert.equal(PLAFOND_JOUR_DEFAUT, 10);
  assert.equal(secondesJouables(etat, LUNDI), 0);
  assert.equal(raisonArret(etat, LUNDI), "solde");
});

test("barème par défaut : séries de 15, 2, 3 et 4 minutes", () => {
  assert.equal(MINUTES_SERIE_TERMINEE, 2);
  assert.equal(MINUTES_SERIE_PARFAITE, 3);
  assert.equal(EXERCICES_PAR_SERIE, 15);
  assert.equal(MINUTES_DESSIN_GAGNE, 4);
  assert.equal(minutesDessinGagne(), MINUTES_DESSIN_GAGNE);
});

test("série parfaite : tous les exercices justes du premier coup", () => {
  const { minutes } = jouerSerie(Array(EXERCICES_PAR_SERIE).fill("bonne"));
  assert.equal(minutes, MINUTES_SERIE_PARFAITE);
});

test("une erreur dans la série : série terminée, pas parfaite", () => {
  const types = ["mauvaise", ...Array(EXERCICES_PAR_SERIE).fill("bonne")];
  assert.equal(jouerSerie(types).minutes, MINUTES_SERIE_TERMINEE);
  const revelee = ["revelee", ...Array(EXERCICES_PAR_SERIE - 1).fill("bonne")];
  assert.equal(jouerSerie(revelee).minutes, MINUTES_SERIE_TERMINEE);
});

test("une erreur ne compte pas comme un exercice terminé", () => {
  const { serie, minutes } = jouerSerie(Array(EXERCICES_PAR_SERIE).fill("mauvaise"));
  assert.equal(minutes, 0);
  assert.equal(serie.faits, 0);
});

test("rien n'est gagné avant la fin de la série, puis une nouvelle série commence", () => {
  const avant = jouerSerie(Array(EXERCICES_PAR_SERIE - 1).fill("bonne"));
  assert.equal(avant.minutes, 0);
  const deux = jouerSerie(Array(EXERCICES_PAR_SERIE * 2).fill("bonne"));
  assert.equal(deux.minutes, MINUTES_SERIE_PARFAITE * 2);
  assert.equal(deux.serie.faits, 0);
  assert.equal(deux.serie.sansErreur, true);
});

test("memory : pas de série parfaite, mais la série terminée compte", () => {
  const { minutes, serie } = jouerSerie(Array(EXERCICES_PAR_SERIE).fill("bonne"), nouvelleSerie(false));
  assert.equal(minutes, MINUTES_SERIE_TERMINEE);
  assert.equal(serie.parfaitePossible, false);
});

test("un résultat ignoré (clic refusé) ne change rien", () => {
  const serie = nouvelleSerie();
  assert.deepEqual(compterExercice(serie, "ignore"), { serie, minutes: 0 });
});

test("le solde s'ajoute et le temps non utilisé est gardé", () => {
  let etat = ajouterMinutes(etatInitial(LUNDI), 3);
  etat = ajouterMinutes(etat, 2);
  assert.equal(etat.solde, 300);
  etat = consommer(etat, 120, LUNDI);
  assert.equal(etat.solde, 180);
  assert.equal(etat.joueAujourdhui, 120);
});

test("on ne consomme jamais plus que le solde", () => {
  const etat = consommer(ajouterMinutes(etatInitial(LUNDI), 1), 500, LUNDI);
  assert.equal(etat.solde, 0);
  assert.equal(etat.joueAujourdhui, 60);
});

test("plafond par jour : le reste du solde attend le lendemain", () => {
  let etat = ajouterMinutes(etatInitial(LUNDI), 25); // plafond 10 min
  assert.equal(secondesJouables(etat, LUNDI), 600);
  etat = consommer(etat, 600, LUNDI);
  assert.equal(secondesJouables(etat, LUNDI), 0);
  assert.equal(raisonArret(etat, LUNDI), "plafond");
  assert.equal(etat.solde, 15 * 60);
  // Le lendemain, le compteur du jour repart à zéro.
  assert.equal(secondesJouables(etat, MARDI), 600);
  assert.equal(consommer(etat, 1, MARDI).joueAujourdhui, 1);
});

test("plafond réglable, 0 = sans limite", () => {
  let etat = ajouterMinutes(etatInitial(LUNDI), 25);
  etat = changerPlafond(etat, 0);
  assert.equal(secondesJouables(etat, LUNDI), 25 * 60);
  etat = changerPlafond(etat, 5);
  assert.equal(secondesJouables(etat, LUNDI), 300);
  assert.equal(changerPlafond(etat, -3), etat); // valeur refusée
  assert.equal(ajouterMinutes(etat, Number.NaN), etat);
});

test("sauvegarde et relecture, passage au jour suivant", () => {
  const stockage = fauxStockage();
  let etat = consommer(ajouterMinutes(etatInitial(LUNDI), 8), 90, LUNDI);
  etat = changerPlafond(etat, 15);
  sauvegarder(stockage, etat);
  assert.deepEqual(charger(stockage, LUNDI), etat);
  const mardi = charger(stockage, MARDI);
  assert.equal(mardi.joueAujourdhui, 0);
  assert.equal(mardi.solde, etat.solde);
  assert.equal(mardi.jour, jourDe(MARDI));
});

test("données absentes ou abîmées : on repart de zéro sans planter", () => {
  assert.equal(charger(fauxStockage(), LUNDI).solde, 0);
  assert.equal(charger(fauxStockage({ [CLE_TEMPS_JEU]: "{pas du json" }), LUNDI).solde, 0);
  assert.equal(charger(fauxStockage({ [CLE_TEMPS_JEU]: '{"version":9}' }), LUNDI).solde, 0);
  const bizarre = JSON.stringify({ version: 1, solde: -5, joueAujourdhui: "x", plafondMinutes: null, jour: jourDe(LUNDI) });
  const etat = charger(fauxStockage({ [CLE_TEMPS_JEU]: bizarre }), LUNDI);
  assert.equal(etat.solde, 0);
  assert.equal(etat.joueAujourdhui, 0);
  assert.equal(etat.plafondMinutes, PLAFOND_JOUR_DEFAUT);
  const plein = { getItem: () => null, setItem: () => { throw new Error("plein"); } };
  assert.doesNotThrow(() => sauvegarder(plein, etatInitial(LUNDI)));
});

test("effacement de la progression : temps gagné à zéro, plafond gardé", () => {
  const etat = changerPlafond(ajouterMinutes(etatInitial(LUNDI), 9), 20);
  const neuf = reinitialiser(etat, LUNDI);
  assert.equal(neuf.solde, 0);
  assert.equal(neuf.plafondMinutes, 20);
});

test("affichage du chronomètre et des minutes", () => {
  assert.equal(formaterChrono(0), "0:00");
  assert.equal(formaterChrono(65), "1:05");
  assert.equal(formaterChrono(599.2), "10:00");
  assert.equal(formaterChrono(-3), "0:00");
  assert.equal(formaterMinutes(0), "0 min");
  assert.equal(formaterMinutes(61), "1 min");
  assert.equal(formaterMinutes(20), "1 min");
  assert.equal(formaterMinutes(450), "8 min");
});

test("le jeu Pouki est copié, ouvert sans limite propre ni cadenas, et mis en cache", () => {
  assert.match(ADRESSE_JEU, /^jeux\/pouki\/index\.html\?/);
  assert.match(ADRESSE_JEU, /temps=0/);
  assert.match(ADRESSE_JEU, /parent=0/);
  const code = readFileSync(join(SRC, "sw.js"), "utf8");
  const cache = new Set([...code.matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1]));
  const dossier = join(SRC, "jeux", "pouki");
  const fichiers = readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.endsWith(".md"))
    .map((e) => join(e.parentPath ?? e.path, e.name).slice(SRC.length + 1).split("\\").join("/"));
  assert.ok(fichiers.length >= 10);
  for (const f of fichiers) assert.ok(cache.has(f), `à ajouter dans sw.js : ./${f}`);
  // Un seul service worker : celui de Super CP. La copie n'enregistre pas le sien.
  const page = readFileSync(join(dossier, "index.html"), "utf8");
  assert.doesNotMatch(page, /serviceWorker\.register/);
});
