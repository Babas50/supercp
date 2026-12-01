// Tests de L'heure : matin et après-midi.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  genererHeure,
  periodeDe,
  heureCadran,
  direHeure,
  horlogeSVG,
  EXERCICES_PAR_NIVEAU,
  MATIN,
  APRES_MIDI,
} from "../src/js/matieres/heure.js";
import { sansRepetition } from "../src/js/moteur/question.js";

const ESSAIS = 300;
// "15 h 30" -> { h: 15, m: 30 }
const lireTexte = (texte) => {
  const [h, m] = texte.split(" h");
  return { h: Number(h), m: Number(m || 0) };
};

test("periodeDe : 1 h à 11 h le matin, 12 h à 18 h l'après-midi", () => {
  for (let h = 1; h <= 11; h++) assert.equal(periodeDe(h), MATIN);
  for (let h = 12; h <= 18; h++) assert.equal(periodeDe(h), APRES_MIDI);
  assert.throws(() => periodeDe(0));
  assert.throws(() => periodeDe(21));
});

test("heureCadran : 15 h se lit 3 sur l'horloge, 3 h aussi", () => {
  assert.equal(heureCadran(15), 3);
  assert.equal(heureCadran(3), 3);
  assert.equal(heureCadran(13), 1);
  assert.equal(heureCadran(12), 12);
  assert.equal(heureCadran(18), 6);
});

test("direHeure écrit le mot heure pour la voix", () => {
  assert.equal(direHeure(15, 0), "15 heures");
  assert.equal(direHeure(1, 30), "1 heure 30");
});

test("horloge : repère matin ou après-midi seulement si demandé", () => {
  assert.ok(!horlogeSVG(3, 0).includes("repere"));
  assert.ok(horlogeSVG(3, 0, MATIN).includes("repere-matin"));
  assert.ok(horlogeSVG(3, 0, MATIN).includes(">matin</text>"));
  assert.ok(horlogeSVG(3, 0, APRES_MIDI).includes("repere-apres-midi"));
  assert.ok(horlogeSVG(3, 0, APRES_MIDI).includes(">après-midi</text>"));
});

for (const niveau of [1, 2, 3]) {
  for (const exercice of EXERCICES_PAR_NIVEAU[niveau]) {
    test(`heure niveau ${niveau}, exercice ${exercice} : 4 réponses différentes, pas de répétition`, () => {
      const suivante = sansRepetition(() => genererHeure(niveau, Math.random, exercice));
      for (let k = 0; k < ESSAIS; k++) {
        const q = suivante();
        const textes = q.choix.map(String);
        assert.equal(textes.length, 4, `${q.cle} : ${textes}`);
        assert.equal(new Set(textes).size, 4);
        assert.ok(textes.includes(String(q.bonneReponse)));
      }
    });
  }
}

test("tous les exercices du niveau finissent par sortir", () => {
  for (const niveau of [1, 2, 3]) {
    const vus = new Set();
    for (let k = 0; k < ESSAIS; k++) vus.add(genererHeure(niveau).cle.split("-")[0]);
    for (const exercice of EXERCICES_PAR_NIVEAU[niveau]) assert.ok(vus.has(exercice), `${niveau} ${exercice}`);
  }
});

test("exercice inconnu refusé", () => {
  assert.throws(() => genererHeure(1, Math.random, "danser"), /Exercice inconnu/);
});

test("periode : la bonne heure est dans la période demandée, les autres non", () => {
  for (let k = 0; k < ESSAIS; k++) {
    const q = genererHeure(1, Math.random, "periode");
    const voulue = q.consigne.includes("matin") ? MATIN : APRES_MIDI;
    for (const choix of q.choix) {
      const { h } = lireTexte(choix);
      assert.equal(periodeDe(h) === voulue, choix === q.bonneReponse, `${q.consigne} ${choix}`);
    }
  }
});

test("lire24 : l'horloge et son repère donnent la bonne heure sur 24 h", () => {
  for (const niveau of [1, 2, 3]) {
    for (let k = 0; k < ESSAIS; k++) {
      const q = genererHeure(niveau, Math.random, "lire24");
      const { h, m } = lireTexte(q.bonneReponse);
      const periode = periodeDe(h);
      assert.equal(q.illustration, horlogeSVG(heureCadran(h), m, periode));
      assert.ok(q.consigne.includes(periode === MATIN ? "matin" : "après-midi"));
    }
  }
});

test("lire24 l'après-midi : le piège 3 h est proposé à côté de 15 h", () => {
  let vu = 0;
  for (let k = 0; k < ESSAIS; k++) {
    const q = genererHeure(1, Math.random, "lire24");
    const { h } = lireTexte(q.bonneReponse);
    if (periodeDe(h) !== APRES_MIDI) continue;
    vu++;
    assert.ok(q.choix.includes(`${heureCadran(h)} h`), `${q.bonneReponse} : ${q.choix}`);
  }
  assert.ok(vu > 0);
});

test("traduire : 3 h de l'après-midi = 15 h, et 15 h = 3 h de l'après-midi", () => {
  for (const niveau of [2, 3]) {
    for (let k = 0; k < ESSAIS; k++) {
      const q = genererHeure(niveau, Math.random, "traduire");
      const bonne = lireTexte(q.bonneReponse);
      if (q.cle.startsWith("traduire-inverse")) {
        // Énoncé "15 h 30" -> réponse "3 h 30".
        const enonce = lireTexte(q.enonce);
        assert.equal(periodeDe(enonce.h), APRES_MIDI);
        assert.equal(bonne.h, enonce.h - 12);
        assert.equal(bonne.m, enonce.m);
      } else {
        // Énoncé "3 h 30 de l'après-midi" -> réponse "15 h 30".
        const enonce = lireTexte(q.enonce.split(" d")[0]);
        const periode = q.enonce.endsWith("du matin") ? MATIN : APRES_MIDI;
        assert.equal(periodeDe(bonne.h), periode);
        assert.equal(heureCadran(bonne.h), enonce.h);
        assert.equal(bonne.m, enonce.m);
      }
    }
  }
});

test("montrer : la bonne horloge porte le repère après-midi, le piège celui du matin", () => {
  for (const niveau of [2, 3]) {
    for (let k = 0; k < ESSAIS; k++) {
      const q = genererHeure(niveau, Math.random, "montrer");
      const { h, m } = lireTexte(q.bonneReponse);
      assert.equal(q.enonce, q.bonneReponse);
      assert.equal(periodeDe(h), APRES_MIDI);
      assert.equal(q.dessins[q.bonneReponse], horlogeSVG(heureCadran(h), m, APRES_MIDI));
      // Chaque bouton a son dessin, tous différents.
      const dessins = q.choix.map((c) => q.dessins[c]);
      assert.ok(dessins.every((d) => d && d.startsWith("<svg")));
      assert.equal(new Set(dessins).size, 4);
      // Le piège principal : même horloge, mais le matin.
      assert.ok(dessins.includes(horlogeSVG(heureCadran(h), m, MATIN)));
    }
  }
});

test("minutes respectées dans tous les exercices", () => {
  const permis = { 1: [0], 2: [0, 30], 3: [0, 15, 30, 45] };
  for (const niveau of [1, 2, 3]) {
    for (let k = 0; k < ESSAIS; k++) {
      const q = genererHeure(niveau);
      assert.ok(permis[niveau].includes(lireTexte(q.bonneReponse).m), q.bonneReponse);
    }
  }
});
