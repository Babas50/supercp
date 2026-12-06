// Tests de la variété des tirages : le même résultat ne doit pas revenir trop souvent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sansRepetition } from "../src/js/moteur/question.js";
import {
  genererAddition,
  genererSoustraction,
  distracteursProches,
  MAX_PAR_NIVEAU,
} from "../src/js/matieres/calcul.js";
import { genererLettre } from "../src/js/matieres/lettres.js";
import { genererChiffre } from "../src/js/matieres/chiffres.js";
import { genererMot } from "../src/js/matieres/mots.js";
import { genererPhrase } from "../src/js/matieres/phrases.js";
import { genererAnglais } from "../src/js/matieres/anglais.js";
import { genererDictee } from "../src/js/matieres/dictee.js";
import { genererHeure } from "../src/js/matieres/heure.js";
import { genererForme } from "../src/js/matieres/formes.js";
import { genererCalendrier } from "../src/js/matieres/calendrier.js";

// Tire "combien" questions à la suite, comme dans l'appli.
function serie(generer, combien) {
  const suivante = sansRepetition(generer);
  return Array.from({ length: combien }, () => suivante());
}

test("sansRepetition : évite les 4 dernières bonnes réponses quand il y a du choix", () => {
  // Questions toutes différentes, mais seulement 10 réponses possibles.
  let n = 0;
  const generer = () => ({ cle: n++, bonneReponse: Math.floor(Math.random() * 10) });
  const reponses = serie(generer, 500).map((q) => q.bonneReponse);
  for (let i = 4; i < reponses.length; i++) {
    assert.ok(!reponses.slice(i - 4, i).includes(reponses[i]), `réponse ${reponses[i]} répétée au tirage ${i}`);
  }
});

test("sansRepetition : évite aussi les dernières questions posées", () => {
  // 40 questions possibles : aucune ne doit revenir dans les 5 tirages suivants.
  const generer = () => {
    const k = Math.floor(Math.random() * 40);
    return { cle: `q${k}`, bonneReponse: k };
  };
  const cles = serie(generer, 500).map((q) => q.cle);
  // La mémoire grandit à mesure que l'appli découvre les 40 questions : on vérifie après 50 tirages.
  for (let i = 50; i < cles.length; i++) {
    assert.ok(!cles.slice(i - 5, i).includes(cles[i]), `question ${cles[i]} répétée au tirage ${i}`);
  }
});

test("sansRepetition : avec 4 réponses possibles, varié mais pas un tour de rôle prévisible", () => {
  let n = 0;
  const generer = () => ({ cle: n++, bonneReponse: 1 + Math.floor(Math.random() * 4) });
  const reponses = serie(generer, 400).map((q) => q.bonneReponse);
  for (let i = 1; i < reponses.length; i++) assert.notEqual(reponses[i], reponses[i - 1]);
  // Si c'était un tour de rôle strict, chaque réponse serait celle d'il y a 4 tirages.
  const commeIlYA4 = reponses.filter((r, i) => i >= 4 && r === reponses[i - 4]).length;
  assert.ok(commeIlYA4 < 300, "le tirage est devenu un tour de rôle prévisible");
  assert.deepEqual(new Set(reponses), new Set([1, 2, 3, 4]));
});

for (const [nom, generer] of [["addition", genererAddition], ["soustraction", genererSoustraction]]) {
  for (const niveau of [1, 2, 3]) {
    test(`${nom} niveau ${niveau} : jamais deux fois de suite le même résultat`, () => {
      const reponses = serie(() => generer(niveau), 1000).map((q) => q.bonneReponse);
      for (let i = 1; i < reponses.length; i++) assert.notEqual(reponses[i], reponses[i - 1]);
      if (niveau > 1) {
        // Au moins 10 résultats possibles : aucun ne revient dans les 3 tirages suivants.
        for (let i = 3; i < reponses.length; i++) assert.ok(!reponses.slice(i - 3, i).includes(reponses[i]));
      }
    });

    test(`${nom} niveau ${niveau} : la mémoire ne rend pas le zéro fréquent`, () => {
      const questions = serie(() => generer(niveau), 4000);
      const avecZero = questions.filter((q) => q.enonce.match(/\d+/g).map(Number).includes(0) || q.bonneReponse === 0);
      const part = avecZero.length / questions.length;
      assert.ok(part < 0.2, `${Math.round(part * 100)} % d'opérations avec zéro`);
    });
  }
}

