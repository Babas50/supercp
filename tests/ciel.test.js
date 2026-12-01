// Tests des calculs du ciel animé de L'heure.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  heureDuJour,
  lumiere,
  couleursCiel,
  positionSoleil,
  positionLune,
  prochainMoment,
  evenements,
  dureeAnimation,
} from "../src/js/ciel.js";

test("heureDuJour ramène entre 0 et 24", () => {
  assert.equal(heureDuJour(26), 2);
  assert.equal(heureDuJour(-1), 23);
  assert.equal(heureDuJour(15), 15);
});

test("il fait nuit à 3 h et à 22 h, plein jour de 8 h à 18 h", () => {
  assert.equal(lumiere(3), 0);
  assert.equal(lumiere(22), 0);
  for (let h = 8; h <= 18; h++) assert.equal(lumiere(h), 1, `${h} h`);
});

test("ciel rose le matin, orange le soir, aucun des deux en pleine journée", () => {
  assert.ok(couleursCiel(6.8).aube > 0.8);
  assert.ok(couleursCiel(19.2).soir > 0.8);
  assert.deepEqual(couleursCiel(13), { aube: 0, soir: 0 });
});

test("le soleil monte le matin, est tout en haut vers 13 h et redescend", () => {
  const y = (h) => positionSoleil(h).y;
  assert.ok(y(7) > y(9) && y(9) > y(11) && y(11) > y(13));
  assert.ok(y(13) < y(15) && y(15) < y(17));
  assert.ok(y(13) < 10, "presque en haut de l'écran");
  // Il va de gauche à droite.
  assert.ok(positionSoleil(8).x < 50 && positionSoleil(17).x > 50);
  // La nuit, il est caché sous la colline.
  assert.ok(y(3) >= 90 && y(22) >= 90);
});

test("la lune est haute la nuit et cachée en plein jour", () => {
  assert.ok(positionLune(1).y < 20);
  assert.ok(positionLune(13).y >= 90);
});

test("la journée avance toujours vers l'avant", () => {
  assert.equal(prochainMoment(4, 9), 9);
  assert.equal(prochainMoment(17, 9), 33); // le lendemain
  assert.equal(prochainMoment(33, 15), 39);
  assert.equal(prochainMoment(15, 15), 39); // même heure : un tour complet
});

test("réveil le matin et dodo le soir, dans l'ordre", () => {
  assert.deepEqual(evenements(4, 9), ["reveil"]);
  assert.deepEqual(evenements(9, 15), []);
  assert.deepEqual(evenements(17, 21), ["dodo"]);
  assert.deepEqual(evenements(17, 33), ["dodo", "reveil"]);
  assert.deepEqual(evenements(30, 45), ["reveil", "dodo"]);
});

test("l'animation ne traîne jamais", () => {
  assert.equal(dureeAnimation(1), 1200);
  assert.equal(dureeAnimation(24), 4500);
});
