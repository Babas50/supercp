// Tests des dessins à colorier : chaque scène est complète et bien formée.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SCENES, scenePourSerie, svgDessin } from "../src/js/donnees/dessins.js";
import { STICKERS_PAR_SERIE } from "../src/js/moteur/progression.js";

test("chaque scène a au moins un élément par sticker d'une série", () => {
  for (const scene of SCENES) {
    assert.ok(scene.elements.length >= STICKERS_PAR_SERIE, scene.id);
  }
});

test("dans une scène, les stickers et les noms sont tous différents", () => {
  for (const scene of SCENES) {
    const elements = scene.elements.slice(0, STICKERS_PAR_SERIE);
    assert.equal(new Set(elements.map((e) => e.sticker)).size, elements.length, scene.id);
    assert.equal(new Set(elements.map((e) => e.nom)).size, elements.length, scene.id);
  }
});

test("les scènes ont des identifiants et des titres différents", () => {
  assert.equal(new Set(SCENES.map((s) => s.id)).size, SCENES.length);
  assert.equal(new Set(SCENES.map((s) => s.titre)).size, SCENES.length);
});

test("après la dernière scène, on recommence à la première", () => {
  assert.equal(scenePourSerie(0), SCENES[0]);
  assert.equal(scenePourSerie(SCENES.length), SCENES[0]);
  assert.equal(scenePourSerie(SCENES.length + 1), SCENES[1]);
});

test("les morceaux gagnés sont en trait plein, les autres en pointillé", () => {
  const svg = svgDessin(SCENES[0], 3, STICKERS_PAR_SERIE);
  assert.equal(svg.match(/class="element gagne"/g).length, 3);
  assert.equal(svg.match(/class="element a-gagner"/g).length, STICKERS_PAR_SERIE - 3);
});

test("le SVG est bien formé : balises ouvertes et fermées, pas de nombre manquant", () => {
  for (const scene of SCENES) {
    const svg = svgDessin(scene, STICKERS_PAR_SERIE, STICKERS_PAR_SERIE);
    assert.ok(!/NaN|undefined/.test(svg), scene.id);
    const ouvertes = (svg.match(/<(svg|g)[\s>]/g) ?? []).length;
    const fermees = (svg.match(/<\/(svg|g)>/g) ?? []).length;
    assert.equal(ouvertes, fermees, scene.id);
  }
});