test("soustraction : chaque résultat a à peu près la même chance de sortir", () => {
  // Avant, au niveau 1, le résultat 1 sortait presque une fois sur deux.
  for (const niveau of [1, 2, 3]) {
    const max = MAX_PAR_NIVEAU[niveau];
    const compte = new Map();
    const tirages = 6000;
    for (let k = 0; k < tirages; k++) {
      const r = genererSoustraction(niveau).bonneReponse;
      compte.set(r, (compte.get(r) ?? 0) + 1);
    }
    const attendu = (tirages * 0.9) / (max - 1); // résultats 1 à max − 1, hors cas rares avec zéro
    for (let r = 1; r < max; r++) {
      const n = compte.get(r) ?? 0;
      assert.ok(n > attendu * 0.6 && n < attendu * 1.6, `niveau ${niveau}, résultat ${r} : ${n} fois (≈ ${Math.round(attendu)} attendu)`);
    }
  }
});

test("distracteurs : toujours une erreur à 1 près, uniques et dans les bornes", () => {
  for (const [max, min] of [[5, 0], [10, 0], [20, 0], [5, 1], [8, 1]]) {
    for (let bonne = min; bonne <= max; bonne++) {
      for (let k = 0; k < 50; k++) {
        const d = distracteursProches(bonne, max, 3, Math.random, min);
        assert.equal(d.length, 3);
        assert.equal(new Set(d).size, 3);
        assert.ok(!d.includes(bonne));
        assert.ok(d.every((x) => x >= min && x <= max));
        assert.ok(d.some((x) => Math.abs(x - bonne) === 1), `pas d'erreur à 1 près pour ${bonne} : ${d}`);
        if (max >= 10) assert.ok(d.every((x) => Math.abs(x - bonne) <= 3), `erreur trop loin pour ${bonne} : ${d}`);
      }
    }
  }
});

test("distracteurs : pas toujours les mêmes mauvaises réponses", () => {
  const ensembles = new Set();
  let avec6et8 = 0;
  for (let k = 0; k < 300; k++) {
    const d = distracteursProches(7, 20, 3);
    ensembles.add([...d].sort((a, b) => a - b).join(","));
    if (d.includes(6) && d.includes(8)) avec6et8++;
  }
  assert.ok(ensembles.size >= 6, `seulement ${ensembles.size} combinaisons différentes`);
  // Avant, 6 et 8 étaient TOUJOURS proposés pour 7 : la bonne réponse était « celle du milieu ».
  assert.ok(avec6et8 < 200);
});

const ACTIVITES = [
  ["lettres", genererLettre],
  ["chiffres", genererChiffre],
  ["mots", genererMot],
  ["phrases", genererPhrase],
  ["anglais", genererAnglais],
  ["dictée", genererDictee],
  ["heure", genererHeure],
  ["formes", genererForme],
  ["calendrier", genererCalendrier],
];

for (const [nom, generer] of ACTIVITES) {
  test(`${nom} : jamais deux fois de suite la même bonne réponse, à chaque niveau`, () => {
    for (const niveau of [1, 2, 3]) {
      const reponses = serie(() => generer(niveau), 300).map((q) => String(q.bonneReponse));
      for (let i = 1; i < reponses.length; i++) {
        assert.notEqual(reponses[i], reponses[i - 1], `niveau ${niveau}, tirage ${i} : « ${reponses[i]} » deux fois`);
      }
    }
  });
}
